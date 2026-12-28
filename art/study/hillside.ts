// A block cut out of a hill, as a small display model. One side is bare (-x here, +x in the file), and
// grass grows on the other one. The cut
// takes away the front half, so that soil, roots and rock show. What the rain does is in hillside-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  SphereGeometry,
  Vector3,
  type BufferAttribute,
  type BufferGeometry,
  type Color,
} from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import {
  againAt,
  cutsAt,
  FOOT,
  groundAt,
  LONG,
  lostAt,
  RAIN,
  rainAt,
  SOIL,
  WATER,
  wornAt,
} from './hillside-motion.ts'
import { HIDDEN, smoothPath, workshop, type Point } from './parts.ts'

const { PI, sin } = Math

const COLORS = {
  soil: 0x7a5230,
  dark: 0x5d3c22,
  green: 0x5a7d35,
  rock: 0x8c8f92,
  grass: 0x4f9a35,
  young: 0x86bd4a,
  root: 0xeadcb8,
  cloud: 0x9aa7b3,
  rain: 0x4aa3e0,
  muddy: 0x5c8aa3,
  clear: 0x3f9be6,
  grain: 0xb9783f,
  pile: 0x9b6b3f,
  board: 0x8a6b4a,
}
const HALF = 0.06
/** Each half has a face of its own here, a little behind the cut, so that the cut shows the real colors. */
const FACE = 0.0004

/**
 * The same model with its left and right side swapped. The learner looks from the front right, so the side at +x is
 * the one whose ground can be seen.
 */
