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
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  SRGBColorSpace,
  Scene,
  Timer,
  Vector2,
  Vector3,
  WebGLRenderer,
  type AnimationAction,
  type Material,
  type Object3D,
  type SkinnedMesh,
  type Texture,
  type WebGLProgramParametersWithUniforms,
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

export interface SceneTokens {
  seaSurface: string;
  seaRefraction: string;
  seaCaustic: string;
  lightKeyWarm: string;
  lightSkyFill: string;
  lightSeaBounce: string;
  lightRimCoastal: string;
  loadTimeoutMs: number;
  dprMax: number;
  cameraFov: number;
  cameraNear: number;
  cameraFar: number;
  cameraHeroZ: number;
  cameraCatchZ: number;
  cameraY: number;
  exposure: number;
  envIntensity: number;
  keyIntensity: number;
  hemiIntensity: number;
  rimIntensity: number;
  shadowIntensity: number;
  fishRoughness: number;
  fishClearcoat: number;
  plateRoughness: number;
  waterRoughness: number;
  waterFresnel: number;
  causticStrength: number;
  scrollDamping: number;
  swimFrequency: number;
  swimAmplitude: number;
  waterExitStart: number;
  waterExitEnd: number;
  arcPeak: number;
  plateSettle: number;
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
  loadTimeoutMs: 20000,
  dprMax: 2,
  cameraFov: 38,
  cameraNear: 0.1,
  cameraFar: 45,
  cameraHeroZ: 6.2,
  cameraCatchZ: 5.0,
  cameraY: 0.15,
  exposure: 1.08,
  envIntensity: 0.72,
  keyIntensity: 2.6,
  hemiIntensity: 0.9,
  rimIntensity: 1.4,
  shadowIntensity: 0.65,
  fishRoughness: 0.34,
  fishClearcoat: 0.55,
  plateRoughness: 0.32,
  waterRoughness: 0.12,
  waterFresnel: 0.45,
  causticStrength: 0.28,
  scrollDamping: 7.5,
  swimFrequency: 3.4,
  swimAmplitude: 0.14,
  waterExitStart: 0.22,
  waterExitEnd: 0.58,
  arcPeak: 0.48,
  plateSettle: 0.88,
};

const _scratchNdc = new Vector3();
const _scratchRay = new Vector3();
const _scratchHeroPos = new Vector3();
const _scratchArcPos = new Vector3();
const _scratchPlatePos = new Vector3();
const _scratchLandPos = new Vector3();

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

