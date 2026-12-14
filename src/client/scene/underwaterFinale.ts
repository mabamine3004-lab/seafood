import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Points,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
} from 'three';

export interface UnderwaterFinaleOptions {
  isMobile: boolean;
  backdropTexture: Texture;
  edgeMaskColor: string;
  cyanColor: string;
  violetColor: string;
  raysColor: string;
  shimmerOpacity: number;
  raysOpacity: number;
  cyanIntensity: number;
  violetIntensity: number;
}

export interface UnderwaterFinaleController {
  readonly group: Group;
  readonly backdropMesh: Mesh;
  readonly edgeMasks: readonly Mesh[];
  readonly shimmerMesh: Mesh;
  readonly sunRaysMesh: Mesh;
  readonly particles: Points;
  readonly cyanRimLight: PointLight;
  readonly violetRimLight: PointLight;
  readonly particleCount: number;
  resize(camera: PerspectiveCamera, pixelRatio?: number): void;
  update(elapsed: number, finaleOpacity: number): void;
  dispose(): void;
}

const BACKDROP_Z = -4.5;
const MIN_OVERSCAN = 1.18;
const MAX_TILT_RAD = MathUtils.degToRad(3);

async function decodeImageBlobToTexture(blob: Blob): Promise<Texture> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(blob);
    const texture = new Texture(bitmap);
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }

  if (typeof Image !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const objectUrl = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Failed to decode finale backdrop image'));
        el.src = objectUrl;
      });
      const texture = new Texture(img);
      texture.colorSpace = SRGBColorSpace;
      texture.needsUpdate = true;
      return texture;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  throw new Error('No image decoder available for finale backdrop');
}

/**
 * Fetches our rendered pelagic backdrop (/images/finale-sea-backdrop.avif with .webp fallback)
 * using fetch(..., { signal }) so timeouts and reduced-motion aborts cancel cleanly.
 */
