// One transistor on a chip, more than a million times as large as a real one. The cut runs from the source to the
// drain. Each solid that it crosses has a back and a front half with a face of its own, a little on each side of the
// cut, so that the section keeps the real colors. Sizes and times are in chip-transistor-motion.ts.
import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, workshop } from './parts.ts'
import {
  CONTACT,
  filmLeft,
  FRAMES,
  GATE,
  GLASS,
  hasGlass,
  hasWires,
  isCoated,
  isEtching,
  isImplanting,
  isLit,
  isOn,
  JUMPS,
  lapAt,
  LIT,
  MASK,
  metalAt,
  RESIST,
  SLICES,
  slicesAt,
  TRENCH,
  WAFER,
  WIRE,
} from './chip-transistor-motion.ts'

const { max } = Math
/** One nanometer of the real part, in meters of the model */
const S = 0.0012
/** The back half ends at -0.4 mm of the model, and the front half starts at -0.3 mm. The cut lies between them. */
const EDGE = { back: 0.0004 / S, front: -0.0003 / S }
const COLORS = {
  silicon: 0x7f8ea3,
  trench: 0xcfe0e6,
  source: 0x3f9d6b,
  drain: 0x2f7f9e,
  gate: 0xc2703d,
  live: 0xffb03a,
  oxide: 0xf4f1e4,
  channel: 0x8ff0b0,
  electron: 0x2b4fd8,
  resist: 0xb0567e,
  exposed: 0xe9b3cc,
  plate: 0xbfd6e6,
  chrome: 0x2c3138,
  light: 0x9a6bff,
  ion: 0xffd84a,
  metal: 0x7b858d,
  wire: 0xd08a4e,
  glass: 0xbcd2dc,
}
type Line = readonly (readonly [number, number])[]
type Surface = Piece['surface']