/** Reads 3D camera, lighting, material, and journey tokens from DESIGN.md CSS properties. */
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
    loadTimeoutMs: parseCssDurationMs(
      styles?.getPropertyValue('--motion-scene-load-timeout') ?? '',
      DEFAULT_SCENE_TOKENS.loadTimeoutMs,
    ),
    dprMax: readCssNumber(styles, '--motion-scene-dpr-max', DEFAULT_SCENE_TOKENS.dprMax),
    cameraFov: readCssNumber(styles, '--motion-scene-camera-fov', DEFAULT_SCENE_TOKENS.cameraFov),
    cameraNear: readCssNumber(styles, '--motion-scene-camera-near', DEFAULT_SCENE_TOKENS.cameraNear),
    cameraFar: readCssNumber(styles, '--motion-scene-camera-far', DEFAULT_SCENE_TOKENS.cameraFar),
    cameraHeroZ: readCssNumber(styles, '--motion-scene-camera-hero-z', DEFAULT_SCENE_TOKENS.cameraHeroZ),
    cameraCatchZ: readCssNumber(styles, '--motion-scene-camera-catch-z', DEFAULT_SCENE_TOKENS.cameraCatchZ),
    cameraY: readCssNumber(styles, '--motion-scene-camera-y', DEFAULT_SCENE_TOKENS.cameraY),
    exposure: readCssNumber(styles, '--motion-scene-exposure', DEFAULT_SCENE_TOKENS.exposure),
    envIntensity: readCssNumber(styles, '--motion-scene-env-intensity', DEFAULT_SCENE_TOKENS.envIntensity),
    keyIntensity: readCssNumber(styles, '--motion-scene-key-intensity', DEFAULT_SCENE_TOKENS.keyIntensity),
    hemiIntensity: readCssNumber(styles, '--motion-scene-hemi-intensity', DEFAULT_SCENE_TOKENS.hemiIntensity),
    rimIntensity: readCssNumber(styles, '--motion-scene-rim-intensity', DEFAULT_SCENE_TOKENS.rimIntensity),
    shadowIntensity: readCssNumber(styles, '--motion-scene-shadow-intensity', DEFAULT_SCENE_TOKENS.shadowIntensity),
    fishRoughness: readCssNumber(styles, '--motion-scene-fish-roughness', DEFAULT_SCENE_TOKENS.fishRoughness),
    fishClearcoat: readCssNumber(styles, '--motion-scene-fish-clearcoat', DEFAULT_SCENE_TOKENS.fishClearcoat),
    plateRoughness: readCssNumber(styles, '--motion-scene-plate-roughness', DEFAULT_SCENE_TOKENS.plateRoughness),
    waterRoughness: readCssNumber(styles, '--motion-scene-water-roughness', DEFAULT_SCENE_TOKENS.waterRoughness),
    waterFresnel: readCssNumber(styles, '--motion-scene-water-fresnel', DEFAULT_SCENE_TOKENS.waterFresnel),
    causticStrength: readCssNumber(styles, '--motion-scene-caustic-strength', DEFAULT_SCENE_TOKENS.causticStrength),
    scrollDamping: readCssNumber(styles, '--motion-scene-scroll-damping', DEFAULT_SCENE_TOKENS.scrollDamping),
    swimFrequency: readCssNumber(styles, '--motion-scene-swim-frequency', DEFAULT_SCENE_TOKENS.swimFrequency),
    swimAmplitude: readCssNumber(styles, '--motion-scene-swim-amplitude', DEFAULT_SCENE_TOKENS.swimAmplitude),
    waterExitStart: readCssNumber(styles, '--motion-scene-journey-water-exit-start', DEFAULT_SCENE_TOKENS.waterExitStart),
    waterExitEnd: readCssNumber(styles, '--motion-scene-journey-water-exit-end', DEFAULT_SCENE_TOKENS.waterExitEnd),
    arcPeak: readCssNumber(styles, '--motion-scene-journey-arc-peak', DEFAULT_SCENE_TOKENS.arcPeak),
    plateSettle: readCssNumber(styles, '--motion-scene-journey-plate-settle', DEFAULT_SCENE_TOKENS.plateSettle),
  };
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