export async function loadFinaleBackdropTexture(signal?: AbortSignal): Promise<Texture> {
  if (signal?.aborted) {
    throw new Error('Aborted');
  }

  const urls = ['/images/finale-sea-backdrop.avif', '/images/finale-sea-backdrop.webp'];
  let lastError: unknown = null;

  for (const url of urls) {
    if (signal?.aborted) {
      throw new Error('Aborted');
    }
    try {
      const response = await fetch(url, { signal });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} fetching ${url}`);
      }
      const blob = await response.blob();
      if (signal?.aborted) {
        throw new Error('Aborted');
      }
      const texture = await decodeImageBlobToTexture(blob);
      if (signal?.aborted) {
        const imgLike = texture.image as { close?: () => void } | undefined;
        imgLike?.close?.();
        texture.dispose();
        throw new Error('Aborted');
      }
      return texture;
    } catch (err) {
      lastError = err;
      if (signal?.aborted) {
        throw err;
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Failed to load finale backdrop');
}

const EDGE_MASK_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const EDGE_MASK_FRAGMENT = /* glsl */ `
uniform vec3 uEdgeColor;
uniform float uOpacity;
uniform vec2 uFadeDir;
varying vec2 vUv;

void main() {
  float coord = uFadeDir.x != 0.0
    ? (uFadeDir.x > 0.0 ? vUv.x : 1.0 - vUv.x)
    : (uFadeDir.y > 0.0 ? vUv.y : 1.0 - vUv.y);
  float alpha = smoothstep(0.0, 1.0, coord) * uOpacity;
  gl_FragColor = vec4(uEdgeColor, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const SHIMMER_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
uniform vec3 uColor;
varying vec2 vUv;

void main() {
  float topMask = smoothstep(0.28, 0.96, vUv.y);
  float edgeX = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
  float w1 = sin(vUv.x * 16.0 + uTime * 0.85 + cos(vUv.y * 9.0 - uTime * 0.55));
  float w2 = cos(vUv.x * 23.0 - uTime * 0.65 + sin(vUv.y * 13.0 + uTime * 0.45));
  float shimmer = smoothstep(0.2, 0.98, (w1 * 0.5 + w2 * 0.5) * 0.5 + 0.5);
  float alpha = shimmer * topMask * edgeX * uOpacity;
  gl_FragColor = vec4(uColor * (0.65 + 0.35 * shimmer), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const SUN_RAYS_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
uniform vec3 uColor;
varying vec2 vUv;

void main() {
  float sway = sin(uTime * 0.32) * 0.035;
  float diag = (vUv.x - 0.18) * 0.82 - (1.0 - vUv.y) * 0.56 + sway;

  float rays = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float center = fi * 0.145 - 0.14;
    float width = 0.042 + 0.012 * sin(fi * 2.1 + uTime * 0.4);
    float offset = (diag - center) / width;
    float beam = exp(-(offset * offset));
    float pulse = 0.72 + 0.28 * sin(uTime * 0.55 + fi * 1.4);
    rays += beam * pulse;
  }

  float verticalFade = smoothstep(0.06, 0.45, vUv.y) * (1.0 - smoothstep(0.68, 1.0, vUv.y * 0.95));
  float horizFade = smoothstep(0.0, 0.15, vUv.x) * (1.0 - smoothstep(0.85, 1.0, vUv.x));
  float alpha = clamp(rays * 0.48, 0.0, 1.0) * verticalFade * horizFade * uOpacity;

  gl_FragColor = vec4(uColor, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const PARTICLE_VERTEX = /* glsl */ `
attribute float aPhase;
attribute float aSize;
uniform float uTime;
uniform float uPixelRatio;
varying float vAlpha;

void main() {
  vec3 pos = position;
  float spanY = 4.0;
  pos.y = mod(pos.y + uTime * 0.11 + aPhase * 1.3 + 2.0, spanY) - 2.0;
  pos.x += sin(uTime * 0.45 + aPhase * 6.2831) * 0.12;

  float edgeFade = smoothstep(-2.0, -1.3, pos.y) * (1.0 - smoothstep(1.3, 2.0, pos.y));
  vAlpha = edgeFade * (0.45 + 0.4 * sin(uTime * 0.9 + aPhase * 9.0));

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = aSize * uPixelRatio * (18.0 / max(-mvPosition.z, 1.0));
  gl_Position = projectionMatrix * mvPosition;
}
`;

const PARTICLE_FRAGMENT = /* glsl */ `
uniform float uOpacity;
uniform vec3 uColor;
varying float vAlpha;

void main() {
  vec2 cxy = 2.0 * gl_PointCoord - 1.0;
  float r2 = dot(cxy, cxy);
  if (r2 > 1.0) discard;
  float soft = pow(max(1.0 - r2, 0.0), 1.8);
  gl_FragColor = vec4(uColor, soft * vAlpha * uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/**
 * Builds the underwater finale behind Visit us and Footer:
 * overscanned unlit sea backdrop, 4 abyssal edge masks, GLSL light shimmer & diagonal sun rays,
 * cyan & violet rim PointLights (at intensity 0 until finale), and drifting pelagic particles.
 */
export function createUnderwaterFinale(options: UnderwaterFinaleOptions): UnderwaterFinaleController {
  const group = new Group();
  group.visible = false;

  const backdropGeo = new PlaneGeometry(1, 1);
  const backdropMat = new MeshBasicMaterial({
    map: options.backdropTexture,
    toneMapped: false,
    depthWrite: false,
    transparent: true,
    opacity: 1,
  });
  const backdropMesh = new Mesh(backdropGeo, backdropMat);
  backdropMesh.position.set(0, 0, BACKDROP_Z);

  // 4 soft abyssal edge-mask planes guaranteeing backdrop borders never appear
  const edgeGeo = new PlaneGeometry(1, 1);
  const edgeDirs: Array<[number, number]> = [
    [0, 1], // top edge mask: solid at top (vUv.y=1), fades down to 0
    [0, -1], // bottom edge mask: solid at bottom (vUv.y=0), fades up to 0
    [-1, 0], // left edge mask: solid at left (vUv.x=0), fades right to 0
    [1, 0], // right edge mask: solid at right (vUv.x=1), fades left to 0
  ];
  const edgeMasks: Mesh[] = [];
  const edgeMaterials: ShaderMaterial[] = [];

  for (const [dx, dy] of edgeDirs) {
    const mat = new ShaderMaterial({
      uniforms: {
        uEdgeColor: { value: new Color(options.edgeMaskColor) },
        uOpacity: { value: 1 },
        uFadeDir: { value: { x: dx, y: dy } },
      },
      vertexShader: EDGE_MASK_VERTEX,
      fragmentShader: EDGE_MASK_FRAGMENT,
      transparent: true,
      depthWrite: false,
    });
    const mesh = new Mesh(edgeGeo, mat);
    mesh.position.set(0, 0, BACKDROP_Z + 0.05);
    edgeMasks.push(mesh);
    edgeMaterials.push(mat);
  }

  const shimmerGeo = new PlaneGeometry(1, 1);
  const shimmerMat = new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uColor: { value: new Color(options.cyanColor) },
    },
    vertexShader: EDGE_MASK_VERTEX,
    fragmentShader: SHIMMER_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const shimmerMesh = new Mesh(shimmerGeo, shimmerMat);
  shimmerMesh.position.set(0, 0, BACKDROP_Z + 0.12);

  const raysGeo = new PlaneGeometry(1, 1);
  const raysMat = new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uColor: { value: new Color(options.raysColor) },
    },
    vertexShader: EDGE_MASK_VERTEX,
    fragmentShader: SUN_RAYS_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const sunRaysMesh = new Mesh(raysGeo, raysMat);
  sunRaysMesh.position.set(0, 0, BACKDROP_Z + 0.18);

  // Rim PointLights stay in-scene at intensity 0 during Story/Curtain (no mid-scroll shader recompile)
  const cyanRimLight = new PointLight(options.cyanColor, 0, 14, 1.6);
  cyanRimLight.position.set(-2.6, 2.2, 1.2);

  const violetRimLight = new PointLight(options.violetColor, 0, 14, 1.6);
  violetRimLight.position.set(2.4, -1.6, 1.4);

  // Deterministic pelagic particles
  const particleCount = options.isMobile ? 48 : 84;
  const positions = new Float32Array(particleCount * 3);
  const phases = new Float32Array(particleCount);
  const sizes = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i++) {
    const t = i / particleCount;
    const h1 = Math.sin(i * 12.9898 + 1.7) * 43758.5453;
    const h2 = Math.sin(i * 78.233 + 3.1) * 28461.1234;
    const h3 = Math.sin(i * 45.164 + 5.9) * 19384.7654;
    const r1 = h1 - Math.floor(h1);
    const r2 = h2 - Math.floor(h2);
    const r3 = h3 - Math.floor(h3);

    positions[i * 3 + 0] = (r1 - 0.5) * 6.4;
    positions[i * 3 + 1] = (t - 0.5) * 4.0;
    positions[i * 3 + 2] = -2.6 + r2 * 4.0;
    phases[i] = r3;
    sizes[i] = 1.6 + r1 * 2.4;
  }

  const particleGeo = new BufferGeometry();
  particleGeo.setAttribute('position', new BufferAttribute(positions, 3));
  particleGeo.setAttribute('aPhase', new BufferAttribute(phases, 1));
  particleGeo.setAttribute('aSize', new BufferAttribute(sizes, 1));

  const particleMat = new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPixelRatio: { value: 1 },
      uColor: { value: new Color(options.cyanColor) },
    },
    vertexShader: PARTICLE_VERTEX,
    fragmentShader: PARTICLE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const particles = new Points(particleGeo, particleMat);

  group.add(backdropMesh, ...edgeMasks, shimmerMesh, sunRaysMesh, particles);

  let disposed = false;

  return {
    group,
    backdropMesh,
    edgeMasks,
    shimmerMesh,
    sunRaysMesh,
    particles,
    cyanRimLight,
    violetRimLight,
    particleCount,
    resize(camera, pixelRatio = 1) {
      if (disposed) {
        return;
      }
      const dist = Math.max(0.5, Math.abs(camera.position.z - BACKDROP_Z));
      const halfVFov = MathUtils.degToRad(camera.fov * 0.5);
      const aspect = camera.aspect || 1;
      const halfHFov = Math.atan(Math.tan(halfVFov) * aspect);
      const overscanX = Math.max(
        MIN_OVERSCAN,
        Math.tan(halfHFov + MAX_TILT_RAD) / Math.max(Math.tan(halfHFov), 1e-4) + 0.04,
      );
      const overscanY = Math.max(
        MIN_OVERSCAN,
        Math.tan(halfVFov + MAX_TILT_RAD) / Math.max(Math.tan(halfVFov), 1e-4) + 0.04,
      );

      const frustumHeight = 2 * Math.tan(halfVFov) * dist;
      const frustumWidth = frustumHeight * aspect;

      const overscanW = frustumWidth * overscanX;
      const overscanH = frustumHeight * overscanY;

      backdropMesh.scale.set(overscanW, overscanH, 1);
      shimmerMesh.scale.set(overscanW, overscanH, 1);
      sunRaysMesh.scale.set(overscanW, overscanH, 1);

      const bandH = overscanH * 0.14;
      const bandW = overscanW * 0.14;

      // Top, bottom, left, right edge masks
      edgeMasks[0].scale.set(overscanW, bandH, 1);
      edgeMasks[0].position.set(0, overscanH * 0.5 - bandH * 0.5, BACKDROP_Z + 0.05);

      edgeMasks[1].scale.set(overscanW, bandH, 1);
      edgeMasks[1].position.set(0, -overscanH * 0.5 + bandH * 0.5, BACKDROP_Z + 0.05);

      edgeMasks[2].scale.set(bandW, overscanH, 1);
      edgeMasks[2].position.set(-overscanW * 0.5 + bandW * 0.5, 0, BACKDROP_Z + 0.06);

      edgeMasks[3].scale.set(bandW, overscanH, 1);
      edgeMasks[3].position.set(overscanW * 0.5 - bandW * 0.5, 0, BACKDROP_Z + 0.06);

      particleMat.uniforms.uPixelRatio.value = Math.max(1, pixelRatio);
    },
    update(elapsed, finaleOpacity) {
      if (disposed) {
        return;
      }
      const clampedOpacity = MathUtils.clamp(finaleOpacity, 0, 1);
      const visible = clampedOpacity > 0.005;
      group.visible = visible;

      backdropMat.opacity = clampedOpacity;
      for (const mat of edgeMaterials) {
        mat.uniforms.uOpacity.value = clampedOpacity;
      }

      shimmerMat.uniforms.uTime.value = elapsed;
      shimmerMat.uniforms.uOpacity.value = clampedOpacity * options.shimmerOpacity;

      raysMat.uniforms.uTime.value = elapsed;
      raysMat.uniforms.uOpacity.value = clampedOpacity * options.raysOpacity;

      particleMat.uniforms.uTime.value = elapsed;
      particleMat.uniforms.uOpacity.value = clampedOpacity * 0.72;

      cyanRimLight.intensity = visible ? options.cyanIntensity * clampedOpacity : 0;
      violetRimLight.intensity = visible ? options.violetIntensity * clampedOpacity : 0;
    },
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      backdropGeo.dispose();
      backdropMat.dispose();
      const imgLike = options.backdropTexture.image as { close?: () => void } | undefined;
      imgLike?.close?.();
      options.backdropTexture.dispose();

      edgeGeo.dispose();
      for (const mat of edgeMaterials) {
        mat.dispose();
      }
      shimmerGeo.dispose();
      shimmerMat.dispose();
      raysGeo.dispose();
      raysMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
    },
  };
}
