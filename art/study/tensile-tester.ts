// A machine that pulls a steel sample until it breaks: a base with a motor, two screws in columns, a crosshead with a
// load cell, and two grips with wedges. The front is cut away through the middle of the screws. When what happens is in
// tensile-tester-motion.ts.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Quaternion,
  Shape,
  Vector2,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { BREAKS_AT, FRAMES, JUMPS, NECKS_AT, test } from './tensile-tester-motion.ts'

const { PI, cos, sin, max, min, sqrt } = Math
/** One millimeter of the machine, in meters of the model. */
const S = 0.0004
const COLORS = {
  cover: 0xd7dce0,
  base: 0x5b6975,
  crosshead: 0x8a97a3,
  steel: 0xb9c0c7,
  screw: 0xc9ced3,
  nut: 0xd8b25a,
  motor: 0x3d4650,
  belt: 0x23272c,
  wheel: 0x9aa4ad,
  cell: 0x2f6fb0,
  foil: 0xd9822b,
  grip: 0x6b7783,
  wedge: 0xe0a93b,
  sample: 0xc9d3dc,
  mark: 0x1f2933,
  gauge: 0xb23a48,
}
/** Heights in millimeters. The ends of the sample sit in the grips, and its thin part is between them. */
const Y = { base: 150, low: [296, 310] as const, high: [410, 424] as const, top: 860 }
/** Where the screws stand, to the left and right. */
const SIDE = 190
const PITCH = 16
/** The sample is thickest in the grips. */
const HEAD = 13.5
const THIN = 8

type Line = [x: number, y: number][]

