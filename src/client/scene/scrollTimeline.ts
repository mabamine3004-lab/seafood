import { MathUtils } from 'three';

export type TimelineDomain = 'story' | 'curtain' | 'finale';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface TimelineCameraTokens {
  heroZ: number;
  catchZ: number;
  finaleZ: number;
  baseY?: number;
}

export interface EvaluatedCameraPose {
  cameraX: number;
  cameraY: number;
  cameraZ: number;
  lookAtY: number;
}

export interface TimelineKeyframe {
  readonly t: number;
  readonly fishPosDesktop: Vec3Tuple;
  readonly fishPosMobile: Vec3Tuple;
  /** How much to blend toward the dynamic Catch of the Day plate target X (0 = world, 1 = plate). */
  readonly plateTargetBlend: number;
  /** How much to blend toward the dynamic Catch of the Day plate target Y (0 = world, 1 = plate). */
  readonly plateTargetBlendY: number;
  readonly plateTargetOffsetY: number;
  readonly rotDeg: Vec3Tuple;
  readonly scaleMult: number;
  /** Blend between hero fish scale (0) and plated fish scale (1). */
  readonly platedScaleBlend: number;
  readonly cameraPos: Vec3Tuple;
  readonly lookAtY: number;
  readonly underwaterTint: number;
  readonly swimWeight: number;
  readonly waterOpacity: number;
  readonly underwaterCeilingOpacity: number;
  readonly finaleOpacity: number;
  readonly plateAppear: number;
}

export interface EvaluatedTimelinePose {
  fishX: number;
  fishY: number;
  fishZ: number;
  pitchRad: number;
  yawRad: number;
  rollRad: number;
  scale: number;
  cameraX: number;
  cameraY: number;
  cameraZ: number;
  lookAtY: number;
  underwaterTint: number;
  swimWeight: number;
  waterOpacity: number;
  underwaterCeilingOpacity: number;
  finaleOpacity: number;
  plateAppear: number;
}

export function createEmptyTimelinePose(): EvaluatedTimelinePose {
  return {
    fishX: 0,
    fishY: 0,
    fishZ: 0,
    pitchRad: 0,
    yawRad: 0,
    rollRad: 0,
    scale: 1,
    cameraX: 0,
    cameraY: 0.15,
    cameraZ: 6.2,
    lookAtY: 0,
    underwaterTint: 0,
    swimWeight: 1,
    waterOpacity: 1,
    underwaterCeilingOpacity: 0,
    finaleOpacity: 0,
    plateAppear: 0,
  };
}

/**
 * Story keyframes (p in [0, 1]) matching DESIGN.md Scroll Choreography Table:
 * hero scale-in -> calm horizontal drift -> restrained dive & tint -> arc to plate -> settled motionless.
 */
