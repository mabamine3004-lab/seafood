import {
  ACESFilmicToneMapping,
  AnimationMixer,
  Box3,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  LoadingManager,
  LoopRepeat,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  type Skeleton,
  type SkinnedMesh,
  SpotLight,
  SRGBColorSpace,
  Scene,
  Timer,
  Vector3,
  WebGLRenderer,
  type AnimationAction,
  type Material,
  type Texture,
  type WebGLRenderTarget,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import {
  computeStoryScrollProgress,
  parseCssDurationMs,
  type CoastalSceneController,
} from '../sceneEligibility';
import {
  createAdaptiveResolutionController,
  type AdaptiveResolutionController,
} from './adaptiveResolution';
import { createMirrorWater, type MirrorWaterController } from './mirrorWater';
import {
  createPostProcessing,
  isDesktopPostProcessingEligible,
  type PostProcessingController,
} from './postProcessing';
import {
  computeBoundedMouseTilt,
  computeFinaleScrollProgress,
  createEmptyTimelinePose,
  evaluateFinaleTimeline,
  evaluateStoryCamera,
  evaluateStoryTimeline,
  resolveSceneDomain,
  type TimelineCameraTokens,
  type TimelineDomain,
} from './scrollTimeline';
import {
  createUnderwaterFinale,
  loadFinaleBackdropTexture,
  type UnderwaterFinaleController,
} from './underwaterFinale';

export interface SceneTokens {
  seaSurface: string;
  seaRefraction: string;
  seaCaustic: string;
  lightKeyWarm: string;
  lightSkyFill: string;
  lightSeaBounce: string;
  lightRimCoastal: string;
  fishUnderwaterTint: string;
  lightFinaleCyan: string;
  lightFinaleViolet: string;
  finaleEdgeMask: string;
  loadTimeoutMs: number;
  dprMobileMax: number;
  dprDesktopMax: number;
  dprFloor: number;
  fpsStepThreshold: number;
  fpsFallbackThreshold: number;
  fpsFallbackDurationMs: number;
  cameraFov: number;
  cameraNear: number;
  cameraFar: number;
  cameraHeroZ: number;
  cameraCatchZ: number;
  cameraFinaleZ: number;
  cameraY: number;
  cameraTiltMaxDeg: number;
  cameraTiltDamping: number;
  exposure: number;
  envIntensity: number;
  keyIntensity: number;
  hemiIntensity: number;
  rimIntensity: number;
  shadowIntensity: number;
  fishRoughness: number;
  fishClearcoat: number;
  fishIridescence: number;
  fishFinIridescence: number;
  fishEyeRoughness: number;
  fishSpotIntensity: number;
  plateRoughness: number;
  waterReflectivity: number;
  waterFlowSpeed: number;
  causticStrength: number;
  scrollDamping: number;
  bloomStrength: number;
  bloomThreshold: number;
  bloomRadius: number;
  filmGrainIntensity: number;
  saturationBoost: number;
  finaleShimmerOpacity: number;
  finaleRaysOpacity: number;
  finaleCyanIntensity: number;
  finaleVioletIntensity: number;
}

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

const DEFAULT_SCENE_TOKENS: SceneTokens = {
  seaSurface: '#0e4a5c',
  seaRefraction: '#2d8ea0',
  seaCaustic: '#b6e8f0',
  lightKeyWarm: '#fff1dc',
  lightSkyFill: '#8bb8d4',
  lightSeaBounce: '#0b1f30',
  lightRimCoastal: '#52a6b8',
  fishUnderwaterTint: '#8fd2ea',
  lightFinaleCyan: '#3cc8e0',
  lightFinaleViolet: '#7a5ce0',
  finaleEdgeMask: '#040e17',
  loadTimeoutMs: 20000,
  dprMobileMax: 1.5,
  dprDesktopMax: 2,
  dprFloor: 0.75,
  fpsStepThreshold: 50,
  fpsFallbackThreshold: 30,
  fpsFallbackDurationMs: 3000,
  cameraFov: 38,
  cameraNear: 0.1,
  cameraFar: 45,
  cameraHeroZ: 6.2,
  cameraCatchZ: 5.0,
  cameraFinaleZ: 5.8,
  cameraY: 0.15,
  cameraTiltMaxDeg: 3,
  cameraTiltDamping: 10,
  exposure: 1.08,
  envIntensity: 1.45,
  keyIntensity: 2.6,
  hemiIntensity: 0.9,
  rimIntensity: 1.4,
  shadowIntensity: 0.65,
  fishRoughness: 0.34,
  fishClearcoat: 0.55,
  fishIridescence: 0.42,
  fishFinIridescence: 0.66,
  fishEyeRoughness: 0.15,
  fishSpotIntensity: 20,
  plateRoughness: 0.32,
  waterReflectivity: 0.58,
  waterFlowSpeed: 0.018,
  causticStrength: 0.28,
  scrollDamping: 6.5,
  bloomStrength: 0.2,
  bloomThreshold: 0.9,
  bloomRadius: 0.45,
  filmGrainIntensity: 0.07,
  saturationBoost: 1.08,
  finaleShimmerOpacity: 0.42,
  finaleRaysOpacity: 0.36,
  finaleCyanIntensity: 28,
  finaleVioletIntensity: 22,
};

const _scratchNdc = new Vector3();
const _scratchRay = new Vector3();
const _scratchPlatePos = new Vector3();
const _whiteColor = new Color('#ffffff');
const _underwaterTintColor = new Color('#8fd2ea');
const _workTint = new Color('#ffffff');
const _workFinTint = new Color('#ffffff');
const _pose = createEmptyTimelinePose();

function readCssNumber(styles: CSSStyleDeclaration | null, prop: string, fallback: number): number {
  if (!styles) {
    return fallback;
  }
  const raw = styles.getPropertyValue(prop).trim();
  if (!raw) {
    return fallback;
  }
  const num = Number.parseFloat(raw);
  return Number.isFinite(num) ? num : fallback;
}

function readCssColor(styles: CSSStyleDeclaration | null, prop: string, fallback: string): string {
  if (!styles) {
    return fallback;
  }
  const raw = styles.getPropertyValue(prop).trim();
  if (!raw) {
    return fallback;
  }
  const rgbaMatch = raw.match(
    /^rgba?\(\s*(\d+(?:\.\d+)?)\s*[,\s]\s*(\d+(?:\.\d+)?)\s*[,\s]\s*(\d+(?:\.\d+)?)(?:\s*[,/]\s*[\d.]+%?)?\s*\)$/i,
  );
  if (rgbaMatch) {
    return `rgb(${rgbaMatch[1]}, ${rgbaMatch[2]}, ${rgbaMatch[3]})`;
  }
  return raw;
}

/** Reads v2.1.0 3D camera, lighting, material, post-processing, and finale tokens from CSS custom properties. */
export function readSceneTokens(doc: Document, win: Window): SceneTokens {
  const styles =
    typeof win.getComputedStyle === 'function' ? win.getComputedStyle(doc.documentElement) : null;

  return {
    seaSurface: readCssColor(styles, '--color-sea-surface', DEFAULT_SCENE_TOKENS.seaSurface),
    seaRefraction: readCssColor(styles, '--color-sea-refraction', DEFAULT_SCENE_TOKENS.seaRefraction),
    seaCaustic: readCssColor(styles, '--color-sea-caustic', DEFAULT_SCENE_TOKENS.seaCaustic),
    lightKeyWarm: readCssColor(styles, '--color-light-key-warm', DEFAULT_SCENE_TOKENS.lightKeyWarm),
    lightSkyFill: readCssColor(styles, '--color-light-sky-fill', DEFAULT_SCENE_TOKENS.lightSkyFill),
    lightSeaBounce: readCssColor(styles, '--color-light-sea-bounce', DEFAULT_SCENE_TOKENS.lightSeaBounce),
    lightRimCoastal: readCssColor(styles, '--color-light-rim-coastal', DEFAULT_SCENE_TOKENS.lightRimCoastal),
    fishUnderwaterTint: readCssColor(
      styles,
      '--color-fish-underwater-tint',
      DEFAULT_SCENE_TOKENS.fishUnderwaterTint,
    ),
    lightFinaleCyan: readCssColor(
      styles,
      '--color-light-finale-cyan',
      DEFAULT_SCENE_TOKENS.lightFinaleCyan,
    ),
    lightFinaleViolet: readCssColor(
      styles,
      '--color-light-finale-violet',
      DEFAULT_SCENE_TOKENS.lightFinaleViolet,
    ),
    finaleEdgeMask: readCssColor(
      styles,
      '--color-finale-edge-mask',
      DEFAULT_SCENE_TOKENS.finaleEdgeMask,
    ),
    loadTimeoutMs: parseCssDurationMs(
      styles?.getPropertyValue('--motion-scene-load-timeout') ?? '',
      DEFAULT_SCENE_TOKENS.loadTimeoutMs,
    ),
    dprMobileMax: readCssNumber(styles, '--motion-scene-dpr-mobile-max', DEFAULT_SCENE_TOKENS.dprMobileMax),
    dprDesktopMax: readCssNumber(styles, '--motion-scene-dpr-desktop-max', DEFAULT_SCENE_TOKENS.dprDesktopMax),
    dprFloor: readCssNumber(styles, '--motion-scene-dpr-floor', DEFAULT_SCENE_TOKENS.dprFloor),
    fpsStepThreshold: readCssNumber(
      styles,
      '--motion-scene-fps-step-threshold',
      DEFAULT_SCENE_TOKENS.fpsStepThreshold,
    ),
    fpsFallbackThreshold: readCssNumber(
      styles,
      '--motion-scene-fps-fallback-threshold',
      DEFAULT_SCENE_TOKENS.fpsFallbackThreshold,
    ),
    fpsFallbackDurationMs: parseCssDurationMs(
      styles?.getPropertyValue('--motion-scene-fps-fallback-duration') ?? '',
      DEFAULT_SCENE_TOKENS.fpsFallbackDurationMs,
    ),
    cameraFov: readCssNumber(styles, '--motion-scene-camera-fov', DEFAULT_SCENE_TOKENS.cameraFov),
    cameraNear: readCssNumber(styles, '--motion-scene-camera-near', DEFAULT_SCENE_TOKENS.cameraNear),
    cameraFar: readCssNumber(styles, '--motion-scene-camera-far', DEFAULT_SCENE_TOKENS.cameraFar),
    cameraHeroZ: readCssNumber(styles, '--motion-scene-camera-hero-z', DEFAULT_SCENE_TOKENS.cameraHeroZ),
    cameraCatchZ: readCssNumber(styles, '--motion-scene-camera-catch-z', DEFAULT_SCENE_TOKENS.cameraCatchZ),
    cameraFinaleZ: readCssNumber(styles, '--motion-scene-camera-finale-z', DEFAULT_SCENE_TOKENS.cameraFinaleZ),
    cameraY: readCssNumber(styles, '--motion-scene-camera-y', DEFAULT_SCENE_TOKENS.cameraY),
    cameraTiltMaxDeg: readCssNumber(
      styles,
      '--motion-scene-camera-tilt-max-deg',
      DEFAULT_SCENE_TOKENS.cameraTiltMaxDeg,
    ),
    cameraTiltDamping: readCssNumber(
      styles,
      '--motion-scene-camera-tilt-damping',
      DEFAULT_SCENE_TOKENS.cameraTiltDamping,
    ),
    exposure: readCssNumber(styles, '--motion-scene-exposure', DEFAULT_SCENE_TOKENS.exposure),
    envIntensity: readCssNumber(styles, '--motion-scene-env-intensity', DEFAULT_SCENE_TOKENS.envIntensity),
    keyIntensity: readCssNumber(styles, '--motion-scene-key-intensity', DEFAULT_SCENE_TOKENS.keyIntensity),
    hemiIntensity: readCssNumber(styles, '--motion-scene-hemi-intensity', DEFAULT_SCENE_TOKENS.hemiIntensity),
    rimIntensity: readCssNumber(styles, '--motion-scene-rim-intensity', DEFAULT_SCENE_TOKENS.rimIntensity),
    shadowIntensity: readCssNumber(styles, '--motion-scene-shadow-intensity', DEFAULT_SCENE_TOKENS.shadowIntensity),
    fishRoughness: readCssNumber(styles, '--motion-scene-fish-roughness', DEFAULT_SCENE_TOKENS.fishRoughness),
    fishClearcoat: readCssNumber(styles, '--motion-scene-fish-clearcoat', DEFAULT_SCENE_TOKENS.fishClearcoat),
    fishIridescence: readCssNumber(styles, '--motion-scene-fish-iridescence', DEFAULT_SCENE_TOKENS.fishIridescence),
    fishFinIridescence: readCssNumber(
      styles,
      '--motion-scene-fish-fin-iridescence',
      DEFAULT_SCENE_TOKENS.fishFinIridescence,
    ),
    fishEyeRoughness: readCssNumber(
      styles,
      '--motion-scene-fish-eye-roughness',
      DEFAULT_SCENE_TOKENS.fishEyeRoughness,
    ),
    fishSpotIntensity: readCssNumber(
      styles,
      '--motion-scene-fish-spot-intensity',
      DEFAULT_SCENE_TOKENS.fishSpotIntensity,
    ),
    plateRoughness: readCssNumber(styles, '--motion-scene-plate-roughness', DEFAULT_SCENE_TOKENS.plateRoughness),
    waterReflectivity: readCssNumber(
      styles,
      '--motion-scene-water-reflectivity',
      DEFAULT_SCENE_TOKENS.waterReflectivity,
    ),
    waterFlowSpeed: readCssNumber(styles, '--motion-scene-water-flow-speed', DEFAULT_SCENE_TOKENS.waterFlowSpeed),
    causticStrength: readCssNumber(styles, '--motion-scene-caustic-strength', DEFAULT_SCENE_TOKENS.causticStrength),
    scrollDamping: readCssNumber(styles, '--motion-scene-scroll-damping', DEFAULT_SCENE_TOKENS.scrollDamping),
    bloomStrength: readCssNumber(styles, '--motion-scene-bloom-strength', DEFAULT_SCENE_TOKENS.bloomStrength),
    bloomThreshold: readCssNumber(styles, '--motion-scene-bloom-threshold', DEFAULT_SCENE_TOKENS.bloomThreshold),
    bloomRadius: readCssNumber(styles, '--motion-scene-bloom-radius', DEFAULT_SCENE_TOKENS.bloomRadius),
    filmGrainIntensity: readCssNumber(
      styles,
      '--motion-scene-film-grain-intensity',
      DEFAULT_SCENE_TOKENS.filmGrainIntensity,
    ),
    saturationBoost: readCssNumber(
      styles,
      '--motion-scene-saturation-boost',
      DEFAULT_SCENE_TOKENS.saturationBoost,
    ),
    finaleShimmerOpacity: readCssNumber(
      styles,
      '--motion-scene-finale-shimmer-opacity',
      DEFAULT_SCENE_TOKENS.finaleShimmerOpacity,
    ),
    finaleRaysOpacity: readCssNumber(
      styles,
      '--motion-scene-finale-rays-opacity',
      DEFAULT_SCENE_TOKENS.finaleRaysOpacity,
    ),
    finaleCyanIntensity: readCssNumber(
      styles,
      '--motion-scene-finale-cyan-intensity',
      DEFAULT_SCENE_TOKENS.finaleCyanIntensity,
    ),
    finaleVioletIntensity: readCssNumber(
      styles,
      '--motion-scene-finale-violet-intensity',
      DEFAULT_SCENE_TOKENS.finaleVioletIntensity,
    ),
  };
}

/** Returns responsive hero water plane placement (y, z) so planar reflections stay within bounds on mobile and desktop. */
export function getHeroWaterPlacement(isWide: boolean): { y: number; z: number } {
  return isWide ? { y: -0.36, z: 0 } : { y: -0.1, z: 0.9 };
}

/** Projects the center of `.catch-stage` in DOM coordinates onto the z = 0 Three.js world plane. */
export function projectStageCenterToWorld(
  stageRect: RectLike,
  canvasRect: RectLike,
  camera: PerspectiveCamera,
  outPos: Vector3,
): Vector3 {
  if (
    canvasRect.width <= 0 ||
    canvasRect.height <= 0 ||
    stageRect.width <= 0 ||
    stageRect.height <= 0
  ) {
    return outPos.set(0, 0, 0);
  }

  const centerX = stageRect.left + stageRect.width * 0.5;
  const centerY = stageRect.top + stageRect.height * 0.5;
  const ndcX = ((centerX - canvasRect.left) / canvasRect.width) * 2 - 1;
  const ndcY = -(((centerY - canvasRect.top) / canvasRect.height) * 2 - 1);

  camera.updateMatrixWorld();
  _scratchNdc.set(ndcX, ndcY, 0.5);
  _scratchRay.copy(_scratchNdc).unproject(camera).sub(camera.position).normalize();

  if (Math.abs(_scratchRay.z) < 1e-5) {
    return outPos.set(0, 0, 0);
  }

  const distance = -camera.position.z / _scratchRay.z;
  return outPos.copy(camera.position).addScaledVector(_scratchRay, distance);
}

/** Computes visible frustum width and height on the z = 0 plane and responsive plate scale. */
export function computeStageWorldMetrics(
  stageRect: RectLike,
  canvasRect: RectLike,
  camera: PerspectiveCamera,
): { frustumWidth: number; frustumHeight: number; plateScale: number } {
  const frustumHeight =
    2 * Math.tan(MathUtils.degToRad(camera.fov * 0.5)) * Math.abs(camera.position.z);
  const frustumWidth = frustumHeight * (camera.aspect || 1);

  if (canvasRect.width <= 0 || stageRect.width <= 0) {
    return { frustumWidth, frustumHeight, plateScale: 1.5 };
  }

  const stageWorldWidth = (stageRect.width / canvasRect.width) * frustumWidth;
  const plateScale = MathUtils.clamp(stageWorldWidth * 0.72, 0.85, 2.35);
  return { frustumWidth, frustumHeight, plateScale };
}

function normalizeModelBounds(
  root: Object3D,
  targetMaxExtent = 1,
  centerVertical = false,
): {
  pivot: Group;
  minZ: number;
  maxZ: number;
  size: Vector3;
} {
  root.updateMatrixWorld(true);
  const box = new Box3().setFromObject(root);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 1e-4);
  const normScale = targetMaxExtent / maxDim;

  const pivot = new Group();
  const yOffset = centerVertical ? -center.y * normScale : -box.min.y * normScale;
  root.position.set(-center.x * normScale, yOffset, -center.z * normScale);
  root.scale.setScalar(normScale);
  pivot.add(root);

  pivot.updateMatrixWorld(true);
  const normBox = new Box3().setFromObject(pivot);
  const normSize = normBox.getSize(new Vector3());
  return {
    pivot,
    minZ: normBox.min.z,
    maxZ: normBox.max.z,
    size: normSize,
  };
}

