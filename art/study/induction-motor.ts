// A three-phase induction motor with four poles: a ring of coils, and in it a rotor with a cage of copper bars. The shaft
// lies along x, and the cut takes away the front half of everything that stands still. The numbers are in
// induction-motor-motion.ts.
import {
  BoxGeometry,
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
  BARS,
  fieldAt,
  fieldOf,
  FRAMES,
  isShown,
  MARK,
  POLES,
  RADIUS,
  rotorAt,
  SLOTS,
  underPole,
} from './induction-motor-motion.ts'

const { PI, cos, sin } = Math
/** One millimeter of the motor, in meters of the model. */
const S = 0.0016
const COLORS = {
  frame: 0x4c7a66,
  shield: 0x5b8a76,
  cover: 0x3c6152,
  box: 0x3a4b45,
  stator: 0x9aa3ab,
  rotor: 0x747d86,
  copper: 0xc8763a,
  steel: 0xc3c9ce,
  bearing: 0xd7dce0,
  fan: 0x2f3b45,
  coils: [0xd2492f, 0xe0b13a, 0x3d72c4],
  into: 0x9a45c4,
  outof: 0x22b3a6,
  arrow: 0x1d232a,
  push: 0xc6f03c,
  mark: 0xffffff,
  air: 0x57b4e6,
}
/** Half the length of the iron */
const HALF = 36
type Line = [number, number][]

