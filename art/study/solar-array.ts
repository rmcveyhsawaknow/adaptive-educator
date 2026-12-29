// Three solar panels on a roof, and below them on a wall the DC switch, the inverter, the AC switch and the service
// panel. The cut opens the cases of the switches and of the inverter. How everything moves is in solar-array-motion.ts.
import { BoxGeometry, type BufferGeometry, Shape, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import { type Point, smoothPath, turned, workshop } from './parts.ts'
import {
  acOpenAt,
  BLADES,
  CASES,
  dcOpenAt,
  DEPTH,
  dotAt,
  DOTS,
  isLit,
  type Lamp,
  LAMPS,
  lockAt,
  MINUS,
  onRoof,
  PANELS,
  type Place,
  PLUS,
  ROOF,
  storedAt,
  swingAt,
  WIRE,
} from './solar-array-motion.ts'

const { PI } = Math
const MM = 0.001
const COLORS = {
  glass: 0x1d3a6b,
  line: 0x9fb4cf,
  frame: 0xc4cad0,
  roof: 0x8a5f4c,
  wall: 0xd9d2c3,
  gray: 0xaab2b8,
  inverter: 0xe9ecee,
  board: 0x2f7a52,
  chip: 0x24282c,
  can: 0x3569b5,
  stored: 0xf08a24,
  red: 0xc62f2f,
  black: 0x25292d,
  blue: 0x3b5f9c,
  copper: 0xc97b3f,
  lock: 0xc62f2f,
  tag: 0xf6e7a8,
  charge: 0xffd23c,
  dark: 0x59606a,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body: make, bar, tube, extruded } = workshop(tier)
  const body = (part: string, name = part, more: Partial<Body> = {}) => {
    make(part, name)
    const made = Object.assign(bodies.at(-1)!, more)
    return (geometry: BufferGeometry, surface: Surface, color: number, piece: Partial<Piece> = {}) =>
      void made.pieces.push({ geometry: geometry.scale(MM, MM, MM), surface, color, ...piece })
  }
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  const ball = (r: number, [x, y, z]: Place = [0, 0, 0], sides = by(8, 14, 22)) =>
    new SphereGeometry(r, sides, Math.round(sides * 0.7)).translate(x, y, z)
  const round = (r: number, from: Point, to: Point) => bar(from, to, r, r, by(6, 14, 24))
  /** A box on the roof: across, up the slope, and above its surface. */
  const roofBox = (x0: number, x1: number, u0: number, u1: number, n0: number, n1: number) =>
    box(x0, x1, u0, u1, n0, n1)
      .rotateX(ROOF.slope - PI / 2)
      .translate(0, ROOF.y, ROOF.z)
  /** Straight wires with a ball at each corner. */
  const wired = (way: readonly Place[], r: number = WIRE.r) => [
    ...way.slice(1).map((to, i) => round(r, way[i]!, to)),
    ...way.slice(1, -1).map((at) => ball(r, at, by(6, 10, 16))),
  ]

  // --- The house ---
  const roof = body('roof')
  roof(box(-152, 152, 0, 4, -40, 40), 'paint', COLORS.dark)
  roof(box(-150, 150, 4.2, 144, -34, -30), 'paint', COLORS.wall)
  roof(roofBox(-152, 152, 0, ROOF.long, -ROOF.thick, 0), 'paint', COLORS.roof)
  for (const x of [-147, 147]) {
    const gable = new Shape()
    // x stands for z here
    gable.moveTo(-29.7, 104.3)
    gable.lineTo(12, 104.3)
    gable.lineTo(12, 114.6)
    gable.lineTo(-29.7, 143.8)
    gable.closePath()
    roof(
      extruded(gable, 4, 0)
        .rotateY(-PI / 2)
        .translate(x, 0, 0),
      'paint',
      COLORS.wall,
    )
  }
  // The rails that carry the panels, with their feet
  for (const up of [20, 52]) {
    roof(roofBox(-145, 145, up - 1.5, up + 1.5, 2, PANELS.low - 0.2), 'machined', COLORS.frame)
    for (const x of [-130, -78, -26, 26, 78, 130])
      roof(roofBox(x - 2, x + 2, up - 3, up + 3, 0.1, 1.9), 'machined', COLORS.frame)
  }

  // --- The panels, and the cables between them ---
  const panels = body('panels')
  const { from, to, low, high, wide } = PANELS
  for (const at of PANELS.at) {
    const [x0, x1] = [at - wide / 2, at + wide / 2]
    panels(roofBox(x0, x1, from, from + 1.6, low, high), 'machined', COLORS.frame)
    panels(roofBox(x0, x1, to - 1.6, to, low, high), 'machined', COLORS.frame)
    for (const x of [x0, x1 - 1.6])
      panels(roofBox(x, x + 1.6, from + 1.7, to - 1.7, low, high), 'machined', COLORS.frame)
    panels(
      roofBox(x0 + 1.7, x1 - 1.7, from + 1.7, to - 1.7, low + 0.6, high - 0.7),
      'ceramic',
      COLORS.glass,
    )
    // White lines between the cells, six across and four up
    const [dx, du] = [(wide - 3.4) / 6, (to - from - 3.4) / 4]
    for (let i = 1; i < 6; i++) {
      const x = x0 + 1.7 + dx * i
      panels(
        roofBox(x - 0.35, x + 0.35, from + 1.8, to - 1.8, high - 0.65, high - 0.45),
        'ceramic',
        COLORS.line,
      )
    }
    for (let i = 1; i < 4; i++) {
      const u = from + 1.7 + du * i
      panels(
        roofBox(x0 + 1.8, x1 - 1.8, u - 0.35, u + 0.35, high - 0.65, high - 0.45),
        'ceramic',
        COLORS.line,
      )
    }
  }
  const plugs = body('plugs')
  const strip = (x: number) => onRoof(x, 2.5, 3.6)
  for (const x of [-48, 48]) {
    // Out of one panel, along the edge, and into the next
    const under = (side: number) => onRoof(x + side * 14, 8.5, 3.6)
    for (const way of [
      [under(-1), strip(x - 14), strip(x - 6)],
      [strip(x + 6), strip(x + 14), under(1)],
    ])
      for (const piece of wired(way, 1.1)) plugs(piece, 'plastic', COLORS.black)
    plugs(round(2.3, strip(x - 6.5), strip(x - 0.2)), 'plastic', COLORS.black)
    plugs(round(1.9, strip(x + 0.2), strip(x + 6.5)), 'plastic', COLORS.black)
  }

  // --- The wires ---
  const smooth = (points: readonly Place[]) =>
    tube(smoothPath(points), WIRE.r, by(10, 24, 44), by(5, 9, 14))
  const dc = body('dc-wires')
  const [plusBend, minusBend, minusLaid] = [PLUS.slice(0, 5), MINUS.slice(6, 13), MINUS.slice(12)]
  dc(
    tube(smoothPath([onRoof(-138, 8.5, 3.6), ...plusBend]), WIRE.r, by(12, 30, 50), by(5, 9, 14)),
    'plastic',
    COLORS.red,
  )
  dc(smooth(minusBend), 'plastic', COLORS.black)
  for (const piece of wired([...minusLaid, onRoof(138, 8.5, 3.6)])) dc(piece, 'plastic', COLORS.black)
  const Z = WIRE.z
  const tip = BLADES.pivot + BLADES.long
  /** The fixed contact above a blade. The blade slides in from the side, between its two leaves. */
  const jaw = (x: number) => [
    box(x - 1.3, x + 1.3, tip + 0.4, tip + 2.2, Z - 2.7, Z + 2.7),
    box(x - 1.3, x + 1.3, tip - 3, tip + 0.3, Z - 2.7, Z - 1.9),
    box(x - 1.3, x + 1.3, tip - 3, tip + 0.3, Z + 1.9, Z + 2.7),
  ]
  for (const [x, way, color] of [
    [BLADES.dc[0], PLUS.slice(5), COLORS.red],
    [BLADES.dc[1], MINUS.slice(0, 6), COLORS.black],
  ] as const) {
    dc(round(WIRE.r, [x, 92, Z], [x, tip + 2, Z]), 'plastic', color)
    for (const piece of jaw(x)) dc(piece, 'plastic', COLORS.copper)
    for (const piece of wired(way)) dc(piece, 'plastic', color)
  }
  const ac = body('ac-wires')
  const lines: [Place[], Place[]] = [
    [
      [22, 57, Z],
      [22, 13, Z],
      [BLADES.ac[1], 13, Z],
      [BLADES.ac[1], BLADES.pivot, Z],
    ],
    [
      [28, 57, Z],
      [28, 25, Z],
      [BLADES.ac[0], 25, Z],
      [BLADES.ac[0], BLADES.pivot, Z],
    ],
  ]
  const ups: [Place[], Place[]] = [
    [
      [BLADES.ac[1], tip + 1.5, Z],
      [BLADES.ac[1], 88, Z],
      [122, 88, Z],
      [122, 78, Z],
    ],
    [
      [BLADES.ac[0], tip + 1.5, Z],
      [BLADES.ac[0], 101, Z],
      [136, 101, Z],
      [136, 78, Z],
    ],
  ]
  for (const way of [...lines, ...ups]) for (const piece of wired(way)) ac(piece, 'plastic', COLORS.blue)

  for (const x of BLADES.ac) for (const piece of jaw(x)) ac(piece, 'plastic', COLORS.copper)

  // --- Cases with thin walls ---
  const hollow = (at: { left: number; right: number; bottom: number; top: number }, thick = 1.6) => {
    const { left, right, bottom, top } = at
    const { back, front } = DEPTH
    return [
      box(left, right, bottom, top, back, back + thick),
      box(left, right, bottom, top, front - thick, front),
      box(left, left + thick, bottom, top, back + thick + 0.1, front - thick - 0.1),
      box(right - thick, right, bottom, top, back + thick + 0.1, front - thick - 0.1),
      box(
        left + thick + 0.1,
        right - thick - 0.1,
        bottom,
        bottom + thick,
        back + thick + 0.1,
        front - thick - 0.1,
      ),
      box(
        left + thick + 0.1,
        right - thick - 0.1,
        top - thick,
        top,
        back + thick + 0.1,
        front - thick - 0.1,
      ),
    ]
  }
  for (const [part, at, color] of [
    ['dc-switch', CASES.dc, COLORS.gray],
    ['inverter-case', CASES.inverter, COLORS.inverter],
    ['ac-switch', CASES.ac, COLORS.gray],
  ] as const) {
    const case_ = body(part)
    for (const wall of hollow(at)) case_(wall, 'paint', color)
    // A plate with a hole beside the lowered handle. The lock goes through both.
    if (part !== 'inverter-case')
      case_(box(at.right + 0.1, at.right + 4.8, 41.5, 50, -12.2, -11), 'paint', color)
  }
  // The handle on the side of each switch, around its pivot
  for (const part of ['dc-switch', 'ac-switch'] as const) {
    const handle = body(part, `${part}-handle`)
    handle(round(3.4, [0.2, 0, 0], [5, 0, 0]), 'paint', COLORS.red)
    handle(box(1.4, 4.8, 3, 19, -2.6, 2.6), 'paint', COLORS.red)
  }
  const grid = body('grid-panel')
  const g = CASES.grid
  grid(box(g.left, g.right, g.bottom, g.top, DEPTH.back, 6), 'paint', COLORS.gray)
  grid(box(g.left + 3, g.right - 3, g.bottom + 3, 58, 6.1, 7.2), 'paint', COLORS.inverter)
  grid(round(9, [129, 70, 6.1], [129, 70, 11]), 'paint', COLORS.inverter)
  grid(box(125, 133, 67, 73, 11.1, 11.6), 'paint', COLORS.black)
  grid(round(2.6, [129, g.bottom - 0.2, -16], [129, 4.2, -16]), 'paint', COLORS.black)

  // --- In the switches ---
  const blades = [
    ...BLADES.dc.map((x, i) => ({ name: `dc-blade-${i}`, x, open: dcOpenAt })),
    ...BLADES.ac.map((x, i) => ({ name: `ac-blade-${i}`, x, open: acOpenAt })),
  ]
  for (const { name } of blades) {
    const blade = body('switch-blades', name)
    blade(box(-1.3, 1.3, 0, BLADES.long, -1.8, 1.8), 'machined', COLORS.copper)
    blade(round(2.6, [0, 0, -2.4], [0, 0, 2.4]), 'machined', COLORS.copper)
  }

  // --- In the inverter ---
  const chips = body('switching-chips')
  chips(box(-40, 32, 38, 94, -25, -23.4), 'plastic', COLORS.board)
  for (const x of [8, 20.5])
    for (const y of [57, 74]) {
      chips(box(x, x + 10.5, y, y + 14, -23.2, -3), 'plastic', COLORS.chip)
      chips(box(x + 3, x + 7.5, y + 5, y + 9, -2.9, -2.4), 'plastic', COLORS.frame)
    }
  const CANS = { at: [-33, -18.5, -4], r: 6, low: 52, high: 90 } as const
  const can = body('capacitors')
  const stored = body('capacitors', 'stored-charge', { unshaded: true })
  /** Half a ring, or half a disk, that stands and is open to the front. */
  const halfRing = (r: number, hole: number, tall: number) => {
    const shape = new Shape()
    shape.absarc(0, 0, r, 0, PI, false)
    if (hole) shape.absarc(0, 0, hole, PI, 0, true)
    shape.closePath()
    return extruded(shape, tall, 0, by(6, 14, 24)).rotateX(-PI / 2)
  }
  for (const x of CANS.at) {
    const tall = CANS.high - CANS.low
    can(
      halfRing(CANS.r, CANS.r - 0.9, tall).translate(x, (CANS.low + CANS.high) / 2, Z + 3),
      'plastic',
      COLORS.can,
    )
    for (const y of [CANS.low + 0.6, CANS.high - 0.6])
      can(halfRing(CANS.r - 1, 0, 1.2).translate(x, y, Z + 3), 'plastic', COLORS.can)
    // One lead to the minus wire, and one behind it to the plus wire
    can(round(0.8, [x - 1, 47, Z], [x - 1, CANS.low - 0.1, Z]), 'plastic', COLORS.black)
    const plus = x + 3
    for (const piece of wired(
      [
        [plus, 40, Z],
        [plus, 42.5, Z - 2.7],
        [plus, 49.5, Z - 2.7],
        [plus, CANS.low - 0.1, Z - 1],
      ],
      0.8,
    ))
      can(piece, 'plastic', COLORS.red)
    stored(
      halfRing(CANS.r - 1.3, 0, tall - 3).translate(x, (tall - 3) / 2, Z + 3),
      'plastic',
      COLORS.stored,
    )
  }

  // --- Locks and tags, where each handle ends when it is down ---
  // The lead of the first can ends left of the plus wire, so that wire gets a short piece more
  can(round(WIRE.r, [CANS.at[0] + 3, 40, Z], [-22, 40, Z]), 'plastic', COLORS.red)

  const HANDLE = 62
  const spots = [
    ['dc', CASES.dc.right + 3.1],
    ['ac', CASES.ac.right + 3.1],
  ] as const
  for (const [name, x] of spots) {
    const lock = body('padlocks', `lock-${name}`)
    lock(
      new TorusGeometry(5.5, 0.9, by(5, 8, 12), by(10, 20, 32), PI)
        .rotateY(PI / 2)
        .translate(x, HANDLE - 21, -8),
      'plastic',
      COLORS.frame,
    )
    lock(box(x - 2.6, x + 2.6, HANDLE - 30, HANDLE - 21.2, -14.8, -1.2), 'plastic', COLORS.lock)
    lock(box(x - 2.6, x + 5.4, HANDLE - 37.5, HANDLE - 26, -1, -0.4), 'plastic', COLORS.tag)
    lock(box(x - 1.6, x + 4.4, HANDLE - 31, HANDLE - 29, -0.3, -0.1), 'plastic', COLORS.lock)
  }

  // --- Lamps between two wires ---
  const lamps = body('lamps')
  const across: Record<Lamp, [Place, Place]> = {
    panels: [
      [-116.8, 88.5, Z],
      [-101.2, 88.5, Z],
    ],
    inverter: [
      [-66, 14.2, Z],
      [-66, 23.8, Z],
    ],
    output: [
      [47, 14.2, Z],
      [47, 23.8, Z],
    ],
    grid: [
      [104, 89.2, Z],
      [104, 99.8, Z],
    ],
  }
  const each = Object.entries(LAMPS) as [Lamp, Place][]
  for (const [lamp, at] of each) {
    lamps(round(0.7, ...across[lamp]), 'plastic', COLORS.dark)
    lamps(ball(3.4, at), 'plastic', COLORS.dark, { smooth: true })
    body('lamps', `lit-${lamp}`, { unshaded: true })(ball(4), 'spark', 0xffe14d, { smooth: true })
  }

  // --- What moves in the wires ---
  for (let i = 0; i < DOTS; i++)
    body('charge', `dot-${i}`, { unshaded: true })(ball(2.4), 'plastic', COLORS.charge, { smooth: true })
  const swings: [string, Place[]][] = [
    [
      'swing-a',
      [
        [36, 13, Z],
        [60, 13, Z],
        [106, 88, Z],
      ],
    ],
    [
      'swing-b',
      [
        [37, 25, Z],
        [57, 25, Z],
        [94, 101, Z],
      ],
    ],
  ]
  for (const [name, places] of swings) {
    const swing = body('charge', name, { unshaded: true })
    for (const at of places) swing(ball(2.4, at), 'plastic', COLORS.charge, { smooth: true })
  }

  const none = 1e-5
  const sized = (s: number) => new Vector3(1, 1, 1).multiplyScalar(Math.max(s, none))
  const place = ([x, y, z]: Place) => new Vector3(x, y, z).multiplyScalar(MM)
  const pose = (phase: number): Record<string, Pose> => {
    const poses: Record<string, Pose> = {}
    for (const { name, x, open } of blades)
      poses[name] = {
        position: place([x, BLADES.pivot, Z]),
        rotation: turned('z', -BLADES.open * open(phase)),
      }
    for (const [part, at, open] of [
      ['dc-switch', CASES.dc, dcOpenAt],
      ['ac-switch', CASES.ac, acOpenAt],
    ] as const)
      poses[`${part}-handle`] = {
        position: place([at.right, HANDLE, -8]),
        rotation: turned('x', PI * open(phase)),
      }
    poses['stored-charge'] = {
      position: place([0, CANS.low + 1.5, 0]),
      // Nothing at all when they are empty, and not a flat disk
      scale: storedAt(phase) ? new Vector3(1, storedAt(phase), 1) : sized(0),
    }
    for (const [name, x] of spots) {
      const s = lockAt(name, phase)
      const at: Place = [x, HANDLE - 21, -8]
      poses[`lock-${name}`] = { position: place(at).multiplyScalar(1 - Math.max(s, none)), scale: sized(s) }
    }
    for (const [lamp, at] of each)
      poses[`lit-${lamp}`] = { position: place(at), scale: sized(isLit(lamp, phase) ? 1 : 0) }
    for (let i = 0; i < DOTS; i++) {
      const { at, size } = dotAt(phase, i)
      poses[`dot-${i}`] = { position: place(at), scale: sized(size) }
    }
    const swing = swingAt(phase)
    poses['swing-a'] = { position: place([swing, 0, 0]) }
    poses['swing-b'] = { position: place([-swing, 0, 0]) }
    return poses
  }
  return { bodies, pose, frames: 250 }
}
