// A solar cell of silicon as a block, about 100 times as thick as a real one would be at this width. Light comes from
// above, and the cut takes away the front half. How everything moves is in solar-cell-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, workshop, type Point as Spot } from './parts.ts'
import {
  BORDER,
  BUS,
  electronAt,
  FINGERS,
  glowAt,
  HALF,
  holeAt,
  LAMP,
  LAYERS,
  lightAt,
  SITES,
  WEAK,
  weakAt,
  WIRE_IN,
  WIRE_OUT,
} from './solar-cell-motion.ts'

const { PI, sin } = Math

const COLORS = {
  upper: 0x5b7fc0,
  lower: 0x9aa6b4,
  coat: 0x1f3f8f,
  silver: 0xc9cdd0,
  back: 0x8d9296,
  electron: 0xf2c521,
  hole: 0xffffff,
  light: 0xf5a623,
  weak: 0x9e2b25,
  wire: 0xc67a3a,
  brass: 0xb98f3e,
  glass: 0xe8f0f2,
  plus: 0xc8402f,
  minus: 0x2f6fc4,
  stand: 0x4b5a50,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body: make, bar, tube } = workshop(tier)
  const body = (part: string, name: string, unshaded = false) => {
    const add = make(part, name, unshaded)
    return (...[geometry, surface, color, more]: Parameters<typeof add>) =>
      add(geometry, tier === 'low' && surface !== 'glass' ? 'paint' : surface, color, more)
  }
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  /** A hollow layer: its cut shows a thin edge, and the wall behind it in its own color. */
  const layer = (name: string, [y0, y1]: readonly [number, number], color: number) => {
    const add = body(name, name)
    const [x, z, w] = [HALF.x, HALF.z, 0.0016]
    add(box(-x, x, y0, y0 + w, -z, z), 'plastic', color)
    add(box(-x, x, y1 - w, y1, -z, z), 'plastic', color)
    add(box(-x, x, y0 + w, y1 - w, -z, -z + w), 'plastic', color)
    add(box(-x, x, y0 + w, y1 - w, z - w, z), 'plastic', color)
    for (const [a, b] of [
      [-x, -x + w],
      [x - w, x],
    ] as const)
      add(box(a, b, y0 + w, y1 - w, -z + w, z - w), 'plastic', color)
  }

  // --- The cell, from the bottom to the top ---
  const stand = body('stand', 'stand')
  stand(box(-0.135, 0.135, 0, 0.008, -0.095, 0.095), 'rubber', COLORS.stand)
  for (const x of [-0.105, 0.105])
    for (const z of [-0.065, 0.065])
      stand(box(x - 0.008, x + 0.008, 0.008, 0.022, z - 0.008, z + 0.008), 'rubber', COLORS.stand)
  body('back-metal', 'back-metal')(
    box(-HALF.x, HALF.x, LAYERS.back[0], LAYERS.back[1], -HALF.z, HALF.z),
    'machined',
    COLORS.back,
  )
  layer('lower-layer', LAYERS.lower, COLORS.lower)
  layer('upper-layer', LAYERS.upper, COLORS.upper)
  body('coat', 'coat')(
    box(-HALF.x, HALF.x, LAYERS.coat[0], LAYERS.coat[1], -HALF.z, HALF.z),
    'plastic',
    COLORS.coat,
  )
  const lines = body('metal-lines', 'metal-lines')
  for (const x of FINGERS)
    lines(
      box(x - 0.0022, x + 0.0022, LAYERS.coat[1] - 0.0006, LAYERS.metal, -HALF.z + 0.004, HALF.z - 0.004),
      'paint',
      COLORS.silver,
    )
  lines(
    box(
      -HALF.x + 0.006,
      HALF.x - 0.004,
      LAYERS.coat[1] - 0.0004,
      LAYERS.metal + 0.0004,
      BUS - 0.005,
      BUS + 0.005,
    ),
    'paint',
    COLORS.silver,
  )

  // --- The border: fixed charges on both sides of it, just behind the cut ---
  const border = body('border', 'border')
  const signs = by(8, 12, 12)
  for (let i = 0; i < signs; i++) {
    const x = -0.106 + (0.212 * i) / (signs - 1)
    const z = -0.008
    border(
      box(x - 0.0033, x + 0.0033, BORDER - 0.0083, BORDER - 0.0065, z - 0.0008, z + 0.0008),
      'paint',
      COLORS.minus,
    )
    border(
      box(x - 0.0033, x + 0.0033, BORDER + 0.0065, BORDER + 0.0083, z - 0.0008, z + 0.0008),
      'paint',
      COLORS.plus,
    )
    border(
      box(x - 0.0009, x + 0.0009, BORDER + 0.0041, BORDER + 0.0107, z - 0.0008, z + 0.0009),
      'paint',
      COLORS.plus,
    )
  }

  // --- Wire and lamp ---
  const wire = body('wire', 'wire')
  const spots = (way: readonly Spot[]) => tube(smoothPath(way), 0.0019, by(16, 48, 80), by(6, 10, 16))
  wire(spots(WIRE_IN), 'brass', COLORS.wire)
  wire(spots(WIRE_OUT), 'brass', COLORS.wire)
  const lamp = body('lamp', 'lamp')
  const [lx, , lz] = LAMP
  const sides = by(10, 28, 44)
  lamp(new CylinderGeometry(0.0075, 0.0065, 0.013, sides).translate(lx, 0.1135, lz), 'brass', COLORS.brass)
  for (const side of [-1, 1])
    lamp(
      bar([lx + side * 0.004, 0.12, lz], [lx + side * 0.0055, 0.1295, lz], 0.0006, 0.0006, 6),
      'dark-steel',
      COLORS.back,
    )
  lamp(
    bar([lx - 0.0055, 0.1295, lz], [lx + 0.0055, 0.1295, lz], 0.0008, 0.0008, 6),
    'dark-steel',
    COLORS.back,
  )
  const bulb = body('lamp', 'bulb')
  bulb(
    new SphereGeometry(0.0155, by(12, 32, 48), by(8, 20, 32)).translate(lx, 0.1315, lz),
    'glass',
    COLORS.glass,
    {
      smooth: true,
    },
  )
  const glow = body('lamp', 'glow', true)
  glow(new SphereGeometry(0.0092, by(8, 20, 32), by(6, 14, 22)), 'spark', COLORS.electron, { smooth: true })

  // --- Light: waves with a tip that points down. The tip is at 0 ---
  const arrow = (part: string, name: string, color: number, waves: number) => {
    const add = body(part, name, true)
    const count = by(14, 40, 64)
    const way = Array.from({ length: count + 1 }, (_, i): Spot => {
      const t = i / count
      return [0.0042 * sin(t * waves * 2 * PI), 0.01 + 0.036 * t, 0]
    })
    add(tube(smoothPath(way), 0.0014, by(18, 60, 100), by(5, 9, 14)), 'paint', color)
    add(
      new ConeGeometry(0.0046, 0.0105, by(8, 18, 28)).rotateX(PI).translate(0, 0.00525, 0),
      'paint',
      color,
    )
  }
  SITES.forEach((_, i) => arrow('light', `light-${i}`, COLORS.light, 3))
  arrow('weak-light', 'weak-light', COLORS.weak, 1.5)

  // --- Electrons and the holes that they leave ---
  const ball = (): BufferGeometry => new SphereGeometry(0.0046, by(10, 20, 30), by(7, 14, 20))
  SITES.forEach((_, i) => {
    body('electrons', `electron-${i}`, true)(ball(), 'paint', COLORS.electron, { smooth: true })
    body('holes', `hole-${i}`, true)(
      new TorusGeometry(0.0054, 0.0013, by(6, 10, 16), by(14, 28, 44)),
      'paint',
      COLORS.hole,
      { smooth: true },
    )
  })

  const place = (at: readonly [number, number, number] | undefined): Pose =>
    at ? { position: new Vector3(...at) } : { ...HIDDEN, position: new Vector3(WEAK.x, 0.05, WEAK.z) }
  const pose = (phase: number): Record<string, Pose> => {
    const bright = Math.max(glowAt(phase), 1e-4)
    const poses: Record<string, Pose> = {
      'weak-light': place(weakAt(phase)),
      glow: { position: new Vector3(lx, 0.1305, lz), scale: new Vector3(bright, bright, bright) },
    }
    SITES.forEach((_, i) => {
      poses[`light-${i}`] = place(lightAt(phase, i))
      poses[`electron-${i}`] = place(electronAt(phase, i))
      poses[`hole-${i}`] = place(holeAt(phase, i))
    })
    return poses
  }
  return { bodies, pose, frames: by(200, 300, 300) }
}
