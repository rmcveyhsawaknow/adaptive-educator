// The main panel of a small home in its real size, seen from the front. The cut takes away the cover. Two hot bars run
// down the middle, and the breakers sit a little apart, so that the bars can be seen. The ways of the wires and of the
// current are in breaker-panel-motion.ts.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  OctahedronGeometry,
  Path,
  Shape,
  Vector3,
} from 'three'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, turned, vector, workshop } from './parts.ts'
import {
  BAR,
  barOf,
  CIRCUITS,
  FLOOR,
  flowAt,
  FRAMES,
  GROUND,
  groundWire,
  handleAt,
  hotWire,
  lengthOf,
  liveAt,
  LUG,
  mainAt,
  NEUTRAL,
  neutralWire,
  pointAt,
  rounded,
  rowAt,
  serviceHot,
  serviceNeutral,
  WAYS,
  WHEN,
  type Circuit,
  type Number_,
  type Spot,
  type Way,
} from './breaker-panel-motion.ts'

const { PI, min, floor } = Math
const COLORS = {
  box: 0x9aa1a7,
  cover: 0xc3c8cb,
  rail: 0xb9bfc4,
  bar: 0xc9cdd0,
  breaker: 0x59616a,
  handle: 0x111315,
  main: 0x34383d,
  screw: 0xc9a13e,
  lug: 0xd4d8db,
  black: 0x17191c,
  red: 0xb3261e,
  white: 0xf1f0ea,
  copper: 0xc97b4a,
  jacket: 0xe8c94f,
  strap: 0x4fa06a,
  dot: 0xffd23f,
  live: 0xff3b2f,
}
const [WIDE, HIGH, BACK, RIM] = [0.18, -FLOOR, -0.05, 0.045]
const ROWS = 7
const TILT = 0.33
const numbers = Object.keys(CIRCUITS).map(Number) as Number_[]

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, bar, block } = workshop(tier)
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  /** With round corners, but not on the low tier. */
  const slab = (x: number, y: number, z: number, round = 0.002) =>
    tier === 'low' ? new BoxGeometry(x, y, z) : block(x, y, z, round)
  const screw = (x: number, y: number, z: number, r: number) =>
    new CylinderGeometry(r, r, 0.003, by(5, 12, 18)).rotateX(PI / 2).translate(x, y, z)

  /** A round wire along a line, closed at both ends. */
  const wire = (line: readonly Spot[], radius: number, sides = by(4, 9, 14)) => {
    const spots = line.map(vector)
    const rings: Vector3[][] = []
    let side = new Vector3()
    spots.forEach((spot, i) => {
      const way = spots[min(i + 1, spots.length - 1)]!.clone()
        .sub(spots[i ? i - 1 : 0]!)
        .normalize()
      if (!i) side = new Vector3(Math.abs(way.x) < 0.7 ? 1 : 0, Math.abs(way.x) < 0.7 ? 0 : 1, 0)
      side.addScaledVector(way, -side.dot(way)).normalize()
      const over = way.clone().cross(side)
      rings.push(
        Array.from({ length: sides }, (_, k) =>
          spot
            .clone()
            .addScaledVector(side, radius * Math.cos((k / sides) * 2 * PI))
            .addScaledVector(over, radius * Math.sin((k / sides) * 2 * PI)),
        ),
      )
    })
    const places: number[] = []
    const put = (...points: Vector3[]) => places.push(...points.flatMap((p) => p.toArray()))
    for (let k = 0; k < sides; k++) {
      const next = (k + 1) % sides
      for (let i = 0; i + 1 < rings.length; i++) {
        const [a, b, c, d] = [rings[i]![k]!, rings[i]![next]!, rings[i + 1]![next]!, rings[i + 1]![k]!]
        put(a, b, c, a, c, d)
      }
      put(spots[0]!, rings[0]![next]!, rings[0]![k]!)
      put(spots.at(-1)!, rings.at(-1)![k]!, rings.at(-1)![next]!)
    }
    const made = new BufferGeometry()
    made.setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
    made.computeVertexNormals()
    return made
  }
  const bent = (line: readonly Spot[], radius = 0.009) => rounded(line, radius, by(2, 5, 8))

  // --- Box: a back, two sides, a top and a bottom with holes for the wires ---
  const steel = body('box')
  const T = 0.0016
  steel(box(-WIDE, WIDE, -HIGH, HIGH, BACK, BACK + T), 'paint', COLORS.box)
  for (const side of [-1, 1])
    steel(box(...([side * WIDE, side * (WIDE - T)].sort((a, b) => a - b) as [number, number]), -HIGH, HIGH, BACK + T, RIM), 'paint', COLORS.box) // prettier-ignore
  const plate = (y: number, holes: readonly (readonly [number, number, number])[]) => {
    const shape = new Shape()
    shape.moveTo(-WIDE + T, BACK + T)
    shape.lineTo(WIDE - T, BACK + T)
    shape.lineTo(WIDE - T, RIM)
    shape.lineTo(-WIDE + T, RIM)
    shape.closePath()
    for (const [x, z, r] of holes) shape.holes.push(new Path().absarc(x, z, r, 0, 2 * PI, true))
    steel(extruded(shape, T, 0, by(4, 10, 16)).rotateX(PI / 2).translate(0, y, 0), 'paint', COLORS.box) // prettier-ignore
  }
  plate(HIGH - T / 2, [[LUG.one, 0, 0.0085], [LUG.two, 0, 0.0085], [serviceNeutral[0]![0], 0, 0.0085]]) // prettier-ignore
  plate(
    -HIGH + T / 2,
    numbers.map((n) => [CIRCUITS[n].x, 0, 0.0068]),
  )
  // The rails that carry the outer ends of the breakers
  for (const side of [-1, 1]) {
    const middle = side * 0.09
    steel(box(middle - 0.004, middle + 0.004, rowAt(ROWS - 1) - 0.012, 0.108, BACK + T, -0.0035), 'machined', COLORS.rail) // prettier-ignore
  }

  // --- Cover with an opening for each handle ---
  const cover = body('cover')
  const sheet = new Shape()
  const [cw, ch] = [WIDE + 0.012, HIGH + 0.012]
  sheet.moveTo(-cw, -ch)
  sheet.lineTo(cw, -ch)
  sheet.lineTo(cw, ch)
  sheet.lineTo(-cw, ch)
  sheet.closePath()
  const opening = (x0: number, x1: number, y0: number, y1: number) => {
    const hole = new Path()
    hole.moveTo(x0, y0)
    hole.lineTo(x0, y1)
    hole.lineTo(x1, y1)
    hole.lineTo(x1, y0)
    hole.closePath()
    sheet.holes.push(hole)
  }
  opening(-0.02, 0.02, 0.143, 0.187)
  for (const side of [-1, 1]) {
    const [a, b] = [side * 0.03, side * 0.066].sort((p, q) => p - q) as [number, number]
    opening(a, b, rowAt(3) - 0.012, rowAt(0) + 0.012)
  }
  cover(extruded(sheet, 0.002).translate(0, 0, 0.0475), 'paint', COLORS.cover)
  for (const x of [-0.17, 0.17])
    for (const y of [-0.27, 0.27]) cover(screw(x, y, 0.0502, 0.005), 'machined', COLORS.lug)

  // --- Wires from the meter, lugs and main breaker ---
  const thick = body('service-wires')
  for (const which of ['one', 'two'] as const)
    thick(wire(serviceHot(which), 0.0055, by(6, 14, 22)), 'rubber', COLORS.black)
  thick(wire(bent(serviceNeutral, 0.03), 0.0055, by(6, 14, 22)), 'plastic', COLORS.white)
  const lugs = body('lugs')
  for (const which of ['one', 'two'] as const) {
    const x = LUG[which]
    lugs(box(x - 0.0105, x + 0.0105, 0.2065, 0.2235, -0.0145, -0.0058), 'machined', COLORS.lug)
    lugs(box(x - 0.0105, x - 0.0058, 0.2065, 0.2235, -0.0056, 0.0056), 'machined', COLORS.lug)
    lugs(box(x + 0.0058, x + 0.0105, 0.2065, 0.2235, -0.0056, 0.0056), 'machined', COLORS.lug)
    lugs(box(x - 0.0105, x + 0.0105, 0.2065, 0.2235, 0.0058, 0.0115), 'machined', COLORS.lug)
    lugs(screw(x, 0.215, 0.0132, 0.006), 'machined', COLORS.bar)
  }
  const main = body('main-breaker')
  main(block(0.094, 0.08, 0.064, 0.003).translate(0, 0.165, 0.012), 'plastic', COLORS.main)
  main(box(-0.024, 0.024, 0.1385, 0.1915, 0.0445, 0.0455), 'plastic', COLORS.handle)
  body('main-breaker', 'main-handle')(block(0.026, 0.012, 0.03, 0.002).translate(0, 0, 0.015), 'plastic', 0xe8e8e4) // prettier-ignore

  // --- Two hot bars, whose tongues take turns ---
  for (const which of ['one', 'two'] as const) {
    const made = body(`bar-${which}`)
    const x = BAR[which]
    const low = rowAt(ROWS - 1) - 0.012
    made(box(x - 0.005, x + 0.005, low, 0.1245, -0.031, -0.027), 'machined', COLORS.bar)
    for (let row = 0; row < ROWS; row++) {
      if (barOf(row) !== which) continue
      const y = rowAt(row)
      made(box(x - 0.004, x + 0.004, y - 0.006, y + 0.006, -0.0268, -0.0168), 'machined', COLORS.bar)
      made(box(-0.034, 0.034, y - 0.006, y + 0.006, -0.0166, -0.0136), 'machined', COLORS.bar)
      for (const end of [-0.0325, 0.0325])
        made(
          box(end - 0.0015, end + 0.0015, y - 0.006, y + 0.006, -0.0134, -0.0036),
          'machined',
          COLORS.bar,
        )
    }
  }

  // --- Breakers. On is toward the middle of the panel. ---
  const singles = body('single-breakers')
  const double = body('double-breaker')
  const knob = () => new BoxGeometry(0.008, 0.012, 0.026).translate(0, 0, 0.013)
  for (const number of numbers) {
    const { side, rows }: Circuit = CIRCUITS[number]
    const made = rows.length > 1 ? double : singles
    for (const row of rows) {
      const y = rowAt(row)
      made(slab(0.08, 0.0248, 0.0465).translate(side * 0.059, y, 0.0205), 'plastic', COLORS.breaker)
      made(screw(side * 0.0925, y, 0.0453, 0.0036), 'brass', COLORS.screw)
      if (number === 8) continue
      made(
        knob()
          .rotateY(-side * TILT)
          .translate(side * 0.048, y, 0.038),
        'plastic',
        COLORS.handle,
      )
    }
    if (rows.length > 1)
      made(new BoxGeometry(0.006, 0.016, 0.004).translate(0, 0, 0.02).rotateY(-side * TILT).translate(side * 0.048, (rowAt(rows[0]!) + rowAt(rows[1]!)) / 2, 0.038), 'plastic', COLORS.handle) // prettier-ignore
  }
  body('single-breakers', 'handle')(knob(), 'plastic', COLORS.handle)

  // --- Neutral bar, ground bar and the strap between them ---
  const neutral = body('neutral-bar')
  neutral(box(-0.09, NEUTRAL.end, NEUTRAL.y - 0.006, NEUTRAL.y + 0.006, -0.028, -0.0155), 'machined', COLORS.lug) // prettier-ignore
  const ground = body('ground-bar')
  ground(box(-0.093, 0.093, GROUND.y - 0.006, GROUND.y + 0.006, -0.034, -0.0225), 'machined', COLORS.screw)
  for (const x of [-0.08, 0.08]) {
    ground(bar([x, GROUND.y, BACK + T], [x, GROUND.y, -0.0342], 0.004), 'machined', COLORS.lug)
    neutral(bar([x, NEUTRAL.y, BACK + T], [x, NEUTRAL.y, -0.0282], 0.006), 'plastic', COLORS.black)
  }
  body('strap')(box(-0.007, 0.007, GROUND.y + 0.0062, NEUTRAL.y - 0.0062, -0.0275, -0.0235), 'paint', COLORS.strap) // prettier-ignore

  // --- Wires of the circuits, and their cables at the bottom ---
  const wires = body('circuit-wires')
  for (const number of numbers) {
    const { rows, x, neutral: white, ground: bare }: Circuit = CIRCUITS[number]
    rows.forEach((_, pole) =>
      wires(wire(bent(hotWire(number, pole)), 0.0019), 'rubber', pole ? COLORS.red : COLORS.black),
    )
    if (white !== undefined) {
      wires(wire(bent(neutralWire(number)), 0.0019), 'plastic', COLORS.white)
      neutral(screw(white, NEUTRAL.y, -0.0138, 0.0036), 'machined', COLORS.bar)
    }
    wires(wire(bent(groundWire(number), 0.006), 0.0012), 'brass', COLORS.copper)
    ground(screw(bare, GROUND.y, -0.0208, 0.0036), 'machined', COLORS.bar)
    wires(slab(0.0085, 0.052, 0.0205, 0.004).translate(x, -0.317, 0), 'plastic', COLORS.jacket)
  }

  // --- Dots for the current: one body for each way, in which every dot moves on to the place of the next ---
  const chain = (way: Way, pitch: number, radius: number, laps: number) => {
    const line = rounded(WAYS[way], 0.009, by(3, 6, 8))
    const full = lengthOf(line)
    const count = floor(full / pitch)
    const spots = Array.from({ length: count + 1 }, (_, i) => vector(pointAt(line, min((i * full) / count, full - 1e-6)))) // prettier-ignore
    // A dot has to be thicker than the wire that it runs along.
    const radii = spots.map(({ x, y, z }) =>
      y > LUG.y - 0.004 || x > 0.155 || (x > NEUTRAL.end && z < -0.018) ? 0.0074 : radius,
    )
    const made = body('current', `flow-${way}`, true)
    for (const [i, spot] of spots.slice(0, count).entries())
      made(new IcosahedronGeometry(radii[i], by(0, 1, 2)).translate(spot.x, spot.y, spot.z), 'spark', COLORS.dot, { smooth: tier !== 'low' }) // prettier-ignore
    const one: Body = bodies.at(-1)!
    one.laps = laps
    one.morphs = [
      (point) => {
        let [best, at] = [Infinity, 0]
        for (let i = 0; i < count; i++) {
          const far = Math.abs(point.distanceTo(spots[i]!) - radii[i]!)
          if (far < best) [best, at] = [far, i]
        }
        return point
          .clone()
          .sub(spots[at]!)
          .multiplyScalar(radii[at + 1]! / radii[at]!)
          .add(spots[at + 1]!)
      },
    ]
  }
  chain('one', by(0.055, 0.032, 0.032), 0.0036, 80)
  chain('both', by(0.055, 0.032, 0.032), 0.0036, 80)
  chain('even', by(0.055, 0.032, 0.032), 0.0036, 80)
  chain('fault', by(0.03, 0.0135, 0.0135), 0.0042, 400)

  // --- Red marks on what is live ---
  const mark = (made: ReturnType<typeof body>, x: number, y: number, z: number, r = 0.0062) =>
    made(new OctahedronGeometry(r).scale(1, 1.3, 0.7).translate(x, y, z), 'spark', COLORS.live)
  const always = body('live-marks', 'live-service', true)
  for (const x of [LUG.one, LUG.two])
    for (const y of [0.325, 0.265, 0.215]) mark(always, x, y, y < 0.22 ? 0.0165 : 0.0075, 0.008)
  const bars = body('live-marks', 'live-bars', true)
  for (const y of [0.108, 0.03, -0.022, -0.068]) for (const x of [BAR.one, BAR.two]) mark(bars, x, y, -0.024) // prettier-ignore
  const eight = body('live-marks', 'live-eight', true)
  for (const number of numbers)
    CIRCUITS[number].rows.forEach((row, pole) =>
      mark(number === 8 ? eight : bars, hotWire(number, pole)[1]![0], rowAt(row) - 0.026, 0.0005, 0.005),
    )

  const pose = (phase: number): Record<string, Pose> => {
    const flows = flowAt(phase)
    const live = liveAt(phase)
    const dots = (Object.keys(WAYS) as Way[]).map((way): [string, Pose] => [
      `flow-${way}`,
      { ...(flows === way ? {} : HIDDEN), morphs: [0] },
    ])
    return {
      ...Object.fromEntries(dots),
      'main-handle': {
        position: new Vector3(0, 0.165, 0.036),
        rotation: turned('x', -mainAt(phase) * TILT),
      },
      handle: {
        position: new Vector3(0.048, rowAt(3), 0.038),
        rotation: turned('y', -handleAt(phase) * TILT),
      },
      'live-bars': live.bars ? {} : { ...HIDDEN },
      'live-eight': live.eight ? {} : { ...HIDDEN },
    }
  }
  const { one, both, even, fault, reset, mainOff } = WHEN
  const jumps = [...one, ...both, ...even, ...fault, reset, mainOff[0], mainOff[1] + 0.01]
  return { bodies, pose, frames: FRAMES, jumps }
}
