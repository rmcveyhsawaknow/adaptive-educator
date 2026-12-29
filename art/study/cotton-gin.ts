// A small cotton gin with wire teeth, turned by hand, after the description that Eli Whitney sent in 1793. The cut
// takes away the front half, so that the way of the fiber and of the seeds shows. What moves is in cotton-gin-motion.ts.
import { BoxGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry, Shape, Vector3 } from 'three'
import {
  BRUSH,
  brushAt,
  CYLINDER,
  cylinderAt,
  GAP,
  rad,
  RIB,
  RIBS,
  SEED,
  seedAt,
  SEEDS,
  seedWay,
  sizeAt,
  STEP,
  TUFTS,
  tuftAt,
  tuftWay,
} from './cotton-gin-motion.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, turned, workshop, type Point } from './parts.ts'

const { cos, sin, PI } = Math

const COLORS = {
  board: 0x7d5c3c,
  frame: 0xb58a57,
  hopper: 0xc79c67,
  cylinder: 0xa06f3f,
  tooth: 0xc9d0d4,
  rib: 0xb4c0c9,
  otherRib: 0x3a454f,
  core: 0x8f6338,
  bristle: 0x2e251e,
  iron: 0x59636c,
  handle: 0xd3a86f,
  rope: 0xd9c9a0,
  seed: 0x4d3a24,
  cotton: 0xf4f0e6,
  lint: 0xffffff,
}
/** Half the inside length of the machine, and the thickness of its end walls. */
const [HALF, WALL] = [0.14, 0.009]
const FACE = 0.0004
const halves = [-1, 1] as const

