// One run of a stirred-tank bioreactor: how warm the broth is, how high it stands, how many cells are in it, where the
// air bubbles are, and what the probes read. No three.js, so a test can read it. Lengths are in centimeters of the
// model, with y up and the floor of the skid at y = 0. The cut takes away the front, where z is above 0. Parts, steps
// and texts are in content/models/bioreactor.json.
const { max, min, cos, sin, PI, hypot, round } = Math

export type Place = readonly [number, number, number]

/** The tank: where its axis stands, how wide it is inside, and the floor and the rim of the inside. */
export const VESSEL = { at: [0, 0, 0] as Place, r: 24, floor: 34, rim: 130 } as const
/** The ring of holes the air comes out of, and the two sets of blades on the shaft. */
export const SPARGER = { r: 12, y: 48 } as const
export const BLADES = { lower: 62, upper: 94, r: 11, count: 4, pitch: 45 } as const
/** How fast the shaft turns, in turns of the cycle. */
export const STIRS = 14
/** How many cells and bubbles are drawn. */
export const CELLS = 7
export const BUBBLES = 5

const clamp = (n: number, low = 0, high = 1) => min(max(n, low), high)
export const smooth = (share: number) => {
  const t = clamp(share)
  return t * t * (3 - 2 * t)
}
export const mix = (a: number, b: number, share: number) => a + (b - a) * share
export const between = (phase: number, from: number, to: number) => clamp((phase - from) / (to - from))
export const gap = (a: Place, b: Place) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
/** A place on a circle round the axis of the tank, by its angle in degrees. */
export const ringAt = (deg: number, y: number, radius: number): Place => [
  radius * cos((deg * PI) / 180),
  y,
  radius * sin((deg * PI) / 180),
]

/** The moments of the run, as shares of the cycle. */
export const RUN = {
  warm: 0.08,
  seed: 0.2,
  air: 0.34,
  feed: 0.56,
  hold: 0.72,
  harvest: 0.88,
  empty: 0.98,
} as const

/** How high the broth stands, measured from the floor of the inside. */
export function levelAt(phase: number): number {
  const filled = mix(0, 52, smooth(between(phase, 0, RUN.warm)))
  const fed = mix(0, 20, smooth(between(phase, RUN.feed - 0.06, RUN.feed + 0.06)))
  const drained = mix(0, 72, smooth(between(phase, RUN.harvest, RUN.empty)))
  return max(0, filled + fed - drained)
}
/** The top of the broth, in the lengths the shapes are built in. */
export const surfaceAt = (phase: number) => VESSEL.floor + levelAt(phase)

/** How warm the broth is, in degrees Celsius. It is warmed to 37 and held there, and cooled once it is harvested. */
export function heatAt(phase: number): number {
  const warmed = mix(20, 37, smooth(between(phase, 0.01, RUN.warm)))
  const cooled = mix(0, 17, smooth(between(phase, RUN.harvest, RUN.empty)))
  return warmed - cooled
}

/** How many cells there are, as a share of the most the run reaches. They double while there is food, then level off. */
export function growthAt(phase: number): number {
  if (phase < RUN.seed) return 0
  const early = smooth(between(phase, RUN.seed, RUN.feed))
  const late = smooth(between(phase, RUN.feed, RUN.harvest))
  const emptied = smooth(between(phase, RUN.harvest + 0.04, 1))
  return clamp(0.08 + 0.52 * early + 0.4 * late) * (1 - emptied)
}

/** How much oxygen is left in the broth, in percent of what air can dissolve. The controller holds it at 50. */
export function oxygenAt(phase: number): number {
  if (phase < RUN.seed) return 100
  const dip = 50 * smooth(between(phase, RUN.seed, RUN.air))
  const slip =
    8 * smooth(between(phase, RUN.feed, RUN.hold)) * (1 - smooth(between(phase, RUN.hold, RUN.harvest)))
  const back = 50 * smooth(between(phase, RUN.empty, 1))
  return round((100 - dip - slip + back) * 10) / 10
}

/** What the pH probe reads. The cells make acid as they grow, and the controller brings it back to 7.1. */
export function acidAt(phase: number): number {
  if (phase < RUN.seed) return 7.1
  const drift = 0.25 * smooth(between(phase, RUN.air, RUN.hold))
  const corrected = 0.25 * smooth(between(phase, RUN.hold - 0.04, RUN.hold + 0.08))
  return round((7.1 - drift + corrected) * 100) / 100
}

/** Where the shaft stands, in degrees. It turns while the run goes on, and stops once the tank is empty. */
export const stirAt = (phase: number) => (360 * STIRS * clamp(phase, 0, RUN.empty)) / RUN.empty

/** Where a cell floats, and how large it is drawn. The cells are carried round by the stirring. */
export function cellAt(nth: number, phase: number): { at: Place; size: number } {
  const grown = growthAt(phase)
  const shown = clamp((grown * CELLS - nth) / 0.6)
  const level = levelAt(phase)
  if (shown <= 0 || level < 4) return { at: [0, VESSEL.floor, 0], size: 0 }
  // No orbit reaches the baffles (in to 17.6), and the ones that pass blade height (60 to 96) stay
  // outside the blades, which reach out to 9.9.
  const ring = [5, 13, 12.5, 15, 11, 16, 12][nth] ?? 10
  const high = [0.22, 0.55, 0.78, 0.34, 0.66, 0.44, 0.95][nth] ?? 0.5
  const deg = stirAt(phase) * (0.3 + ring / 60) + nth * 51
  const up = min(level * high, max(level - 2.2, 0))
  return { at: ringAt(deg, VESSEL.floor + up, ring), size: shown }
}

/** Where an air bubble is on its way up from the sparger, and how large. Bubbles only rise once the air is on. */
export function bubbleAt(nth: number, phase: number): { at: Place; size: number } {
  const on = between(phase, RUN.air - 0.08, RUN.air)
  const level = levelAt(phase)
  if (on <= 0 || level < 6 || phase > RUN.harvest + 0.04) return { at: [0, VESSEL.floor, 0], size: 0 }
  const share = (phase * 7 + nth / BUBBLES) % 1
  const deg = 24 + nth * 72 + stirAt(phase) * 0.2
  const y = mix(SPARGER.y + 1.6, VESSEL.floor + level - 1.4, share)
  const size = on * (1 - smooth(between(share, 0.88, 1)))
  return { at: ringAt(deg, y, SPARGER.r + 1.5 * sin(share * PI * 2 + nth)), size }
}

/** How much of the broth has run out to the harvest bottle, as a share of the full tank. */
export const harvestAt = (phase: number) => smooth(between(phase, RUN.harvest, RUN.empty))
