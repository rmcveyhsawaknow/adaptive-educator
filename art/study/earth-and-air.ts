// The Earth cut open, with its air in layers, the ways of light and heat, and the big flows of air and water. What
// moves where is in earth-and-air-motion.ts.
import {
  ConeGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector3,
} from 'three'
import {
  CLOUDS,
  DEEP,
  FACE,
  FRAMES,
  headAt,
  JUMPS,
  LAYERS,
  OZONE,
  point,
  R,
  STAGES,
  WAYS,
  weightsAt,
} from './earth-and-air-motion.ts'
import { holds, outlines, skin } from './globe.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { smoothPath, workshop } from './parts.ts'

const { PI, cos, sin } = Math
const COLORS = {
  sea: 0x3f87b5,
  land: 0x8fae6b,
  ice: 0xf3f7f8,
  rock: 0x8a6a52,
  troposphere: 0x8ecbea,
  stratosphere: 0x5a97cf,
  ozone: 0x55c2a2,
  mesosphere: 0x3b66a8,
  thermosphere: 0x2b4078,
  cloud: 0xffffff,
  wind: 0xfdf6e3,
}
const FLOWS: Record<string, number> = {
  sunlight: 0xf5b81f,
  reflected: 0xfff1a8,
  'heat-up': 0xd9362b,
  'heat-back': 0xf08a4b,
  'heat-out': 0x9c1f3f,
  'tropical-cells': 0xe07b1c,
  'middle-cells': 0x3f8f4f,
  'polar-cells': 0x7b4fb0,
  'warm-water': 0xf26d5b,
  'cold-water': 0x123a7a,
}
/** How long an arrowhead is. In the cells and in the sea there is less room. */
const HEAD: Record<string, number> = {
  sunlight: 0.0125,
  reflected: 0.0125,
  'heat-up': 0.0155,
  'heat-back': 0.0155,
  'heat-out': 0.0155,
  'warm-water': 0.0078,
  'cold-water': 0.0078,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, tube, extruded } = workshop(tier)
  const sides = by(48, 96, 180)

  // --- The globe, which the cut opens ---
  body('sea', 'globe', true)(
    new SphereGeometry(R - 0.0006, by(28, 64, 110), by(16, 40, 70)),
    'paint',
    COLORS.sea,
    { smooth: true },
  )
  const all = outlines()
  const land = all.filter((a) => !all.some((b) => a !== b && holds(b, a[0]!)))
  body('land', 'land', true)(
    skin(land, by(15, 10, 5), R + 0.0003, by(60, 12, 3), point),
    'paint',
    COLORS.land,
    { smooth: true },
  )
  // Ice around both poles, as a lid on the ball
  const lid = (from: number, to: number) =>
    new SphereGeometry(R + 0.0006, by(24, 48, 90), by(3, 7, 12), 0, 2 * PI, from, to)
  const ice = body('ice', 'ice', true)
  ice(lid(0, 0.2), 'paint', COLORS.ice, { smooth: true })
  ice(lid(PI - 0.33, 0.33), 'paint', COLORS.ice, { smooth: true })

  // --- Winds near the ground, on the globe. Air that moves toward the equator turns to the west ---
  const winds = body('winds', 'winds', true)
  const aimed = (way: Vector3) =>
    new ConeGeometry(0.0033, 0.0095, by(4, 10, 16)).applyQuaternion(
      new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way),
    )
  const wind = (from: readonly [number, number], to: readonly [number, number]) => {
    const spots = Array.from({ length: 7 }, (_, i) =>
      point(from[0] + ((to[0] - from[0]) * i) / 6, from[1] + (to[1] - from[1]) * (i / 6) ** 1.4, R + 0.003),
    )
    winds(tube(smoothPath(spots), 0.001, by(4, 10, 18), by(3, 6, 9)), 'paint', COLORS.wind)
    const [a, b] = [new Vector3(...spots[5]!), new Vector3(...spots[6]!)]
    const way = b.clone().sub(a).normalize()
    winds(aimed(way).translate(b.x, b.y, b.z), 'paint', COLORS.wind)
  }
  for (let i = 0; i < 6; i++) {
    const east = FACE + 30 + i * 60
    for (const side of [1, -1]) {
      wind([26 * side, east + 12], [8 * side, east - 16])
      if (i % 2) wind([80 * side, east + 16], [64 * side, east - 14])
      wind([34 * side, east - 16], [54 * side, east + 18])
    }
  }

  // --- The slice: the layers of the air as rings, the sea, and the rock with its basins ---
  const ring = (from: number, to: number, front: number, depth = 0.004) => {
    const shape = new Shape().absarc(0, 0, to, 0, 2 * PI)
    shape.holes.push(new Path().absarc(0, 0, from, 0, 2 * PI, true))
    return new ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      curveSegments: sides / 2,
    }).translate(0, 0, front - depth)
  }
  for (const name of ['troposphere', 'stratosphere', 'mesosphere', 'thermosphere'] as const)
    body(name, name, true)(ring(LAYERS[name].from, LAYERS[name].to, 0), 'paint', COLORS[name])
  body('ozone', 'ozone', true)(ring(OZONE.from, OZONE.to, 0.0006, 0.0052), 'paint', COLORS.ozone)

  body('deep-sea', 'deep-sea', true)(ring(R - DEEP - 0.004, R - 0.0002, -0.0012), 'paint', COLORS.sea)
  const isLand = (angle: number) => {
    const turn = ((angle + 3 * PI) % (2 * PI)) - PI
    const right = Math.abs(turn) <= PI / 2
    const latitude = ((right ? turn : Math.sign(turn) * PI - turn) * 180) / PI
    const spot = [right ? FACE : FACE + 180, latitude] as const
    return latitude < -78 || all.some((outline) => holds(outline, spot))
  }
  const count = by(120, 240, 480)
  const floor = Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * 2 * PI
    // The mean of the places around gives the coast a slope
    const share = [-3, -2, -1, 0, 1, 2, 3].filter((k) => isLand(angle + k * 0.012)).length / 7
    const uneven = 0.0007 * sin(angle * 23) + 0.0005 * sin(angle * 41 + 1)
    return [angle, R - (1 - share) * (DEEP + uneven) + share * 0.0008] as const
  })
  const rock = new Shape()
  floor.forEach(([angle, radius], i) =>
    rock[i ? 'lineTo' : 'moveTo'](radius * cos(angle), radius * sin(angle)),
  )
  rock.closePath()
  body('rock', 'rock', true)(extruded(rock, 0.004).translate(0, 0, -0.0024), 'ceramic', COLORS.rock)

  // --- Clouds in the slice ---
  const clouds = body('clouds', 'clouds', true)
  for (const { at, size } of CLOUDS) {
    const angle = Math.atan2(at[1], at[0])
    for (const [side, up, r] of [
      [0, 0.0008, 0.0048],
      [-0.0058, 0, 0.0036],
      [0.0057, -0.0002, 0.0038],
    ] as const)
      clouds(
        new IcosahedronGeometry(r * size, by(1, 2, 4))
          .scale(1, 1, 0.7)
          .translate(up * size, side * size, 0.0025)
          .rotateZ(angle)
          .translate(at[0], at[1], 0),
        'paint',
        COLORS.cloud,
        { smooth: true },
      )
  }

  // --- Flows: a thin line that stays, and arrowheads that move along it ---
  for (const [part, ways] of Object.entries(WAYS)) {
    const color = FLOWS[part]!
    const size = HEAD[part] ?? 0.0098
    const line = body(part, `${part}-line`, true)
    for (const { line: spots, closed, z } of ways)
      line(
        tube(
          smoothPath(
            (closed ? spots.slice(0, -1) : spots).map(([x, y]) => [x, y, z] as const),
            closed,
          ),
          size * 0.1,
          spots.length < 3 ? 1 : by(14, 48, 90),
          by(3, 6, 10),
        ),
        'rubber',
        color,
      )
    const heads = ways.flatMap((way) => Array.from({ length: way.heads }, (_, index) => ({ way, index })))
    const add = body(part, `${part}-heads`, true)
    const starts = heads.map(({ way, index }) => headAt(way, index, 0))
    heads.forEach(({ way }, i) => {
      const at = starts[i]!
      add(
        new ConeGeometry(size * 0.36, size, by(5, 12, 20))
          .rotateZ(-PI / 2)
          .scale(at.size, at.size, at.size)
          .rotateZ(at.turn)
          .translate(at.x, at.y, way.z),
        'rubber',
        color,
      )
    })
    /** Which arrowhead a point belongs to. */
    const nearest = (p: Vector3) => {
      let best = 0
      let least = Infinity
      starts.forEach((at, i) => {
        // A small head has a small reach
        const far = Math.hypot(p.x - at.x, p.y - at.y, p.z - heads[i]!.way.z) / at.size
        if (far < least) [best, least] = [i, far]
      })
      return best
    }
    bodies.at(-1)!.morphs = Array.from({ length: STAGES }, (_, k) => (p: Vector3) => {
      const i = nearest(p)
      const { way, index } = heads[i]!
      const [from, to] = [starts[i]!, headAt(way, index, (k + 1) / STAGES)]
      return p
        .clone()
        .sub(new Vector3(from.x, from.y, way.z))
        .applyAxisAngle(new Vector3(0, 0, 1), to.turn - from.turn)
        .multiplyScalar(to.size / from.size)
        .add(new Vector3(to.x, to.y, way.z))
    })
  }

  const pose = (phase: number): Record<string, Pose> =>
    Object.fromEntries(Object.keys(WAYS).map((part) => [`${part}-heads`, { morphs: weightsAt(phase) }]))
  return { bodies, pose, frames: FRAMES, jumps: JUMPS }
}
