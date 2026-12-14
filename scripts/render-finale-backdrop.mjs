import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(__dirname, '../public/images');
const OUT_AVIF = resolve(OUT_DIR, 'finale-sea-backdrop.avif');
const OUT_WEBP = resolve(OUT_DIR, 'finale-sea-backdrop.webp');

const WIDTH = 1600;
const HEIGHT = 1000;

function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function hashDither(x, y) {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n) - 0.5;
}

/**
 * Synthesizes a calm deep-Atlantic pelagic backdrop (1600x1000 RGBA)
 * in-repo using our DESIGN.md marine palette (#040E17 -> #071724 -> #0E4A5C -> #2D8EA0).
 */
function buildPelagicBuffer() {
  const buf = Buffer.alloc(WIDTH * HEIGHT * 3);

  for (let y = 0; y < HEIGHT; y++) {
    const v = y / (HEIGHT - 1); // 0 top -> 1 bottom
    const depthFade = 1 - smoothstep(0.0, 0.88, v);

    for (let x = 0; x < WIDTH; x++) {
      const u = x / (WIDTH - 1);

      // Soft overhead pelagic glow centered slightly left-of-center
      const dx = (u - 0.38) * 1.25;
      const dy = (v - 0.08) * 1.45;
      const radialGlow = Math.exp(-(dx * dx * 1.8 + dy * dy * 2.2));

      // Gentle diagonal underwater shaft modulation baked softly into background depth
      const diag = u * 0.78 - v * 0.62;
      const shaftA = Math.pow(Math.max(0, Math.cos(diag * 7.5 + 0.4)), 6) * depthFade;
      const shaftB = Math.pow(Math.max(0, Math.cos(diag * 11.2 - 1.3)), 8) * depthFade;
      const causticWash = (shaftA * 0.55 + shaftB * 0.35) * (1 - smoothstep(0.55, 0.98, v));

      // Edge vignette into Abyssal Edge Mask (#040E17 = rgb(4, 14, 23))
      const edgeX = smoothstep(0.0, 0.2, u) * smoothstep(1.0, 0.8, u);
      const edgeY = smoothstep(0.0, 0.14, v) * smoothstep(1.0, 0.72, v);
      const vignette = 0.25 + 0.75 * edgeX * edgeY;

      // Base pelagic colors: #040E17 -> #071724 -> #0E4A5C -> #2D8EA0
      let r = 4 + 3 * depthFade + 10 * radialGlow + 16 * causticWash;
      let g = 14 + 12 * depthFade + 54 * radialGlow + 58 * causticWash;
      let b = 23 + 18 * depthFade + 72 * radialGlow + 74 * causticWash;

      r = 4 + (r - 4) * vignette;
      g = 14 + (g - 14) * vignette;
      b = 23 + (b - 23) * vignette;

      const dither = hashDither(x, y) * 1.2;
      const idx = (y * WIDTH + x) * 3;
      buf[idx + 0] = Math.min(255, Math.max(0, Math.round(r + dither)));
      buf[idx + 1] = Math.min(255, Math.max(0, Math.round(g + dither)));
      buf[idx + 2] = Math.min(255, Math.max(0, Math.round(b + dither)));
    }
  }

  return buf;
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const raw = buildPelagicBuffer();
  const base = sharp(raw, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } });

  const avifInfo = await base.clone().avif({ quality: 52, effort: 6 }).toFile(OUT_AVIF);
  const webpInfo = await base.clone().webp({ quality: 80, effort: 6 }).toFile(OUT_WEBP);

  console.log('Rendered finale-sea-backdrop.avif:', avifInfo.size, 'bytes');
  console.log('Rendered finale-sea-backdrop.webp:', webpInfo.size, 'bytes');

  if (avifInfo.size > 153600 || webpInfo.size > 153600) {
    throw new Error('Finale backdrop exceeded 150 KB (153,600 B) budget.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
