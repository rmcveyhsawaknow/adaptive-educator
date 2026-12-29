// One tablet in a rotary tablet press: where the turret, the punches and the powder stand through one turn.
// No three.js. Lengths are in millimeters of the model, with y up, the floor of the press at y = 0 and the cut at
// z = 0. One unit of the model stands for about one centimeter. Parts, steps and texts are in
// content/models/rotary-press.json.
const { max, min, cos, sin, PI, hypot } = Math

export type Place = readonly [number, number, number]

/** The turret: where its axis stands, how far the dies are from it, and how wide and thick the table is. */
export const TURRET = { at: [0, 58, -48] as Place, ring: 30, table: 38, thick: 14 } as const
/** The top and the bottom face of the die table. A die bore is as deep as the table is thick. */
export const TOP = TURRET.at[1] + TURRET.thick / 2
export const BOT = TURRET.at[1] - TURRET.thick / 2
/** How many dies the turret carries, and where our die stands at the start of the cycle, in degrees. */
export const DIES = 6
export const START = 250
/** The radius of a die bore, and of the punch that runs in it. */
export const BORE = 4
export const PUNCH = 3.7

/** Where the fixed parts stand, in degrees around the turret. The die meets them in this order. */
export const STATION = {
  feed: [278, 332] as const,
  scraper: 350,
  pre: 40,
  main: 90,
  eject: [130, 152] as const,
  take: 180,
} as const

const clamp = (n: number, low = 0, high = 1) => min(max(n, low), high)
export const smooth = (share: number) => {
  const t = clamp(share)
  return t * t * (3 - 2 * t)
}
export const mix = (a: number, b: number, share: number) => a + (b - a) * share
export const between = (phase: number, from: number, to: number) => clamp((phase - from) / (to - from))
export const gap = (a: Place, b: Place) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
/** An angle brought into 0 to 360 degrees. */
export const turn = (deg: number) => ((deg % 360) + 360) % 360

/** Where a point on the ring of dies stands, at this angle and this height. */
export const ringAt = (deg: number, y: number, radius: number = TURRET.ring): Place => [
  TURRET.at[0] + radius * cos((deg * PI) / 180),
  y,
  TURRET.at[2] + radius * sin((deg * PI) / 180),
]

/** A track of heights by angle: between two keys the height eases from one to the other. */
type Key = readonly [number, number]
function track(keys: readonly Key[], deg: number): number {
  const at = turn(deg)
  const first = keys[0]!
  const last = keys[keys.length - 1]!
  let [before, after]: [Key, Key] = [first, keys[1] ?? first]
  if (at >= last[0]) [before, after] = [last, [first[0] + 360, first[1]]]
  else if (at < first[0]) [before, after] = [[last[0] - 360, last[1]], first]
  else {
    let i = 0
    while (i < keys.length - 2 && keys[i + 1]![0] <= at) i++
    ;[before, after] = [keys[i]!, keys[i + 1]!]
  }
  if (after[0] === before[0]) return before[1]
  return mix(before[1], after[1], smooth((at - before[0]) / (after[0] - before[0])))
}

/** The track of the lower punches: deep under the feed frame, up to the table top at the ejection cam. */
const LOWER: readonly Key[] = [
  [0, 58.8],
  [40, 59.8],
  [90, 60],
  [128, 60],
  [152, TOP],
  [198, TOP],
  [250, 61],
  [280, 57],
  [316, 57],
  [334, 58.8],
]
/** The track of the upper punches: high all the way round, down at the two pairs of rollers. */
const UPPER: readonly Key[] = [
  [0, 74],
  [22, 72],
  [40, 63.6],
  [58, 68],
  [90, 63],
  [110, 70],
  [130, 74],
  [250, 74],
]

