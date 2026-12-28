// The starter motor of a car, in its real size. The shaft lies along x: the pinion on the left, the brushes on the
// right, and the solenoid on top. The cut takes away the front half. How it moves is in starter-motor-motion.ts.
import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Quaternion,
  Shape,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { angle, motorAt, pinionAt, pulledAt, REACH, ringAt, TEETH, TRAVEL } from './starter-motor-motion.ts'

const { PI, cos, sin, hypot, atan2 } = Math

const COLORS = {
  cast: 0xb9bec2,
  case: 0x2f3a44,
  solenoid: 0x56616b,
  cap: 0x23272b,
  copper: 0xc67a3a,
  steel: 0xa3aaae,
  dark: 0x6d747a,
  magnet: 0x4a5560,
  brass: 0xc9a24a,
  carbon: 0x858b92,
  pinion: 0xd9b45c,
  ring: 0x8d949a,
  lever: 0xd0643c,
  slot: 0x20262b,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name = part) => {
    const made: Body = { part, name, pieces: [] }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, crease?: number) =>
      void made.pieces.push({ geometry, surface, color, crease })
  }
  const SIDES = by(18, 40, 64)
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  /** A round bar along x. */
  const rod = (radius: number, x0: number, x1: number, y = 0, sides = SIDES) =>
    new CylinderGeometry(radius, radius, x1 - x0, sides).rotateZ(PI / 2).translate((x0 + x1) / 2, y, 0)
  /** A flat shape, as thick as from `x0` to `x1`. Its first direction runs away from the viewer, its second one up. */
  const plate = (shape: Shape, x0: number, x1: number, bevel = 0, curve = SIDES / 2) =>
    new ExtrudeGeometry(shape, {
      depth: x1 - x0 - 2 * bevel,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelOffset: -bevel,
      bevelSegments: by(1, 2, 3),
      curveSegments: curve,
    })
      .rotateY(PI / 2)
      .translate(x0 + bevel, 0, 0)
  const circle = (radius: number) => new Shape().absarc(0, 0, radius, 0, 2 * PI, false)
  const hole = (radius: number, x = 0, y = 0) => new Path().absarc(x, y, radius, 0, 2 * PI, true)
  /** A ring or a tube along x. */
  const tube = (outer: number, inner: number, x0: number, x1: number, y = 0, bevel = 0) => {
    const shape = circle(outer)
    shape.holes.push(hole(inner))
    return plate(shape, x0, x1, bevel).translate(0, y, 0)
  }
  /** A piece of a tube, between two angles. At PI / 2 it is on top. */
  const arc = (outer: number, inner: number, from: number, to: number, x0: number, x1: number) => {
    const shape = new Shape()
    shape.absarc(0, 0, outer, from, to, false)
    shape.absarc(0, 0, inner, to, from, true)
    shape.closePath()
    return plate(shape, x0, x1, 0, Math.max(2, Math.ceil((SIDES * (to - from)) / (2 * PI))))
  }
  /** A toothed wheel around x. `turn` is the angle of the middle of one tooth. */
  const gear = (teeth: number, reach: number, x0: number, x1: number, turn: number, inner: number) => {
    const depth = (reach / teeth) * 1.8
    const each = (2 * PI) / teeth
    const shape = new Shape()
    for (let i = 0; i < teeth; i++)
      for (const [share, radius] of [
        [-0.31, reach - depth * 0.68],
        [-0.12, reach + depth * 0.5],
        [0.12, reach + depth * 0.5],
        [0.31, reach - depth * 0.68],
      ] as const) {
        const at = turn + (i + share) * each
        if (i === 0 && share === -0.31) shape.moveTo(radius * cos(at), radius * sin(at))
        else shape.lineTo(radius * cos(at), radius * sin(at))
      }
    shape.closePath()
    shape.holes.push(hole(inner))
    return plate(shape, x0, x1)
  }

  // --- Case: the nose around the gears, the neck around the lever, and the motor ---
  const TOP = 0.062
  const shell = body('case')
  shell(arc(0.028, 0.0245, 0.06, PI - 0.06, -0.066, -0.0342), 'paint', COLORS.cast)
  const nose = new Shape()
  nose.absarc(0, 0, 0.028, 0.06, PI - 0.06, false)
  nose.absarc(0, 0, 0.01, PI, 2 * PI, false)
  nose.closePath()
  nose.holes.push(hole(0.0053))
  shell(plate(nose, -0.0695, -0.0661), 'paint', COLORS.cast)
  const flange = new Shape()
  flange.moveTo(-0.025, -0.027)
  flange.lineTo(0.025, -0.027)
  flange.lineTo(0.046, -0.012)
  flange.absarc(0.046, 0, 0.012, -PI / 2, PI / 2, false)
  flange.lineTo(0.025, 0.03)
  flange.lineTo(0.025, 0.088)
  flange.lineTo(-0.025, 0.088)
  flange.lineTo(-0.025, 0.03)
  flange.lineTo(-0.046, 0.012)
  flange.absarc(-0.046, 0, 0.012, PI / 2, 1.5 * PI, false)
  flange.closePath()
  flange.holes.push(hole(0.02), hole(0.005, 0.046), hole(0.005, -0.046))
  shell(plate(flange, -0.034, -0.03), 'paint', COLORS.cast)
  const neck = new Shape()
  const outline = (path: Path, wide: number, low: number, high: number) => {
    path.moveTo(-wide, low)
    path.lineTo(wide, low)
    path.lineTo(wide, high)
    path.lineTo(-wide, high)
    path.closePath()
    return path
  }
  outline(neck, 0.025, -0.027, 0.088)
  neck.holes.push(outline(new Path(), 0.0218, -0.0238, 0.0848))
  shell(plate(neck, -0.0299, -0.0002), 'paint', COLORS.cast)
  shell(tube(0.038, 0.0352, 0.0052, 0.118), 'paint', COLORS.case)
  shell(tube(0.038, 0.0145, 0.0001, 0.005), 'paint', COLORS.cast)
  shell(tube(0.038, 0.0053, 0.1182, 0.1225, 0, 0.0008), 'paint', COLORS.cast)
  shell(rod(0.009, 0.1227, 0.1265), 'paint', COLORS.cast)

  // --- Solenoid on top ---
  const solenoid = body('solenoid')
  solenoid(tube(0.022, 0.0202, 0.0052, 0.07, TOP), 'paint', COLORS.solenoid)
  solenoid(tube(0.022, 0.0093, 0.0021, 0.005, TOP), 'paint', COLORS.solenoid)
  const cap = circle(0.022)
  cap.holes.push(hole(0.0037, 0, 0.009), hole(0.0037, 0, -0.009))
  solenoid(plate(cap, 0.0702, 0.0745, 0.0006).translate(0, TOP, 0), 'rubber', COLORS.cap)
  const coil = body('coil')
  coil(tube(0.0192, 0.0096, 0.0062, 0.048, TOP), 'machined', COLORS.copper)
  const rings = by(6, 14, 20)
  for (let i = 0; i < rings; i++) {
    const x = 0.0068 + (i * 0.0402) / (rings - 1)
    coil(tube(0.0196, 0.0193, x, x + 0.0009, TOP), 'machined', COLORS.copper)
  }

  // --- Plunger, spring, disk and lever. The plunger is drawn where it rests. ---
  const HEAD = -0.018
  const plunger = body('plunger')
  plunger(rod(0.0085, HEAD - 0.002, HEAD + 0.002, TOP), 'machined', COLORS.steel)
  plunger(rod(0.0052, HEAD + 0.002, 0.004, TOP), 'machined', COLORS.steel)
  plunger(rod(0.0088, 0.004, 0.04, TOP), 'machined', COLORS.steel)
  plunger(rod(0.0022, 0.04, 0.0517, TOP), 'machined', COLORS.steel)
  const disk = body('contact-disk')
  disk(rod(0.0145, 0.0518, 0.054, TOP), 'machined', COLORS.copper)
  const COIL = 0.0175
  const spring = body('spring')
  const points = by(41, 61, 101)
  const wound = Array.from({ length: points }, (_, i) => {
    const share = i / (points - 1)
    const at = share * 5 * 2 * PI
    return new Vector3(-COIL * (1 - share), 0.0072 * cos(at), 0.0072 * sin(at))
  })
  spring(new TubeGeometry(new CatmullRomCurve3(wound), by(50, 140, 220), 0.0008, by(4, 6, 8)), 'machined', COLORS.steel) // prettier-ignore

  const PIVOT = { x: -0.012, y: 0.038 }
  const GROOVE = { x: -0.004, y: 0.006 }
  const [DOWN, UP] = [PIVOT.y - GROOVE.y, TOP - PIVOT.y]
  /** The direction of the lever when it rests, as a turn around z from straight up. */
  const LEAN = atan2(GROOVE.x - PIVOT.x, DOWN)
  const lever = body('lever')
  const arm = (y0: number, y1: number, wide: number, z0: number, z1: number) =>
    new BoxGeometry(wide, y1 - y0, z1 - z0).translate(0, (y0 + y1) / 2, (z0 + z1) / 2).rotateZ(LEAN)
  const [LONG, SHORT] = [hypot(DOWN, GROOVE.x - PIVOT.x), hypot(UP, HEAD - PIVOT.x)]
  for (const side of [-1, 1]) {
    lever(arm(-LONG - 0.002, -0.012, 0.0036, side * 0.0147 - 0.0014, side * 0.0147 + 0.0014), 'paint', COLORS.lever) // prettier-ignore
    lever(
      new CylinderGeometry(0.0014, 0.0014, 0.004, by(8, 12, 16))
        .rotateX(PI / 2)
        .translate(0, -LONG, side * 0.0122)
        .rotateZ(LEAN),
      'machined',
      COLORS.steel,
    )
    lever(arm(-0.004, SHORT + 0.002, 0.0036, side * 0.0103 - 0.0014, side * 0.0103 + 0.0014), 'paint', COLORS.lever) // prettier-ignore
  }
  lever(arm(-0.0125, -0.0035, 0.0045, -0.0161, 0.0161), 'paint', COLORS.lever)
  const pin = body('lever', 'lever-pin')
  pin(new CylinderGeometry(0.0021, 0.0021, 0.043, by(12, 18, 28)).rotateX(PI / 2).translate(PIVOT.x, PIVOT.y, 0), 'machined', COLORS.steel) // prettier-ignore

  // --- Terminals ---
  const post = (name: string, y: number) => {
    const add = body(name)
    add(rod(0.0034, 0.0664, 0.094, y, by(12, 20, 28)), 'machined', COLORS.copper)
    add(rod(0.0065, 0.0748, 0.0795, y, 6), 'brass', COLORS.brass)
    return add
  }
  post('battery-terminal', TOP + 0.009)
  const strap = post('motor-terminal', TOP - 0.009)
  strap(box(0.0797, 0.0825, 0.0302, TOP - 0.004, -0.005, 0.005), 'machined', COLORS.copper)
  strap(box(0.0797, 0.105, 0.0285, 0.0305, -0.003, 0.003), 'machined', COLORS.copper)

  // --- The motor: magnets on the outside, the armature that turns in them, and the brushes ---
  const magnets = body('magnets')
  for (let i = 0; i < 4; i++)
    magnets(arc(0.0348, 0.0285, (i * PI) / 2 - 0.55, (i * PI) / 2 + 0.55, 0.022, 0.0775), 'dark-steel', COLORS.magnet) // prettier-ignore
  const armature = body('armature')
  armature(rod(0.005, -0.0693, 0.1215), 'machined', COLORS.steel)
  const SLOTS = 14
  const core = new Shape()
  for (let i = 0; i < SLOTS; i++) {
    const [from, to] = [((i + 0.14) / SLOTS) * 2 * PI, ((i + 0.86) / SLOTS) * 2 * PI]
    if (i === 0) core.moveTo(0.0275 * cos(from), 0.0275 * sin(from))
    else core.lineTo(0.0275 * cos(from), 0.0275 * sin(from))
    const steps = by(2, 3, 5)
    for (let k = 1; k <= steps; k++) {
      const at = from + ((to - from) * k) / steps
      core.lineTo(0.0275 * cos(at), 0.0275 * sin(at))
    }
    core.lineTo(0.018 * cos(to), 0.018 * sin(to))
    const next = ((i + 1.14) / SLOTS) * 2 * PI
    core.lineTo(0.018 * cos(next), 0.018 * sin(next))
  }
  core.closePath()
  armature(plate(core, 0.025, 0.075), 'dark-steel', COLORS.dark)
  for (let i = 0; i < SLOTS; i++) {
    const at = (i / SLOTS) * 2 * PI
    armature(
      new CylinderGeometry(0.0026, 0.0026, 0.066, by(6, 10, 14))
        .rotateZ(PI / 2)
        .translate(0.05, 0.0225 * sin(at), -0.0225 * cos(at)),
      'machined',
      COLORS.copper,
    )
  }
  armature(tube(0.0245, 0.0055, 0.0165, 0.0215, 0, 0.001), 'machined', COLORS.copper)
  armature(tube(0.0245, 0.0055, 0.0785, 0.084, 0, 0.001), 'machined', COLORS.copper)
  // Commutator: copper bars around the shaft, each with a gap to the next
  const BARS = 14
  for (let i = 0; i < BARS; i++) {
    const at = (i / BARS) * 2 * PI
    armature(arc(0.0135, 0.0085, at + 0.05, at + (2 * PI) / BARS - 0.05, 0.0842, 0.11), 'machined', COLORS.copper) // prettier-ignore
  }
  armature(rod(0.0084, 0.0845, 0.1095), 'rubber', COLORS.slot)
  const brushes = body('brushes')
  brushes(box(0.094, 0.106, 0.0137, 0.0245, -0.0045, 0.0045), 'rubber', COLORS.carbon)
  brushes(box(0.094, 0.106, -0.0245, -0.0137, -0.0045, 0.0045), 'rubber', COLORS.carbon)
  for (const side of [-1, 1]) {
    for (const z of [-1, 1])
      brushes(box(0.0935, 0.1065, side * 0.024 - 0.004, side * 0.024 + 0.004, z * 0.0055 - 0.0006, z * 0.0055 + 0.0006), 'brass', COLORS.brass) // prettier-ignore
    if (side < 0) brushes(box(0.094, 0.106, -0.035, -0.0282, -0.003, 0.003), 'brass', COLORS.brass)
  }

  // --- The drive on the shaft: collar and clutch turn with the motor, the pinion with the ring gear ---
  const clutch = body('clutch')
  clutch(tube(0.0122, 0.0056, -0.0098, -0.0062), 'machined', COLORS.steel)
  clutch(tube(0.0098, 0.0056, -0.0062, -0.0018), 'machined', COLORS.steel)
  clutch(tube(0.0122, 0.0056, -0.0018, 0.0018), 'machined', COLORS.steel)
  clutch(tube(0.0185, 0.0142, -0.0248, -0.0124), 'machined', COLORS.steel)
  clutch(tube(0.0185, 0.0056, -0.0123, -0.0099), 'machined', COLORS.steel)
  for (let i = 0; i < 5; i++) {
    const at = (i / 5) * 2 * PI + 0.4
    clutch(rod(0.0022, -0.024, -0.013, 0, by(8, 14, 20)).translate(0, 0.0118 * sin(at), -0.0118 * cos(at)), 'brass', COLORS.brass) // prettier-ignore
  }
  const pinion = body('pinion')
  pinion(gear(TEETH.pinion, REACH.pinion, -0.042, -0.0265, -PI / 2, 0.0057), 'brass', COLORS.pinion)
  pinion(tube(0.0094, 0.0057, -0.0264, -0.013), 'brass', COLORS.pinion)

  // --- The ring gear on the engine. A gap stands on top, where a tooth of the pinion points down. ---
  const DEEP = REACH.pinion + REACH.ring
  const ring = body('ring-gear')
  ring(gear(TEETH.ring, REACH.ring, -0.0605, -0.0505, PI / 2 + PI / TEETH.ring, 0.069), 'dark-steel', COLORS.ring) // prettier-ignore
  const wheel = circle(0.0688)
  wheel.holes.push(hole(0.012))
  for (let i = 0; i < 6; i++) {
    const at = (i / 6) * 2 * PI
    wheel.holes.push(hole(0.013, 0.042 * cos(at), 0.042 * sin(at)))
  }
  ring(plate(wheel, -0.0585, -0.0525), 'machined', COLORS.dark)

  const X = new Vector3(1, 0, 0)
  const around = (count: number) => new Quaternion().setFromAxisAngle(X, angle(count))
  const pose = (phase: number): Record<string, Pose> => {
    const pulled = pulledAt(phase)
    const [right, left] = [pulled * TRAVEL.plunger, -pulled * TRAVEL.pinion]
    const lean = atan2(GROOVE.x + left - PIVOT.x, DOWN)
    return {
      plunger: { position: new Vector3(right, 0, 0) },
      'contact-disk': { position: new Vector3(right, 0, 0) },
      spring: { position: new Vector3(0.0016, TOP, 0), scale: new Vector3((COIL - right) / COIL, 1, 1) },
      lever: {
        position: new Vector3(PIVOT.x, PIVOT.y, 0),
        rotation: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), lean - LEAN),
      },
      armature: { rotation: around(motorAt(phase)) },
      clutch: { position: new Vector3(left, 0, 0), rotation: around(motorAt(phase)) },
      pinion: { position: new Vector3(left, 0, 0), rotation: around(pinionAt(phase)) },
      'ring-gear': { position: new Vector3(0, -DEEP, 0), rotation: around(ringAt(phase)) },
    }
  }
  return { bodies, pose, frames: 150 }
}