export const STORY_KEYFRAMES: readonly TimelineKeyframe[] = [
  {
    t: 0.0,
    fishPosDesktop: { x: 1.55, y: -0.05, z: 0.28 },
    fishPosMobile: { x: 0.04, y: 0.2, z: 0.28 },
    plateTargetBlend: 0,
    plateTargetBlendY: 0,
    plateTargetOffsetY: 0,
    rotDeg: { x: 0, y: 94, z: 0 },
    scaleMult: 1.32,
    platedScaleBlend: 0,
    cameraPos: { x: 0, y: 0.15, z: 6.2 },
    lookAtY: 0.0,
    underwaterTint: 0.0,
    swimWeight: 1.0,
    waterOpacity: 1.0,
    underwaterCeilingOpacity: 0.0,
    finaleOpacity: 0.0,
    plateAppear: 0.0,
  },
  {
    t: 0.02,
    fishPosDesktop: { x: 1.55, y: -0.05, z: 0.28 },
    fishPosMobile: { x: 0.04, y: 0.2, z: 0.28 },
    plateTargetBlend: 0,
    plateTargetBlendY: 0,
    plateTargetOffsetY: 0,
    rotDeg: { x: 0, y: 94, z: 0 },
    scaleMult: 1.0,
    platedScaleBlend: 0,
    cameraPos: { x: 0, y: 0.15, z: 6.2 },
    lookAtY: 0.0,
    underwaterTint: 0.0,
    swimWeight: 1.0,
    waterOpacity: 1.0,
    underwaterCeilingOpacity: 0.0,
    finaleOpacity: 0.0,
    plateAppear: 0.0,
  },
  {
    t: 0.2,
    fishPosDesktop: { x: 0.92, y: -0.02, z: 0.44 },
    fishPosMobile: { x: 0.0, y: 0.14, z: 0.4 },
    plateTargetBlend: 0,
    plateTargetBlendY: 0,
    plateTargetOffsetY: 0,
    rotDeg: { x: 2, y: 84, z: -4 },
    scaleMult: 1.0,
    platedScaleBlend: 0,
    cameraPos: { x: 0, y: 0.15, z: 6.2 },
    lookAtY: 0.0,
    underwaterTint: 0.0,
    swimWeight: 1.0,
    waterOpacity: 0.86,
    underwaterCeilingOpacity: 0.0,
    finaleOpacity: 0.0,
    plateAppear: 0.0,
  },
  {
    t: 0.31,
    fishPosDesktop: { x: 0.67, y: -0.18, z: 0.61 },
    fishPosMobile: { x: 0.1, y: 0.04, z: 0.56 },
    plateTargetBlend: 0,
    plateTargetBlendY: 0,
    plateTargetOffsetY: 0,
    rotDeg: { x: 10, y: 73, z: -19 },
    scaleMult: 1.24,
    platedScaleBlend: 0,
    cameraPos: { x: 0, y: 0.05, z: 5.92 },
    lookAtY: -0.05,
    underwaterTint: 0.35,
    swimWeight: 1.0,
    waterOpacity: 0.52,
    underwaterCeilingOpacity: 0.55,
    finaleOpacity: 0.0,
    plateAppear: 0.0,
  },
  {
    t: 0.42,
    fishPosDesktop: { x: 0.42, y: -0.34, z: 0.78 },
    fishPosMobile: { x: 0.18, y: -0.14, z: 0.72 },
    plateTargetBlend: 0,
    plateTargetBlendY: 0,
    plateTargetOffsetY: 0,
    rotDeg: { x: 18, y: 62, z: -34 },
    scaleMult: 1.04,
    platedScaleBlend: 0,
    cameraPos: { x: 0, y: -0.05, z: 5.65 },
    lookAtY: -0.1,
    underwaterTint: 0.65,
    swimWeight: 1.0,
    waterOpacity: 0.2,
    underwaterCeilingOpacity: 0.42,
    finaleOpacity: 0.0,
    plateAppear: 0.12,
  },
  {
    t: 0.55,
    fishPosDesktop: { x: 0.42, y: -0.34, z: 0.62 },
    fishPosMobile: { x: 0.12, y: -0.26, z: 0.58 },
    plateTargetBlend: 0.35,
    plateTargetBlendY: 0.5,
    plateTargetOffsetY: 0.22,
    rotDeg: { x: 2, y: 75, z: -23 },
    scaleMult: 1.18,
    platedScaleBlend: 0.35,
    cameraPos: { x: 0, y: 0.05, z: 5.42 },
    lookAtY: -0.04,
    underwaterTint: 0.3,
    swimWeight: 0.92,
    waterOpacity: 0.08,
    underwaterCeilingOpacity: 0.1,
    finaleOpacity: 0.0,
    plateAppear: 0.58,
  },
  {
    t: 0.68,
    fishPosDesktop: { x: 0.0, y: 0.0, z: 0.45 },
    fishPosMobile: { x: 0.0, y: 0.0, z: 0.45 },
    plateTargetBlend: 0.7,
    plateTargetBlendY: 1.0,
    plateTargetOffsetY: 0.26,
    rotDeg: { x: -6, y: 88, z: -12 },
    scaleMult: 1.0,
    platedScaleBlend: 0.7,
    cameraPos: { x: 0, y: 0.15, z: 5.2 },
    lookAtY: 0.0,
    underwaterTint: 0.0,
    swimWeight: 0.85,
    waterOpacity: 0.0,
    underwaterCeilingOpacity: 0.0,
    finaleOpacity: 0.0,
    plateAppear: 1.0,
  },
  {
    t: 0.88,
    fishPosDesktop: { x: 0.0, y: 0.0, z: 0.08 },
    fishPosMobile: { x: 0.0, y: 0.0, z: 0.08 },
    plateTargetBlend: 1.0,
    plateTargetBlendY: 1.0,
    plateTargetOffsetY: 0.06,
    rotDeg: { x: 22, y: 90, z: -78 },
    scaleMult: 1.0,
    platedScaleBlend: 1.0,
    cameraPos: { x: 0, y: 0.15, z: 5.0 },
    lookAtY: 0.0,
    underwaterTint: 0.0,
    swimWeight: 0.0,
    waterOpacity: 0.0,
    underwaterCeilingOpacity: 0.0,
    finaleOpacity: 0.0,
    plateAppear: 1.0,
  },
  {
    t: 1.0,
    fishPosDesktop: { x: 0.0, y: 0.0, z: 0.04 },
    fishPosMobile: { x: 0.0, y: 0.0, z: 0.04 },
    plateTargetBlend: 1.0,
    plateTargetBlendY: 1.0,
    plateTargetOffsetY: 0.0,
    rotDeg: { x: 25, y: 90, z: -81 },
    scaleMult: 1.0,
    platedScaleBlend: 1.0,
    cameraPos: { x: 0, y: 0.15, z: 5.0 },
    lookAtY: 0.0,
    underwaterTint: 0.0,
    swimWeight: 0.0,
    waterOpacity: 0.0,
    underwaterCeilingOpacity: 0.0,
    finaleOpacity: 0.0,
    plateAppear: 1.0,
  },
];

