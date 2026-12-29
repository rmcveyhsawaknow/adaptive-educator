// An electric tank water heater with its relief valve, cut through the middle. One inch is 0.0112 m here. The valve is
// drawn three to four times as large as it is, and square, so that the disc and the spring can be seen. The water fills only
// the back half. What happens when is in relief-valve-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, workshop } from './parts.ts'
import {
  COLD,
  coldTo,
  ELEMENTS,
  flows,
  FOOT,
  FRAMES,
  HOT,
  isCapped,
  isHeating,
  isPressing,
  JUMPS,
  lengthOf,
  lift,
  PIPE_END,
  pointAt,
  rounded,
  TANK,
  VALVE,
  WAYS,
  type Spot,
  type Way,
} from './relief-valve-motion.ts'

const { PI, floor } = Math
const S = 0.0112
const MX = 5
const COLORS = {
  jacket: 0xdfe3e5,
  foam: 0xe8c27a,
  tank: 0x7d8b93,
  cold: 0x6fb3e0,
  hot: 0xf0a08a,
  copper: 0xc97b4a,
  blue: 0x2f7fc4,
  plastic: 0xf4f3ee,
  anode: 0x59646d,
  element: 0x8f9aa1,
  glow: 0xff7a2a,
  brass: 0xd1a544,
  spring: 0x3f6fa8,
  disc: 0x3a4046,
  panel: 0x59646d,
  cap: 0xc0392b,
  floor: 0xb9b3a8,
  drain: 0x59646d,
  dotCold: 0x1f6fd0,
  dotHot: 0xe03a24,
}
type Range = readonly [number, number]

