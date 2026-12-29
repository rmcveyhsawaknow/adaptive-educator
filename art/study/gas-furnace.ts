// A gas furnace seen from the side, cut through the middle. One inch is 0.0098 m here. A bent tube keeps the fumes of the
// flame apart from the air of the house. What stands inside the cabinet is drawn as its back half only. What happens
// when is in gas-furnace-motion.ts.
import {
  BoxGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  ShapeUtils,
  Vector2,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, turned, workshop } from './parts.ts'
import {
  bigFan,
  CABINET,
  FAN,
  flows,
  FRAMES,
  isBlocked,
  isBurning,
  isDusty,
  isGlowing,
  JUMPS,
  lengthOf,
  pointAt,
  rounded,
  SHELF,
  smallFan,
  TUBE,
  tubeLine,
  VENT,
  WALL,
  WAYS,
  type Spot,
  type Way,
} from './gas-furnace-motion.ts'

const { PI, floor, cos, sin } = Math
const S = 0.0098
const MX = 14
const COLORS = {
  cabinet: 0xdfe3e5,
  duct: 0xb9c3ca,
  wall: 0x8f9aa1,
  tube: 0xa9b4bb,
  burner: 0x7d8b93,
  gas: 0xd9b23a,
  valve: 0x59646d,
  igniter: 0x6b5f57,
  glow: 0xff7a2a,
  flame: 0x4a90ff,
  sensor: 0xf4f3ee,
  fan: 0x3f6fa8,
  house: 0x7d8b93,
  vent: 0xc9d1d5,
  nest: 0x8a6a42,
  filter: 0xf4f3ee,
  dust: 0x6b665e,
  switch: 0x3a4046,
  hose: 0xc0392b,
  board: 0x2f7d4f,
  air: 0x9fb4c4,
  hot: 0xe03a24,
  cool: 0x1f6fd0,
  warm: 0xf08a24,
}
type Range = readonly [number, number]
const DOTS: Record<Way, number> = {
  draft: COLORS.air,
  fumes: COLORS.hot,
  gas: COLORS.gas,
  cool: COLORS.cool,
  warm: COLORS.warm,
  'warm-too': COLORS.warm,
  thin: COLORS.warm,
  'thin-cool': COLORS.cool,
}

