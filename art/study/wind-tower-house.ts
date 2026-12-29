// A house in a desert town, as in Yazd in Iran: thick walls of mud brick, a yard with a pool, a cellar over an
// underground canal, and a tower that brings the wind down. The cut takes away the front half. Each half of the walls
// and the ground has a face of its own just behind the cut, so that the cut shows the real colors. How the air moves
// is in wind-tower-house-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Quaternion,
  SphereGeometry,
  Vector3,
  type Color,
} from 'three'
import type { Piece, Pose, StudySource, Tier } from './kit.ts'
import {
  ARROWS,
  arrowAt,
  CANAL,
  CELLAR,
  GRATE,
  HOUSE,
  onWay,
  POOL,
  TOWER,
  WELL,
  type Way,
} from './wind-tower-house-motion.ts'
import { HIDDEN, workshop } from './parts.ts'
import { dice, solidOf } from './shapes.ts'

const COLORS = {
  brick: 0xc99f6a,
  tower: 0xd2ab78,
  roof: 0xb98f5c,
  soil: 0x9a7448,
  water: 0x3f9be6,
  leaf: 0x4f8a35,
  trunk: 0x6b4a2d,
  fruit: 0xc93a2b,
  tile: 0x2f7f8f,
  door: 0x7a4a26,
  rug: 0xa8322e,
  cushion: 0xe2c27a,
  wind: 0xe9b43a,
  cool: 0x2f7fe0,
  warm: 0xe0552a,
  night: 0x5a6fd8,
}
const FACE = 0.0003
const GROUND = { left: -0.176, right: 0.176, bottom: -0.084, deep: 0.092 }

type Solid = (x: number, y: number, z: number) => boolean
const within = (n: number, [from, to]: readonly [number, number] | readonly number[]) =>
  n > from! && n < to!

