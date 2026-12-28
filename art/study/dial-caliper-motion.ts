// How a dial caliper measures a pin. Lengths in meters. No three.js. The parts, steps and texts are in
// content/models/dial-caliper.json. The beam lies along x, and the dial faces z.

const { PI } = Math

export const INCH = 0.0254
/** Teeth of the pinion in the rack, of the large gear on its shaft, and of the gear that carries the needle. */
export const TEETH = { pinion: 10, large: 48, needle: 12 }
/** The needle goes around once for each tenth of an inch. */
export const TURN = 0.1 * INCH
/** How far the slider moves while the pinion turns once. */
const ROLL = (TURN * TEETH.large) / TEETH.needle
/** From one tooth of the rack to the next. */
export const PITCH = ROLL / TEETH.pinion
/** Radius where the teeth meet, and of the thumb wheel, which rolls along the lower edge of the beam. */
export const REACH = { pinion: ROLL / (2 * PI), large: 0.006, needle: 0.0015, thumb: 0.0052 }

/** Width of the pin, and how far the jaws open to let it in. */
export const PIN = 0.437 * INCH
export const WIDE = 0.5 * INCH

/** 0 before `from`, 1 after `to`, and an even slide between them. */
const slide = (phase: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (phase - from) / (to - from)))

/** How far the jaws are apart when the cycle stands at `phase`, from 0 to 1. */
export const openAt = (phase: number) =>
  WIDE * (slide(phase, 0.04, 0.28) - slide(phase, 0.82, 0.99)) -
  (WIDE - PIN) * (slide(phase, 0.44, 0.52) - slide(phase, 0.7, 0.75))

/** How far the pin has come in, from 0 to 1. It is only on its way while the jaws are wide open. */
export const pinAt = (phase: number) => slide(phase, 0.3, 0.38) - slide(phase, 0.75, 0.82)

/** The angle of the pinion and of the large gear. The rack lies above them. */
export const pinionAt = (phase: number) => openAt(phase) / REACH.pinion
/** The angle of the thumb wheel. The beam lies above it, too. */
export const thumbAt = (phase: number) => openAt(phase) / REACH.thumb
/** The angle of the needle, from the top. Below 0 it has turned the way of a clock. */
export const needleAt = (phase: number) => (-2 * PI * openAt(phase)) / TURN