function disposeObjectSubtree(root: Object3D): void {
  const textures = new Set<Texture>();
  const materials = new Set<Material>();

  root.traverse((child) => {
    const meshLike = child as Object3D & {
      geometry?: { dispose?: () => void };
      material?: Material | Material[];
      dispose?: () => void;
    };

    meshLike.geometry?.dispose?.();

    if (meshLike.material) {
      const matList = Array.isArray(meshLike.material) ? meshLike.material : [meshLike.material];
      for (const mat of matList) {
        if (!mat || materials.has(mat)) {
          continue;
        }
        materials.add(mat);
        for (const value of Object.values(mat)) {
          if (value && typeof value === 'object' && (value as Texture).isTexture) {
            textures.add(value as Texture);
          }
        }
      }
    }

    meshLike.dispose?.();
  });

  for (const texture of textures) {
    texture.dispose();
  }
  for (const material of materials) {
    material.dispose();
  }
}

function disposeTextureWithImage(texture: Texture | null | undefined): void {
  if (!texture) {
    return;
  }
  const imgLike = texture.image as { close?: () => void } | undefined;
  imgLike?.close?.();
  texture.dispose();
}

function disposeSubtreeWithSkeletons(root: Object3D): void {
  const skeletons = new Set<Skeleton>();
  root.traverse((child) => {
    const skMesh = child as SkinnedMesh;
    if (skMesh.isSkinnedMesh && skMesh.skeleton) {
      skeletons.add(skMesh.skeleton);
    }
  });
  for (const skeleton of skeletons) {
    skeleton.dispose();
  }
  disposeObjectSubtree(root);
}