function createFishMaterialFromStandard(
  source: MeshStandardMaterial,
  tokens: SceneTokens,
  swimUniforms: {
    uSwimPhase: { value: number };
    uSwimAmp: { value: number };
    uMinZ: { value: number };
    uSpanZ: { value: number };
  },
): MeshPhysicalMaterial {
  const physical = new MeshPhysicalMaterial({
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
    roughness: tokens.fishRoughness,
    metalness: source.metalness,
    clearcoat: tokens.fishClearcoat,
    clearcoatRoughness: 0.22,
    side: source.side,
  });

  physical.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uSwimPhase = swimUniforms.uSwimPhase;
    shader.uniforms.uSwimAmp = swimUniforms.uSwimAmp;
    shader.uniforms.uMinZ = swimUniforms.uMinZ;
    shader.uniforms.uSpanZ = swimUniforms.uSpanZ;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uSwimPhase;
        uniform float uSwimAmp;
        uniform float uMinZ;
        uniform float uSpanZ;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float spineT = clamp((uMinZ + uSpanZ - transformed.z) / max(uSpanZ, 0.0001), 0.0, 1.0);
        float swayEnvelope = spineT * spineT;
        transformed.x += sin(uSwimPhase - spineT * 5.2) * swayEnvelope * uSwimAmp;`,
      );
  };
  physical.customProgramCacheKey = () => 'sea-bream-swim-v1';
  source.dispose();
  return physical;
}

function enhanceOceanMaterial(
  source: MeshStandardMaterial,
  tokens: SceneTokens,
  oceanUniforms: {
    uTime: { value: number };
    uWaterOpacity: { value: number };
    uFresnelColor: { value: Color };
    uCausticColor: { value: Color };
    uFresnelStrength: { value: number };
    uCausticStrength: { value: number };
    uPatchMinXZ: { value: Vector2 };
    uPatchSizeXZ: { value: Vector2 };
  },
): MeshStandardMaterial {
  source.color.set(tokens.seaSurface);
  source.roughness = tokens.waterRoughness;
  source.metalness = 0.08;
  source.transparent = true;
  source.depthWrite = false;

  source.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uTime = oceanUniforms.uTime;
    shader.uniforms.uWaterOpacity = oceanUniforms.uWaterOpacity;
    shader.uniforms.uFresnelColor = oceanUniforms.uFresnelColor;
    shader.uniforms.uCausticColor = oceanUniforms.uCausticColor;
    shader.uniforms.uFresnelStrength = oceanUniforms.uFresnelStrength;
    shader.uniforms.uCausticStrength = oceanUniforms.uCausticStrength;
    shader.uniforms.uPatchMinXZ = oceanUniforms.uPatchMinXZ;
    shader.uniforms.uPatchSizeXZ = oceanUniforms.uPatchSizeXZ;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform vec2 uPatchMinXZ;
        uniform vec2 uPatchSizeXZ;
        varying vec3 vOceanWorldPos;
        varying vec2 vOceanPatchUv;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vOceanPatchUv = clamp((transformed.xz - uPatchMinXZ) / max(uPatchSizeXZ, vec2(0.0001)), 0.0, 1.0);
        float swellA = sin(vOceanPatchUv.x * 12.566 + uTime * 1.15) * cos(vOceanPatchUv.y * 9.424 - uTime * 0.85);
        float swellB = sin((vOceanPatchUv.x + vOceanPatchUv.y) * 18.85 - uTime * 1.65);
        float swellScale = max(uPatchSizeXZ.x, uPatchSizeXZ.y) * 0.5;
        transformed.y += (swellA * 0.02 + swellB * 0.009) * swellScale;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vOceanWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWaterOpacity;
        uniform vec3 uFresnelColor;
        uniform vec3 uCausticColor;
        uniform float uFresnelStrength;
        uniform float uCausticStrength;
        varying vec3 vOceanWorldPos;
        varying vec2 vOceanPatchUv;`,
      )
      .replace(
        '#include <opaque_fragment>',
        `float fresnelTerm = pow(1.0 - max(dot(normalize(normal), normalize(vViewPosition)), 0.0), 3.0);
        float waveA = sin(vOceanWorldPos.x * 2.7 + sin(vOceanWorldPos.z * 2.1 + uTime * 1.15) + uTime * 0.9);
        float waveB = cos(vOceanWorldPos.z * 3.4 - cos(vOceanWorldPos.x * 1.8 - uTime * 0.85) - uTime * 0.7);
        float causticBand = smoothstep(0.45, 0.96, (waveA * 0.5 + waveB * 0.5) * 0.5 + 0.5);
        float edgeFadeX = smoothstep(0.0, 0.24, vOceanPatchUv.x) * smoothstep(1.0, 0.76, vOceanPatchUv.x);
        float edgeFadeZ = smoothstep(0.0, 0.28, vOceanPatchUv.y) * smoothstep(1.0, 0.72, vOceanPatchUv.y);
        outgoingLight = mix(outgoingLight, uFresnelColor, fresnelTerm * uFresnelStrength);
        outgoingLight += uCausticColor * causticBand * uCausticStrength * 0.5;
        diffuseColor.a *= uWaterOpacity * edgeFadeX * edgeFadeZ;
        #include <opaque_fragment>`,
      );
  };
  source.customProgramCacheKey = () => 'atlantic-ocean-surface-v3';
  source.needsUpdate = true;
  return source;
}

/**
 * Mounts and runs the single shared WebGL sea-to-plate 3D scene inside `.coastal-story-band`.
 * Loaded exclusively via dynamic `import()` when device eligibility passes.
 */
