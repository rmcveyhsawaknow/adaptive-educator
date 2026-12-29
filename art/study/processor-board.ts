// A small processor made of single chips on a circuit board that stands upright. The cut takes away the black tops of
// the chips. How the numbers go is in processor-board-motion.ts.
import { BoxGeometry, CurvePath, CylinderGeometry, LineCurve3, SphereGeometry, Vector3 } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, vector, workshop, type Point } from './parts.ts'
import {
  ADDRESS,
  clockLit,
  dotAt,
  DOTS,
  FIRST,
  FRAMES,
  isLit,
  LIT,
  ORDER,
  SECOND,
  SUM,
} from './processor-board-motion.ts'

const { PI } = Math
const COLORS = {
  board: 0x1c6b47,
  trace: 0x8fd0a8,
  order: 0xe08a2e,
  lid: 0x23272c,
  pin: 0xb9c0c7,
  pad: 0xc9a24a,
  die: 0x7f8fb0,
  cell: 0x5a6a90,
  gold: 0xe0b548,
  off: 0x5b2a2a,
  lit: 0xff5a3c,
  on: 0xffa62e,
  dot: 0x2f8fff,
  can: 0xc4cad0,
  stand: 0x8a6b4a,
  screw: 0x9aa3ab,
}
type Spot = readonly [x: number, y: number]
/** Half of the size of a chip, without its pins */
const [HALF_X, HALF_Y] = [0.023, 0.013]
const [WIDE, HIGH] = [0.35, 0.226]
/** Heights above the back of the board: its face, the seat of the die, and the top of a chip */
const [FACE, SEAT, TOP] = [0.003, 0.0062, 0.0112]
export const CHIPS = {
  'program-counter': { at: [-0.068, 0.07], label: 0x4d8fd6, lamps: 4 },
  'program-memory': { at: [0.02, 0.07], label: 0x8a5cc0, lamps: 0 },
  'instruction-register': { at: [0.118, 0.07], label: 0xd6a63d, lamps: 8 },
  'control-unit': { at: [0.118, -0.006], label: 0xe08a2e, lamps: 0 },
  'arithmetic-unit': { at: [0.012, -0.03], label: 0xc84f5a, lamps: 4 },
  'register-0': { at: [-0.108, 0.012], label: 0x3c9a5f, lamps: 4 },
  'register-1': { at: [-0.108, -0.034], label: 0x3c9a5f, lamps: 4 },
  'register-2': { at: [-0.108, -0.08], label: 0x3c9a5f, lamps: 4 },
} as const satisfies Record<string, { at: Spot; label: number; lamps: number }>
type Chip = keyof typeof CHIPS
const CLOCK: Spot = [-0.143, 0.07]

