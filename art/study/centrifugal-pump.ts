// A centrifugal pump: a wheel with bent vanes in a spiral room. Water comes in at the front, along the shaft, and leaves
// at the top. The cut takes away the front, just before the vanes. The numbers are in centrifugal-pump-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import {
  bendAt,
  bubblesAt,
  dropAt,
  DROPS,
  FRAMES,
  INLET,
  leaksAt,
  OUTLET,
  roomAt,
  ROOM,
  VANES,
  WHEEL,
  wheelAt,
} from './centrifugal-pump-motion.ts'

const { PI, cos, sin } = Math
/** One millimeter of the pump, in meters of the model. */
const S = 0.0011
const COLORS = {
  casing: 0x3f6f9e,
  pipe: 0x4f7fae,
  wheel: 0xc99a55,
  ring: 0xd9772b,
  shaft: 0xb9c1c8,
  sealTurning: 0x2f3640,
  sealStill: 0xe4e7ea,
  spring: 0x8a939b,
  housing: 0x5b6670,
  bearing: 0xcfd6dc,
  coupling: 0x9c3b34,
  foot: 0x3a444d,
  bolt: 0x4a535d,
  water: 0x39a5ea,
  leak: 0xd23f7d,
  bubble: 0xffffff,
  arrow: 0xc4453a,
}
type Line = [number, number][]

