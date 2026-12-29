// Quality rules. No three.js and no DOM here, so they are tested in Node.

export type QualityTier = 'low' | 'medium' | 'high'

/** `auto` starts from the device and follows the measured frame time. A fixed tier is the learner's choice. */
export type QualityMode = 'auto' | QualityTier

export interface QualitySettings {
  readonly tier: QualityTier
  /** Upper limit for the drawing buffer scale. The device's own pixel ratio is used when it is lower. */
  readonly maxPixelRatio: number
  readonly shadows: boolean
}

export const QUALITY: Readonly<Record<QualityTier, QualitySettings>> = {
  low: { tier: 'low', maxPixelRatio: 1, shadows: false },
  medium: { tier: 'medium', maxPixelRatio: 1.5, shadows: false },
  high: { tier: 'high', maxPixelRatio: 2, shadows: true },
}

export const TIERS: readonly QualityTier[] = ['low', 'medium', 'high']

export interface DeviceCapability {
  /** Logical processor count. Undefined when the browser hides it. */
  cores?: number
  /** Approximate memory in GB. Only some browsers report it. */
  memoryGB?: number
  /** The main pointer is a finger, which means a phone or a tablet. */
  touch: boolean
  maxTextureSize: number
}

/** First guess before any frame has been measured. It leans low, because the frame time can raise it. */
export function pickTier({
  cores = 4,
  memoryGB = 4,
  touch,
  maxTextureSize,
}: DeviceCapability): QualityTier {
  if (cores <= 2 || memoryGB <= 2 || maxTextureSize < 4096) return 'low'
  if (touch || cores < 8 || memoryGB < 8 || maxTextureSize < 8192) return 'medium'
  return 'high'
}

/** The floor is 30 frames per second. A tier that cannot hold it is dropped. */
const SLOW_FRAME_MS = 1000 / 30 + 1
/** A tier must run near 60 frames per second before a higher one is tried. */
const FAST_FRAME_MS = 1000 / 55
const WINDOW_MS = 2000
const MIN_FRAMES = 10
const FAST_WINDOWS_TO_RAISE = 4

/**
 * Follows the measured frame time and moves the tier. The median of each window is used, so one long frame
 * while a scene loads does not count. A tier that proved too slow is not tried again, so the picture settles.
 */
export class FrameGovernor {
  #tier: QualityTier
  #ceiling: number = TIERS.length - 1
  #frames: number[] = []
  #elapsed = 0
  #fastWindows = 0

  constructor(tier: QualityTier) {
    this.#tier = tier
  }

  get tier(): QualityTier {
    return this.#tier
  }

  /** Forgets the current window. Call after a pause or a scene change. */
  reset(): void {
    this.#frames = []
    this.#elapsed = 0
    this.#fastWindows = 0
  }

  /**
   * Adds one frame. Returns true when the tier changed. When frames are slow, `lighten` may first make something else
   * lighter. It returns false when there is nothing left.
   */
  sample(frameMs: number, lighten: () => boolean = () => false): boolean {
    this.#frames.push(frameMs)
    this.#elapsed += frameMs
    if (this.#elapsed < WINDOW_MS || this.#frames.length < MIN_FRAMES) return false

    const median = this.#frames.sort((a, b) => a - b)[this.#frames.length >> 1]
    this.#frames = []
    this.#elapsed = 0
    this.#fastWindows = median <= FAST_FRAME_MS ? this.#fastWindows + 1 : 0

    const level = TIERS.indexOf(this.#tier)
    if (median > SLOW_FRAME_MS && lighten()) return false
    if (median > SLOW_FRAME_MS && level > 0) {
      this.#ceiling = level - 1
      return this.#move(level - 1)
    }
    if (this.#fastWindows >= FAST_WINDOWS_TO_RAISE && level < this.#ceiling) return this.#move(level + 1)
    return false
  }

  #move(level: number): boolean {
    this.#tier = TIERS[level]
    this.reset()
    return true
  }
}
