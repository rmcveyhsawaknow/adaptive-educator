// A light switch in its box in the wall, with the lamp that it switches, a little larger than real. The cut takes away the
// near half of the wall, the cover, the box and the switch, so the contacts can be seen from the side. How it moves is in
// light-switch-motion.ts.
import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  LatheGeometry,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import {
  ANCHOR,
  armAt,
  armLine,
  lightAt,
  MEET,
  PIVOT,
  TAIL,
  THICK,
  TIP,
  turnAt,
} from './light-switch-motion.ts'
import { along, crisp, limb, smooth, type Place } from './shapes.ts'

const { PI } = Math

const COLORS = {
  wall: 0xd9d2c4,
  cover: 0xf4efe2,
  handle: 0xf7f3e8,
  box: 0x3f78b8,
  housing: 0x6b5f55,
  steel: 0xaab2ba,
  brass: 0xd2a23c,
  silver: 0xd9dde1,
  copper: 0xc9733a,
  black: 0x2a2c30,
  white: 0xf2f2ee,
  green: 0x3f9b4b,
  nut: 0xd9a520,
  bulb: 0xfff3c9,
  glow: 0xffd75a,
  current: 0xffc21f,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name: string, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, round = false) =>
      void made.pieces.push({
        geometry: round ? geometry : crisp(geometry),
        surface,
        color,
        smooth: true,
      })
  }
  const block = (
    x: readonly [number, number],
    y: readonly [number, number],
    z: readonly [number, number],
  ) =>
    new BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]).translate(
      (x[0] + x[1]) / 2,
      (y[0] + y[1]) / 2,
      (z[0] + z[1]) / 2,
    )
  /** A board that stands in the plane of the wall, with a hole, from x to x. */
  const board = (
    [x0, x1]: readonly [number, number],
    y: readonly [number, number],
    z: number,
    hole: readonly [low: number, high: number, wide: number],
    bevel = 0,
    round?: readonly [y: number, radius: number],
  ) => {
    const shape = new Shape()
    const edge = (path: Path, low: number, high: number, wide: number) =>
      path.moveTo(-wide, low).lineTo(wide, low).lineTo(wide, high).lineTo(-wide, high).closePath()
    edge(shape, y[0] + bevel, y[1] - bevel, z - bevel)
    const opening = new Path()
    edge(opening, ...hole)
    shape.holes.push(opening)
    if (round) shape.holes.push(new Path().absarc(0, round[0], round[1], 0, 2 * PI, true))
    return new ExtrudeGeometry(shape, {
      depth: x1 - x0 - bevel,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: by(1, 2, 3),
      curveSegments: by(8, 16, 28),
    })
      .rotateY(-PI / 2)
      .translate(x1, 0, 0)
  }
  const rod = (from: Place, to: Place, radius: number, sides = by(8, 18, 30)) => {
    const [a, b] = [new Vector3(...from), new Vector3(...to)]
    return new CylinderGeometry(radius, radius, a.distanceTo(b), sides)
      .applyQuaternion(
        new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize()),
      )
      .translate(...(a.add(b).multiplyScalar(0.5).toArray() as [number, number, number]))
  }

  // --- Wall, cover, box and switch housing ---
  const DEEP = 0.092
  /** The height of the lamp. */
  const LAMP = 0.165
  body('wall', 'wall')(
    board([0.0003, 0.013], [-0.105, 0.215], 0.058, [-0.0702, 0.0702, 0.0402], 0, [LAMP, 0.0145]),
    'paint',
    COLORS.wall,
  )
  body('cover', 'cover')(
    board([-0.0052, 0], [-0.084, 0.084], 0.052, [-0.017, 0.017, 0.0075], 0.0016),
    'ceramic',
    COLORS.cover,
  )
  const box = body('box', 'box')
  const side = (y: number, holes: readonly number[]) => {
    const shape = new Shape()
    shape.moveTo(0.001, -0.04).lineTo(DEEP, -0.04).lineTo(DEEP, 0.04).lineTo(0.001, 0.04).closePath()
    for (const x of holes) shape.holes.push(new Path().absarc(x, 0, 0.0125, 0, 2 * PI, true))
    return new ExtrudeGeometry(shape, { depth: 0.003, bevelEnabled: false, curveSegments: by(8, 18, 30) })
      .rotateX(PI / 2)
      .translate(0, y, 0)
  }
  box(side(0.07, [0.068]), 'plastic', COLORS.box)
  box(side(-0.067, [0.068]), 'plastic', COLORS.box)
  box(block([DEEP - 0.003, DEEP], [-0.067, 0.067], [-0.04, 0.04]), 'plastic', COLORS.box)
  for (const z of [-1, 1])
    box(
      block([0.001, DEEP - 0.003], [-0.067, 0.067], z < 0 ? [-0.04, -0.037] : [0.037, 0.04]),
      'plastic',
      COLORS.box,
    )
  const housing = body('housing', 'housing')
  housing(
    board([0.0025, 0.0045], [-0.036, 0.036], 0.0145, [-0.0085, 0.0085, 0.007]),
    'plastic',
    COLORS.housing,
  )
  housing(block([0.0362, 0.0382], [-0.036, 0.036], [-0.0145, 0.0145]), 'plastic', COLORS.housing)
  for (const y of [-1, 1])
    housing(
      block([0.0046, 0.0361], y < 0 ? [-0.036, -0.034] : [0.034, 0.036], [-0.0145, 0.0145]),
      'plastic',
      COLORS.housing,
    )
  for (const z of [-1, 1])
    housing(
      block([0.0046, 0.0361], [-0.0339, 0.0339], z < 0 ? [-0.0145, -0.0125] : [0.0125, 0.0145]),
      'plastic',
      COLORS.housing,
    )
  body('strap', 'strap')(
    board([0.0006, 0.0021], [-0.066, 0.066], 0.0115, [-0.0095, 0.0095, 0.0078]),
    'machined',
    COLORS.steel,
  )

  // --- Handle: a lever with a ball in the middle and a tip inside. It is drawn level, with its pivot at the origin ---
  const handle = body('handle', 'handle')
  const profile = [
    [0, -0.0305],
    [0.0032, -0.0302],
    [0.0046, -0.0285],
    [0.0038, -0.008],
    [0.0058, -0.004],
    [0.0062, 0],
    [0.005, 0.0038],
    [0.0024, 0.0062],
    [TIP * 1.05, 0.0095],
    [TIP, TAIL],
    [TIP * 0.7, TAIL + TIP * 0.7],
    [0, TAIL + TIP],
  ] as const
  handle(
    new LatheGeometry(
      profile.map(([r, y]) => new Vector2(r, y)),
      by(12, 26, 40),
    ).rotateZ(-PI / 2),
    'ceramic',
    COLORS.handle,
  )

  // --- Contacts. The arm is drawn as it touches, with its anchor at the origin ---
  const strip = (line: readonly (readonly [number, number])[], thick: number, wide: number) => {
    // A bent strip of metal: a line in the picture, thick to its left, and wide along z
    const [left, right]: [Vector2[], Vector2[]] = [[], []]
    const points = line.map(([x, y]) => new Vector2(x, y))
    points.forEach((p, i) => {
      const way = points[Math.min(i + 1, points.length - 1)]!.clone()
        .sub(points[Math.max(i - 1, 0)]!)
        .normalize()
        .multiplyScalar(thick / 2)
      left.push(new Vector2(p.x - way.y, p.y + way.x))
      right.push(new Vector2(p.x + way.y, p.y - way.x))
    })
    return new ExtrudeGeometry(new Shape([...right, ...left.reverse()]), {
      depth: wide,
      bevelEnabled: false,
    }).translate(0, 0, -wide / 2)
  }
  const arm = body('contact-arm', 'contact-arm')
  const free = (geometry: BufferGeometry) => geometry.translate(-ANCHOR[0], -ANCHOR[1], 0)
  arm(free(strip(armLine(by(2, 5, 8)), THICK, 0.008)), 'brass', COLORS.brass)
  arm(free(rod(MEET, [0.021, MEET[1], 0], 0.0031)), 'machined', COLORS.silver)
  const fixed = body('fixed-contact', 'fixed-contact')
  fixed(rod([0.0172, MEET[1], 0], MEET, 0.0031), 'machined', COLORS.silver)
  fixed(
    strip(
      [
        [0.0166, 0.0145],
        [0.0166, 0.0295],
        [0.018, 0.0315],
        [0.0272, 0.0315],
        [0.0287, 0.033],
        [0.0287, 0.0475],
      ],
      0.0012,
      0.009,
    ),
    'brass',
    COLORS.brass,
  )

  // --- Screws ---
  const screws = body('screws', 'screws')
  // The strip that holds the arm goes out through the bottom of the housing
  screws(block([0.0292, 0.0307], [-0.0475, -0.0285], [-0.0045, 0.0045]), 'brass', COLORS.brass)
  const screw = (x: number, y: number, color: number, z = 0) => {
    screws(rod([x - 0.0002, y, z], [x - 0.0052, y, z], 0.0017), 'machined', color)
    screws(rod([x - 0.0034, y, z], [x - 0.0055, y, z], 0.0044), 'machined', color)
  }
  screw(0.028, 0.0425, COLORS.brass)
  screw(0.0292, -0.0425, COLORS.brass)
  screws(rod([0.0022, -0.055, -0.003], [0.0052, -0.055, -0.003], 0.0017), 'machined', COLORS.green)

  screws(rod([0.0043, -0.055, -0.003], [0.0062, -0.055, -0.003], 0.0044), 'machined', COLORS.green)

  // --- Wires. The cable from the breaker comes from below, and the one to the lamp leaves above ---
  const sides = by(6, 14, 22)
  const fine = by(3, 6, 10)
  const feed: Place[] = [
    [0.068, -0.105, 0],
    [0.068, -0.07, 0],
    [0.063, -0.053, 0],
    [0.049, -0.047, 0],
    [0.036, -0.0455, 0],
  ]
  const lead: Place[] = [
    [0.036, 0.0455, 0],
    [0.049, 0.048, 0],
    [0.062, 0.054, 0],
    [0.066, 0.072, 0],
    [0.063, 0.11, 0],
    [0.048, 0.145, 0],
    [0.02, LAMP, 0],
    [-0.004, LAMP, 0],
  ]
  /** From the lamp down past the cap, and up into it. */
  const back: Place[] = [
    [-0.004, LAMP + 0.0075, -0.006],
    [0.022, LAMP + 0.0075, -0.008],
    [0.055, 0.15, -0.008],
    [0.072, 0.11, -0.007],
    [0.0725, 0.07, -0.007],
    [0.08, 0.045, -0.013],
    [0.0856, 0.018, -0.018],
    [0.0856, -0.008, -0.018],
    [0.0828, -0.0165, -0.018],
    [0.0798, -0.012, -0.018],
    [0.0794, 0, -0.018],
    [0.0794, 0.008, -0.018],
  ]
  /** From the cap down to the breaker panel. */
  const home: Place[] = [
    [0.075, 0.008, -0.018],
    [0.075, 0, -0.018],
    [0.0745, -0.02, -0.017],
    [0.0752, -0.045, -0.011],
    [0.0765, -0.07, -0.003],
    [0.0765, -0.105, -0.003],
  ]
  const wire = (line: readonly Place[], color: number, part: string, radius = 0.0021) => {
    const put = body(part, part)
    put(limb(smooth(line, fine), radius, sides), color === COLORS.copper ? 'machined' : 'plastic', color)
    return put
  }
  /** The bare end of a wire, in a hook around a screw. */
  const hook = (x: number, y: number, from: Place) =>
    limb(
      smooth(
        [
          from,
          [x, y - 0.0028, 0.001],
          [x, y - 0.0005, 0.0032],
          [x, y + 0.0025, 0.0018],
          [x, y + 0.0026, -0.0015],
          [x, y + 0.0004, -0.0032],
        ],
        fine,
      ),
      0.0011,
      sides,
    )
  wire(feed, COLORS.black, 'hot-in')(hook(0.0272, -0.0425, [0.0362, -0.0455, 0]), 'machined', COLORS.copper)
  wire(lead, COLORS.black, 'hot-out')(hook(0.026, 0.0425, [0.0362, 0.0455, 0]), 'machined', COLORS.copper)
  const neutral = wire(back, COLORS.white, 'neutral')
  neutral(limb(smooth(home, fine), 0.0021, sides), 'plastic', COLORS.white)
  neutral(rod([0.0772, -0.005, -0.018], [0.0772, 0.014, -0.018], 0.0056), 'plastic', COLORS.nut)
  const ground = wire(
    [
      [0.0635, -0.105, -0.006],
      [0.0635, -0.07, -0.006],
      [0.056, -0.055, -0.014],
      [0.052, -0.03, -0.022],
      [0.052, 0.03, -0.022],
      [0.057, 0.055, -0.014],
      [0.0612, 0.072, -0.007],
      [0.057, 0.11, -0.009],
      [0.04, 0.142, -0.011],
      [0, LAMP - 0.006, -0.006],
    ],
    COLORS.copper,
    'ground',
    0.0013,
  )
  ground(
    limb(
      smooth(
        [
          [0.0548, -0.052, -0.0155],
          [0.036, -0.058, -0.013],
          [0.016, -0.06, -0.008],
          [0.0042, -0.0585, -0.0045],
          [0.0032, -0.0572, -0.0008],
          [0.0031, -0.0542, 0.0001],
          [0.0031, -0.0522, -0.0022],
          [0.0031, -0.0528, -0.005],
        ],
        fine,
      ),
      0.0013,
      sides,
    ),
    'machined',
    COLORS.copper,
  )

  // --- Lamp ---
  const lamp = body('lamp', 'lamp')
  const turnedX = (outline: readonly (readonly [number, number])[]) =>
    new LatheGeometry(
      outline.map(([r, x]) => new Vector2(r, x)),
      by(16, 36, 56),
    )
      .rotateZ(PI / 2)
      .translate(0, LAMP, 0)
  // Heights of the outline count toward the room
  lamp(
    turnedX([
      [0, 0.0002],
      [0.026, 0.0002],
      [0.026, 0.006],
      [0.018, 0.011],
      [0.0165, 0.03],
      [0, 0.03],
    ]),
    'ceramic',
    COLORS.cover,
  )
  lamp(
    turnedX([
      [0, 0.0302],
      [0.0125, 0.0302],
      [0.013, 0.037],
      [0.0185, 0.049],
      [0.0235, 0.062],
      [0.0225, 0.075],
      [0.0155, 0.0855],
      [0.006, 0.09],
      [0, 0.0906],
    ]),
    'ceramic',
    COLORS.bulb,
  )
  body('lamp', 'glow', { unshaded: true })(
    new SphereGeometry(0.031, by(16, 32, 48), by(10, 20, 30)),
    'flame',
    COLORS.glow,
    true,
  )

  // --- Current ---
  const loop = smooth(
    [
      ...feed.slice(0, -1),
      [0.034, -0.0455, 0.001],
      [0.0302, -0.042, 0.0055],
      [0.03, -0.034, 0.0052],
      [0.0235, -0.022, 0.0052],
      [0.0205, -0.005, 0.0052],
      [0.0145, 0.0062, 0.0052],
      [0.0212, 0.0165, 0.0052],
      [0.019, 0.021, 0.0045],
      [0.0166, 0.0275, 0.0055],
      [0.02, 0.0315, 0.0055],
      [0.0287, 0.034, 0.0055],
      [0.0287, 0.041, 0.0055],
      [0.034, 0.0455, 0.001],
      ...lead.slice(1),
      [-0.05, LAMP + 0.002, 0],
      ...back,
      ...home,
    ],
    8,
  )
  // In front of the wires, so that the dots can be seen
  const way = loop.map(([x, y, z]): Place => [x, y, z + 0.0022])
  const lengths = way.map((p, i) => (i ? Math.hypot(...p.map((n, k) => n - way[i - 1]![k]!)) : 0))
  const COUNT = Math.round(lengths.reduce((a, b) => a + b) / 0.0135)
  const places = Array.from({ length: COUNT + 1 }, (_, i) => along(way, (i + 0.5) / (COUNT + 1)))
  const slide = (p: Vector3) => {
    let [best, far] = [0, Infinity]
    for (let i = 0; i < COUNT; i++) {
      const d = p.distanceTo(new Vector3(...places[i]!))
      if (d < far) [best, far] = [i, d]
    }
    const [here, next] = [places[best]!, places[best + 1]!]
    return p.add(new Vector3(next[0] - here[0], next[1] - here[1], next[2] - here[2]))
  }
  const flip = (p: Vector3) => p.setX(-p.x)
  const dots = body('current', 'current', {
    morphs: [(p: Vector3) => flip(slide(flip(p)))],
    laps: 30,
    unshaded: true,
  })
  for (let i = 0; i < COUNT; i++)
    dots(
      new IcosahedronGeometry(0.0019, by(0, 1, 2)).translate(...(places[i] as [number, number, number])),
      'spark',
      COLORS.current,
      true,
    )

  // So far the room was at the left, as in light-switch-motion.ts. A learner first sees the model from the front right, so
  // the room goes to the right, where the cover and the handle show.
  const mirror = (geometry: BufferGeometry) => {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry
    flat.scale(-1, 1, 1)
    for (const { array, itemSize } of Object.values(flat.attributes))
      for (let i = 0; i < array.length; i += 3 * itemSize)
        for (let k = 0; k < itemSize; k++) {
          const kept = array[i + itemSize + k]!
          array[i + itemSize + k] = array[i + 2 * itemSize + k]!
          array[i + 2 * itemSize + k] = kept
        }
    return flat
  }
  for (const { pieces } of bodies) for (const piece of pieces) piece.geometry = mirror(piece.geometry)

  const Z = new Vector3(0, 0, 1)
  const pose = (phase: number): Record<string, Pose> => {
    const lit = Math.max(lightAt(phase), 1e-3)
    return {
      handle: {
        position: flip(new Vector3(...PIVOT)),
        rotation: new Quaternion().setFromAxisAngle(Z, -turnAt(phase)),
      },
      'contact-arm': {
        position: flip(new Vector3(...ANCHOR)),
        rotation: new Quaternion().setFromAxisAngle(Z, armAt(phase)),
      },
      glow: { position: new Vector3(0.066, LAMP, 0), scale: new Vector3(lit, lit, lit) },
      current: { scale: new Vector3(lit, lit, lit) },
    }
  }
  return { bodies, pose, frames: by(100, 160, 200) }
}
