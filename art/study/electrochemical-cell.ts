// A cell of zinc and copper: two beakers, a salt bridge, two wires and a voltmeter.
// The cut takes away the front half of the beakers, the solutions and the bridge.
import { CylinderGeometry, SphereGeometry, Vector3 } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, turned, workshop, type Point } from './parts.ts'
import {
  bridgeAt,
  copperAt,
  electronAt,
  ELECTRONS,
  ionAt,
  NEEDLE,
  needleAt,
  zincAt,
} from './electrochemical-cell-motion.ts'

const { PI, cos, sin } = Math
const COLORS = {
  glass: 0xdfeef2,
  clear: 0xe6eeee,
  blue: 0x4f9fdc,
  gel: 0xf0e6c4,
  zinc: 0xc9d1d6,
  copper: 0xc26a3c,
  fresh: 0xf09a62,
  board: 0x5a4a3c,
  dark: 0x2c3236,
  face: 0xf6f3ea,
  red: 0xc0392b,
  electron: 0xffd23f,
  zincIon: 0x5d6b78,
  copperIon: 0x1f6fc0,
  minus: 0xe0762f,
  plus: 0x8a4fb0,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, lathe, bar, tube, block } = workshop(tier)
  const cylinder = (r: number, h: number, sides = by(16, 32, 52)) => new CylinderGeometry(r, r, h, sides)
  const ball = (r: number) => new SphereGeometry(r, by(10, 18, 28), by(8, 14, 20))
  const BOARD = 0.012
  /** The middle of each beaker, of each strip and of each leg of the bridge */
  const [CUP, STRIP, LEG] = [0.06, 0.074, 0.04]
  const FLOOR = BOARD + 0.0026
  const [LEVEL, RIM] = [FLOOR + 0.052, BOARD + 0.076]
  const [LOW, TOP] = [FLOOR + 0.007, 0.115]

  body('board')(
    block(0.235, BOARD - 0.0002, 0.13, 0.003).translate(0, BOARD / 2, -0.012),
    'paint',
    COLORS.board,
  )

  // --- Beakers and solutions ---
  const [IN, OUT] = [0.0345, 0.0362]
  for (const side of [-1, 1]) {
    body('beakers', 'beakers')(
      lathe([
        [0, BOARD + 0.0002],
        [OUT - 0.002, BOARD + 0.0002],
        [OUT, BOARD + 0.0022],
        [OUT, RIM - 0.002],
        [OUT + 0.0013, RIM],
        [IN + 0.0006, RIM],
        [IN, RIM - 0.002],
        [IN, FLOOR],
        [0, FLOOR],
      ]).translate(side * CUP, 0, 0),
      'glass',
      COLORS.glass,
    )
    body(side < 0 ? 'zinc-solution' : 'copper-solution')(
      lathe([
        [0, FLOOR + 0.0002],
        [IN - 0.0004, FLOOR + 0.0002],
        [IN - 0.0004, LEVEL],
        [0, LEVEL],
      ]).translate(side * CUP, 0, 0),
      'oil',
      side < 0 ? COLORS.clear : COLORS.blue,
    )
  }

  // --- Strips. The part below the liquid is a body of its own, because it changes. ---
  const [WIDE, THICK] = [0.018, 0.0036]
  const under = LEVEL - LOW
  const strip = (name: string, x: number, color: number) => {
    const upper = body(name)
    upper(block(WIDE, TOP - LEVEL, THICK, 0.0004).translate(x, (TOP + LEVEL) / 2, 0), 'machined', color)
    return upper
  }
  strip('zinc-strip', -STRIP, COLORS.zinc)
  body('zinc-strip', 'zinc-below')(block(WIDE, under, THICK, 0.0003), 'machined', COLORS.zinc)
  strip('copper-strip', STRIP, COLORS.copper)(
    block(WIDE, under, THICK, 0.0004).translate(STRIP, LOW + under / 2, 0),
    'machined',
    COLORS.copper,
  )
  body('new-copper')(block(WIDE, under * 0.94, THICK, 0.0004), 'paint', COLORS.fresh)

  // --- Salt bridge: a bent glass tube with a gel ---
  const [FOOT, SHOULDER] = [FLOOR + 0.02, 0.1]
  const arch: Point[] = [
    [-LEG, FOOT, 0],
    [-LEG, 0.07, 0],
    ...Array.from({ length: 9 }, (_, i): Point => {
      const angle = PI - (i / 8) * PI
      return [LEG * cos(angle), SHOULDER + 0.028 * sin(angle), 0]
    }),
    [LEG, 0.07, 0],
    [LEG, FOOT, 0],
  ]
  const path = smoothPath(arch)
  body('bridge-tube')(tube(path, 0.0062), 'glass', COLORS.glass)
  body('bridge-gel')(tube(path, 0.0049), 'oil', COLORS.gel)

  // --- Voltmeter on a post, with a needle ---
  const [METER, FRONT] = [0.215, -0.012]
  const meter = body('voltmeter')
  meter(bar([0, BOARD, -0.045], [0, METER - 0.03, -0.045], 0.004), 'machined', COLORS.dark)
  meter(block(0.092, 0.07, 0.036, 0.005).translate(0, METER, FRONT - 0.019), 'plastic', COLORS.dark)
  meter(block(0.076, 0.05, 0.001, 0.0004).translate(0, METER + 0.002, FRONT - 0.0004), 'paint', COLORS.face)
  const PIVOT = METER - 0.016
  for (let i = 0; i <= 6; i++) {
    const angle = PI / 4 - (i / 6) * (PI / 2)
    const [x, y] = [-sin(angle), cos(angle)]
    meter(
      bar(
        [x * 0.031, PIVOT + y * 0.031, FRONT + 0.0004],
        [x * 0.036, PIVOT + y * 0.036, FRONT + 0.0004],
        0.0006,
      ),
      'paint',
      COLORS.dark,
    )
  }
  const needle = body('voltmeter', 'needle')
  needle(bar([0, 0, 0], [0, 0.031, 0], 0.0008), 'paint', COLORS.red)
  needle(cylinder(0.003, 0.002).rotateX(PI / 2), 'paint', COLORS.dark)

  // --- Wires with clips, from the strips into the sides of the meter ---
  const wires = body('wires')
  const wireOf = (side: number): Point[] => [
    [side * STRIP, TOP + 0.006, 0],
    [side * (STRIP + 0.004), TOP + 0.03, 0],
    [side * (STRIP + 0.002), 0.175, -0.008],
    [side * 0.064, 0.206, -0.022],
    [side * 0.045, METER, -0.03],
  ]
  for (const side of [-1, 1]) {
    wires(tube(smoothPath(wireOf(side)), 0.0017), 'rubber', side < 0 ? COLORS.dark : COLORS.red)
    wires(
      block(0.009, 0.02, 0.0085, 0.0015).translate(side * STRIP, TOP, 0),
      'plastic',
      side < 0 ? COLORS.dark : COLORS.red,
    )
  }

  // --- What moves ---
  const many = (part: string, count: number, r: number, color: number) =>
    Array.from({ length: count }, (_, i) => {
      body(part, `${part}-${i}`)(ball(r), 'spark', color, { smooth: true })
      return `${part}-${i}`
    })
  const electrons = many('electrons', ELECTRONS, 0.0038, COLORS.electron)
  const zincIons = many('zinc-ions', 2, 0.0044, COLORS.zincIon)
  const copperIons = many('copper-ions', 2, 0.0044, COLORS.copperIon)
  const minus = many('negative-ions', 2, 0.0044, COLORS.minus)
  const plus = many('positive-ions', 2, 0.0044, COLORS.plus)

  const left = smoothPath(wireOf(-1))
  const right = smoothPath([...wireOf(1)].reverse())
  /** Along the front of the left wire, behind the meter, and along the front of the right wire */
  const onWire = (way: number) => {
    const point =
      way < 0.45
        ? left.getPointAt(way / 0.45)
        : way > 0.55
          ? right.getPointAt((way - 0.55) / 0.45)
          : undefined
    return point?.add(new Vector3(0, 0, 0.001))
  }
  /** From the middle of the arch down one leg and out into the liquid */
  const inBridge = (way: number, side: number) => {
    if (way > 0.85) return new Vector3(side * LEG, FOOT - ((way - 0.85) / 0.15) * 0.009, 0)
    const half = 0.5 + (way / 0.85) * 0.5
    const point = path.getPointAt(half)
    return new Vector3(side * point.x, point.y, 0)
  }
  /** Ions fade in and out at the ends of their way */
  const grown = (way: number) => {
    const size = Math.min(1, way / 0.12, (1 - way) / 0.12)
    return new Vector3(size, size, size)
  }
  const at = (position: Vector3 | undefined, way = 0.5): Pose =>
    position && way > 0.002 && way < 0.998 ? { position, scale: grown(way) } : HIDDEN

  const pose = (phase: number) => {
    const lift = new Vector3(0, bridgeAt(phase), 0)
    const poses: Record<string, Pose> = {
      'bridge-tube': { position: lift },
      'bridge-gel': { position: lift },
      'zinc-below': {
        position: new Vector3(-STRIP, LOW + under / 2, 0),
        scale: new Vector3(0.45 + 0.55 * zincAt(phase), 1, zincAt(phase)),
      },
      'new-copper': {
        position: new Vector3(STRIP, LOW + (under * 0.94) / 2 - 0.0005, 0),
        scale: new Vector3(0.7 + 0.3 * copperAt(phase), 1, copperAt(phase)),
      },
      needle: {
        position: new Vector3(0, PIVOT, FRONT + 0.0014),
        rotation: turned('z', NEEDLE.rest + (NEEDLE.reading - NEEDLE.rest) * needleAt(phase)),
      },
    }
    electrons.forEach((name, i) => {
      const way = electronAt(phase, i)
      poses[name] = way === undefined ? HIDDEN : at(onWire(way), way)
    })
    const ions = (names: string[], where: (way: number, i: number) => Vector3) =>
      names.forEach((name, i) => {
        const way = ionAt(phase, i)
        poses[name] = way === undefined ? HIDDEN : at(where(way, i), way)
      })
    const edge = STRIP - WIDE / 2
    ions(zincIons, (way, i) => new Vector3(-edge + way * 0.013, FLOOR + 0.016 + i * 0.016, 0))
    ions(copperIons, (way, i) => new Vector3(edge - (1 - way) * 0.013, FLOOR + 0.016 + i * 0.016, 0))
    ions(minus, (way) => inBridge(way, -1))
    ions(plus, (way) => inBridge(way, 1))
    return poses
  }
  return { bodies, pose, frames: by(120, 160, 260) }
}