/** All faces between what is solid and what is not, on a grid that has a line at each edge. */
function carved(solid: Solid, edges: readonly (readonly number[])[], fine: number) {
  const lines = edges.map((list) => {
    const all = [...new Set(list)].sort((a, b) => a - b)
    return all.flatMap((from, i) => {
      const to = all[i + 1]
      if (to === undefined) return [from]
      const n = Math.max(1, Math.ceil((to - from) / fine))
      return Array.from({ length: n }, (_, k) => from + ((to - from) * k) / n)
    })
  })
  const [xs, ys, zs] = lines as [number[], number[], number[]]
  const middle = (list: number[], i: number) => (list[i]! + list[i + 1]!) / 2
  const has = (i: number, j: number, k: number) =>
    i >= 0 &&
    j >= 0 &&
    k >= 0 &&
    i < xs.length - 1 &&
    j < ys.length - 1 &&
    k < zs.length - 1 &&
    solid(middle(xs, i), middle(ys, j), middle(zs, k))
  const places: number[] = []
  const index: number[] = []
  const quad = (...corners: [number, number, number][]) => {
    const first = places.length / 3
    for (const [i, j, k] of corners) places.push(xs[i]!, ys[j]!, zs[k]!)
    index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < ys.length - 1; j++)
      for (let k = 0; k < zs.length - 1; k++) {
        if (!has(i, j, k)) continue
        const [I, J, K] = [i + 1, j + 1, k + 1]
        if (!has(I, j, k)) quad([I, j, k], [I, J, k], [I, J, K], [I, j, K])
        if (!has(i - 1, j, k)) quad([i, j, k], [i, j, K], [i, J, K], [i, J, k])
        if (!has(i, J, k)) quad([i, J, k], [i, J, K], [I, J, K], [I, J, k])
        if (!has(i, j - 1, k)) quad([i, j, k], [I, j, k], [I, j, K], [i, j, K])
        if (!has(i, j, K)) quad([i, j, K], [I, j, K], [I, J, K], [i, J, K])
        if (!has(i, j, k - 1)) quad([i, j, k], [i, J, k], [I, J, k], [I, j, k])
      }
  return solidOf(places, index)
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, bar } = workshop(tier)
  const fine = by(0.03, 0.011, 0.007)
  const { left, right, deep, wall, roof, yard, winter } = HOUSE
  const inner = deep - wall

  /** Makes the back half, and the front half that the cut takes away. */
  const halves = (
    part: string,
    solid: Solid,
    edges: readonly [readonly number[], readonly number[], readonly number[]],
    color: number,
    more: Partial<Piece> = {},
  ) => {
    for (const side of [-1, 1]) {
      const z = [FACE, ...edges[2]].map((n) => side * n)
      body(part, `${part}-${side < 0 ? 'back' : 'front'}`)(
        carved((x, y, at) => solid(x, y, Math.abs(at)), [edges[0], edges[1], z], fine),
        'bone',
        color,
        more,
      )
    }
  }
  const bricks: Partial<Piece> = {
    tint: (point: Vector3, target: Color) =>
      target.multiplyScalar(
        0.95 + 0.06 * Math.sin(point.y * 900) + 0.03 * Math.sin(point.x * 230 + point.z * 310),
      ),
  }

  // --- Ground, with the cellar, the well and the canal cut out of it ---
  halves(
    'ground',
    (x, y, z) => {
      if (within(x, CELLAR.x) && within(y, CELLAR.y) && z < CELLAR.z) return false
      if (within(x, [TOWER.left + wall, TOWER.middle[0]]) && y > CELLAR.y[1] && z < TOWER.deep - 0.004)
        return false
      if (within(x, GRATE.x) && y > CELLAR.y[1] && z < GRATE.z) return false
      if (within(x, WELL.x) && within(y, [CANAL.y[1], CELLAR.y[0]]) && z < WELL.z) return false
      if (within(y, CANAL.y) && z < CANAL.z) return false
      return !(within(x, POOL.x) && y > POOL.y && z < POOL.z)
    },
    [
      [
        GROUND.left,
        GROUND.right,
        ...CELLAR.x,
        TOWER.left + wall,
        TOWER.middle[0],
        ...GRATE.x,
        ...WELL.x,
        ...POOL.x,
      ],
      [GROUND.bottom, -FACE, ...CELLAR.y, ...CANAL.y, POOL.y],
      [GROUND.deep, CELLAR.z, TOWER.deep - 0.004, GRATE.z, WELL.z, POOL.z],
    ],
    COLORS.soil,
    {
      tint: (point, target) =>
        target.multiplyScalar(0.9 + 0.1 * Math.sin(point.y * 260 + 2 * Math.sin(point.x * 30))),
    },
  )

  // --- Walls: around the whole house, and between the rooms and the yard ---
  halves(
    'walls',
    (x, y, z) => {
      if (z > inner) return true
      if (x < left + wall || x > right - wall) return true
      // The summer room is wide open to the yard, but for a pillar at the side
      if (within(x, [yard[0] - wall, yard[0]])) return z > 0.05 || y > 0.046
      // The winter room has a thick wall with two tall windows and a door
      if (within(x, [yard[1], winter[0]])) return y > 0.042 || within(z, [0.012, 0.022]) || z > 0.05
      return false
    },
    [
      [left, left + wall, yard[0] - wall, yard[0], yard[1], winter[0], right - wall, right],
      [0, 0.042, 0.046, roof[0]],
      [0.012, 0.022, 0.05, inner, deep],
    ],
    COLORS.brick,
    bricks,
  )

  // The door to the street, with a dark frame, is in the half that the cut takes away
  const door = body('walls', 'street-door', true)
  door(new BoxGeometry(0.02, 0.034, 0.0012).translate(0.054, 0.0172, deep + 0.0007), 'wood', COLORS.trunk)
  door(new BoxGeometry(0.0072, 0.031, 0.0012).translate(0.0499, 0.0157, deep + 0.0013), 'wood', COLORS.door)
  door(new BoxGeometry(0.0072, 0.031, 0.0012).translate(0.0581, 0.0157, deep + 0.0013), 'wood', COLORS.door)

  // --- Roofs over the two rooms. The yard is open to the sky ---
  halves(
    'roof',
    (x, _y, z) => {
      if (within(x, yard)) return z > inner
      return !(x < TOWER.right && z < TOWER.deep)
    },
    [[left, TOWER.right, yard[0], yard[1], right], [...roof], [TOWER.deep, inner, deep]],
    COLORS.roof,
    bricks,
  )

  // --- The tower: two shafts, open at the top on two sides. The left one goes down to the cellar ---
  const post = 0.0035
  halves(
    'tower',
    (x, y, z) => {
      const side = z > TOWER.deep - 0.004
      const divide = within(x, TOWER.middle)
      if (y < roof[0]) return x < TOWER.middle[1] && (side || divide)
      if (y > TOWER.vent[1]) return true
      if (divide) return true
      const outer = x < TOWER.left + wall || x > TOWER.right - wall
      if (y < TOWER.vent[0]) return side || outer
      // Between the posts, the wind can get in
      return side
        ? outer || within(x, [-0.131, -0.127]) || within(x, [-0.146, -0.142])
        : outer && within(z, [0.0075, 0.0075 + post])
    },
    [
      [
        TOWER.left,
        TOWER.left + wall,
        -0.146,
        -0.142,
        ...TOWER.middle,
        -0.131,
        -0.127,
        TOWER.right - wall,
        TOWER.right,
      ],
      [0, ...roof, ...TOWER.vent, TOWER.top],
      [0.0075, 0.0075 + post, TOWER.deep - 0.004, TOWER.deep],
    ],
    COLORS.tower,
    bricks,
  )

  // --- Water ---
  const water = body('canal', 'canal-water', true)
  water(
    new BoxGeometry(
      GROUND.right - GROUND.left - 0.0004,
      CANAL.water - CANAL.y[0] - 0.0004,
      CANAL.z - FACE - 0.0004,
    ).translate(0, (CANAL.water + CANAL.y[0]) / 2, -(CANAL.z + FACE) / 2),
    'paint',
    COLORS.water,
  )
  const pool = body('pool', 'pool', true)
  const [poolLong, poolAt] = [POOL.x[1] - POOL.x[0], (POOL.x[0] + POOL.x[1]) / 2]
  pool(
    new BoxGeometry(poolLong - 0.0006, 0.005, POOL.z - FACE - 0.0006).translate(
      poolAt,
      POOL.y + 0.0029,
      -(POOL.z + FACE) / 2,
    ),
    'paint',
    COLORS.water,
  )
  pool(
    new BoxGeometry(poolLong + 0.006, 0.0016, 0.003).translate(poolAt, 0.0009, -POOL.z - 0.0017),
    'paint',
    COLORS.tile,
  )
  for (const x of [POOL.x[0] - 0.0017, POOL.x[1] + 0.0017])
    pool(
      new BoxGeometry(0.003, 0.0016, POOL.z).translate(x, 0.0009, -POOL.z / 2 - FACE),
      'paint',
      COLORS.tile,
    )

  // --- Trees in the yard ---
  const chance = dice(11)
  const trees = body('trees')
  for (const [x, z, high] of [
    [-0.012, -0.053, 0.034],
    [0.058, -0.056, 0.03],
  ] as const) {
    trees(bar([x, -0.001, z], [x, high, z], 0.0018, 0.0012), 'wood', COLORS.trunk)
    for (let i = 0; i < by(5, 9, 12); i++) {
      const [turn, r] = [chance() * 6.283, 0.008 * Math.sqrt(chance())]
      trees(
        new SphereGeometry(0.0062 + 0.002 * chance(), by(6, 10, 14), by(5, 8, 10)).translate(
          x + r * Math.cos(turn),
          high + 0.012 * chance(),
          z + r * Math.sin(turn),
        ),
        'leaf',
        COLORS.leaf,
      )
    }
    for (let i = 0; i < 5; i++) {
      const turn = chance() * 6.283
      trees(
        new SphereGeometry(0.0016, 6, 5).translate(
          x + 0.0135 * Math.cos(turn),
          high + 0.002 + 0.01 * chance(),
          z + 0.0135 * Math.sin(turn),
        ),
        'plastic',
        COLORS.fruit,
      )
    }
  }

  // --- What is in the rooms ---
  const home = body('things')
  const lay = (
    x: number,
    y: number,
    z: number,
    long: number,
    wide: number,
    color: number,
    thick = 0.0014,
  ) => home(new BoxGeometry(long, thick, wide).translate(x, y + thick / 2 + 0.0002, z), 'skin', color)
  lay(-0.052, 0, -0.036, 0.03, 0.03, COLORS.rug)
  lay(-0.078, CELLAR.y[0], -0.034, 0.036, 0.03, COLORS.rug)
  lay(-0.066, CELLAR.y[0] + 0.0014, -0.044, 0.01, 0.008, COLORS.cushion, 0.004)
  lay(0.12, 0, -0.03, 0.042, 0.036, COLORS.rug)
  lay(0.138, 0.0014, -0.042, 0.01, 0.01, COLORS.cushion, 0.004)
  for (const x of [-0.116, -0.106]) {
    home(
      new CylinderGeometry(0.0022, 0.0034, 0.009, by(8, 16, 24)).translate(
        x - 0.018,
        CELLAR.y[0] + 0.0046,
        -0.05,
      ),
      'ceramic',
      COLORS.door,
    )
    home(
      new SphereGeometry(0.0036, by(8, 14, 20), by(6, 10, 14)).translate(
        x - 0.018,
        CELLAR.y[0] + 0.0042,
        -0.05,
      ),
      'ceramic',
      COLORS.door,
    )
  }

  // --- Air ---
  const parts: Record<Way, [string, number]> = {
    wind: ['wind', COLORS.wind],
    cool: ['cool-air', COLORS.cool],
    warm: ['warm-air', COLORS.warm],
    nightLeft: ['night-air', COLORS.night],
    nightRight: ['night-air', COLORS.night],
  }
  const ways = Object.keys(parts) as Way[]
  for (const way of ways)
    for (let i = 0; i < ARROWS[way]; i++) {
      const [part, color] = parts[way]
      const add = body(part, `${way}-${i}`, true)
      add(new ConeGeometry(0.0036, 0.0075, by(8, 14, 20)).translate(0, 0.003, 0), 'plastic', color)
      add(
        new CylinderGeometry(0.0013, 0.0013, 0.008, by(6, 10, 14)).translate(0, -0.0045, 0),
        'plastic',
        color,
      )
    }
  const up = new Vector3(0, 1, 0)
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {}
    for (const way of ways)
      for (let i = 0; i < ARROWS[way]; i++) {
        const { share, size } = arrowAt(way, i, phase)
        const { place, ahead } = onWay(way, share)
        made[`${way}-${i}`] = {
          position: new Vector3(...place),
          rotation: new Quaternion().setFromUnitVectors(up, new Vector3(...ahead).normalize()),
          scale: size < 0.02 ? HIDDEN.scale! : new Vector3(size, size, size),
        }
      }
    return made
  }
  return { bodies, pose, frames: 240 }
}
