// The sizes of a bearing bracket that is made in three ways, and what happens when. No three.js. Lengths in millimeters
// of the real part. x runs along the shaft, y goes up from the foot, z runs along the foot. The texts are in
// content/models/three-brackets.json.

const { cos, floor, max, min, PI, sin, sqrt } = Math
export const FRAMES = 240
/** The foot, and the hole for the bearing */
export const FOOT = { wide: 40, long: 100, bolt: 38, boltRadius: 4.5 }
export const BORE = { y: 50, radius: 15 }
/** Where the three stand */
export const PLACE = { cut: -78, cast: 0, print: 78 }
/** The block that the first one is cut from. It is 2 mm too high, so that its top is cut as well. */
export const BLOCK = { high: 77 }
export const CUT = { foot: 12, half: 25, outer: 25 }
/** Foot, web and ring of the casting. `raw` is the hole before the last cuts, `spare` the metal below the foot. */
export const CAST = { foot: 10, web: 4, deep: 22, outer: 24, raw: 13, spare: 2 }
export const FEEDER = { half: 7, top: 97 }
export const PRINT = { outer: 21, foot: 3, layers: 28, stages: 9, top: 71 }
export const LAYER = PRINT.top / PRINT.layers

// --- When ---
/** Pieces of the block in the order in which they are cut away, with the moment when each is gone */
export const PIECES = {
  'front-top': 0.175,
  'front-low': 0.225,
  'back-top': 0.275,
  'back-low': 0.3,
  corners: 0.325,
  plug: 0.35,
} as const
export type PieceName = keyof typeof PIECES
export const CUTTING = [0.125, 0.35] as const
export const MOLD = [0.375, 0.525] as const
export const RAW = [0.525, 0.65] as const
export const PRINTING = [0.675, 0.9] as const
/** The supports are broken off, and the hole gets its last cut. */
export const FREE = 0.95

const isIn = (phase: number, [from, to]: readonly [number, number]) => phase >= from && phase < to
const share = (phase: number, from: number, to: number) => min(1, max(0, (phase - from) / (to - from)))
export const isCutting = (phase: number) => isIn(phase, CUTTING)
export const isLeft = (name: PieceName, phase: number) => phase >= CUTTING[0] && phase < PIECES[name]
export const isMold = (phase: number) => isIn(phase, MOLD)
export const isRaw = (phase: number) => isIn(phase, RAW)
export const isPrinting = (phase: number) => isIn(phase, PRINTING)
export const hasSupports = (phase: number) => phase >= PRINTING[0] && phase < FREE

/** How high the metal stands in the mold */
export const levelAt = (phase: number) => FEEDER.top * share(phase, 0.39, 0.5)
/** Layers that are done, in steps of a stage */
export const stageOf = (layer: number) => floor((layer * PRINT.stages) / PRINT.layers)
export const stageAt = (phase: number) =>
  phase < PRINTING[0] || phase >= PRINTING[1]
    ? PRINT.stages
    : 1 + floor(share(phase, ...PRINTING) * PRINT.stages + 1e-6)
/** The top of the printed part at this moment */
export const printedTo = (phase: number) => {
  const done = stageAt(phase)
  let layer = 0
  while (layer < PRINT.layers && stageOf(layer) < done) layer++
  return layer * LAYER
}

type Place = readonly [x: number, y: number, z: number]
/** The hole is cut from the side. */
export const isSideways = (phase: number) => phase >= PIECES.corners && phase < PIECES.plug
/** The tip of the cutter. It swings to and fro over the piece that it is cutting. */
export function cutterAt(phase: number): Place {
  const swing = 12 * sin(phase * 2 * PI * 40)
  if (phase < PIECES['front-low']) return [swing, phase < PIECES['front-top'] ? 66 : 34, 38]
  if (phase < PIECES['back-low']) return [swing, phase < PIECES['back-top'] ? 66 : 34, -38]
  if (!isSideways(phase)) return [swing, 76, 0]
  // The hole runs sideways, so the cutter comes from the side and goes around in it.
  const turn = phase * 2 * PI * 60
  return [-20 + 40 * share(phase, PIECES.corners, PIECES.plug), BORE.y + 7 * cos(turn), 7 * sin(turn)]
}

/**
 * One layer of the printed bracket, as pieces of its half with z above 0: from z1 to z2, and from x1 to x2. The foot
 * is hollow in its middle layer. Two legs lean together at 45 degrees, and the ring stands on them.
 */
export function layerAt(layer: number): (readonly [z1: number, z2: number, x1: number, x2: number])[] {
  const half = FOOT.wide / 2
  const y = (layer + 0.5) * LAYER
  if (layer < PRINT.foot) return [[0, FOOT.long / 2, -half, half]]
  const up = y - PRINT.foot * LAYER
  const meet = BORE.y - PRINT.outer
  if (y < meet) {
    const middle = 4 + (meet - PRINT.foot * LAYER - up)
    return [[max(0, middle - 5), middle + 5, -half, half]]
  }
  const chord = (r: number) => sqrt(max(0, r * r - (y - BORE.y) ** 2))
  const out = max(chord(PRINT.outer), y < BORE.y ? min(9 + (y - meet), PRINT.outer) : 0)
  return [[chord(BORE.radius), out, -half, half]]
}
/** The walls of the foot in its hollow layer */
export const WALLS = [-18, -9, 0, 9, 18] as const

// --- How much metal ---
const STEEL = 7.85e-6 // kg for each cubic millimeter
const ring = (outer: number, inner: number) => PI * (outer ** 2 - inner ** 2) * FOOT.wide
const bolts = (thick: number) => 2 * PI * FOOT.boltRadius ** 2 * thick
export const mass = {
  block: STEEL * FOOT.wide * FOOT.long * BLOCK.high,
  cut:
    STEEL *
    (FOOT.wide * FOOT.long * CUT.foot -
      bolts(CUT.foot) +
      FOOT.wide * 2 * CUT.half * (BORE.y - CUT.foot) +
      ring(CUT.outer, BORE.radius) / 2 -
      (PI * BORE.radius ** 2 * FOOT.wide) / 2),
  cast:
    STEEL *
    (FOOT.wide * FOOT.long * CAST.foot -
      bolts(CAST.foot) +
      ring(CAST.outer, BORE.radius) +
      2 * CAST.web * 2 * CAST.deep * 19),
  print: (() => {
    let volume = 0
    for (let i = 0; i < PRINT.layers; i++)
      for (const [z1, z2, x1, x2] of layerAt(i))
        volume += 2 * (z2 - z1) * (i === 1 ? WALLS.length * 4 : x2 - x1) * LAYER
    return STEEL * volume
  })(),
}

export const JUMPS = [
  ...CUTTING,
  ...Object.values(PIECES),
  ...MOLD,
  ...RAW,
  ...PRINTING,
  FREE,
  ...Array.from({ length: PRINT.stages }, (_, i) => PRINTING[0] + ((i + 1) * 0.225) / PRINT.stages),
]
  .map((t) => Math.round(t * FRAMES) / FRAMES)
  .filter((t, i, all) => t > 0 && t < 1 && all.indexOf(t) === i)
  .sort((a, b) => a - b)