export function build(tier: Tier): StudySource {
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name = part, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, crease = 35) =>
      void made.pieces.push({ geometry, surface, color, crease })
  }
  const round = by(16, 36, 64)
  const box = (x: number, y1: number, y2: number, z: number, wide: number, deep: number) =>
    new BoxGeometry(wide, y2 - y1, deep).translate(x, (y1 + y2) / 2, z)
  const rod = (radius: number, y1: number, y2: number, x = 0, z = 0, sides = round) =>
    new CylinderGeometry(radius, radius, y2 - y1, sides).translate(x, (y1 + y2) / 2, z)
  const lathe = (line: Line, sides = round) =>
    new LatheGeometry(
      line.map(([x, y]) => new Vector2(x, y)),
      sides,
    )
  /** A ring with a hole for a screw or a post. */
  const ring = (inner: number, outer: number, y1: number, y2: number, x = 0, z = 0) =>
    lathe([
      [inner, y1],
      [outer, y1],
      [outer, y2],
      [inner, y2],
      [inner, y1],
    ]).translate(x, 0, z)
  const slab = (line: Line, deep: number) =>
    new ExtrudeGeometry(new Shape(line.map(([x, y]) => new Vector2(x, y))), {
      depth: deep,
      bevelEnabled: false,
    }).translate(0, 0, -deep / 2)
  const mirror = (line: Line): Line => line.map(([x, y]): [number, number] => [-x, y]).reverse()

  // --- Base: six panels around a hollow, so that the cut shows the drive ---
  const base = body('base')
  base(box(0, 140, Y.base, 0, 480, 240), 'paint', COLORS.base)
  base(box(0, 0, 10, 0, 480, 240), 'paint', COLORS.base)
  for (const side of [-1, 1]) base(box(side * 235, 10.3, 139.7, 0, 10, 240), 'paint', COLORS.base)
  for (const side of [-1, 1]) base(box(0, 10.3, 139.7, side * 115, 459.4, 10), 'paint', COLORS.base)
  for (const x of [-200, 200])
    for (const z of [-90, 90]) base(rod(18, -14, -0.3, x, z), 'rubber', COLORS.belt)

  // --- Drive: a motor turns both screws with a toothed belt ---
  const MOTOR_Z = -62
  body('motor')(rod(40, 56, 132, 0, MOTOR_Z), 'dark-steel', COLORS.motor)
  bodies.at(-1)!.pieces.push(
    ...[62, 126].map((y) => ({
      geometry: rod(42, y - 4, y + 4, 0, MOTOR_Z),
      surface: 'machined' as const,
      color: COLORS.steel,
    })),
  )
  body('motor', 'motor-feet')(box(0, 10.3, 14, MOTOR_Z, 90, 60), 'dark-steel', COLORS.motor)
  const wheel = { around: 24, y1: 30, y2: 46 }
  const pulley = (name: string) => {
    const add = body('belt', name)
    add(rod(wheel.around, wheel.y1 - 3, wheel.y2 + 3), 'machined', COLORS.wheel)
    // A line across the lower face and the rim, so that the turning shows
    add(box(0, wheel.y2 + 3.3, wheel.y2 + 5, 0, 2 * wheel.around - 8, 5), 'dark-steel', COLORS.motor)
    return add
  }
  pulley('wheel-motor')(rod(8, 14.5, 55.7), 'machined', COLORS.steel)
  pulley('wheel-left')
  pulley('wheel-right')
  {
    // The belt runs around the three wheels, 3 mm thick
    const reach = wheel.around + 0.4
    const loop = (r: number) => {
      const centers: Line = [
        [-SIDE, 0],
        [SIDE, 0],
        [0, -MOTOR_Z],
      ]
      // Seen from below, so that z points up. Straight parts, and arcs between them
      const points: Line = []
      const n = by(5, 10, 18)
      centers.forEach((center, i) => {
        const before = centers[(i + 2) % 3]!
        const after = centers[(i + 1) % 3]!
        const out = (a: Line[number], b: Line[number]) => Math.atan2(-(b[0] - a[0]), b[1] - a[1])
        const from = out(before, center)
        let to = out(center, after)
        while (to < from) to += 2 * PI
        for (let k = 0; k <= n; k++) {
          const a = from + ((to - from) * k) / n
          points.push([center[0] + r * cos(a), center[1] + r * sin(a)])
        }
      })
      return points.map(([x, y]) => new Vector2(x, y))
    }
    const shape = new Shape(loop(reach + 3))
    shape.holes.push(new Shape(loop(reach)))
    body('belt', 'belt-loop')(
      new ExtrudeGeometry(shape, { depth: wheel.y2 - wheel.y1, bevelEnabled: false })
        // x stays, the plane lies flat, and what was up points to the back
        .rotateX(-PI / 2)
        .translate(0, wheel.y1, 0),
      'rubber',
      COLORS.belt,
    )
  }

  // --- Screws, from the wheels to the top plate ---
  const threaded = (name: string) => {
    const add = body('screws', name)
    add(rod(9, 50.5, Y.top - 0.3, 0, 0, by(10, 20, 32)), 'machined', COLORS.screw)
    const per = by(7, 14, 26)
    const [from, to] = [170, 845]
    const steps = Math.round(((to - from) / PITCH) * per)
    const [points, faces]: [number[], number[]] = [[], []]
    for (let i = 0; i <= steps; i++) {
      const y = from + ((to - from) * i) / steps
      const a = (2 * PI * i) / per
      const crest = 9 + 3 * min(1, i / per, (steps - i) / per)
      for (const [r, up] of [
        [8.6, -4.6],
        [crest, -2.6],
        [crest, 2.6],
        [8.6, 4.6],
      ] as const)
        points.push(r * sin(a), y + up, r * cos(a))
    }
    for (let i = 0; i < steps; i++)
      for (const k of [0, 1, 2]) {
        const a = 4 * i + k
        faces.push(a, a + 4, a + 1, a + 1, a + 4, a + 5)
      }
    const ridge = new BufferGeometry()
    ridge.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
    ridge.setIndex(faces)
    ridge.computeVertexNormals()
    add(ridge, 'machined', COLORS.screw, 40)
  }
  threaded('screw-left')
  threaded('screw-right')

  // --- Columns: covers that are open to the middle, and a plate on top ---
  const columns = body('columns')
  for (const side of [-1, 1]) {
    for (const z of [-1, 1])
      columns(box(side * (SIDE + 2), Y.base + 0.3, Y.top - 0.3, z * 42, 72, 5), 'paint', COLORS.cover)
    columns(box(side * (SIDE + 35.5), Y.base + 0.3, Y.top - 0.3, 0, 5, 78.4), 'paint', COLORS.cover)
  }
  columns(box(0, Y.top, Y.top + 32, 0, 470, 100), 'paint', COLORS.base)

  // --- Crosshead with a nut at each end ---
  body('crosshead')(box(0, 610, 680, 0, 2 * (SIDE - 31), 64), 'paint', COLORS.crosshead)
  const nuts = body('nuts')
  for (const side of [-1, 1]) {
    nuts(ring(12.6, 30.6, 612, 678, side * SIDE), 'brass', COLORS.nut)
  }

  // --- Load cell: a can around a steel post with thin foil on it ---
  body('load-cell')(
    lathe([
      [15.4, 562],
      [46, 562],
      [46, 609.6],
      [15.4, 609.6],
      [15.4, 604],
      [41, 604],
      [41, 567.6],
      [15.4, 567.6],
      [15.4, 562],
    ]),
    'paint',
    COLORS.cell,
  )
  const post = body('foils', 'foils')
  post(rod(15, 550.4, 609.6), 'machined', COLORS.steel)
  for (const x of [-6, 6]) post(box(x, 573, 599, 15, 7, 1.4), 'dark-steel', COLORS.foil)

  // --- Grips: a block with a hollow that gets narrow toward the sample, and two wedges in it ---
  /** The upper one. The lower one is the same, upside down. */
  const flip = (y: number) => 720 - y
  const housing: Line = [
    [-50, 550],
    [-50, 440],
    [-23, 440],
    [-36, 526],
    [36, 526],
    [23, 440],
    [50, 440],
    [50, 550],
  ]
  const wedge: Line = [
    [14.2, 443],
    [22.8, 443],
    [34, 517],
    [14.2, 517],
  ]
  const turnOver = (line: Line): Line => line.map(([x, y]): [number, number] => [x, flip(y)]).reverse()
  for (const [name, turn] of [
    ['upper', (line: Line) => line],
    ['lower', turnOver],
  ] as const) {
    const grip = body('grips', `${name}-grip`)
    grip(slab(turn([...housing].reverse()), 50), 'dark-steel', COLORS.grip)
    const [y1, y2] = name === 'upper' ? [440, 550] : [170, 280]
    for (const z of [-1, 1]) grip(box(0, y1, y2, z * 29.3, 100, 8), 'dark-steel', COLORS.grip)
    const pair = body('wedges', `${name}-wedges`)
    for (const line of [wedge, mirror(wedge)]) pair(slab(turn(line), 44), 'brass', COLORS.wedge)
  }
  // The lower grip stands on the base
  body('grips', 'foot')(rod(24, Y.base + 0.3, 169.7), 'machined', COLORS.steel)

  // --- Sample. It is stored at the start, and its morphs stretch it ---
  const [low, high] = [Y.low[0], Y.high[1]]
  const long = high - low
  const middle = (low + high) / 2
  /** The stretch of the thin part in millimeters, for a strain in percent of the length between the marks. */
  const more = (strain: number) => (strain / 100) * (Y.high[0] - Y.low[1])
  const EVEN = more(NECKS_AT)
  const NECK = more(BREAKS_AT - NECKS_AT)
  /** From 0 at the lower end of the thin part to 1 at its upper end. */
  const share = (y: number) => min(max((y - low) / long, 0), 1)
  const thinner = 1 / sqrt(1 + NECKS_AT / 100)
  const bell = (y: number) => Math.exp(-(((y - middle) / 11) ** 2))
  /** Where most of the last stretch happens. */
  const late = (y: number) => 1 / (1 + Math.exp(-(y - middle) / 6))
  const edge = (y: number) => min(1, max(0, min(y - low, high - y) / 8))
  const NARROW = 0.62
  const evenly = (y: number, r: number) => ({
    y: y + EVEN * share(y),
    r: r * (1 - (1 - thinner) * edge(y)),
  })
  const necked = (y: number, r: number) => {
    const before = evenly(y, r)
    return { y: before.y + NECK * late(y), r: before.r * (1 - (1 - NARROW) * bell(y)) }
  }
  type Bend = (y: number, r: number) => { y: number; r: number }
  const bend = (to: Bend, from: Bend) => (point: Vector3) => {
    const [y, r] = [point.y / S, Math.hypot(point.x, point.z) / S]
    const [a, b] = [from(y, r), to(y, r)]
    const k = r < 1e-6 ? 1 : max(r + b.r - a.r, 0) / r
    return new Vector3(point.x * k, point.y + (b.y - a.y) * S, point.z * k)
  }
  const stay: Bend = (y, r) => ({ y, r })
  const rows = by(16, 32, 56)
  const heights = Array.from({ length: rows + 1 }, (_, i) => low + (long * i) / rows)
  /** From the foot to the top: end, slope, thin part, slope, end. */
  const foot: Line = [
    [0, 205],
    [HEAD, 205],
    [HEAD, 279],
    [THIN + 1.6, 290],
  ]
  const outline: Line = [
    ...foot,
    ...heights.map((y): [number, number] => [THIN, y]),
    ...foot.map(([x, y]): [number, number] => [x, flip(y)]).reverse(),
  ]
  const whole = body('sample', 'sample', {
    morphs: [bend(evenly, stay), bend(necked, evenly)],
    unshaded: true,
  })
  whole(lathe(outline), 'machined', COLORS.sample, 60)
  /** Two rings show the length that is measured. */
  const marks = (add: ReturnType<typeof body>, y: number, r: number) =>
    add(ring(r - 0.6, r + 0.25, y - 1, y + 1), 'dark-steel', COLORS.mark)
  marks(whole, Y.low[1], THIN)
  marks(whole, Y.high[0], THIN)
  // The two pieces, at the shape that the sample had last. One ends in a cup and the other in a cone
  const last = heights.map((y): [number, number] => {
    const at = necked(y, THIN)
    return [at.r, at.y]
  })
  const breakAt = necked(middle, THIN)
  const rim = breakAt.r * 0.98
  const lower = body('sample', 'lower-piece', { unshaded: true })
  lower(
    lathe([
      ...foot,
      ...last.filter(([, y]) => y < breakAt.y - 0.6),
      [rim, breakAt.y + 1],
      [rim * 0.62, breakAt.y - 1.6],
      [0, breakAt.y - 1.6],
    ]),
    'machined',
    COLORS.sample,
    40,
  )
  marks(lower, necked(Y.low[1], THIN).y, necked(Y.low[1], THIN).r)
  const TOP = EVEN + NECK
  const upper = body('sample', 'upper-piece', { unshaded: true })
  upper(
    lathe([
      [0, breakAt.y - 1.6],
      [rim * 0.62, breakAt.y - 1.6],
      [rim, breakAt.y + 1],
      ...last.filter(([, y]) => y > breakAt.y + 1.4),
      ...foot.map(([x, y]): [number, number] => [x, flip(y) + TOP]).reverse(),
    ]),
    'machined',
    COLORS.sample,
    40,
  )
  marks(upper, necked(Y.high[0], THIN).y, necked(Y.high[0], THIN).r)

  // --- Extensometer: two arms that hold on to the sample at the marks ---
  const arm = (add: ReturnType<typeof body>, y: number) => {
    add(box(42, y - 3, y + 3, 0, 64, 8), 'machined', COLORS.steel)
    add(ring(THIN + 0.3, THIN + 3.4, y - 3, y + 3), 'machined', COLORS.steel)
  }
  const fixedArm = body('extensometer', 'gauge-body', { unshaded: true })
  arm(fixedArm, Y.low[1])
  fixedArm(box(70, 302, 372, 0, 20, 26), 'plastic', COLORS.gauge)
  const upperArm = body('extensometer', 'gauge-arm', { unshaded: true })
  arm(upperArm, Y.high[0])
  // The rod slides out of the body, so it reaches down into it
  upperArm(box(70, 335, 406.8, 0, 8, 10), 'machined', COLORS.steel)

  for (const { pieces } of bodies)
    for (const piece of pieces) {
      // The shading of edges is worked out later, so the size has to be right before
      piece.geometry.scale(S, S, S)
    }

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const all = new Vector3(1, 1, 1)
  const pose = (phase: number): Record<string, Pose> => {
    const now = test(phase)
    const stretch = more(now.strain)
    const up = stretch + more(now.apart)
    const raised = { position: new Vector3(0, up * S, 0) }
    // The nuts go up one pitch for each turn
    const spin = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -(up / PITCH) * 2 * PI)
    const at = (x: number, z = 0) => ({ position: new Vector3(x * S, 0, z * S), rotation: spin })
    // How far the upper mark has moved
    const mark =
      now.even * (evenly(Y.high[0], THIN).y - Y.high[0]) +
      now.neck * (necked(Y.high[0], THIN).y - evenly(Y.high[0], THIN).y)
    return {
      'wheel-motor': at(0, MOTOR_Z),
      'wheel-left': at(-SIDE),
      'wheel-right': at(SIDE),
      'screw-left': at(-SIDE),
      'screw-right': at(SIDE),
      crosshead: raised,
      nuts: raised,
      'load-cell': raised,
      foils: raised,
      'upper-grip': raised,
      'upper-wedges': raised,
      sample: { scale: now.broken ? none : all, morphs: [now.even, now.neck] },
      'lower-piece': { scale: now.broken ? all : none },
      'upper-piece': {
        position: new Vector3(0, more(now.apart) * S, 0),
        scale: now.broken ? all : none,
      },
      'gauge-body': { scale: now.gauges ? all : none },
      'gauge-arm': { position: new Vector3(0, mark * S, 0), scale: now.gauges ? all : none },
    }
  }
  return { bodies, pose, frames: FRAMES, jumps: JUMPS }
}