function upgradeFishMaterial(
  source: MeshStandardMaterial,
  tokens: SceneTokens,
  isDesktop: boolean,
): { material: MeshPhysicalMaterial; kind: 'body' | 'fin' | 'eye' } {
  const name = source.name || '';
  const isFin = name === 'SeaBreamFins';
  const isEye = name === 'SeaBreamEyes';

  const physical = new MeshPhysicalMaterial({
    name,
    color: source.color.clone(),
    map: source.map,
    normalMap: source.normalMap,
    normalScale: source.normalScale.clone(),
    roughnessMap: source.roughnessMap,
    metalnessMap: source.metalnessMap,
    aoMap: source.aoMap,
    aoMapIntensity: source.aoMapIntensity,
    emissive: source.emissive.clone(),
    emissiveMap: source.emissiveMap,
    emissiveIntensity: source.emissiveIntensity,
    metalness: source.metalness,
    side: source.side,
    roughness: isEye ? tokens.fishEyeRoughness : isFin ? 0.22 : tokens.fishRoughness,
    clearcoat: isEye ? 0.9 : isFin ? 0.2 : tokens.fishClearcoat,
    clearcoatRoughness: isEye ? 0.08 : 0.18,
    iridescence: isEye ? 0.48 : isFin ? tokens.fishFinIridescence : tokens.fishIridescence,
    iridescenceIOR: isEye ? 1.4 : isFin ? 1.35 : 1.33,
    iridescenceThicknessMinimum: isFin ? 140 : 120,
    iridescenceThicknessMaximum: isFin ? 480 : 420,
  });

  if (isFin) {
    physical.transparent = true;
    if (isDesktop) {
      physical.transmission = 0.88;
      physical.thickness = 0.08;
      physical.opacity = 1;
    } else {
      physical.transmission = 0;
      physical.opacity = 0.86;
    }
  }

  source.dispose();
  return {
    material: physical,
    kind: isEye ? 'eye' : isFin ? 'fin' : 'body',
  };
}