/** The top face of a lower punch at this angle. */
export const lowerAt = (deg: number) => track(LOWER, deg)
/** The bottom face of an upper punch at this angle. */
export const upperAt = (deg: number) => track(UPPER, deg)
/** Where our die stands, in degrees, after this much of the cycle. */
export const dieAt = (phase: number) => START + 360 * phase
/** How far the turret has turned, in degrees. */
export const turretAt = (phase: number) => 360 * phase

/** How far the pipe from the hopper stands from the turret axis: inside the ring of dies, clear of the hub. */
export const FEED_PIPE = 21

/** The powder in our die: it is there from the feed frame until the main rollers have pressed it. */
export const POWDER = { from: 0.1, to: 0.5556 } as const
/** The tablet: pressed, lifted out, and swept off the lower punch into the chute. */
export const TABLET = { made: 0.5356, off: 0.811, gone: 0.95 } as const
/** Where the chute carries the tablet, from the take-off blade down into the bin. */
export const CHUTE: readonly Place[] = [
  ringAt(STATION.take, TOP + 1.2),
  [-40, TOP + 1.2, TURRET.at[2]],
  [-43, 52, TURRET.at[2]],
  [-43, 40, TURRET.at[2]],
]

/** A place along a line of points, by its length: 0 at its start, 1 at its end. */
export function along(line: readonly Place[], share: number): Place {
  const long = line.slice(1).map((b, i) => gap(b, line[i]!))
  let rest = clamp(share) * long.reduce((sum, n) => sum + n, 0)
  let i = 0
  while (i < long.length - 1 && rest > long[i]!) rest -= long[i++]!
  const [a, b, t] = [line[i]!, line[i + 1]!, long[i] ? rest / long[i]! : 0]
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
}

/** Where one of the three grains of powder in our die is, and how large: 0 when it is not there. */
export function powderAt(nth: number, phase: number): { at: Place; size: number } {
  const deg = dieAt(phase)
  const low = lowerAt(deg)
  const high = min(upperAt(deg), TOP)
  const lift = [0.3, 0.55, 0.78][nth] ?? 0.5
  const at = ringAt(deg, mix(low + 0.8, max(low + 1, high - 0.8), lift))
  const out = [
    [-2.4, -1.2],
    [2.6, 0.8],
    [0, 2.4],
  ][nth] ?? [0, 0]
  const size = min(
    1,
    between(phase, POWDER.from, POWDER.from + 0.04),
    between(phase, POWDER.to, POWDER.to - 0.03),
  )
  return { at: [at[0] + out[0]!, at[1], at[2] + out[1]!], size }
}

/** Where the grains fall from the hopper into the feed frame, and how large. */
export function feedAt(nth: number, phase: number): { at: Place; size: number } {
  const start = 0.12 + nth * 0.26
  const share = between(phase, start, start + 0.2)
  const mouth = ringAt(305, 78, FEED_PIPE)
  const floor = ringAt(305, TOP + 5, FEED_PIPE)
  return {
    at: [
      mix(mouth[0], floor[0], share) + nth - 1,
      mix(mouth[1], floor[1], share),
      mix(mouth[2], floor[2], share),
    ],
    size: min(1, share * 10, (1 - share) * 10),
  }
}

/** Where the tablet is, and how large: 0 before it is pressed and after it has left the model. */
export function tabletAt(phase: number): { at: Place; size: number } {
  const deg = dieAt(phase)
  const size = min(
    1,
    between(phase, TABLET.made, TABLET.made + 0.02),
    between(phase, TABLET.gone, TABLET.gone - 0.04),
  )
  if (phase <= TABLET.off) return { at: ringAt(deg, lowerAt(deg) + 1.2), size }
  return { at: along(CHUTE, smooth(between(phase, TABLET.off, TABLET.gone))), size }
}

/** How thick the tablet is at this moment: the gap between the two punches, once they have met the powder. */
export const thickAt = (phase: number) => {
  const deg = dieAt(phase)
  return min(upperAt(deg), TOP) - lowerAt(deg)
}
