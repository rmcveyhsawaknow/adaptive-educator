// The head of a ground finch that cracks a hard seed. Drawn about ten times its true size.
// No three.js. Lengths in meters. The parts, steps and texts are in content/models/finch-head.json.
import { ramp } from './animal-cell-motion.ts'

const { cos, hypot, sin } = Math
export type Flat = readonly [number, number]

/** The joint of the lower jaw, and where things are on the closed jaw, seen from the joint */
export const JOINT: Flat = [-0.03, 0.1]
/** The muscle pulls at one place, and the seed lies twice as far from the joint. */
export const PULLS: Flat = [0.03, 0.004]
/** How far the muscle lies to the side, at the jaw and at the skull */
export const ASIDE = { jaw: 0.017, skull: 0.036 }
export const SEED: Flat = [0.06, 0.0113]
export const REACH = 2
/** Where the muscle holds on to the skull */
export const HOLDS: Flat = [-0.058, 0.135]
/** Half the height of the seed */
export const SEED_HALF = 0.0125
/** The size of the soft part inside */
export const KERNEL = 0.0072

export const TIMES = {
  open: [0.04, 0.14],
  take: [0.12, 0.24],
  hold: [0.27, 0.36],
  press: [0.42, 0.54],
  crack: [0.6, 0.625],
  aside: [0.66, 0.71],
  fall: [0.71, 0.8],
  eaten: [0.76, 0.81],
  close: [0.82, 0.92],
} as const
const during = (phase: number, name: keyof typeof TIMES) => ramp(phase, TIMES[name][0], TIMES[name][1])

/** The lower jaw opens this far around its joint. The upper beak lifts a little, too. */
export const WIDE = 0.46
/** At this angle, both halves of the beak touch the seed. */
export const TOUCH = 0.31
export const LIFT = 0.1
export function jaw(phase: number) {
  const open = during(phase, 'open') * WIDE
  const held = open + (TOUCH - open) * during(phase, 'hold')
  const down = held * (1 - during(phase, 'close'))
  return { down, up: LIFT * during(phase, 'open') * (1 - during(phase, 'close')) }
}
/** A place on the lower jaw, after it has turned by `down` */
export const onJaw = ([x, y]: Flat, down: number): Flat => [
  JOINT[0] + x * cos(down) + y * sin(down),
  JOINT[1] - x * sin(down) + y * cos(down),
]
const stretched = (down: number) => {
  const [x, y] = onJaw(PULLS, down)
  return [x - HOLDS[0], y - HOLDS[1], ASIDE.jaw - ASIDE.skull] as const
}
export const REST_LONG = hypot(...stretched(0))
export function muscle(phase: number) {
  const way = stretched(jaw(phase).down)
  const long = hypot(...way)
  // A muscle that pulls gets thicker. When it is stretched, it gets thinner.
  const pull = during(phase, 'press') * (1 - during(phase, 'crack'))
  return { way, long, thick: (REST_LONG / long) ** 0.5 * (1 + 0.14 * pull) }
}

/** How much of the turn of the jaw the skin at a place follows: all at the chin, none at the skull and the neck */
export const follows = (x: number, y: number) =>
  ramp(x, -0.05, -0.008) * (1 - ramp(y, 0.1, 0.122)) * ramp(y, 0.045, 0.08)

/** The seed comes from the front, lies between the halves of the beak, and breaks in two. */
export function seed(phase: number) {
  const place = onJaw([SEED[0], SEED[1] + SEED_HALF], TOUCH)
  const take = during(phase, 'take')
  const at: Flat = [place[0] + 0.1 * (1 - take), place[1] - 0.02 * (1 - take)]
  const apart = during(phase, 'crack')
  const fall = during(phase, 'fall')
  return {
    at,
    /** The halves first part, then go out to both sides of the beak, and only there do they drop. */
    apart: 0.004 * apart,
    aside: 0.0024 * apart + 0.042 * during(phase, 'aside'),
    drop: 0.09 * fall ** 2,
    shell: ramp(phase, 0.02, 0.06) * (1 - ramp(phase, 0.86, 0.9)),
    kernel: apart * (1 - during(phase, 'eaten')),
    /** The soft part sinks down to the lower beak. */
    sinks: (SEED_HALF - KERNEL) * during(phase, 'aside'),
  }
}
