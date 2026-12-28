// A ticket machine at a station, a fifth of its real size. Its front faces +z, and the cut takes the front door away.
// The ways of the choice, the coin and the ticket are in ticket-machine-motion.ts.
import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import {
  between,
  checkAt,
  choiceAt,
  COIN,
  coinAt,
  feedAt,
  FRONT,
  INK,
  inkAt,
  INSIDE,
  PAPER,
  ticketAt,
  TOUCH,
  WIRES,
} from './ticket-machine-motion.ts'

const { PI } = Math

const COLORS = {
  cabinet: 0x2f6f8f,
  door: 0xe3e7ea,
  dark: 0x23272b,
  metal: 0xa9b0b6,
  plate: 0x767e85,
  screen: 0xf4f7f9,
  choice: 0x17324a,
  sign: 0xffd34d,
  key: 0xffd34d,
  ok: 0x3d9b58,
  coin: 0xd9b24a,
  copper: 0xc67a3a,
  board: 0x1f6b4a,
  paper: 0xfbfaf4,
  ink: 0x2a2d30,
  screenWire: 0x3f7fd0,
  keyWire: 0xe08a2c,
  signal: 0xffe066,
  blue: 0x2f6fc4,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const round = by(10, 28, 56)
  const bodies: Body[] = []
  const body = (part: string, name: string, unshaded = false) => {
    const made: Body = { part, name, pieces: [], unshaded }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, smooth = false) =>
      void made.pieces.push({ geometry, surface, color, smooth })
  }
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) =>
    new BoxGeometry(w, h, d).translate(x, y, z)
  /** A box from one z to another. */
  const block = (w: number, h: number, x: number, y: number, back: number, front: number) =>
    box(w, h, front - back, x, y, (back + front) / 2)
  /** A cylinder that lies along z, from one z to another. */
  const disc = (r: number, x: number, y: number, back: number, front: number, sides = round) =>
    new CylinderGeometry(r, r, front - back, sides).rotateX(PI / 2).translate(x, y, (back + front) / 2)
  const outline = <T extends Path>(path: T, x: number, y: number, w: number, h: number, r: number): T => {
    const [a, b] = [w / 2 - r, h / 2 - r]
    path.moveTo(x - a, y - b - r)
    path.absarc(x + a, y - b, r, -PI / 2, 0)
    path.absarc(x + a, y + b, r, 0, PI / 2)
    path.absarc(x - a, y + b, r, PI / 2, PI)
    path.absarc(x - a, y - b, r, PI, 1.5 * PI)
    return path
  }
  const plateOf = (shape: Shape, back: number, front: number) =>
    new ExtrudeGeometry(shape, {
      depth: front - back,
      bevelEnabled: false,
      curveSegments: by(3, 6, 10),
    }).translate(0, 0, back)
  const rounded = (w: number, h: number, x: number, y: number, back: number, front: number, r = 0.002) =>
    plateOf(outline(new Shape(), x, y, w, h, r), back, front)

  // --- Cabinet: two sides, a back, a floor and a roof. The door closes the front ---
  const [WIDE, HIGH, WALL, BACK, EDGE] = [0.085, 0.3, 0.003, -0.045, 0.0455]
  const cabinet = body('cabinet', 'cabinet')
  for (const s of [-1, 1])
    cabinet(
      block(WALL, HIGH - 0.006, s * (WIDE - WALL / 2), HIGH / 2 + 0.003, BACK, EDGE),
      'paint',
      COLORS.cabinet,
    )
  cabinet(
    block(2 * WIDE - 2 * WALL, HIGH - 0.006, 0, HIGH / 2 + 0.003, BACK, BACK + WALL),
    'paint',
    COLORS.cabinet,
  )
  cabinet(block(2 * WIDE + 0.008, 0.006, 0, HIGH + 0.0032, BACK - 0.003, EDGE), 'paint', COLORS.cabinet)
  cabinet(block(2 * WIDE - 2 * WALL, WALL, 0, 0.0075, BACK + WALL, EDGE), 'dark-steel', COLORS.plate)
  const frame = body('frame', 'frame')
  frame(block(2 * WIDE + 0.012, 0.0055, 0, 0.003, BACK - 0.005, FRONT + 0.004), 'dark-steel', COLORS.dark)

  // --- Door, with a hole for each thing that a person touches ---
  const door = body('door', 'door')
  const [DOOR, SKIN] = [0.0461, 0.0499]
  const face = outline(new Shape(), 0, HIGH / 2 + 0.003, 2 * WIDE, HIGH - 0.0065, 0.003)
  const hole = (x: number, y: number, w: number, h: number, r = 0.0015) =>
    void face.holes.push(outline(new Path(), x, y, w, h, r))
  const GAP = 0.0008
  hole(TOUCH.screen.x, TOUCH.screen.y, 0.08 + GAP, 0.07 + GAP, 0.0024)
  hole(TOUCH.keys.x, TOUCH.keys.y, 0.044 + GAP, 0.018 + GAP, 0.0024)
  hole(TOUCH.card.x, TOUCH.card.y, 0.024 + GAP, 0.018 + GAP, 0.0024)
  hole(TOUCH.headphones.x, TOUCH.headphones.y, 0.014 + GAP, 0.014 + GAP, 0.0024)
  hole(TOUCH.slot.x, TOUCH.slot.y, 0.018 + GAP, 0.026 + GAP, 0.0024)
  hole(TOUCH.pocket.x, TOUCH.pocket.y, 0.042 + GAP, 0.025 + GAP, 0.0024)
  const SPEAKER = [-0.025, 0.265] as const
  for (let i = -3; i <= 3; i++)
    hole(SPEAKER[0], SPEAKER[1] + i * 0.0036, 0.024 - Math.abs(i) * 0.003, 0.0016, 0.0007)
  door(plateOf(face, DOOR, SKIN), 'paint', COLORS.door)
  // A lock, and a sign beside the headphones: dots to feel and a picture of headphones
  door(disc(0.0045, 0.07, 0.05, SKIN, SKIN + 0.0008), 'machined', COLORS.metal)
  door(block(0.0009, 0.004, 0.07, 0.05, SKIN + 0.0007, SKIN + 0.0011), 'machined', COLORS.dark)
  const { x: jackX, y: jackY } = TOUCH.headphones
  door(rounded(0.022, 0.014, jackX, jackY + 0.0185, SKIN, SKIN + 0.0005), 'paint', COLORS.choice)
  door(
    new TorusGeometry(0.0034, 0.0005, by(4, 6, 8), by(8, 16, 28), PI).translate(
      jackX - 0.0045,
      jackY + 0.0185,
      SKIN + 0.0008,
    ),
    'paint',
    COLORS.screen,
  )
  for (const s of [-1, 1])
    door(
      rounded(
        0.0018,
        0.0036,
        jackX - 0.0045 + s * 0.0034,
        jackY + 0.017,
        SKIN + 0.0004,
        SKIN + 0.0012,
        0.0006,
      ),
      'paint',
      COLORS.screen,
    )
  const DOTS = [
    [1, 0, 1, 1, 0, 0],
    [1, 1, 0, 1, 0, 0],
  ]
  DOTS.forEach((cell, c) =>
    cell.forEach((on, i) => {
      if (!on) return
      door(
        new SphereGeometry(0.0006, by(5, 8, 12), by(4, 6, 8)).translate(
          jackX + 0.0028 + c * 0.0044 + (i % 2) * 0.0017,
          jackY + 0.0205 - Math.floor(i / 2) * 0.0019,
          SKIN + 0.0006,
        ),
        'paint',
        COLORS.screen,
      )
    }),
  )

  // --- The plate inside, which holds everything ---
  const PLATE = -0.012
  frame(block(0.152, 0.262, 0, 0.1505, PLATE - 0.002, PLATE), 'dark-steel', COLORS.plate)
  for (const s of [-1, 1])
    frame(block(0.004, 0.262, s * 0.072, 0.1505, BACK + WALL, PLATE - 0.002), 'dark-steel', COLORS.plate)
  const arm = (x: number, y: number, front: number, r = 0.0018) =>
    frame(disc(r, x, y, PLATE, front, by(6, 12, 20)), 'machined', COLORS.metal)

  // --- Screen: three large choices ---
  const { x: sx, y: sy } = TOUCH.screen
  const screen = body('screen', 'screen')
  screen(rounded(0.08, 0.07, sx, sy, 0.032, FRONT), 'plastic', COLORS.dark)
  screen(rounded(0.072, 0.062, sx, sy, FRONT, FRONT + 0.0003), 'paint', COLORS.screen)
  for (const [i, y] of [0.0125, -0.005, -0.0225].entries()) {
    const front = FRONT + 0.0006
    screen(rounded(0.064, 0.0145, sx, sy + y, FRONT + 0.0002, front, 0.003), 'paint', COLORS.choice)
    const sign = (g: BufferGeometry) => screen(g, 'paint', COLORS.screen)
    const [ax, ay] = [sx - 0.023, sy + y]
    // Tall buildings, an airplane and a paw stand for the city, the airport and the zoo
    if (i === 0)
      for (const [dx, h] of [
        [-0.0035, 0.006],
        [0, 0.0095],
        [0.0035, 0.0075],
      ] as const)
        sign(block(0.0028, h, ax + dx, ay - 0.0048 + h / 2, front, front + 0.0003))
    if (i === 1) {
      sign(block(0.012, 0.0018, ax, ay, front, front + 0.0003))
      sign(block(0.002, 0.0105, ax + 0.0008, ay, front, front + 0.00025))
      sign(block(0.0014, 0.005, ax - 0.005, ay, front, front + 0.00025))
    }
    if (i === 2) {
      sign(disc(0.0027, ax, ay - 0.0018, front, front + 0.0003))
      for (const a of [-1, 0, 1])
        sign(disc(0.0013, ax + a * 0.0033, ay + 0.0029 - Math.abs(a) * 0.0012, front, front + 0.0003))
    }
    // Two lines for the words
    sign(block(0.026, 0.002, sx + 0.004, ay + 0.0018, front, front + 0.0003))
    sign(block(0.018, 0.0013, sx, ay - 0.0028, front, front + 0.0003))
  }
  // The question at the top
  screen(
    block(0.04, 0.0022, sx - 0.01, sy + 0.0262, FRONT + 0.0002, FRONT + 0.0005),
    'paint',
    COLORS.choice,
  )
  for (const s of [-1, 1]) for (const t of [-1, 1]) arm(sx + s * 0.03, sy + t * 0.024, 0.032)

  // --- Raised keys: four arrows around a round one ---
  const { x: kx, y: ky } = TOUCH.keys
  const keys = body('keys', 'keys')
  keys(rounded(0.044, 0.018, kx, ky, 0.03, FRONT), 'plastic', COLORS.dark)
  const KEY = FRONT + 0.0028
  const arrow = (x: number, y: number, a: number) => {
    const shape = new Shape()
    const r = 0.0036
    for (let i = 0; i < 3; i++) {
      const at = a + (i * 2 * PI) / 3
      if (i === 0) shape.moveTo(x + r * Math.cos(at), y + r * Math.sin(at))
      else shape.lineTo(x + r * Math.cos(at), y + r * Math.sin(at))
    }
    shape.closePath()
    keys(plateOf(shape, FRONT, KEY), 'plastic', COLORS.key)
  }
  arrow(kx - 0.0142, ky, PI)
  arrow(kx + 0.0022, ky, 0)
  arrow(kx - 0.006, ky + 0.0046, PI / 2)
  arrow(kx - 0.006, ky - 0.0046, -PI / 2)
  keys(disc(0.0052, kx + 0.0132, ky, FRONT, KEY), 'plastic', COLORS.ok)
  keys(disc(0.0013, kx + 0.0132, ky, KEY, KEY + 0.0007), 'plastic', COLORS.screen)
  for (const s of [-1, 1]) arm(kx + s * 0.016, ky, 0.03)

  // --- Card reader ---
  const card = body('card-reader', 'card-reader')
  const { x: cx, y: cy } = TOUCH.card
  card(rounded(0.024, 0.018, cx, cy, 0.03, FRONT), 'plastic', COLORS.dark)
  card(rounded(0.019, 0.013, cx, cy, FRONT, FRONT + 0.0004), 'plastic', COLORS.blue)
  for (const r of [0.0022, 0.0042, 0.0062])
    card(
      new TorusGeometry(r, 0.00045, by(4, 6, 8), by(6, 14, 24), PI / 2)
        .rotateZ(-PI / 4)
        .translate(cx - 0.004, cy, FRONT + 0.0005),
      'paint',
      COLORS.screen,
    )
  arm(cx, cy, 0.03)

  // --- Socket for headphones ---
  const jack = body('headphones', 'headphones')
  jack(rounded(0.014, 0.014, jackX, jackY, 0.036, FRONT), 'plastic', COLORS.dark)
  jack(
    new TorusGeometry(0.0033, 0.0009, by(5, 10, 16), round).translate(jackX, jackY, FRONT + 0.0002),
    'machined',
    COLORS.metal,
    true,
  )
  jack(disc(0.0024, jackX, jackY, FRONT - 0.0005, FRONT + 0.0001), 'plastic', 0x050607)
  // Its arm goes around the way of the coin
  frame(block(0.0035, 0.0035, jackX + 0.017, jackY, PLATE, 0.0395), 'machined', COLORS.metal)
  frame(block(0.0125, 0.0035, jackX + 0.0125, jackY, 0.0365, 0.0395), 'machined', COLORS.metal)

  // --- Speaker ---
  const speaker = body('speaker', 'speaker')
  const cone = (low: number, high: number, back: number, front: number) =>
    new CylinderGeometry(high, low, front - back, round)
      .rotateX(PI / 2)
      .translate(SPEAKER[0], SPEAKER[1], (back + front) / 2)
  speaker(disc(0.008, ...SPEAKER, 0.022, 0.03), 'dark-steel', COLORS.dark)
  speaker(cone(0.008, 0.0145, 0.03, 0.041), 'dark-steel', COLORS.metal)
  speaker(disc(0.013, ...SPEAKER, 0.041, 0.0416), 'rubber', COLORS.dark)
  speaker(
    new SphereGeometry(0.0045, round, by(5, 10, 16)).scale(1, 1, 0.45).translate(...SPEAKER, 0.0416),
    'rubber',
    0x3a3f45,
  )
  arm(...SPEAKER, 0.022, 0.003)

  // --- The way of the coin: slot, check, slide and box ---
  const { x: ox, y: oy } = TOUCH.slot
  const slot = body('coin-slot', 'coin-slot')
  const [half, side] = [COIN.thick / 2 + 0.0008, 0.018]
  for (const s of [-1, 1])
    slot(
      block(side / 2 - half, 0.026, ox + s * (side / 4 + half / 2), oy, 0.027, FRONT + 0.0004),
      'machined',
      COLORS.metal,
    )
  for (const s of [-1, 1])
    slot(block(2 * half, 0.0035, ox, oy + s * 0.01125, 0.027, FRONT + 0.0004), 'machined', COLORS.metal)
  frame(block(0.0035, 0.0035, ox + 0.007, oy, PLATE, 0.027), 'machined', COLORS.metal)

  const checker = body('coin-checker', 'coin-checker')
  const CHECK = COIN.check
  for (const s of [-1, 1]) {
    // A ring of copper wire on each side of the coin, in a holder
    checker(
      new TorusGeometry(0.0072, 0.0014, by(5, 10, 16), round)
        .rotateY(PI / 2)
        .translate(ox + s * 0.0062, CHECK, INSIDE),
      'brass',
      COLORS.copper,
      true,
    )
    for (const t of [-1, 1])
      checker(
        box(0.0024, 0.003, 0.026, ox + s * 0.0062, CHECK + t * 0.0112, INSIDE),
        'plastic',
        COLORS.board,
      )
    checker(block(0.0024, 0.0254, ox + s * 0.0062, CHECK, PLATE, INSIDE - 0.011), 'plastic', COLORS.board)
    // A small light in front of the coin, and its eye behind
    checker(box(0.003, 0.004, 0.003, ox + s * 0.0035, CHECK + 0.0165, INSIDE), 'plastic', COLORS.dark)
  }
  const chute = body('coin-box', 'coin-slide')
  for (const s of [-1, 1])
    chute(block(0.0009, 0.098, ox + s * 0.0021, 0.1215, 0.0035, 0.0095), 'machined', COLORS.metal)
  chute(block(0.0051, 0.098, ox, 0.1215, 0.0024, 0.0035), 'machined', COLORS.metal)
  for (const y of [0.09, 0.155]) frame(block(0.004, 0.004, ox, y, PLATE, 0.0024), 'machined', COLORS.metal)

  const coins = body('coin-box', 'coin-box')
  const [bw, bh, bz] = [0.034, 0.048, 0.016]
  const floor = 0.0095
  coins(box(bw, 0.0015, 0.034, ox, floor + 0.0008, bz), 'dark-steel', COLORS.dark)
  for (const s of [-1, 1])
    coins(
      box(0.0015, bh, 0.034, ox + (s * (bw - 0.0015)) / 2, floor + bh / 2, bz),
      'dark-steel',
      COLORS.dark,
    )
  coins(box(bw - 0.003, bh, 0.0015, ox, floor + bh / 2, bz - 0.01625), 'dark-steel', COLORS.dark)
  // The front is low, so that the coins can be seen
  coins(box(bw - 0.003, 0.02, 0.0015, ox, floor + 0.01, bz + 0.01625), 'dark-steel', COLORS.dark)
  coins(box(0.012, 0.0025, 0.003, ox, floor + 0.013, bz + 0.0183), 'dark-steel', COLORS.metal)
  const pile = by(16, 46, 80)
  const share = (n: number) => n - Math.floor(n)
  for (let i = 0; i < pile; i++) {
    const layer = Math.floor((i / pile) * 8)
    const g = new CylinderGeometry(COIN.radius * 0.86, COIN.radius * 0.86, COIN.thick, by(8, 16, 28))
    g.rotateX((share(i * 0.618) - 0.5) * 0.5).rotateZ((share(i * 0.382) - 0.5) * 0.5)
    g.translate(
      ox + (share(i * 0.7548) - 0.5) * 0.0145,
      floor + 0.0045 + layer * 0.0027,
      bz + (share(i * 0.5698) - 0.5) * 0.0145,
    )
    coins(g, 'brass', i % 3 ? COLORS.coin : COLORS.metal)
  }

  // --- Paper, printer and the pocket for the ticket ---
  const [rx, ry] = PAPER.roll
  const roll = body('paper-roll', 'paper-roll')
  const DEEP = 0.016
  const paperTube = new Shape()
  paperTube.absarc(0, 0, PAPER.radius - 0.0003, 0, 2 * PI)
  paperTube.holes.push(new Path().absarc(0, 0, 0.0042, 0, 2 * PI, true) as Path)
  const across = (shape: Shape, deep: number) =>
    new ExtrudeGeometry(shape, {
      depth: deep,
      bevelEnabled: false,
      curveSegments: by(10, 26, 48),
    }).translate(0, 0, INSIDE - deep / 2)
  roll(across(paperTube, DEEP), 'plastic', COLORS.paper)
  const core = new Shape()
  core.absarc(0, 0, 0.0041, 0, 2 * PI)
  core.holes.push(new Path().absarc(0, 0, 0.0027, 0, 2 * PI, true) as Path)
  roll(across(core, DEEP + 0.001), 'wood', 0xa88a5e)
  // Fine lines on the side, so that the turning can be seen
  for (let i = 0; i < 3; i++)
    roll(
      box(0.0004, 0.009, 0.0002, 0, 0.0105, INSIDE + DEEP / 2 + 0.0001).rotateZ((i * 2 * PI) / 3),
      'plastic',
      0xb9b4a6,
    )
  frame(disc(0.0024, rx, ry, PLATE, INSIDE + 0.0115, by(8, 16, 28)), 'machined', COLORS.metal)
  const strip = body('paper-roll', 'paper-strip')
  strip(
    box(PAPER.knife - rx, 0.0003, DEEP, (PAPER.knife + rx) / 2, PAPER.y, INSIDE),
    'plastic',
    COLORS.paper,
  )

  const printer = body('printer', 'printer')
  // Print head from above, and a rubber roller from below
  printer(box(0.011, 0.0065, DEEP + 0.004, PAPER.head, PAPER.y + 0.0042, INSIDE), 'plastic', COLORS.dark)
  printer(box(0.0026, 0.0008, DEEP + 0.002, PAPER.head, PAPER.y + 0.0007, INSIDE), 'brass', COLORS.copper)
  const feeder = body('printer', 'printer-roller')
  feeder(disc(0.0046, 0, 0, INSIDE - DEEP / 2 - 0.001, INSIDE + DEEP / 2 + 0.001), 'rubber', 0x3a3f45)
  feeder(
    disc(0.0014, 0, 0, INSIDE - DEEP / 2 - 0.004, INSIDE + DEEP / 2 + 0.0025, by(8, 14, 20)),
    'rubber',
    COLORS.metal,
  )
  feeder(box(0.0008, 0.006, 0.0003, 0, 0, INSIDE + DEEP / 2 + 0.0011), 'rubber', COLORS.metal)
  // The knife
  printer(
    box(0.0012, 0.0055, DEEP + 0.003, PAPER.knife + 0.0005, PAPER.y + 0.0045, INSIDE),
    'machined',
    COLORS.metal,
  )
  printer(
    box(0.0012, 0.003, DEEP + 0.003, PAPER.knife - 0.0012, PAPER.y - 0.0022, INSIDE),
    'machined',
    COLORS.metal,
  )
  // The wall behind, which carries them
  printer(
    block(0.026, 0.021, -0.0155, PAPER.y - 0.0008, PLATE, INSIDE - DEEP / 2 - 0.0035),
    'plastic',
    COLORS.dark,
  )
  for (const [x, y, w, h] of [
    [PAPER.head, PAPER.y + 0.0042, 0.009, 0.005],
    [PAPER.knife + 0.0005, PAPER.y + 0.0045, 0.0012, 0.004],
    [PAPER.knife - 0.0012, PAPER.y - 0.0022, 0.0012, 0.0024],
  ] as const)
    printer(
      block(w, h, x, y, INSIDE - DEEP / 2 - 0.0037, INSIDE - DEEP / 2 - 0.0014),
      'machined',
      COLORS.metal,
    )

  const { x: px, y: py } = TOUCH.pocket
  const pocket = body('pocket', 'pocket')
  const [pw, ph, low] = [0.042, 0.025, py - 0.0125]
  pocket(block(pw, 0.0015, px, low + 0.0008, 0.024, FRONT), 'plastic', COLORS.dark)
  for (const s of [-1, 1])
    pocket(
      block(0.0015, ph - 0.0015, px + s * (pw / 2 - 0.0008), py + 0.0008, 0.024, FRONT),
      'plastic',
      COLORS.dark,
    )
  pocket(block(pw - 0.003, ph - 0.006, px, py - 0.0015, 0.024, 0.0252), 'plastic', COLORS.dark)
  pocket(block(pw - 0.003, 0.005, px, low + 0.004, FRONT - 0.0015, FRONT), 'plastic', COLORS.dark)
  // Two rails guide the ticket forward
  for (const s of [-1, 1])
    frame(block(0.0025, 0.0025, px + s * 0.014, low + 0.003, PLATE, 0.024), 'machined', COLORS.metal)

  // --- Computer ---
  const computer = body('computer', 'computer')
  const [mx, my, mw, mh] = [-0.034, 0.036, 0.068, 0.045]
  computer(block(mw, mh, mx, my, PLATE, 0.006), 'machined', COLORS.metal)
  computer(block(mw - 0.008, mh - 0.008, mx, my, 0.006, 0.0072), 'plastic', COLORS.board)
  computer(block(0.013, 0.013, mx - 0.012, my + 0.002, 0.0072, 0.0092), 'plastic', COLORS.dark)
  for (let i = 0; i < by(4, 7, 9); i++)
    computer(
      block(0.0008, 0.011, mx - 0.017 + (i * 0.01) / (by(4, 7, 9) - 1), my + 0.002, 0.0092, 0.0135),
      'machined',
      COLORS.metal,
    )
  for (const i of [0, 1, 2])
    computer(
      block(0.0035, 0.018, mx + 0.008 + i * 0.006, my + 0.002, 0.0072, 0.0105),
      'plastic',
      i === 1 ? COLORS.dark : 0x3b4a9a,
    )
  for (const [x, y] of [
    [-0.024, -0.011],
    [-0.016, -0.012],
    [-0.004, -0.013],
    [0.004, -0.013],
  ] as const)
    computer(disc(0.0022, mx + x, my + y, 0.0072, 0.0115, by(8, 14, 22)), 'machined', COLORS.metal)
  // The sockets for the wires, along the upper edge
  for (const x of [-0.056, -0.05, -0.032, -0.012, -0.006])
    computer(box(0.0045, 0.0045, 0.012, x, 0.0572, 0.0155), 'plastic', COLORS.dark)

  // --- Wires to the computer ---
  const wires = body('wires', 'wires')
  const wire = (points: readonly (readonly [number, number, number])[], color: number, r = 0.0009) =>
    wires(
      new TubeGeometry(
        new CatmullRomCurve3(
          points.map((p) => new Vector3(...p)),
          false,
          'centripetal',
        ),
        by(12, 36, 64),
        r,
        by(4, 8, 12),
      ),
      'rubber',
      color,
      true,
    )
  const last = (x: number): [number, number, number][] => [
    [x, 0.0585, 0.024],
    [x, 0.0572, 0.021],
  ]
  wire([...WIRES.screen, [-0.056, 0.0572, 0.021]], COLORS.screenWire, 0.0012)
  wire([...WIRES.keys, [-0.05, 0.0572, 0.021]], COLORS.keyWire, 0.0012)
  wire(
    [[-0.029, 0.112, 0.001], [-0.0315, 0.1, 0.004], [-0.032, 0.075, 0.018], ...last(-0.032)],
    COLORS.dark,
  )
  wire(
    [
      [0.0455, 0.143, 0.038],
      [0.038, 0.139, 0.037],
      [0.0355, 0.128, 0.035],
      [0.0355, 0.08, 0.033],
      [0.02, 0.0685, 0.03],
      ...last(-0.006),
    ],
    COLORS.dark,
  )
  wire(
    [
      [0.0455, 0.18, 0.004],
      [0.04, 0.172, 0.006],
      [0.0395, 0.15, 0.012],
      [0.0395, 0.076, 0.03],
      [0.02, 0.0635, 0.028],
      ...last(-0.012),
    ],
    COLORS.dark,
  )

  // --- What moves ---
  body('coin', 'coin')(
    new CylinderGeometry(COIN.radius, COIN.radius, COIN.thick, round).rotateZ(PI / 2),
    'brass',
    COLORS.coin,
  )
  const ticket = body('ticket', 'ticket')
  ticket(box(PAPER.long, 0.0003, DEEP, 0, 0, 0), 'plastic', COLORS.paper)
  // The ink grows from its right end, as the paper passes the print head
  const code = body('ticket', 'ink-code')
  for (let i = 0; i < 9; i++)
    if (i !== 4 && i !== 7)
      code(
        box(
          0.0014,
          0.0001,
          0.0017,
          -0.0007 - (i % 3) * 0.0018,
          0.0002,
          -0.0035 + Math.floor(i / 3) * 0.0021,
        ),
        'plastic',
        COLORS.ink,
      )
  const words = body('ticket', 'ink-words')
  const line = (w: number, d: number, right: number, z: number) =>
    words(box(w, 0.0001, d, right - w / 2, 0.0002, z), 'plastic', COLORS.ink)
  line(0.008, 0.0032, -0.0028, -0.0045)
  line(0.0108, 0.0012, 0, -0.0008)
  line(0.0085, 0.0012, -0.0023, 0.0015)
  for (let i = 0; i < 7; i++) line(i % 3 ? 0.0004 : 0.0009, 0.0035, -i * 0.0016, 0.0052)
  for (const kind of ['screen', 'keys'] as const)
    body('signal', `choice-${kind}`, true)(
      new SphereGeometry(0.0026, by(8, 16, 24), by(6, 12, 16)),
      'spark',
      COLORS.signal,
      true,
    )
  body('signal', 'check', true)(
    new CylinderGeometry(0.0011, 0.0011, 0.011, by(6, 12, 20)).rotateZ(PI / 2),
    'spark',
    COLORS.signal,
  )

  const ways = {
    screen: new CatmullRomCurve3(
      WIRES.screen.map((p) => new Vector3(...p)),
      false,
      'centripetal',
    ),
    keys: new CatmullRomCurve3(
      WIRES.keys.map((p) => new Vector3(...p)),
      false,
      'centripetal',
    ),
  }
  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const size = (seen: number) => (seen > 0.03 ? new Vector3(seen, seen, seen) : none)
  const X = new Vector3(1, 0, 0)
  const Z = new Vector3(0, 0, 1)
  const pose = (phase: number): Record<string, Pose> => {
    const coin = coinAt(phase)
    const paper = ticketAt(phase)
    const choice = choiceAt(phase)
    const feed = feedAt(phase)
    const tip = between(phase, 0.45, 0.475)
    const slant = new Quaternion().setFromAxisAngle(X, paper.slant)
    const ink = (kind: keyof typeof INK): Pose => {
      const shown = inkAt(phase, kind)
      return {
        position: new Vector3(...paper.place).setX(paper.place[0] + INK[kind][1] * paper.seen),
        rotation: slant,
        scale: shown * paper.seen > 0.03 ? new Vector3(shown, 1, 1).multiplyScalar(paper.seen) : none,
      }
    }
    return {
      // It lands on its edge and tips over
      coin: {
        position: new Vector3(...coin.place).setY(coin.place[1] - 0.0065 * tip),
        rotation: new Quaternion().setFromAxisAngle(Z, 1.35 * tip),
        scale: size(coin.seen),
      },
      check: { position: new Vector3(ox, CHECK, INSIDE + 0.0004), scale: size(checkAt(phase)) },
      'choice-screen': { position: ways.screen.getPointAt(choice.way), scale: size(choice.seen) },
      'choice-keys': { position: ways.keys.getPointAt(choice.way), scale: size(choice.seen) },
      ticket: {
        position: new Vector3(...paper.place),
        rotation: slant,
        scale: size(paper.seen),
      },
      'ink-code': ink('code'),
      'ink-words': ink('words'),
      // One whole third of a turn, so that the lines stand where they were
      'paper-roll': {
        position: new Vector3(rx, ry, 0),
        rotation: new Quaternion().setFromAxisAngle(Z, (-feed / PAPER.long) * ((2 * PI) / 3)),
      },
      'printer-roller': {
        position: new Vector3(PAPER.head, PAPER.y - 0.0049, 0),
        rotation: new Quaternion().setFromAxisAngle(Z, (-feed / PAPER.long) * 2 * PI),
      },
    }
  }
  return { bodies, pose, frames: by(80, 160, 200) }
}
