// A cell of zinc and copper: two beakers, a salt bridge, two wires and a voltmeter.
// The cut takes away the front half of the beakers, the solutions and the bridge.
import { CylinderGeometry, SphereGeometry, Vector3 } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { smoothPath, turned, workshop, type Point } from './parts.ts'
import {
  bridgeAt,
  copperAt,
  electronAt,
  ELECTRONS,
  ionAt,
  NEEDLE,
  needleAt,
  sizeAt,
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
  const sphere = (r: number) => new SphereGeometry(r, by(10, 18, 28), by(8, 14, 20))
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
      body(part, `${part}-${i}`)(sphere(r), 'spark', color, { smooth: true })
      return `${part}-${i}`
    })
  const electrons = many('electrons', ELECTRONS, 0.0038, COLORS.electron)
  const zincIons = many('zinc-ions', 2, 0.0044, COLORS.zincIon)
  const copperIons = many('copper-ions', 2, 0.0044, COLORS.copperIon)
  const minus = many('negative-ions', 2, 0.0044, COLORS.minus)
  const plus = many('positive-ions', 2, 0.0044, COLORS.plus)

  const left = smoothPath(wireOf(-1))
  const right = smoothPath([...wireOf(1)].reverse())
  const [into, outOf] = [left.getPointAt(1), right.getPointAt(0)]
  /** Along the left wire, straight through the case of the meter, and along the right wire */
  const onWire = (way: number) =>
    way < 0.38
      ? left.getPointAt(way / 0.38)
      : way > 0.62
        ? right.getPointAt((way - 0.62) / 0.38)
        : into.clone().lerp(outOf, (way - 0.38) / 0.24)
  /** From the middle of the arch down one leg and out into the liquid */
  const inBridge = (way: number, side: number) => {
    if (way > 0.75) return new Vector3(side * LEG, FOOT - ((way - 0.75) / 0.25) * 0.015, 0)
    const point = path.getPointAt(0.5 + (way / 0.75) * 0.5)
    return new Vector3(side * point.x, point.y, 0)
  }
  const ball = (position: Vector3, size: number): Pose => ({
    position,
    scale: new Vector3(1, 1, 1).multiplyScalar(Math.max(size, 1e-5)),
  })

  /** The strip of zinc gets narrower, too */
  const narrow = (phase: number) => 0.45 + 0.55 * zincAt(phase)
  const pose = (phase: number) => {
    const lift = new Vector3(0, bridgeAt(phase), 0)
    const poses: Record<string, Pose> = {
      'bridge-tube': { position: lift },
      'bridge-gel': { position: lift },
      'zinc-below': {
        position: new Vector3(-STRIP, LOW + under / 2, 0),
        scale: new Vector3(narrow(phase), 1, zincAt(phase)),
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
      poses[name] = ball(onWire(way), sizeAt(phase, way))
    })
    const ions = (names: string[], where: (way: number, i: number) => Vector3) =>
      names.forEach((name, i) => {
        const way = ionAt(phase, i)
        poses[name] = ball(where(way, i), sizeAt(phase, way))
      })
    const height = (i: number) => FLOOR + 0.016 + i * 0.016
    const thin = STRIP - (WIDE / 2) * narrow(phase)
    ions(zincIons, (way, i) => new Vector3(-thin + way * 0.014, height(i), 0))
    ions(copperIons, (way, i) => new Vector3(STRIP - WIDE / 2 - (1 - way) * 0.014, height(i), 0))
    // An ion rides with the bridge as long as it is in the tube
    const riding = (way: number) => lift.clone().multiplyScalar(Math.min(1, (1 - way) / 0.25))
    ions(minus, (way) => inBridge(way, -1).add(riding(way)))
    ions(plus, (way) => inBridge(way, 1).add(riding(way)))
    return poses
  }
  return { bodies, pose, frames: by(120, 160, 260) }
}
