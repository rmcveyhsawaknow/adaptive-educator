// A short tee joint with a fillet weld on both sides, in its real size. The joint runs away from the learner. The cut
// takes the front end away and shows a flat slice behind it, as in a shop that saws a test piece through.
// How it moves is in fillet-weld-motion.ts. The drawing is in millimeters.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  LatheGeometry,
  Quaternion,
  ShapeUtils,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import { arcAt, firstAt, leanAt, marksAt, secondAt, tacksAt, WHEN } from './fillet-weld-motion.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'

const { PI, sin, max, min, hypot, atan2 } = Math
const MM = 0.001

const COLORS = {
  plate: 0xb4bcc2,
  upright: 0xc2c9ce,
  bead: 0xe6eaed,
  second: 0xdde2e6,
  melt: 0xe0a04a,
  heat: 0x4d6f9f,
  nozzle: 0xc98a4b,
  neck: 0x23262a,
  wire: 0xd98f55,
  arc: 0xdff0ff,
  puddle: 0xffb347,
  gas: 0xbfe3ff,
  legs: 0x1f6fd0,
  throat: 0xd23b2f,
}

/** Thickness of both plates, half the width of the flat one, height of the upright, and the leg of a weld. */
const THICK = 6
const WIDE = 24
const HIGH = 30
const LEG = 6
/** The joint runs from the front to the back. The slice that the cut shows lies just behind `CUT`. */
const FRONT = 25
const BACK = -25
const CUT = 15.2
const TO_MIDDLE = new Vector3(0, -15 * MM, 0)

type Point = [number, number]
/** The outlines of the left weld. The right one is its mirror image. */
const FACE = (parts: number): Point[] =>
  Array.from({ length: parts + 1 }, (_, i) => {
    const share = i / parts
    const bulge = 0.75 * sin(share * PI)
    return [-3 - LEG * (1 - share) - bulge * Math.SQRT1_2, THICK + LEG * share + bulge * Math.SQRT1_2]
  })
