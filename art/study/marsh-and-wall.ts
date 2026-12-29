// A block cut out of a coast, as a display model: the sea, a salt marsh, a sea wall and the land behind it. The cut
// takes away the front half, so that peat, roots and the foot of the wall show. When what happens is in
// marsh-and-wall-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  Shape,
  SphereGeometry,
  Vector3,
} from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import {
  aliveAt,
  BASE,
  bottomAt,
  CARBON,
  carbonWay,
  DROWNED,
  EDGE,
  GRAINS,
  grainWay,
  grownAt,
  GROWN,
  LAND,
  leftAt,
  levelAt,
  LONG,
  LOW,
  MARSH,
  TOP,
  turnAt,
  WALL,
  waveAt,
  wavesAt,
} from './marsh-and-wall-motion.ts'
import { HIDDEN, smoothPath, workshop, type Point } from './parts.ts'

const { min, sin } = Math

const COLORS = {
  sand: 0xc9ae7c,
  peat: 0x4a3324,
  fresh: 0xb98d5c,
  grass: 0x5d9a3a,
  young: 0x9cbf52,
  dead: 0x7a5a26,
  root: 0xe6d5ae,
  water: 0x3d8fc4,
  wall: 0xb9bcbc,
  steel: 0x5d6a74,
  stone: 0x7f8486,
  fill: 0xa07c50,
  lawn: 0x6f9c4c,
  house: 0xe9e2d2,
  roof: 0xa8452f,
  door: 0x3d5a78,
  pole: 0xf5f2ea,
  mark: 0xc8352b,
  mud: 0xb98a4e,
  carbon: 0x111111,
  board: 0x8a6b4a,
}
const HALF = 0.06
/** Each half has a face of its own here, a little behind the cut, so that the cut shows the real colors. */
const FACE = 0.0004