/**
 * Finale keyframes (f in [0, 1]) behind Visit us and Footer:
 * calm swim entry -> slow turn toward viewer above Footer links.
 */
export const FINALE_KEYFRAMES: readonly TimelineKeyframe[] = [
  {
    t: 0.0,
    fishPosDesktop: { x: -1.55, y: -0.42, z: -0.45 },
    fishPosMobile: { x: -0.95, y: 0.22, z: -0.25 },
    plateTargetBlend: 0,
    plateTargetBlendY: 0,
    plateTargetOffsetY: 0,
    rotDeg: { x: 4, y: -95, z: 5 },
    scaleMult: 0.94,
    platedScaleBlend: 0,
    cameraPos: { x: 0, y: 0.05, z: 5.8 },
    lookAtY: 0.0,
    underwaterTint: 0.8,
    swimWeight: 0.85,
    waterOpacity: 0.0,
    underwaterCeilingOpacity: 0.0,
    finaleOpacity: 1.0,
    plateAppear: 0.0,
  },
  {
    t: 0.45,
    fishPosDesktop: { x: 1.15, y: -0.24, z: 0.25 },
    fishPosMobile: { x: 0.16, y: 0.34, z: 0.25 },
    plateTargetBlend: 0,
    plateTargetBlendY: 0,
    plateTargetOffsetY: 0,
    rotDeg: { x: 4, y: -95, z: 5 },
    scaleMult: 1.08,
    platedScaleBlend: 0,
    cameraPos: { x: 0, y: 0.05, z: 5.8 },
    lookAtY: 0.0,
    underwaterTint: 0.8,
    swimWeight: 0.85,
    waterOpacity: 0.0,
    underwaterCeilingOpacity: 0.0,
    finaleOpacity: 1.0,
    plateAppear: 0.0,
  },
  {
    t: 1.0,
    fishPosDesktop: { x: 0.42, y: -0.32, z: 0.55 },
    fishPosMobile: { x: 0.04, y: 0.54, z: 0.48 },
    plateTargetBlend: 0,
    plateTargetBlendY: 0,
    plateTargetOffsetY: 0,
    rotDeg: { x: -3, y: -32, z: 0 },
    scaleMult: 1.15,
    platedScaleBlend: 0,
    cameraPos: { x: 0, y: 0.0, z: 5.6 },
    lookAtY: 0.0,
    underwaterTint: 0.85,
    swimWeight: 0.8,
    waterOpacity: 0.0,
    underwaterCeilingOpacity: 0.0,
    finaleOpacity: 1.0,
    plateAppear: 0.0,
  },
];

