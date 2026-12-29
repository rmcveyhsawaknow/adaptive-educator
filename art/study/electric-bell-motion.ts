// An electric bell with its battery and its button. No three.js. Lengths in meters. The parts, steps and texts are in
// content/models/electric-bell.json. In one cycle the button goes down, the hammer hits the gong twice, and the button
// goes up again.
const { cos, sin, hypot, min, max } = Math

/** Where the thin steel spring bends. The iron strip and the hammer turn around this point. */
export const PIVOT = [0.0165, 0.078] as const
/** How far the strip turns until the hammer hits the gong, and until the spring lets go of the screw. */
export const [HIT, OPENS] = [0.095, 0.03]
/** The free end of the spring: where it leaves the strip, and where it touches the tip of the screw. */
export const LEAF = { from: [0.0156, 0.112], tip: [0.0222, 0.135] } as const
/** The core of the magnet ends here. The strip starts at STRIP and is as thick as THICK. */
export const [CORE_END, STRIP, THICK] = [0.004, 0.0105, 0.004]
export const COILS = [0.1, 0.13] as const
export const CORE = 0.005
export const GONG = { x: -0.0455, y: 0.199, r: 0.04 } as const
export const BALL = { x: 0.0125, y: 0.2, r: 0.006 } as const

const smooth = (value: number, from: number, to: number) => {
  const t = min(max((value - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** The share of the way, and of the time, after which the spring lets go of the screw. */
const FAR = OPENS / HIT
const LETS_GO = (2 * FAR) / (1 + FAR)

/** 0 when the button is up and 1 when it is all the way down. */
export const buttonAt = (phase: number) => smooth(phase, 0.05, 0.1) - smooth(phase, 0.86, 0.9)
/** How far the strip has turned toward the magnet. */
export const leanAt = (phase: number) => {
  const stroke = (from: number, hits: number, back: number) => {
    if (phase <= from || phase >= back) return 0
    if (phase > hits) return 1 - smooth(phase, hits + 0.01, back)
    const t = (phase - from) / (hits - from)
    // The strip gets faster while the magnet pulls. Then it swings on at the same speed.
    return t < LETS_GO ? FAR * (t / LETS_GO) ** 2 : FAR * (1 + (2 * (t - LETS_GO)) / LETS_GO)
  }
  return HIT * (stroke(0.15, 0.3, 0.48) + stroke(0.52, 0.65, 0.83))
}
export const touchesAt = (phase: number) => leanAt(phase) <= OPENS
export const pressedAt = (phase: number) => buttonAt(phase) > 0.98
/** The loop is closed when the button is down and the spring touches the screw. */
export const flowsAt = (phase: number) => pressedAt(phase) && touchesAt(phase)

/** A point of the strip or the hammer, after the strip has turned. */
export const turnedAt = ([x, y]: readonly [number, number], lean: number) => {
  const [dx, dy] = [x - PIVOT[0], y - PIVOT[1]]
  return [PIVOT[0] + dx * cos(lean) - dy * sin(lean), PIVOT[1] + dx * sin(lean) + dy * cos(lean)] as const
}
/** The free end of the spring bends back, so that it stays on the screw until the strip has turned by OPENS. */
export const leafAt = (lean: number) => {
  const [up, long] = [LEAF.tip[1] - PIVOT[1], LEAF.tip[1] - LEAF.from[1]]
  return -min(lean, OPENS) * (up / long)
}
export const tipAt = (lean: number) => {
  const [x, y] = turnedAt(LEAF.from, lean)
  const turn = lean + leafAt(lean)
  const [dx, dy] = [LEAF.tip[0] - LEAF.from[0], LEAF.tip[1] - LEAF.from[1]]
  return [x + dx * cos(turn) - dy * sin(turn), y + dx * sin(turn) + dy * cos(turn)] as const
}

/** How strong the magnet is, from 0 to 1. */
export const pullAt = (phase: number) => {
  let sum = 0
  for (let i = -4; i <= 4; i++) sum += flowsAt(phase + i * 0.001) ? 1 : 0
  return sum / 9
}
/** The marks at the gong grow with a hit and fade. */
export const soundAt = (phase: number) =>
  max(
    ...[0.3, 0.65].map(
      (hit) => smooth(phase, hit - 0.004, hit + 0.006) * (1 - smooth(phase, hit + 0.03, hit + 0.055)),
    ),
  )

// --- The way around the loop, from the minus end of the battery to its plus end ---
type Spot = readonly [number, number, number]
export type Stretch = 'wire' | 'coil' | 'strip' | 'leaf' | 'screw' | 'button'
const BACK = -0.0215
export const LOOP: readonly { kind: Stretch; points: readonly Spot[] }[] = [
  {
    kind: 'wire',
    points: [
      [-0.079, 0.036, 0.004],
      [-0.09, 0.036, 0.004],
      [-0.09, 0.036, BACK],
      [-0.09, 0.0985, BACK],
      [-0.06, 0.0985, BACK],
      [-0.0425, 0.0985, -0.0105],
    ],
  },
  {
    kind: 'coil',
    points: [
      [-0.0425, 0.0985, -0.0105],
      [-0.008, 0.1105, 0],
    ],
  },
  {
    kind: 'wire',
    points: [
      [-0.008, 0.1105, 0],
      [-0.008, 0.1195, 0],
    ],
  },
  {
    kind: 'coil',
    points: [
      [-0.008, 0.1195, 0],
      [-0.0425, 0.13, -0.0105],
    ],
  },
  {
    kind: 'wire',
    points: [
      [-0.0425, 0.13, -0.0105],
      [-0.034, 0.115, BACK],
      [0.0062, 0.115, BACK],
      [0.0062, 0.0705, BACK],
      [0.0165, 0.0705, BACK],
      [0.0165, 0.0705, -0.007],
    ],
  },
  {
    kind: 'strip',
    points: [
      [0.0165, 0.0705, -0.007],
      [0.0165, 0.078, 0.0068],
      [0.0168, 0.112, 0.0068],
    ],
  },
  {
    kind: 'leaf',
    points: [
      [0.0168, 0.112, 0.0068],
      [0.0222, 0.135, 0.0015],
    ],
  },
  {
    kind: 'screw',
    points: [
      [0.0222, 0.135, 0.0015],
      [0.036, 0.135, 0.0035],
      [0.036, 0.135, BACK],
    ],
  },
  {
    kind: 'wire',
    points: [
      [0.036, 0.135, BACK],
      [0.068, 0.135, BACK],
      [0.068, 0.036, BACK],
      [0.068, 0.036, -0.002],
      [0.0625, 0.036, -0.002],
    ],
  },
  {
    kind: 'button',
    points: [
      [0.0625, 0.036, -0.002],
      [0.0295, 0.036, -0.002],
    ],
  },
  {
    kind: 'wire',
    points: [
      [0.0295, 0.036, -0.002],
      [0.02, 0.036, 0.004],
      [-0.0085, 0.036, 0.004],
    ],
  },
]
const longOf = (a: Spot, b: Spot) => hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
const PIECES = LOOP.flatMap(({ kind, points }) =>
  points.slice(1).map((to, i) => ({ kind, from: points[i]!, to, long: longOf(points[i]!, to) })),
)
/** The last stretch is inside the battery, where nothing is drawn. */
export const [WAY, INSIDE] = [PIECES.reduce((sum, { long }) => sum + long, 0), 0.0705]
export const BEADS = 16
export const APART = (WAY + INSIDE) / BEADS

/** The beads go on by one place in a cycle, and only while the loop is closed. */
const FRAMES = 2000
const GONE = Array.from({ length: FRAMES + 1 }, () => 0)
for (let i = 1; i <= FRAMES; i++) GONE[i] = GONE[i - 1]! + (flowsAt((i - 0.5) / FRAMES) ? 1 : 0)
export const goneAt = (phase: number) => {
  const at = min(max(phase, 0), 1) * FRAMES
  const i = min(Math.floor(at), FRAMES - 1)
  return (GONE[i]! + (GONE[i + 1]! - GONE[i]!) * (at - i)) / GONE[FRAMES]!
}

/** Where a bead is. `shown` is false inside the battery, the button and the coils. */
export const beadAt = (i: number, phase: number) => {
  let rest = ((i + 0.5 + goneAt(phase)) * APART) % (WAY + INSIDE)
  const lean = leanAt(phase)
  for (const { kind, from, to, long } of PIECES) {
    if (rest > long) {
      rest -= long
      continue
    }
    const t = rest / long
    let [x, y] = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
    const z = from[2] + (to[2] - from[2]) * t
    if (kind === 'strip' || kind === 'leaf') {
      const [a, b] = turnedAt([x, y], y < PIVOT[1] ? 0 : lean)
      if (kind === 'leaf') {
        // Between the strip, which has turned, and the tip, which may still touch the screw
        const tip = tipAt(lean)
        const start = turnedAt([from[0], from[1]], lean)
        ;[x, y] = [start[0] + (tip[0] - start[0]) * t, start[1] + (tip[1] - start[1]) * t]
      } else [x, y] = [a, b]
    }
    return { spot: [x, y, z] as Spot, kind, shown: kind !== 'coil' && kind !== 'button' }
  }
  return { spot: [-0.045, 0.036, 0.004] as Spot, kind: 'battery' as const, shown: false }
}

/** How far the ball of the hammer is from the rim of the gong. */
export const roomAt = (lean: number) => {
  const [x, y] = turnedAt([BALL.x, BALL.y], lean)
  return hypot(x - GONG.x, y - GONG.y) - BALL.r - GONG.r
}