const CORNER: Point = [-3, THICK]
const MELT: Point[] = [
  [-3 - LEG, THICK],
  CORNER,
  [-3, THICK + LEG],
  [-2.3, 9.8],
  [-1.7, 8],
  [-1.2, 6.4],
  [-1.4, 5.2],
  [-2.6, 4.5],
  [-4.4, 4.6],
  [-6.6, 5.2],
]
const HEAT_BASE: Point[] = [
  [-10.6, THICK + 0.12],
  [-10, 5],
  [-8, 3.6],
  [-5, 2.7],
  [-2.4, 2.7],
  [-0.15, 3.8],
  [-0.15, THICK - 0.05],
  [-3, THICK - 0.05],
  [-3, THICK + 0.12],
]
const HEAT_UPRIGHT: Point[] = [
  [-3.12, THICK + 0.1],
  [-0.15, THICK + 0.1],
  [-0.2, 9],
  [-0.9, 11.4],
  [-2, 13],
  [-3.12, 13.6],
]

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name = part, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number) =>
      void made.pieces.push({ geometry: geometry.scale(MM, MM, MM), surface, color })
  }
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)

  /**
   * A solid with the same outline all along the joint, from z0 back to z1. `ripple` says how far a point of the
   * outline moves at a place along the joint.
   */
  const run = (
    outline: Point[],
    z0: number,
    z1: number,
    cuts = 1,
    ripple?: (point: number, z: number) => Point,
  ) => {
    const flat = outline.map(([x, y]) => new Vector2(x, y))
    const points = ShapeUtils.isClockWise(flat) ? [...outline].reverse() : outline
    const back = points !== outline
    const at = (i: number, k: number): number[] => {
      const n = i % points.length
      const z = z0 + ((z1 - z0) * k) / cuts
      const [x, y] = points[n]!
      const [dx, dy] = ripple ? ripple(back ? points.length - 1 - n : n, z) : [0, 0]
      return [x + dx, y + dy, z]
    }
    const places: number[] = []
    for (let k = 0; k < cuts; k++)
      for (let i = 0; i < points.length; i++) {
        const [a, b, c, d] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)]
        places.push(...a, ...c, ...b, ...a, ...d, ...c)
      }
    for (const [a, b, c] of ShapeUtils.triangulateShape(
      points.map(([x, y]) => new Vector2(x, y)),
      [],
    ) as [number, number, number][]) {
      places.push(...at(a, 0), ...at(b, 0), ...at(c, 0))
      places.push(...at(a, cuts), ...at(c, cuts), ...at(b, cuts))
    }
    const made = new BufferGeometry()
    made.setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
    made.computeVertexNormals()
    return made
  }
  const mirror = (outline: Point[]): Point[] => outline.map(([x, y]) => [-x, y])
  /** The front end, which the cut takes away, and the rest. */
  const HALVES = [
    { half: 'front', from: FRONT, to: CUT + 0.02 },
    { half: 'rest', from: CUT - 0.3, to: BACK },
  ] as const

  // --- The two plates ---
  const flat = body('flat-plate')
  const upright = body('upright')
  for (const { from, to } of HALVES) {
    flat(box(-WIDE, WIDE, 0, THICK, to, from), 'machined', COLORS.plate)
    // The upright turns around its foot.
    upright(box(-3, 3, 0.05, HIGH, to, from), 'machined', COLORS.upright)
  }

  // --- Two tacks, one at each end, on opposite sides ---
  const tack = (side: 1 | -1): Point[] => {
    const outline: Point[] = [
      [-3 - 3.4, THICK],
      CORNER,
      [-3, THICK + 3.4],
      [-4.6, THICK + 2.6],
      [-5.6, THICK + 1.6],
    ]
    return side < 0 ? outline : mirror(outline)
  }
  for (const side of [-1, 1] as const)
    body('tacks', `tack${side}`)(
      run(tack(side), 3, -3).translate(-side * 3, -THICK, 0),
      'machined',
      COLORS.bead,
    )

  // --- Both welds: the bead, what melted, and what only got hot. Each half grows from its front end. ---
  const faces = by(5, 8, 12)
  const face = FACE(faces)
  for (const side of [-1, 1] as const) {
    const place = side < 0 ? 'first' : 'second'
    const turned = (outline: Point[]) => (side < 0 ? outline : mirror(outline))
    for (const { half, from, to } of HALVES) {
      const long = from - to
      const cuts = Math.round(long * by(0.9, 2, 4))
      const wave = (point: number, z: number): Point => {
        if (point === 0 || point >= faces) return [0, 0]
        const share = point / faces
        // Ripples are bent backward in the middle, like the edge of the puddle.
        const at = (z + 1.6 * sin(share * PI)) / 1.9
        const high = 0.2 * (1 - 2 * Math.abs(at - Math.round(at))) * sin(share * PI)
        return [side * high * Math.SQRT1_2, high * Math.SQRT1_2]
      }
      body(`${place}-weld`, `${place}-${half}`)(
        run(turned([...face, CORNER]), 0.24, -long, cuts, tier === 'low' ? undefined : wave),
        'machined',
        side < 0 ? COLORS.bead : COLORS.second,
      )
      body('melted', `melted-${place}-${half}`)(run(turned(MELT), 0.16, -long + 0.1), 'brass', COLORS.melt)
      body('heated', `heated-${place}-${half}`)(
        run(turned(HEAT_BASE), 0.08, -long + 0.2),
        'machined',
        COLORS.heat,
      )
      body('heated', `heated-up-${place}-${half}`)(
        run(
          turned(HEAT_UPRIGHT).map(([x, y]): Point => [x, y - THICK]),
          0.08,
          -long + 0.2,
        ),
        'machined',
        COLORS.heat,
      )
    }
  }

  // --- The gun. Its wire ends at the origin, and it points down. ---
  const ROUND = by(14, 28, 44)
  const turnedPart = (points: Point[]) =>
    new LatheGeometry(
      points.map(([x, y]) => new Vector2(x, y)),
      ROUND,
    )
  const gun = body('gun')
  gun(
    turnedPart([
      [5.2, 11],
      [6.4, 11],
      [7.6, 17],
      [7.6, 25],
      [6, 27],
      [5.2, 25],
      [5.2, 11],
    ]),
    'machined',
    COLORS.nozzle,
  )
  gun(new CylinderGeometry(2.6, 1.6, 10, ROUND).translate(0, 18, 0), 'machined', COLORS.nozzle)
  gun(new CylinderGeometry(5, 5, 9, ROUND).translate(0, 31.4, 0), 'rubber', COLORS.neck)
  body('wire')(
    new CylinderGeometry(0.55, 0.55, 11.4, by(8, 12, 18)).translate(0, 7.3, 0),
    'machined',
    COLORS.wire,
  )
  body('gas', 'gas', { unshaded: true })(
    new CylinderGeometry(5, 7, 9.4, ROUND, 1, true).translate(0, 6, 0),
    'gas',
    COLORS.gas,
  )
  body('arc', 'arc', { unshaded: true })(
    new CylinderGeometry(0.6, 1.7, 2.4, ROUND).translate(0, 0.9, 0),
    'spark',
    COLORS.arc,
  )
  body('arc', 'puddle', { unshaded: true })(
    new SphereGeometry(2.7, by(10, 18, 26), by(8, 12, 18)).scale(1, 1, 1.5),
    'spark',
    COLORS.puddle,
  )

  // --- Lines for the size, on the slice and on the front end ---
  const bar = ([x0, y0]: Point, [x1, y1]: Point, thick: number, z: number) =>
    new BoxGeometry(hypot(x1 - x0, y1 - y0), thick, 0.06)
      .rotateZ(atan2(y1 - y0, x1 - x0))
      .translate((x0 + x1) / 2, (y0 + y1) / 2, z)
  const legs = body('legs')
  const throat = body('throat')
  for (const z of [FRONT + 0.36, CUT - 0.02]) {
    const [out, up]: Point[] = [
      [-3 - LEG, THICK],
      [-3, THICK + LEG],
    ]
    legs(bar(out, CORNER, 0.7, z), 'paint', COLORS.legs)
    legs(bar([-3, THICK + 0.37], up, 0.7, z), 'paint', COLORS.legs)
    throat(bar([-3.4, THICK + 0.4], [-3 - LEG / 2, THICK + LEG / 2], 0.7, z), 'paint', COLORS.throat)
  }

  const Z = new Vector3(0, 0, 1)
  const UP = new Vector3(0, 1, 0)
  const size = (value: number) => new Vector3(1, 1, 1).multiplyScalar(max(value, 0.0001))
  const along = (value: number) =>
    new Vector3(value > 0.0001 ? 1 : 0.0001, value > 0.0001 ? 1 : 0.0001, max(value, 0.0001))
  /** Where the gun is held while it does not weld. */
  const REST = new Vector3(-13, 15, 8)
  const over = (from: Vector3, to: Vector3, share: number, high: number) =>
    from
      .clone()
      .lerp(to, share)
      .add(new Vector3(0, high * sin(share * PI), 0))
  const start = (side: number) => new Vector3(side * 6.4, THICK + 3.4, FRONT)
  const end = (side: number) => new Vector3(side * 6.4, THICK + 3.4, BACK)
  const share = (phase: number, from: number, to: number) => min(1, max(0, (phase - from) / (to - from)))
  /** The end of the wire, and to which side the gun leans, from -1 to 1. */
  const gunAt = (phase: number): { tip: Vector3; side: number } => {
    if (phase < WHEN.first - 0.05) return { tip: REST.clone(), side: -1 }
    if (phase < WHEN.first)
      return { tip: over(REST, start(-1), share(phase, WHEN.first - 0.05, WHEN.first), 0), side: -1 }
    if (phase < WHEN.firstDone)
      return { tip: over(start(-1), end(-1), share(phase, WHEN.first, WHEN.firstDone), 0), side: -1 }
    if (phase < WHEN.second) {
      const way = share(phase, WHEN.firstDone, WHEN.firstDone + 0.08)
      return { tip: over(end(-1), start(1), way, 32), side: 2 * share(way, 0.25, 0.75) - 1 }
    }
    if (phase < WHEN.secondDone)
      return { tip: over(start(1), end(1), share(phase, WHEN.second, WHEN.secondDone), 0), side: 1 }
    const way = share(phase, WHEN.secondDone, WHEN.secondDone + 0.08)
    return { tip: over(end(1), REST, way, 28), side: 1 - 2 * share(way, 0.25, 0.75) }
  }

  const pose = (phase: number): Record<string, Pose> => {
    const lean = new Quaternion().setFromAxisAngle(Z, (leanAt(phase) * PI) / 180)
    const foot = new Vector3(0, THICK, 0)
    const { tip, side } = gunAt(phase)
    // The gun stands halfway between the plates and points a little the way it goes.
    const held = {
      position: tip.clone(),
      rotation: new Quaternion().setFromUnitVectors(UP, new Vector3(side, 1, 0.3).normalize()),
    }
    const burns = arcAt(phase) !== 0 ? 1 : 0
    const poses: Record<string, Pose> = {
      upright: { position: foot, rotation: lean },
      gun: { ...held },
      wire: { ...held },
      gas: { ...held, scale: size(burns) },
      arc: { ...held, scale: size(burns) },
      puddle: { position: new Vector3(side * 5.6, THICK + 2.6, tip.z), scale: size(burns) },
      'tack-1': { position: new Vector3(-3, THICK, FRONT - 3.4), scale: size(tacksAt(phase)) },
      tack1: { position: new Vector3(3, THICK, BACK + 3.4), scale: size(tacksAt(phase)) },
      legs: { scale: size(marksAt(phase)) },
      throat: { scale: size(marksAt(phase)) },
    }
    for (const [place, done] of [
      ['first', firstAt(phase)],
      ['second', secondAt(phase)],
    ] as const)
      for (const { half, from, to } of HALVES) {
        // How far the arc has come within this half
        const reached = share(FRONT - (FRONT - BACK) * done, from, to)
        const scale = along(reached)
        poses[`${place}-${half}`] = { position: new Vector3(0, 0, from), scale }
        poses[`melted-${place}-${half}`] = { position: new Vector3(0, 0, from), scale }
        poses[`heated-${place}-${half}`] = { position: new Vector3(0, 0, from), scale }
        poses[`heated-up-${place}-${half}`] = {
          position: foot.clone().add(new Vector3(0, 0, from)),
          rotation: lean,
          scale,
        }
      }
    // The model turns around its middle.
    for (const each of Object.values(poses))
      each.position = (each.position ?? new Vector3()).clone().multiplyScalar(MM).add(TO_MIDDLE)
    return poses
  }
  const moving = pose(0)
  for (const { name, pieces } of bodies)
    if (!(name in moving))
      for (const { geometry } of pieces) geometry.translate(TO_MIDDLE.x, TO_MIDDLE.y, TO_MIDDLE.z)
  return { bodies, pose, frames: 250 }
}