/**
 * Computes normalized [0, 1] scroll progress for the underwater finale across #visit and <footer>.
 */
export function computeFinaleScrollProgress(
  viewportHeight: number,
  visitTop: number,
  visitHeight: number,
  footerHeight: number,
): number {
  if (
    !Number.isFinite(viewportHeight) ||
    !Number.isFinite(visitTop) ||
    !Number.isFinite(visitHeight) ||
    !Number.isFinite(footerHeight)
  ) {
    return 0;
  }
  const span = visitHeight + footerHeight;
  if (span <= 0) {
    return visitTop < viewportHeight ? 1 : 0;
  }
  return MathUtils.clamp((viewportHeight - visitTop) / span, 0, 1);
}

/**
 * Resolves which scene domain owns the shared viewport canvas:
 * 'story' (#home/#catch), 'curtain' (occluded behind #menu/#about/#reservations), or 'finale' (#visit/<footer>).
 */
export function resolveSceneDomain(
  catchBottom: number,
  visitTop: number,
  viewportHeight: number,
): TimelineDomain {
  if (!Number.isFinite(catchBottom) || !Number.isFinite(visitTop) || !Number.isFinite(viewportHeight)) {
    return 'story';
  }
  if (catchBottom > 0) {
    return 'story';
  }
  if (visitTop < viewportHeight) {
    return 'finale';
  }
  return 'curtain';
}

