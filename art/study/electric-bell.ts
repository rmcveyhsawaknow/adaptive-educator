// An electric bell on a board, with its battery and its button. The cut takes away the front of the cover and of the
// coils, so that the iron cores, the spring and the contact show. How it moves is in electric-bell-motion.ts.
import { CylinderGeometry, Shape, SphereGeometry, Vector2, Vector3 } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import {
  BALL,
  beadAt,
  BEADS,
  buttonAt,
  COILS,
  CORE,
  CORE_END,
  GONG,
  LEAF,
  leafAt,
  leanAt,
  LOOP,
  PIVOT,
  pullAt,
  soundAt,
  STRIP,
  THICK,
  turnedAt,
} from './electric-bell-motion.ts'
import { HIDDEN, smoothPath, turned, workshop, type Point } from './parts.ts'

const { PI, cos, sin, hypot } = Math

const COLORS = {
  board: 0xc89a62,
  foot: 0x9a6b3c,
  cover: 0x39424e,
  copper: 0xc26a35,
  spool: 0xe8dfc8,
  iron: 0x7d858c,
  strip: 0x9aa2a9,
  spring: 0x3f7fb5,
  brass: 0xd9ae4a,
  gong: 0xd5d9dc,
  wire: 0x2d7a56,
  battery: 0x2b2f36,
  label: 0xe0902c,
  mark: 0xf4f0e4,
  button: 0xd13b2e,
  housing: 0xeae6da,
  charge: 0xf7cf2e,
  pull: 0x3fae5a,
  sound: 0xf08a24,
}
/** The front of the board. */
const FRONT = -0.0235
const MIDDLE = (COILS[0] + COILS[1]) / 2

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, lathe, bar, tube, block } = workshop(tier)
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, round = 0.0005) =>
    block(x1 - x0, y1 - y0, z1 - z0, round).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  const ball = (r: number) => new SphereGeometry(r, by(8, 16, 28), by(6, 12, 20))

  // --- Board ---
  const board = body('board')
  board(box(-0.117, 0.095, 0.0102, 0.262, FRONT - 0.01, FRONT, 0.004), 'wood', COLORS.board)
  board(box(-0.125, 0.103, 0, 0.01, -0.06, 0.03, 0.003), 'wood', COLORS.foot)

  // --- Cover, with a slot at the top for the hammer. The wires go in below its walls ---
  const cover = body('cover')
  const [L, R, D, U, B, F, T] = [-0.07, 0.05, 0.061, 0.152, -0.0195, 0.025, 0.002]
  const shell = (...sides: Parameters<typeof box>) => cover(box(...sides), 'paint', COLORS.cover)
  shell(L, R, D, U, F - T, F, 0.002)
  shell(L, L + T, D, U, B, F - T)
  shell(R - T, R, D, U, B, F - T)
  shell(L + T, R - T, D, D + T, B, F - T)
  shell(L + T, 0.0015, U - T, U, B, F - T)
  shell(0.0168, R - T, U - T, U, B, F - T)

  // --- Battery ---
  const battery = body('battery')
  const lying = (r: number, x0: number, x1: number) =>
    new CylinderGeometry(r, r, x1 - x0, by(14, 32, 52))
      .rotateZ(PI / 2)
      .translate((x0 + x1) / 2, 0.036, 0.004)
  battery(lying(0.0145, -0.076, -0.031), 'paint', COLORS.battery)
  battery(lying(0.0145, -0.031, -0.0135), 'paint', COLORS.label)
  battery(lying(0.0135, -0.0775, -0.0125), 'machined', COLORS.iron)
  battery(lying(0.004, -0.0125, -0.0095), 'machined', COLORS.iron)
  for (const [w, h, x] of [
    [0.009, 0.0022, -0.066],
    [0.009, 0.0022, -0.0225],
    [0.0022, 0.009, -0.0225],
  ] as const)
    battery(block(w, h, 0.001, 0.0002).translate(x, 0.036, 0.0187), 'paint', COLORS.mark)
  for (const x of [-0.066, -0.024])
    battery(box(x - 0.004, x + 0.004, 0.024, 0.048, FRONT, -0.007), 'plastic', COLORS.battery)

  // --- Button ---
  const housing = body('button', 'housing')
  const standing = (r: number, z0: number, z1: number, end = r) =>
    new CylinderGeometry(end, r, z1 - z0, by(16, 36, 60)).rotateX(PI / 2).translate(0, 0, (z0 + z1) / 2)
  housing(standing(0.0165, FRONT, 0.002, 0.0155).translate(0.046, 0.036, 0), 'plastic', COLORS.housing)
  body('button', 'cap')(standing(0.0095, -0.003, 0.0105, 0.009), 'plastic', COLORS.button)

  // --- Wires, with round corners ---
  const wire = body('wire')
  for (const { kind, points } of LOOP) {
    if (kind !== 'wire') continue
    const round = points.flatMap((p, i): Point[] => {
      const [before, after] = [points[i - 1], points[i + 1]]
      if (!before || !after) return [p]
      return [before, after].map((to): Point => {
        const long = hypot(to[0] - p[0], to[1] - p[1], to[2] - p[2])
        const t = Math.min(0.003, long * 0.4) / long
        return [p[0] + (to[0] - p[0]) * t, p[1] + (to[1] - p[1]) * t, p[2] + (to[2] - p[2]) * t]
      })
    })
    wire(tube(smoothPath(round), 0.0012, by(12, 70, 120)), 'plastic', COLORS.wire)
  }

  // --- Magnet: two coils on iron cores, joined at the back ---
  const [START, END] = [-0.0445, -0.0035]
  const coil = body('coil')
  const core = body('core')
  const turns = by(8, 13, 19)
  for (const y of COILS) {
    const outline: [number, number][] = [[CORE + 0.0012, START + 0.0016]]
    for (let i = 0; i < turns; i++) {
      const [from, step] = [START + 0.0016, (END - START - 0.0032) / turns]
      outline.push([0.0104, from + i * step + step * 0.04], [0.0114, from + (i + 0.3) * step])
      outline.push([0.0114, from + (i + 0.7) * step], [0.0104, from + (i + 0.96) * step])
    }
    outline.push([CORE + 0.0012, END - 0.0016], [CORE + 0.0012, START + 0.0016])
    const lay = (g: ReturnType<typeof lathe>) => g.rotateZ(-PI / 2).translate(0, y, 0)
    coil(lay(lathe(outline)), 'brass', COLORS.copper)
    for (const x of [START, END - 0.0013])
      coil(
        lay(
          lathe([
            [CORE + 0.0004, x],
            [0.0135, x],
            [0.0135, x + 0.0013],
            [CORE + 0.0004, x + 0.0013],
            [CORE + 0.0004, x],
          ]),
        ),
        'plastic',
        COLORS.spool,
      )
    core(bar([-0.052, y, 0], [CORE_END, y, 0], CORE), 'machined', COLORS.iron)
  }
  core(box(-0.0565, -0.0515, COILS[0] - 0.009, COILS[1] + 0.009, -0.009, 0.009), 'machined', COLORS.iron)
  for (const y of [COILS[0] - 0.0072, COILS[1] + 0.0072])
    core(box(-0.0565, -0.0515, y - 0.0018, y + 0.0018, FRONT, -0.009), 'machined', COLORS.iron)

  // --- Strip, spring and hammer. They turn around PIVOT, which is their 0 ---
  const [px, py] = PIVOT
  const strip = body('strip')
  strip(
    box(STRIP - px, STRIP + THICK - px, 0.09 - py, 0.144 - py, -0.0075, 0.0075, 0.0008),
    'machined',
    COLORS.strip,
  )
  const spring = body('spring', 'blade')
  const blade = (x: number) => [x - 0.0004, x + 0.0004] as const
  const X = STRIP + THICK + 0.0005
  spring(
    box(X - 0.0004 - px, X + 0.0004 - px, 0, LEAF.from[1] - py, -0.006, 0.006, 0.0002),
    'machined',
    COLORS.spring,
  )
  for (const y of [0.096, 0.107])
    spring(bar([X - px, y - py, 0], [X + 0.0016 - px, y - py, 0], 0.0017), 'machined', COLORS.iron)
  const leaf = body('spring', 'leaf')
  const [lx, ly] = [LEAF.tip[0] - 0.0004 - LEAF.from[0], LEAF.tip[1] - LEAF.from[1]]
  const long = hypot(lx, ly) + 0.003
  leaf(
    block(0.0008, long, 0.008, 0.0002)
      .translate(0, long / 2, 0)
      .rotateZ(-Math.atan2(lx, ly)),
    'machined',
    COLORS.spring,
  )
  const foot = body('spring', 'foot')
  foot(box(...blade(X), 0.066, py, -0.006, 0.006, 0.0002), 'machined', COLORS.spring)
  foot(box(X + 0.0006, X + 0.006, 0.065, 0.0755, FRONT, 0.006), 'brass', COLORS.brass)
  const hammer = body('hammer')
  hammer(bar([BALL.x - px, 0.1443 - py, 0], [BALL.x - px, BALL.y - py, 0], 0.0015), 'machined', COLORS.iron)
  hammer(ball(BALL.r).translate(BALL.x - px, BALL.y - py, 0), 'brass', COLORS.brass)

  // --- Contact screw on its post ---
  const screw = body('screw')
  const [tx, ty] = LEAF.tip
  screw(bar([tx + 0.0002, ty, 0], [tx + 0.003, ty, 0], 0.0009, 0.0021), 'brass', COLORS.brass)
  screw(bar([tx + 0.003, ty, 0], [0.043, ty, 0], 0.0021), 'brass', COLORS.brass)
  screw(bar([0.043, ty, 0], [0.0462, ty, 0], 0.0045), 'brass', COLORS.brass)
  screw(box(0.032, 0.04, ty - 0.006, ty + 0.006, FRONT, 0.005, 0.001), 'brass', COLORS.brass)

  // --- Gong: a bowl with its open side to the board ---
  const gong = body('gong')
  const { x: gx, y: gy, r } = GONG
  const wall = 0.0016
  const edge = Array.from(
    { length: by(5, 9, 14) },
    (_, i, all = by(5, 9, 14)) => (i / (all - 1)) * (PI / 2),
  )
  const outer = edge.map((a): [number, number] => [r * cos(a) ** 0.6, 0.004 + 0.018 * sin(a)])
  const inner = edge.map((a): [number, number] => [
    (r - wall) * cos(a) ** 0.6,
    0.004 + (0.018 - wall) * sin(a),
  ])
  gong(
    lathe(
      [[r - wall, -0.006], [r, -0.006], ...outer, ...inner.reverse(), [r - wall, -0.006]],
      by(26, 60, 100),
    )
      .rotateX(PI / 2)
      .translate(gx, gy, 0),
    'machined',
    COLORS.gong,
    { smooth: true },
  )
  gong(bar([gx, gy, FRONT], [gx, gy, 0.0202], 0.004), 'machined', COLORS.iron)
  gong(bar([gx, gy, 0.0222], [gx, gy, 0.025], 0.0055), 'brass', COLORS.brass)

  // --- Arrows, sound marks and charges ---
  const pull = body('pull', 'pull', true)
  for (const y of COILS)
    pull(
      extruded(
        new Shape(
          (
            [
              [0, 0.0013],
              [-0.011, 0.0013],
              [-0.011, 0.0042],
              [-0.019, 0],
              [-0.011, -0.0042],
              [-0.011, -0.0013],
              [0, -0.0013],
            ] as const
          ).map(([x, up]) => new Vector2(x, up)),
        ),
        0.0016,
      ).translate(0, y - MIDDLE, 0),
      'paint',
      COLORS.pull,
    )
  const sound = body('sound', 'sound', true)
  for (const [far, wide] of [
    [0.047, 0.42],
    [0.055, 0.5],
  ] as const) {
    const points = Array.from({ length: 13 }, (_, i): Point => {
      const a = 0.72 * PI + ((i - 6) / 6) * wide
      return [far * cos(a), far * sin(a), 0]
    })
    sound(tube(smoothPath(points), 0.0014, by(12, 24, 40)), 'paint', COLORS.sound)
  }
  for (let i = 0; i < BEADS; i++) body('charges', `bead-${i}`, true)(ball(0.0025), 'paint', COLORS.charge)

  const pose = (phase: number): Record<string, Pose> => {
    const lean = leanAt(phase)
    const swung: Pose = { position: new Vector3(px, py, 0), rotation: turned('z', lean) }
    const pulls = 1e-4 + pullAt(phase)
    const rings = 1e-4 + soundAt(phase)
    const made: Record<string, Pose> = {
      strip: swung,
      blade: swung,
      hammer: swung,
      leaf: {
        position: new Vector3(...turnedAt(LEAF.from, lean), 0),
        rotation: turned('z', lean + leafAt(lean)),
      },
      cap: { position: new Vector3(0.046, 0.036, -0.005 * buttonAt(phase)) },
      pull: { position: new Vector3(0.023, MIDDLE, 0.0145), scale: new Vector3(pulls, pulls, 1) },
      sound: { position: new Vector3(gx, gy, 0.003), scale: new Vector3(rings, rings, rings) },
    }
    for (let i = 0; i < BEADS; i++) {
      const { spot, shown } = beadAt(i, phase)
      made[`bead-${i}`] = { position: new Vector3(...spot), ...(shown ? {} : HIDDEN) }
    }
    return made
  }
  return { bodies, pose, frames: 400 }
}
