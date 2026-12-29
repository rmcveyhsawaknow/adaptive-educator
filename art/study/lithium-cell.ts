// A round lithium-ion cell with a lamp and a charger. The roll inside is drawn as a few thick rings, and only its back
// half is there, so that the cut shows the colors of the layers. How everything moves is in lithium-cell-motion.ts.
import { BoxGeometry, CylinderGeometry, Shape, SphereGeometry, Vector3 } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { turned, workshop, type Point } from './parts.ts'
import {
  CAN,
  CAP,
  CHARGER_X,
  chargerAt,
  closedAt,
  electronAt,
  HIGH,
  ionAt,
  LAMP_X,
  lampAt,
  LOW,
  PAIRS,
  RINGS,
  STRIP,
  SWITCH,
} from './lithium-cell-motion.ts'

const { PI } = Math

const COLORS = {
  can: 0xb9bfc4,
  cap: 0xd2d6d8,
  seal: 0x2d6b63,
  oxide: 0x66686d,
  aluminum: 0xdfe3e6,
  separator: 0xf3ecd6,
  graphite: 0x2a2c30,
  copper: 0xc8743a,
  ion: 0x8f5fd0,
  electron: 0xf2c521,
  wire: 0xb4552d,
  holder: 0x3f4a57,
  charger: 0x2f6f8f,
  glass: 0xe8f0f2,
  green: 0x4fbf6b,
  lever: 0xd9a441,
  stand: 0x4b5a50,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body: make, bar, lathe, extruded } = workshop(tier)
  const body = (part: string, name = part, unshaded = false) => {
    const add = make(part, name, unshaded)
    return (...[geometry, surface, color, more]: Parameters<typeof add>) =>
      add(geometry, tier === 'low' && surface !== 'glass' ? 'paint' : surface, color, more)
  }
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  /** The back half of a ring, standing up. */
  const half = ([inner, outer]: readonly [number, number], y0: number, y1: number) => {
    const shape = new Shape()
    shape.moveTo(outer, 0)
    shape.absarc(0, 0, outer, 0, PI, false)
    shape.lineTo(-inner, 0)
    shape.absarc(0, 0, inner, PI, 0, true)
    shape.closePath()
    return extruded(shape, y1 - y0, 0, by(8, 20, 32))
      .rotateX(-PI / 2)
      .translate(0, (y0 + y1) / 2, 0)
  }

  // --- The roll ---
  const rings = (part: keyof typeof RINGS, y0: number, y1: number, color: number) => {
    const add = body(part)
    for (const ring of RINGS[part]) add(half(ring, y0, y1), 'paint', color)
    return add
  }
  rings('oxide', 0.046, 0.176, COLORS.oxide)
  rings('separator', 0.037, 0.1845, COLORS.separator)
  rings('graphite', 0.041, 0.181, COLORS.graphite)
  const copper = rings('copper', STRIP.low, 0.181, COLORS.copper)
  const aluminum = rings('aluminum', 0.046, STRIP.high, COLORS.aluminum)
  // The strips that lead to the bottom of the can and to the cap.
  copper(box(-0.025, 0.025, STRIP.low - 0.001, STRIP.low + 0.001, -0.005, 0), 'paint', COLORS.copper)
  copper(box(-0.003, 0.003, CAN.floor, STRIP.low - 0.001, -0.005, 0), 'paint', COLORS.copper)
  aluminum(
    box(-0.0385, 0.0385, STRIP.high - 0.001, STRIP.high + 0.001, -0.005, 0),
    'paint',
    COLORS.aluminum,
  )
  aluminum(box(-0.003, 0.003, STRIP.high + 0.001, 0.2, -0.005, 0), 'paint', COLORS.aluminum)

  // --- The can and the cap ---
  const { inner, outer, bottom, floor, top } = CAN
  body('can')(
    lathe([
      [0, bottom],
      [outer - 0.002, bottom],
      [outer, bottom + 0.002],
      [outer, top],
      [outer - 0.002, top + 0.002],
      [inner - 0.002, top + 0.002],
      [inner - 0.002, top + 0.0005],
      [inner, top + 0.0005],
      [inner, floor],
      [0, floor],
    ]),
    'machined',
    COLORS.can,
  )
  body('seal')(
    lathe([
      [0.0375, 0.1985],
      [inner - 0.0003, 0.1985],
      [inner - 0.0003, top],
      [0.0375, top],
      [0.0375, 0.1985],
    ]),
    'rubber',
    COLORS.seal,
  )
  body('cap')(
    lathe([
      [0, 0.2],
      [0.0372, 0.2],
      [0.0372, 0.204],
      [0.018, 0.204],
      [0.016, CAP - 0.001],
      [0.015, CAP],
      [0, CAP],
    ]),
    'machined',
    COLORS.cap,
  )

  // --- The circuit ---
  const wire = body('wire')
  const thick = 0.0017
  const line = (points: readonly Point[]) => {
    points.slice(1).forEach((to, i) => wire(bar(points[i]!, to, thick), 'paint', COLORS.wire))
    for (const at of points)
      wire(new SphereGeometry(thick, by(7, 16, 28), by(5, 10, 16)).translate(...at), 'paint', COLORS.wire, {
        smooth: true,
      })
  }
  line([
    [outer - 0.0005, LOW, 0],
    [LAMP_X, LOW, 0],
    [LAMP_X, SWITCH.from, 0],
  ])
  line([
    [LAMP_X, SWITCH.to, 0],
    [LAMP_X, HIGH, 0],
    [0, HIGH, 0],
    [0, CAP - 0.0005, 0],
  ])
  line([
    [LAMP_X, LOW, 0],
    [CHARGER_X, LOW, 0],
    [CHARGER_X, SWITCH.from, 0],
  ])
  line([
    [CHARGER_X, SWITCH.to, 0],
    [CHARGER_X, HIGH, 0],
    [LAMP_X, HIGH, 0],
  ])
  // Each switch is a lever on a pin. Closed, it stands up and touches the wire above.
  const WAYS = [
    ['lamp', LAMP_X],
    ['charger', CHARGER_X],
  ] as const
  for (const [way, x] of WAYS) {
    const lever = body('switches', `switch-${way}`)
    lever(bar([0, 0, 0], [0, SWITCH.to - SWITCH.from, 0], 0.0015), 'machined', COLORS.cap)
    lever(bar([0, 0, -0.0035], [0, 0, 0.0035], 0.0028), 'machined', COLORS.cap)
    lever(bar([0, 0.014, 0], [0, 0.021, 0], 0.0026), 'plastic', COLORS.lever)
    body('switches', `contact-${way}`)(
      new SphereGeometry(0.0029, by(8, 18, 28), by(6, 12, 18)).translate(x, SWITCH.to + 0.001, 0),
      'machined',
      COLORS.cap,
      { smooth: true },
    )
  }
  const lamp = body('lamp')
  lamp(box(LAMP_X - 0.012, LAMP_X + 0.012, 0.108, 0.134, -0.014, 0.006), 'plastic', COLORS.holder)
  lamp(bar([LAMP_X, 0.121, 0.006], [LAMP_X, 0.121, 0.015], 0.007), 'brass', COLORS.cap)
  body('lamp', 'bulb')(
    new SphereGeometry(0.0125, by(12, 32, 48), by(8, 20, 32)).translate(LAMP_X, 0.121, 0.025),
    'glass',
    COLORS.glass,
    { smooth: true },
  )
  const glow = (part: string, name: string, radius: number, color: number) =>
    body(part, name, true)(new SphereGeometry(radius, by(8, 20, 32), by(6, 14, 22)), 'spark', color, {
      smooth: true,
    })
  glow('lamp', 'lamp-light', 0.0085, COLORS.electron)
  const charger = body('charger')
  charger(box(CHARGER_X - 0.014, CHARGER_X + 0.014, 0.1, 0.142, -0.014, 0.008), 'plastic', COLORS.charger)
  // Its way to the socket in the wall, and a plus and a minus on the front.
  charger(
    bar([CHARGER_X + 0.013, 0.108, -0.004], [CHARGER_X + 0.03, 0.108, -0.004], 0.003),
    'rubber',
    COLORS.holder,
  )
  charger(box(CHARGER_X + 0.03, CHARGER_X + 0.042, 0.101, 0.115, -0.01, 0.002), 'rubber', COLORS.holder)
  for (const z of [-0.0075, -0.0005])
    charger(
      bar([CHARGER_X + 0.042, 0.108, z], [CHARGER_X + 0.051, 0.108, z], 0.0013),
      'machined',
      COLORS.cap,
    )
  charger(box(CHARGER_X - 0.004, CHARGER_X + 0.004, 0.1055, 0.1075, 0.008, 0.0088), 'paint', COLORS.cap)
  charger(box(CHARGER_X - 0.004, CHARGER_X + 0.004, 0.1325, 0.1345, 0.008, 0.0088), 'paint', COLORS.cap)
  charger(box(CHARGER_X - 0.001, CHARGER_X + 0.001, 0.1295, 0.1375, 0.008, 0.0089), 'paint', COLORS.cap)
  glow('charger', 'charger-light', 0.0032, COLORS.green)

  // --- The stand ---
  const stand = body('stand')
  stand(box(-0.06, 0.15, 0, 0.01, -0.055, 0.055), 'rubber', COLORS.stand)
  stand(
    new CylinderGeometry(0.049, 0.049, 0.0095, by(18, 48, 80)).translate(0, 0.01475, 0),
    'rubber',
    COLORS.stand,
  )
  for (const [x, y] of [
    [LAMP_X, 0.108],
    [CHARGER_X, 0.1],
  ] as const)
    stand(box(x - 0.004, x + 0.004, 0.01, y, -0.013, -0.006), 'rubber', COLORS.stand)

  // --- What moves ---
  PAIRS.forEach((_, i) => {
    body('ions', `ion-${i}`, true)(
      new SphereGeometry(0.0021, by(10, 20, 30), by(7, 14, 20)),
      'paint',
      COLORS.ion,
      { smooth: true },
    )
    body('electrons', `electron-${i}`, true)(
      new SphereGeometry(0.0026, by(10, 20, 30), by(7, 14, 20)),
      'paint',
      COLORS.electron,
      { smooth: true },
    )
  })

  const pose = (phase: number): Record<string, Pose> => {
    const light = (at: Point, bright: number): Pose => {
      const size = Math.max(bright, 1e-4)
      return { position: new Vector3(...at), scale: new Vector3(size, size, size) }
    }
    const poses: Record<string, Pose> = {
      'lamp-light': light([LAMP_X, 0.121, 0.025], lampAt(phase)),
      'charger-light': light([CHARGER_X, 0.121, 0.008], chargerAt(phase)),
    }
    for (const [way, x] of WAYS)
      poses[`switch-${way}`] = {
        position: new Vector3(x, SWITCH.from, 0),
        rotation: turned('z', -0.75 * (1 - closedAt(phase, way))),
      }
    PAIRS.forEach((_, i) => {
      poses[`ion-${i}`] = { position: new Vector3(...ionAt(phase, i)) }
      poses[`electron-${i}`] = { position: new Vector3(...electronAt(phase, i)) }
    })
    return poses
  }
  return { bodies, pose, frames: by(200, 300, 300) }
}