export function build(tier: Tier): StudySource {
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const round = by(24, 44, 72)
  const bodies: Body[] = []
  const body = (part: string, name = part, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, crease = 35) =>
      // The edges are found in millimeters. In meters, points that are close would count as one
      void made.pieces.push({
        geometry: toCreasedNormals(geometry, (crease * PI) / 180).scale(S, S, S),
        surface,
        color,
        smooth: true,
      })
  }
  /** Turned around the shaft. The outline is a list of places along the shaft and radii. */
  const turned = (line: Line, sides = round) =>
    new LatheGeometry(
      line.map(([z, r]) => new Vector2(r, z)),
      sides,
    ).rotateX(PI / 2)
  /** A tube around the shaft, or a rod when the inner radius is 0 */
  const tube = (inner: number, outer: number, z1: number, z2: number, sides = round) =>
    turned(
      inner
        ? [
            [z1, inner],
            [z1, outer],
            [z2, outer],
            [z2, inner],
            [z1, inner],
          ]
        : [
            [z1, 0],
            [z1, outer],
            [z2, outer],
            [z2, 0],
          ],
      sides,
    )
  const flat = (points: Line, z1: number, z2: number, hole = 0) => {
    const shape = new Shape(points.map(([x, y]) => new Vector2(x, y)))
    if (hole) {
      const cut = new Path()
      cut.absarc(0, 0, hole, 0, 2 * PI, true)
      shape.holes.push(cut)
    }
    return new ExtrudeGeometry(shape, { depth: z2 - z1, bevelEnabled: false, curveSegments: round / 2 })
      .translate(0, 0, z1)
      .toNonIndexed()
  }
  const box = (x: number, y1: number, y2: number, z: number, wide: number, deep: number) =>
    new BoxGeometry(wide, y2 - y1, deep).translate(x, (y1 + y2) / 2, z)

  // --- The casing: a wall that follows the spiral, and a plate on each side ---
  const WALL = 8
  const HALF = 20
  const PLATE = 7
  const GAP = 0.15
  const spiral = (from: number, to: number, more: number): Line => {
    const count = by(30, 56, 90)
    return Array.from({ length: count + 1 }, (_, i) => {
      const angle = from + ((to - from) * i) / count
      const r = roomAt(angle) + more
      return [r * cos(angle), r * sin(angle)]
    })
  }
  const { left, right, top } = OUTLET
  const outside: Line = [[right + WALL, top], [left - WALL, top], ...spiral((45 * PI) / 180, 2 * PI, WALL)]
  const inside: Line = [...spiral(2 * PI, ROOM.from, 0), [left, 74], [left, top]]
  const casing = body('casing')
  casing(
    flat(
      [
        ...spiral((45 * PI) / 180, 2 * PI, WALL),
        [right + WALL, top],
        [right, top],
        ...inside,
        [left - WALL, top],
      ],
      -HALF,
      HALF,
    ),
    'paint',
    COLORS.casing,
  )
  casing(flat(outside, -HALF - PLATE, -HALF - GAP, 24), 'paint', COLORS.casing)
  casing(flat(outside, HALF + GAP, HALF + PLATE, 53), 'paint', COLORS.casing)
  // The flange at the outlet, a frame of four bars
  const mid = (left + right) / 2
  for (const [x, z, wide, deep] of [
    [mid, -HALF - PLATE - 11, 102, 22],
    [mid, HALF + PLATE + 11, 102, 22],
    [left - WALL - 9, 0, 17.6, 2 * (HALF + PLATE) - 0.4],
    [right + WALL + 9, 0, 17.6, 2 * (HALF + PLATE) - 0.4],
  ] as const)
    casing(box(x, top - 12, top - 0.3, z, wide, deep), 'paint', COLORS.casing)

  const inlet = body('inlet-pipe')
  inlet(
    turned([
      [HALF + PLATE + GAP, 44],
      [HALF + PLATE + GAP, 53],
      [INLET - 12, 53],
      [INLET - 12, 74],
      [INLET, 74],
      [INLET, 44],
      [HALF + PLATE + GAP, 44],
    ]),
    'paint',
    COLORS.pipe,
  )

  // --- The impeller: a plate behind, bent vanes, and a ring in front ---
  const wheel = body('impeller')
  wheel(tube(12.2, WHEEL.rim, -14, -10), 'brass', COLORS.wheel)
  wheel(
    turned([
      [10, WHEEL.eye],
      [10, WHEEL.rim],
      [13.5, WHEEL.rim],
      [13.5, 47],
      [25, 47],
      [25, WHEEL.eye],
      [10, WHEEL.eye],
    ]),
    'brass',
    COLORS.wheel,
  )
  wheel(
    turned([
      [-9.9, 12.2],
      [-9.9, 26],
      [-4, 21],
      [4, 17],
      [4, 12.2],
      [-9.9, 12.2],
    ]),
    'brass',
    COLORS.wheel,
  )
  const vane = (turn: number) => {
    const count = by(10, 20, 32)
    const side = (half: number): Line =>
      Array.from({ length: count + 1 }, (_, i) => {
        const r = WHEEL.vane + ((WHEEL.rim - 0.4 - WHEEL.vane) * i) / count
        const thick = half * Math.min(1, 0.45 + i / (count * 0.3))
        const a = turn + bendAt(r) + thick / r
        return [r * cos(a), r * sin(a)]
      })
    return flat([...side(2.6), ...side(-2.6).reverse()].reverse(), -9.9, 9.9)
  }
  for (let i = 0; i < VANES; i++) wheel(vane((2 * PI * i) / VANES), 'brass', COLORS.wheel)
  body('wear-ring')(tube(47.6, 52.8, 14.5, HALF + PLATE), 'brass', COLORS.ring)

  // --- The shaft and what is behind the wheel ---
  const turning = body('shaft')
  turning(tube(0, 12, -232, 5), 'machined', COLORS.shaft)
  turning(
    new CylinderGeometry(13, 13, 7, 6).rotateX(PI / 2).translate(0, 0, 8.6),
    'dark-steel',
    COLORS.bolt,
  )
  const chamber = body('seal-chamber')
  chamber(tube(30, 37, -72, -HALF - PLATE - GAP), 'paint', COLORS.housing)
  chamber(tube(14, 37, -78, -72 - GAP), 'paint', COLORS.housing)
  body('shaft-seal', 'seal-still')(tube(14.5, 29.6, -71, -58), 'paint', COLORS.sealStill)
  const seal = body('shaft-seal', 'seal-turning')
  seal(tube(12.3, 24, -57.6, -48), 'dark-steel', COLORS.sealTurning)
  for (let i = 0; i < by(3, 4, 5); i++)
    seal(tube(16, 19, -46.5 + i * 3.6, -44.9 + i * 3.6, by(16, 28, 40)), 'dark-steel', COLORS.spring)

  const housing = body('bearing-housing')
  housing(tube(34, 42, -204, -88), 'paint', COLORS.housing)
  housing(tube(13, 42, -210, -204 - GAP), 'paint', COLORS.housing)
  housing(tube(13, 42, -88 + GAP, -82), 'paint', COLORS.housing)
  const bearings = body('bearings')
  for (const z of [-186, -106]) {
    bearings(tube(27.5, 33.6, z - 8, z + 8), 'machined', COLORS.bearing)
    bearings(tube(12.4, 18.5, z - 8, z + 8), 'machined', COLORS.bearing)
    for (let i = 0; i < 8; i++) {
      const a = (2 * PI * i) / 8
      bearings(
        new SphereGeometry(5, by(8, 14, 20), by(6, 10, 14)).translate(23 * cos(a), 23 * sin(a), z),
        'machined',
        COLORS.shaft,
      )
    }
  }
  const coupling = body('coupling')
  coupling(tube(12.3, 34, -240, -216), 'paint', COLORS.coupling)
  for (let i = 0; i < 4; i++) {
    const a = (PI * (2 * i + 1)) / 4
    coupling(
      new CylinderGeometry(3.6, 3.6, 30, 8).rotateX(PI / 2).translate(24 * cos(a), 24 * sin(a), -228),
      'dark-steel',
      COLORS.bolt,
    )
  }

  // --- What it stands on ---
  const FLOOR = -176
  const base = body('base')
  base(box(0, FLOOR - 12, FLOOR, -85, 220, 270), 'paint', COLORS.foot)
  base(box(0, FLOOR + 0.2, -42.6, -146, 34, 70), 'paint', COLORS.foot)
  // Two feet under the round casing, each with a slanted top
  for (const [x, outer, inner] of [
    [-62, -104, -118.5],
    [62, -112, -125.5],
  ] as const) {
    const [low, high] = [x - 13, x + 13]
    base(
      flat(
        [
          [low, FLOOR + 0.2],
          [high, FLOOR + 0.2],
          [high, x < 0 ? inner : outer],
          [low, x < 0 ? outer : inner],
        ],
        -19,
        3,
      ),
      'paint',
      COLORS.foot,
    )
  }

  // --- Water ---
  for (let i = 0; i < DROPS; i++)
    body('water', `drop-${i}`, { unshaded: true })(
      new SphereGeometry(6.4, by(8, 14, 20), by(6, 10, 14)),
      'paint',
      COLORS.water,
    )
  const arrow = (length: number, thick: number) => [
    new CylinderGeometry(thick, thick, length - thick * 4, by(6, 12, 18)).translate(
      0,
      (length - thick * 4) / 2,
      0,
    ),
    new ConeGeometry(thick * 2.4, thick * 4, by(8, 16, 24)).translate(0, length - thick * 2, 0),
  ]
  const flow = body('flow-arrows', 'flow-arrows', { unshaded: true })
  for (const piece of arrow(56, 5))
    flow(piece.rotateX(-PI / 2).translate(0, 0, INLET + 66), 'paint', COLORS.arrow)
  for (const piece of arrow(50, 5)) flow(piece.translate(mid + 3, top + 14, 0), 'paint', COLORS.arrow)
  // In the narrow room between the front ring of the wheel and the casing, water runs back to the eye.
  const leak = body('leak', 'leak', { unshaded: true })
  for (let i = 0; i < 6; i++) {
    const a = (2 * PI * i) / 6 + 0.3
    for (const piece of arrow(32, 2.1))
      leak(piece.rotateZ(a + PI / 2).translate(86 * cos(a), 86 * sin(a), 16.8), 'paint', COLORS.leak)
  }
  const bubbles = body('bubbles', 'bubbles', { unshaded: true })
  for (let i = 0; i < VANES; i++)
    for (const [k, [r, off, size]] of (
      [
        [40, 5, 3.4],
        [47, 6.5, 2.8],
        [44, 10.5, 2.2],
        [53, 5.5, 2],
      ] as const
    ).entries()) {
      // Behind the vane as it turns, on its hollow side
      const a = (2 * PI * i) / VANES + bendAt(r) - off / r
      bubbles(
        new SphereGeometry(size * 1.35, by(6, 12, 16), by(5, 8, 12)).translate(
          r * cos(a),
          r * sin(a),
          k % 2 ? 4 : -2,
        ),
        'paint',
        COLORS.bubble,
      )
    }

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const all = new Vector3(1, 1, 1)
  const front = new Vector3(0, 0, 1)
  const pose = (phase: number): Record<string, Pose> => {
    const rotation = new Quaternion().setFromAxisAngle(front, wheelAt(phase) % (2 * PI))
    const grown = bubblesAt(phase)
    const wide = 0.92 + 0.3 * (grown ?? 0)
    const poses: Record<string, Pose> = {
      impeller: { rotation },
      shaft: { rotation },
      coupling: { rotation },
      'seal-turning': { rotation },
      leak: { scale: leaksAt(phase) ? all : none },
      bubbles: { rotation, scale: grown === undefined || grown > 0.85 ? none : new Vector3(wide, wide, 1) },
    }
    for (let i = 0; i < DROPS; i++) {
      const drop = dropAt(i, phase)
      poses[`drop-${i}`] = drop
        ? { position: new Vector3(...drop.at).multiplyScalar(S), scale: all }
        : { position: new Vector3(mid + 3, top + 24, 0).multiplyScalar(S), scale: none }
    }
    return poses
  }
  return { bodies, pose, frames: FRAMES }
}
