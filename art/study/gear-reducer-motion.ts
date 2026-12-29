// How the two wheels of the gearbox turn, where the oil goes, and what is wrong when. No three.js. The parts, steps and
// texts are in content/models/gear-reducer.json. Lengths in meters. Both shafts lie along x, one above the other.
import type { Spot } from './breaker-panel-motion.ts'
export { lengthOf, pointAt, rounded, type Spot } from './breaker-panel-motion.ts'

/** The size of a tooth: the pitch radius of a wheel is half of this for each tooth. */
export const MODULE = 0.0045
export const TEETH = { small: 15, large: 45 } as const
export const PITCH = { small: (MODULE * TEETH.small) / 2, large: (MODULE * TEETH.large) / 2 }
/** The heights of the middles of the shafts. */
export const LOW = -0.03
export const HIGH = LOW + PITCH.small + PITCH.large
/** The oil reaches up to here, so that the large wheel dips into it. */
export const OIL = -0.105
export const FLOOR = -0.2
/** Radius of the shafts in their bearings, and of the bearings. */
export const SHAFT = { high: 0.016, low: 0.022 }
export const RING = { high: 0.034, low: 0.044 }
/** Where the bearings and the seals sit, from the middle. */
export const PLACE = { bearing: 0.079, seal: 0.093, end: 0.108 }
export const BREATHER = { x: 0.03, y: 0.186 }
export const PLUG = { x: -0.045, y: -0.17 }

export const FRAMES = 240
/** Moments when something changes at once: the breather gets clogged, it is clean again and a bearing is worn, all is new. */
export const WHEN = { clogged: 0.5, worn: 0.75, again: 0.95 }

export type State = 'good' | 'clogged' | 'worn'
export function stateAt(phase: number): State {
  const now = phase - Math.floor(phase)
  if (now >= WHEN.clogged && now < WHEN.worn) return 'clogged'
  return now >= WHEN.worn && now < WHEN.again ? 'worn' : 'good'
}

/** Whole turns of the large wheel in a cycle. The small one turns the other way, and as many times faster as it has fewer teeth. */
const TURNS = 1
export const largeAt = (phase: number) => -TURNS * phase
/** The first tooth of the small wheel starts beside the one of the large wheel that points straight up. */
export const smallAt = (phase: number) => (TURNS * TEETH.large * phase) / TEETH.small + 0.5 / TEETH.small
/** The balls go around more slowly than the shaft. In a cycle, each comes to the place of another one. */
export const BALLS = 8
export const cageAt = (phase: number) => ({ high: (10 / BALLS) * phase, low: (-3 / BALLS) * phase })

/** The way of the oil on the front side of the large wheel, from the bath up to the small wheel. */
const RIM = PITCH.large + MODULE + 0.0045
const [FROM, TO] = [-0.92, 1.1]
export const WAYS = {
  splash: [-0.014, 0.014].map((x) =>
    Array.from({ length: 13 }, (_, i): Spot => {
      const turn = FROM + ((TO - FROM) * i) / 12
      return [x, LOW + RIM * Math.sin(turn), RIM * Math.cos(turn)]
    }),
  ),
  /** Out between the seal and the lower shaft, and down to the floor. */
  leak: [
    [
      [PLACE.end + 0.004, LOW - SHAFT.low - 0.004, 0],
      [PLACE.end + 0.008, LOW - SHAFT.low - 0.012, 0],
      [PLACE.end + 0.009, FLOOR + 0.012, 0],
    ],
  ],
} satisfies Record<string, Spot[][]>