export function build(tier: Tier): StudySource {
  const { by, bodies, body, tube, block, extruded, bar } = workshop(tier)
  /** Numbers that look like chance and are the same in every build. */
  let seed = 11
  const chance = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }

  /** The back or the front half of a layer between two heights that change along x. */
  const layer = (
    side: number,
    bottom: (x: number) => number,
    top: (x: number, z: number) => number,
    from: number,
    to: number,
    pieces: number,
    face = FACE,
    inset = 0,
  ) => {
    const deep = HALF - face - inset
    const made = new BoxGeometry(to - from, 1, deep, pieces, 1, by(2, 6, 10)).translate(
      (from + to) / 2,
      0,
      side * (face + deep / 2),
    )
    const { position } = made.attributes
    for (let i = 0; i < position!.count; i++) {
      const [x, z] = [position!.getX(i), position!.getZ(i)]
      position!.setY(i, position!.getY(i) < 0 ? bottom(x) : top(x, z))
    }
    made.computeVertexNormals()
    return made
  }
  const halves = [-1, 1] as const
  const named = (name: string, side: number) => `${name}-${side < 0 ? 'back' : 'front'}`

  // --- Sand, peat, and the layer that is added later ---
  for (const side of halves) {
    body('sand', named('sand', side), true)(
      layer(
        side,
        () => 0,
        (x) => bottomAt(x),
        -LONG,
        LONG,
        by(16, 40, 70),
      ),
      'bone',
      COLORS.sand,
    )
    body('peat', named('peat', side), true)(
      layer(
        side,
        () => BASE + 0.0003,
        (x, z) => MARSH - (x < EDGE + 0.004 ? 0.006 : 0) + 0.0004 * sin(x * 160) * sin(z * 130),
        EDGE,
        WALL - 0.0004,
        by(30, 60, 100),
      ),
      'bone',
      COLORS.peat,
      {
        tint: (point, target) =>
          target.multiplyScalar(0.95 + 0.2 * sin(point.y * 1500 + 2 * sin(point.x * 60))),
      },
    )
    const added = body('new-layer', named('new-layer', side), true)
    bodies.at(-1)!.morphs = [
      (point) => {
        if (point.y > MARSH + 0.0007) point.y += GROWN - 0.0008
        return point
      },
    ]
    added(
      layer(
        side,
        () => MARSH + 0.0005,
        () => MARSH + 0.0009,
        EDGE + 0.006,
        WALL - 0.0004,
        by(4, 8, 12),
        FACE - 0.0002,
      ),
      'bone',
      COLORS.fresh,
    )
  }

  // --- Grass, alive and dead, and its roots. All of it stands on the surface, so its own ground is at 0 ---
  const lean = (point: Vector3) => {
    point.x += Math.max(point.y, 0) * 0.55
    return point
  }
  const grass = body('grass')
  bodies.at(-1)!.morphs = [lean]
  const dead = body('grass', 'dead-grass')
  const tufts = by(60, 240, 440)
  for (let i = 0; i < tufts; i++) {
    const [x, z] = [EDGE + 0.008 + chance() * (WALL - EDGE - 0.032), (chance() * 2 - 1) * (HALF - 0.003)]
    for (let n = 0; n < by(3, 4, 5); n++) {
      const tall = 0.013 + 0.009 * chance()
      grass(
        new ConeGeometry(0.0011, tall, 3, by(1, 2, 3), true)
          .translate(0, tall / 2, 0)
          .rotateZ((chance() - 0.5) * 0.5)
          .rotateX((chance() - 0.5) * 0.5)
          .translate(x + (chance() - 0.5) * 0.005, -0.0008, z + (chance() - 0.5) * 0.004),
        'leaf',
        n % 2 ? COLORS.grass : COLORS.young,
      )
    }
    for (let n = 0; n < by(2, 2, 3); n++)
      dead(
        new ConeGeometry(0.0021, 0.011 + 0.006 * chance(), 3, 1, true)
          .translate(0, 0.006, 0)
          .rotateZ((chance() - 0.5) * 1.6)
          .translate(x + (chance() - 0.5) * 0.008, -0.0006, z + (chance() - 0.5) * 0.004),
        'bone',
        COLORS.dead,
      )
  }
  /** Short roots of one plant. Each has its top at 0. */
  const plant = (add: typeof grass, x: number, z: number, deep: number, thick: number) => {
    for (let n = 0; n < 3; n++) {
      const [way, end] = [(n - 1) * 0.004 + (chance() - 0.5) * 0.003, deep * (0.6 + 0.4 * chance())]
      const points: Point[] = [
        [x, -0.0004, z],
        [x + way * 0.6, -end * 0.4, z],
        [x + way, -end, z],
      ]
      add(tube(smoothPath(points), thick, by(2, 5, 8), by(3, 4, 6)), 'bone', COLORS.root)
    }
  }
  // The first row lies in the face of the cut, where it can be seen. The others show in the transparent view
  const roots = body('roots')
  const newRoots = body('roots', 'new-roots')
  const plants = by(14, 26, 34)
  for (const z of [0.0002, -0.025, -0.05].slice(0, by(2, 3, 3)))
    for (let i = 0; i < plants; i++) {
      const x = EDGE + 0.012 + (i / (plants - 1)) * (WALL - EDGE - 0.036)
      plant(roots, x, z, 0.018, 0.0008)
      if (z > 0) plant(newRoots, x + 0.002, z, 0.0095, 0.0006)
    }

  // --- The wall with its foot, the steel below it, and stones in front ---
  const outline = new Shape()
  outline.moveTo(WALL, BASE + 0.0003)
  outline.lineTo(WALL + 0.05, BASE + 0.0003)
  outline.lineTo(WALL + 0.05, BASE + 0.009)
  outline.lineTo(WALL + 0.02, BASE + 0.011)
  outline.lineTo(WALL + 0.012, TOP)
  outline.lineTo(WALL, TOP)
  outline.closePath()
  for (const side of halves) {
    const deep = HALF - FACE
    body('wall', named('wall', side))(
      extruded(outline, deep).translate(0, 0, side * (FACE + deep / 2)),
      'bone',
      COLORS.wall,
    )
    const piles = body('piles', named('piles', side))
    piles(
      new BoxGeometry(0.004, 0.036, deep - 0.002).translate(
        WALL + 0.006,
        0.0275,
        side * (deep / 2 - 0.0008),
      ),
      'dark-steel',
      COLORS.steel,
    )
    body('land', named('land', side), true)(
      layer(
        side,
        (x) => (x < WALL + 0.05 ? BASE + 0.0114 : BASE + 0.0003),
        () => LAND,
        WALL + 0.0186,
        LONG,
        by(12, 24, 40),
      ),
      'bone',
      COLORS.fill,
      {
        tint: (point, target) => (point.y > LAND - 0.0025 ? target.set(COLORS.lawn) : target),
      },
    )
  }
  const stones = body('stones')
  const count = by(6, 8, 8)
  for (const row of [0, 1])
    for (let i = 0; i < count - row; i++) {
      const z = -HALF + 0.006 + ((i + row / 2) / (count - 1)) * (2 * HALF - 0.012)
      const r = 0.0052 + 0.0032 * chance()
      stones(
        new IcosahedronGeometry(r, 0)
          .rotateY(chance() * 6)
          .rotateX(chance() * 6)
          .scale(1.1, 0.85, 1)
          .translate(WALL - 0.0075 - 0.0075 * (1 - row), MARSH + 0.003 + 0.0068 * row, z),
        'bone',
        COLORS.stone,
      )
    }

  // --- A house, and a pole with marks in the sea ---
  const house = body('house')
  house(block(0.03, 0.02, 0.034, 0.001).translate(0.172, LAND + 0.0098, -0.03), 'paint', COLORS.house)
  const gable = new Shape()
  gable.moveTo(-0.019, 0)
  gable.lineTo(0.019, 0)
  gable.lineTo(0, 0.014)
  gable.closePath()
  house(extruded(gable, 0.038).translate(0.172, LAND + 0.0199, -0.03), 'paint', COLORS.roof)
  house(block(0.008, 0.012, 0.002, 0.0004).translate(0.172, LAND + 0.0065, -0.0125), 'paint', COLORS.door)
  const pole = body('gauge')
  const [px, pz] = [-0.13, -0.03]
  pole(bar([px, 0.032, pz], [px, 0.13, pz], 0.0022), 'paint', COLORS.pole)
  for (let i = 0; i < 6; i++)
    pole(
      new CylinderGeometry(0.0025, 0.0025, 0.004, by(8, 16, 28)).translate(px, 0.05 + i * 0.013, pz),
      'paint',
      COLORS.mark,
    )

  // --- The sea ---
  const wave = (green: boolean, part: 0 | 1) => (point: Vector3) => {
    if (point.y > LOW - 0.0001) point.y += 0.01 * leftAt(point.x, green) * waveAt(point.x)[part]
    return point
  }
  for (const side of halves) {
    const water = body('water', named('water', side), true)
    bodies.at(-1)!.morphs = [
      (point) => {
        if (point.y > LOW - 0.0001) point.y += DROWNED - LOW
        return point
      },
      wave(true, 0),
      wave(true, 1),
      wave(false, 0),
      wave(false, 1),
    ]
    water(
      layer(
        side,
        (x) => min(bottomAt(x) - 0.0008, 0.044),
        () => LOW,
        -LONG,
        WALL - 0.0006,
        by(56, 110, 180),
        0.0008,
        0.0006,
      ),
      'oil',
      COLORS.water,
    )
  }

  // --- Mud that settles, and carbon on its way into the peat ---
  for (let i = 0; i < GRAINS; i++) {
    const add = body('mud', `mud-${i}`, true)
    for (let n = 0; n < 3; n++)
      add(
        new SphereGeometry(0.0017, by(6, 10, 14), by(4, 7, 10)).translate(n * 0.005, 0.0012 * (n % 2), 0),
        'spark',
        COLORS.mud,
      )
  }
  for (let i = 0; i < CARBON; i++)
    body('carbon', `carbon-${i}`, true)(
      new SphereGeometry(0.0026, by(8, 14, 20), by(6, 10, 14)),
      'spark',
      COLORS.carbon,
    )

  body('board')(block(0.43, 0.008, 0.15, 0.003).translate(0, -0.0042, 0), 'wood', COLORS.board)

  /** A thing on its way. It grows at the start and shrinks at the end. */
  const moving = (way: number, place: (way: number) => Vector3): Pose => {
    if (way < 0) return { ...HIDDEN, position: place(0) }
    const size = min(1, way * 8, (1 - way) * 8) + 1e-4
    return { position: place(way), scale: new Vector3(size, size, size) }
  }
  const pose = (phase: number): Record<string, Pose> => {
    const [grown, alive] = [grownAt(phase), aliveAt(phase)]
    const height = wavesAt(phase) / 0.01
    const [a, b] = turnAt(phase)
    const sea = {
      morphs: [
        (levelAt(phase) - LOW) / (DROWNED - LOW),
        height * alive * a,
        height * alive * b,
        height * (1 - alive) * a,
        height * (1 - alive) * b,
      ],
    }
    // Before the marsh has grown, there is no new layer to see
    const layered: Pose = { ...(grown < 1e-4 && HIDDEN), morphs: [grown / GROWN] }
    const surface = new Vector3(0, MARSH + grown, 0)
    const made: Record<string, Pose> = {
      'water-back': sea,
      'water-front': sea,
      'new-layer-back': layered,
      'new-layer-front': layered,
      grass: {
        position: surface,
        scale: alive < 0.02 ? HIDDEN.scale! : new Vector3(1, alive, 1),
        morphs: [Math.max(0, height - 0.2) * (0.6 + 0.4 * a)],
      },
      'dead-grass': {
        position: surface,
        scale: alive > 0.98 ? HIDDEN.scale! : new Vector3(1, 1 - alive, 1),
      },
      roots: { position: new Vector3(0, MARSH, 0) },
      'new-roots': grown < 1e-4 ? HIDDEN : { position: surface, scale: new Vector3(1, grown / GROWN, 1) },
    }
    for (let i = 0; i < GRAINS; i++) {
      const end = -0.06 + 0.016 * i
      made[`mud-${i}`] = moving(grainWay(phase, i), (way) => {
        const over = min(way / 0.6, 1)
        const down = Math.max((way - 0.6) / 0.4, 0)
        return new Vector3(-0.17 + (end + 0.17) * over, 0.0745 - 0.0035 * down, 0.002)
      })
    }
    for (let i = 0; i < CARBON; i++) {
      const x = -0.055 + 0.03 * i
      made[`carbon-${i}`] = moving(
        carbonWay(phase, i),
        (way) => new Vector3(x, 0.128 - 0.076 * way, 0.0012),
      )
    }
    return made
  }
  return { bodies, pose, frames: 320 }
}
