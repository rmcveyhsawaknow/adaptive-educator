// A round compass with a bar magnet beside it. The cut takes away the front half of the case, the card and the glass.
// How the needle turns is in compass-motion.ts.
import { ConeGeometry, Path, Shape, Vector3, type BufferGeometry } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { arrowsAt, magnetAt, needleAt, turnAt } from './compass-motion.ts'
import { HIDDEN, letter, turned, workshop } from './shapes.ts'

const { PI, cos, sin } = Math

const COLORS = {
  case: 0xc9a24a,
  glass: 0xdfeef5,
  card: 0xf7f1e1,
  ink: 0x2b2f33,
  north: 0xd6452f,
  south: 0x2f6fc4,
  steel: 0xaab1b7,
  pin: 0x8d959b,
  cap: 0xc9a24a,
  mark: 0xffffff,
  down: 0x7a4fb0,
  up: 0x3f9b4b,
  board: 0xb98a55,
}

/** Heights: the card, the tip of the pin and the glass. */
const [CARD, TIP, GLASS] = [0.0034, 0.0112, 0.0156]

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, lathe, bar, block } = workshop(tier)
  const flat = <T extends BufferGeometry>(geometry: T) => geometry.rotateX(-PI / 2)

  const shell = body('case')
  shell(
    lathe([
      [0, 0],
      [0.034, 0],
      [0.036, 0.002],
      [0.036, 0.0176],
      [0.0345, 0.0189],
      [0.0318, 0.0189],
      [0.0318, GLASS + 0.0015],
      [0.0334, GLASS + 0.0013],
      [0.0334, 0.0024],
      [0, 0.0024],
    ]),
    'brass',
    COLORS.case,
  )
  body('glass')(
    lathe([
      [0, GLASS],
      [0.033, GLASS],
      [0.033, GLASS + 0.001],
      [0, GLASS + 0.001],
    ]),
    'glass',
    COLORS.glass,
  )

  // --- Card with the four directions. North is at the right ---
  const card = body('card')
  const round = new Shape().absarc(0, 0, 0.033, 0, 2 * PI)
  round.holes.push(new Path().absarc(0, 0, 0.0021, 0, 2 * PI, true))
  card(
    flat(extruded(round, 0.0009, 0, by(18, 44, 70))).translate(0, CARD - 0.00046, 0),
    'plastic',
    COLORS.card,
  )
  const names = ['N', 'E', 'S', 'W'] as const
  names.forEach((name, i) => {
    // From north, east is a quarter turn to the right
    const turn = (i * PI) / 2
    // N and S stand beside their marks, on the side that the cut keeps
    const [x, z] = i % 2 ? [0, 0.0275 * sin(turn)] : [0.0232 * cos(turn), -0.0047]
    for (const stroke of letter(name, i ? 0.0058 : 0.0072, 0.0005))
      card(flat(stroke).translate(x, CARD + 0.0002, z), 'paint', i ? COLORS.ink : COLORS.north)
  })
  for (let i = 0; i < 24; i++) {
    if (i % 12 === 6) continue
    const turn = (i * PI) / 12
    card(
      block(i % 3 ? 0.0022 : 0.0042, 0.0005, 0.0007, 0.0001)
        .translate(0.0304 - (i % 3 ? 0 : 0.001), 0, 0)
        .rotateY(-turn)
        .translate(0, CARD + 0.0002, 0),
      'paint',
      COLORS.ink,
    )
  }

  // --- Pin and needle ---
  body('pin')(
    lathe([
      [0, 0.0025],
      [0.0019, 0.0025],
      [0.0019, 0.0042],
      [0.0007, 0.0052],
      [0.0005, TIP - 0.0012],
      [0.0001, TIP],
      [0, TIP],
    ]),
    'machined',
    COLORS.pin,
  )
  const LONG = 0.0235
  const half = () => {
    const shape = new Shape()
    shape.moveTo(0.0014, -0.0052)
    shape.lineTo(LONG, 0)
    shape.lineTo(0.0014, 0.0052)
    shape.closePath()
    return flat(extruded(shape, 0.0018, 0.0004))
  }
  body('needle-north', 'needle-north')(half(), 'paint', COLORS.north)
  body('needle-south', 'needle-south')(half().rotateY(PI), 'machined', COLORS.steel)
  // A small cap with a hollow below. The tip of the pin stands in it
  body('cap')(
    lathe([
      [0, 0.0004],
      [0.0009, -0.0015],
      [0.0021, -0.0015],
      [0.0021, 0.0016],
      [0.0012, 0.0026],
      [0, 0.0026],
    ]),
    'brass',
    COLORS.cap,
  )

  // --- Magnet ---
  const [HALF, HIGH, DEEP] = [0.0105, 0.012, 0.015]
  const magnet = (part: string, side: number, name: 'N' | 'S', color: number) => {
    const add = body(part, part)
    add(block(2 * HALF - 0.0002, HIGH, DEEP, 0.0012).translate(side * HALF, 0, 0), 'paint', color)
    for (const stroke of letter(name, 0.0082, 0.0005)) {
      add(stroke.clone().translate(side * HALF, 0, DEEP / 2 + 0.0001), 'paint', COLORS.mark)
      add(
        stroke
          .clone()
          .rotateY(PI)
          .translate(side * HALF, 0, -DEEP / 2 - 0.0001),
        'paint',
        COLORS.mark,
      )
      add(flat(stroke).translate(side * HALF, HIGH / 2 + 0.0001, 0), 'paint', COLORS.mark)
    }
  }
  magnet('magnet-south', 1, 'S', COLORS.south)
  magnet('magnet-north', -1, 'N', COLORS.north)

  // --- Arrows for the two forces on the needle ---
  const arrow = (part: string, side: number, color: number) => {
    const add = body(part, part, true)
    add(bar([0, 0, 0], [0, side * 0.0105, 0], 0.0011), 'paint', color)
    const tip = new ConeGeometry(0.0028, 0.0052, by(8, 18, 28))
    if (side < 0) tip.rotateX(PI)
    add(tip.translate(0, side * 0.0128, 0), 'paint', color)
  }
  arrow('weight', -1, COLORS.down)
  arrow('support', 1, COLORS.up)

  const board = body('board')
  board(block(0.19, 0.006, 0.086, 0.003).translate(-0.027, -0.0032, 0), 'wood', COLORS.board)
  // A sign that stands beside the compass: north is this way
  const sign = body('sign')
  sign(block(0.018, 0.022, 0.0016, 0.001).translate(0.0525, 0.0145, -0.004), 'plastic', COLORS.card)
  sign(bar([0.0525, -0.001, -0.004], [0.0525, 0.004, -0.004], 0.0012), 'machined', COLORS.pin)
  const front = -0.004 + 0.0009
  for (const stroke of letter('N', 0.0105, 0.0005))
    sign(stroke.translate(0.0525, 0.0172, front), 'paint', COLORS.north)
  sign(bar([0.0465, 0.0078, front], [0.0545, 0.0078, front], 0.0008), 'paint', COLORS.north)
  sign(
    new ConeGeometry(0.0021, 0.0042, by(8, 16, 24)).rotateZ(-PI / 2).translate(0.0566, 0.0078, front),
    'paint',
    COLORS.north,
  )

  const pose = (phase: number): Record<string, Pose> => {
    const at = { position: new Vector3(0, TIP - 0.0003, 0), rotation: turned('y', needleAt(phase)) }
    const magnet = {
      position: new Vector3(magnetAt(phase), HIGH / 2 + 0.0002, 0),
      rotation: turned('y', turnAt(phase)),
    }
    const size = arrowsAt(phase)
    const scale = size > 0.01 ? new Vector3(size, size, size) : HIDDEN.scale!
    return {
      'needle-north': at,
      'needle-south': at,
      cap: at,
      'magnet-north': magnet,
      'magnet-south': magnet,
      // Both start at the middle of the needle, in front of it
      weight: { position: new Vector3(-0.006, TIP - 0.002, 0.005), scale },
      support: { position: new Vector3(0.006, TIP + 0.002, 0.005), scale },
    }
  }
  return { bodies, pose, frames: 200 }
}
