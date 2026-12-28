// A laptop, opened flat and standing on a holder, so that the keyboard and the screen both face the viewer.
// The cut takes away the top cover with the keys. How the signals go is in laptop-motion.ts.
import { BoxGeometry, Path, Shape, SphereGeometry, Vector3, type CatmullRomCurve3 } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import {
  dotAt,
  DOTS,
  fanAt,
  keyAt,
  memoryAt,
  powerAt,
  screenAt,
  storageAt,
  workAt,
} from './laptop-motion.ts'
import { HIDDEN, letter, smoothPath, turned, workshop, type Point } from './parts.ts'

const { PI } = Math

const COLORS = {
  case: 0xb9bec4,
  cover: 0xc9ced3,
  key: 0x2b2f35,
  pressed: 0xe8a33a,
  mark: 0xffffff,
  glass: 0x101418,
  lit: 0xe9f2fb,
  ink: 0x1d2a38,
  board: 0x1f7a4d,
  trace: 0x6cc08d,
  chip: 0x24282d,
  plate: 0xc8ccd0,
  work: 0xffb52e,
  memory: 0x2458b8,
  storage: 0x7a3fa0,
  gold: 0xd9ae4a,
  copper: 0xc9774a,
  fan: 0x3a4047,
  battery: 0x3b4046,
  label: 0xf2c94c,
  signal: 0x2f8fff,
  paper: 0xfff7dc,
  holder: 0x8a6b4a,
}

