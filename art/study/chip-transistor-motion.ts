// The sizes of one transistor on a chip, and what happens when: it is switched on, and then it is made. No three.js.
// Lengths are in nanometers of the real part. x runs from the source to the drain, y goes up, z runs along the gate.
// The texts are in content/models/chip-transistor.json.

const { floor, max, min } = Math
export const FRAMES = 240
/** The piece of the wafer that is shown */
export const WAFER = { half: 160, top: 70, deep: 90 }
export const TRENCH = { from: 125, deep: 30 }
/** The thin layer below the gate is drawn thicker than it is. */
export const GATE = { half: 30, oxide: 4, top: 120 }
export const RESIST = { top: 150 }
export const MASK = { low: 193, plate: 196, top: 204 }
export const GLASS = { top: 165 }
export const WIRE = { top: 183 }
export const CONTACT = { x: 78, half: 13, gate: 55 }
/** Source and drain go down in three slices. For each: its depth from and to, and where its side by the gate is. */
export const SLICES = [
  { from: 0, to: 12, in1: 26, in2: 27 },
  { from: 12, to: 24, in1: 27, in2: 33 },
  { from: 24, to: 34, in1: 33, in2: 50 },
] as const

// --- When ---
export const ON = [0.1, 0.35] as const
export const COATED = [0.4, 0.55] as const
export const LIT = 0.45
export const ETCH = [0.55, 0.65] as const
/** The bare film is eaten away between these two moments. */
export const EATEN = [0.5625, 0.6375] as const
export const IMPLANT = [0.65, 0.8] as const
export const DOPED = [0.6875, 0.725, 0.7625] as const
export const FILLED = [0.875, 0.95] as const

const isIn = (phase: number, [from, to]: readonly [number, number]) => phase >= from && phase < to
const share = (phase: number, [from, to]: readonly [number, number]) =>
  min(1, max(0, (phase - from) / (to - from)))
export const isOn = (phase: number) => isIn(phase, ON)
export const isCoated = (phase: number) => isIn(phase, COATED)
export const isLit = (phase: number) => phase >= LIT && phase < COATED[1]
export const isEtching = (phase: number) => isIn(phase, ETCH)
export const isImplanting = (phase: number) => isIn(phase, IMPLANT)
/** The glass with its wires is there before the story of making starts, and again after the implant. */
export const hasGlass = (phase: number) => phase < COATED[0] || phase >= IMPLANT[1]
export const hasWires = (phase: number) => phase < COATED[0] || phase >= FILLED[1]
/** How much of the film beside the gate is left */
export const filmLeft = (phase: number) =>
  phase >= COATED[0] && phase < EATEN[1] ? 1 - share(phase, EATEN) : 0
/** How many slices of the source and the drain are doped */
export const slicesAt = (phase: number) =>
  phase < COATED[0] ? SLICES.length : DOPED.filter((t) => phase >= t).length
/** How far the holes in the glass are filled with metal */
export const metalAt = (phase: number) => (phase < COATED[0] ? 1 : share(phase, FILLED))

/** The balls run a gap further in this many frames, and then stand where the next ones stood. */
export const LAP = 12
export const lapAt = (phase: number) => {
  const frame = phase * FRAMES
  return (frame - floor(frame / LAP + 1e-6) * LAP) / LAP
}
const laps = ([from, to]: readonly [number, number]) => {
  const list = []
  for (let frame = Math.ceil((from * FRAMES) / LAP) * LAP; frame <= to * FRAMES; frame += LAP)
    list.push(frame)
  return list.map((frame) => frame / FRAMES)
}
export const JUMPS = [
  ...ON,
  ...COATED,
  LIT,
  EATEN[1],
  ...IMPLANT,
  ...DOPED,
  FILLED[0],
  FILLED[1],
  ...laps(ON),
  ...laps(IMPLANT),
]
  .map((t) => Math.round(t * FRAMES) / FRAMES)
  .filter((t, i, all) => all.indexOf(t) === i)
  .sort((a, b) => a - b)
