// How lithium ions and electrons move in the lithium-ion cell. In one cycle, the cell first runs a lamp and then gets
// charged again. For each ion that crosses inside, one electron goes round outside. No three.js, so that a test can
// read it.

export type Point = readonly [x: number, y: number, z: number]

/** The rings of the roll, as inner and outer radius, from the middle to the can. */
export const RINGS = {
  oxide: [
    [0.006, 0.0105],
    [0.012, 0.0165],
    [0.032, 0.037],
  ],
  aluminum: [
    [0.0105, 0.012],
    [0.037, 0.0385],
  ],
  separator: [
    [0.0165, 0.0185],
    [0.03, 0.032],
    [0.0385, 0.0405],
  ],
  graphite: [
    [0.0185, 0.0235],
    [0.025, 0.03],
  ],
  copper: [[0.0235, 0.025]],
} as const
export const CAN = { inner: 0.042, outer: 0.045, floor: 0.023, bottom: 0.02, top: 0.206 }
/** Heights: the metal strips that join the foils to the can and to the cap, and the two sides of the circuit. */
export const STRIP = { low: 0.033, high: 0.189 }
export const LOW = 0.0245
export const HIGH = 0.226
export const CAP = 0.215
/** Where the lamp and the charger stand along the circuit. */
export const LAMP_X = 0.085
export const CHARGER_X = 0.125

/** The lamp runs from `out` to `empty`, and the charger from `back` to `full`. */
export const TIME = { out: 0.1, empty: 0.42, back: 0.56, full: 0.88 }

const FRONT = 0.0016
/** One ion and one electron each: the side, the ring where the ion rests, where it goes, and the foil on that way. */
export const PAIRS = [
  { side: 1, home: 0.0275, away: 0.0345, foil: 0.03775, y: 0.142, late: 0 },
  { side: -1, home: 0.021, away: 0.0142, foil: 0.01125, y: 0.122, late: 0.025 },
  { side: 1, home: 0.021, away: 0.0142, foil: 0.01125, y: 0.088, late: 0.05 },
  { side: -1, home: 0.0275, away: 0.0345, foil: 0.03775, y: 0.066, late: 0.075 },
] as const
const COPPER = 0.02425
const LAST = 0.075

const { min, max, hypot } = Math
const share = (phase: number, from: number, to: number) => min(max((phase - from) / (to - from), 0), 1)
const ease = (t: number) => t * t * (3 - 2 * t)

/** How far pair `i` has come: 0 is charged, 1 is empty. */
export const doneAt = (phase: number, i: number) => {
  const { late } = PAIRS[i]!
  const span = TIME.empty - TIME.out - LAST
  return (
    share(phase, TIME.out + late, TIME.out + late + span) -
    share(phase, TIME.back + late, TIME.back + late + span)
  )
}

/** The ion crosses the separator in the middle part of the way of its electron. */
export const ionAt = (phase: number, i: number): Point => {
  const { side, home, away, y } = PAIRS[i]!
  return [side * (home + (away - home) * ease(share(doneAt(phase, i), 0.1, 0.9))), y, FRONT]
}

const wayOf = (i: number, x: number): Point[] => {
  const { side, foil, y } = PAIRS[i]!
  return [
    [side * COPPER, y + 0.009, FRONT],
    [side * COPPER, STRIP.low, FRONT],
    [0, STRIP.low, FRONT],
    [0, LOW, 0],
    [x, LOW, 0],
    [x, HIGH, 0],
    [0, HIGH, 0],
    [0, STRIP.high, FRONT],
    [side * foil, STRIP.high, FRONT],
    [side * foil, y + 0.009, FRONT],
  ]
}
const along = (way: readonly Point[], part: number): Point => {
  const lengths = way.slice(1).map((to, k) => hypot(...to.map((n, a) => n - way[k]![a]!)))
  let left = part * lengths.reduce((sum, n) => sum + n, 0)
  for (let k = 0; k < lengths.length; k++) {
    if (left <= lengths[k]! || k === lengths.length - 1) {
      const t = min(left / lengths[k]!, 1)
      const [from, to] = [way[k]!, way[k + 1]!]
      return [
        from[0] + (to[0] - from[0]) * t,
        from[1] + (to[1] - from[1]) * t,
        from[2] + (to[2] - from[2]) * t,
      ]
    }
    left -= lengths[k]!
  }
  return way[0]!
}

/** The electron goes through the lamp when the cell is used, and back through the charger. */
export const electronAt = (phase: number, i: number): Point =>
  along(wayOf(i, phase < (TIME.empty + TIME.back) / 2 ? LAMP_X : CHARGER_X), doneAt(phase, i))

const lit = (phase: number, from: number, to: number) =>
  ease(share(phase, from, from + 0.05)) - ease(share(phase, to - 0.04, to))
export const lampAt = (phase: number) => lit(phase, TIME.out + 0.05, TIME.empty)
/** The switch in each way: 1 is closed. It closes before the first electron leaves and opens after the last one. */
export const SWITCH = { from: 0.172, to: 0.196 }
export const closedAt = (phase: number, way: 'lamp' | 'charger') => {
  const [from, to] = way === 'lamp' ? [TIME.out, TIME.empty] : [TIME.back, TIME.full]
  return ease(share(phase, from - 0.03, from)) - ease(share(phase, to, to + 0.03))
}
export const chargerAt = (phase: number) => lit(phase, TIME.back, TIME.full)
