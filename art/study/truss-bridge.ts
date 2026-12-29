// A steel truss bridge that a road runs through. Two trusses stand upright along x, the floor hangs between them, and
// braces join them at the top. The cut takes away the front truss and the front half of the floor. The arrows show the
// forces in the truss at the back. How large they are is in truss-bridge-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Quaternion,
  Shape,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import {
  BETWEEN,
  forcesIn,
  FRAMES,
  HEIGHT,
  HIGH,
  JUMPS,
  LOW,
  MEMBERS,
  PANEL,
  placeOf,
  isShown,
  TRUCK,
  truckAt,
  type Kind,
} from './truss-bridge-motion.ts'

const { PI } = Math
/** One meter of the bridge, in meters of the model. */
const S = 0.0095
const COLORS = {
  chord: 0x5f7f92,
  web: 0x7694a5,
  plate: 0x486272,
  beam: 0x8a6f4d,
  stringer: 0xb08d57,
  brace: 0x93a7b3,
  deck: 0x6b6f73,
  line: 0xf2efe6,
  bearing: 0x3f464e,
  stone: 0xb9aca0,
  cab: 0xe0a526,
  box: 0xf0ede4,
  tire: 0x24282c,
  load: 0xc4453a,
  push: 0x9c2470,
  pull: 0x2f78c4,
  lift: 0x3c9a5f,
  wind: 0x57b4e6,
}
const Z = BETWEEN / 2
/** The top of the road and of the floor beams. They hang a bit below the bottom chord. */
const ROAD = -0.35
const BEAM = -0.95
const TALL = 1
type Line = [x: number, y: number][]

