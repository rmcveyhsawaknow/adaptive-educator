// A dilution refrigerator for a quantum chip, many times smaller than a real one. Its axis is y. The cut takes away the front
// half of the can and of the three shields, where z is above 0. The plates stay whole. How the helium and the pulse
// move is in quantum-refrigerator-motion.ts.
import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  LatheGeometry,
  Quaternion,
  ShapeUtils,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import {
  AMPLIFIER,
  ANSWER,
  answerWire,
  ballAt,
  BALLS,
  CHAMBER,
  CHIP,
  DAMPERS,
  LINES,
  PIPES,
  PLATES,
  plug,
  POT,
  pulseAt,
  PUMP,
  RETURN,
  SEND,
  STAY,
  WIRE,
  wire,
  type Point,
} from './quantum-refrigerator-motion.ts'

const { PI, cos, sin } = Math

const COLORS = {
  can: 0xb4babf,
  shield: 0xd0d4d6,
  steel: 0xa9afb3,
  dark: 0x596066,
  gold: 0xd9a93f,
  copper: 0xc6794a,
  light: 0x9fd3ee,
  deep: 0x2c5f9e,
  helium: 0x2f7fd0,
  chip: 0x26324a,
  qubit: 0xe8edf2,
  pulse: 0xd8433b,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const round = by(24, 72, 128)
  const thin = by(6, 14, 24)

  const bodies: Body[] = []
  const body = (part: string, name = part) => {
    const made: Body = { part, name, pieces: [] }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number) =>
      void made.pieces.push({ geometry, surface, color })
  }
  /** A closed outline of [radius, y], turned around y. */
  const turned = (outline: readonly (readonly [number, number])[], from = 0, turn = 2 * PI) => {
    const points = outline.map(([radius, y]) => new Vector2(radius, y))
    if (ShapeUtils.area(points) < 0) points.reverse()
    return new LatheGeometry([...points, points[0]!.clone()], round, from, turn)
  }
  /** A standing cylinder from one height to another. */
  const post = (radius: number, from: number, to: number, x = 0, z = 0, sides = thin) =>
    new CylinderGeometry(radius, radius, to - from, sides).translate(x, (from + to) / 2, z)
  const box = (wide: number, high: number, deep: number, x: number, y: number, z: number) =>
    new BoxGeometry(wide, high, deep).translate(x, y, z)
  const tube = (way: readonly Point[], radius: number) => {
    const points = way.map(({ x, y, z }) => new Vector3(x, y, z))
    return new TubeGeometry(
      new CatmullRomCurve3(points, false, 'centripetal'),
      by(14, 40, 70),
      radius,
      thin,
    )
  }

  // --- Shell ---
  /** A can that is open at the top. */
  const cup = (radius: number, wall: number, top: number, bottom: number) =>
    turned([
      [0, bottom],
      [radius - 0.004, bottom],
      [radius, bottom + 0.004],
      [radius, top],
      [radius - wall, top],
      [radius - wall, bottom + 0.004 + wall],
      [radius - 0.004 - wall, bottom + wall],
      [0, bottom + wall],
    ])
  const can = body('can')
  const under = PLATES.top.y - PLATES.top.thick - 0.0003
  can(cup(0.0735, 0.0022, under - 0.005, -0.024), 'cast', COLORS.can)
  can(
    turned([
      [0.0713, under - 0.0047],
      [0.0785, under - 0.0047],
      [0.0785, under],
      [0.0713, under],
    ]),
    'cast',
    COLORS.can,
  )
  const shields = body('shields')
  for (const [plate, bottom] of [
    [PLATES.fifty, -0.0175],
    [PLATES.four, -0.0105],
    [PLATES.still, -0.0035],
  ] as const)
    shields(
      cup(plate.radius - 0.0012, 0.0013, plate.y - plate.thick - 0.0003, bottom),
      'machined',
      COLORS.shield,
    )

  // --- Plates and what hangs between them ---
  const disk = (plate: { y: number; thick: number; radius: number }) =>
    turned([
      [0, plate.y - plate.thick],
      [plate.radius - 0.0006, plate.y - plate.thick],
      [plate.radius, plate.y - plate.thick + 0.0006],
      [plate.radius, plate.y - 0.0006],
      [plate.radius - 0.0006, plate.y],
      [0, plate.y],
    ])
  /** Three thin rods that carry a plate from the one above it. */
  const rods = (
    add: ReturnType<typeof body>,
    above: { y: number; thick: number },
    plate: typeof PLATES.top | (typeof PLATES)[keyof typeof PLATES],
  ) => {
    for (const a of [-PI / 2, 0.27, PI - 0.27]) {
      const [x, z] = [(plate.radius - 0.0045) * cos(a), (plate.radius - 0.0045) * sin(a)]
      add(post(0.0014, plate.y, above.y - above.thick, x, z), 'machined', COLORS.steel)
      add(post(0.0026, plate.y, plate.y + 0.002, x, z, 6), 'machined', COLORS.dark)
    }
  }
  const top = body('top-plate')
  top(disk(PLATES.top), 'machined', COLORS.steel)
  for (let i = 0; i < by(8, 20, 28); i++) {
    const a = ((i + 0.5) / by(8, 20, 28)) * 2 * PI
    top(
      post(0.0021, PLATES.top.y, PLATES.top.y + 0.002, 0.0745 * cos(a), 0.0745 * sin(a), 6),
      'dark-steel',
      COLORS.dark,
    )
  }
  const [fifty, four, still, cold, mixing] = (
    ['plate-50', 'plate-4', 'still', 'cold-plate', 'mixing-chamber'] as const
  ).map((part) => body(part)) as [
    ReturnType<typeof body>,
    ReturnType<typeof body>,
    ReturnType<typeof body>,
    ReturnType<typeof body>,
    ReturnType<typeof body>,
  ]
  const order = [PLATES.top, PLATES.fifty, PLATES.four, PLATES.still, PLATES.cold, PLATES.mixing]
  for (const [i, add] of [fifty, four, still, cold, mixing].entries()) {
    add(disk(order[i + 1]!), 'brass', COLORS.gold)
    rods(add, order[i]!, order[i + 1]!)
  }

  // --- The pulse tube, on the left ---
  const cooler = body('pulse-tube')
  const left = -0.037
  cooler(post(0.0135, PLATES.top.y, PLATES.top.y + 0.004, left, 0, round / 2), 'dark-steel', COLORS.dark)
  cooler(
    post(0.011, PLATES.top.y + 0.004, PLATES.top.y + 0.026, left, 0, round / 2),
    'machined',
    COLORS.steel,
  )
  cooler(
    post(0.0075, PLATES.top.y + 0.026, PLATES.top.y + 0.031, left, 0, round / 2),
    'dark-steel',
    COLORS.dark,
  )
  for (const [x, first, second] of [
    [left - 0.0065, 0.0046, 0.0036],
    [left + 0.0055, 0.0056, 0.0042],
  ] as const) {
    cooler(
      post(first, PLATES.fifty.y + 0.006, PLATES.top.y - PLATES.top.thick, x, 0),
      'machined',
      COLORS.steel,
    )
    cooler(
      post(second, PLATES.four.y + 0.006, PLATES.fifty.y - PLATES.fifty.thick, x, 0),
      'machined',
      COLORS.steel,
    )
  }
  cooler(post(0.0135, PLATES.fifty.y, PLATES.fifty.y + 0.006, left, 0, round / 2), 'brass', COLORS.copper)
  cooler(post(0.0115, PLATES.four.y, PLATES.four.y + 0.006, left, 0, round / 2), 'brass', COLORS.copper)

  // --- The way of the helium ---
  still(post(POT.radius, POT.bottom, POT.top - 0.002, 0, 0, round / 2), 'brass', COLORS.gold)
  still(post(POT.radius + 0.0015, POT.top - 0.002, POT.top, 0, 0, round / 2), 'brass', COLORS.gold)
  still(post(PUMP.radius, POT.top, PUMP.top, 0, 0, round / 2), 'machined', COLORS.steel)
  still(post(PUMP.radius + 0.004, PUMP.top, PUMP.top + 0.004, 0, 0, round / 2), 'machined', COLORS.dark)
  // The pipe down goes through the pot of the still to the mixing chamber, the pipe up ends in the still.
  cold(post(PIPES.radius, CHAMBER.top, POT.bottom - 0.004, PIPES.x, PIPES.z), 'machined', COLORS.steel)
  cold(post(PIPES.radius, CHAMBER.top, POT.bottom - 0.004, -PIPES.x, PIPES.z), 'machined', COLORS.steel)
  still(post(PIPES.radius, POT.top, 0.255, -PIPES.x, PIPES.z), 'machined', COLORS.steel)
  still(post(PIPES.radius + 0.0014, 0.255, 0.259, -PIPES.x, PIPES.z), 'machined', COLORS.dark)
  const deep = 2 * (PIPES.z - PIPES.radius - 0.0002)
  for (const y of [0.1075, 0.0945, 0.0775, 0.0698])
    cold(box(0.037, y > 0.08 ? 0.0095 : 0.0062, deep, 0, y, 0), 'brass', COLORS.copper)
  cold(post(0.004, CHAMBER.top, POT.bottom - 0.004, 0, 0), 'brass', COLORS.copper)

  // The mixing chamber with an open front
  const gap = 1.05
  const wall = 0.0012
  mixing(
    turned(
      [
        [CHAMBER.radius - wall, CHAMBER.bottom],
        [CHAMBER.radius, CHAMBER.bottom],
        [CHAMBER.radius, CHAMBER.top - 0.0015],
        [CHAMBER.radius - wall, CHAMBER.top - 0.0015],
      ],
      gap,
      2 * PI - 2 * gap,
    ),
    'brass',
    COLORS.gold,
  )
  mixing(
    post(CHAMBER.radius + 0.001, CHAMBER.top - 0.0015, CHAMBER.top, 0, 0, round / 2),
    'brass',
    COLORS.gold,
  )
  const inner = CHAMBER.radius - wall - 0.0002
  mixing(post(inner, CHAMBER.bottom, CHAMBER.border, 0, 0, round / 2), 'paint', COLORS.deep)
  mixing(post(inner, CHAMBER.border, CHAMBER.top - 0.0017, 0, 0, round / 2), 'paint', COLORS.light)

  // --- Signals ---
  const wires = body('wires')
  const dampers = body('attenuators')
  for (const [i, { x, z }] of LINES.entries()) {
    const [start, ...rest] = wire(i)
    const knee = { x, y: 0.0385, z }
    wires(post(WIRE.radius, knee.y, start!.y, x, z), 'machined', COLORS.steel)
    wires(tube([knee, ...rest], WIRE.radius), 'machined', COLORS.steel)
    wires(post(0.0024, WIRE.top - 0.004, WIRE.top, x, z, 6), 'brass', COLORS.gold)
    for (const y of DAMPERS) dampers(post(0.0033, y - 0.005, y + 0.005, x, z), 'dark-steel', COLORS.dark)
    const end = plug(i)
    wires(box(0.003, 0.0032, 0.0032, end.x + 0.0008, end.y, end.z), 'brass', COLORS.gold)
  }
  {
    const [start, ...rest] = answerWire()
    wires(post(WIRE.radius, 0.0385, start!.y, ANSWER.x, ANSWER.z), 'machined', COLORS.steel)
    wires(tube([{ ...ANSWER, y: 0.0385 }, ...rest], WIRE.radius), 'machined', COLORS.steel)
    wires(post(0.0024, WIRE.top - 0.004, WIRE.top, ANSWER.x, ANSWER.z, 6), 'brass', COLORS.gold)
    const end = plug(0)
    wires(box(0.003, 0.0032, 0.0032, -end.x - 0.0008, end.y, end.z), 'brass', COLORS.gold)
  }
  const amplifier = body('amplifier')
  amplifier(box(0.014, 0.009, 0.008, ANSWER.x, AMPLIFIER - 0.0013, ANSWER.z), 'brass', COLORS.gold)
  amplifier(
    box(0.009, 0.005, 0.0006, ANSWER.x, AMPLIFIER - 0.0013, ANSWER.z + 0.0043),
    'dark-steel',
    COLORS.dark,
  )

  const chip = body('chip')
  const { holder } = CHIP
  chip(
    box(2 * holder.x, holder.to - holder.from, 0.003, 0, (holder.from + holder.to) / 2, 0.0008),
    'brass',
    COLORS.copper,
  )
  chip(box(2 * CHIP.half, 2 * CHIP.half, 0.0011, 0, CHIP.y, 0.0029), 'ceramic', COLORS.chip)
  for (const [x, y] of [
    [0, 0],
    [-0.0048, 0.0048],
    [0.0048, 0.0048],
    [-0.0048, -0.0048],
    [0.0048, -0.0048],
  ] as const) {
    chip(box(0.0032, 0.0008, 0.0003, x, CHIP.y + y, CHIP.z + 0.0001), 'machined', COLORS.qubit)
    chip(box(0.0008, 0.0032, 0.0003, x, CHIP.y + y, CHIP.z + 0.0001), 'machined', COLORS.qubit)
  }

  // --- What moves ---
  const ball = (radius: number) => new SphereGeometry(radius, by(6, 14, 20), by(4, 10, 14))
  for (let i = 0; i < BALLS; i++) body('helium', `helium-${i}`)(ball(0.0029), 'paint', COLORS.helium)
  body('pulse')(ball(0.0056), 'paint', COLORS.pulse)

  const nowhere = new Vector3(1e-5, 1e-5, 1e-5)
  const at = (place: (Point & { size: number }) | null): Pose => ({
    position: new Vector3(place?.x ?? 0, place?.y ?? 0.1, place?.z ?? 0),
    rotation: new Quaternion(),
    scale: place && place.size > 0 ? new Vector3(place.size, place.size, place.size) : nowhere,
  })
  const pose = (phase: number): Record<string, Pose> => ({
    ...Object.fromEntries(Array.from({ length: BALLS }, (_, i) => [`helium-${i}`, at(ballAt(i, phase))])),
    pulse: at(pulseAt(phase)),
  })
  return { bodies, pose, frames: 100, jumps: [SEND.from, SEND.to, STAY, RETURN.to] }
}