/**
 * Mounts and runs the single shared fixed WebGL scene across #home, #catch, and the
 * underwater finale behind #visit and <footer>. Loaded exclusively via dynamic import().
 */
export async function mountCoastalScene(
  doc: Document = document,
  win: Window = window,
  signal?: AbortSignal,
  onPerformanceFallback?: () => void,
): Promise<CoastalSceneController | null> {
  if (signal?.aborted) {
    return null;
  }

  const storyBand = doc.querySelector<HTMLElement>('.coastal-story-band');
  const stageEl = doc.querySelector<HTMLElement>('.coastal-canvas-stage');
  const canvasEl = doc.querySelector<HTMLCanvasElement>('.coastal-canvas');
  const heroSection = doc.querySelector<HTMLElement>('#home');
  const catchSection = doc.querySelector<HTMLElement>('#catch');
  const catchStage = doc.querySelector<HTMLElement>('.catch-stage');
  const visitSection = doc.querySelector<HTMLElement>('#visit');
  const footerSection = doc.querySelector<HTMLElement>('.site-footer');
  const headerEl = doc.querySelector<HTMLElement>('#site-header');

  if (!storyBand || !stageEl || !canvasEl || !heroSection || !catchSection || !catchStage) {
    return null;
  }

  let tokens = readSceneTokens(doc, win);
  const cameraTokens: TimelineCameraTokens = {
    heroZ: tokens.cameraHeroZ,
    catchZ: tokens.cameraCatchZ,
    finaleZ: tokens.cameraFinaleZ,
    baseY: tokens.cameraY,
  };
  _underwaterTintColor.set(tokens.fishUnderwaterTint);

  const stageRect0 = stageEl.getBoundingClientRect();
  const initialWidth = Math.max(1, stageRect0.width || win.innerWidth || 1280);
  const initialHeight = Math.max(1, stageRect0.height || win.innerHeight || 800);
  const initialIsMobile = (win.innerWidth || initialWidth) < 768;

  const renderer = new WebGLRenderer({
    canvas: canvasEl,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = tokens.exposure;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.transmissionResolutionScale = 0.5;

  const scene = new Scene();
  const camera = new PerspectiveCamera(
    tokens.cameraFov,
    initialWidth / initialHeight,
    tokens.cameraNear,
    tokens.cameraFar,
  );
  camera.position.set(0, tokens.cameraY, tokens.cameraHeroZ);
  camera.lookAt(0, 0, 0);

  const timer = new Timer();
  timer.connect(doc);

  let destroyed = false;
  let loopRunning = false;
  let storyInView = true;
  let visitInView = false;
  let footerInView = false;
  let mixer: AnimationMixer | null = null;
  let swimAction: AnimationAction | null = null;
  let envRenderTarget: WebGLRenderTarget | null = null;
  let mirrorWater: MirrorWaterController | null = null;
  let underwaterFinale: UnderwaterFinaleController | null = null;
  let postProcessing: PostProcessingController | null = null;
  let adaptiveResolution: AdaptiveResolutionController | null = null;
  let loadTimeoutId: number | null = null;
  let abortCleanup: (() => void) | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let intersectionObserver: IntersectionObserver | null = null;
  let windowResizeAttached = false;
  let pointerListenerAttached = false;
  let unattachedFishScene: Object3D | null = null;
  let unattachedPlateScene: Object3D | null = null;
  let unattachedBackdropTexture: Texture | null = null;

  const isFinePointerDesktop =
    typeof win.matchMedia === 'function' && win.matchMedia('(pointer: fine)').matches;

  let pointerNormX = 0;
  let pointerNormY = 0;
  let currentTiltX = 0;
  let currentTiltY = 0;

  const fishRig = new Group();
  const plateGroup = new Group();
  scene.add(plateGroup, fishRig);

  const fishSpotLight = new SpotLight(
    tokens.lightKeyWarm,
    tokens.fishSpotIntensity,
    6.5,
    0.55,
    0.72,
    1.5,
  );
  fishSpotLight.position.set(0.35, 1.35, 0.95);
  fishSpotLight.castShadow = false;
  const fishSpotTarget = new Object3D();
  fishSpotTarget.position.set(0, 0, 0);
  fishSpotLight.target = fishSpotTarget;
  fishRig.add(fishSpotLight, fishSpotTarget);

  const bodyMaterials: MeshPhysicalMaterial[] = [];
  const finMaterials: MeshPhysicalMaterial[] = [];

  let currentStoryP = 0;
  let targetStoryP = 0;
  let currentFinaleF = 0;
  let targetFinaleF = 0;
  let lastDomain: TimelineDomain = 'story';
  let plateWorldScale = 1.5;
  let plateNormHeight = 0.14;
  let stageWidth = initialWidth;
  let stageHeight = initialHeight;

  const computeStoryTarget = (): number => {
    const heroRect = heroSection.getBoundingClientRect();
    const catchRect = catchSection.getBoundingClientRect();
    const viewportHeight = win.innerHeight || doc.documentElement.clientHeight || 800;
    const headerHeight = headerEl?.getBoundingClientRect().height || 80;
    const catchHeight = catchRect.height || viewportHeight * 0.6;
    const settleTop = Math.min(headerHeight, Math.max(0, (viewportHeight - catchHeight) * 0.5));
    return computeStoryScrollProgress(
      heroRect.height || viewportHeight,
      catchRect.top,
      settleTop,
    );
  };

  const computeFinaleTarget = (): number => {
    if (!visitSection) {
      return 0;
    }
    const visitRect = visitSection.getBoundingClientRect();
    const footerRect = footerSection?.getBoundingClientRect();
    const viewportHeight = win.innerHeight || doc.documentElement.clientHeight || 800;
    return computeFinaleScrollProgress(
      viewportHeight,
      visitRect.top,
      visitRect.height || viewportHeight * 0.6,
      footerRect?.height || 240,
    );
  };

  const updateProjectionBounds = () => {
    const canvasRect = canvasEl.getBoundingClientRect();
    const stageRect = catchStage.getBoundingClientRect();
    const effectiveCanvasRect: RectLike =
      canvasRect.width > 0 && canvasRect.height > 0
        ? canvasRect
        : { left: 0, top: 0, width: stageWidth, height: stageHeight };
    const effectiveStageRect: RectLike =
      stageRect.width > 0 && stageRect.height > 0
        ? stageRect
        : {
            left: stageWidth * 0.5,
            top: stageHeight * 0.35,
            width: stageWidth * 0.4,
            height: stageHeight * 0.3,
          };

    projectStageCenterToWorld(effectiveStageRect, effectiveCanvasRect, camera, _scratchPlatePos);
    const metrics = computeStageWorldMetrics(effectiveStageRect, effectiveCanvasRect, camera);
    plateWorldScale = metrics.plateScale;
    return metrics;
  };

  const stopLoop = () => {
    if (!loopRunning) {
      return;
    }
    loopRunning = false;
    renderer.setAnimationLoop(null);
  };

  const disposeUnattachedAssets = () => {
    if (unattachedFishScene) {
      disposeSubtreeWithSkeletons(unattachedFishScene);
      unattachedFishScene = null;
    }
    if (unattachedPlateScene) {
      disposeSubtreeWithSkeletons(unattachedPlateScene);
      unattachedPlateScene = null;
    }
    if (unattachedBackdropTexture) {
      disposeTextureWithImage(unattachedBackdropTexture);
      unattachedBackdropTexture = null;
    }
  };

  const destroy = () => {
    if (destroyed) {
      return;
    }
    destroyed = true;

    abortCleanup?.();
    abortCleanup = null;

    if (loadTimeoutId !== null) {
      win.clearTimeout(loadTimeoutId);
      loadTimeoutId = null;
    }

    stopLoop();
    resizeObserver?.disconnect();
    resizeObserver = null;
    intersectionObserver?.disconnect();
    intersectionObserver = null;

    if (windowResizeAttached) {
      win.removeEventListener('resize', handleResize);
      windowResizeAttached = false;
    }
    if (pointerListenerAttached) {
      win.removeEventListener('pointermove', onPointerMove);
      pointerListenerAttached = false;
    }
    doc.removeEventListener('visibilitychange', onVisibilityChange);
    canvasEl.removeEventListener('webglcontextlost', onContextLost);

    disposeUnattachedAssets();

    if (mixer) {
      mixer.stopAllAction();
      mixer.uncacheRoot(mixer.getRoot());
      mixer = null;
      swimAction = null;
    }

    if (mirrorWater) {
      scene.remove(mirrorWater.group);
      mirrorWater.dispose();
      mirrorWater = null;
    }

    if (underwaterFinale) {
      scene.remove(
        underwaterFinale.group,
        underwaterFinale.cyanRimLight,
        underwaterFinale.violetRimLight,
      );
      underwaterFinale.dispose();
      underwaterFinale = null;
    }

    postProcessing?.dispose();
    postProcessing = null;

    disposeSubtreeWithSkeletons(scene);
    if (envRenderTarget) {
      envRenderTarget.texture?.dispose();
      envRenderTarget.dispose?.();
      envRenderTarget = null;
      scene.environment = null;
    } else if (scene.environment) {
      scene.environment.dispose();
      scene.environment = null;
    }

    timer.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvasEl.remove();
    doc.documentElement.dataset.sceneState = 'fallback';
  };

  function onContextLost(event: Event) {
    event.preventDefault();
    destroy();
  }

  function onPointerMove(event: PointerEvent) {
    if (event.pointerType === 'touch') {
      pointerNormX = 0;
      pointerNormY = 0;
      return;
    }
    const w = win.innerWidth || stageWidth || 1;
    const h = win.innerHeight || stageHeight || 1;
    pointerNormX = (event.clientX / w) * 2 - 1;
    pointerNormY = (event.clientY / h) * 2 - 1;
  }

  function handleResize() {
    if (destroyed) {
      return;
    }
    tokens = readSceneTokens(doc, win);
    cameraTokens.heroZ = tokens.cameraHeroZ;
    cameraTokens.catchZ = tokens.cameraCatchZ;
    cameraTokens.finaleZ = tokens.cameraFinaleZ;
    cameraTokens.baseY = tokens.cameraY;
    _underwaterTintColor.set(tokens.fishUnderwaterTint);
    const rect = stageEl!.getBoundingClientRect();
    stageWidth = Math.max(1, rect.width || win.innerWidth || stageWidth);
    stageHeight = Math.max(1, rect.height || win.innerHeight || stageHeight);
    camera.aspect = stageWidth / stageHeight;
    camera.updateProjectionMatrix();

    adaptiveResolution?.updateViewport(win.devicePixelRatio || 1, win.innerWidth || stageWidth);
    const scale = adaptiveResolution?.getScale() ?? 1;
    renderer.setPixelRatio(scale);
    renderer.setSize(stageWidth, stageHeight, false);
    postProcessing?.setPixelRatio(scale);
    postProcessing?.setSize(stageWidth, stageHeight);

    if (lastDomain === 'story') {
      evaluateStoryCamera(currentStoryP, _pose, cameraTokens);
    }
    camera.position.set(_pose.cameraX, _pose.cameraY, _pose.cameraZ);
    camera.lookAt(0, _pose.lookAtY, 0);
    camera.updateMatrixWorld();

    updateProjectionBounds();
    underwaterFinale?.resize(camera, scale);

    camera.rotation.x += currentTiltX;
    camera.rotation.y += currentTiltY;
    camera.updateMatrixWorld();
  }

  const anyRegionInView = (): boolean => storyInView || visitInView || footerInView;

  const startLoop = () => {
    if (destroyed || loopRunning || doc.hidden || !anyRegionInView()) {
      return;
    }
    loopRunning = true;
    adaptiveResolution?.resetWindow();
    timer.update();
    renderer.setAnimationLoop(animate);
  };

  function onVisibilityChange() {
    if (doc.hidden) {
      stopLoop();
    } else if (anyRegionInView()) {
      startLoop();
    }
  }

  function animate() {
    if (destroyed || doc.hidden || !anyRegionInView()) {
      stopLoop();
      return;
    }

    timer.update();
    const rawDelta = timer.getDelta();
    const delta = Math.min(rawDelta, 0.1);
    const elapsed = timer.getElapsed();

    adaptiveResolution?.recordFrame(Math.min(rawDelta, 1.0));
    if (destroyed) {
      return;
    }

    const viewportHeight = win.innerHeight || doc.documentElement.clientHeight || 800;
    const catchRect = catchSection!.getBoundingClientRect();
    const visitTop = visitSection ? visitSection.getBoundingClientRect().top : viewportHeight + 100;
    const domain = resolveSceneDomain(catchRect.bottom, visitTop, viewportHeight);

    const isWide = (win.innerWidth || stageWidth) >= 768;
    const heroFishScale = isWide ? 1.55 : 1.08;
    const waterPlacement = getHeroWaterPlacement(isWide);

    if (domain === 'curtain') {
      lastDomain = 'curtain';
      fishRig.visible = false;
      plateGroup.visible = false;
      mirrorWater?.update(elapsed, 0, 0, waterPlacement.y, waterPlacement.z);
      underwaterFinale?.update(elapsed, 0);
      if (postProcessing) {
        postProcessing.render(elapsed);
      } else {
        renderer.render(scene, camera);
      }
      return;
    }

    fishRig.visible = true;

    if (domain === 'story') {
      targetStoryP = computeStoryTarget();
      if (lastDomain !== 'story') {
        currentStoryP = targetStoryP;
      } else {
        currentStoryP = MathUtils.damp(currentStoryP, targetStoryP, tokens.scrollDamping, delta);
      }
      lastDomain = 'story';

      // Set exact untilted keyframed camera pose first so DOM-to-world projection stays invariant to mouse tilt
      evaluateStoryCamera(currentStoryP, _pose, cameraTokens);
      camera.position.set(_pose.cameraX, _pose.cameraY, _pose.cameraZ);
      camera.lookAt(0, _pose.lookAtY, 0);
      camera.updateMatrixWorld();
      updateProjectionBounds();

      const plateRestY = _scratchPlatePos.y + plateNormHeight * plateWorldScale * 0.34;
      evaluateStoryTimeline(
        currentStoryP,
        isWide,
        _scratchPlatePos,
        plateRestY,
        plateWorldScale,
        heroFishScale,
        _pose,
        cameraTokens,
      );
    } else {
      targetFinaleF = computeFinaleTarget();
      if (lastDomain !== 'finale') {
        currentFinaleF = targetFinaleF;
      } else {
        currentFinaleF = MathUtils.damp(currentFinaleF, targetFinaleF, tokens.scrollDamping, delta);
      }
      lastDomain = 'finale';
      evaluateFinaleTimeline(currentFinaleF, isWide, heroFishScale, _pose, cameraTokens);
    }

    // Apply camera pose + bounded desktop mouse tilt (<= 3 deg)
    const tilt = computeBoundedMouseTilt(
      pointerNormX,
      pointerNormY,
      tokens.cameraTiltMaxDeg,
      currentTiltX,
      currentTiltY,
      tokens.cameraTiltDamping,
      delta,
      isFinePointerDesktop,
    );
    currentTiltX = tilt.x;
    currentTiltY = tilt.y;

    camera.position.set(_pose.cameraX, _pose.cameraY, _pose.cameraZ);
    camera.lookAt(0, _pose.lookAtY, 0);
    camera.rotation.x += currentTiltX;
    camera.rotation.y += currentTiltY;
    camera.updateMatrixWorld();

    if (domain === 'finale') {
      underwaterFinale?.resize(camera, adaptiveResolution?.getScale() ?? 1);
    }

    // Update two-layer fishRig & skeletal swim AnimationMixer
    fishRig.position.set(_pose.fishX, _pose.fishY, _pose.fishZ);
    fishRig.rotation.set(_pose.pitchRad, _pose.yawRad, _pose.rollRad);
    fishRig.scale.setScalar(_pose.scale);

    if (mixer && swimAction) {
      swimAction.setEffectiveWeight(_pose.swimWeight);
      mixer.update(delta);
    }

    // Underwater light-blue tint shift & deterministic reversal
    _workTint.lerpColors(_whiteColor, _underwaterTintColor, _pose.underwaterTint);
    _workFinTint.lerpColors(_whiteColor, _underwaterTintColor, _pose.underwaterTint * 0.25);
    for (const mat of bodyMaterials) {
      mat.color.copy(_workTint);
    }
    for (const mat of finMaterials) {
      mat.color.copy(_workFinTint);
    }

    // Plate visibility & transform (Story only)
    plateGroup.visible = _pose.plateAppear > 0.005;
    if (plateGroup.visible) {
      plateGroup.position.set(
        _scratchPlatePos.x,
        _scratchPlatePos.y - (1 - _pose.plateAppear) * 0.45,
        0,
      );
      plateGroup.scale.setScalar(plateWorldScale * MathUtils.lerp(0.86, 1.0, _pose.plateAppear));
      plateGroup.rotation.set(MathUtils.lerp(0.24, 0.44, _pose.plateAppear), 0, 0);
    }

    // Hero mirror water + underwater finale layers
    mirrorWater?.update(
      elapsed,
      _pose.waterOpacity,
      _pose.underwaterCeilingOpacity,
      waterPlacement.y,
      waterPlacement.z,
    );
    underwaterFinale?.update(elapsed, _pose.finaleOpacity);

    if (postProcessing) {
      postProcessing.render(elapsed);
    } else {
      renderer.render(scene, camera);
    }
  }

  canvasEl.addEventListener('webglcontextlost', onContextLost);

  const safetyNetDisabled =
    new URLSearchParams(win.location?.search ?? '').get('sceneSafetyNet') === 'off';

  adaptiveResolution = createAdaptiveResolutionController({
    rawDpr: win.devicePixelRatio || 1,
    viewportWidth: win.innerWidth || initialWidth,
    mobileCap: tokens.dprMobileMax,
    desktopCap: tokens.dprDesktopMax,
    floor: tokens.dprFloor,
    stepFpsThreshold: tokens.fpsStepThreshold,
    fallbackFpsThreshold: tokens.fpsFallbackThreshold,
    fallbackDurationMs: tokens.fpsFallbackDurationMs,
    onScaleChange(nextScale) {
      if (destroyed) {
        return;
      }
      renderer.setPixelRatio(nextScale);
      postProcessing?.setPixelRatio(nextScale);
      underwaterFinale?.resize(camera, nextScale);
    },
    onPerformanceFallback() {
      if (destroyed || safetyNetDisabled) {
        return;
      }
      if (onPerformanceFallback) {
        onPerformanceFallback();
      } else {
        destroy();
      }
    },
  });

  const initialScale = adaptiveResolution.getScale();
  renderer.setPixelRatio(initialScale);
  renderer.setSize(initialWidth, initialHeight, false);

  let pmremGenerator: PMREMGenerator | null = null;
  let room: RoomEnvironment | null = null;
  try {
    pmremGenerator = new PMREMGenerator(renderer);
    room = new RoomEnvironment();
    envRenderTarget = pmremGenerator.fromScene(room, 0.04);
    scene.environment = envRenderTarget.texture;
    scene.environmentIntensity = tokens.envIntensity;

    const hemiLight = new HemisphereLight(
      tokens.lightSkyFill,
      tokens.lightSeaBounce,
      tokens.hemiIntensity,
    );
    scene.add(hemiLight);

    const keyLight = new DirectionalLight(tokens.lightKeyWarm, tokens.keyIntensity);
    keyLight.position.set(3.5, 5.5, 4.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -3.2;
    keyLight.shadow.camera.right = 3.2;
    keyLight.shadow.camera.top = 3.2;
    keyLight.shadow.camera.bottom = -3.2;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.updateProjectionMatrix();
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.bias = -0.0001;
    keyLight.shadow.intensity = tokens.shadowIntensity;
    scene.add(keyLight);

    const rimLight = new DirectionalLight(tokens.lightRimCoastal, tokens.rimIntensity);
    rimLight.position.set(-4.0, 2.5, -3.5);
    rimLight.castShadow = false;
    scene.add(rimLight);
  } catch {
    destroy();
    return null;
  } finally {
    room?.dispose();
    pmremGenerator?.dispose();
  }

  const manager = new LoadingManager();
  const internalAbort = typeof AbortController === 'function' ? new AbortController() : null;
  let loadAborted = false;
  const abortLoad = () => {
    if (loadAborted) {
      return;
    }
    loadAborted = true;
    manager.abort();
    internalAbort?.abort();
  };

  loadTimeoutId = win.setTimeout(() => {
    abortLoad();
  }, tokens.loadTimeoutMs);

  const onAbort = () => {
    abortLoad();
    destroy();
  };
  if (signal) {
    if (signal.aborted) {
      onAbort();
      return null;
    }
    signal.addEventListener('abort', onAbort, { once: true });
    abortCleanup = () => signal.removeEventListener('abort', onAbort);
  }

  const loader = new GLTFLoader(manager);
  loader.setMeshoptDecoder(MeshoptDecoder);

  const trackRejectAbort = <T>(promise: Promise<T>): Promise<T> =>
    promise.catch((err) => {
      internalAbort?.abort();
      throw err;
    });

  let fishGltf: GLTF | null = null;
  let plateGltf: GLTF | null = null;
  let backdropTexture: Texture | null = null;

  try {
    const [fishResult, plateResult, backdropResult] = await Promise.allSettled([
      trackRejectAbort(loader.loadAsync('/models/sea-bream-rigged.glb')),
      trackRejectAbort(loader.loadAsync('/models/ceramic-plate.glb')),
      trackRejectAbort(loadFinaleBackdropTexture(internalAbort?.signal ?? signal)),
    ]);

    if (fishResult.status === 'fulfilled') {
      fishGltf = fishResult.value;
      unattachedFishScene = fishGltf.scene;
    }
    if (plateResult.status === 'fulfilled') {
      plateGltf = plateResult.value;
      unattachedPlateScene = plateGltf.scene;
    }
    if (backdropResult.status === 'fulfilled') {
      backdropTexture = backdropResult.value;
      unattachedBackdropTexture = backdropTexture;
    }

    if (
      fishResult.status !== 'fulfilled' ||
      plateResult.status !== 'fulfilled' ||
      backdropResult.status !== 'fulfilled'
    ) {
      disposeUnattachedAssets();
      destroy();
      return null;
    }
  } finally {
    if (loadTimeoutId !== null) {
      win.clearTimeout(loadTimeoutId);
      loadTimeoutId = null;
    }
  }

  if (destroyed || signal?.aborted || !fishGltf || !plateGltf || !backdropTexture) {
    disposeUnattachedAssets();
    destroy();
    return null;
  }

  try {
    fishGltf.scene.updateMatrixWorld(true);
    const normalizedFish = normalizeModelBounds(fishGltf.scene, 1.0, true);
    const isDesktop = !initialIsMobile;

    normalizedFish.pivot.traverse((child) => {
      if ((child as Mesh).isMesh) {
        const mesh = child as Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = false;
        mesh.frustumCulled = false;

        const matList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const upgraded: Material[] = [];
        for (const m of matList) {
          const stdMat = m as MeshStandardMaterial;
          if (stdMat && stdMat.isMeshStandardMaterial) {
            const { material, kind } = upgradeFishMaterial(stdMat, tokens, isDesktop);
            upgraded.push(material);
            if (kind === 'body') {
              bodyMaterials.push(material);
            } else if (kind === 'fin') {
              finMaterials.push(material);
            }
          } else if (m) {
            upgraded.push(m);
          }
        }
        mesh.material = Array.isArray(mesh.material) ? upgraded : upgraded[0];
      }
    });
    fishRig.add(normalizedFish.pivot);
    unattachedFishScene = null;

    if (fishGltf.animations && fishGltf.animations.length > 0) {
      mixer = new AnimationMixer(normalizedFish.pivot);
      swimAction = mixer.clipAction(fishGltf.animations[0]);
      swimAction.setLoop(LoopRepeat, Infinity);
      swimAction.play();
    }

    const normalizedPlate = normalizeModelBounds(plateGltf.scene, 1.0);
    plateNormHeight = normalizedPlate.size.y;
    normalizedPlate.pivot.traverse((child) => {
      if ((child as Mesh).isMesh) {
        const mesh = child as Mesh;
        mesh.receiveShadow = true;
        mesh.castShadow = false;
        const mat = mesh.material as MeshStandardMaterial;
        if (mat && mat.isMeshStandardMaterial) {
          mat.roughness = tokens.plateRoughness;
        }
      }
    });
    plateGroup.add(normalizedPlate.pivot);
    unattachedPlateScene = null;
    plateGroup.visible = false;

    mirrorWater = createMirrorWater({
      isMobile: initialIsMobile,
      seaSurfaceColor: tokens.seaSurface,
      seaRefractionColor: tokens.seaRefraction,
      seaCausticColor: tokens.seaCaustic,
      reflectivity: tokens.waterReflectivity,
      flowSpeed: tokens.waterFlowSpeed,
      causticStrength: tokens.causticStrength,
    });
    scene.add(mirrorWater.group);

    underwaterFinale = createUnderwaterFinale({
      isMobile: initialIsMobile,
      backdropTexture,
      edgeMaskColor: tokens.finaleEdgeMask,
      cyanColor: tokens.lightFinaleCyan,
      violetColor: tokens.lightFinaleViolet,
      raysColor: tokens.seaCaustic,
      shimmerOpacity: tokens.finaleShimmerOpacity,
      raysOpacity: tokens.finaleRaysOpacity,
      cyanIntensity: tokens.finaleCyanIntensity,
      violetIntensity: tokens.finaleVioletIntensity,
    });
    unattachedBackdropTexture = null;
    underwaterFinale.resize(camera, initialScale);
    scene.add(
      underwaterFinale.group,
      underwaterFinale.cyanRimLight,
      underwaterFinale.violetRimLight,
    );

    if (isDesktopPostProcessingEligible(win)) {
      postProcessing = createPostProcessing(
        renderer,
        scene,
        camera,
        initialWidth,
        initialHeight,
        {
          bloomStrength: tokens.bloomStrength,
          bloomRadius: tokens.bloomRadius,
          bloomThreshold: tokens.bloomThreshold,
          filmGrainIntensity: tokens.filmGrainIntensity,
          saturationBoost: tokens.saturationBoost,
        },
      );
    }

    await renderer.compileAsync(scene, camera);
  } catch {
    disposeUnattachedAssets();
    destroy();
    return null;
  }

  if (destroyed || signal?.aborted) {
    disposeUnattachedAssets();
    destroy();
    return null;
  }

  targetStoryP = computeStoryTarget();
  currentStoryP = targetStoryP;
  targetFinaleF = computeFinaleTarget();
  currentFinaleF = targetFinaleF;
  evaluateStoryCamera(currentStoryP, _pose, cameraTokens);
  camera.position.set(_pose.cameraX, _pose.cameraY, _pose.cameraZ);
  camera.lookAt(0, _pose.lookAtY, 0);
  camera.updateMatrixWorld();
  updateProjectionBounds();

  const ResizeObs = (win as unknown as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
  if (typeof ResizeObs === 'function') {
    resizeObserver = new ResizeObs(() => {
      handleResize();
    });
    resizeObserver.observe(stageEl);
  } else {
    win.addEventListener('resize', handleResize, { passive: true });
    windowResizeAttached = true;
  }

  if (isFinePointerDesktop) {
    win.addEventListener('pointermove', onPointerMove, { passive: true });
    pointerListenerAttached = true;
  }

  const InterObs = (win as unknown as { IntersectionObserver?: typeof IntersectionObserver })
    .IntersectionObserver;
  if (typeof InterObs === 'function') {
    intersectionObserver = new InterObs(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === storyBand) {
            storyInView = entry.isIntersecting;
          } else if (visitSection && entry.target === visitSection) {
            visitInView = entry.isIntersecting;
          } else if (footerSection && entry.target === footerSection) {
            footerInView = entry.isIntersecting;
          }
        }
        if (!anyRegionInView()) {
          stopLoop();
        } else if (!doc.hidden) {
          startLoop();
        }
      },
      { threshold: 0 },
    );
    intersectionObserver.observe(storyBand);
    if (visitSection) {
      intersectionObserver.observe(visitSection);
    }
    if (footerSection) {
      intersectionObserver.observe(footerSection);
    }
  }

  doc.addEventListener('visibilitychange', onVisibilityChange);

  doc.documentElement.dataset.sceneState = 'active';
  startLoop();

  return { destroy };
}
