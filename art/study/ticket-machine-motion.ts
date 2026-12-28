// What happens in a ticket machine from the choice to the ticket. No three.js. Lengths in meters, a fifth of real size.
// The parts, steps and texts are in content/models/ticket-machine.json. The front of the machine faces +z.

/** From 0 to 1 between two moments, slow at both ends. */
export const between = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** An inch in the size of the model. */
export const INCH = 0.0254 / 5

export type Place = readonly [number, number, number]

/** The middle of the parts that a person touches, seen from the front, and half of their height. */
export const TOUCH = {
  screen: { x: -0.025, y: 0.203, half: 0.035 },
  keys: { x: -0.042, y: 0.148, half: 0.009 },
  card: { x: 0, y: 0.148, half: 0.009 },
  headphones: { x: 0.052, y: 0.145, half: 0.007 },
  slot: { x: 0.052, y: 0.224, half: 0.01 },
  pocket: { x: 0.012, y: 0.089, half: 0.0125 },
} as const

/** The front side of the machine, and the plane in which the coin and the paper are inside it. */
export const FRONT = 0.0505
export const INSIDE = 0.016

/** The coin: its size, where it is checked, and where it lies at the end. */
export const COIN = { radius: 0.008, thick: 0.0011, check: 0.188, box: 0.0425 }

/** The way of the coin. Its flat sides look to the left and right, as in the slot. */
export function coinAt(phase: number): { place: Place; seen: number } {
  const { x, y } = TOUCH.slot
  const inward = between(phase, 0.21, 0.265)
  const down = between(phase, 0.265, 0.3)
  const fall = Math.min(Math.max((phase - 0.36) / 0.09, 0), 1) ** 2
  return {
    place: [
      x,
      y + (COIN.check - y) * down + (COIN.box - COIN.check) * fall,
      0.072 + (INSIDE - 0.072) * inward,
    ],
    seen: between(phase, 0.18, 0.205) * (1 - between(phase, 0.955, 0.985)),
  }
}
/** How bright the check of the coin is. */
export const checkAt = (phase: number) => between(phase, 0.295, 0.305) * (1 - between(phase, 0.335, 0.35))

/** The ways from the screen and from the raised keys to the computer. */
export const WIRES: Record<'screen' | 'keys', Place[]> = {
  screen: [
    [-0.0625, 0.196, 0.036],
    [-0.0725, 0.19, 0.036],
    [-0.0755, 0.175, 0.036],
    [-0.0755, 0.082, 0.036],
    [-0.071, 0.066, 0.032],
    [-0.056, 0.0585, 0.024],
  ],
  keys: [
    [-0.0615, 0.146, 0.034],
    [-0.0685, 0.142, 0.035],
    [-0.0712, 0.132, 0.036],
    [-0.0712, 0.086, 0.036],
    [-0.066, 0.071, 0.033],
    [-0.05, 0.0585, 0.024],
  ],
}
/** How far the choice has come on its way to the computer, and how large its light is. */
export const choiceAt = (phase: number) => ({
  way: between(phase, 0.02, 0.17),
  seen: between(phase, 0.015, 0.03) * (1 - between(phase, 0.16, 0.18)),
})

/** The paper: the middle and radius of the roll, the height of the paper, the print head, the knife and the ticket. */
export const PAPER = {
  roll: [-0.05, 0.1045],
  radius: 0.0185,
  y: 0.123,
  head: -0.0125,
  knife: -0.005,
  long: 0.026,
} as const

/** How far the paper has come, in meters. It stops once the ticket is out. */
export const feedAt = (phase: number) => between(phase, 0.5, 0.72) * PAPER.long
/** What the ticket shows, as left and right ends from its middle. The right end comes out first. */
export const INK = { code: [0, 0.005], words: [-0.0115, -0.0007] } as const
/** How much of the ink is there, from its right end to the left. Paper gets dark only once it has passed the print head. */
export function inkAt(phase: number, kind: keyof typeof INK): number {
  const [left, right] = INK[kind]
  const head = PAPER.head - ticketAt(phase).place[0]
  return phase > 0.76 ? 1 : Math.min(Math.max((right - head) / (right - left), 0), 1)
}
/** The middle of the ticket, its slant and its size. It lies flat under the head, then it drops and stands. */
export function ticketAt(phase: number): { place: Place; slant: number; seen: number } {
  const fall = between(phase, 0.76, 0.85)
  const out = PAPER.knife + 0.0002 - PAPER.long / 2 + feedAt(phase)
  return {
    place: [
      out + (TOUCH.pocket.x - out) * fall,
      PAPER.y + 0.0003 + (0.0885 - PAPER.y) * fall,
      INSIDE + (0.0372 - INSIDE) * fall,
    ],
    slant: fall * (Math.PI / 2 - 0.22),
    seen: between(phase, 0.49, 0.5) * (1 - between(phase, 0.955, 0.985)),
  }
}
