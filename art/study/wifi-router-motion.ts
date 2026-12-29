// The way of two kinds of packets through a home router. No three.js. Lengths in meters.
// The parts, steps and texts are in content/models/wifi-router.json. The board stands upright and faces +z.

/** From 0 to 1 between two moments, slow at both ends. */
export const between = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** Where things sit on the board, seen from the front. */
export const PLACE = {
  internet: [-0.088, -0.02],
  processor: [-0.012, -0.006],
  memory: [0.034, 0.008],
  switch: [0.046, -0.03],
  laptop: [0.088, -0.028],
  radio: [0.036, 0.046],
  antenna: [0.036, 0.082],
} as const
/** The lines from the processor: the height of those to the switch chip, and the corner of those to the radio chips. */
export const TO_SWITCH = -0.011
export const TO_RADIO = [0.014, -0.006] as const
/** How far the ends of the two cables are from the middle. */
export const CABLE_END = 0.19

/** How long after the first packet of a kind the next one follows, and how many there are. */
export const GAP = 0.025
export const MANY = 3

type Stop = { at: number; x: number; y: number }
const stop = (at: number, [x, y]: readonly [number, number]): Stop => ({ at, x, y })

/** The stops of a packet for the laptop and of one for the phone. `at` is the share of the cycle. */
export const WAYS: Record<'laptop' | 'phone', Stop[]> = {
  laptop: [
    stop(0.02, [-CABLE_END, PLACE.internet[1]]),
    stop(0.13, PLACE.internet),
    stop(0.15, PLACE.internet),
    stop(0.2, [PLACE.processor[0], PLACE.internet[1]]),
    stop(0.23, PLACE.processor),
    stop(0.32, PLACE.processor),
    stop(0.36, [PLACE.switch[0], TO_SWITCH]),
    stop(0.39, PLACE.switch),
    stop(0.41, PLACE.switch),
    stop(0.45, PLACE.laptop),
    stop(0.52, [CABLE_END, PLACE.laptop[1]]),
  ],
  phone: [
    stop(0.49, [-CABLE_END, PLACE.internet[1]]),
    stop(0.58, PLACE.internet),
    stop(0.59, PLACE.internet),
    stop(0.625, [PLACE.processor[0], PLACE.internet[1]]),
    stop(0.64, PLACE.processor),
    stop(0.71, PLACE.processor),
    stop(0.725, TO_RADIO),
    stop(0.76, [TO_RADIO[0], PLACE.radio[1]]),
    stop(0.77, PLACE.radio),
    stop(0.79, PLACE.radio),
    stop(0.84, PLACE.antenna),
  ],
}
/** Where packet `index` of a kind is, and how much of it is there, from 0 to 1. */
export function packetAt(kind: keyof typeof WAYS, phase: number, index: number) {
  const way = WAYS[kind]
  const now = phase - index * GAP
  const [first, last] = [way[0]!, way[way.length - 1]!]
  let [x, y] = [first.x, first.y]
  for (let i = 1; i < way.length; i++) {
    const [a, b] = [way[i - 1]!, way[i]!]
    if (now < a.at) break
    const share = Math.min((now - a.at) / (b.at - a.at), 1)
    x = a.x + (b.x - a.x) * share
    y = a.y + (b.y - a.y) * share
  }
  // They wait side by side at the processor
  const near = Math.max(1 - Math.hypot(x - PLACE.processor[0], y - PLACE.processor[1]) / 0.012, 0)
  x += (index - (MANY - 1) / 2) * 0.0105 * near
  return {
    x,
    y,
    seen: between(now, first.at, first.at + 0.015) - between(now, last.at - 0.01, last.at + 0.005),
  }
}

/** The waves leave the antennas after the first packet for the phone has reached them. */
export const WAVES = { from: 0.83, to: 0.98 }
/** How far wave `index` of `count` has spread, from 0 to 1, and how strong it looks, from 0 to 1. */
export function waveAt(phase: number, index: number, count: number) {
  const share = Math.min(Math.max((phase - WAVES.from) / (WAVES.to - WAVES.from), 0), 1)
  const spread = (share * 2 + index / count) % 1
  const awake = between(phase, WAVES.from, WAVES.from + 0.02) - between(phase, WAVES.to - 0.02, WAVES.to)
  return { spread, seen: awake * Math.min(between(spread, 0, 0.1), 1 - between(spread, 0.85, 0.98)) }
}

/** The processor looks into its table while a packet waits there: from 0 to 1. */
export const lookupAt = (phase: number) =>
  Math.max(
    between(phase, 0.23, 0.25) - between(phase, 0.3, 0.32),
    between(phase, 0.65, 0.67) - between(phase, 0.69, 0.71),
  )
