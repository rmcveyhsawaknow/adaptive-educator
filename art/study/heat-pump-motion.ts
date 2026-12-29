// How a heat pump works in winter: the ways of the refrigerant and of the air, and what turns. The pipes lie in one
// plane, z = 0, so that the cut opens them. Lengths in meters. No three.js, so that a test can read it.

export type Spot = readonly [x: number, y: number, z: number]
const { min, max, PI, hypot, cos, sin } = Math

/** Middle of the compressor, of the reversing valve and of the expansion valve. */
export const COMPRESSOR = { x: -0.08, bottom: 0.036, top: 0.106, radius: 0.019, inlet: 0.06 }
export const REVERSER = { x: -0.133, y: 0.118, port: 0.012, radius: 0.0088, half: 0.021 }
export const EXPANSION = { x: -0.152, y: 0.147, half: 0.0095 }
const [LOW, HIGH] = [0.037, 0.128]
const OUT = [-0.19, -0.1775, -0.165] as const
const IN = [0.056, 0.0685, 0.081] as const
const under = REVERSER.y - REVERSER.radius + 0.002
const right = REVERSER.x + REVERSER.port
const left = REVERSER.x - REVERSER.port

/** Each pipe as a line with corners. */
export const PIPES = {
  'outdoor-coil': [
    [EXPANSION.x - EXPANSION.half, EXPANSION.y, 0],
    [OUT[0], EXPANSION.y, 0],
    [OUT[0], LOW, 0],
    [OUT[1], LOW, 0],
    [OUT[1], HIGH, 0],
    [OUT[2], HIGH, 0],
    [OUT[2], 0.027, 0],
    [-0.156, 0.027, 0],
  ],
  cold: [
    [-0.156, 0.027, 0],
    [left, 0.027, 0],
    [left, under, 0],
  ],
  suction: [
    [REVERSER.x, under, 0],
    [REVERSER.x, COMPRESSOR.inlet, 0],
    [right - 0.0085, COMPRESSOR.inlet, -0.0105],
    [right + 0.0085, COMPRESSOR.inlet, -0.0105],
    [COMPRESSOR.x - COMPRESSOR.radius - 0.004, COMPRESSOR.inlet, 0],
    [COMPRESSOR.x - COMPRESSOR.radius + 0.001, COMPRESSOR.inlet, 0],
  ],
  discharge: [
    [COMPRESSOR.x, COMPRESSOR.top - 0.001, 0],
    [COMPRESSOR.x, 0.136, 0],
    [REVERSER.x, 0.136, 0],
    [REVERSER.x, REVERSER.y + REVERSER.radius - 0.002, 0],
  ],
  hot: [
    [right, under, 0],
    [right, 0.025, 0],
    [0.046, 0.025, 0],
  ],
  'indoor-coil': [
    [0.046, 0.025, 0],
    [IN[0], 0.025, 0],
    [IN[0], HIGH, 0],
    [IN[1], HIGH, 0],
    [IN[1], LOW, 0],
    [IN[2], LOW, 0],
    [IN[2], EXPANSION.y, 0],
    [0.074, EXPANSION.y, 0],
  ],
  liquid: [
    [0.074, EXPANSION.y, 0],
    [EXPANSION.x + EXPANSION.half, EXPANSION.y, 0],
  ],
} as const satisfies Record<string, readonly Spot[]>

/** The same line with round corners, as many short pieces. */
export function rounded(points: readonly Spot[], radius = 0.0055, steps = 5): Spot[] {
  const made: Spot[] = [points[0]!]
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1]!, points[i]!, points[i + 1]!]
    const [before, after] = [a, c].map((p) => {
      const long = hypot(p[0] - b[0], p[1] - b[1], p[2] - b[2])
      const t = min(radius, long * 0.49) / long
      return [b[0] + (p[0] - b[0]) * t, b[1] + (p[1] - b[1]) * t, b[2] + (p[2] - b[2]) * t] as const
    }) as [Spot, Spot]
    for (let k = 0; k <= steps; k++) {
      const t = k / steps
      made.push(
        [0, 1, 2].map(
          (j) => (1 - t) ** 2 * before[j]! + 2 * t * (1 - t) * b[j]! + t * t * after[j]!,
        ) as unknown as Spot,
      )
    }
  }
  made.push(points.at(-1)!)
  return made
}

const joined = (...names: (keyof typeof PIPES)[]) => names.flatMap((name) => rounded(PIPES[name]))
/** The two halves of the round trip. The compressor and the narrow gap of the expansion valve lie between them. */
export const WAYS: Record<'cold' | 'hot' | 'outside' | 'inside', readonly Spot[]> = {
  cold: [
    [EXPANSION.x, EXPANSION.y, 0],
    ...joined('outdoor-coil', 'cold'),
    [left, REVERSER.y - 0.002, 0],
    [REVERSER.x, REVERSER.y - 0.002, 0],
    ...joined('suction'),
  ],
  hot: [
    ...joined('discharge'),
    [REVERSER.x, REVERSER.y + 0.0048, 0],
    [right, REVERSER.y + 0.002, 0],
    ...joined('hot', 'indoor-coil', 'liquid'),
    [EXPANSION.x, EXPANSION.y, 0],
  ],
  outside: rounded(
    [
      [-0.262, 0.082, 0],
      [-0.128, 0.082, 0],
      [-0.128, 0.232, 0],
    ],
    0.05,
    8,
  ),
  inside: rounded(
    [
      [0.03, 0.225, 0],
      [0.03, 0.082, 0],
      [0.19, 0.082, 0],
    ],
    0.03,
    8,
  ),
}
export const lengthOf = (points: readonly Spot[]) =>
  points
    .slice(1)
    .reduce(
      (sum, p, i) => sum + hypot(...(p.map((v, j) => v - points[i]![j]!) as [number, number, number])),
      0,
    )
/** Where something is after a share of its way. */
export function along(points: readonly Spot[], part: number): Spot {
  let rest = min(max(part, 0), 1) * lengthOf(points)
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!]
    const long = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    if (rest <= long && long > 0) {
      const t = rest / long
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
    }
    rest -= long
  }
  return points.at(-1)!
}
/** Things grow at the start of their way and shrink at the end. */
export const sizeAt = (part: number, ends = 0.03) => min(1, 0.05 + part / ends, 0.05 + (1 - part) / ends)

/** The scrolls: an involute wall that stands still, and the same wall turned by half a turn that circles in it. */
const PITCH = 0.0076
export const SCROLL = {
  base: PITCH / (2 * PI),
  wall: 0.0014,
  from: 1.1 * PI,
  to: 3.6 * PI,
  /** So far does the moving scroll go from the middle: the walls just touch. */
  orbit: PITCH / 2 - 0.0014,
}
export const TURNS = 3
export const orbitAt = (phase: number) => {
  // Against the way in which the walls wind outward, so that the pockets move to the middle
  const angle = -2 * PI * TURNS * phase
  return { x: SCROLL.orbit * cos(angle), z: SCROLL.orbit * sin(angle), angle }
}
/** A point of the wall: `side` is -1 or 1 for its two faces, 0 for its middle. */
export const wallAt = (roll: number, side: number): readonly [number, number] => {
  const { base, wall } = SCROLL
  const shift = (side * wall) / (2 * base)
  const [c, s] = [cos(roll), sin(roll)]
  return [base * (c + (roll + shift) * s), base * (s - (roll + shift) * c)]
}