export function build(tier: Tier): StudySource {
  const { by, bodies, body, bar, tube, lathe } = workshop(tier)
  const round = by(14, 28, 48)
  const place = (geometry: BufferGeometry) => geometry.translate(-MX, 0, 0).scale(S, S, S)
  const part = (id: string, name = id, unshaded = false) => {
    const add = body(id, name, unshaded)
    return (geometry: BufferGeometry, color: number, surface: Surface = 'paint') =>
      add(place(geometry), surface, color)
  }
  const box = (x: Range, y: Range, z: Range) =>
    new BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]).translate(
      (x[0] + x[1]) / 2,
      (y[0] + y[1]) / 2,
      (z[0] + z[1]) / 2,
    )
  /** A round wall that stands, and a round plate in two halves, so that both show a cut face. */
  const ring = (inner: number, outer: number, low: number, high: number) =>
    lathe([[inner, low], [outer, low], [outer, high], [inner, high], [inner, low]], round) // prettier-ignore
  const plate = (r: number, low: number, high: number, side: 1 | -1) =>
    new CylinderGeometry(r, r, high - low, round, 1, false, side > 0 ? -PI / 2 : PI / 2, PI).translate(0, (low + high) / 2, side * 0.01) // prettier-ignore

  // --- The tank in its jacket ---
  const jacket = part('jacket')
  jacket(ring(10.6, 11, 3, 52.4), COLORS.jacket)
  const foam = part('foam')
  foam(ring(9.02, 10.58, 4.2, 50.8), COLORS.foam, 'cast')
  const tank = part('tank')
  tank(ring(TANK.r, 9, TANK.low, TANK.high), COLORS.tank, 'cast')
  for (const side of [1, -1] as const) {
    jacket(plate(11, 52.42, 52.8, side), COLORS.jacket)
    jacket(plate(11, 2.6, 2.98, side), COLORS.jacket)
    foam(plate(10.58, 50.82, 52.38, side), COLORS.foam, 'cast')
    foam(plate(10.58, 3, 4.18, side), COLORS.foam, 'cast')
    tank(plate(9, TANK.high + 0.02, TANK.high + 0.5, side), COLORS.tank, 'cast')
    tank(plate(9, TANK.low - 0.5, TANK.low - 0.02, side), COLORS.tank, 'cast')
  }
  for (const [x, z] of [
    [-7, -7],
    [7, -7],
    [-7, 7],
    [7, 7],
  ] as const)
    // prettier-ignore
    jacket(new CylinderGeometry(0.8, 0.8, 2.56, by(8, 12, 20)).translate(x, 1.3, z), COLORS.panel)

  // --- The water, as one inch that is stretched ---
  const water = (id: string, color: number) => {
    const add = body('water', id)
    const half = new CylinderGeometry(TANK.r - 0.05, TANK.r - 0.05, 1, round, 1, false, PI / 2, PI)
    add(half.translate(-MX, 0.5, -0.12).scale(S, S, S), 'plastic', color)
    add(
      new BoxGeometry(2 * TANK.r - 0.1, 1, 0.06).translate(-MX, 0.5, -0.1).scale(S, S, S),
      'plastic',
      color,
    )
  }
  water('cold-water', COLORS.cold)
  water('hot-water', COLORS.hot)

  // --- Pipes at the top ---
  const cold = part('cold-pipe')
  cold(bar([COLD, 53, 0], [COLD, 61, 0], 1.05, 1.05, round), COLORS.blue, 'brass')
  const dip = part('dip-tube')
  dip(bar([COLD, FOOT, 0], [COLD, 49.9, 0], 0.62, 0.62, round), COLORS.plastic, 'plastic')
  const out = part('hot-pipe')
  out(bar([HOT, 53, 0], [HOT, 61, 0], 1.05, 1.05, round), COLORS.copper, 'brass')
  const anode = part('anode')
  anode(bar([0, 17, 0], [0, 49.9, 0], 0.5, 0.5, round), COLORS.anode, 'cast')

  // --- Two elements with their thermostats ---
  const element = part('elements')
  const glow = part('elements', 'glow', true)
  const loop = (y: number) =>
    smoothPath([[-8.5, y - 0.8, 0], [0, y - 0.8, 0], [5.4, y - 0.8, 0], [6.4, y, 0], [5.4, y + 0.8, 0], [0, y + 0.8, 0], [-8.5, y + 0.8, 0]]) // prettier-ignore
  const thermostat = part('thermostats')
  for (const y of ELEMENTS) {
    element(tube(loop(y), 0.32, by(24, 48, 80), by(6, 10, 14)), COLORS.element)
    glow(tube(loop(y), 0.36, by(24, 48, 80), by(6, 10, 14)), COLORS.glow, 'flame')
    element(bar([-11.3, y, 0], [-8.55, y, 0], 1.5, 1.5, round), COLORS.element)
    thermostat(box([-12.6, -11.35], [y - 1.6, y + 4.8], [-1.8, 1.8]), COLORS.panel, 'plastic')
  }
  const tap = part('drain-tap')
  tap(bar([8.55, 7, 0], [13.4, 7, 0], 0.75, 0.75, round), COLORS.brass, 'brass')
  tap(bar([12.6, 5.4, 0], [12.6, 7, 0], 0.6, 0.6, round), COLORS.brass, 'brass')
  tap(bar([13.4, 7, 0], [14, 7, 0], 1.3, 1.3, round), COLORS.brass, 'brass')

  // --- The relief valve: a square body with an opening to the tank and one downward ---
  const { y, inlet, seat, out: down, end, half } = VALVE
  const w = 0.7
  const valve = part('valve')
  const wide = 1.35
  for (const [a, b] of [
    [wide, half],
    [-half, -wide],
  ] as const)
    // prettier-ignore
    valve(box([seat - w, seat], [y + a, y + b], [-half, half]), COLORS.brass, 'brass')
  for (const [a, b] of [
    [wide, half],
    [-half, -wide],
  ] as const)
    // prettier-ignore
    valve(box([seat - w, seat], [y - wide, y + wide], [a, b]), COLORS.brass, 'brass')
  valve(box([seat + 0.01, end], [y + half - w, y + half], [-half, half]), COLORS.brass, 'brass')
  valve(box([seat + 0.01, down - wide], [y - half, y - half + w], [-half, half]), COLORS.brass, 'brass')
  valve(box([down + wide, end], [y - half, y - half + w], [-half, half]), COLORS.brass, 'brass')
  const tall: Range = [y - half + w + 0.01, y + half - w - 0.01]
  valve(box([seat + 0.01, end], tall, [half - w, half]), COLORS.brass, 'brass')
  valve(box([seat + 0.01, end], tall, [-half, -half + w]), COLORS.brass, 'brass')
  valve(box([end - w, end], tall, [-half + w + 0.01, half - w - 0.01]), COLORS.brass, 'brass')
  // The neck between the tank and the seat
  valve(
    lathe([[wide, 0], [wide + 0.6, 0], [wide + 0.6, seat - w - inlet + 1.9], [wide, seat - w - inlet + 1.9], [wide, 0]], round).rotateZ(-PI / 2).translate(inlet - 1.92, y, 0), // prettier-ignore
    COLORS.brass,
    'brass',
  )
  const disc = body('disc', 'disc')
  const own = (geometry: BufferGeometry) => geometry.scale(S, S, S)
  disc(own(bar([0.05, 0, 0], [0.75, 0, 0], 1.9, 1.9, round)), 'rubber', COLORS.disc)
  disc(own(bar([0.76, 0, 0], [3.2, 0, 0], 0.45, 0.45, round)), 'paint', COLORS.disc)
  const feeler = part('feeler')
  feeler(bar([3.5, y, 0], [seat - 0.1, y, 0], 0.38, 0.38, round), COLORS.copper, 'brass')
  const [from, to] = [seat + 0.85, end - w - 0.05]
  const coils = 6
  const count = by(60, 120, 180)
  const spiral = Array.from({ length: count + 1 }, (_, i): Spot => {
    const at = (i / count) * coils * 2 * PI
    return [((to - from) * i) / count, 1.25 * Math.cos(at), 1.25 * Math.sin(at)]
  })
  const spring = body('spring', 'spring')
  // It ends at x = 0, at the closed end of the valve, so that it can be squeezed toward it
  spring(own(tube(smoothPath(spiral), 0.24, count, by(5, 8, 12)).translate(from - to, 0, 0)), 'paint', COLORS.spring) // prettier-ignore
  const pipe = part('relief-pipe')
  pipe(ring(1.35, 1.7, PIPE_END, y - half - 0.02).translate(down, 0, 0), COLORS.copper, 'brass')
  const cap = part('cap')
  for (const side of [1, -1] as const)
    cap(plate(2.15, PIPE_END - 1.1, PIPE_END - 0.02, side).translate(down, 0, 0), COLORS.cap)
  cap(ring(1.75, 2.15, PIPE_END, PIPE_END + 1.6).translate(down, 0, 0), COLORS.cap)

  // --- The floor with a drain ---
  const ground = part('floor')
  for (const z of [
    [-13, -0.02],
    [0.02, 13],
  ] as const)
    // prettier-ignore
    ground(box([-15, down - 3], [-1.2, 0], z), COLORS.floor, 'cast')
  for (const z of [
    [-13, -0.02],
    [0.02, 13],
  ] as const)
    // prettier-ignore
    ground(box([down + 3, 27], [-1.2, 0], z), COLORS.floor, 'cast')
  for (const z of [
    [-13, -3],
    [3, 13],
  ] as const)
    // prettier-ignore
    ground(box([down - 3 + 0.01, down + 3 - 0.01], [-1.2, 0], z), COLORS.floor, 'cast')
  const drain = part('floor-drain')
  drain(box([down - 2.98, down + 2.98], [-1.2, -0.7], [-2.98, 2.98]), COLORS.drain, 'cast')

  // --- Arrows for the pressure, and dots for the way of the water ---
  const push = part('pressure', 'pressure', true)
  const arrow = (x: number, at: number, angle: number) => {
    const geometry = new CylinderGeometry(0.35, 0.35, 2, by(6, 10, 16)).translate(0, -1.7, 0)
    push(geometry.rotateZ(angle).translate(x, at, 1), COLORS.dotHot, 'spark')
    push(new ConeGeometry(1, 1.6, by(8, 14, 20)).rotateZ(angle).translate(x, at, 1), COLORS.dotHot, 'spark')
  }
  for (const at of [10, 20, 28, 40]) {
    arrow(-7.6, at, PI / 2)
    if (at < 40) arrow(7.6, at, -PI / 2)
  }
  arrow(-6.4, 48.8, 0)
  arrow(6.6, 48.8, 0)
  arrow(2, 6.2, PI)
  arrow(seat - 1, y, -PI / 2)

  const chain = (way: Way, color: number, pitch: number, laps: number) => {
    const line = rounded(WAYS[way], 1, by(2, 4, 6))
    const full = lengthOf(line)
    const many = floor(full / pitch)
    const spots = Array.from({ length: many + 1 }, (_, i) => {
      const [x, at] = pointAt(line, Math.min((i * full) / many, full - 1e-6))
      return new Vector3((x - MX) * S, at * S, (way === 'relief' && x > 12 ? 1.2 : 1.35) * S)
    })
    const made = body('flow', `flow-${way}`, true)
    for (const spot of spots.slice(0, many))
      made(new IcosahedronGeometry(0.5 * S, by(0, 1, 2)).translate(spot.x, spot.y, spot.z), 'spark', color, { smooth: tier !== 'low' }) // prettier-ignore
    const one = bodies.at(-1)!
    one.laps = laps
    one.morphs = [
      (point) => {
        let [best, nearest] = [Infinity, 0]
        for (let i = 0; i < many; i++) {
          const far = Math.abs(point.distanceTo(spots[i]!) - 0.5 * S)
          if (far < best) [best, nearest] = [far, i]
        }
        return point
          .clone()
          .sub(spots[nearest]!)
          .add(spots[nearest + 1]!)
      },
    ]
  }
  chain('cold', COLORS.dotCold, by(4, 2.6, 2.6), 60)
  chain('hot', COLORS.dotHot, by(4, 2.6, 2.6), 60)
  chain('relief', COLORS.dotHot, by(3.4, 2.2, 2.2), 100)

  const shown = (is: boolean): Pose => (is ? {} : { ...HIDDEN })
  const pose = (phase: number): Record<string, Pose> => {
    const level = coldTo(phase)
    const raised = lift(phase) * VALVE.lift
    const free = to - from
    return {
      ...Object.fromEntries(
        (Object.keys(WAYS) as Way[]).map((way) => [
          `flow-${way}`,
          { ...shown(flows(way, phase)), morphs: [0] },
        ]),
      ),
      'cold-water': {
        position: new Vector3(0, TANK.low * S, 0),
        scale: new Vector3(1, level - TANK.low, 1),
      },
      'hot-water': { position: new Vector3(0, level * S, 0), scale: new Vector3(1, TANK.high - level, 1) },
      glow: shown(isHeating(phase)),
      pressure: shown(isPressing(phase)),
      cap: shown(isCapped(phase)),
      disc: { position: new Vector3((seat + raised - MX) * S, y * S, 0) },
      spring: {
        position: new Vector3((to - MX) * S, y * S, 0),
        scale: new Vector3((free - raised) / free, 1, 1),
      },
    }
  }
  return { bodies, pose, frames: FRAMES, jumps: JUMPS }
}
