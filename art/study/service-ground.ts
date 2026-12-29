// One circuit from the transformer on the pole through the panel of a house to a machine, with the green wire, the strap
// and the rods in the earth. It is a plan made solid: the distances are not real. The cut takes away the front half.
// The ways of the current are in service-ground-motion.ts.
import {
  BoxGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  OctahedronGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, turned, workshop } from './parts.ts'
import {
  BACK,
  BREAKER,
  CASE,
  COIL,
  EARTH,
  flowAt,
  FRAMES,
  GREEN,
  GROUND,
  hasStrap,
  HOT,
  isCaseLive,
  isClosed,
  isLoose,
  JUMPS,
  lengthOf,
  LINE,
  LOOSE,
  MOTOR,
  NEUTRAL,
  PANEL,
  pointAt,
  POLE,
  ROD,
  rounded,
  SCREW,
  STRAP,
  SUPPLY,
  TO_MOTOR,
  TOUCH,
  WAYS,
  type Spot,
  type Way,
} from './service-ground-motion.ts'

const { PI, floor, min } = Math
/** Meters for one unit. */
const S = 0.0105
/** The middle of the model stands at 0. */
const [MX, MY] = [32, 0]
const COLORS = {
  pole: 0x8a6a4a,
  can: 0x7f8b92,
  coil: 0xc97b4a,
  core: 0x4a5258,
  hot: 0x23262a,
  neutral: 0xd6d5cc,
  green: 0x2e8b57,
  copper: 0xc97b4a,
  box: 0x9aa1a7,
  breaker: 0x3d444b,
  handle: 0xe8e8e4,
  bar: 0xd4d8db,
  groundBar: 0xc9a13e,
  conduit: 0xb9c0c5,
  case: 0x5f87a8,
  motor: 0x59646d,
  earth: 0x8b6f52,
  wall: 0xd9cdb8,
  dot: 0xffc41f,
  live: 0xff3b2f,
}
type Range = readonly [number, number]