function swapped({ bodies, pose, ...rest }: StudySource): StudySource {
  const other = (point: Vector3) => {
    point.x = -point.x
    return point
  }
  const flip = (geometry: BufferGeometry) => {
    const made = geometry.index ? geometry.toNonIndexed() : geometry
    made.scale(-1, 1, 1)
    // A mirrored triangle has its inside out, so its first and last corner change places
    for (const { array, itemSize } of Object.values(made.attributes) as BufferAttribute[])
      for (let i = 0; i < array.length; i += itemSize * 3)
        for (let n = 0; n < itemSize; n++) {
          const [a, b] = [i + n, i + 2 * itemSize + n]
          ;[array[a], array[b]] = [array[b]!, array[a]!]
        }
    return made
  }
  return {
    ...rest,
    bodies: bodies.map((body) => ({
      ...body,
      pieces: body.pieces.map(({ geometry, tint, ...piece }) => ({
        ...piece,
        geometry: flip(geometry),
        ...(tint && { tint: (point: Vector3, target: Color) => tint(other(point), target) }),
      })),
      ...(body.morphs && {
        morphs: body.morphs.map((morph) => (point: Vector3) => other(morph(other(point)))),
      }),
    })),
    pose: (phase) => {
      const made = pose!(phase)
      for (const { position } of Object.values(made)) if (position) other(position)
      return made
    },
  }
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, tube, block } = workshop(tier)
  /** Numbers that look like chance and are the same in every build. */
  let seed = 7
  const chance = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }

  /** A block between two heights that change along x. It is the back or the front half of the hill. */
  const layer = (
    side: number,
    bottom: (x: number, z: number) => number,
    top: (x: number, z: number) => number,
    from = -LONG,
    to = LONG,
    fine = 1,
  ) => {
    const deep = HALF - FACE
    const made = new BoxGeometry(
      to - from,
      1,
      deep,
      (to < LONG ? by(12, 22, 34) : by(36, 90, 140)) * fine,
      2,
      by(6, 16, 24) * fine,
    ).translate((from + to) / 2, 0, side * (FACE + deep / 2))
    const { position } = made.attributes
    for (let i = 0; i < position!.count; i++) {
      const [x, z] = [position!.getX(i), position!.getZ(i)]
      // The middle row lies just below the top, so that a color there does not run down the side
      const y = position!.getY(i)
      position!.setY(i, y < -0.1 ? bottom(x, z) : top(x, z) - (y > 0.1 ? 0 : 0.0025))
    }
    made.computeVertexNormals()
    return made
  }
  const rockTop = (x: number, z: number) =>
    groundAt(x) - SOIL + 0.0016 * sin(x * 95) * sin(z * 80 + 1) - 0.0008 * sin(x * 210 + z * 60)

  // --- Rock and soil ---
  for (const side of [-1, 1]) {
    body('rock', side < 0 ? 'rock-back' : 'rock-front', true)(
      layer(side, () => 0, rockTop, -LONG, LONG, 0.5),
      'bone',
      COLORS.rock,
      {
        tint: (point, target) =>
          target.multiplyScalar(
            0.86 + 0.16 * sin(point.y * 420 + 5 * sin(point.x * 22) + 2 * sin(point.z * 31)),
          ),
      },
    )
    const soil = body('soil', side < 0 ? 'soil-back' : 'soil-front', true)
    bodies.at(-1)!.morphs = [
      (point) => {
        if (point.y > groundAt(point.x) - 0.006) point.y -= lostAt(point.x, point.z)
        return point
      },
    ]
    soil(
      layer(side, (x, z) => rockTop(x, z) - 0.0006, groundAt),
      'bone',
      COLORS.soil,
      {
        tint: (point, target) => {
          const under = groundAt(point.x) - point.y
          if (point.x > 0.004 && under < 0.002) return target.set(COLORS.green)
          return target.multiplyScalar(0.92 + 0.12 * sin(point.x * 310) * sin(point.z * 270))
        },
      },
    )
  }

  // --- Grass with its roots, on one side only ---
  const grass = body('grass')
  const tufts = by(44, 210, 400)
  for (let i = 0; i < tufts; i++) {
    const [x, z] = [0.008 + chance() * (LONG - 0.012), (chance() * 2 - 1) * (HALF - 0.003)]
    for (let n = 0; n < by(3, 4, 5); n++) {
      const tall = 0.009 + 0.009 * chance()
      grass(
        new ConeGeometry(0.0011, tall, 3, 1, true)
          .translate(0, tall / 2, 0)
          .rotateZ((chance() - 0.5) * 0.9)
          .rotateX((chance() - 0.5) * 0.9)
          .translate(x + (chance() - 0.5) * 0.004, groundAt(x) - 0.0012, z + (chance() - 0.5) * 0.004),
        'leaf',
        n % 2 ? COLORS.grass : COLORS.young,
      )
    }
  }
  const roots = body('roots')
  const plants = by(16, 30, 44)
  for (let i = 0; i < plants; i++) {
    const x = 0.014 + (i / (plants - 1)) * (LONG - 0.024)
    // They lie in the face of the cut, where they can be seen
    const z = -FACE - 0.0001
    const start = groundAt(x) - 0.0006
    for (let n = 0; n < 3; n++) {
      const [way, deep] = [(n - 1) * 0.0055 + (chance() - 0.5) * 0.003, 0.018 + 0.01 * chance()]
      const points: Point[] = [
        [x, start, z],
        [x + way * 0.5, start - deep * 0.35, z],
        [x + way * 0.8 + 0.001 * sin(i), start - deep * 0.7, z],
        [x + way, start - deep, z],
      ]
      roots(tube(smoothPath(points), 0.0005, by(2, 8, 12), by(3, 5, 7)), 'bone', COLORS.root)
    }
  }

  // --- The soil that was carried down ---
  const pile = body('pile', 'pile', true)
  const [near, far] = [0.128, 0.1985]
  for (const side of [-1, 1]) {
    const heap = layer(
      side,
      () => -0.001,
      (x, z) => {
        const along = Math.min(Math.max((-x - near) / (far - near), 0), 1)
        return (
          groundAt(x) - groundAt(FOOT) + 0.017 * sin(PI * along) ** 1.5 * (1 + 0.12 * sin(z * 95 + x * 60))
        )
      },
      -far,
      -near,
    )
    pile(heap, 'bone', COLORS.pile, {
      tint: (point, target) => target.multiplyScalar(0.92 + 0.12 * sin(point.x * 400) * sin(point.z * 330)),
    })
  }

  // --- Cloud and rain ---
  const cloud = body('cloud', 'cloud', true)
  const puffs: [number, number, number][] = [
    [-0.13, 0.002, 0.022],
    [-0.095, 0.01, 0.03],
    [-0.05, 0.004, 0.028],
    [-0.01, 0.014, 0.034],
    [0.04, 0.004, 0.029],
    [0.085, 0.011, 0.031],
    [0.127, 0.002, 0.023],
  ]
  for (const [x, y, r] of puffs)
    cloud(
      new SphereGeometry(r, by(12, 22, 32), by(8, 14, 20)).scale(1, 0.72, 1).translate(x, 0.205 + y, 0),
      'membrane',
      COLORS.cloud,
      { smooth: true },
    )
  // Drops at the same distance from the top of the hill fall together
  const places = [0.018, 0.05, 0.08, 0.112, 0.143, 0.176]
  const drops = by(3, 5, 6)
  for (const side of [-1, 1])
    places.forEach((x, i) => {
      const add = body('rain', `rain-${side < 0 ? 'bare' : 'green'}-${i}`, true)
      for (let n = 0; n < drops; n++) {
        const z = -HALF + 0.012 + ((n + 0.5) / drops) * (2 * HALF - 0.024)
        const drop = new SphereGeometry(0.0013, by(5, 8, 12), by(4, 6, 8)).scale(1, 2.6, 1)
        add(drop.translate(side * x, 0, z + 0.006 * sin(i * 2 + n)), 'spark', COLORS.rain)
      }
    })

  // --- Water that runs down, and grains of soil in it ---
  const runs = 4
  for (let i = 0; i < runs; i++) {
    const bare = body('water', `bare-${i}`, true)
    for (const line of [0, 1])
      bare(
        new SphereGeometry(0.0042, by(8, 14, 20), by(6, 10, 14))
          .scale(2.3, 0.5, 1)
          .translate(0, 0, line * 0.04),
        'spark',
        COLORS.muddy,
      )
    const green = body('water', `green-${i}`, true)
    for (const line of [0, 1])
      green(
        new SphereGeometry(0.0026, by(8, 14, 20), by(6, 10, 14))
          .scale(1.5, 0.6, 1)
          .translate(0, 0, line * 0.04),
        'spark',
        COLORS.clear,
      )
  }
  const grains = 6
  for (let i = 0; i < grains; i++) {
    const add = body('grains', `grain-${i}`)
    for (let n = 0; n < 4; n++)
      add(
        new SphereGeometry(0.0021 + 0.0009 * chance(), by(5, 8, 12), by(4, 6, 9)).translate(
          (chance() - 0.5) * 0.012,
          0.0008 + chance() * 0.002,
          (n % 2) * 0.04 - 0.001 - chance() * 0.005,
        ),
        'bone',
        COLORS.grain,
      )
  }

  body('board')(block(0.43, 0.008, 0.15, 0.003).translate(0, -0.0042, 0), 'wood', COLORS.board)

  /** Where something is that runs over the ground, as long as it goes on. */
  const down = (side: number, along: number, phase: number): Pose => {
    if (along < 0)
      return { ...HIDDEN, position: new Vector3(side * 0.03, groundAt(0.03), cutsAt(-0.03)[0]) }
    const x = side * (0.03 + along * (side < 0 ? 0.1 : 0.15))
    const z = cutsAt(x)[0]!
    const y = groundAt(x) - lostAt(x, z) * wornAt(phase) + 0.0014
    const size = Math.min(1, along * 8, (1 - along) * 8) + 1e-4
    return { position: new Vector3(x, y, z), scale: new Vector3(size, size, size) }
  }
  const pose = (phase: number): Record<string, Pose> => {
    const worn = wornAt(phase)
    const made: Record<string, Pose> = {
      'soil-back': { morphs: [worn] },
      'soil-front': { morphs: [worn] },
      pile: {
        position: new Vector3(0, groundAt(FOOT) - 0.0002, 0),
        scale: worn < 0.01 ? HIDDEN.scale! : new Vector3(1, worn, 1),
      },
    }
    for (const side of [-1, 1])
      places.forEach((x, i) => {
        const along = againAt(phase, RAIN.laps, i * 0.27 + (side < 0 ? 0 : 0.13), RAIN.from, RAIN.to)
        const [start, end] = [0.198, groundAt(x) + 0.004 - (side < 0 ? 0.015 * worn : 0)]
        const size = Math.min(1, along * 8, (1 - along) * 12) * rainAt(phase) + 1e-4
        made[`rain-${side < 0 ? 'bare' : 'green'}-${i}`] =
          along < 0
            ? { ...HIDDEN, position: new Vector3(0, start, 0) }
            : { position: new Vector3(0, start + (end - start) * along, 0), scale: new Vector3(1, size, 1) }
      })
    for (let i = 0; i < runs; i++) {
      made[`bare-${i}`] = down(-1, againAt(phase, WATER.bare, i / runs, WATER.from, WATER.to), phase)
      made[`green-${i}`] = down(1, againAt(phase, WATER.green, i / runs, WATER.from, WATER.to), phase)
    }
    for (let i = 0; i < grains; i++)
      made[`grain-${i}`] = down(-1, againAt(phase, WATER.bare, (i + 0.5) / grains, 0.1, 0.54), phase)
    return made
  }
  return swapped({ bodies, pose, frames: 320 })
}
