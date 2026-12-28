// The Moon as a model, cut open. The layers are plates at the cut, behind the crust, and true to scale. Basins and
// craters are deeper than real ones. What moves, and when, is in moon-motion.ts.
import {
  BoxGeometry,
  type BufferGeometry,
  type Color,
  Color as Shade,
  CylinderGeometry,
  IcosahedronGeometry,
  LatheGeometry,
  Quaternion,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import {
  BASIN_DEPTH,
  basinAt,
  BASINS,
  CORE,
  craterAt,
  crustAt,
  crustNow,
  crystalsAt,
  DARK,
  fullAt,
  FIRM,
  HIT,
  INNER_CORE,
  LAVA_LEVEL,
  MELT,
  meltAt,
  mix,
  MOON,
  piecesAt,
  type Point,
  RINGS,
  rockAt,
  SOFT,
  SOLID,
  wayUpAt,
  YOUNG,
} from './moon-motion.ts'

const { PI, atan2, cos, max, min, sin } = Math

const COLORS = {
  crust: 0xa19d95,
  bright: 0xf1eee6,
  dull: 0x7f7b75,
  dark: 0x4b4d52,
  lava: 0xff7a1f,
  melt: 0xff9426,
  crystal: 0xe3e9ee,
  mantle: 0x7f8a5c,
  soft: 0xc4763a,
  core: 0xffb03a,
  inner: 0x9aa4ad,
  rock: 0x6d5a4a,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name: string, extra: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], unshaded: true, ...extra }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, more: Partial<Piece> = {}) =>
      void made.pieces.push({ geometry, surface, color, ...more })
  }
  let seed = 5
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const wayOf = (point: Vector3): Point => {
    const long = point.length()
    return [point.x / long, point.y / long, point.z / long]
  }
  /** Moves each point of a shape, and works out its light anew. */
  const shaped = (geometry: BufferGeometry, place: (point: Vector3) => Vector3) => {
    geometry.deleteAttribute('uv')
    geometry.deleteAttribute('normal')
    const made = mergeVertices(geometry, 1e-6)
    const at = made.getAttribute('position')
    const point = new Vector3()
    for (let i = 0; i < at.count; i++) {
      place(point.fromBufferAttribute(at, i))
      at.setXYZ(i, point.x, point.y, point.z)
    }
    made.computeVertexNormals()
    return made
  }
  /** The same shape seen from its other side, for the inner wall of something hollow. */
  const turned = (geometry: BufferGeometry) => {
    const index = geometry.getIndex()!
    for (let i = 0; i < index.count; i += 3) {
      const [b, c] = [index.getX(i + 1), index.getX(i + 2)]
      index.setX(i + 1, c)
      index.setX(i + 2, b)
    }
    geometry.computeVertexNormals()
    return geometry
  }

  // --- Crust: ground with basins and craters outside, a smooth wall inside ---
  const ground = (way: Point) => 1 - basinAt(way) - craterAt(way)
  const isInner = (point: Vector3) => point.length() / MOON < 1 - crustAt(wayOf(point)) + 0.0015
  // Each of these says where the ground is, not how far it moves. That gives the right light on every slope.
  const at = (point: Vector3, height: (way: Point) => number) => {
    const way = wayOf(point)
    return point.set(...way).multiplyScalar(height(way) * MOON)
  }
  const thin = (point: Vector3) => (isInner(point) ? at(point, () => 1) : point)
  const noBasin = (point: Vector3) => (isInner(point) ? point : at(point, (way) => 1 - craterAt(way)))
  const noCraters = (point: Vector3) => (isInner(point) ? point : at(point, (way) => 1 - basinAt(way)))
  const crust = body('crust', 'crust', { morphs: [thin, noBasin, noCraters] })
  const [bright, dull] = [new Shade(COLORS.bright), new Shade(COLORS.dull)]
  /** Patches of lighter and darker ground. */
  const tint = (point: Vector3, target: Color) => {
    const way = wayOf(point)
    const [x, y, z] = way
    const patch =
      sin(5 * x + 2 * sin(4 * y)) * cos(6 * z - 2 * sin(3 * x)) +
      0.5 * sin(17 * x + 3 * sin(13 * z)) * cos(19 * y)
    target.lerp(patch > 0 ? bright : dull, min(0.4, 0.3 * Math.abs(patch)))
    return target
  }
  const outside = shaped(new IcosahedronGeometry(MOON, by(12, 38, 76)), (point) => at(point, ground))
  // The light of the ground comes from its formula, as it does in the morphs, so that no trace of a crater stays behind
  const normals = outside.getAttribute('normal')
  for (let i = 0; i < normals.count; i++) {
    const here = new Vector3().fromBufferAttribute(outside.getAttribute('position'), i)
    const side = new Vector3(0, 1, 0).cross(here)
    if (side.lengthSq() < 1e-9) side.set(1, 0, 0)
    side.setLength(1e-4)
    const over = here.clone().cross(side).setLength(1e-4)
    const [a, b] = [side, over].map((step) => at(here.clone().add(step), ground).sub(here))
    const normal = a!.cross(b!).normalize()
    normals.setXYZ(i, normal.x, normal.y, normal.z)
  }
  crust(outside, 'bone', COLORS.crust, { smooth: true, tint })
  crust(
    turned(
      shaped(new IcosahedronGeometry(MOON, by(5, 12, 22)), (point) =>
        point.multiplyScalar(1 - crustAt(wayOf(point))),
      ),
    ),
    'bone',
    COLORS.crust,
    { smooth: true },
  )

  // --- Lava in the basins: once glowing, later dark ---
  const pool = ({ at, wide }: (typeof BASINS)[number]) => {
    const middle = new Vector3(...at)
    const rings = by(3, 6, 12)
    const around = by(10, 32, 64)
    const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), middle)
    // Out to the place where the wall of the basin reaches the top of the lava
    const edgeAt = (share: number) => {
      let edge = wide * 1.2
      while (basinAt(wayAt(edge, share)) < LAVA_LEVEL + 0.0004) edge -= wide / 200
      return edge
    }
    function wayAt(from: number, share: number): Point {
      return new Vector3(sin(from) * cos(share * 2 * PI), cos(from), sin(from) * sin(share * 2 * PI))
        .applyQuaternion(turn)
        .toArray() as Point
    }
    // A ball pressed flat: its upper half is the top of the lava, its lower half lies on the ground
    const ball = new SphereGeometry(1, around, rings * 2)
    return shaped(ball, (point) => {
      const above = point.y >= -1e-6
      const out = min(1, Math.hypot(point.x, point.z))
      const share = atan2(point.z, point.x) / (2 * PI)
      const way = wayAt(edgeAt(share) * (out > 0.999 ? 1 : Math.asin(out) / (PI / 2)), share)
      const floor = 1 - basinAt(way) + 0.0003
      return point.set(...way).multiplyScalar(MOON * (above ? max(floor, 1 - LAVA_LEVEL) : floor))
    })
  }
  const empty = (point: Vector3) => {
    const way = wayOf(point)
    return point.normalize().multiplyScalar(MOON * min(point.length() || 1, 1 - basinAt(way) + 0.0003))
  }
  const pools = (part: string, name: string, surface: Surface, color: number) => {
    const add = body(part, name, { morphs: [empty] })
    for (const basin of BASINS) add(pool(basin), surface, color, { smooth: true })
  }
  // Few triangles are too few for the shape of a basin, so there its floor is darker, like broken rock
  const floors = tier === 'low'
  if (floors) pools('crust', 'floors', 'bone', COLORS.dull)
  pools('plains', 'plains', 'bone', COLORS.dark)
  pools('lava-lakes', 'lava-pools', 'spark', COLORS.lava)

  // --- Layers: plates at the cut ---
  const plate = (inner: number, outer: (turn: number) => number, front: number) => {
    const [near, far] = [inner * MOON, inner * MOON + 1]
    const back = -0.004
    // A flat ring with four sides, turned to face the viewer. Its rim is then moved to where it belongs.
    const side = [
      [near, back],
      [far, back],
      [far, 0],
      [near, 0],
      [near, back],
    ].map(([x, y]) => new Vector2(x, y))
    const ring = new LatheGeometry(side, by(44, 96, 160)).rotateX(PI / 2)
    return shaped(ring, (point) => {
      const out = Math.hypot(point.x, point.y)
      const turn = atan2(point.y, point.x)
      const r = out > near + 0.5 ? outer(turn) * MOON : near
      return point.set(r * cos(turn), r * sin(turn), point.z + front)
    })
  }
  const under = (turn: number) => 1 - crustAt([cos(turn), sin(turn), 0]) - 0.002
  body('mantle', 'mantle')(plate(SOFT, under, 0.0004), 'rubber', COLORS.mantle)
  // While the ocean of melted rock is deep, there are two plates, and the outer one slides behind the inner one
  body('mantle', 'mantle-in')(
    plate(SOFT, () => MELT, 0.0004),
    'rubber',
    COLORS.mantle,
  )
  body('mantle', 'mantle-out')(plate(MELT * 0.96, under, 0.0003), 'rubber', COLORS.mantle)
  body('soft-rock', 'soft-rock')(
    plate(CORE, () => SOFT, 0.0008),
    'rubber',
    COLORS.soft,
  )
  body('outer-core', 'outer-core')(
    plate(INNER_CORE, () => CORE, 0.0012),
    'spark',
    COLORS.core,
  )
  body('inner-core', 'inner-core')(
    new SphereGeometry(INNER_CORE * MOON, by(20, 40, 64), by(12, 24, 40)).scale(1, 1, 0.5),
    'rubber',
    COLORS.inner,
    { smooth: true },
  )

  // --- The ocean of melted rock: a thick shell whose floor rises ---
  const floorUp = (point: Vector3) =>
    point.length() < MOON * 0.9 ? at(point, (way) => 1 - crustAt(way) - by(0.014, 0.006, 0.005)) : point
  const topDown = (point: Vector3) =>
    point.length() < MOON * 0.9 ? point : at(point, (way) => 1 - crustAt(way) - by(0.008, 0.003, 0.0025))
  const melt = body('melted-rock', 'melted-rock', { morphs: [floorUp, topDown] })
  const glow = (point: Vector3, target: Color) => {
    const [x, y, z] = wayOf(point)
    const heat =
      sin(9 * x + 3 * sin(8 * y)) * cos(9 * z + 3 * sin(7 * x)) + 0.4 * sin(23 * y + 4 * sin(19 * x))
    return target.lerp(new Shade(heat > 0 ? 0xffd873 : 0xd2470f), min(0.65, 0.6 * Math.abs(heat)))
  }
  melt(new SphereGeometry(MOON, by(24, 64, 128), by(13, 36, 80)), 'spark', COLORS.melt, {
    smooth: true,
    tint: glow,
  })
  melt(
    turned(shaped(new SphereGeometry(MOON * MELT, by(18, 40, 80), by(10, 24, 48)), (point) => point)),
    'spark',
    COLORS.melt,
    { smooth: true },
  )

  // --- Crystals that float up. Each ring is one body, drawn at distance 1 ---
  for (let ring = 0; ring < RINGS; ring++) {
    const add = body('crystals', `crystals-${ring}`)
    const count = by(11, 22, 30)
    for (let i = 0; i < count; i++) {
      const turn = ((i + ring / RINGS + 0.3 * random()) / count) * 2 * PI
      const size = 0.0044 + 0.002 * random()
      add(
        new BoxGeometry(size, size * 0.7, 0.004)
          .rotateZ(random() * 3)
          .translate(cos(turn) * MOON * (1 - 0.02 * random()), sin(turn) * MOON, 0),
        'ceramic',
        COLORS.crystal,
      )
    }
  }

  // --- The rock from space, and what it throws out ---
  const target = new Vector3(...BASINS[0]!.at)
  const rough = (point: Vector3) => {
    const [x, y, z] = wayOf(point)
    return point.multiplyScalar(1 + 0.16 * sin(3 * x + 2 * y) * cos(4 * z) + 0.08 * sin(9 * y + 5 * z))
  }
  body('space-rock', 'space-rock')(
    shaped(new IcosahedronGeometry(0.0085, by(3, 7, 12)), rough),
    'bone',
    COLORS.rock,
    { smooth: true },
  )
  const pieces = body('pieces', 'pieces')
  const lean = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), target)
  for (let i = 0; i < by(10, 36, 60); i++) {
    const turn = i * PI * (3 - Math.sqrt(5))
    const out = 0.35 + 0.6 * random()
    const long = 0.035 + 0.03 * random()
    const size = 0.0012 + 0.0022 * random()
    pieces(
      new IcosahedronGeometry(size, by(0, 1, 1)).translate(
        ...(new Vector3(out * cos(turn), 1, out * sin(turn))
          .normalize()
          .multiplyScalar(long)
          .applyQuaternion(lean)
          .toArray() as Point),
      ),
      i % 3 ? 'bone' : 'spark',
      i % 3 ? COLORS.crust : COLORS.lava,
    )
  }

  // --- Ways of the lava through mantle and crust, drawn from the middle of the Moon outward ---
  const ways = body('lava', 'lava-ways')
  const main = atan2(target.y, target.x)
  const [low, high] = [0.8, 1 - BASIN_DEPTH - 0.0005]
  for (const [turn, wide] of [
    [main - 0.13, 0.0011],
    [main + 0.02, 0.0015],
    [main + 0.15, 0.001],
  ] as const)
    ways(
      new CylinderGeometry(wide * 0.6, wide * 1.3, (high - low) * MOON, by(6, 10, 16), 1)
        .translate(0, ((high - low) / 2) * MOON, 0)
        .rotateZ(turn - PI / 2)
        .translate(low * MOON * cos(turn), low * MOON * sin(turn), 0.0006),
      'spark',
      COLORS.lava,
    )
  bodies.at(-1)!.morphs = [
    // Before the lava has come up, its ways are as short as a point
    (point) => point.sub(target.clone().multiplyScalar(point.dot(target) - low * MOON)),
  ]

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const all = (share: number) => new Vector3(share, share, share)
  const pose = (phase: number): Record<string, Pose> => {
    const now = crustNow(phase)
    const melted = meltAt(phase)
    const rock = rockAt(phase)
    const flown = piecesAt(phase)
    const full = fullAt(phase)
    const dark = phase < YOUNG || phase >= DARK
    const lava = wayUpAt(phase)
    // A thin crust and the melted rock under it would cut into each other where both are coarse
    const grown = max(now.grown, by(0.95, 0.75, 0))
    const wide = mix(MELT, 1, melted)
    const made: Record<string, Pose> = {
      crust: { scale: now.there ? undefined : none, morphs: [1 - grown, now.noBasin, now.noCraters] },
      plains: { scale: dark ? undefined : none, morphs: [0] },
      'lava-pools': { scale: !dark && full > 0 ? undefined : none, morphs: [1 - full] },
      'lava-ways': { scale: lava > 0 ? undefined : none, morphs: [1 - lava] },
      'melted-rock': { scale: melted < 1 ? undefined : none, morphs: [melted, now.there ? grown : 0] },
      mantle: { scale: melted < 1 ? none : undefined },
      'mantle-in': { scale: melted < 1 ? undefined : none },
      'mantle-out': { scale: melted > 0 && melted < 1 ? new Vector3(wide, wide, 1) : none },
      'space-rock': {
        position: target.clone().multiplyScalar(MOON * (rock ?? 1)),
        scale: rock ? undefined : none,
      },
      pieces: { position: target.clone().multiplyScalar(MOON * 0.98), scale: flown ? all(flown) : none },
    }
    if (floors)
      made.floors = { scale: now.noBasin === 0 && !dark && full < 1 ? undefined : none, morphs: [0.5] }
    for (let ring = 0; ring < RINGS; ring++) {
      const at = crystalsAt(ring, phase)
      made[`crystals-${ring}`] = {
        position: new Vector3(0, 0, 0.0016),
        scale: at ? new Vector3(at, at, 1) : none,
      }
    }
    return made
  }
  return { bodies, pose, frames: 100, jumps: [YOUNG, FIRM, SOLID, HIT, DARK] }
}
