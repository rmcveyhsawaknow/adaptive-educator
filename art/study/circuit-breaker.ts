// A small circuit breaker of a US home, in its real size. The view is from the side: the panel is at the bottom left,
// the wire of the room leaves on the right, and the handle is on top. The cut takes away the front of the case.
// How it moves is in circuit-breaker-motion.ts. The drawing is in millimeters.
import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Quaternion,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import { arcAt, bendAt, DOTS, handleAt, movedAt, openAt, pushAt } from './circuit-breaker-motion.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'

const { PI, atan2, hypot } = Math
const MM = 0.001

const COLORS = {
  case: 0x6f7982,
  rivet: 0xb9bec2,
  handle: 0x22262b,
  copper: 0xc67a3a,
  contact: 0xd7dadd,
  arm: 0xd0834a,
  steel: 0xaab1b6,
  brass: 0xd0a63f,
  iron: 0x7b848b,
  plate: 0x9aa3a9,
  holder: 0xb8462f,
  bar: 0xc3c9cd,
  wire: 0x1b1d20,
  arc: 0xcfe6ff,
  current: 0xffd23f,
}

/** The axle of the arm, the axle of the handle, and where the strip is held. */
const ARM = { x: 34, y: 38, turn: (22 * PI) / 180 }
const HANDLE = { x: 30, y: 46, turn: (20 * PI) / 180 }
const STRIP = { x: 51.2, y: 8, high: 31.4, bend: 2.6 }
/** From the corner of the case, where the drawing starts, to the middle. */
const TO_MIDDLE = new Vector3(-42 * MM, -24 * MM, 0)
const SPRING = { x: 45.5, foot: 37.9, top: 47.6 }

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
  const ROUND = by(12, 24, 40)
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, cuts = 1) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0, 1, cuts).translate(
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      (z0 + z1) / 2,
    )
  /** A flat bar from one point to another. */
  const bar = (x0: number, y0: number, x1: number, y1: number, thick: number, z0: number, z1: number) =>
    new BoxGeometry(hypot(x1 - x0, y1 - y0) + thick * 0.8, thick, z1 - z0)
      .rotateZ(atan2(y1 - y0, x1 - x0))
      .translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  const pin = (x: number, y: number, radius: number, z0: number, z1: number) =>
    new CylinderGeometry(radius, radius, z1 - z0, ROUND).rotateX(PI / 2).translate(x, y, (z0 + z1) / 2)
  const rod = (x0: number, x1: number, y: number, radius: number, z = 0) =>
    new CylinderGeometry(radius, radius, x1 - x0, ROUND).rotateZ(PI / 2).translate((x0 + x1) / 2, y, z)
  const line = (points: [number, number, number][], radius: number, parts = by(12, 28, 44)) =>
    new TubeGeometry(
      new CatmullRomCurve3(points.map((point) => new Vector3(...point))),
      parts,
      radius,
      by(5, 9, 12),
    )
  /** The same bar with its axle at the origin, for a body that turns. */
  const around = (geometry: BufferGeometry, { x, y }: { x: number; y: number }) =>
    geometry.translate(-x, -y, 0)

  // --- Case ---
  const shell = body('case')
  shell(box(0, 76, 0, 50, -12.4, -10.7), 'plastic', COLORS.case)
  for (const [x0, x1, y0, y1] of [
    [0, 21.5, 48.2, 50],
    [38.5, 76, 48.2, 50],
    [19.7, 21.5, 50.05, 53],
    [38.5, 40.3, 50.05, 53],
    [0, 1.8, 0, 48.15],
    [12, 76, 0, 1.8],
    [74.2, 76, 10.6, 48.15],
    [74.2, 76, 1.85, 3.4],
  ] as const)
    shell(box(x0, x1, y0, y1, -10.65, 10.6), 'plastic', COLORS.case)
  shell(box(0, 76, 0, 50, 10.8, 12.4), 'plastic', COLORS.case)
  for (const [x, y] of [
    [5, 45],
    [71, 45],
    [71, 14.5],
    [15, 5],
  ] as const)
    shell(pin(x, y, 1.9, 12.45, 13), 'machined', COLORS.rivet)

  // --- The way in: bar of the panel, clip, fixed contact ---
  body('panel-bar')(box(5.6, 8.4, -14, 4, -8, 8), 'machined', COLORS.bar)
  const clip = body('clip')
  clip(box(3.9, 5.3, -3, 6, -6, 6), 'machined', COLORS.copper)
  clip(box(8.7, 10.1, -3, 6, -6, 6), 'machined', COLORS.copper)
  clip(box(3.9, 10.1, 6.05, 7.4, -6, 6), 'machined', COLORS.copper)
  const fixed = body('fixed-contact')
  fixed(bar(9.6, 8.1, 13.4, 12, 1.4, -4, 4), 'machined', COLORS.copper)
  fixed(bar(13.6, 12.4, 13.6, 21.6, 1.4, -4, 4), 'machined', COLORS.copper)
  fixed(rod(14.35, 16.2, 19, 2.1), 'machined', COLORS.contact)

  // --- Arm: it turns around its axle. One end carries the contact, the other one lies under the hook. ---
  const arm = body('arm')
  const turning = (geometry: BufferGeometry) => around(geometry, ARM)
  arm(turning(bar(19.3, 19, ARM.x, ARM.y, 2.2, -2.6, 2.6)), 'machined', COLORS.arm)
  arm(turning(bar(ARM.x, ARM.y, 49.2, 36.4, 2.2, -2.6, 2.6)), 'machined', COLORS.arm)
  arm(turning(pin(ARM.x, ARM.y, 3, -3.2, 3.2)), 'machined', COLORS.arm)
  arm(turning(rod(16.3, 18.6, 19, 2.1)), 'machined', COLORS.contact)
  arm(turning(pin(ARM.x, ARM.y, 1.2, -10.6, 3.8)), 'machined', COLORS.steel)

  // --- Spring that pulls the arm open. It is drawn from its upper end down. ---
  const spring = body('spring')
  const long = SPRING.top - SPRING.foot
  const loops = by(41, 81, 121)
  spring(
    line(
      Array.from({ length: loops }, (_, i): [number, number, number] => {
        const share = i / (loops - 1)
        const at = share * 6 * 2 * PI
        return [1.7 * Math.cos(at), -long * share, 1.7 * Math.sin(at)]
      }),
      0.35,
      by(60, 140, 220),
    ),
    'machined',
    COLORS.steel,
  )

  // --- Handle, with a foot that presses the arm down ---
  const handle = body('handle')
  handle(around(pin(HANDLE.x, HANDLE.y, 5.2, -5, 5), HANDLE), 'plastic', COLORS.handle)
  handle(around(box(26.6, 33.4, 48, 61, -5, 5), HANDLE), 'plastic', COLORS.handle)
  handle(around(bar(31, 45.6, 40.7, 43.2, 1.7, -3, 3), HANDLE), 'plastic', COLORS.handle)

  // --- Coil and plunger ---
  const wide = 4.1
  const coil = body('coil')
  coil(rod(38, 46, 24, 3.2), 'rubber', COLORS.wire)
  const turns = by(6, 9, 9)
  coil(
    line(
      Array.from({ length: turns * by(6, 10, 12) + 1 }, (_, i, all = turns * by(6, 10, 12)) => {
        const at = (i / all) * turns * 2 * PI + PI / 2
        return [38.4 + (7.2 * i) / all, 24 + 3.6 * Math.sin(at), 3.6 * Math.cos(at)] as [
          number,
          number,
          number,
        ]
      }),
      0.42,
      by(90, 200, 320),
    ),
    'machined',
    COLORS.copper,
  )
  coil(box(37, 37.9, 24 - wide, 24 + wide, -wide, wide), 'machined', COLORS.iron)
  coil(box(46.1, 47, 24 - wide, 24 + wide, -wide, wide), 'machined', COLORS.iron)
  coil(box(37, 47, 19, 19.8, -10.6, wide), 'machined', COLORS.iron)
  const plunger = body('plunger')
  plunger(rod(47.05, 50.4, 24, 1.3), 'machined', COLORS.steel)

  // --- Strip of two metals, with its hook ---
  /** How far a point of the strip goes to the side when the strip is bent. */
  const share = (y: number) => Math.max(0, (y / MM - STRIP.y) / STRIP.high) ** 2
  const bent = (point: Vector3) => new Vector3(point.x + STRIP.bend * MM * share(point.y), point.y, point.z)
  const cuts = by(8, 16, 28)
  const strip = body('strip', 'strip', { morphs: [bent] })
  strip(box(STRIP.x, STRIP.x + 0.95, STRIP.y, STRIP.y + STRIP.high, -4, 4, cuts), 'brass', COLORS.brass)
  strip(
    box(STRIP.x + 1, STRIP.x + 1.95, STRIP.y, STRIP.y + STRIP.high, -4, 4, cuts),
    'machined',
    COLORS.steel,
  )
  const hook = body('hook', 'hook', { morphs: [bent] })
  hook(box(48.4, STRIP.x - 0.05, 37.75, 39.3, -3, 3), 'machined', COLORS.steel)

  // --- Soft leads: from the arm to the coil, and from the coil to the strip ---
  const leads = body('leads', 'lead-arm')
  leads(
    line(
      [
        [34, 38, 4.4],
        [35.4, 33.5, 6],
        [36.4, 28.5, 6],
        [38.4, 27.6, 3.4],
      ],
      0.8,
    ),
    'machined',
    COLORS.copper,
  )
  const [near, far] = [46, STRIP.x]
  const second = body('leads', 'lead-strip', {
    morphs: [
      (point) => {
        const along = Math.min(1, Math.max(0, (point.x / MM - near) / (far - near)))
        return new Vector3(point.x + along * STRIP.bend * MM * share(30 * MM), point.y, point.z)
      },
    ],
  })
  second(
    line(
      [
        [near, 27.6, 3.2],
        [47.6, 30.2, 5.4],
        [49.8, 31.6, 5],
        [far, 30, 3],
      ],
      0.8,
    ),
    'machined',
    COLORS.copper,
  )

  // --- The way out: screw and wire ---
  const lug = body('screw')
  lug(bar(52.2, 7, 61.4, 7, 1.6, -4, 4), 'machined', COLORS.copper)
  lug(box(61.8, 72, 2.4, 4.2, -5, 5), 'brass', COLORS.brass)
  lug(box(61.8, 72, 9.8, 11.6, -5, 5), 'brass', COLORS.brass)
  lug(box(61.8, 63.4, 4.25, 9.75, -5, 5), 'brass', COLORS.brass)
  lug(new CylinderGeometry(1.7, 1.7, 5, ROUND).translate(67.5, 12.1, 0), 'machined', COLORS.steel)
  lug(new CylinderGeometry(3, 3, 2.2, ROUND).translate(67.5, 15.7, 0), 'machined', COLORS.steel)
  const wire = body('wire')
  wire(rod(63.6, 73, 7, 1.2), 'machined', COLORS.copper)
  wire(rod(73, 98, 7, 2.3), 'plastic', COLORS.wire)

  // --- Plates that split the arc, and the arc itself ---
  const plates = body('arc-plates')
  const many = by(5, 6, 6)
  for (let i = 0; i < many; i++) {
    const x = 17.5 + (i * 13.5) / (many - 1)
    plates(box(x, x + 0.7, 2.6, 11.2, -7.4, 7.4), 'machined', COLORS.plate)
  }
  plates(box(16.6, 32.6, 2, 12, -9, -7.5), 'plastic', COLORS.holder)
  const MIDDLE = { x: 21.5, y: 13 }
  body('arc', 'arc', { unshaded: true })(
    around(
      line(
        [
          [16.4, 18, 0],
          [17.4, 14.5, 0.8],
          [19, 11.6, 0],
          [21.3, 12.6, -0.6],
          [23.4, 11.2, 0.6],
          [25, 13.4, 0],
          [25.6, 14.6, 0],
        ],
        0.55,
      ),
      MIDDLE,
    ),
    'spark',
    COLORS.arc,
  )

  // --- Yellow dots on the way of the current ---
  const way = new CatmullRomCurve3(
    [
      [7, -12, 9],
      [7, 4, 8],
      [11.6, 10, 5.6],
      [14, 17, 5.6],
      [19, 19, 5.2],
      [27, 29, 4.6],
      [34, 38, 5.8],
      [36.2, 29, 7.4],
      [39, 25, 5.8],
      [45.5, 25, 5.8],
      [48.6, 31, 6.6],
      [52.2, 28, 5.6],
      [52.2, 10, 5.6],
      [56, 7, 5.6],
      [67, 7, 6.6],
      [75, 7, 3.4],
      [96, 7, 3.2],
    ].map(([x, y, z]) => new Vector3(x, y, z)),
    false,
    'centripetal',
  )
  way.arcLengthDivisions = 400
  for (let i = 0; i < DOTS; i++)
    body('current', `dot-${i}`, { unshaded: true })(
      new SphereGeometry(1.15, by(8, 14, 20), by(6, 10, 14)),
      'spark',
      COLORS.current,
    )

  const Z = new Vector3(0, 0, 1)
  const turn = (angle: number) => new Quaternion().setFromAxisAngle(Z, angle)
  const size = (value: number) => new Vector3(1, 1, 1).multiplyScalar(Math.max(value, 0.0001))
  const drawn = (phase: number): Record<string, Pose> => {
    const open = openAt(phase) * ARM.turn
    const bend = bendAt(phase)
    // The point of the arm that the spring pulls
    const [dx, dy] = [SPRING.x - ARM.x, SPRING.foot - ARM.y]
    const foot = {
      x: ARM.x + dx * Math.cos(open) - dy * Math.sin(open),
      y: ARM.y + dx * Math.sin(open) + dy * Math.cos(open),
    }
    const reach = hypot(foot.x - SPRING.x, foot.y - SPRING.top)
    const poses: Record<string, Pose> = {
      arm: { position: new Vector3(ARM.x * MM, ARM.y * MM, 0), rotation: turn(open) },
      spring: {
        position: new Vector3(SPRING.x * MM, SPRING.top * MM, 0),
        rotation: turn(atan2(foot.x - SPRING.x, SPRING.top - foot.y)),
        scale: new Vector3(1, reach / long, 1),
      },
      handle: {
        position: new Vector3(HANDLE.x * MM, HANDLE.y * MM, 0),
        rotation: turn(-handleAt(phase) * HANDLE.turn),
      },
      plunger: { position: new Vector3(1.45 * MM * pushAt(phase), 0, 0) },
      strip: { morphs: [bend] },
      hook: { morphs: [bend] },
      'lead-strip': { morphs: [bend] },
      arc: { position: new Vector3(MIDDLE.x * MM, MIDDLE.y * MM, 0), scale: size(arcAt(phase)) },
    }
    const flows = openAt(phase) === 0
    for (let i = 0; i < DOTS; i++) {
      const at = (movedAt(phase) + i / DOTS) % 1
      // Dots grow at the start of the way and shrink at its end, so that none jumps back.
      const shown = flows ? Math.min(1, at * 25, (1 - at) * 25) : 0
      poses[`dot-${i}`] = { position: way.getPointAt(at).multiplyScalar(MM), scale: size(shown) }
    }
    return poses
  }
  // The model turns around its middle. What never moves is drawn there, and the rest is moved there by its pose.
  const pose = (phase: number): Record<string, Pose> =>
    Object.fromEntries(
      Object.entries(drawn(phase)).map(([name, { position = new Vector3(), ...rest }]) => [
        name,
        { ...rest, position: position.clone().add(TO_MIDDLE) },
      ]),
    )
  const moving = pose(0)
  for (const { name, pieces } of bodies)
    if (!(name in moving))
      for (const { geometry } of pieces) geometry.translate(TO_MIDDLE.x, TO_MIDDLE.y, TO_MIDDLE.z)
  return { bodies, pose, frames: 250 }
}