export async function mountCoastalScene(
  doc: Document = document,
  win: Window = window,
  signal?: AbortSignal,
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
  const headerEl = doc.querySelector<HTMLElement>('#site-header');

  if (!storyBand || !stageEl || !canvasEl || !heroSection || !catchSection || !catchStage) {
    return null;
  }

  let tokens = readSceneTokens(doc, win);

  const stageRect0 = stageEl.getBoundingClientRect();
  const initialWidth = Math.max(1, stageRect0.width || win.innerWidth || 1280);
  const initialHeight = Math.max(1, stageRect0.height || win.innerHeight || 800);

  const renderer = new WebGLRenderer({
    canvas: canvasEl,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(win.devicePixelRatio || 1, tokens.dprMax));
  renderer.setSize(initialWidth, initialHeight, false);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = tokens.exposure;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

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
  let mixer: AnimationMixer | null = null;
  let swimAction: AnimationAction | null = null;
  let envRenderTarget: WebGLRenderTarget | null = null;
  let loadTimeoutId: number | null = null;
  let abortCleanup: (() => void) | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let intersectionObserver: IntersectionObserver | null = null;
  let windowResizeAttached = false;

  const fishGroup = new Group();
  const plateGroup = new Group();
  const oceanGroup = new Group();
  scene.add(oceanGroup, plateGroup, fishGroup);

  const swimUniforms = {
    uSwimPhase: { value: 0 },
    uSwimAmp: { value: tokens.swimAmplitude },
    uMinZ: { value: -0.5 },
    uSpanZ: { value: 1.0 },
  };

  const oceanUniforms = {
    uTime: { value: 0 },
    uWaterOpacity: { value: 1 },
    uFresnelColor: { value: new Color(tokens.seaRefraction) },
    uCausticColor: { value: new Color(tokens.seaCaustic) },
    uFresnelStrength: { value: tokens.waterFresnel },
    uCausticStrength: { value: tokens.causticStrength },
    uPatchMinXZ: { value: new Vector2(-0.5, -0.5) },
    uPatchSizeXZ: { value: new Vector2(1, 1) },
  };

  let currentProgress = 0;
  let targetProgress = 0;
  let plateWorldScale = 1.5;
  let plateNormHeight = 0.14;
  let fishSwimAmpScale = 1;
  let stageWidth = initialWidth;
  let stageHeight = initialHeight;

  const computeCurrentTargetProgress = (): number => {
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

  const handleResize = () => {
    if (destroyed) {
      return;
    }
    tokens = readSceneTokens(doc, win);
    const rect = stageEl.getBoundingClientRect();
    stageWidth = Math.max(1, rect.width || win.innerWidth || stageWidth);
    stageHeight = Math.max(1, rect.height || win.innerHeight || stageHeight);
    camera.aspect = stageWidth / stageHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(win.devicePixelRatio || 1, tokens.dprMax));
    renderer.setSize(stageWidth, stageHeight, false);
    updateProjectionBounds();
  };

  const stopLoop = () => {
    if (!loopRunning) {
      return;
    }
    loopRunning = false;
    renderer.setAnimationLoop(null);
  };

  const animate = () => {
    if (destroyed || doc.hidden || !storyInView) {
      stopLoop();
      return;
    }

    timer.update();
    const delta = Math.min(timer.getDelta(), 0.1);
    const elapsed = timer.getElapsed();

    targetProgress = computeCurrentTargetProgress();
    currentProgress = MathUtils.damp(currentProgress, targetProgress, tokens.scrollDamping, delta);
    const p = MathUtils.clamp(currentProgress, 0, 1);

    camera.position.z = MathUtils.lerp(
      tokens.cameraHeroZ,
      tokens.cameraCatchZ,
      MathUtils.smoothstep(p, 0.35, 1.0),
    );
    camera.position.y = tokens.cameraY;
    camera.updateMatrixWorld();

    const { frustumWidth, frustumHeight } = updateProjectionBounds();
    const isWide = (win.innerWidth || stageWidth) >= 768;

    // 1. Ocean surface swells beneath the swimming fish and recedes across waterExitStart -> waterExitEnd
    const waterFade =
      1 - MathUtils.smoothstep(p, tokens.waterExitStart, tokens.waterExitEnd);
    oceanUniforms.uTime.value = elapsed;
    oceanUniforms.uWaterOpacity.value = waterFade * 0.88;
    oceanGroup.visible = waterFade > 0.005;
    oceanGroup.position.set(
      isWide ? 0.14 * frustumWidth : 0,
      (isWide ? -0.1 : 0.1) * frustumHeight - (1 - waterFade) * 1.15,
      -0.2,
    );
    oceanGroup.rotation.set(0.24, 0, 0);

    // 2. Ceramic plate rises cleanly inside .catch-stage
    const plateAppear = MathUtils.smoothstep(p, tokens.waterExitStart, 0.72);
    plateGroup.visible = plateAppear > 0.005;
    plateGroup.position.set(
      _scratchPlatePos.x,
      _scratchPlatePos.y - (1 - plateAppear) * 0.45,
      0,
    );
    plateGroup.scale.setScalar(plateWorldScale * MathUtils.lerp(0.86, 1.0, plateAppear));
    plateGroup.rotation.set(MathUtils.lerp(0.24, 0.44, plateAppear), 0, 0);

    // 3. Sea bream swims in the coastal swells -> unobstructed arc -> plated on ceramic dish
    const heroX = isWide ? 0.22 * frustumWidth : 0;
    const heroY = isWide ? -0.04 * frustumHeight : 0.18 * frustumHeight;
    _scratchHeroPos.set(heroX, heroY + Math.sin(elapsed * 1.4) * 0.04, 0.25);

    const arcPeakT = MathUtils.clamp(tokens.arcPeak, 0.1, 0.9);
    const arcMidX = MathUtils.lerp(heroX, _scratchPlatePos.x, arcPeakT) + (isWide ? 0.12 : 0.18);
    const arcMidY = Math.max(heroY, _scratchPlatePos.y) + 0.34;
    _scratchArcPos.set(arcMidX, arcMidY, 0.72);

    const plateRestY = _scratchPlatePos.y + plateNormHeight * plateWorldScale * 0.34;
    _scratchLandPos.set(_scratchPlatePos.x, plateRestY, 0.04);

    const oneMinusT = 1 - p;
    const u = p;
    fishGroup.position.set(
      oneMinusT * oneMinusT * _scratchHeroPos.x +
        2 * oneMinusT * u * _scratchArcPos.x +
        u * u * _scratchLandPos.x,
      oneMinusT * oneMinusT * _scratchHeroPos.y +
        2 * oneMinusT * u * _scratchArcPos.y +
        u * u * _scratchLandPos.y,
      oneMinusT * oneMinusT * _scratchHeroPos.z +
        2 * oneMinusT * u * _scratchArcPos.z +
        u * u * _scratchLandPos.z,
    );

    const heroFishScale = isWide ? 1.55 : 1.08;
    const platedFishScale = plateWorldScale * 0.72;
    fishGroup.scale.setScalar(MathUtils.lerp(heroFishScale, platedFishScale, p));

    // Swim undulation tapers smoothly to 0 as the fish settles on the plate
    const swimWeight = 1 - MathUtils.smoothstep(p, 0.72, 0.94);
    swimUniforms.uSwimPhase.value = elapsed * tokens.swimFrequency * Math.PI * 2;
    swimUniforms.uSwimAmp.value = swimAction
      ? 0
      : tokens.swimAmplitude * fishSwimAmpScale * swimWeight;
    if (mixer && swimAction) {
      swimAction.setEffectiveWeight(swimWeight);
      mixer.update(delta);
    }

    const settleBlend = MathUtils.smoothstep(p, tokens.plateSettle, 1.0);
    const leapPitch = Math.sin(p * Math.PI) * -0.24;
    const yawSwim = Math.PI * 0.52;
    const yawPlated = Math.PI * 0.5;
    fishGroup.rotation.set(
      MathUtils.lerp(leapPitch, 0.44, settleBlend),
      MathUtils.lerp(yawSwim, yawPlated, settleBlend),
      MathUtils.lerp(0, -1.42, settleBlend),
    );

    renderer.render(scene, camera);
  };

  const startLoop = () => {
    if (destroyed || loopRunning || doc.hidden || !storyInView) {
      return;
    }
    loopRunning = true;
    timer.update();
    renderer.setAnimationLoop(animate);
  };

  const onVisibilityChange = () => {
    if (doc.hidden) {
      stopLoop();
    } else if (storyInView) {
      startLoop();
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
    doc.removeEventListener('visibilitychange', onVisibilityChange);
    canvasEl.removeEventListener('webglcontextlost', onContextLost);

    if (mixer) {
      mixer.stopAllAction();
      mixer.uncacheRoot(mixer.getRoot());
      mixer = null;
      swimAction = null;
    }

    timer.dispose();

    disposeObjectSubtree(scene);
    if (envRenderTarget) {
      envRenderTarget.texture?.dispose();
      envRenderTarget.dispose?.();
      envRenderTarget = null;
      scene.environment = null;
    } else if (scene.environment) {
      scene.environment.dispose();
      scene.environment = null;
    }

    renderer.dispose();
    renderer.forceContextLoss();
    canvasEl.remove();
    doc.documentElement.dataset.sceneState = 'fallback';
  };

  function onContextLost(event: Event) {
    event.preventDefault();
    destroy();
  }

  canvasEl.addEventListener('webglcontextlost', onContextLost);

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
  loadTimeoutId = win.setTimeout(() => {
    manager.abort();
  }, tokens.loadTimeoutMs);

  const onAbort = () => {
    manager.abort();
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

  let fishGltf: GLTF;
  let plateGltf: GLTF;
  let oceanGltf: GLTF;

  try {
    [fishGltf, plateGltf, oceanGltf] = await Promise.all([
      loader.loadAsync('/models/sea-bream.glb'),
      loader.loadAsync('/models/ceramic-plate.glb'),
      loader.loadAsync('/models/ocean-surface.glb'),
    ]);
  } catch {
    destroy();
    return null;
  } finally {
    if (loadTimeoutId !== null) {
      win.clearTimeout(loadTimeoutId);
      loadTimeoutId = null;
    }
  }

  if (destroyed || signal?.aborted) {
    disposeObjectSubtree(fishGltf.scene);
    disposeObjectSubtree(plateGltf.scene);
    disposeObjectSubtree(oceanGltf.scene);
    destroy();
    return null;
  }

  try {
    // Normalize & wire fish (centered vertically around its spine for natural plating)
    const normalizedFish = normalizeModelBounds(fishGltf.scene, 1.0, true);
    normalizedFish.pivot.traverse((child) => {
      if ((child as Mesh).isMesh) {
        const mesh = child as Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = false;
        mesh.frustumCulled = false;
        mesh.geometry.computeBoundingBox();
        const geomBox = mesh.geometry.boundingBox;
        if (geomBox) {
          const geomSpanZ = Math.max(0.0001, geomBox.max.z - geomBox.min.z);
          swimUniforms.uMinZ.value = geomBox.min.z;
          swimUniforms.uSpanZ.value = geomSpanZ;
          fishSwimAmpScale = geomSpanZ / Math.max(0.0001, normalizedFish.size.z);
          swimUniforms.uSwimAmp.value = tokens.swimAmplitude * fishSwimAmpScale;
        }
        const stdMat = mesh.material as MeshStandardMaterial;
        if (stdMat && (stdMat as MeshStandardMaterial).isMeshStandardMaterial) {
          mesh.material = createFishMaterialFromStandard(stdMat, tokens, swimUniforms);
        }
      }
    });
    fishGroup.add(normalizedFish.pivot);

    if (fishGltf.animations && fishGltf.animations.length > 0) {
      mixer = new AnimationMixer(normalizedFish.pivot);
      swimAction = mixer.clipAction(fishGltf.animations[0]);
      swimAction.setLoop(LoopRepeat, Infinity);
      swimAction.play();
      normalizedFish.pivot.traverse((child) => {
        if ((child as SkinnedMesh).isSkinnedMesh) {
          child.frustumCulled = false;
        }
      });
    }

    // Normalize & wire ceramic plate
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
    plateGroup.visible = false;

    // Normalize & wire ocean surface
    const normalizedOcean = normalizeModelBounds(oceanGltf.scene, 1.0);
    normalizedOcean.pivot.scale.set(7.6, 2.2, 5.2);
    normalizedOcean.pivot.traverse((child) => {
      if ((child as Mesh).isMesh) {
        const mesh = child as Mesh;
        mesh.receiveShadow = true;
        mesh.castShadow = false;
        mesh.frustumCulled = false;
        mesh.geometry.computeBoundingBox();
        const geomBox = mesh.geometry.boundingBox;
        if (geomBox) {
          oceanUniforms.uPatchMinXZ.value.set(geomBox.min.x, geomBox.min.z);
          oceanUniforms.uPatchSizeXZ.value.set(
            Math.max(0.0001, geomBox.max.x - geomBox.min.x),
            Math.max(0.0001, geomBox.max.z - geomBox.min.z),
          );
        }
        const mat = mesh.material as MeshStandardMaterial;
        if (mat && mat.isMeshStandardMaterial) {
          mesh.material = enhanceOceanMaterial(mat, tokens, oceanUniforms);
        }
      }
    });
    oceanGroup.add(normalizedOcean.pivot);

    await renderer.compileAsync(scene, camera);
  } catch {
    destroy();
    return null;
  }

  if (destroyed || signal?.aborted) {
    destroy();
    return null;
  }

  // Prime initial transforms before fade-in
  targetProgress = computeCurrentTargetProgress();
  currentProgress = targetProgress;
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

  const InterObs = (win as unknown as { IntersectionObserver?: typeof IntersectionObserver })
    .IntersectionObserver;
  if (typeof InterObs === 'function') {
    intersectionObserver = new InterObs(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === storyBand) {
            storyInView = entry.isIntersecting;
            if (!storyInView) {
              stopLoop();
            } else if (!doc.hidden) {
              startLoop();
            }
          }
        }
      },
      { threshold: 0 },
    );
    intersectionObserver.observe(storyBand);
  }

  doc.addEventListener('visibilitychange', onVisibilityChange);

  doc.documentElement.dataset.sceneState = 'active';
  startLoop();

  return { destroy };
}
