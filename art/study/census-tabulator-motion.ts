// How one punched card is counted in a Hollerith machine of 1890, as phases of one cycle. No three.js. Lengths are in
// meters on a small display model. The parts, steps and texts are in content/models/census-tabulator.json.

const smooth = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** The top of the desk, and the hard rubber plate of the press on it. The cut goes through its middle, at z = 0. */
export const DESK = { top: 0.1, left: -0.122, right: 0.085, back: -0.1, front: 0.055 } as const
export const PLATE = { x: 0.029, top: 0.128, wide: 0.096, half: 0.034, cup: 0.0115, fill: 0.006 } as const
export const PINS = {
  columns: 8,
  apart: 0.0096,
  rows: [-0.0204, -0.0102, 0, 0.0102, 0.0204],
  long: 0.036,
} as const
/** The columns of the middle row where the card has a hole. */
export const HOLES = [1, 4, 6] as const
export const CARD = { wide: 0.084, deep: 0.052, thick: 0.0008 } as const
export const columnAt = (i: number) => (i - (PINS.columns - 1) / 2) * PINS.apart

/** How far the press is open, in meters above its lowest place. */
export const openAt = (phase: number) => 0.034 * (1 - smooth(phase, 0.12, 0.24) + smooth(phase, 0.5, 0.6))
/** The tip of a pin above the top of the plate. A pin over paper is stopped by the card and slides into its box. */
export const tipAt = (phase: number, hole: boolean) => {
  const free = openAt(phase) - 0.0078
  return hole ? free : Math.max(free, CARD.thick + 0.0002)
}
/** The pins touch the mercury, so the current can flow. */
export const touches = (phase: number) => tipAt(phase, true) < PLATE.fill - PLATE.cup + 0.0005

/** The current, from 0 to 1. */
export const currentAt = (phase: number) =>
  touches(phase) ? smooth(phase, 0.27, 0.3) - smooth(phase, 0.46, 0.49) : 0
/** A hand jumps on when its magnet pulls. At the end of the cycle all hands are set back to zero. */
export const countAt = (phase: number) => smooth(phase, 0.33, 0.36) - smooth(phase, 0.95, 0.99)

/** The box for sorting stands on the right. Its lid springs open together with the count. */
export const SORT = {
  left: 0.105,
  slot: 0.0108,
  wide: 0.088,
  columns: 2,
  rows: 13,
  back: -0.08,
  top: 0.1,
  open: 5,
} as const
export const slotAt = (row: number) => SORT.back + SORT.slot * (row + 0.5)
export const lidAt = (phase: number) => 1.9 * (smooth(phase, 0.33, 0.37) - smooth(phase, 0.79, 0.85))

/** The place of the card, how far it is turned upright, and its size. A new card comes in at the end. */
export const cardAt = (phase: number) => {
  const flat = PLATE.top + CARD.thick / 2 + 0.0001
  if (phase >= 0.78)
    return {
      x: PLATE.x - 0.1 * (1 - smooth(phase, 0.84, 0.94)),
      y: flat,
      z: 0,
      turn: 0,
      size: smooth(phase, 0.78, 0.84),
    }
  const go = smooth(phase, 0.6, 0.7)
  const down = smooth(phase, 0.7, 0.76)
  return {
    x: PLATE.x + (SORT.left + SORT.wide / 2 - PLATE.x) * go,
    y: flat + 0.012 * go * (1 - down) - 0.055 * down + 0.012 * Math.sin(Math.PI * go),
    z: slotAt(SORT.open) * go + 0,
    turn: (Math.PI / 2) * go,
    size: phase > 0.765 ? 0 : 1,
  }
}