export function build(tier: Tier): StudySource {
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const round = by(28, 48, 80)
  const bodies: Body[] = []
  const body = (part: string, name = part, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, crease = 35) =>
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
      line.map(([x, r]) => new Vector2(r, x)),
      sides,
    ).rotateZ(-PI / 2)
  const tube = (inner: number, outer: number, x1: number, x2: number, sides = round) =>
    turned(
      inner
        ? [
            [x1, inner],
            [x1, outer],
            [x2, outer],
            [x2, inner],
            [x1, inner],
          ]
        : [
            [x1, 0],
            [x1, outer],
            [x2, outer],
            [x2, 0],
          ],
      sides,
    )
  /** A place around the shaft. Angle 0 is in front, and it grows with the turning. */
  const around = (r: number, a: number) => [-r * sin(a), r * cos(a)] as const
  /** Something made in front, at z = radius, and carried around the shaft */
  const carried = (geometry: BufferGeometry, a: number) => geometry.rotateX(a)
  /** A stack of flat iron sheets: a round plate with slots, along x */
  const iron = (
    outer: number,
    inner: number,
    slots: number,
    wide: number,
    deep: number,
    inside: boolean,
  ) => {
    const points: Line = []
    const steps = by(3, 5, 8)
    const rim = inside ? inner : outer
    const half = wide / 2 / rim
    for (let i = 0; i < slots; i++) {
      const [from, to] = [(2 * PI * i) / slots + half, (2 * PI * (i + 1)) / slots - half]
      const floor = inside ? rim + deep : rim - deep
      const lean = wide / 2 / floor
      points.push([floor * cos(from - half + lean), floor * sin(from - half + lean)])
      for (let k = 0; k <= steps; k++) {
        const a = from + ((to - from) * k) / steps
        points.push([rim * cos(a), rim * sin(a)])
      }
      points.push([floor * cos(to + half - lean), floor * sin(to + half - lean)])
    }
    const edge = points.map(([x, y]) => new Vector2(x, y))
    const shape = new Shape()
    const hole = new Path()
    if (inside) {
      shape.absarc(0, 0, outer, 0, 2 * PI)
      hole.setFromPoints(edge.reverse())
    } else {
      shape.setFromPoints(edge)
      hole.absarc(0, 0, inner, 0, 2 * PI, true)
    }
    shape.holes.push(hole)
    return new ExtrudeGeometry(shape, { depth: 2 * HALF, bevelEnabled: false, curveSegments: round / 2 })
      .translate(0, 0, -HALF)
      .rotateY(PI / 2)
      .toNonIndexed()
  }

  // --- What stands still ---
  const frame = body('frame')
  frame(tube(RADIUS.stator + 0.2, RADIUS.frame, -58, 58), 'paint', COLORS.frame)
  for (let i = 0; i < 28; i++) {
    const a = (2 * PI * (i + 0.5)) / 28
    // No fins under the box on top, and none where the feet are
    const [y] = around(1, a)
    if (Math.abs(y) > 0.9) continue
    frame(
      carried(new BoxGeometry(112, 1.8, 7).translate(0, 0, RADIUS.frame + 3.3), a),
      'paint',
      COLORS.frame,
    )
  }
  for (const z of [-34, 34]) {
    frame(new BoxGeometry(92, 9, 40).translate(0, -73, z), 'paint', COLORS.frame)
    frame(new BoxGeometry(92, 22, 9).translate(0, -58, z * 0.78), 'paint', COLORS.frame)
  }
  const shields = body('end-shields')
  for (const side of [-1, 1]) {
    const line: Line = [
      [58.3, 60],
      [66, 60],
      [73, 34],
      [82, 26],
      [82, 11],
      [79.5, 11],
      [79.5, 19.2],
      [66.5, 19.2],
      [66.5, 27],
      [60, 50],
      [58.3, 54],
      [58.3, 60],
    ]
    const own = line.map(([x, r]): [number, number] => [side * x, r])
    shields(turned(side > 0 ? own : own.reverse()), 'paint', COLORS.shield)
  }
  const cover = body('fan-cover')
  cover(
    turned([
      [-120, 14],
      [-120, 65],
      [-116, 70],
      [-62, 70],
      [-62, 68.3],
      [-115, 68.3],
      [-118, 64],
      [-118, 14],
      [-120, 14],
    ]),
    'paint',
    COLORS.cover,
  )
  const terminal = body('terminal-box')
  terminal(new BoxGeometry(46, 26, 44).translate(6, 74, 0), 'paint', COLORS.box)
  terminal(new BoxGeometry(50, 4, 48).translate(6, 89.2, 0), 'paint', COLORS.frame)
  terminal(
    new CylinderGeometry(7, 7, 16, by(10, 18, 28)).rotateZ(PI / 2).translate(37.2, 72, 0),
    'dark-steel',
    COLORS.fan,
  )
  body('stator-core')(iron(RADIUS.stator, RADIUS.bore, SLOTS, 7, 12, true), 'machined', COLORS.stator)

  // --- The coils: each phase goes to and fro through every third slot ---
  const wire = 2.7
  for (let phase = 0; phase < 3; phase++) {
    const coil = body('windings', `coil-${phase}`)
    const color = COLORS.coils[phase]!
    const out = HALF + 5 + phase * 6.4
    const r = 40.6
    // The turns at the ends lie outside the straight parts, so that no phase runs through another
    const wide = 50.2
    for (let k = 0; k < 4; k++) {
      const slot = phase + 3 * k
      // Slot 0 of the iron lies where its first tooth begins, at the side of +z after the turn
      const a = (2 * PI * slot) / SLOTS + PI / 2
      coil(carried(new BoxGeometry(2 * out, 5.6, 10).translate(0, 0, r), a), 'brass', color)
      for (const end of [-1, 1])
        coil(carried(new BoxGeometry(5.4, 5.6, 17).translate(end * out, 0, 44), a), 'brass', color)
      // The turn at the end, an arc to the next slot of the same phase
      const side = k % 2 ? 1 : -1
      const pieces = by(6, 10, 16)
      const arc = new CylinderGeometry(wire, wire, 1, by(6, 8, 12), pieces)
      const place = arc.getAttribute('position')
      for (let i = 0; i < place.count; i++) {
        const angle = (place.getY(i) + 0.5) * (PI / 2)
        const radius = wide + place.getZ(i)
        const [y, z] = around(radius, angle)
        place.setXYZ(i, side * out + place.getX(i), y, z)
      }
      arc.computeVertexNormals()
      coil(carried(arc, a), 'brass', color, 60)
    }
  }

  // --- What turns ---
  body('rotor-core')(iron(RADIUS.rotor, 9.2, BARS, 4.4, 5, false), 'machined', COLORS.rotor)
  const cage = body('cage')
  for (let i = 0; i < BARS; i++)
    cage(
      carried(
        new BoxGeometry(2 * HALF + 4, 3.9, 4.5).translate(0, 0, RADIUS.rotor - 2.4),
        (2 * PI * i) / BARS + PI / 2,
      ),
      'brass',
      COLORS.copper,
    )
  for (const side of [-1, 1]) {
    const [x1, x2] = side > 0 ? [HALF + 0.4, HALF + 7] : [-HALF - 7, -HALF - 0.4]
    cage(tube(20, RADIUS.rotor, x1!, x2!), 'brass', COLORS.copper)
  }
  // A white mark on one bar, to see how far the rotor has come
  cage(
    carried(new BoxGeometry(2 * HALF + 14, 3, 0.5).translate(0, 0, RADIUS.rotor + 0.3), MARK),
    'paint',
    COLORS.mark,
  )
  const shaft = body('shaft')
  shaft(tube(0, 9, -112, 112), 'machined', COLORS.steel)
  shaft(new BoxGeometry(24, 4, 5).translate(98, 8.6, 0), 'dark-steel', COLORS.fan)

  const bearings = body('bearings')
  for (const x of [-73, 73]) {
    bearings(tube(16, 19, x - 5.5, x + 5.5), 'machined', COLORS.bearing)
    bearings(tube(9.2, 12, x - 5.5, x + 5.5), 'machined', COLORS.bearing)
    for (let i = 0; i < 8; i++) {
      const [y, z] = around(14, (2 * PI * i) / 8)
      bearings(
        new SphereGeometry(1.9, by(8, 12, 18), by(6, 8, 12)).translate(x, y, z),
        'machined',
        COLORS.steel,
      )
    }
  }
  const fan = body('fan')
  fan(tube(9.2, 17, -104, -90), 'paint', COLORS.fan)
  fan(tube(17.2, 52, -92, -90), 'paint', COLORS.fan)
  for (let i = 0; i < 7; i++)
    fan(
      carried(new BoxGeometry(16, 2.4, 34).translate(-100.3, 0, 35), (2 * PI * i) / 7),
      'paint',
      COLORS.fan,
    )

  // --- What nobody can see: the field, the currents in the bars, and the push ---
  /** A flat shape, given as [along x, around], laid on a round face */
  const laid = (points: Line, r: number, thick: number) => {
    const made = new ExtrudeGeometry(new Shape(points.map(([x, u]) => new Vector2(x, u))), {
      depth: thick,
      bevelEnabled: false,
    })
    const place = made.getAttribute('position')
    for (let i = 0; i < place.count; i++) {
      const [y, z] = around(r + place.getZ(i), -place.getY(i) / r)
      place.setXYZ(i, place.getX(i), y, z)
    }
    made.computeVertexNormals()
    return made
  }
  /** The two long sides of a strip, cut into short pieces so that it can follow the round face */
  const strip = (half: number, wide: number, r: number, thick: number) => {
    const n = by(5, 8, 12)
    const parts: BufferGeometry[] = []
    for (let i = 0; i < n; i++) {
      const [a, b] = [-wide / 2 + (wide * i) / n, -wide / 2 + (wide * (i + 1)) / n]
      parts.push(
        laid(
          [
            [-half, a],
            [half, a],
            [half, b],
            [-half, b],
          ],
          r,
          thick,
        ),
      )
    }
    return parts
  }
  const field = body('field', 'field', { unshaded: true })
  const currents = body('currents', 'currents', { unshaded: true })
  const push = body('push', 'push', { unshaded: true })
  for (let pole = 0; pole < POLES; pole++) {
    const a = (2 * PI * pole) / POLES
    for (const piece of strip(HALF, 21, RADIUS.rotor + 0.75, 0.6))
      field(carried(piece, a), 'paint', fieldOf(pole) < 0 ? COLORS.into : COLORS.outof)
    const way = Math.sign(underPole(pole).current)
    for (const u of [-6, 6]) {
      const line: Line = [
        [-15, -1],
        [5, -1],
        [5, -3.4],
        [15, 0],
        [5, 3.4],
        [5, 1],
        [-15, 1],
      ]
      const own = line.map(([x, v]): [number, number] => [way * x, way * v + u])
      currents(carried(laid(own, RADIUS.rotor + 1.5, 0.4), a), 'paint', COLORS.arrow)
    }
    // The push goes with the turning. In `laid`, that is down.
    for (const x of [-26, 26])
      push(
        carried(
          laid(
            [
              [x - 1.6, 9],
              [x - 1.6, 4],
              [x - 1.6, -1],
              [x - 4.6, -1],
              [x, -9],
              [x + 4.6, -1],
              [x + 1.6, -1],
              [x + 1.6, 4],
              [x + 1.6, 9],
            ],
            RADIUS.rotor + 1.5,
            0.4,
          ),
          a,
        ),
        'paint',
        COLORS.push,
      )
  }
  const air = body('air', 'air', { unshaded: true })
  const arrow = (length: number, thick: number) => [
    new CylinderGeometry(thick, thick, length - thick * 4, by(6, 10, 16)).translate(0, -thick * 2, 0),
    new CylinderGeometry(0, thick * 2.4, thick * 4, by(8, 14, 20)).translate(0, length / 2 - thick * 2, 0),
  ]
  for (const piece of arrow(40, 3)) air(piece.rotateZ(-PI / 2).translate(-146, 0, 0), 'paint', COLORS.air)
  for (let i = 0; i < 6; i++) {
    const a = [0.25, 0.75, 1.25, -0.25, -0.75, -1.25][i]! * 0.9
    for (const piece of arrow(62, 2.2))
      air(carried(piece.rotateZ(-PI / 2).translate(-20, 0, 74), a), 'paint', COLORS.air)
  }

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const all = new Vector3(1, 1, 1)
  const along = new Vector3(1, 0, 0)
  const pose = (phase: number): Record<string, Pose> => {
    const spin = (angle: number) => new Quaternion().setFromAxisAngle(along, angle % (2 * PI))
    const rotation = spin(rotorAt(phase))
    const turn = spin(fieldAt(phase))
    const shown = (what: Parameters<typeof isShown>[0]) => (isShown(what, phase) ? all : none)
    return {
      'rotor-core': { rotation },
      cage: { rotation },
      shaft: { rotation },
      fan: { rotation },
      field: { rotation: turn, scale: shown('field') },
      currents: { rotation: turn, scale: shown('currents') },
      push: { rotation: turn, scale: shown('push') },
      air: { scale: shown('air') },
    }
  }
  return { bodies, pose, frames: FRAMES }
}