export function build(tier: Tier): StudySource {
  const { by, bodies, body, block, extruded, bar } = workshop(tier)
  let seed = 7
  const chance = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const named = (name: string, side: number) => `${name}-${side < 0 ? 'back' : 'front'}`

  // --- The frame: two end walls on legs, a cover over the brush, and the board ---
  body('board')(block(0.44, 0.01, 0.34, 0.003).translate(0.02, -0.0055, 0), 'wood', COLORS.board)
  const frame = body('frame')
  const outline = new Shape()
  outline.moveTo(-0.09, 0.075)
  outline.lineTo(0.175, 0.075)
  outline.lineTo(0.175, 0.215)
  outline.lineTo(0.03, 0.262)
  outline.lineTo(0.03, 0.285)
  outline.lineTo(-0.125, 0.285)
  outline.lineTo(-0.09, 0.17)
  outline.closePath()
  for (const side of halves) {
    frame(extruded(outline, WALL).translate(0, 0, side * (HALF + 0.002 + WALL / 2)), 'wood', COLORS.frame)
    for (const x of [-0.077, 0.162])
      frame(
        block(0.022, 0.0745, 0.016, 0.002).translate(x, 0.0375, side * (HALF + 0.007)),
        'wood',
        COLORS.frame,
      )
  }
  /** Boards along z between two points of the cross-section, in two halves with a face of their own. */
  const planks = (part: string, name: string, color: number, ways: readonly (readonly number[])[]) => {
    for (const side of halves) {
      const add = body(part, named(name, side))
      for (const [x1, y1, x2, y2] of ways as readonly [number, number, number, number][])
        add(
          new BoxGeometry(Math.hypot(x2 - x1, y2 - y1), 0.007, HALF - FACE)
            .rotateZ(Math.atan2(y2 - y1, x2 - x1))
            .translate((x1 + x2) / 2, (y1 + y2) / 2, side * (FACE + (HALF - FACE) / 2)),
          'wood',
          color,
        )
    }
  }
  planks('hopper', 'hopper', COLORS.hopper, [
    [-0.0895, 0.166, -0.122, 0.283],
    [-0.0125, 0.2425, 0, 0.283],
  ])
  planks('frame', 'cover', COLORS.frame, [
    [0.012, 0.262, 0.168, 0.211],
    [0.168, 0.2, 0.168, 0.12],
  ])

  // --- The cylinder and its teeth ---
  const long = HALF - 0.002
  for (const side of halves)
    body('cylinder', named('cylinder', side))(
      new CylinderGeometry(CYLINDER.r, CYLINDER.r, long - FACE, by(18, 48, 80))
        .rotateX(PI / 2)
        .translate(0, 0, side * (FACE + (long - FACE) / 2)),
      'wood',
      COLORS.cylinder,
    )
  const around = by(8, 20, 26)
  const lean = rad(35)
  for (const side of halves) {
    const teeth = body('teeth', named('teeth', side))
    for (let ring = 0; ring < 7; ring++)
      for (let i = 0; i < around; i++) {
        const angle = ((i + (ring % 2) / 2) / around) * 2 * PI
        const high = (CYLINDER.tip - CYLINDER.r + 0.002) / cos(lean)
        teeth(
          new ConeGeometry(0.0013, high, by(3, 5, 7), 1, true)
            .translate(0, high / 2, 0)
            .rotateZ(angle - PI / 2 - lean)
            .translate(
              cos(angle) * (CYLINDER.r - 0.002),
              sin(angle) * (CYLINDER.r - 0.002),
              side * STEP * (ring + 0.5),
            ),
          'machined',
          COLORS.tooth,
        )
      }
  }

  // --- The iron ribs, light and dark in turn so that each shows: they follow the cylinder, and then turn up into the board of the hopper ---
  const rib = new Shape()
  const turn = by(4, 14, 24)
  const spot = (r: number, degrees: number) => [r * cos(rad(degrees)), r * sin(rad(degrees))] as const
  const [first, last] = [RIBS.from, RIBS.to]
  rib.moveTo(...spot(RIBS.inner, first))
  for (let i = 1; i <= turn; i++) rib.lineTo(...spot(RIBS.inner, first + ((last - first) * i) / turn))
  for (let i = 0; i <= turn; i++) rib.lineTo(...spot(RIBS.outer, last - ((last - first - 6) * i) / turn))
  rib.lineTo(...spot(RIBS.top, first + 4))
  rib.lineTo(...spot(RIBS.top, first))
  rib.closePath()
  for (const side of halves) {
    const ribs = body('ribs', named('ribs', side))
    const add = (z: number, thick: number, color: number = COLORS.rib) =>
      ribs(extruded(rib, thick).translate(CYLINDER.x, CYLINDER.y, side * z), 'dark-steel', color)
    add(FACE + (RIB / 2 - FACE) / 2, RIB / 2 - FACE)
    for (let k = 1; k < 7; k++) add(STEP * k, RIB, k % 2 ? COLORS.otherRib : COLORS.rib)
    // The last slot ends at a narrow rib on the end wall
    add((STEP * 7 - RIB / 2 + HALF) / 2, HALF - STEP * 7 + RIB / 2, COLORS.otherRib)
  }

  // --- The brush ---
  for (const side of halves) {
    const brush = body('brush', named('brush', side))
    brush(
      new CylinderGeometry(BRUSH.core, BRUSH.core, long - FACE, by(12, 28, 44))
        .rotateX(PI / 2)
        .translate(0, 0, side * (FACE + (long - FACE) / 2)),
      'wood',
      COLORS.core,
    )
    const strips = by(6, 8, 8)
    for (let i = 0; i < strips; i++) {
      const angle = (i / strips) * 2 * PI
      const many = by(7, 34, 52)
      for (let n = 0; n < many; n++) {
        const high = BRUSH.r - BRUSH.core + 0.001
        const z = side * (0.0015 + ((n + 0.5) / many) * (long - 0.003))
        brush(
          new ConeGeometry(by(0.0046, 0.0018, 0.0014), high, 3, 1, true)
            .rotateX(PI)
            .translate(0, BRUSH.core - 0.001 + high / 2, 0)
            .rotateZ(angle - PI / 2 + (chance() - 0.5) * 0.14)
            .translate(0, 0, z),
          'rubber',
          COLORS.bristle,
        )
      }
    }
  }

  // --- The crank in front, and the crossed band that turns the brush ---
  const outside = HALF + 0.002 + WALL
  const crank = body('crank')
  crank(bar([0, 0, HALF - 0.004], [0, 0, outside + 0.034], 0.005), 'dark-steel', COLORS.iron)
  crank(block(0.013, 0.075, 0.006, 0.002).translate(0, 0.031, outside + 0.03), 'dark-steel', COLORS.iron)
  crank(
    bar([0, 0.062, outside + 0.033], [0, 0.062, outside + 0.075], 0.0065, 0.0075),
    'wood',
    COLORS.handle,
  )
  const [big, small] = [0.03, 0.015]
  const wheel = (radius: number) =>
    new CylinderGeometry(radius, radius, 0.009, by(12, 40, 64)).rotateX(PI / 2)
  const plane = outside + 0.012
  const large = body('band', 'pulley-large')
  large(wheel(big).translate(0, 0, plane), 'wood', COLORS.handle)
  const little = body('band', 'pulley-small')
  little(wheel(small).translate(0, 0, plane), 'wood', COLORS.handle)
  little(bar([0, 0, HALF - 0.004], [0, 0, plane + 0.012], 0.004), 'dark-steel', COLORS.iron)
  for (const mark of [large, little])
    mark(
      new BoxGeometry(mark === large ? 0.04 : 0.018, 0.003, 0.0012).translate(0, 0, plane + 0.0048),
      'dark-steel',
      COLORS.iron,
    )
  // A crossed band touches both wheels where the lines between them touch
  const rope = body('band', 'rope')
  const gap = BRUSH.x - CYLINDER.x
  const thick = 0.002
  const open = Math.acos((big + small + 2 * thick) / gap)
  const [R, r] = [big + thick * 0.6, small + thick * 0.6]
  const turns = by(7, 16, 24)
  const arc = (x: number, radius: number, from: number, to: number, lift: number) =>
    Array.from({ length: turns + 1 }, (_, i): Point => {
      const angle = from + ((to - from) * i) / turns
      return [x + radius * cos(angle), CYLINDER.y + radius * sin(angle), plane + lift]
    })
  const line = [...arc(CYLINDER.x, R, open, 2 * PI - open, 0), ...arc(BRUSH.x, r, PI - open, -PI + open, 0)]
  // Where the two straight parts cross, one runs in front of the other
  const [a, b, c, d] = [line[turns]!, line[turns + 1]!, line.at(-1)!, line[0]!]
  const between = (from: Point, to: Point, lift: number): Point => [
    (from[0] + to[0]) / 2,
    (from[1] + to[1]) / 2,
    plane + lift,
  ]
  for (const points of [
    line.slice(0, turns + 1),
    [a, between(a, b, 0.0024), b],
    line.slice(turns + 1),
    [c, between(c, d, -0.0024), d],
  ])
    for (let i = 0; i + 1 < points.length; i += 1)
      rope(bar(points[i]!, points[i + 1]!, thick, thick, by(4, 7, 10)), 'fat', COLORS.rope)

  // --- Cotton with its seeds in the hopper, clean fiber below the brush, and seeds on the board ---
  const puff = (
    add: ReturnType<typeof body>,
    r: number,
    at: Point,
    color: number,
    detail = by(1, 2, 3),
  ) => {
    const shape = new IcosahedronGeometry(r, detail)
    const { position } = shape.attributes
    const [p, q] = [chance() * 9, chance() * 9]
    for (let i = 0; i < position!.count; i++) {
      const point = new Vector3().fromBufferAttribute(position!, i)
      point.multiplyScalar(1 + 0.13 * sin(point.x * 620 + p) * cos(point.y * 540 + q + point.z * 480))
      position!.setXYZ(i, point.x, point.y, point.z)
    }
    shape.computeVertexNormals()
    add(shape.translate(...at), 'fat', color)
  }
  const grain = (add: ReturnType<typeof body>, at: Point, lies: number) =>
    add(
      new IcosahedronGeometry(by(1.12, 1, 1), by(0, 1, 2))
        .scale(SEED.long, SEED.wide, SEED.wide)
        .rotateZ(lies)
        .translate(...at),
      'bone',
      COLORS.seed,
    )
  const cotton = body('cotton')
  const heap = body('seeds')
  const rows = by(3, 5, 5)
  const apart = 0.131 / rows
  for (const side of halves) {
    for (let row = 0; row < rows; row++)
      for (const degrees of [112, 128, 144])
        for (const [n, far] of [0.081, 0.102, 0.122].entries()) {
          const angle = degrees + 4 * chance() - n * 3
          const [x, y] = spot(far, angle)
          const size = 0.0125 + 0.002 * chance()
          // Inside the hopper only: right of its left board, and left of its right board
          if (x < -0.094 - (y + 0.15 - 0.19) * 0.25 || x > -0.03 + n * 0.004) continue
          puff(cotton, size, [x, y + CYLINDER.y, side * (0.0175 + row * apart)], COLORS.cotton)
          grain(
            heap,
            [x + 0.004 - 0.008 * chance(), y + CYLINDER.y + 0.002, side * (row * apart + 0.0046)],
            chance() * 3,
          )
        }
  }
  const lint = body('lint', 'lint-pile')
  for (let i = 0; i < by(6, 22, 26); i++) {
    const z = (chance() * 2 - 1) * by(0.05, 0.11, 0.11)
    puff(
      lint,
      0.012 + 0.005 * chance(),
      [0.13 + 0.06 * chance(), 0.011 + 0.011 * chance(), z],
      COLORS.lint,
      by(0, 2, 3),
    )
  }
  for (let i = 0; i < by(11, 60, 80); i++)
    grain(
      heap,
      [
        GAP[0] - 0.012 + (chance() - 0.5) * 0.04,
        0.0032 + by(0.001, 0.007, 0.007) * chance(),
        (chance() * 2 - 1) * 0.11,
      ],
      chance() * 3,
    )

  // --- What is on its way: tufts of fiber, and seeds ---
  for (let i = 0; i < TUFTS; i++) {
    const tuft = body('lint', `tuft-${i}`, true)
    for (const [x, r] of [
      [0, 0.0029],
      [-0.005, 0.0024],
      [0.005, 0.002],
      [-0.0095, 0.0013],
    ].slice(0, by(2, 4, 4)) as [number, number][])
      tuft(
        new IcosahedronGeometry(r, by(0, 1, 2)).scale(1.7, 1, 0.9).translate(x, 0, 0),
        'fat',
        COLORS.lint,
      )
  }
  for (let i = 0; i < SEEDS; i++) grain(body('seeds', `seed-${i}`, true), [0, 0, 0], 0)

  const middle = new Vector3(CYLINDER.x, CYLINDER.y, 0)
  const other = new Vector3(BRUSH.x, BRUSH.y, 0)
  const pose = (phase: number): Record<string, Pose> => {
    const cylinder: Pose = { position: middle, rotation: turned('z', cylinderAt(phase)) }
    const brush: Pose = { position: other, rotation: turned('z', brushAt(phase)) }
    const made: Record<string, Pose> = { crank: cylinder, 'pulley-large': cylinder, 'pulley-small': brush }
    for (const side of halves)
      Object.assign(made, {
        [named('cylinder', side)]: cylinder,
        [named('teeth', side)]: cylinder,
        [named('brush', side)]: brush,
      })
    const sized = (way: number, there: Pose): Pose => {
      const size = sizeAt(way)
      return size < 0.01 ? { ...there, ...HIDDEN } : { ...there, scale: new Vector3(size, size, size) }
    }
    for (let i = 0; i < TUFTS; i++) {
      const way = tuftWay(phase, i)
      const { at, lies } = tuftAt(way)
      made[`tuft-${i}`] = sized(way, {
        position: new Vector3(at[0], at[1], -STEP / 2),
        rotation: turned('z', rad(lies)),
      })
    }
    for (let i = 0; i < SEEDS; i++) {
      const way = seedWay(phase, i)
      const [x, y] = seedAt(way)
      made[`seed-${i}`] = sized(way, {
        position: new Vector3(x, y, -0.0062),
        rotation: turned('z', rad(200 * way)),
      })
    }
    return made
  }
  return { bodies, pose, frames: by(240, 320, 320) }
}
