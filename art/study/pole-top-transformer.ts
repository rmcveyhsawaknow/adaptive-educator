// A transformer on a pole, with its fuse, its arrester, the ground wire and the wires to a house. The tank is cut through
// its middle. What runs where and when is in pole-top-transformer-motion.ts.
import { BoxGeometry, IcosahedronGeometry, Shape, TorusGeometry, Vector3 } from 'three'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, turned, vector, workshop, type Point } from './parts.ts'
import {
  ARRESTER,
  CORE,
  DEEP,
  dropAt,
  FRAMES,
  FUSE,
  HIGH,
  HOUSE,
  lengthOf,
  LINE,
  LOW,
  pointAt,
  POLE,
  rounded,
  RUN,
  stateAt,
  TANK,
  WAYS,
  WHEN,
  type Spot,
} from './pole-top-transformer-motion.ts'

const { PI, floor, min } = Math
const COLORS = {
  wood: 0x8a6a48,
  tank: 0x8d979f,
  cover: 0x79848d,
  porcelain: 0x7d4a33,
  gray: 0x9aa7ad,
  metal: 0xb9bfc4,
  bolt: 0x565d63,
  copper: 0xc27a45,
  high: 0xb5653a,
  low: 0xd79a55,
  core: 0x4a5157,
  oil: 0xe0b04a,
  wire: 0xaab0b5,
  black: 0x2c3034,
  tube: 0xb9ad92,
  soil: 0x7a5f43,
  grass: 0x6f8f4e,
  wall: 0xdfe3dc,
  trim: 0xf5f4ee,
  generator: 0xc23b2e,
  hot: 0xf07f1f,
  mild: 0x20b39a,
  surge: 0xf3d13a,
  field: 0x3f86e8,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body: start, extruded, lathe, bar, tube, block } = workshop(tier)
  /** On the low tier, a body has one surface only, the one of its first piece. That saves draw calls. */
  const body = (...named: Parameters<typeof start>): ReturnType<typeof start> => {
    const add = start(...named)
    let only: Parameters<typeof add>[1] | undefined
    return (geometry, surface, color, more) =>
      add(geometry, tier === 'low' ? (only ??= surface) : surface, color, more)
  }
  const ROUND = by(16, 44, 72)
  const SMALL = by(6, 14, 22)
  /** An upright turned solid. Its outline is a list of radius and height, and closes itself. */
  const upright = (x: number, z: number, outline: readonly (readonly [number, number])[], sides = ROUND) =>
    lathe([...outline, outline[0]!], sides).translate(x, 0, z)
  /** Porcelain with sheds, the wide rings that keep rain from making one wet way. */
  const sheds = (
    x: number,
    z: number,
    low: number,
    high: number,
    rings: number,
    core: number,
    wide: number,
    sides = ROUND,
  ) => {
    const step = (high - low) / rings
    const outline: [number, number][] = [[0, low], [core, low]] // prettier-ignore
    for (let i = 0; i < rings; i++) {
      const y = low + i * step
      outline.push([core, y + step * 0.2], [wide, y + step * 0.35], [wide, y + step * 0.5], [core, y + step * 0.85]) // prettier-ignore
    }
    outline.push([core, high], [0, high])
    return lathe(outline, sides).translate(x, 0, z)
  }
  const wire = (points: readonly Point[], r: number, along = by(10, 28, 44)) =>
    tube(smoothPath(points), r, along, by(4, 8, 12))

  // --- Pole, soil and the ground wire ---
  body('pole')(bar([POLE.x, DEEP + 0.012, 0], [POLE.x, POLE.top, 0], POLE.r * 1.06, POLE.r * 0.94, ROUND), 'wood', COLORS.wood) // prettier-ignore
  const soil = body('soil')
  const [left, right] = [-0.42, 0.53]
  const edge = [POLE.x - POLE.r * 1.07, POLE.x + POLE.r * 1.07] as const
  const deep = 0.24
  /** The soil lies behind the cut, so that the pole and the ground rod can be seen. */
  soil(new BoxGeometry(right - left, 0.15, deep / 2 - 0.046).translate((left + right) / 2, -0.075, -deep / 4 - 0.023), 'wood', COLORS.soil) // prettier-ignore
  soil(new BoxGeometry(right - left, 0.004, deep / 2 - 0.046).translate((left + right) / 2, 0.0022, -deep / 4 - 0.023), 'wood', COLORS.grass) // prettier-ignore
  const front = body('soil', 'soil-front')
  for (const [from, to] of [
    [left, edge[0] - 0.002],
    [RUN.x + 0.02, right],
  ] as const) {
    front(new BoxGeometry(to - from, 0.15, 0.06).translate((from + to) / 2, -0.075, -0.0155), 'wood', COLORS.soil) // prettier-ignore
    front(new BoxGeometry(to - from, 0.004, 0.06).translate((from + to) / 2, 0.0022, -0.0155), 'wood', COLORS.grass) // prettier-ignore
  }
  const ground = body('ground-wire')
  ground(bar([RUN.x, -0.02, RUN.z], [RUN.x, 0.29, RUN.z], 0.0026, 0.0026, SMALL), 'brass', COLORS.copper)
  ground(wire([[RUN.x, 0.285, RUN.z], [RUN.x + 0.02, 0.296, RUN.z + 0.004], [TANK.x - TANK.r + 0.004, 0.3, 0.02]], 0.0026), 'brass', COLORS.copper) // prettier-ignore
  ground(bar([RUN.x, DEEP, RUN.z], [RUN.x, -0.018, RUN.z], 0.005, 0.005, SMALL), 'brass', COLORS.copper)

  // --- The line on its insulator, and the neutral wire lower down ---
  const insulator = body('insulator')
  insulator(sheds(POLE.x, 0, POLE.top + 0.0003, 0.99, 2, 0.013, 0.026), 'ceramic', COLORS.gray)
  const line = body('line')
  line(bar([LINE.from, LINE.y, 0], [LINE.to, LINE.y, 0], 0.006, 0.006, SMALL), 'machined', COLORS.wire)
  line(wire([[FUSE.x, LINE.y - 0.004, 0], [FUSE.x - 0.004, 0.94, 0.002], [FUSE.x, FUSE.clip + 0.012, 0]], 0.0028), 'machined', COLORS.wire) // prettier-ignore
  const neutral = body('neutral')
  const back = -POLE.r - 0.012
  neutral(
    bar([LINE.from, 0.215, back], [LINE.to, 0.215, back], 0.005, 0.005, SMALL),
    'machined',
    COLORS.wire,
  )
  neutral(bar([POLE.x, 0.215, -POLE.r + 0.004], [POLE.x, 0.215, back - 0.004], 0.011, 0.011, SMALL), 'machined', COLORS.bolt) // prettier-ignore
  neutral(wire([[RUN.x, 0.2, RUN.z], [RUN.x + 0.008, 0.207, -0.02], [RUN.x + 0.004, 0.215, back]], 0.0024), 'machined', COLORS.wire) // prettier-ignore

  // --- Cutout: a body of porcelain, two arms, and the tube with the fuse ---
  const cutout = body('cutout')
  const cz = -0.034
  cutout(sheds(FUSE.x, cz, FUSE.hinge - 0.004, FUSE.clip + 0.006, 4, 0.01, 0.019, by(10, 30, 48)), 'ceramic', COLORS.gray) // prettier-ignore
  cutout(bar([POLE.x + POLE.r * 0.9, 0.812, cz], [FUSE.x - 0.009, 0.812, cz], 0.006, 0.006, SMALL), 'machined', COLORS.bolt) // prettier-ignore
  cutout(block(0.014, 0.006, 0.062, 0.001).translate(FUSE.x, FUSE.clip + 0.0095, cz + 0.027), 'machined', COLORS.metal) // prettier-ignore
  cutout(block(0.014, 0.006, 0.05, 0.001).translate(FUSE.x, FUSE.hinge - 0.0095, cz + 0.021), 'machined', COLORS.metal) // prettier-ignore
  const fuse = body('fuse')
  const long = FUSE.clip - FUSE.hinge
  fuse(bar([0, 0.006, 0], [0, long - 0.006, 0], 0.0062, 0.0062, SMALL), 'plastic', COLORS.tube)
  fuse(bar([0, long - 0.0055, 0], [0, long + 0.0025, 0], 0.0075, 0.0075, SMALL), 'machined', COLORS.metal)
  fuse(bar([-0.007, 0, 0], [0.007, 0, 0], 0.0055, 0.0055, SMALL), 'machined', COLORS.metal)
  fuse(new TorusGeometry(0.0065, 0.0016, by(4, 7, 10), by(10, 20, 30)).rotateY(PI / 2).translate(0, long - 0.012, 0.0135), 'machined', COLORS.metal) // prettier-ignore

  // --- Tank: closed solids with thin walls, and lugs that hang on the pole ---
  const tank = body('tank')
  const { x: tx, r, floor: low, top } = TANK
  const WALL = 0.004
  tank(upright(tx, 0, [[0, low - 0.006], [r, low - 0.006], [r, top], [r - WALL, top], [r - WALL, low], [0, low]]), 'paint', COLORS.tank) // prettier-ignore
  const cover = body('cover')
  cover(upright(tx, 0, [[0, top + 0.0003], [r + 0.006, top + 0.0003], [r + 0.006, top + 0.007], [r - 0.01, top + 0.013], [0, top + 0.018]]), 'paint', COLORS.cover) // prettier-ignore
  const hanger = body('hanger')
  for (const y of [0.33, 0.53]) {
    hanger(block(tx - r - (POLE.x + POLE.r) + 0.002, 0.02, 0.03, 0.002).translate((tx - r + POLE.x + POLE.r) / 2, y, -0.03), 'machined', COLORS.bolt) // prettier-ignore
    hanger(bar([POLE.x - POLE.r - 0.01, y, 0], [POLE.x + POLE.r + 0.006, y, 0], 0.005, 0.005, SMALL), 'machined', COLORS.bolt) // prettier-ignore
  }

  // --- Bushings and arrester ---
  const high = body('high-bushing')
  high(sheds(HIGH.x, HIGH.z, top + 0.0185, HIGH.y, 4, 0.013, 0.025), 'ceramic', COLORS.porcelain)
  high(bar([HIGH.x, HIGH.y + 0.0003, HIGH.z], [HIGH.x, HIGH.y + 0.022, HIGH.z], 0.0055, 0.0055, SMALL), 'machined', COLORS.metal) // prettier-ignore
  high(wire([[FUSE.x, FUSE.hinge - 0.0125, 0], [FUSE.x + 0.012, 0.715, 0.002], [0.01, 0.712, -0.016], [HIGH.x, HIGH.y + 0.02, HIGH.z]], 0.0028), 'machined', COLORS.wire) // prettier-ignore
  const arrester = body('arrester')
  arrester(sheds(ARRESTER.x, ARRESTER.z, ARRESTER.low + 0.004, ARRESTER.top, 4, 0.009, 0.019), 'rubber', COLORS.black) // prettier-ignore
  arrester(bar([ARRESTER.x, ARRESTER.top + 0.0003, ARRESTER.z], [ARRESTER.x, ARRESTER.top + 0.012, ARRESTER.z], 0.004, 0.004, SMALL), 'machined', COLORS.metal) // prettier-ignore
  arrester(wire([[HIGH.x, HIGH.y + 0.018, HIGH.z], [0.112, 0.728, HIGH.z], [ARRESTER.x, ARRESTER.top + 0.01, ARRESTER.z]], 0.0024, by(6, 16, 26)), 'machined', COLORS.wire) // prettier-ignore
  const lows = body('low-bushings')
  const wires = body('service-wires')
  LOW.z.forEach((z, i) => {
    const inner = tx + Math.sqrt(r * r - z * z)
    lows(
      bar([inner - 0.001, LOW.y, z], [LOW.x, LOW.y, z], 0.011, 0.009, SMALL),
      'ceramic',
      COLORS.porcelain,
    )
    lows(bar([LOW.x + 0.0003, LOW.y, z], [LOW.x + 0.012, LOW.y, z], 0.0045, 0.0045, SMALL), 'machined', COLORS.metal) // prettier-ignore
    const near = (i - 1) * 0.0085
    wires(wire([[LOW.x + 0.009, LOW.y, z], [LOW.x + 0.035, 0.487, z * 0.6], [0.3, 0.468 - (i === 1 ? 0.007 : 0), near], [HOUSE.x + 0.004, HOUSE.y - (i === 1 ? 0.007 : 0), near]], 0.0038), i === 1 ? 'machined' : 'rubber', i === 1 && tier !== 'low' ? COLORS.wire : COLORS.black) // prettier-ignore
  })

  // --- Core and coils, whole. The cut opens them. ---
  const { y: cy, leg, window: win, high: ch, thick } = CORE
  const core = body('core')
  const [wide, tall] = [win + leg, ch + leg * 1.6]
  const frame = new Shape()
  frame.moveTo(-wide, -tall)
  for (const [x, y] of [[wide, -tall], [wide, tall], [-wide, tall]] as const) frame.lineTo(x, y) // prettier-ignore
  frame.closePath()
  for (const side of [-1, 1]) {
    const hole = new Shape()
    const [a, b] = [side * leg, side * win]
    hole.moveTo(a, -ch)
    for (const [x, y] of [[b, -ch], [b, ch], [a, ch]] as const) hole.lineTo(x, y) // prettier-ignore
    hole.closePath()
    frame.holes.push(hole)
  }
  const sheets = by(4, 7, 9)
  for (let i = 0; i < sheets; i++)
    core(extruded(frame, thick / sheets - 0.0006).translate(tx, cy, (i - (sheets - 1) / 2) * (thick / sheets)), 'dark-steel', COLORS.core) // prettier-ignore
  /** A coil in cross-section shows its turns, because its outline is a row of small bumps. */
  const coil = (part: string, inner: number, outer: number, turns: number, color: number) => {
    const made = body(part)
    const half = ch - 0.006
    const step = (2 * half) / turns
    const outline: [number, number][] = [[inner, cy - half]]
    for (let i = 0; i < turns; i++) {
      const y = cy - half + i * step
      outline.push([outer - 0.0012, y + step * 0.08], [outer, y + step * 0.3], [outer, y + step * 0.7], [outer - 0.0012, y + step * 0.92]) // prettier-ignore
    }
    outline.push([inner, cy + half])
    made(upright(tx, 0, outline), 'brass', color)
    return made
  }
  const lowCoil = coil('low-coil', 0.0242, 0.0335, by(6, 8, 8), COLORS.low)
  const highCoil = coil('high-coil', 0.0352, 0.0525, by(9, 22, 26), COLORS.high)
  highCoil(wire([[HIGH.x, top - 0.002, HIGH.z], [HIGH.x + 0.01, 0.53, -0.036], [HIGH.x + 0.02, cy + ch - 0.008, -0.04]], 0.0022, by(6, 14, 20)), 'brass', COLORS.high) // prettier-ignore
  for (const i of [0, 2])
    lowCoil(wire([[tx + 0.012, cy + ch - 0.008, (i - 1) * 0.0262], [tx + 0.03, 0.496, (i - 1) * 0.036], [tx + Math.sqrt(r * r - 0.0016) - 0.004, LOW.y, LOW.z[i]!]], 0.0034, by(6, 14, 20)), 'brass', COLORS.low) // prettier-ignore

  // --- Oil, as two halves with a face at the cut ---
  const oil = body('oil', 'oil', true)
  for (const turn of [0, PI]) {
    const half = new Shape()
    half.absarc(0, 0, r - WALL - 0.0006, 0, PI, false)
    half.closePath()
    oil(extruded(half, 0.245, 0, ROUND / 2).rotateX(-PI / 2).translate(0, low + 0.1231, -0.0002).rotateY(turn).translate(tx, 0, 0), 'glass', COLORS.oil) // prettier-ignore
  }

  // --- Lines of the magnetic field in the core, as balls that go around both windows ---
  const rings: Spot[][] = [-1, 1].map((side) => {
    const [a, b] = [side * leg * 0.35, side * (win + leg * 0.5)]
    const h = ch + leg * 0.7
    const z = thick / 2 + 0.003
    return [[tx + a, cy - h, z], [tx + a, cy + h, z], [tx + b, cy + h, z], [tx + b, cy - h, z], [tx + a, cy - h, z]] // prettier-ignore
  })

  // --- House wall with its meter, and a generator ---
  const house = body('house')
  house(new BoxGeometry(0.03, 0.52, 0.1).translate(HOUSE.x + 0.034, 0.2643, 0.008), 'plastic', COLORS.wall)
  for (let i = 0; i < by(5, 9, 9); i++)
    house(new BoxGeometry(0.003, 0.004, 0.1).translate(HOUSE.x + 0.0175, 0.04 + (i * 0.47) / by(4, 8, 8), 0.008), 'plastic', COLORS.trim) // prettier-ignore
  house(bar([HOUSE.x + 0.006, 0.3, 0], [HOUSE.x + 0.006, HOUSE.y + 0.014, 0], 0.011, 0.011, SMALL), 'plastic', COLORS.gray) // prettier-ignore
  house(block(0.022, 0.07, 0.05, 0.002).translate(HOUSE.x + 0.008, 0.268, 0), 'plastic', COLORS.gray)
  house(bar([HOUSE.x - 0.003, 0.274, 0], [HOUSE.x - 0.016, 0.274, 0], 0.017, 0.015, SMALL), 'plastic', COLORS.trim) // prettier-ignore
  const generator = body('generator')
  const gx = 0.345
  generator(block(0.075, 0.042, 0.05, 0.004), 'paint', COLORS.generator)
  generator(bar([-0.045, 0, 0], [0.045, 0, 0], 0.017, 0.017, SMALL), 'paint', COLORS.black)
  for (const [x, z] of [
    [-0.045, -0.03],
    [0.045, -0.03],
    [-0.045, 0.03],
    [0.045, 0.03],
  ] as const)
    // prettier-ignore
    generator(bar([x, -0.034, z], [x, 0.036, z], 0.0035, 0.0035, SMALL), 'paint', COLORS.black)
  for (const z of [-0.03, 0.03]) generator(bar([-0.045, 0.036, z], [0.045, 0.036, z], 0.0035, 0.0035, SMALL), 'paint', COLORS.black) // prettier-ignore
  generator(wire([[0.037, 0.005, 0.01], [0.07, -0.016, 0.012], [0.092, 0.06, 0.006], [HOUSE.x + 0.008 - gx, 0.19, 0]], 0.003), 'paint', COLORS.black) // prettier-ignore

  // --- What runs in the wires, drawn as balls. In a chain, every ball moves on to the place of the next. ---
  const flow = (
    part: string,
    name: string,
    ways: readonly (readonly Spot[])[],
    color: number,
    laps: number,
    pitch = 0.03,
    size = 0.0085,
  ) => {
    const made = body(part, name, true)
    const all = ways.map((way) => {
      const smooth = rounded(way, 0.012, by(3, 4, 6))
      const full = lengthOf(smooth)
      const count = floor(full / (pitch * by(1.7, 1, 1)))
      return Array.from({ length: count + 1 }, (_, i) => vector(pointAt(smooth, min((i * full) / count, full - 1e-6)))) // prettier-ignore
    })
    for (const spots of all)
      for (const spot of spots.slice(0, -1))
        made(new IcosahedronGeometry(size, by(0, 1, 2)).translate(...spot.toArray()), 'plastic', color, { smooth: tier !== 'low' }) // prettier-ignore
    if (!laps) return
    const one: Body = bodies.at(-1)!
    one.laps = laps
    one.morphs = [
      (point) => {
        let [best, step] = [Infinity, new Vector3()]
        for (const spots of all)
          for (let i = 0; i + 1 < spots.length; i++) {
            const far = point.distanceTo(spots[i]!)
            if (far < best) [best, step] = [far, spots[i + 1]!.clone().sub(spots[i]!)]
          }
        return point.clone().add(step)
      },
    ]
  }
  flow('power', 'flow-line', WAYS.line, COLORS.hot, 60, 0.046)
  flow('power', 'flow-high', WAYS.high, COLORS.hot, 60)
  flow('power', 'flow-low', WAYS.low, COLORS.mild, 60)
  flow('power', 'surge', WAYS.surge, COLORS.surge, 90, 0.026, 0.0095)
  flow('power', 'back-low', WAYS.backLow, COLORS.mild, 60)
  flow('power', 'back-high', WAYS.backHigh, COLORS.hot, 60)
  flow('power', 'back-line', WAYS.backLine, COLORS.hot, 60, 0.046)
  flow('power', 'waiting', WAYS.waiting, COLORS.hot, 0)
  flow('field', 'field', rings, COLORS.field, 60, 0.02, 0.0048)

  const pose = (phase: number): Record<string, Pose> => {
    const state = stateAt(phase)
    const seen = (on: boolean): Pose => ({ ...(on ? {} : HIDDEN), morphs: [0] })
    const on = state !== 'open'
    return {
      fuse: {
        position: new Vector3(FUSE.x, FUSE.hinge, FUSE.z),
        rotation: turned('x', dropAt(phase) * 0.86 * PI),
      },
      generator:
        state === 'backfeed'
          ? { position: new Vector3(gx, 0.0385, 0) }
          : { ...HIDDEN, position: new Vector3(gx, 0.0385, 0) },
      'flow-line': seen(state === 'normal' || state === 'open'),
      waiting: state === 'open' ? {} : HIDDEN,
      'flow-high': seen(state === 'normal'),
      'flow-low': seen(state === 'normal'),
      surge: seen(state === 'surge'),
      'back-low': seen(state === 'backfeed'),
      'back-high': seen(state === 'backfeed'),
      'back-line': seen(state === 'backfeed'),
      field: seen(on && state !== 'surge'),
    }
  }
  return { bodies, pose, frames: FRAMES, jumps: Object.values(WHEN) }
}
