// A gearbox with two steps, one above the other: how many teeth, how large, how fast. No three.js.
// Lengths in millimeters. The shafts lie along x. The texts are in content/models/two-stage-gearbox.json.

const { acos, PI, sin, tan } = Math
export const FRAMES = 120
/** The driving gear and the driven one of each step. A tooth is as large as its `module` says. */
export const STAGES = [
  { module: 2.5, teeth: [17, 51], x: -27, wide: 24, hand: 1 },
  { module: 3.5, teeth: [17, 51], x: 23, wide: 40, hand: -1 },
] as const
/** Half of what the two gears of a step have as diameters is how far their shafts are apart. */
export const apart = ({ module, teeth }: (typeof STAGES)[number]) => (module * (teeth[0] + teeth[1])) / 2
/** The height of each shaft: slow, middle and fast */
export const SHAFTS = {
  slow: { y: 0, r: 23, bearing: { inner: 22, outer: 45, wide: 22, balls: 10 } },
  middle: { y: apart(STAGES[1]), r: 17, bearing: { inner: 16, outer: 34, wide: 18, balls: 9 } },
  fast: {
    y: apart(STAGES[1]) + apart(STAGES[0]),
    r: 13,
    bearing: { inner: 12, outer: 27, wide: 15, balls: 8 },
  },
} as const
export type ShaftId = keyof typeof SHAFTS

/** Turns of each shaft in one round of the model. Neighbors turn in opposite directions. */
export const TURNS: Record<ShaftId, number> = { fast: 9, middle: -3, slow: 1 }
/** The balls run round at about 0.4 of the speed of the shaft, a whole number of places in one round. */
export const ballTurns = (id: ShaftId) => {
  const { balls } = SHAFTS[id].bearing
  return Math.round(TURNS[id] * 0.4 * balls) / balls
}

/** Half of the angle that a tooth takes at a radius, from the curve of its flank (an involute, 20 degrees) */
export function halfTooth(teeth: number, module: number, radius: number) {
  const pitch = (teeth * module) / 2
  const base = pitch * Math.cos(PI / 9)
  const curve = (angle: number) => tan(angle) - angle
  const at = radius <= base ? 0 : acos(base / radius)
  // A little thinner than half of the room, so that the teeth of two gears do not touch on both sides
  return (PI / (2 * teeth)) * 0.96 + curve(PI / 9) - curve(at)
}
/** Oil stands so high that only the large gear of the slow shaft dips in. */
export const OIL = -70
/** The room inside the housing */
export const ROOM = { x: 58, low: -104, high: 244, z: 104 }
/** Drops that the large gear throws up: a place around the shaft and a distance from it */
export const DROPS = Array.from({ length: 26 }, (_, i) => ({
  angle: (i / 26) * 2 * PI,
  r: 89 + 6 * sin(i * 2.4),
  // On both sides of the large gear, where they pass the small one
  x: i % 2 ? 47 : -1,
}))
