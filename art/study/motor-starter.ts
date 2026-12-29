// A motor starter: a contactor, which is a switch worked by a magnet, and an overload relay below it. All moving parts
// slide sideways here, so that the learner sees them from the front. How they move is in motor-starter-motion.ts.
import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  IcosahedronGeometry,
  Path,
  Shape,
  Vector3,
} from 'three'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, workshop } from './parts.ts'
import {
  bentAt,
  BIMETAL,
  coilAt,
  FRAMES,
  GAP,
  HOLD,
  isClosed,
  isTooMuch,
  isTripped,
  openAt,
  lengthOf,
  pointAt,
  POLES,
  pulledAt,
  PUSH,
  rounded,
  STRIP,
  TIP,
  TRIP,
  WAYS,
  WHEN,
  type Spot,
} from './motor-starter-motion.ts'

const { PI, sin, cos } = Math
const COLORS = {
  case: 0x3f4a54,
  relay: 0x56636e,
  iron: 0x9aa7b1,
  core: 0xb9c3ca,
  copper: 0xc77b45,
  winding: 0xb5622d,
  silver: 0xe8ecee,
  carrier: 0xc9573c,
  spring: 0xe3e6e8,
  steel: 0xb9bfc4,
  brass: 0xc9a13e,
  warm: 0xd9dde0,
  blue: 0x2f6fb0,
  yellow: 0xf2c230,
  slider: 0xf0ead8,
  field: 0x3f8fd0,
  flow: 0xffd23c,
  high: 0xff7a2a,
  glow: 0xff6a22,
  base: 0x8b9197,
}
/** The colors that wires of 480 volts often have in the US. */
const WIRES = [0x7a4a2a, 0xe07b2a, 0xe8c832]

