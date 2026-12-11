export interface AdaptiveResolutionOptions {
  rawDpr: number;
  viewportWidth: number;
  mobileCap?: number;
  desktopCap?: number;
  floor?: number;
  stepFpsThreshold?: number;
  fallbackFpsThreshold?: number;
  fallbackDurationMs?: number;
  onScaleChange: (nextScale: number) => void;
  onPerformanceFallback: () => void;
}

export interface AdaptiveResolutionController {
  getScale(): number;
  getMaxScale(): number;
  getLadder(): readonly number[];
  recordFrame(deltaSec: number): void;
  resetWindow(): void;
  updateViewport(rawDpr: number, viewportWidth: number): void;
}

const DEFAULT_LADDER_RUNGS = [1.5, 1.25, 1.0, 0.85, 0.75];
const WINDOW_DURATION_SEC = 1.0;
const STEP_COOLDOWN_SEC = 1.5;

/**
 * Computes the maximum render scale cap for the active viewport:
 * min(devicePixelRatio, 1.5) on mobile (< 768 px) and min(devicePixelRatio, 2.0) on desktop.
 */
export function computeMaxRenderScale(
  rawDpr: number,
  viewportWidth: number,
  mobileCap = 1.5,
  desktopCap = 2.0,
): number {
  const safeDpr = Math.max(1, Number.isFinite(rawDpr) && rawDpr > 0 ? rawDpr : 1);
  const cap = viewportWidth < 768 ? mobileCap : desktopCap;
  return Math.min(safeDpr, Math.max(0.75, cap));
}

/**
 * Builds a deduplicated descending ladder of candidate render scales
 * bounded within [floor, maxScale].
 */
export function buildRenderScaleLadder(maxScale: number, floor = 0.75): number[] {
  const safeFloor = Math.max(0.5, floor);
  const safeMax = Math.max(safeFloor, maxScale);
  const candidates = [safeMax, ...DEFAULT_LADDER_RUNGS, safeFloor];
  const unique: number[] = [];

  for (const candidate of candidates) {
    const rounded = Math.round(Math.min(safeMax, Math.max(safeFloor, candidate)) * 100) / 100;
    if (!unique.some((existing) => Math.abs(existing - rounded) < 0.01)) {
      unique.push(rounded);
    }
  }

  unique.sort((a, b) => b - a);
  return unique;
}

/**
 * Monitors rolling active FPS windows, stepping resolution down toward the 0.75 floor
 * when average FPS drops below 50, and invoking onPerformanceFallback() cleanly if FPS
 * remains below 30 for 3000 ms even at the 0.75 floor.
 */
export function createAdaptiveResolutionController(
  options: AdaptiveResolutionOptions,
): AdaptiveResolutionController {
  const mobileCap = options.mobileCap ?? 1.5;
  const desktopCap = options.desktopCap ?? 2.0;
  const floor = options.floor ?? 0.75;
  const stepFpsThreshold = options.stepFpsThreshold ?? 50;
  const fallbackFpsThreshold = options.fallbackFpsThreshold ?? 30;
  const fallbackDurationSec = (options.fallbackDurationMs ?? 3000) / 1000;

  let maxScale = computeMaxRenderScale(options.rawDpr, options.viewportWidth, mobileCap, desktopCap);
  let ladder = buildRenderScaleLadder(maxScale, floor);
  let scaleIndex = 0;
  let currentScale = ladder[0];

  let skipWarmup = true;
  let windowFrames = 0;
  let windowElapsedSec = 0;
  let cooldownRemainingSec = 0;
  let lowFpsSustainedSec = 0;
  let fallbackTriggered = false;

  const resetWindow = () => {
    skipWarmup = true;
    windowFrames = 0;
    windowElapsedSec = 0;
    lowFpsSustainedSec = 0;
  };

  return {
    getScale() {
      return currentScale;
    },
    getMaxScale() {
      return maxScale;
    },
    getLadder() {
      return ladder;
    },
    resetWindow,
    updateViewport(rawDpr, viewportWidth) {
      maxScale = computeMaxRenderScale(rawDpr, viewportWidth, mobileCap, desktopCap);
      ladder = buildRenderScaleLadder(maxScale, floor);

      if (currentScale > maxScale) {
        scaleIndex = 0;
        currentScale = ladder[0];
        options.onScaleChange(currentScale);
      } else {
        // Re-align scaleIndex to closest rung <= currentScale
        const idx = ladder.findIndex((rung) => rung <= currentScale + 0.005);
        scaleIndex = idx >= 0 ? idx : ladder.length - 1;
        currentScale = ladder[scaleIndex];
      }
      resetWindow();
    },
    recordFrame(deltaSec) {
      if (fallbackTriggered || !Number.isFinite(deltaSec) || deltaSec <= 0) {
        return;
      }

      if (skipWarmup) {
        skipWarmup = false;
        return;
      }

      windowFrames += 1;
      windowElapsedSec += deltaSec;
      if (cooldownRemainingSec > 0) {
        cooldownRemainingSec = Math.max(0, cooldownRemainingSec - deltaSec);
      }

      if (windowElapsedSec < WINDOW_DURATION_SEC) {
        return;
      }

      const avgFps = windowFrames / windowElapsedSec;
      const elapsedWindow = windowElapsedSec;
      windowFrames = 0;
      windowElapsedSec = 0;

      const atFloor = scaleIndex >= ladder.length - 1;

      if (!atFloor && avgFps < stepFpsThreshold && cooldownRemainingSec <= 0) {
        scaleIndex += 1;
        currentScale = ladder[scaleIndex];
        cooldownRemainingSec = STEP_COOLDOWN_SEC;
        lowFpsSustainedSec = 0;
        options.onScaleChange(currentScale);
        return;
      }

      if (atFloor) {
        if (avgFps < fallbackFpsThreshold) {
          lowFpsSustainedSec += elapsedWindow;
          if (lowFpsSustainedSec >= fallbackDurationSec) {
            fallbackTriggered = true;
            options.onPerformanceFallback();
          }
        } else {
          lowFpsSustainedSec = 0;
        }
      } else {
        lowFpsSustainedSec = 0;
      }
    },
  };
}