export function build(tier: Tier): StudySource {
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name = part, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number) =>
      void made.pieces.push({ geometry: geometry.scale(S, S, S), surface, color })
  }
  const block = (x: number, y: number, z: number, wide: number, tall: number, deep: number) =>
    new BoxGeometry(wide, tall, deep).translate(x, y, z)
  /** A straight member between two places, `tall` in its plane and `deep` across */
  const member = (from: Vector3, to: Vector3, tall: number, deep: number) => {
    const way = to.clone().sub(from)
    const geometry = new BoxGeometry(way.length(), tall, deep)
    return geometry
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), way.normalize()))
      .translate(...from.clone().add(to).multiplyScalar(0.5).toArray())
  }
  /** An I-shaped beam along x or z. `top` is the height of its upper face. */
  const iBeam = (tall: number, wide: number, long: number, thick: number) => {
    const [h, w, t] = [tall, wide / 2, thick / 2]
    const line: Line = [
      [-w, 0],
      [-w, -thick],
      [-t, -thick],
      [-t, -h + thick],
      [-w, -h + thick],
      [-w, -h],
      [w, -h],
      [w, -h + thick],
      [t, -h + thick],
      [t, -thick],
      [w, -thick],
      [w, 0],
    ]
    return new ExtrudeGeometry(new Shape(line.map(([x, y]) => new Vector2(x, y))), {
      depth: long,
      bevelEnabled: false,
    }).translate(0, 0, -long / 2)
  }

  // --- The two trusses ---
  const sizes = {
    'bottom-chords': [0.66, 0.6, COLORS.chord],
    'top-chords': [0.72, 0.6, COLORS.chord],
    'end-posts': [0.72, 0.6, COLORS.chord],
    diagonals: [0.42, 0.3, COLORS.web],
    verticals: [0.42, 0.4, COLORS.web],
  } as const
  for (const [part, names] of Object.entries(MEMBERS)) {
    const add = body(part)
    const [tall, deep, color] = sizes[part as keyof typeof sizes]
    for (const side of [-1, 1])
      for (const name of names) {
        const [a, b] = [name.slice(0, 2), name.slice(2)].map((joint) => {
          const [x, y] = placeOf(joint)
          return new Vector3(x, y, side * Z)
        })
        // The uprights reach down to the floor beams
        if (part === 'verticals') b!.y = BEAM - TALL / 2
        add(member(a!, b!, tall, deep), 'paint', color)
      }
  }
  const plates = body('gusset-plates')
  const plate = (x: number, y: number, wide: number, tall: number) => {
    for (const side of [-1, 1])
      for (const face of [-1, 1])
        plates(block(x, y, side * Z + face * 0.34, wide, tall, 0.05), 'dark-steel', COLORS.plate)
  }
  for (const x of HIGH) plate(x, HEIGHT - 0.25, 1.9, 1.4)
  for (const x of LOW) plate(x, 0.2, Math.abs(x) === LOW.at(-1) ? 1.5 : 1.9, 1.3)

  // --- The floor ---
  const floor = body('floor-beams')
  for (const x of LOW)
    floor(
      iBeam(Math.abs(x) === LOW.at(-1) ? TALL / 2 : TALL, 0.5, BETWEEN - 0.36, 0.12).translate(x, BEAM, 0),
      'paint',
      COLORS.beam,
    )
  const stringers = body('stringers')
  const LONG = PANEL * LOW.length - PANEL
  for (const z of [-2.5, -1.25, 1.25, 2.5])
    stringers(
      iBeam(0.34, 0.26, LONG + 0.4, 0.07)
        .rotateY(PI / 2)
        .translate(0, BEAM + 0.345, z),
      'paint',
      COLORS.stringer,
    )
  const deck = body('deck')
  deck(block(0, ROAD - 0.12, 0, LONG + 2.8, 0.24, BETWEEN - 0.9), 'dark-steel', COLORS.deck)
  for (let x = -16.5; x <= 16.5; x += 3)
    deck(block(x, ROAD + 0.012, 0.12, 1.5, 0.02, 0.12), 'paint', COLORS.line)

  // --- What joins the two trusses at the top ---
  const bracing = body('bracing')
  const across = (x1: number, z1: number, x2: number, z2: number, y: number, size: number) =>
    member(new Vector3(x1, y, z1), new Vector3(x2, y, z2), size, size)
  for (const x of HIGH) bracing(across(x, -Z + 0.2, x, Z - 0.2, HEIGHT + 0.05, 0.36), 'paint', COLORS.brace)
  for (let i = 0; i < HIGH.length - 1; i++) {
    const [a, b] = [HIGH[i]!, HIGH[i + 1]!]
    bracing(across(a + 0.2, -Z + 0.3, b - 0.2, Z - 0.3, HEIGHT + 0.12, 0.22), 'paint', COLORS.brace)
    bracing(across(a + 0.2, Z - 0.3, b - 0.2, -Z + 0.3, HEIGHT - 0.12, 0.22), 'paint', COLORS.brace)
  }
  const portals = body('portals')
  for (const side of [-1, 1]) {
    // In the slope of the end posts: a second beam below the first, and two slanted braces at the corners
    const at = (down: number, z: number) =>
      new Vector3(side * (HIGH.at(-1)! + down * 0.6), HEIGHT - down * 0.8, z)
    portals(member(at(1.7, -Z + 0.2), at(1.7, Z - 0.2), 0.26, 0.26), 'paint', COLORS.brace)
    for (const end of [-1, 1]) {
      portals(
        member(at(3.1, end * (Z - 0.2)), at(1.75, end * (Z - 1.7)), 0.18, 0.18),
        'paint',
        COLORS.brace,
      )
      portals(member(at(1.65, end * (Z - 0.3)), at(0.1, end * 0.2), 0.14, 0.14), 'paint', COLORS.brace)
    }
  }

  // --- What it stands on ---
  const fixed = body('fixed-bearings')
  const rolling = body('rolling-bearings')
  const end = LOW.at(-1)!
  const FOOT = -1.5
  for (const z of [-Z, Z]) {
    fixed(
      new ExtrudeGeometry(
        new Shape(
          (
            [
              [-0.75, FOOT + 0.16],
              [0.75, FOOT + 0.16],
              [0.28, -0.24],
              [-0.28, -0.24],
            ] as Line
          ).map(([x, y]) => new Vector2(x, y)),
        ),
        { depth: 0.6, bevelEnabled: false },
      ).translate(-end, 0, z - 0.3),
      'dark-steel',
      COLORS.bearing,
    )
    fixed(block(-end, FOOT + 0.08, z, 1.8, 0.15, 0.9), 'dark-steel', COLORS.bearing)
    rolling(block(end, -0.55, z, 1.3, 0.6, 0.6), 'dark-steel', COLORS.bearing)
    rolling(block(end, FOOT + 0.08, z, 2, 0.15, 0.9), 'dark-steel', COLORS.bearing)
    for (const x of [-0.45, 0, 0.45])
      rolling(
        new CylinderGeometry(0.2, 0.2, 0.75, by(10, 20, 32))
          .rotateX(PI / 2)
          .translate(end + x, FOOT + 0.375, z),
        'machined',
        0xc3c9ce,
      )
  }
  const abutments = body('abutments')
  for (const side of [-1, 1]) {
    abutments(block(side * (end + 0.6), FOOT - 1.8, 0, 3.6, 3.6, BETWEEN + 2.4), 'bone', COLORS.stone)
    abutments(
      block(side * (end + 1.95), FOOT + (ROAD - FOOT) / 2, 0, 0.9, ROAD - FOOT, BETWEEN + 2.4),
      'bone',
      COLORS.stone,
    )
  }

  // --- The truck, in the lane at the back ---
  const truck = body('truck')
  const lane = -1.55
  truck(block(-0.9, ROAD + 2.15, lane, 5.6, 2.5, 2.3), 'paint', COLORS.box)
  truck(block(2.95, ROAD + 1.65, lane, 1.7, 2.1, 2.2), 'paint', COLORS.cab)
  truck(block(3.42, ROAD + 2.1, lane, 0.8, 0.8, 1.9), 'dark-steel', COLORS.tire)
  truck(block(0.1, ROAD + 0.72, lane, 7.2, 0.3, 1.2), 'dark-steel', COLORS.bearing)
  for (const x of [-2.7, -1.5, 2.9])
    for (const z of [-0.95, 0.95])
      truck(
        new CylinderGeometry(0.5, 0.5, 0.34, by(14, 24, 40))
          .rotateX(PI / 2)
          .translate(x, ROAD + 0.52, lane + z),
        'dark-steel',
        COLORS.tire,
      )

  // --- Arrows. All arrows of one part and one kind move together, so they are one body ---
  interface Arrow {
    kind: Kind
    force: number
    from: Vector3
    way: Vector3
    /** `from` is where the point is, and not the tail */
    tip?: boolean
  }
  const groups = new Map<string, { kind: Kind; add: ReturnType<typeof body> }>()
  /** Meters of arrow for each kilonewton */
  const PER = 0.0118
  const up = new Vector3(0, 1, 0)
  const arrow = (part: string, color: number, { kind, force, from, way, tip }: Arrow) => {
    const name = `${part}-${kind}`
    if (!groups.has(name)) groups.set(name, { kind, add: body(part, name, { unshaded: true }) })
    const long = force * PER
    const head = Math.min(1, long * 0.55)
    const start = from.clone().addScaledVector(way, tip ? -long : 0)
    const turn = new Quaternion().setFromUnitVectors(up, way)
    for (const piece of [
      new CylinderGeometry(0.2, 0.2, long - head, by(8, 14, 20)).translate(0, (long - head) / 2, 0),
      new ConeGeometry(0.55, head, by(10, 18, 28)).translate(0, long - head / 2, 0),
    ])
      groups
        .get(name)!
        .add(piece.applyQuaternion(turn).translate(start.x, start.y, start.z), 'paint', color)
  }
  const forces = forcesIn(TRUCK)
  const FRONT = -Z + 0.6
  arrow('load-arrow', COLORS.load, {
    kind: 'load',
    force: TRUCK * 0.8,
    from: new Vector3(-0.3, ROAD + 3.5, lane),
    way: new Vector3(0, -1, 0),
    tip: true,
  })
  for (const side of [-1, 1])
    arrow('shared-arrows', COLORS.load, {
      kind: 'shared',
      force: TRUCK / 2,
      from: new Vector3(0, BEAM - TALL - 2.3, side * (Z - 0.45)),
      way: new Vector3(0, -1, 0),
      tip: true,
    })
  /** Two arrows on a member. A pushed member pushes its ends away, and a pulled one draws them in. */
  const pair = (name: string, kind: Kind) => {
    const force = forces[name]!
    const [a, b] = [name.slice(0, 2), name.slice(2)].map((joint) => new Vector3(...placeOf(joint), FRONT))
    const way = b!.clone().sub(a!).normalize()
    const middle = a!.clone().add(b!).multiplyScalar(0.5)
    const long = Math.abs(force) * PER
    // Room for both arrows, with a gap between them
    for (const end of [-1, 1]) {
      const out = way.clone().multiplyScalar(end)
      const pushes = force < 0
      arrow(pushes ? 'push-arrows' : 'pull-arrows', pushes ? COLORS.push : COLORS.pull, {
        kind,
        force: Math.abs(force),
        from: middle.clone().addScaledVector(out, pushes ? 0.25 : 0.25 + long),
        way: pushes ? out : out.clone().negate(),
      })
    }
  }
  for (const name of ['l0u1', 'l6u5', 'u1l2', 'u2l3', 'u4l3', 'u5l4', 'u2l2', 'u4l4']) pair(name, 'web')
  for (const name of ['u1u2', 'u2u3', 'u3u4', 'u4u5', 'l0l1', 'l1l2', 'l2l3', 'l3l4', 'l4l5', 'l5l6'])
    pair(name, 'chords')
  for (const side of [-1, 1])
    for (const z of [-Z, Z])
      arrow('ground-arrows', COLORS.lift, {
        kind: 'ground',
        force: TRUCK / 4 + 110,
        from: new Vector3(side * end, FOOT - 0.1, z > 0 ? Z + 1.7 : z),
        way: new Vector3(0, 1, 0),
        tip: true,
      })
  for (const x of HIGH)
    arrow('wind-arrows', COLORS.wind, {
      kind: 'wind',
      force: 260,
      from: new Vector3(x, HEIGHT, Z + 0.6),
      way: new Vector3(0, 0, -1),
      tip: true,
    })

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const all = new Vector3(1, 1, 1)
  const pose = (phase: number): Record<string, Pose> => {
    const poses: Record<string, Pose> = {
      truck: { position: new Vector3(truckAt(phase) * S, 0, 0) },
    }
    for (const [name, { kind }] of groups) poses[name] = { scale: isShown(kind, phase) ? all : none }
    return poses
  }
  return { bodies, pose, frames: FRAMES, jumps: [...JUMPS] }
}