const [HALF, DEEP] = [0.15, 0.205]
/** The heights above the back of the case: the circuit board, and the inside of the cover. */
const [BOARD, COVER] = [0.0042, 0.0135]
const PROCESSOR: Point = [0.028, -0.052, 0]
const MEMORY: Point = [-0.05, -0.03, 0]
const STORAGE: Point = [-0.05, -0.083, 0]
const FAN: Point = [0.108, -0.05, 0]
const KEY: Point = [-0.1155, -0.0545, 0]

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, lathe, bar, tube, block } = workshop(tier)
  const rounded = (w: number, h: number, r: number) => {
    const shape = new Shape()
    shape.moveTo(-w + r, -h)
    shape.absarc(w - r, -h + r, r, -PI / 2, 0)
    shape.absarc(w - r, h - r, r, 0, PI / 2)
    shape.absarc(-w + r, h - r, r, PI / 2, PI)
    shape.absarc(-w + r, -h + r, r, PI, 1.5 * PI)
    return shape
  }

  // --- Case, cover and keys ---
  const middle = -DEEP / 2 - 0.004
  const shell = body('case')
  shell(
    extruded(rounded(HALF, DEEP / 2, 0.009), 0.0022, 0.0006).translate(0, middle, 0.0011),
    'machined',
    COLORS.case,
  )
  const rim = rounded(HALF, DEEP / 2, 0.009)
  rim.holes.push(
    new Path(
      rounded(HALF - 0.0022, DEEP / 2 - 0.0022, 0.007)
        .getPoints(by(4, 8, 14))
        .reverse(),
    ),
  )
  shell(
    extruded(rim, COVER - 0.002).translate(0, middle, 0.0021 + (COVER - 0.002) / 2),
    'machined',
    COLORS.case,
  )

  const cover = body('cover')
  cover(
    extruded(rounded(HALF, DEEP / 2, 0.009), 0.0014, 0.0004).translate(0, middle, COVER + 0.0008),
    'machined',
    COLORS.cover,
  )
  cover(block(0.1, 0.06, 0.0008, 0.0006).translate(0, -0.166, COVER + 0.0016), 'plastic', 0xaeb4ba)

  const keys = body('keys')
  const cap = (x: number, y: number, w: number) =>
    (tier === 'low' ? new BoxGeometry(w, 0.0148, 0.002) : block(w, 0.0148, 0.002, 0.0012)).translate(
      x,
      y,
      COVER + 0.0026,
    )
  const pitch = 0.0185
  const rows = [
    { y: -0.018, from: -0.1295, count: 15 },
    { y: -0.0362, from: -0.1295, count: 15 },
    { y: KEY[1], from: KEY[0] + pitch, count: 13 },
    { y: -0.0728, from: -0.1065, count: 12 },
  ]
  for (const { y, from, count } of rows)
    for (let i = 0; i < count; i++) keys(cap(from + i * pitch, y, 0.0162), 'plastic', COLORS.key)
  keys(cap(-0.1335, KEY[1], 0.0125), 'plastic', COLORS.key)
  keys(cap(-0.1275, -0.0728, 0.0215), 'plastic', COLORS.key)
  keys(cap(0.1255, -0.0728, 0.0245), 'plastic', COLORS.key)
  for (const [x, w] of [
    [-0.1185, 0.0385],
    [-0.085, 0.022],
    [0, 0.135],
    [0.0855, 0.022],
    [0.1185, 0.0385],
  ] as const)
    keys(cap(x, -0.091, w), 'plastic', COLORS.key)

  // The key that is tapped stays when the cover is gone. It stands on a small switch
  const top = 0.0026
  const pressed = body('key-a')
  pressed(block(0.0162, 0.0148, 0.0022, 0.0012).translate(0, 0, 0), 'plastic', COLORS.pressed)
  for (const stroke of letter('A', 0.0085, 0.0005))
    pressed(stroke.translate(0, 0, 0.0012), 'paint', COLORS.ink)
  pressed(bar([0, 0, -0.0012], [0, 0, -0.0062], 0.0022, 0.0026), 'plastic', COLORS.chip)

  // --- Screen ---
  const [WIDE, HIGH] = [0.15, 0.1]
  const up = HIGH + 0.004
  const screen = body('screen')
  screen(
    extruded(rounded(WIDE, HIGH, 0.009), 0.0062, 0.0008).translate(0, up, 0.0033),
    'machined',
    COLORS.case,
  )
  screen(
    extruded(rounded(WIDE - 0.007, HIGH - 0.008, 0.003), 0.0006).translate(0, up + 0.002, 0.0066),
    'paint',
    COLORS.glass,
  )
  for (const side of [1, -1])
    screen(bar([side * 0.07, 0, 0.004], [side * 0.105, 0, 0.004], 0.0038), 'dark-steel', COLORS.chip)
  body('screen', 'lit', true)(
    new BoxGeometry(2 * (WIDE - 0.0095), 2 * (HIGH - 0.0105), 0.0004),
    'paint',
    COLORS.lit,
  )
  const shown = body('screen', 'shown', true)
  for (const stroke of letter('A', 0.09, 0.0006)) shown(stroke, 'paint', COLORS.ink)

  // --- Circuit board with the chips ---
  const board = body('board')
  board(
    extruded(rounded(0.0995, 0.0415, 0.002), 0.0016).translate(-0.0345, -0.0545, BOARD - 0.0008),
    'plastic',
    COLORS.board,
  )
  const wire = (points: [number, number][]) => {
    for (let i = 1; i < points.length; i++) {
      const [[a, b], [c, d]] = [points[i - 1]!, points[i]!]
      board(
        new BoxGeometry(Math.abs(c - a) + 0.0012, Math.abs(d - b) + 0.0012, 0.0004).translate(
          (a + c) / 2,
          (b + d) / 2,
          BOARD + 0.0001,
        ),
        'paint',
        COLORS.trace,
      )
    }
  }
  const [px, py] = PROCESSOR
  const LANE = -0.0545
  for (const shift of [-0.0024, 0, 0.0024]) {
    wire([
      [KEY[0], LANE + shift],
      [px - 0.014, LANE + shift],
    ])
    wire([
      [MEMORY[0] + 0.026, MEMORY[1] + shift],
      [px + shift - 0.006, MEMORY[1] + shift],
      [px + shift - 0.006, py + 0.014],
    ])
    wire([
      [STORAGE[0] + 0.03, STORAGE[1] + shift],
      [px + shift - 0.006, STORAGE[1] + shift],
      [px + shift - 0.006, py - 0.014],
    ])
    wire([
      [px + 0.008 + shift, py + 0.014],
      [px + 0.008 + shift, -0.014],
    ])
  }
  const spots: [number, number, number, number][] = [
    [-0.118, -0.025, 0.012, 0.008],
    [-0.095, -0.022, 0.006, 0.006],
    [-0.12, -0.082, 0.009, 0.012],
    [-0.1, -0.086, 0.007, 0.005],
    [0.052, -0.085, 0.014, 0.008],
    [0.053, -0.021, 0.01, 0.007],
    [0.002, -0.071, 0.005, 0.008],
    [0.0, -0.041, 0.004, 0.006],
  ]
  for (const [x, y, w, h] of spots)
    board(new BoxGeometry(w, h, 0.0014).translate(x, y, BOARD + 0.0007), 'plastic', COLORS.chip)
  // The switch below the A key
  board(bar([KEY[0], KEY[1], BOARD], [KEY[0], KEY[1], 0.0078], 0.0036), 'plastic', COLORS.chip)
  // A flat cable runs through a slot in the case and over the hinge to the screen
  board(
    new BoxGeometry(0.0125, 0.0032, 0.0046).translate(px + 0.008, -0.0052, 0.0076),
    'rubber',
    COLORS.chip,
  )
  const cable = smoothPath([
    [px + 0.008, -0.015, BOARD + 0.0003],
    [px + 0.008, -0.006, BOARD + 0.0016],
    [px + 0.008, 0.001, 0.0088],
    [px + 0.008, 0.012, 0.0074],
  ])
  const strap = tube(cable, 0.0007, by(10, 20, 30), by(4, 8, 10))
  const { position } = strap.attributes
  for (let i = 0; i < position!.count; i++)
    position!.setX(i, (position!.getX(i) - px - 0.008) * 7 + px + 0.008)
  board(strap, 'rubber', COLORS.gold)

  const processor = body('processor')
  processor(block(0.028, 0.028, 0.0014, 0.0012).translate(px, py, BOARD + 0.0008), 'plastic', COLORS.board)
  processor(
    block(0.0205, 0.0205, 0.0016, 0.0014).translate(px, py, BOARD + 0.0022),
    'machined',
    COLORS.plate,
  )
  body('processor', 'busy', true)(block(0.0135, 0.0135, 0.0008, 0.001), 'spark', COLORS.work)

  const memory = body('memory')
  memory(
    new BoxGeometry(0.052, 0.022, 0.0012).translate(MEMORY[0], MEMORY[1], BOARD + 0.0014),
    'plastic',
    COLORS.memory,
  )
  for (const x of [-0.019, 0.019])
    memory(
      new BoxGeometry(0.0105, 0.015, 0.0014).translate(MEMORY[0] + x, MEMORY[1], BOARD + 0.0026),
      'plastic',
      COLORS.chip,
    )
  memory(
    new BoxGeometry(0.05, 0.0018, 0.0014).translate(MEMORY[0], MEMORY[1] - 0.0112, BOARD + 0.0014),
    'brass',
    COLORS.gold,
  )

  const storage = body('storage')
  storage(
    new BoxGeometry(0.06, 0.018, 0.0012).translate(STORAGE[0], STORAGE[1], BOARD + 0.0014),
    'plastic',
    COLORS.storage,
  )
  for (const x of [-0.021, 0.021])
    storage(
      new BoxGeometry(0.0135, 0.0135, 0.0014).translate(STORAGE[0] + x, STORAGE[1], BOARD + 0.0026),
      'plastic',
      COLORS.chip,
    )
  storage(
    new BoxGeometry(0.0018, 0.015, 0.0014).translate(STORAGE[0] + 0.0305, STORAGE[1], BOARD + 0.0014),
    'brass',
    COLORS.gold,
  )

  // --- Fan and battery ---
  const fan = body('fan')
  const frame = new Shape().absarc(0, 0, 0.029, 0, 2 * PI)
  frame.holes.push(new Path().absarc(0, 0, 0.0255, 0, 2 * PI, true))
  fan(extruded(frame, 0.0075, 0, by(12, 26, 40)).translate(FAN[0], FAN[1], 0.0064), 'plastic', COLORS.fan)
  // A flat copper pipe takes the heat from the processor to the fan
  fan(
    block(0.0415, 0.0062, 0.0014, 0.0006).translate(0.0588, -0.0465, BOARD + 0.0039),
    'brass',
    COLORS.copper,
  )
  const rotor = body('fan', 'rotor')
  rotor(
    lathe(
      [
        [0, -0.003],
        [0.0085, -0.003],
        [0.0085, 0.003],
        [0, 0.003],
      ],
      by(14, 30, 44),
    ).rotateX(PI / 2),
    'plastic',
    COLORS.chip,
  )
  const blades = 9
  for (let i = 0; i < blades; i++) {
    const turn = (i / blades) * 2 * PI
    const blade = new BoxGeometry(0.0155, 0.0009, 0.005)
      .rotateZ(0.5)
      .translate(0.0155, 0.003, 0)
      .rotateZ(turn)
    rotor(blade, 'plastic', i === 0 ? COLORS.label : 0x5a626b)
  }

  const battery = body('battery')
  for (const x of [-0.088, 0, 0.088])
    battery(block(0.084, 0.082, 0.0072, 0.002).translate(x, -0.153, 0.0062), 'plastic', COLORS.battery)
  // The sign of a battery with a flash
  const flash = new Shape()
  for (const [i, [x, y]] of (
    [
      [0.002, 0.014],
      [-0.007, -0.002],
      [-0.0005, -0.002],
      [-0.002, -0.014],
      [0.007, 0.002],
      [0.0005, 0.002],
    ] as const
  ).entries())
    if (i) flash.lineTo(x, y)
    else flash.moveTo(x, y)
  flash.closePath()
  battery(extruded(flash, 0.0004).translate(0, -0.153, 0.01), 'paint', COLORS.label)
  battery(
    new BoxGeometry(0.02, 0.018, 0.0012).translate(-0.02, -0.104, BOARD + 0.0014),
    'rubber',
    COLORS.chip,
  )

  // --- The letter where it is kept, and the signals ---
  for (const name of ['memory', 'storage']) {
    const tile = body(name, `copy-${name}`)
    tile(block(0.017, 0.016, 0.001, 0.0015), 'paint', COLORS.paper)
    for (const stroke of letter('A', 0.0115, 0.0004))
      tile(stroke.translate(0, 0, 0.0006), 'paint', COLORS.ink)
  }
  for (let i = 0; i < DOTS; i++)
    body('signal', `dot-${i}`, true)(
      new SphereGeometry(0.0026, by(8, 14, 20), by(6, 10, 14)),
      'spark',
      COLORS.signal,
    )

  // --- Holder ---
  const holder = body('holder')
  holder(block(0.22, 0.012, 0.09, 0.003).translate(0, -0.2175, 0.002), 'wood', COLORS.holder)
  for (const side of [1, -1])
    holder(block(0.014, 0.17, 0.01, 0.002).translate(side * 0.06, -0.128, -0.006), 'wood', COLORS.holder)

  const above = BOARD + 0.0045
  const ways: Record<string, CatmullRomCurve3> = {
    in: smoothPath([
      [KEY[0], LANE, above],
      [-0.06, LANE, above],
      [px - 0.008, LANE, above + 0.001],
    ]),
    keep: smoothPath([
      [px - 0.006, py + 0.006, above + 0.001],
      [px - 0.008, MEMORY[1] - 0.004, above],
      [px - 0.016, MEMORY[1], above],
      [MEMORY[0] + 0.004, MEMORY[1], above + 0.001],
    ]),
    out: smoothPath([
      [px + 0.008, py + 0.006, above + 0.001],
      [px + 0.008, -0.02, above],
      [px + 0.008, 0.002, 0.0125],
      [px + 0.008, 0.02, 0.0105],
      [0.018, 0.06, 0.0105],
    ]),
    save: smoothPath([
      [px - 0.006, py - 0.006, above + 0.001],
      [px - 0.008, STORAGE[1] + 0.004, above],
      [px - 0.016, STORAGE[1], above],
      [STORAGE[0] + 0.004, STORAGE[1], above + 0.001],
    ]),
  }
  const pose = (phase: number): Record<string, Pose> => {
    const there = (at: Point, amount: number): Pose => ({
      position: new Vector3(...at),
      scale: amount < 0.01 ? HIDDEN.scale! : new Vector3(amount, amount, amount),
    })
    const made: Record<string, Pose> = {
      'key-a': { position: new Vector3(KEY[0], KEY[1], COVER + top - 0.0016 * keyAt(phase)) },
      lit: there([0, up + 0.002, 0.0071], powerAt(phase)),
      shown: there([0, up + 0.004, 0.0077], screenAt(phase)),
      busy: there([px, py, BOARD + 0.0032], workAt(phase)),
      'copy-memory': there([MEMORY[0], MEMORY[1], BOARD + 0.0036], memoryAt(phase)),
      'copy-storage': there([STORAGE[0], STORAGE[1], BOARD + 0.0036], storageAt(phase)),
      rotor: { position: new Vector3(FAN[0], FAN[1], 0.0066), rotation: turned('z', fanAt(phase)) },
    }
    for (let i = 0; i < DOTS; i++) {
      const dot = dotAt(i, phase)
      made[`dot-${i}`] = {
        position: ways[dot.id]!.getPointAt(dot.along),
        scale: dot.seen ? new Vector3(1, 1, 1) : HIDDEN.scale!,
      }
    }
    return made
  }
  return { bodies, pose, frames: 240 }
}