/** Moves a closed outline of [away from the line, z] along a line in the plane of the cut. */
function sweep(line: readonly Spot[], outline: readonly (readonly [number, number])[]): BufferGeometry {
  const rings = line.map(([x, y], i) => {
    const [a, b] = [line[Math.max(i - 1, 0)]!, line[Math.min(i + 1, line.length - 1)]!]
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const long = Math.hypot(dx, dy)
    return outline.map(([n, z]) => new Vector3(x - (dy / long) * n, y + (dx / long) * n, z))
  })
  const triangles: Vector3[] = []
  for (let i = 0; i + 1 < rings.length; i++)
    for (let k = 0; k < outline.length; k++) {
      const next = (k + 1) % outline.length
      const [a, b, c, d] = [rings[i]![k]!, rings[i]![next]!, rings[i + 1]![next]!, rings[i + 1]![k]!]
      triangles.push(a, b, c, a, c, d)
    }
  const faces = ShapeUtils.triangulateShape(
    outline.map(([n, z]) => new Vector2(n, z)),
    [],
  )
  const area = ShapeUtils.area(outline.map(([n, z]) => new Vector2(n, z)))
  for (const [i, back] of [
    [0, false],
    [rings.length - 1, true],
  ] as const)
    // prettier-ignore
    for (const [a, b, c] of faces as [number, number, number][]) {
      const ring = rings[i]!
      triangles.push(ring[a]!, ring[back ? b : c]!, ring[back ? c : b]!)
    }
  // Turn it inside out when its faces look inward.
  const volume = (list: Vector3[]) => {
    let sum = 0
    for (let i = 0; i < list.length; i += 3) sum += list[i]!.dot(list[i + 1]!.clone().cross(list[i + 2]!))
    return sum
  }
  const sides = triangles.slice(0, (rings.length - 1) * outline.length * 6)
  const caps = triangles.slice(sides.length)
  const flip = (list: Vector3[]) => {
    for (let i = 0; i < list.length; i += 3) [list[i + 1], list[i + 2]] = [list[i + 2]!, list[i + 1]!]
  }
  if (area < 0) flip(caps)
  if (volume([...sides, ...caps]) < 0) {
    flip(sides)
    flip(caps)
  }
  const geometry = new BufferGeometry()
  const positions = [...sides, ...caps].flatMap(({ x, y, z }) => [x, y, z])
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(new Array((positions.length / 3) * 2).fill(0), 2))
  geometry.computeVertexNormals()
  return geometry
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, bar, tube, lathe } = workshop(tier)
  const round = by(12, 24, 40)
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
  const arc = (x: number, y: number, r: number, from: number, to: number, steps: number): Spot[] =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const angle = from + ((to - from) * i) / steps
      return [x + r * cos(angle), y + r * sin(angle), 0]
    })

  // --- The cabinet and the ducts, each closed all around ---
  const { x: X, y: Y, z: Z } = CABINET
  const t = 0.6
  const cabinet = part('cabinet')
  const full: Range = [-Z, Z]
  cabinet(box([0, t], [0, Y], full), COLORS.cabinet)
  cabinet(box([t + 0.01, X - t - 0.01], [0, t], full), COLORS.cabinet)
  cabinet(box([X - t, X], [0, 3], full), COLORS.cabinet)
  cabinet(box([X - t, X], [17, Y], full), COLORS.cabinet)
  const inside: Range = [t + 0.01, X - t - 0.01]
  for (const z of [
    [-Z, -Z + t],
    [Z - t, Z],
  ] as const)
    cabinet(box(inside, [t + 0.01, Y], z), COLORS.cabinet)
  const roof: Range = [Y - t, Y]
  const hole = VENT.r + 0.3
  const between: Range = [-Z + t + 0.01, Z - t - 0.01]
  cabinet(box([t + 0.01, VENT.x - hole], roof, between), COLORS.cabinet)
  cabinet(box([VENT.x + hole, WALL + 1], roof, between), COLORS.cabinet)
  for (const z of [
    [between[0], -hole],
    [hole, between[1]],
  ] as const)
    cabinet(box([VENT.x - hole + 0.01, VENT.x + hole - 0.01], roof, z), COLORS.cabinet)
  const supply = part('warm-duct')
  const [left, right] = [WALL + 1.01, X]
  supply(box([left, left + t], [Y + 0.01, 56], full), COLORS.duct)
  supply(box([right - t, right], [Y + 0.01, 56], full), COLORS.duct)
  const back = part('return-duct')
  back(box([X + 0.01, 38], [2.4, 3], full), COLORS.duct)
  back(box([X + 0.01, 38], [17, 17.6], full), COLORS.duct)
  for (const z of [
    [-Z, -Z + t],
    [Z - t, Z],
  ] as const) {
    supply(box([left + t + 0.01, right - t - 0.01], [Y + 0.01, 56], z), COLORS.duct)
    back(box([X + 0.01, 38], [3.01, 16.99], z), COLORS.duct)
  }

  // --- The walls inside, as far as the cut ---
  const behind: Range = [-Z + t, -0.05]
  const divider = part('divider')
  const holes = TUBE.outer + 0.02
  divider(box([WALL, WALL + t], [SHELF.y + t, TUBE.rows[0] - holes], behind), COLORS.wall)
  divider(box([WALL, WALL + t], [TUBE.rows[0] + holes, TUBE.rows[3] - holes], behind), COLORS.wall)
  divider(box([WALL, WALL + t], [TUBE.rows[3] + holes, Y - t], behind), COLORS.wall)
  divider(box([t, SHELF.from - 0.3], [SHELF.y, SHELF.y + t - 0.01], behind), COLORS.wall)
  divider(box([SHELF.to + 0.3, X - t], [SHELF.y, SHELF.y + t - 0.01], behind), COLORS.wall)

  // --- The bent tube: its back half ---
  const curve = by(8, 14, 24)
  const half = (outer: number, inner: number): [number, number][] => [
    ...Array.from({ length: curve + 1 }, (_, i): [number, number] => {
      const a = (PI * i) / curve
      return [outer * cos(a), -outer * sin(a) - 0.05]
    }),
    ...Array.from({ length: curve + 1 }, (_, i): [number, number] => {
      const a = PI - (PI * i) / curve
      return [inner * cos(a), -inner * sin(a) - 0.05]
    }),
  ]
  const exchanger = part('heat-tube')
  exchanger(sweep(tubeLine(by(6, 12, 20)), half(TUBE.outer, TUBE.inner)), COLORS.tube, 'cast')

  // --- Gas, burner, igniter, sensor ---
  const [fire] = TUBE.rows
  const pipe = part('gas-pipe')
  pipe(bar([-8, 29, 0], [1.2, 29, 0], 0.6, 0.6, round), COLORS.gas)
  const valve = part('gas-valve')
  valve(box([1.21, 4], [27.6, 30.4], [-1.6, 1.4]), COLORS.valve, 'cast')
  valve(bar([2.6, 24, 0], [2.6, 27.59, 0], 0.5, 0.5, round), COLORS.gas)
  const burner = part('burner')
  burner(bar([1.7, fire, 0], [5.2, fire, 0], 0.95, 1.15, round), COLORS.burner, 'cast')
  const flame = part('flame', 'flame', true)
  flame(bar([5.3, fire, 0], [12.5, fire, 0], 0.95, 0.15, round), COLORS.flame, 'flame')
  const igniter = part('igniter')
  igniter(bar([5.9, SHELF.y + 0.61, 0.9], [5.9, 21.9, 0.9], 0.45, 0.45, round), COLORS.sensor, 'ceramic')
  igniter(bar([5.9, 21.91, 0.9], [5.9, 23.4, 0.9], 0.22, 0.22, round), COLORS.igniter, 'ceramic')
  const glow = part('igniter', 'glow', true)
  glow(bar([5.9, 21.9, 0.9], [5.9, 23.5, 0.9], 0.32, 0.32, round), COLORS.glow, 'flame')
  const sensor = part('flame-sensor')
  sensor(box([6.3, WALL - 0.01], [26.41, 26.7], [-0.6, 0.45]), COLORS.wall)
  sensor(bar([6.3, 24.9, 0], [6.3, 26.4, 0], 0.45, 0.45, round), COLORS.sensor, 'ceramic')
  sensor(bar([6.3, 23.4, 0], [6.3, 24.89, 0], 0.16, 0.16, round), COLORS.switch, 'cast')

  // --- The small fan and the vent ---
  const rim = (r: number, wall: number, deep: number): [number, number][] => [
    [r, -0.05],
    [r, -deep],
    [r - wall, -deep],
    [r - wall, -0.05],
  ]
  const { x: vx, y: vy, house } = VENT
  const small = part('small-fan')
  // From the tube around to the vent
  small(sweep(arc(vx, vy, house, -0.62, -PI - 0.9, by(12, 24, 40)), rim(0.15, 0.3, 3)), COLORS.house)
  small(bar([vx, vy, -3.3], [vx, vy, -3.01], house + 0.15, house + 0.15, round), COLORS.house)
  small(sweep([[5.55, 38, 0], [7.3, 38, 0]], rim(0.1, 0.25, 1.6)), COLORS.house) // prettier-ignore
  small(sweep([[5.45, 35, 0], [7.3, 35, 0]], rim(0.1, 0.25, 1.6)), COLORS.house) // prettier-ignore
  const blades = (id: string, name: string, r: number, count: number, deep: number) => {
    const add = body(id, name)
    const own = (geometry: BufferGeometry) => geometry.scale(S, S, S)
    add(own(bar([0, 0, -deep], [0, 0, -deep + 0.25], r, r, round)), 'paint', COLORS.fan)
    add(own(bar([0, 0, -deep + 0.26], [0, 0, -0.3], r * 0.16, r * 0.16, round)), 'cast', COLORS.valve)
    for (let i = 0; i < count; i++) {
      const vane = new BoxGeometry(r * 0.34, r * 0.07, deep - 0.6).translate(r * 0.8, 0, -deep / 2)
      add(own(vane.rotateZ((2 * PI * i) / count)), 'paint', COLORS.fan)
    }
  }
  blades('small-fan', 'small-wheel', 2, by(6, 8, 10), 2.8)
  const vent = part('vent')
  const low = Y - 4.9
  vent(
    lathe([[VENT.r, low], [VENT.r + 0.25, low], [VENT.r + 0.25, VENT.top], [VENT.r, VENT.top], [VENT.r, low]], round).translate(vx, 0, 0), // prettier-ignore
    COLORS.vent,
  )
  const nest = part('nest')
  for (let i = 0; i < by(6, 10, 16); i++) {
    const a = i * 2.4
    const tilt = 0.5 * sin(i * 1.7)
    nest(
      bar([vx - 2.3 * cos(a), 59.6 + tilt + (i % 4) * 0.35, 1.7 * sin(a)], [vx + 2.1 * cos(a + 0.5), 60.1 - tilt + (i % 3) * 0.4, -1.7 * sin(a + 0.4)], 0.3, 0.22, by(5, 6, 8)), // prettier-ignore
      COLORS.nest,
      'wood',
    )
  }
  nest(bar([vx, 58.4, 0], [vx, 60.6, 0], 1.5, 1.7, round), COLORS.nest, 'wood')

  // --- The switches and the board ---
  const draft = part('draft-switch')
  draft(bar([3.2, 32.4, -1], [3.2, 32.4, 0.4], 1.3, 1.3, round), COLORS.switch, 'plastic')
  draft(tube(smoothPath([[3.2, 32.4, 0.5], [2, 33.2, 0.9], [1.4, 35, 0.6], [1.1, 36.2, -0.6]]), 0.2, by(12, 24, 40), by(5, 7, 10)), COLORS.hose, 'rubber') // prettier-ignore
  const heat = part('heat-switch')
  heat(box([WALL - 0.7, WALL - 0.01], [40, 41.8], [-1.2, 0.8]), COLORS.switch, 'plastic')
  heat(bar([WALL + 0.61, 40.9, -0.2], [WALL + 2.6, 40.9, -0.2], 0.5, 0.5, round), COLORS.switch, 'plastic')
  const board = part('board')
  board(box([0.7, 1.1], [7, 15], [-6, -0.6]), COLORS.board, 'plastic')
  for (const y of [8.5, 10.5, 12.6])
    board(box([1.11, 1.9], [y, y + 1.1], [-3.5, -1.5]), COLORS.switch, 'plastic')

  // --- The big fan with its house, and the filter ---
  const big = part('big-fan')
  const wall = by(16, 32, 56)
  const line: Spot[] = [
    [SHELF.to, SHELF.y - 0.05, 0],
    ...arc(FAN.x, FAN.y, FAN.house, 0, -1.5 * PI + 0.05, wall),
    [SHELF.from - 0.6, 16.4, 0],
    [SHELF.from, 17.4, 0],
    [SHELF.from, SHELF.y - 0.05, 0],
  ]
  big(sweep(line, [[0, -0.05], [0, -6], [0.3, -6], [0.3, -0.05]]), COLORS.house) // prettier-ignore
  big(bar([FAN.x, FAN.y, -6.3], [FAN.x, FAN.y, -6.01], FAN.house, FAN.house, round), COLORS.house)
  big(box([SHELF.from, SHELF.to], [FAN.y, SHELF.y - 0.05], [-6.6, -6.31]), COLORS.house)
  blades('big-fan', 'big-wheel', FAN.r, by(10, 16, 24), 5.6)
  const filter = part('filter')
  filter(box([26, 27.2], [2.6, 3.2], behind), COLORS.wall)
  filter(box([26, 27.2], [16.6, 17.2], behind), COLORS.wall)
  const folds = by(7, 12, 18)
  const zigzag: Spot[] = Array.from({ length: folds * 2 + 1 }, (_, i) => [i % 2 ? 26.9 : 26.3, 3.3 + (13.2 * i) / (folds * 2), 0]) // prettier-ignore
  const paper: [number, number][] = [[-0.1, -0.05], [-0.1, -8], [0.1, -8], [0.1, -0.05]] // prettier-ignore
  filter(sweep(zigzag, paper), COLORS.filter, 'cast')
  const dust = part('filter', 'dust')
  dust(sweep(zigzag.map(([x, y]): Spot => [x + 0.25, y, 0]), paper.map(([n, z]): [number, number] => [n * 1.6, z + 0.02])), COLORS.dust, 'cast') // prettier-ignore

  // --- Dots for what moves ---
  const chain = (way: Way, pitch: number, laps: number, front: number, size: number) => {
    const path = rounded(WAYS[way], way === 'draft' || way === 'fumes' ? 0.2 : 1.5, by(2, 4, 6))
    const all = lengthOf(path)
    const many = floor(all / pitch)
    const spots = Array.from({ length: many + 1 }, (_, i) => {
      const [x, y] = pointAt(path, Math.min((i * all) / many, all - 1e-6))
      return new Vector3((x - MX) * S, y * S, front * S)
    })
    const made = body('flow', `flow-${way}`, true)
    for (const spot of spots.slice(0, many))
      made(new IcosahedronGeometry(size * S, by(0, 1, 2)).translate(spot.x, spot.y, spot.z), 'spark', DOTS[way], { smooth: tier !== 'low' }) // prettier-ignore
    const one = bodies.at(-1)!
    one.laps = laps
    one.morphs = [
      (point) => {
        let [best, nearest] = [Infinity, 0]
        for (let i = 0; i < many; i++) {
          const far = Math.abs(point.distanceTo(spots[i]!) - size * S)
          if (far < best) [best, nearest] = [far, i]
        }
        return point
          .clone()
          .sub(spots[nearest]!)
          .add(spots[nearest + 1]!)
      },
    ]
  }
  const pitch = by(4.5, 3, 3)
  chain('draft', pitch, 80, 0, 0.5)
  chain('fumes', pitch, 80, 0, 0.5)
  chain('gas', by(2.4, 1.6, 1.6), 60, 0.9, 0.35)
  chain('cool', pitch, 60, 1.6, 0.55)
  chain('warm', pitch, 60, 2.4, 0.55)
  chain('warm-too', pitch, 60, 2.4, 0.55)
  chain('thin', by(12, 10, 10), 30, 2.4, 0.55)
  chain('thin-cool', by(12, 10, 10), 30, 1.6, 0.55)

  const shown = (is: boolean): Pose => (is ? {} : { ...HIDDEN })
  const at = (x: number, y: number) => new Vector3((x - MX) * S, y * S, 0)
  const pose = (phase: number): Record<string, Pose> => ({
    ...Object.fromEntries(
      (Object.keys(WAYS) as Way[]).map((way) => [
        `flow-${way}`,
        { ...shown(flows(way, phase)), morphs: [0] },
      ]),
    ),
    flame: shown(isBurning(phase)),
    glow: shown(isGlowing(phase)),
    nest: shown(isBlocked(phase)),
    dust: shown(isDusty(phase)),
    'small-wheel': { position: at(VENT.x, VENT.y), rotation: turned('z', -smallFan(phase)) },
    'big-wheel': { position: at(FAN.x, FAN.y), rotation: turned('z', bigFan(phase)) },
  })
  return { bodies, pose, frames: FRAMES, jumps: JUMPS }
}