function easeSmoothstep(t: number): number {
  const c = MathUtils.clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function findSegment(
  keyframes: readonly TimelineKeyframe[],
  progress: number,
): { a: TimelineKeyframe; b: TimelineKeyframe; alpha: number } {
  const clamped = MathUtils.clamp(progress, 0, 1);
  const last = keyframes.length - 1;

  if (clamped <= keyframes[0].t) {
    return { a: keyframes[0], b: keyframes[0], alpha: 0 };
  }
  if (clamped >= keyframes[last].t) {
    return { a: keyframes[last], b: keyframes[last], alpha: 0 };
  }

  for (let i = 0; i < last; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (clamped >= a.t && clamped <= b.t) {
      const span = b.t - a.t;
      const local = span > 1e-6 ? (clamped - a.t) / span : 0;
      return { a, b, alpha: easeSmoothstep(local) };
    }
  }

  return { a: keyframes[last], b: keyframes[last], alpha: 0 };
}

const DEFAULT_HERO_Z = 6.2;
const DEFAULT_CATCH_Z = 5.0;
const DEFAULT_FINALE_Z = 5.8;
const DEFAULT_CAMERA_Y = 0.15;

function resolveStoryCameraZ(rawZ: number, cameraTokens?: TimelineCameraTokens): number {
  if (!cameraTokens) {
    return rawZ;
  }
  const u = (DEFAULT_HERO_Z - rawZ) / (DEFAULT_HERO_Z - DEFAULT_CATCH_Z);
  return MathUtils.lerp(cameraTokens.heroZ, cameraTokens.catchZ, u);
}

function resolveFinaleCameraZ(rawZ: number, cameraTokens?: TimelineCameraTokens): number {
  if (!cameraTokens) {
    return rawZ;
  }
  return cameraTokens.finaleZ + (rawZ - DEFAULT_FINALE_Z);
}

function resolveCameraY(rawY: number, cameraTokens?: TimelineCameraTokens): number {
  if (!cameraTokens || cameraTokens.baseY === undefined) {
    return rawY;
  }
  return rawY + (cameraTokens.baseY - DEFAULT_CAMERA_Y);
}

/**
 * Evaluates only the story camera pose (position & lookAtY) in-place with zero allocations,
 * allowing DOM-to-world projection to run against the exact untilted keyframed camera.
 */
export function evaluateStoryCamera(
  progress: number,
  out: EvaluatedCameraPose,
  cameraTokens?: TimelineCameraTokens,
): EvaluatedCameraPose {
  const safeProgress = Number.isFinite(progress) ? progress : 0;
  const { a, b, alpha } = findSegment(STORY_KEYFRAMES, safeProgress);
  out.cameraX = MathUtils.lerp(a.cameraPos.x, b.cameraPos.x, alpha);
  out.cameraY = resolveCameraY(MathUtils.lerp(a.cameraPos.y, b.cameraPos.y, alpha), cameraTokens);
  out.cameraZ = resolveStoryCameraZ(MathUtils.lerp(a.cameraPos.z, b.cameraPos.z, alpha), cameraTokens);
  out.lookAtY = MathUtils.lerp(a.lookAtY, b.lookAtY, alpha);
  return out;
}

function evaluateKeyframesInto(
  keyframes: readonly TimelineKeyframe[],
  progress: number,
  isWide: boolean,
  plateX: number,
  plateY: number,
  plateRestY: number,
  plateScale: number,
  heroFishScale: number,
  out: EvaluatedTimelinePose,
  isFinale: boolean,
  cameraTokens?: TimelineCameraTokens,
): EvaluatedTimelinePose {
  const safeProgress = Number.isFinite(progress) ? progress : 0;
  const { a, b, alpha } = findSegment(keyframes, safeProgress);

  const posA = isWide ? a.fishPosDesktop : a.fishPosMobile;
  const posB = isWide ? b.fishPosDesktop : b.fishPosMobile;

  const baseAx = a.plateTargetBlend > 0
    ? MathUtils.lerp(posA.x, plateX, a.plateTargetBlend)
    : posA.x;
  const baseBx = b.plateTargetBlend > 0
    ? MathUtils.lerp(posB.x, plateX, b.plateTargetBlend)
    : posB.x;

  const restOrStageYa = a.t >= 0.99 ? plateRestY : plateY + a.plateTargetOffsetY;
  const restOrStageYb = b.t >= 0.99 ? plateRestY : plateY + b.plateTargetOffsetY;

  const baseAy = a.plateTargetBlendY > 0
    ? MathUtils.lerp(posA.y, restOrStageYa, a.plateTargetBlendY)
    : posA.y;
  const baseBy = b.plateTargetBlendY > 0
    ? MathUtils.lerp(posB.y, restOrStageYb, b.plateTargetBlendY)
    : posB.y;

  out.fishX = MathUtils.lerp(baseAx, baseBx, alpha);
  out.fishY = MathUtils.lerp(baseAy, baseBy, alpha);
  out.fishZ = MathUtils.lerp(posA.z, posB.z, alpha);

  out.pitchRad = MathUtils.degToRad(MathUtils.lerp(a.rotDeg.x, b.rotDeg.x, alpha));
  out.yawRad = MathUtils.degToRad(MathUtils.lerp(a.rotDeg.y, b.rotDeg.y, alpha));
  out.rollRad = MathUtils.degToRad(MathUtils.lerp(a.rotDeg.z, b.rotDeg.z, alpha));

  const platedFishScale = plateScale * 0.72;
  const baseScaleA = MathUtils.lerp(heroFishScale, platedFishScale, a.platedScaleBlend) * a.scaleMult;
  const baseScaleB = MathUtils.lerp(heroFishScale, platedFishScale, b.platedScaleBlend) * b.scaleMult;
  out.scale = MathUtils.lerp(baseScaleA, baseScaleB, alpha);

  out.cameraX = MathUtils.lerp(a.cameraPos.x, b.cameraPos.x, alpha);
  out.cameraY = resolveCameraY(MathUtils.lerp(a.cameraPos.y, b.cameraPos.y, alpha), cameraTokens);
  const rawCamZ = MathUtils.lerp(a.cameraPos.z, b.cameraPos.z, alpha);
  out.cameraZ = isFinale
    ? resolveFinaleCameraZ(rawCamZ, cameraTokens)
    : resolveStoryCameraZ(rawCamZ, cameraTokens);
  out.lookAtY = MathUtils.lerp(a.lookAtY, b.lookAtY, alpha);

  out.underwaterTint = MathUtils.lerp(a.underwaterTint, b.underwaterTint, alpha);
  out.swimWeight = MathUtils.lerp(a.swimWeight, b.swimWeight, alpha);
  out.waterOpacity = MathUtils.lerp(a.waterOpacity, b.waterOpacity, alpha);
  out.underwaterCeilingOpacity = MathUtils.lerp(
    a.underwaterCeilingOpacity,
    b.underwaterCeilingOpacity,
    alpha,
  );
  out.finaleOpacity = MathUtils.lerp(a.finaleOpacity, b.finaleOpacity, alpha);
  out.plateAppear = MathUtils.lerp(a.plateAppear, b.plateAppear, alpha);

  return out;
}

/**
 * Evaluates the story scroll timeline deterministically in-place with zero allocations.
 */
export function evaluateStoryTimeline(
  progress: number,
  isWide: boolean,
  platePos: Vec3Tuple,
  plateRestY: number,
  plateScale: number,
  heroFishScale: number,
  out: EvaluatedTimelinePose,
  cameraTokens?: TimelineCameraTokens,
): EvaluatedTimelinePose {
  return evaluateKeyframesInto(
    STORY_KEYFRAMES,
    progress,
    isWide,
    platePos.x,
    platePos.y,
    plateRestY,
    plateScale,
    heroFishScale,
    out,
    false,
    cameraTokens,
  );
}

/**
 * Evaluates the underwater finale scroll timeline deterministically in-place with zero allocations.
 */
export function evaluateFinaleTimeline(
  progress: number,
  isWide: boolean,
  heroFishScale: number,
  out: EvaluatedTimelinePose,
  cameraTokens?: TimelineCameraTokens,
): EvaluatedTimelinePose {
  return evaluateKeyframesInto(
    FINALE_KEYFRAMES,
    progress,
    isWide,
    0,
    0,
    0,
    1,
    heroFishScale,
    out,
    true,
    cameraTokens,
  );
}

/**
 * Computes bounded eased camera mouse tilt in radians, strictly clamped to <= maxDeg
 * and returning exact { x: 0, y: 0 } when disabled (touch / coarse pointer / reduced motion).
 */
export function computeBoundedMouseTilt(
  normX: number,
  normY: number,
  maxDeg: number,
  currentX: number,
  currentY: number,
  damping: number,
  delta: number,
  enabled: boolean,
): { x: number; y: number } {
  if (!enabled) {
    return { x: 0, y: 0 };
  }
  const safeMaxRad = MathUtils.degToRad(Math.max(0, maxDeg));
  const clampedNormX = MathUtils.clamp(Number.isFinite(normX) ? normX : 0, -1, 1);
  const clampedNormY = MathUtils.clamp(Number.isFinite(normY) ? normY : 0, -1, 1);
  const targetYaw = -clampedNormX * safeMaxRad;
  const targetPitch = -clampedNormY * safeMaxRad * 0.75;
  const safeDelta = Math.max(0, Math.min(Number.isFinite(delta) ? delta : 0, 0.1));
  const safeDamping = Math.max(0.1, Number.isFinite(damping) ? damping : 10);

  return {
    x: MathUtils.clamp(MathUtils.damp(currentX, targetPitch, safeDamping, safeDelta), -safeMaxRad, safeMaxRad),
    y: MathUtils.clamp(MathUtils.damp(currentY, targetYaw, safeDamping, safeDelta), -safeMaxRad, safeMaxRad),
  };
}