export function build(tier: Tier): StudySource {
  const { by, bodies, body: plain } = workshop(tier)
  const body = (part: string, name = part) => {
    const add = plain(part, name, true)
    return (geometry: BufferGeometry, surface: Surface, color: number) =>
      add(geometry.scale(S, S, S), surface, color)
  }
  type Add = ReturnType<typeof body>
  const { half, top, deep } = WAFER
  /** An outline in x and y, made thick along z from the cut, or from `start`, to `end` on both sides */
  const along = (
    add: Add,
    line: Line,
    surface: Surface,
    color: number,
    { start = 0, end = deep, holes = [] as Line[], lift = 0, proud = false } = {},
  ) => {
    const flat = (points: Line) => points.map(([x, y]) => new Vector2(x, y - lift))
    for (const [side, edge] of [
      [-1, EDGE.back],
      [1, EDGE.front],
    ] as const) {
      // A layer inside another solid stands out by a hair, so that its face is seen.
      const from = max(start, side < 0 && proud ? edge - 0.03 : edge)
      const shape = new Shape(flat(line))
      for (const hole of holes) shape.holes.push(new Path(flat(hole)))
      add(
        new ExtrudeGeometry(shape, { depth: end - from, bevelEnabled: false }).translate(
          0,
          0,
          side < 0 ? -end : from,
        ),
        surface,
        color,
      )
    }
  }
  const rect = (x1: number, y1: number, x2: number, y2: number): Line => [
    [x1, y1],
    [x2, y1],
    [x2, y2],
    [x1, y2],
  ]
  const SIDES = [-1, 1] as const
  const mirror = (line: Line, side: number): Line => line.map(([x, y]) => [side * x, y] as const)

  // --- The wafer ---
  const last = SLICES.at(-1)!
  const pocket: Line = [
    [half, top - TRENCH.deep],
    [TRENCH.from, top - TRENCH.deep],
    [TRENCH.from, top - last.to],
    [last.in2, top - last.to],
    ...SLICES.toReversed().map(({ in1, from }) => [in1, top - from] as const),
  ]
  along(
    body('silicon'),
    [[-half, 0], [half, 0], ...pocket, ...mirror(pocket.toReversed(), -1)],
    'ceramic',
    COLORS.silicon,
  )
  const trenches = body('trenches')
  for (const side of SIDES)
    along(trenches, mirror(rect(TRENCH.from, top - TRENCH.deep, half, top), side), 'ceramic', COLORS.trench)
  // Source and drain go down slice by slice. Until then, plain silicon is in their place.
  SLICES.forEach(({ from, to, in1, in2 }, i) => {
    const line: Line = [
      [in1, top - from],
      [in2, top - to],
      [TRENCH.from, top - to],
      [TRENCH.from, top - from],
    ]
    const bare = body('silicon', `bare-${i}`)
    for (const side of SIDES) {
      const name = side < 0 ? 'source' : 'drain'
      along(body(name, `${name}-${i}`), mirror(line, side), 'ceramic', COLORS[name])
      along(bare, mirror(line, side), 'ceramic', COLORS.silicon)
    }
  })

  // --- The gate and what lies below it ---
  const g = GATE.half
  const base = top + GATE.oxide
  along(body('gate-oxide'), rect(-g, top, g, base), 'ceramic', COLORS.oxide)
  along(body('gate'), rect(-g, base, g, GATE.top), 'ceramic', COLORS.gate)
  along(body('gate', 'gate-on'), rect(-g, base, g, GATE.top), 'ceramic', COLORS.live)
  along(body('channel'), rect(-SLICES[0].in1, top - 5, SLICES[0].in1, top), 'spark', COLORS.channel, {
    end: deep + 0.3,
    proud: true,
  })
  const electrons = body('electrons')
  const [round, high] = [by(5, 8, 12), by(3, 6, 8)]
  const GAP = 14
  // Those at the front face belong to the channel, because it is cut away with the front half.
  const front = body('channel', 'front-electrons')
  for (const z of [-deep, -60, -30, 0, deep])
    for (let x = -70; x < 70; x += GAP)
      (z > 0 ? front : electrons)(
        new SphereGeometry(3, round, high).translate(x, top - 3, z),
        'plastic',
        COLORS.electron,
      )

  // --- How the gate gets its shape ---
  const film = body('film')
  const thin = body('film', 'film-oxide')
  const [fresh, kept, exposed] = [
    body('resist', 'resist-fresh'),
    body('resist'),
    body('resist', 'resist-exposed'),
  ]
  along(fresh, rect(-half, GATE.top, half, RESIST.top), 'plastic', COLORS.resist)
  along(kept, rect(-g, GATE.top, g, RESIST.top), 'plastic', COLORS.resist)
  for (const side of SIDES) {
    along(film, mirror(rect(g, base, half, GATE.top), side), 'ceramic', COLORS.gate, { lift: base })
    along(thin, mirror(rect(g, top, half, base), side), 'ceramic', COLORS.oxide)
    along(exposed, mirror(rect(g, GATE.top, half, RESIST.top), side), 'plastic', COLORS.exposed)
  }
  const mask = body('mask')
  along(mask, rect(-half, MASK.plate, half, MASK.top), 'glass', COLORS.plate)
  along(mask, rect(-g, MASK.low, g, MASK.plate), 'plastic', COLORS.chrome)
  const light = body('light')
  const ray = (x: number, z: number, from: number, to: number) =>
    light(
      new CylinderGeometry(1.3, 1.3, to - from, by(4, 6, 8), 1, true).translate(x, (from + to) / 2, z),
      'spark',
      COLORS.light,
    )
  for (const z of tier === 'low' ? [-45, -6, 6, 45] : [-70, -35, -6, 6, 35, 70])
    for (let x = -140; x <= 140; x += 20) {
      ray(x, z, MASK.top, 240)
      if (Math.abs(x) > g) ray(x, z, RESIST.top, MASK.plate)
    }

  // --- Source and drain ---
  const FALL = 36
  const ions = body('ions')
  ;[-140, -115, -90, -65, -42, -20, 0, 20, 42, 65, 90, 115, 140].forEach((x, i) => {
    for (const z of tier === 'low' ? [-45, -8, 8, 45] : [-75, -40, -8, 8, 40, 75])
      for (let y = Math.abs(x) <= g ? GATE.top : top; y < 215; y += FALL)
        ions(
          new SphereGeometry(2.6, round, high).translate(x, y + 3 + ((i * 13) % 20), z),
          'plastic',
          COLORS.ion,
        )
  })

  // --- Glass and wires ---
  const { x: cx, half: cw } = CONTACT
  const glass = body('glass')
  const outline: Line = [
    [-half, top],
    [-g, top],
    [-g, GATE.top],
    [g, GATE.top],
    [g, top],
    [half, top],
    [half, GLASS.top],
    [-half, GLASS.top],
  ]
  // The holes for the contacts are open at the top. So the glass is made of slices along z, and those with a hole
  // consist of the pieces between the holes.
  const pane = (lines: Line[], start: number, end: number) =>
    lines.forEach((line) => along(glass, line, 'plastic', COLORS.glass, { start, end }))
  const [gate1, gate2] = [CONTACT.gate - cw, CONTACT.gate + cw]
  const edge = rect(cx + cw, top, half, GLASS.top)
  const arch: Line = [
    [-cx + cw, top],
    [-g, top],
    [-g, GATE.top],
    [g, GATE.top],
    [g, top],
    [cx - cw, top],
    [cx - cw, GLASS.top],
    [-cx + cw, GLASS.top],
  ]
  const side = rect(g, top, half, GLASS.top)
  const lintel = rect(cw, GATE.top, g, GLASS.top)
  pane([edge, mirror(edge, -1), arch], 0, cw)
  pane([outline], cw, gate1)
  pane([side, mirror(side, -1), lintel, mirror(lintel, -1)], gate1, gate2)
  pane([outline], gate2, deep)
  const contacts = body('contacts')
  for (const side of SIDES)
    along(contacts, rect(side * cx - cw, top, side * cx + cw, GLASS.top), 'dark-steel', COLORS.metal, {
      end: cw - 0.2,
      lift: top,
    })
  const long = GLASS.top - GATE.top
  const onGate = body('contacts', 'gate-contacts')
  for (const z of SIDES)
    onGate(
      new BoxGeometry(2 * cw - 0.4, long, 2 * cw - 0.4).translate(0, long / 2, z * CONTACT.gate),
      'dark-steel',
      COLORS.metal,
    )
  const wires = body('wires')
  for (const x of [-cx, 0, cx])
    along(wires, rect(x - 20, GLASS.top, x + 20, WIRE.top), 'dark-steel', COLORS.wire)

  const at = (x: number, y: number, z: number): Pose => ({
    position: new Vector3(x, y, z).multiplyScalar(S),
  })
  const when = (shown: boolean, pose: Pose = {}): Pose => (shown ? pose : { ...pose, ...HIDDEN })
  const pose = (phase: number): Record<string, Pose> => {
    const left = filmLeft(phase)
    const metal = metalAt(phase)
    const tall = (share: number): Pose => ({ scale: new Vector3(1, max(1e-3, share), 1) })
    const poses: Record<string, Pose> = {
      gate: when(!isOn(phase)),
      'gate-on': when(isOn(phase)),
      channel: when(isOn(phase)),
      electrons: when(isOn(phase), at(GAP * lapAt(phase), 0, 0)),
      'front-electrons': when(isOn(phase), at(GAP * lapAt(phase), 0, 0)),
      film: when(left > 0.001, { ...at(0, base, 0), ...tall(left) }),
      'film-oxide': when(left > 0),
      'resist-fresh': when(isCoated(phase) && phase < LIT),
      resist: when(isLit(phase) || isEtching(phase)),
      'resist-exposed': when(isLit(phase)),
      mask: when(isCoated(phase)),
      light: when(isLit(phase)),
      ions: when(isImplanting(phase), at(0, FALL * (1 - lapAt(phase)), 0)),
      glass: when(hasGlass(phase)),
      contacts: when(metal > 0.001, { ...at(0, top, 0), ...tall(metal) }),
      'gate-contacts': when(metal > 0.001, { ...at(0, GATE.top, 0), ...tall(metal) }),
      wires: when(hasWires(phase)),
    }
    const done = slicesAt(phase)
    SLICES.forEach((_, i) => {
      poses[`source-${i}`] = when(i < done)
      poses[`drain-${i}`] = when(i < done)
      poses[`bare-${i}`] = when(i >= done)
    })
    return poses
  }
  return { bodies: bodies as Body[], pose, frames: FRAMES, jumps: JUMPS }
}