export function build(tier: Tier): StudySource {
  const { by, bodies, body, bar, tube, lathe } = workshop(tier)
  const round = by(10, 20, 32)
  const place = (geometry: BufferGeometry) => geometry.translate(-MX, -MY, 0).scale(S, S, S)
  const part = (id: string, name = id, unshaded = false) => {
    const add = body(id, name, unshaded)
    return (geometry: BufferGeometry, color: number, surface: Surface = 'paint') =>
      add(place(geometry), surface, color)
  }
  type Add = ReturnType<typeof part>
  const box = (x: Range, y: Range, z: Range) =>
    new BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]).translate(
      (x[0] + x[1]) / 2,
      (y[0] + y[1]) / 2,
      (z[0] + z[1]) / 2,
    )
  const wire = (add: Add, line: readonly Spot[], radius: number, color: number, surface: Surface) => {
    const spots = rounded(line, 0.8, by(2, 4, 6))
    for (let i = 0; i + 1 < spots.length; i++)
      add(bar(spots[i]!, spots[i + 1]!, radius, radius, by(6, 10, 16)), color, surface)
    for (const spot of spots.slice(1, -1))
      add(new IcosahedronGeometry(radius, by(0, 1, 2)).translate(...spot), color, surface)
  }
  /** A closed box of thin steel, whose front comes off with the cut. */
  const housing = (add: Add, x: Range, y: Range, z: number, color: number) => {
    const t = 0.35
    add(box(x, y, [-z, -z + t]), color)
    add(box(x, y, [z - t, z]), color)
    const inside: Range = [-z + t + 0.02, z - t - 0.02]
    add(box([x[0], x[0] + t], y, inside), color)
    add(box([x[1] - t, x[1]], y, inside), color)
    for (const at of [y[0], y[1] - t]) add(box([x[0] + t, x[1] - t], [at, at + t], inside), color)
  }

  // --- The pole with its transformer ---
  const pole = part('pole')
  pole(new CylinderGeometry(0.9, 1.2, 30, round).translate(5.2, 15, -2.6), COLORS.pole, 'wood')
  pole(box([5.2, 9], [24.6, 25.4], [-3.4, -2.9]), COLORS.can)
  const can = part('transformer')
  can(lathe([[2.75, 21.4], [3.1, 21.4], [3.1, 29], [2.75, 29], [2.75, 21.4]], round).translate(COIL.x, 0, 0), COLORS.can) // prettier-ignore
  for (const y of [21.1, 29.2])
    for (const z of [-1, 1])
      can(
        new CylinderGeometry(3.1, 3.1, 0.35, round, 1, false, z > 0 ? -PI / 2 : PI / 2, PI).translate(COIL.x, y, z * 0.01), // prettier-ignore
        COLORS.can,
      )
  const coil = part('coil')
  coil(new CylinderGeometry(0.75, 0.75, 6, round).translate(COIL.x, 25.25, 0), COLORS.core)
  const turns = 7
  const count = by(56, 112, 168)
  const spiral = Array.from({ length: count + 1 }, (_, i): Spot => {
    const t = i / count
    const at = t * turns * 2 * PI
    return [COIL.x + 1.4 * Math.cos(at), COIL.low + (COIL.top - COIL.low) * t, 1.4 * Math.sin(at)]
  })
  coil(tube(smoothPath(spiral), 0.2, count, by(5, 8, 12)), COLORS.coil, 'brass')

  // --- The wires ---
  const hot = part('hot-wire')
  wire(hot, LINE, 0.3, COLORS.hot, 'rubber')
  wire(hot, HOT, 0.26, COLORS.hot, 'rubber')
  wire(part('hot-wire', 'hot-motor'), TO_MOTOR, 0.26, COLORS.hot, 'rubber')
  const loose = part('hot-wire', 'hot-loose')
  wire(loose, LOOSE, 0.26, COLORS.hot, 'rubber')
  loose(new IcosahedronGeometry(0.34, by(1, 2, 3)).translate(TOUCH[0], TOUCH[1] - 0.3, 0), COLORS.copper, 'brass') // prettier-ignore
  const neutral = part('neutral-wire')
  wire(neutral, BACK, 0.26, COLORS.neutral, 'plastic')
  wire(neutral, SUPPLY, 0.3, COLORS.neutral, 'plastic')
  const green = part('green-wire')
  wire(green, GREEN, 0.26, COLORS.green, 'plastic')
  green(bar([SCREW[0] - 0.2, SCREW[1], 0], [SCREW[0] + 0.25, SCREW[1], 0], 0.6), COLORS.groundBar, 'brass')
  const earthWire = part('earth-wire')
  wire(earthWire, EARTH, 0.3, COLORS.copper, 'brass')
  wire(earthWire, [[ROD.house, 0.6, 0], [ROD.second, 0.6, 0]], 0.3, COLORS.copper, 'brass') // prettier-ignore
  wire(earthWire, POLE, 0.3, COLORS.copper, 'brass')
  const rods = part('rods')
  for (const x of [ROD.house, ROD.second, ROD.pole]) {
    rods(bar([x, ROD.low + 1, 0], [x, 1.2, 0], 0.45), COLORS.copper, 'brass')
    rods(bar([x, ROD.low, 0], [x, ROD.low + 0.98, 0], 0.05, 0.45), COLORS.copper, 'brass')
  }

  // --- The panel ---
  housing(part('panel'), PANEL.x, PANEL.y, PANEL.z, COLORS.box)
  const breaker = part('breaker')
  breaker(box([BREAKER.x - 1.9, BREAKER.x + 1.9], [BREAKER.y - 1.1, BREAKER.y + 1.1], [-1.2, 0.9]), COLORS.breaker, 'plastic') // prettier-ignore
  const handle = body('breaker', 'handle')
  handle(new BoxGeometry(0.7, 1.1, 1.6).translate(0, 0, 0.8).scale(S, S, S), 'plastic', COLORS.handle)
  const neutralBar = part('neutral-bar')
  neutralBar(box(NEUTRAL.x, [NEUTRAL.y - 0.55, NEUTRAL.y + 0.55], [-1, 0.35]), COLORS.bar)
  const groundBar = part('ground-bar')
  groundBar(box(GROUND.x, [GROUND.y - 0.55, GROUND.y + 0.55], [-1, 0.35]), COLORS.groundBar, 'brass')
  // Its feet are screwed to the steel at the back
  for (const x of [37.6, 40.4])
    groundBar(bar([x, GROUND.y, -1.02], [x, GROUND.y, -PANEL.z + 0.37], 0.35), COLORS.groundBar, 'brass')
  part('strap')(box([STRAP - 0.5, STRAP + 0.5], [GROUND.y - 0.4, NEUTRAL.y + 0.4], [0.37, 0.75]), COLORS.green) // prettier-ignore

  // --- The steel conduit and the machine ---
  const sleeve = part('conduit')
  sleeve(
    lathe([[1.35, 44.02], [1.6, 44.02], [1.6, 52.98], [1.35, 52.98], [1.35, 44.02]], round).rotateZ(-PI / 2).translate(0, 16.9, 0), // prettier-ignore
    COLORS.conduit,
    'machined',
  )
  const machine = part('case')
  housing(machine, CASE.x, CASE.y, CASE.z, COLORS.case)
  for (const x of [54, 61])
    for (const z of [-3, 3])
      machine(box([x - 0.6, x + 0.6], [0.02, 2.48], [z - 0.6, z + 0.6]), COLORS.motor)
  const motor = part('motor')
  motor(bar([MOTOR.x, MOTOR.y, -2.6], [MOTOR.x, MOTOR.y, 1.4], 2.6, 2.6, round), COLORS.motor, 'cast')
  motor(bar([MOTOR.x, MOTOR.y, 1.42], [MOTOR.x, MOTOR.y, 2.6], 0.5), COLORS.bar, 'machined')
  motor(box([56.6, 59.4], [10.6, 11.8], [-0.9, 0.9]), COLORS.motor, 'plastic')

  // --- The house and the earth ---
  const wall = part('house')
  wall(box([32, 64], [0.02, 30], [-6, -5.2]), COLORS.wall)
  const earth = part('earth')
  for (const z of [[-7, -0.52], [0.52, 7]] as const) earth(box([0, 64], [-12.5, 0], z), COLORS.earth, 'cast') // prettier-ignore

  // --- Dots for the current: one body for each way, in which every dot moves on to the place of the next ---
  const chain = (way: Way, pitch: number, radius: number, laps: number) => {
    const line = rounded(WAYS[way], 0.8, by(2, 4, 6))
    const full = lengthOf(line)
    const many = floor(full / pitch)
    const spots = Array.from({ length: many + 1 }, (_, i) => {
      const [x, y] = pointAt(line, min((i * full) / many, full - 1e-6))
      // In front of what is solid, so that a dot is never hidden
      const solid = y > GROUND.y - 1 && y < NEUTRAL.y + 1 && x > 35.8 && x < 42.6
      const front = solid ? 0.8 : Math.abs(y - BREAKER.y) < 0.5 && Math.abs(x - BREAKER.x) < 2 ? 1.1 : 0
      return new Vector3((x - MX) * S, (y - MY) * S, front * S)
    })
    const made = body('current', `flow-${way}`, true)
    for (const spot of spots.slice(0, many))
      made(new IcosahedronGeometry(radius * S, by(0, 1, 2)).translate(spot.x, spot.y, spot.z), 'spark', COLORS.dot, { smooth: tier !== 'low' }) // prettier-ignore
    const one: Body = bodies.at(-1)!
    one.laps = laps
    one.morphs = [
      (point) => {
        let [best, at] = [Infinity, 0]
        for (let i = 0; i < many; i++) {
          const far = Math.abs(point.distanceTo(spots[i]!) - radius * S)
          if (far < best) [best, at] = [far, i]
        }
        return point
          .clone()
          .sub(spots[at]!)
          .add(spots[at + 1]!)
      },
    ]
  }
  chain('normal', by(4.2, 3, 3), 0.48, 60)
  chain('fault', by(2.2, 1.35, 1.35), 0.55, 300)
  chain('soil', by(11, 11, 11), 0.42, 16)
  chain('surge', by(2, 1.2, 1.2), 0.6, 300)

  // --- Red marks on the case when it is live, and the lightning ---
  const marks = part('live-marks', 'live-case', true)
  for (const [x, y] of [
    [54.6, 19],
    [60.6, 19],
    [54.6, 5],
    [60.6, 5],
    [60.8, 12],
  ] as const)
    // prettier-ignore
    for (const z of [-CASE.z + 0.6, CASE.z + 0.25])
      marks(new OctahedronGeometry(0.75).scale(1, 1.35, 0.5).translate(x, y, z), COLORS.live, 'spark')
  const bolt = part('current', 'lightning', true)
  const zigzag: Spot[] = [[25, 36, 0], [22.4, 31.6, 0], [24.4, 31, 0], [21, 24.8, 0]] // prettier-ignore
  for (let i = 0; i < 3; i++) bolt(bar(zigzag[i]!, zigzag[i + 1]!, 0.5, i === 2 ? 0.12 : 0.4), COLORS.dot, 'spark') // prettier-ignore

  const shown = (is: boolean): Pose => (is ? {} : { ...HIDDEN })
  const pose = (phase: number): Record<string, Pose> => {
    const flows = flowAt(phase)
    return {
      ...Object.fromEntries(
        (Object.keys(WAYS) as Way[]).map((way) => [
          `flow-${way}`,
          { ...shown(flows === way), morphs: [0] },
        ]),
      ),
      handle: {
        position: new Vector3((BREAKER.x - MX) * S, (BREAKER.y - MY) * S, 0.9 * S),
        rotation: turned('y', isClosed(phase) ? 0.45 : -0.45),
      },
      strap: shown(hasStrap(phase)),
      'hot-motor': shown(!isLoose(phase)),
      'hot-loose': shown(isLoose(phase)),
      'live-case': shown(isCaseLive(phase)),
      lightning: shown(flows === 'surge'),
    }
  }
  return { bodies, pose, frames: FRAMES, jumps: JUMPS }
}