export function build(tier: Tier): StudySource {
  const { by, bodies, body: start, extruded, bar, tube, block } = workshop(tier)
  /** On the low tier, a body has one surface only, the one of its first piece. That saves draw calls. */
  const body = (...named: Parameters<typeof start>): ReturnType<typeof start> => {
    const add = start(...named)
    let only: Parameters<typeof add>[1] | undefined
    return (geometry, surface, color, more) =>
      add(geometry, tier === 'low' ? (only ??= surface) : surface, color, more)
  }
  /** A box given by its sides. */
  const box = (x: readonly [number, number], y: readonly [number, number], z: readonly [number, number], round = 0.001) => // prettier-ignore
    (tier === 'low' ? new BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]) : block(x[1] - x[0], y[1] - y[0], z[1] - z[0], round)).translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2) // prettier-ignore

  // --- Two cases, each with walls around and a plate at the front and at the back ---
  const caseOf = (
    part: string,
    x: readonly [number, number],
    y: readonly [number, number],
    color: number,
  ) => {
    const add = body(part)
    const wall = 0.006
    const outline = (inset: number, kind: Shape | Path) => {
      const [a, b, c, d] = [x[0] + inset, x[1] - inset, y[0] + inset, y[1] - inset]
      kind.moveTo(a, c)
      kind.lineTo(b, c)
      kind.lineTo(b, d)
      kind.lineTo(a, d)
      kind.closePath()
      return kind
    }
    const frame = outline(0, new Shape()) as Shape
    frame.holes.push(outline(wall, new Path()))
    add(extruded(frame, 0.09), 'plastic', color)
    for (const z of [-1, 1] as const) add(box(x, y, [z * 0.048 - 0.003, z * 0.048 + 0.003]), 'plastic', color) // prettier-ignore
  }
  caseOf('housing', [-0.24, 0.155], [-0.088, 0.13], COLORS.case)
  caseOf('relay-case', [-0.115, 0.155], [-0.245, -0.091], COLORS.relay)
  // What a real one shows on its front: ribs between the poles, a label, and the dial for the current of the motor
  const front = body('housing', 'front')
  for (const x of [-0.115, -0.0405, 0.0145, 0.0765, 0.14])
    front(box([x - 0.002, x + 0.002], [0.062, 0.122], [0.05, 0.057]), 'plastic', COLORS.case)
  front(box([-0.225, -0.13], [-0.045, 0.045], [0.05, 0.06], 0.004), 'plastic', COLORS.case)
  front(box([-0.09, 0.13], [-0.03, 0.012], [0.05, 0.0525]), 'plastic', COLORS.slider)
  const dial = body('relay-case', 'dial')
  const round = (r: number, x: number, from: number, to: number) =>
    new CylinderGeometry(r, r, to - from, by(12, 20, 48)).rotateX(PI / 2).translate(x, -0.165, (from + to) / 2) // prettier-ignore
  dial(round(0.03, -0.04, 0.05, 0.054), 'plastic', COLORS.slider)
  dial(round(0.02, -0.04, 0.054, 0.062), 'plastic', COLORS.blue)
  dial(box([-0.0415, -0.0385], [-0.163, -0.147], [0.061, 0.0635]), 'plastic', COLORS.slider)
  dial(box([0.03, 0.125], [-0.195, -0.135], [0.05, 0.0525]), 'plastic', COLORS.slider)
  const base = body('base')
  base(box([-0.265, 0.18], [-0.27, 0.155], [-0.064, -0.052]), 'cast', COLORS.base)

  // --- The magnet: an iron core like the letter E, its coil, and the core that moves ---
  const core = body('fixed-core')
  core(box([-0.224, -0.204], [-0.062, 0.062], [-0.02, 0.02]), 'machined', COLORS.iron)
  for (const [y, half] of [
    [-0.053, 0.009],
    [0, 0.013],
    [0.053, 0.009],
  ] as const)
    // prettier-ignore
    core(box([-0.205, -0.15], [y - half, y + half], [-0.02, 0.02]), 'machined', COLORS.iron)
  const coil = body('coil')
  const ring = (outer: number, inner: number, long: number, middle: number) => {
    const shape = new Shape()
    shape.moveTo(-outer, -outer)
    shape.lineTo(outer, -outer)
    shape.lineTo(outer, outer)
    shape.lineTo(-outer, outer)
    shape.closePath()
    const hole = new Path()
    hole.moveTo(-inner, -inner)
    hole.lineTo(inner, -inner)
    hole.lineTo(inner, inner)
    hole.lineTo(-inner, inner)
    hole.closePath()
    shape.holes.push(hole)
    return extruded(shape, long)
      .rotateY(PI / 2)
      .translate(middle, 0, 0)
  }
  const turns = by(3, 6, 9)
  for (let i = 0; i < turns; i++)
    coil(ring(0.0395, 0.0225, 0.036 / turns - 0.0007, -0.197 + (0.036 * (i + 0.5)) / turns), 'machined', COLORS.winding) // prettier-ignore
  const spool = body('coil', 'spool')
  for (const x of [-0.1995, -0.1585]) spool(ring(0.042, 0.0215, 0.003, x), 'plastic', COLORS.slider)

  // All of this moves together. It is drawn pulled in.
  const moving = body('moving-core')
  moving(box([-0.1495, -0.133], [-0.082, 0.082], [-0.02, 0.02]), 'machined', COLORS.core)
  const carrier = body('carrier')
  carrier(box([-0.133, HOLD + 0.016], [-0.009, 0.009], [-0.008, 0.008]), 'plastic', COLORS.carrier)
  const bridge = (part: string, name: string, at: number, wide: number) => {
    const add = body(part, name)
    add(box([at - 0.004, at + 0.004], [-TIP - 0.01, TIP + 0.01], [-wide, wide]), 'machined', COLORS.copper) // prettier-ignore
    for (const y of [-TIP, TIP])
      add(new CylinderGeometry(wide * 0.62, wide * 0.62, 0.004, by(8, 14, 28)).rotateZ(PI / 2).translate(at - 0.006, y, 0), 'machined', COLORS.silver) // prettier-ignore
  }
  POLES.forEach((at, i) => bridge('bridges', `bridge-${i}`, at, 0.0115))
  bridge('holding-contact', 'bridge-hold', HOLD, 0.0075)

  // --- Springs that push the moving core back. They are drawn at rest, and get shorter. ---
  const rest = { from: -0.224, long: 0.0745 + GAP }
  const coiled = (radius: number, wire: number, rounds: number, long: number) => {
    const n = by(7, 11, 18) * rounds
    const points = Array.from({ length: n + 1 }, (_, i) => {
      const turn = (i / n) * rounds * 2 * PI
      return new Vector3((long * i) / n, radius * cos(turn), radius * sin(turn))
    })
    return tube(new CatmullRomCurve3(points), wire, n * by(1, 1, 2), by(3, 6, 8))
  }
  const springs = [-0.072, 0.072].map((y, i) => {
    body('springs', `spring-${i}`)(coiled(0.0065, 0.0012, 6, rest.long), 'machined', COLORS.spring)
    return { name: `spring-${i}`, y }
  })
  const seats = body('springs', 'seats')
  for (const { y } of springs)
    seats(box([-0.234, -0.224], [y - 0.0095, y + 0.0095], [-0.012, 0.012]), 'plastic', COLORS.slider) // prettier-ignore

  // --- Copper strips with silver contacts ---
  const strips = body('fixed-contacts')
  const button = (add: ReturnType<typeof start>, pole: number, y: number, r: number) =>
    add(new CylinderGeometry(r, r, 0.004, by(8, 14, 28)).rotateZ(PI / 2).translate(pole - 0.01, y, 0), 'machined', COLORS.silver) // prettier-ignore
  const strip = (add: ReturnType<typeof start>, pole: number, top: number, end: number, wide: number) => {
    const at = pole - 0.0145
    add(box([at - 0.0025, at + 0.0025], [TIP - 0.01, top], [-wide, wide]), 'machined', COLORS.copper)
    add(box([at - 0.0025, at + 0.0025], [end, -TIP + 0.01], [-wide, wide]), 'machined', COLORS.copper)
    for (const y of [TIP, -TIP]) button(add, pole, y, wide * 0.62)
  }
  for (const pole of POLES) strip(strips, pole, 0.16, -0.12, 0.0105)
  strip(body('holding-contact', 'hold-strips'), HOLD, 0.105, -0.07, 0.0068)

  // --- Terminals and wires ---
  const terminals = body('terminals')
  const wires = body('wires')
  POLES.forEach((pole, i) => {
    const x = pole + STRIP + 0.0035
    for (const y of [0.145, -0.258]) {
      terminals(box([x - 0.012, x + 0.012], [y - 0.011, y + 0.011], [-0.012, 0.012], 0.002), 'brass', COLORS.brass) // prettier-ignore
      terminals(new CylinderGeometry(0.0065, 0.0065, 0.005, by(8, 14, 28)).rotateX(PI / 2).translate(x, y, 0.0145), 'machined', COLORS.steel) // prettier-ignore
      const way = Math.sign(y)
      wires(bar([x, y + way * 0.008, 0], [x, y + way * 0.075, 0], 0.0072), 'plastic', WIRES[i]!)
      wires(bar([x, y + way * 0.07, 0], [x, y + way * 0.088, 0], 0.0042), 'machined', COLORS.copper)
    }
  })

  // --- Overload relay: a heater around a strip of two metals in each line, a slider and a small contact ---
  const heaters = body('heaters')
  const glow = body('glow', 'glow', true)
  const heights = { from: -0.188, long: 0.05 }
  const around = (pole: number, wire: number) =>
    coiled(0.0105, wire, 4, heights.long)
      .rotateZ(PI / 2)
      .translate(pole - 0.0145, heights.from, 0)
  POLES.forEach((pole, i) => {
    const x = pole - 0.0145
    heaters(around(pole, 0.0019), 'machined', COLORS.copper)
    glow(around(pole, 0.0024), 'plastic', COLORS.glow)
    // From the heater down to the terminal, behind the strip
    heaters(box([x - 0.0035, x + 0.0035], [-0.255, -0.186], [-0.0135, -0.0095]), 'machined', COLORS.copper) // prettier-ignore
    heaters(box([x - 0.0035, x + 0.0035], [-0.14, -0.108], [-0.0135, -0.0085]), 'machined', COLORS.copper) // prettier-ignore
    const pair = body('bimetals', `bimetal-${i}`)
    const { foot, tip } = BIMETAL
    const parts = by(3, 6, 8)
    for (let k = 0; k < parts; k++) {
      const y = [foot + ((tip - foot) * k) / parts, foot + ((tip - foot) * (k + 1)) / parts] as const
      pair(box([x - 0.0026, x], y, [-0.005, 0.005], 0.0001), 'brass', COLORS.brass)
      pair(box([x, x + 0.0026], y, [-0.005, 0.005], 0.0001), 'machined', COLORS.warm)
    }
    pair(box([x - 0.007, x + 0.007], [foot - 0.008, foot], [-0.007, 0.007]), 'plastic', COLORS.slider)
    const one: Body = bodies.at(-1)!
    one.morphs = [
      (point) => {
        const up = Math.max(0, (point.y - foot) / (tip - foot))
        return point.clone().add(new Vector3(PUSH * up * up, 0, 0))
      },
    ]
  })
  const slider = body('slider')
  slider(box([POLES[0] - 0.02, 0.099], [-0.105, -0.0975], [0.006, 0.0105]), 'plastic', COLORS.slider)
  for (const pole of POLES)
    slider(box([pole - 0.0115, pole - 0.0075], [-0.115, -0.0975], [-0.005, 0.0105]), 'plastic', COLORS.slider) // prettier-ignore
  const small = body('trip-contact')
  small(box([0.096, 0.1], [-0.17, -0.122], [-0.006, 0.006]), 'machined', COLORS.copper)
  small(new CylinderGeometry(0.0045, 0.0045, 0.004, by(8, 14, 28)).rotateZ(PI / 2).translate(0.102, -0.128, 0), 'machined', COLORS.silver) // prettier-ignore
  small(box([0.094, 0.118], [-0.222, -0.17], [-0.009, 0.009]), 'plastic', COLORS.slider)
  const leaf = body('trip-contact', 'leaf')
  leaf(box([0.108, 0.111], [-0.17, -0.099], [-0.006, 0.006]), 'machined', COLORS.copper)
  leaf(new CylinderGeometry(0.0045, 0.0045, 0.004, by(8, 14, 28)).rotateZ(PI / 2).translate(0.106, -0.128, 0), 'machined', COLORS.silver) // prettier-ignore
  const spread: Body = bodies.at(-1)!
  spread.morphs = [
    (point) => {
      const up = Math.max(0, (point.y + 0.17) / 0.071)
      return point.clone().add(new Vector3(0.0125 * up, 0, 0))
    },
  ]
  const reset = body('reset-button')
  reset(box([0.128, 0.166], [-0.139, -0.125], [-0.007, 0.007], 0.003), 'plastic', COLORS.blue)

  // --- The field of the magnet: two loops through the iron ---
  const field = body('field', 'field', true)
  for (const way of [-1, 1]) {
    const loop = [[-0.214, 0.004], [-0.142, 0.004], [-0.142, 0.053], [-0.214, 0.053]] as const // prettier-ignore
    for (const z of [0.0225]) {
      loop.forEach(([x, y], i) => {
        const [toX, toY] = loop[(i + 1) % loop.length]!
        field(bar([x, way * y, z], [toX, way * toY, z], 0.0017, 0.0017, by(5, 6, 10)), 'plastic', COLORS.field) // prettier-ignore
      })
    }
  }

  // --- Current. The balls go on by one place, again and again. ---
  const flowing = (
    part: string,
    name: string,
    list: readonly Spot[][],
    laps: number,
    r: number,
    gap: number,
    color: number,
  ) => {
    // prettier-ignore
    const made = body(part, name, true)
    const all = list.map((way) => {
      const line = rounded(way, 0.004, 3)
      const n = Math.max(2, Math.round(lengthOf(line) / gap))
      return Array.from({ length: n + 1 }, (_, i) => new Vector3(...pointAt(line, (lengthOf(line) * i) / n))) // prettier-ignore
    })
    for (const spots of all)
      for (const spot of spots.slice(0, -1))
        made(new IcosahedronGeometry(r, by(0, 1, 2)).translate(...spot.toArray()), 'plastic', color, { smooth: tier !== 'low' }) // prettier-ignore
    const one: Body = bodies.at(-1)!
    one.laps = laps
    one.morphs = [
      (point) => {
        let [best, go] = [Infinity, new Vector3()]
        for (const spots of all)
          for (let i = 0; i + 1 < spots.length; i++) {
            const away = point.distanceTo(spots[i]!)
            if (away < best) [best, go] = [away, spots[i + 1]!.clone().sub(spots[i]!)]
          }
        return point.clone().add(go)
      },
    ]
  }
  flowing('current', 'flow', WAYS.main, 40, 0.0036, by(0.03, 0.025, 0.022), COLORS.flow)
  flowing('current', 'flow-high', WAYS.main, 80, 0.0052, by(0.022, 0.02, 0.0165), COLORS.high)
  flowing('current', 'flow-hold', WAYS.hold, 40, 0.0026, by(0.022, 0.016, 0.016), COLORS.flow)

  const seen = (on: boolean): Pose => (on ? {} : { ...HIDDEN })
  const pose = (phase: number): Record<string, Pose> => {
    const pulled = pulledAt(phase)
    const slide: Pose = { position: new Vector3((1 - pulled) * GAP, 0, 0) }
    const bent = bentAt(phase)
    const [closed, high] = [isClosed(phase), isTooMuch(phase)]
    const poses: Record<string, Pose> = {
      'moving-core': slide,
      carrier: slide,
      'bridge-0': slide,
      'bridge-1': slide,
      'bridge-2': slide,
      'bridge-hold': slide,
      slider: { position: new Vector3(PUSH * bent, 0, 0) },
      leaf: { morphs: [openAt(phase)] },
      'reset-button': { position: new Vector3(isTripped(phase) ? 0.006 : 0, 0, 0) },
      glow: seen(high && bent > TRIP * 0.4),
      field: seen(coilAt(phase)),
      flow: { ...seen(closed && !high), morphs: [0] },
      'flow-high': { ...seen(closed && high), morphs: [0] },
      'flow-hold': { ...seen(closed), morphs: [0] },
    }
    for (const i of POLES.keys()) poses[`bimetal-${i}`] = { morphs: [bent] }
    for (const { name, y } of springs)
      poses[name] = {
        position: new Vector3(rest.from, y, 0),
        scale: new Vector3((rest.long - GAP * pulled) / rest.long, 1, 1),
      }
    return poses
  }
  return { bodies, pose, frames: FRAMES, jumps: Object.values(WHEN) }
}
