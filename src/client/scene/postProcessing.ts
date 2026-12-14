import {
  Color,
  HalfFloatType,
  PerspectiveCamera,
  Scene,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export interface PostProcessingOptions {
  bloomStrength: number;
  bloomRadius: number;
  bloomThreshold: number;
  filmGrainIntensity: number;
  saturationBoost: number;
}

export interface PostProcessingController {
  readonly composer: EffectComposer;
  readonly renderPass: RenderPass;
  readonly bloomPass: UnrealBloomPass;
  readonly gradePass: ShaderPass;
  readonly outputPass: OutputPass;
  render(elapsed: number): void;
  setSize(width: number, height: number): void;
  setPixelRatio(scale: number): void;
  dispose(): void;
}

export const CoastalGradeShader = {
  name: 'CoastalGradeShader',
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uFilmGrainIntensity: { value: 0.07 },
    uSaturationBoost: { value: 1.08 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uFilmGrainIntensity;
    uniform float uSaturationBoost;
    varying vec2 vUv;

    float coastalNoise(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    }

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      float baseAlpha = texel.a;

      // Subtle saturation boost in linear color space
      float luma = dot(texel.rgb, vec3(0.2126, 0.7152, 0.0722));
      vec3 saturated = mix(vec3(luma), texel.rgb, uSaturationBoost);

      // Subtle film grain gated by pixel alpha so transparent hero poster stays crisp
      float grain = coastalNoise(vUv * 512.0 + vec2(fract(uTime * 17.3), fract(uTime * 31.7)));
      float grainMask = smoothstep(0.02, 0.25, baseAlpha);
      vec3 graded = max(vec3(0.0), saturated + grain * uFilmGrainIntensity * grainMask * baseAlpha);

      gl_FragColor = vec4(graded, baseAlpha);
    }
  `,
};

/**
 * Enables EffectComposer post-processing strictly on fine-pointer desktop viewports (>= 768 px).
 * Mobile viewports render directly to the framebuffer to hold 60 fps.
 */
export function isDesktopPostProcessingEligible(win: Window): boolean {
  const width = win.innerWidth || 0;
  if (width < 768) {
    return false;
  }
  return typeof win.matchMedia === 'function' && win.matchMedia('(pointer: fine)').matches;
}

/**
 * Builds the alpha-preserving EffectComposer pipeline:
 * RenderPass (clearAlpha 0) -> UnrealBloomPass -> CoastalGradePass -> OutputPass.
 */
export function createPostProcessing(
  renderer: WebGLRenderer,
  scene: Scene,
  camera: PerspectiveCamera,
  width: number,
  height: number,
  options: PostProcessingOptions,
): PostProcessingController {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));

  const target = new WebGLRenderTarget(safeW, safeH, { type: HalfFloatType });
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(safeW, safeH);

  const renderPass = new RenderPass(scene, camera);
  renderPass.clearColor = new Color(0x000000);
  renderPass.clearAlpha = 0;

  const bloomPass = new UnrealBloomPass(
    new Vector2(safeW, safeH),
    options.bloomStrength,
    options.bloomRadius,
    options.bloomThreshold,
  );

  const gradePass = new ShaderPass(CoastalGradeShader);
  gradePass.uniforms.uFilmGrainIntensity.value = options.filmGrainIntensity;
  gradePass.uniforms.uSaturationBoost.value = options.saturationBoost;

  const outputPass = new OutputPass();

  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(gradePass);
  composer.addPass(outputPass);

  let disposed = false;

  return {
    composer,
    renderPass,
    bloomPass,
    gradePass,
    outputPass,
    render(elapsed) {
      if (disposed) {
        return;
      }
      gradePass.uniforms.uTime.value = elapsed;
      composer.render();
    },
    setSize(nextW, nextH) {
      if (disposed) {
        return;
      }
      composer.setSize(Math.max(1, Math.round(nextW)), Math.max(1, Math.round(nextH)));
    },
    setPixelRatio(scale) {
      if (disposed) {
        return;
      }
      composer.setPixelRatio(scale);
    },
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      renderPass.dispose();
      bloomPass.dispose();
      gradePass.dispose();
      outputPass.dispose();
      composer.dispose();
    },
  };
}