export function build(tier: Tier): StudySource {
  const { by, bodies, body, tube, block } = workshop(tier)
  const slab = (w: number, h: number, from: number, to: number, x: number, y: number) =>
    new BoxGeometry(w, h, to - from).translate(x, y, (from + to) / 2)

  // --- Board and stand ---
  const board = body('board')
  board(block(WIDE, HIGH, FACE, 0.004).translate(0, 0, FACE / 2), 'plastic', COLORS.board)
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      board(
        new CylinderGeometry(0.0032, 0.0032, 0.0014, by(8, 18, 28))
          .rotateX(PI / 2)
          .translate(x * (WIDE / 2 - 0.007), y * (HIGH / 2 - 0.007), FACE + 0.0009),
        'plastic',
        COLORS.screw,
      )
  const stand = body('stand')
  stand(block(0.26, 0.014, 0.09, 0.003).translate(0, -HIGH / 2 - 0.0074, 0), 'wood', COLORS.stand)
  for (const x of [-0.08, 0.08])
    stand(block(0.014, 0.15, 0.01, 0.002).translate(x, -HIGH / 2 + 0.075, -0.0055), 'wood', COLORS.stand)

  // --- Wires on the board. Each way is a list of corners ---
  const wires = (name: string, color: number) => {
    const add = body(name)
    return (points: readonly Spot[], count: number, wide = 0.0011, gap = 0.0024) => {
      for (let k = 0; k < count; k++) {
        const shift = (k - (count - 1) / 2) * gap
        // Each wire keeps its side of the way round every corner, so none crosses another
        const side = (i: number): Spot => {
          if (i < 1 || i >= points.length) return [0, 0]
          const [[a, b], [c, d]] = [points[i - 1]!, points[i]!]
          return [-Math.sign(d - b) * shift, Math.sign(c - a) * shift]
        }
        const corners = points.map(([x, y], i): Spot => {
          const [[a, b], [c, d]] = [side(i), side(i + 1)]
          return [x + a + c, y + b + d]
        })
        for (let i = 1; i < corners.length; i++) {
          const [[a, b], [c, d]] = [corners[i - 1]!, corners[i]!]
          add(
            new BoxGeometry(Math.abs(c - a) + wide, Math.abs(d - b) + wide, 0.0005).translate(
              (a + c) / 2,
              (b + d) / 2,
              FACE + 0.0003,
            ),
            'paint',
            color,
          )
        }
      }
    }
  }
  const at = (id: Chip) => CHIPS[id].at
  const [pc, memory, order, control, alu] = [
    at('program-counter'),
    at('program-memory'),
    at('instruction-register'),
    at('control-unit'),
    at('arithmetic-unit'),
  ]
  const [r0, r1, r2] = [at('register-0'), at('register-1'), at('register-2')]
  const EDGE = HALF_X + 0.004
  const WAYS: Record<string, readonly Spot[]> = {
    point: [
      [pc[0] + EDGE, pc[1]],
      [memory[0] - EDGE, memory[1]],
    ],
    fetch: [
      [memory[0] + EDGE, memory[1]],
      [order[0] - EDGE, order[1]],
    ],
    decode: [
      [order[0], order[1] - HALF_Y - 0.004],
      [control[0], control[1] + HALF_Y + 0.004],
    ],
    first: [
      [r0[0] + EDGE, r0[1]],
      [-0.045, r0[1]],
      [-0.045, alu[1] + 0.006],
      [alu[0] - EDGE, alu[1] + 0.006],
    ],
    second: [
      [r1[0] + EDGE, r1[1] - 0.003],
      [alu[0] - EDGE, r1[1] - 0.003],
    ],
    store: [
      [alu[0], alu[1] - HALF_Y - 0.004],
      [alu[0], r2[1]],
      [r2[0] + EDGE, r2[1]],
    ],
  }
  const data = wires('data-wires', COLORS.trace)
  // An order has eight bits, and a number or an address has four
  for (const way of Object.values(WAYS)) data(way, way === WAYS.fetch || way === WAYS.decode ? 8 : 4)
  data(
    [
      [CLOCK[0] + 0.012, CLOCK[1]],
      [pc[0] - EDGE, pc[1]],
    ],
    1,
  )
  // The control wires, once in dull orange and once glowing
  const LANE = 0.045
  const LEFT = -0.151
  const orders: readonly (readonly Spot[])[] = [
    [
      [control[0] - EDGE, control[1] + 0.006],
      [0.076, control[1] + 0.006],
      [0.076, LANE],
      [LEFT, LANE],
      [LEFT, r2[1]],
      [r2[0] - EDGE, r2[1]],
    ],
    [
      [LEFT, r1[1]],
      [r1[0] - EDGE, r1[1]],
    ],
    [
      [LEFT, r0[1]],
      [r0[0] - EDGE, r0[1]],
    ],
    [
      [pc[0], LANE],
      [pc[0], pc[1] - HALF_Y - 0.004],
    ],
    [
      [control[0] - EDGE, control[1] - 0.006],
      [0.064, control[1] - 0.006],
      [0.064, alu[1]],
      [alu[0] + EDGE, alu[1]],
    ],
  ]
  const controlWires = wires('control-wires', COLORS.order)
  for (const way of orders) controlWires(way, 1, 0.0018)
  const glow = body('control-wires', 'glow', true)
  for (const way of orders)
    for (let i = 1; i < way.length; i++) {
      const [[a, b], [c, d]] = [way[i - 1]!, way[i]!]
      glow(
        new BoxGeometry(Math.abs(c - a) + 0.0034, Math.abs(d - b) + 0.0034, 0.0007).translate(
          (a + c) / 2,
          (b + d) / 2,
          0,
        ),
        'spark',
        COLORS.on,
      )
    }

  // --- Chips ---
  const lids = body('chip-tops')
  const dies = body('silicon')
  const threads = body('gold-wires')
  const lamp = (x: number, y: number) =>
    new CylinderGeometry(0.0027, 0.003, 0.0032, by(6, 16, 26))
      .rotateX(PI / 2)
      .translate(x, y, FACE + 0.0018)
  /** Where the lamps of a row stand. The left one is the largest place. */
  const row = ({ at: [x, y], lamps }: { at: Spot; lamps: number }) =>
    Array.from({ length: lamps }, (_, i): Spot => [x + (i - (lamps - 1) / 2) * 0.0092, y + 0.0215])
  const on = (id: Chip, value: number) =>
    row(CHIPS[id]).filter((_, i) => (value >> (CHIPS[id].lamps - 1 - i)) & 1)
  const PINS = by(5, 7, 7)
  for (const [id, chip] of Object.entries(CHIPS)) {
    const [x, y] = chip.at
    const add = body(id.startsWith('register') ? 'registers' : id, id)
    // The lower half of the package, with a colored rim, and the pins
    add(block(2 * HALF_X, 2 * HALF_Y, 0.0012, 0.0012).translate(x, y, FACE + 0.0012), 'plastic', COLORS.lid)
    for (const side of [-1, 1]) {
      add(
        slab(2 * HALF_X, 0.0014, SEAT - 0.0018, SEAT, x, y + side * (HALF_Y - 0.0007)),
        'plastic',
        chip.label,
      )
      for (let i = 0; i < PINS; i++) {
        const px = x + (i - (PINS - 1) / 2) * (tier === 'low' ? 0.0088 : 0.0062)
        const out = y + side * (HALF_Y + 0.0014)
        add(slab(0.0022, 0.0026, FACE + 0.0014, FACE + 0.0024, px, out), 'plastic', COLORS.pin)
        if (tier !== 'low')
          add(
            slab(0.0014, 0.0011, FACE + 0.0001, FACE + 0.0015, px, out + side * 0.0008),
            'plastic',
            COLORS.pin,
          )
        // Inside, each pin ends in a pad beside the die
        add(slab(0.0022, 0.003, SEAT - 0.0018, SEAT - 0.0012, px, y + side * 0.0098), 'plastic', COLORS.pad)
        const dx = x + (i - (PINS - 1) / 2) * 0.0021
        const thread = smoothPath([
          [dx, y + side * 0.0044, SEAT - 0.0002],
          [dx + (px - dx) * 0.25, y + side * 0.0056, SEAT + 0.0016],
          [px, y + side * 0.0096, SEAT - 0.0013],
        ])
        threads(tube(thread, 0.00028, by(2, 12, 20), by(3, 5, 7)), 'brass', COLORS.gold)
      }
    }
    for (const side of [-1, 1])
      add(
        slab(0.0048, 2 * HALF_Y - 0.003, SEAT - 0.0018, SEAT, x + side * (HALF_X - 0.0024), y),
        'plastic',
        chip.label,
      )
    dies(slab(0.0165, 0.0106, SEAT - 0.0018, SEAT - 0.0003, x, y), 'plastic', COLORS.die)
    // The blocks of tiny switches that one sees on a die
    for (const [bx, by_, w, h] of [
      [-0.0045, 0.0012, 0.0058, 0.0044],
      [0.0034, 0.0016, 0.0072, 0.0034],
      [0.0014, -0.0028, 0.011, 0.0022],
    ] as const)
      dies(slab(w, h, SEAT - 0.0003, SEAT - 0.0001, x + bx, y + by_), 'plastic', COLORS.cell)
    lids(
      block(2 * HALF_X, 2 * HALF_Y, TOP - SEAT - 0.0003, 0.0012).translate(x, y, (TOP + SEAT + 0.0003) / 2),
      'plastic',
      COLORS.lid,
    )
    lids(slab(0.03, 0.009, TOP + 0.0001, TOP + 0.0005, x, y), 'plastic', chip.label)
    lids(
      new CylinderGeometry(0.0014, 0.0014, 0.0004, by(8, 14, 20))
        .rotateX(PI / 2)
        .translate(x - HALF_X + 0.004, y, TOP + 0.0003),
      'plastic',
      0xe8ebee,
    )
    for (const [lx, ly] of row(chip)) add(lamp(lx, ly), 'plastic', COLORS.off)
  }
  const shining = (part: string, name: string, spots: readonly Spot[]) => {
    const add = body(part, name, true)
    for (const [x, y] of spots)
      add(new SphereGeometry(0.0036, by(7, 16, 24), by(4, 12, 18)).translate(x, y, 0), 'spark', COLORS.lit)
  }
  shining('registers', 'kept', [...on('register-0', FIRST), ...on('register-1', SECOND)])
  shining('registers', 'result', on('register-2', SUM))
  shining('arithmetic-unit', 'sum', on('arithmetic-unit', SUM))
  shining('instruction-register', 'order', on('instruction-register', ORDER))
  shining('program-counter', 'address', on('program-counter', ADDRESS))
  const next = on('program-counter', ADDRESS + 1).filter(
    ([x]) => !on('program-counter', ADDRESS).some(([other]) => other === x),
  )
  shining('program-counter', 'next', next)

  // --- Clock: a crystal in a metal can, with its lamp ---
  const clock = body('clock')
  clock(
    block(0.018, 0.0105, 0.0058, 0.005).translate(CLOCK[0], CLOCK[1], FACE + 0.0031),
    'machined',
    COLORS.can,
  )
  clock(lamp(CLOCK[0], CLOCK[1] + 0.0215), 'machined', COLORS.off)
  shining('clock', 'tick', [[CLOCK[0], CLOCK[1] + 0.0215]])

  for (let i = 0; i < DOTS; i++)
    body('signal', `dot-${i}`, true)(
      new SphereGeometry(0.0032, by(7, 14, 20), by(4, 10, 14)),
      'spark',
      COLORS.dot,
    )

  const paths = Object.fromEntries(
    Object.entries(WAYS).map(([id, way]) => {
      const path = new CurvePath<Vector3>()
      const points = way.map(([x, y]): Point => [x, y, FACE + 0.0042])
      for (let i = 1; i < points.length; i++)
        path.add(new LineCurve3(vector(points[i - 1]!), vector(points[i]!)))
      return [id, path]
    }),
  )
  const FULL = new Vector3(1, 1, 1)
  const lampZ = FACE + 0.0034
  const pose = (phase: number): Record<string, Pose> => {
    const show = (lit: boolean, z = lampZ): Pose => ({
      position: new Vector3(0, 0, z),
      scale: lit ? FULL : HIDDEN.scale!,
    })
    const made: Record<string, Pose> = {
      kept: show(true),
      address: show(true),
      result: show(isLit('result', phase)),
      sum: show(isLit('sum', phase)),
      order: show(isLit('order', phase)),
      next: show(isLit('next', phase)),
      tick: show(clockLit(phase)),
      glow: show(isLit('control', phase), FACE + 0.001),
    }
    for (let i = 0; i < DOTS; i++) {
      const dot = dotAt(i, phase)
      made[`dot-${i}`] = {
        position: paths[dot.id]!.getPointAt(dot.along),
        scale: dot.seen ? FULL : HIDDEN.scale!,
      }
    }
    return made
  }
  const jumps = Object.values(LIT).flat()
  return {
    bodies,
    pose,
    frames: FRAMES,
    jumps: [...new Set(jumps)].map((t) => Math.round(t * FRAMES) / FRAMES),
  }
}
