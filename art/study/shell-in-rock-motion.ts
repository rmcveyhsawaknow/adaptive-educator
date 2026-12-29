// How a sea shell ends up in the rock of a dry hill. No three.js. Lengths in millimeters. The parts, steps and texts
// are in content/models/shell-in-rock.json.

const { max, min, PI, sin } = Math

export const [WIDE, DEEP] = [100, 35]
/** The layers from the bottom to the top, and when the ones that are new pile up. */
export const LAYERS = [
  { part: 'old-rock', name: 'old-rock', from: 0, to: 18 },
  { part: 'sea-layer', name: 'sea-low', from: 18, to: 34 },
  { part: 'sea-layer', name: 'sea-high', from: 34, to: 57, grows: [0.22, 0.3] },
  { part: 'swamp-layer', name: 'swamp', from: 57, to: 78, grows: [0.42, 0.48] },
  { part: 'sand-layer', name: 'sand', from: 78, to: 98, grows: [0.6, 0.67] },
] as const
/** The surface of the sea, while there is one. */
export const SEA = 118
/** The two shells lie on the first mud. One ends up under the hill, and one at the open slope. */
export const SHELLS = [
  { x: -52, swims: 98 },
  { x: 44, swims: 84 },
] as const
export const RADIUS = 10
export const LIES = 34 + RADIUS

export const between = (phase: number, from: number, to: number) => {
  const t = min(max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

export const FRAMES = 200
/** From here on, the picture is the one of the start again. */
export const AGAIN = 0.97
/** The shell has turned to stone. */
export const STONE = 0.69
export const JUMPS = [STONE, AGAIN]
/** At the start again, it stands still for a moment. */
const real = (phase: number) => (phase >= AGAIN ? 0 : phase)

export const grownAt = (layer: number, phase: number) => {
  const { grows } = LAYERS[layer] as { grows?: readonly [number, number] }
  return grows ? between(real(phase), ...grows) : 1
}
/** How high the pile of layers is, before anything is worn. */
export const pileAt = (phase: number) =>
  max(
    ...LAYERS.map(({ from, to }, i) =>
      grownAt(i, phase) > 0 ? from + (to - from) * grownAt(i, phase) : 0,
    ),
  )

/** The ground at the end: a flat top on the left, a slope, and a low place with a river on the right. */
export const groundAt = (x: number) => 98 - 56 * between(x, -14, 44) - 19 * between(x, 44, 88)
export const RIVER = { from: 84, to: WIDE, high: 24.5 }
export const wornAt = (phase: number) => between(real(phase), 0.75, 0.84)
/** Where a point of a layer goes when it is worn. Upper layers go a little lower, so that no two faces share a place. */
export const wornTo = (x: number, y: number, layer: number) => min(y, groundAt(x) - 0.3 * layer)

/** How much of the sea is there, from 0 to 1. */
export const seaAt = (phase: number) => 1 - between(real(phase), 0.35, 0.41)
/** The soft body: there while the animal lives, and gone soon after. */
export const softAt = (phase: number) => 1 - between(real(phase), 0.17, 0.205)
export const isStone = (phase: number) => real(phase) >= STONE
/** The middle of a shell. It swims, then it sinks, and then it stays. */
export const shellAt = (shell: number, phase: number) => {
  const { x, swims } = SHELLS[shell]!
  const time = real(phase)
  const alive = 1 - between(time, 0.11, 0.17)
  return { x, y: LIES + (swims - LIES) * alive + 2 * alive * sin((2 * PI * time) / 0.11) }
}
/** The ferns of the swamp grow, and are covered. */
export const fernsAt = (phase: number) => between(real(phase), 0.475, 0.5) * (real(phase) < 0.6 ? 1 : 0)
export const printsAt = (phase: number) => (real(phase) >= 0.485 ? 1 : 0)
/** What is there today: grass, trees and a river. */
export const todayAt = (phase: number) => between(real(phase), 0.83, 0.86)
