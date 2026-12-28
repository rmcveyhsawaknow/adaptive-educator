// A container ship, short and wide so that the inside can be seen on a table. The front is at +z, the bow at +x, and the
// cut takes away the front half. How it is loaded and sails is in container-ship-motion.ts.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  between,
  deckBoxAt,
  deckBoxSeen,
  holdBoxAt,
  holdBoxSeen,
  lidAt,
  lidSeen,
  RISE,
  TIMES,
  turnsAt,
} from './container-ship-motion.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'

const { PI, abs, max, min } = Math

const COLORS = {
  navy: 0x24435f,
  bottom: 0x7b3b35,
  deck: 0x6f7f78,
  inner: 0xb9b4a4,
  wall: 0x9aa39c,
  guide: 0xd9b44a,
  lid: 0x55655f,
  white: 0xe9ebe6,
  glass: 0x27333d,
  water: 0x3d86c8,
  engine: 0x5f8f7a,
  steel: 0xa4abb0,
  bronze: 0xc9a24a,
  wood: 0x6f4b2d,
  grab: 0xe0a92e,
  orange: 0xd9772f,
}
const BOXES = [0xb5523b, 0x3f78a8, 0x5d8f57, 0xd3a13f, 0x8b8f94, 0x7d5a86, 0xd8d4c6]

export function build(tier: Tier): StudySource {
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  // The low tier shows flat colors, so there one surface is enough, and each body is drawn at once
  const plain = (surface: Surface) => (tier === 'low' ? 'paint' : surface)
  const body = (part: string, name: string) => {
    const made: Body = { part, name, pieces: [] }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, crease?: number) =>
      void made.pieces.push({ geometry, surface: plain(surface), color, crease })
  }
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)

  // --- The shape of the hull ---
  const [STERN, BOW, DECK, KEEL, HALF] = [-0.195, 0.195, 0.072, 0.016, 0.034]
  /** The height of the bottom. It rises at the stern, so that the propeller has room, and a little at the bow. */
  const bottomAt = (x: number) => KEEL + 0.039 * between(-x, 0.15, 0.176) + 0.012 * between(x, 0.165, BOW)
  /** Half the width at a height from 0 (bottom) to 1 (deck). */
  const halfAt = (x: number, up: number) => {
    const taper = (from: number, to: number, end: number) => {
      const t = min(max((x - from) / (to - from), 0), 1)
      return 1 - (1 - end) * t * t
    }
    const top = taper(0.1, BOW, 0.1) * (1 - 0.12 * between(-x, 0.15, 0.195))
    const low = taper(0.055, BOW - 0.012, 0.03) * (1 - 0.55 * between(-x, 0.105, 0.18))
    const round = 1 - 0.3 * (1 - min(up / 0.22, 1)) ** 2.4
    return HALF * (low + (top - low) * up ** 0.8) * round
  }
  type Point = [number, number, number]
  /** A solid between two sheets: `count` strips along the ship, each with an outer and an inner edge. */
  const sheets = (
    x0: number,
    x1: number,
    count: number,
    outer: (x: number, i: number) => Point,
    inner: (x: number, i: number) => Point,
  ) => {
    const stations = max(2, Math.ceil(((x1 - x0) / 0.39) * by(22, 64, 130)))
    const points: number[] = []
    for (let s = 0; s <= stations; s++) {
      const x = x0 + ((x1 - x0) * s) / stations
      for (const side of [outer, inner]) for (let i = 0; i <= count; i++) points.push(...side(x, i))
    }
    const row = 2 * (count + 1)
    const at = (s: number, side: 0 | 1, i: number) => s * row + side * (count + 1) + i
    const faces: number[] = []
    const quad = (a: number, b: number, c: number, d: number) => faces.push(a, b, c, a, c, d)
    for (let s = 0; s < stations; s++) {
      for (let i = 0; i < count; i++) {
        quad(at(s, 0, i), at(s + 1, 0, i), at(s + 1, 0, i + 1), at(s, 0, i + 1))
        // The same diagonal as outside, so that the two sheets never cross
        quad(at(s, 1, i), at(s, 1, i + 1), at(s + 1, 1, i + 1), at(s + 1, 1, i))
      }
      quad(at(s, 1, 0), at(s + 1, 1, 0), at(s + 1, 0, 0), at(s, 0, 0))
      quad(at(s, 0, count), at(s + 1, 0, count), at(s + 1, 1, count), at(s, 1, count))
    }
    for (let i = 0; i < count; i++) {
      quad(at(0, 0, i), at(0, 0, i + 1), at(0, 1, i + 1), at(0, 1, i))
      quad(at(stations, 1, i), at(stations, 1, i + 1), at(stations, 0, i + 1), at(stations, 0, i))
    }
    // The faces must look outward. A solid that is inside out has a volume below 0
    let volume = 0
    const corner = (i: number) => new Vector3(...(points.slice(3 * i, 3 * i + 3) as Point))
    for (let f = 0; f < faces.length; f += 3)
      volume += corner(faces[f]!).dot(corner(faces[f + 1]!).cross(corner(faces[f + 2]!)))
    if (volume < 0) faces.reverse()
    const made = new BufferGeometry()
    made.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
    made.setAttribute('uv', new BufferAttribute(new Float32Array((points.length / 3) * 2), 2))
    made.setIndex(faces)
    made.computeVertexNormals()
    return made
  }
  /** A layer of the hull: from `out` to `into` below the outside, between two heights, on one side or right through. */
  const layer = (
    x0: number,
    x1: number,
    out: number,
    into: number,
    [low, high]: [number, number],
    side: 'both' | 'front' | 'back',
  ) => {
    const half = by(7, 14, 26)
    const count = side === 'both' ? 2 * half : half
    const place =
      (inset: number) =>
      (x: number, i: number): Point => {
        // -1 at the edge in front, 0 in the middle, 1 at the edge behind
        const along = side === 'both' ? i / half - 1 : side === 'front' ? i / half - 1 : i / half
        const [far, sign] = [abs(along), side === 'back' || along > 0 ? -1 : 1]
        const floor = bottomAt(x)
        // The first part of the way goes along the flat bottom, the rest up the side
        const flat = low > 0 ? 0 : 0.35
        const up = flat > 0 && far <= flat ? 0 : low + ((far - flat) / (1 - flat)) * (high - low)
        const width = max(halfAt(x, up) - inset, 0.0003)
        const y = floor + up * (DECK - floor)
        const edge = far < flat ? width * (far / flat) : width
        const z = side === 'back' && low === 0 ? min(-0.0004, sign * edge) : sign * edge
        return [x, up >= 1 ? DECK : max(y, floor + inset), z]
      }
    return sheets(x0, x1, count, place(out), place(into))
  }
  const LINE = 0.52

  // --- Stand ---
  const base = body('base', 'base')
  base(box(-0.15, 0.15, 0, 0.007, -0.04, 0.04), 'rubber', COLORS.wood)
  for (const x of [-0.1, 0.1])
    base(box(x - 0.006, x + 0.006, 0.007, KEEL + 0.0002, -0.02, 0.02), 'rubber', COLORS.wood)

  // --- Outer hull with its deck ---
  const hull = body('hull', 'hull')
  hull(layer(STERN, BOW, 0, 0.0016, [0, LINE], 'both'), 'paint', COLORS.bottom, 40)
  for (const side of ['front', 'back'] as const)
    hull(layer(STERN, BOW, 0, 0.0016, [LINE, 1], side), 'paint', COLORS.navy, 40)
  const [HOLD0, HOLD1] = [-0.1, 0.124]
  const plate = (x0: number, x1: number, edge: (x: number) => [number, number]) => {
    const at =
      (y: number) =>
      (x: number, i: number): Point => {
        const [from, to] = edge(x)
        return [x, y, from + (to - from) * i]
      }
    hull(sheets(x0, x1, 1, at(DECK + 0.0004), at(DECK - 0.0012)), 'paint', COLORS.deck, 30)
  }
  const wide = (x: number) => halfAt(x, 1) - 0.0008
  plate(STERN + 0.001, HOLD0, (x) => [-wide(x), wide(x)])
  plate(HOLD1, BOW - 0.001, (x) => [-wide(x), wide(x)])
  plate(HOLD0, HOLD1, (x) => [wide(x) - 0.0095, wide(x)])
  plate(HOLD0, HOLD1, (x) => [-wide(x), -wide(x) + 0.0095])

  const bulb = body('bulb', 'bulb')
  bulb(
    new SphereGeometry(0.0075, by(12, 28, 48), by(8, 18, 30))
      .scale(2.1, 0.9, 0.75)
      .translate(0.184, 0.0255, 0),
    'paint',
    COLORS.bottom,
  )

  // --- Inner hull, and the water between the two ---
  const inner = body('inner-hull', 'inner-hull')
  inner(layer(HOLD0, HOLD1, 0.0085, 0.0097, [0, 1], 'both'), 'paint', COLORS.inner, 40)
  const ballast = body('ballast-water', 'ballast-water')
  ballast(layer(HOLD0 + 0.001, HOLD1 - 0.001, 0.002, 0.0081, [0, 0.62], 'back'), 'paint', COLORS.water, 40)

  // --- Holds ---
  const HOLDS = 4
  const PITCH = (HOLD1 - HOLD0) / HOLDS
  const [LONG, HIGH, WIDE] = [0.0245, 0.0098, 0.0102]
  const STEP = 0.0109
  const inside = (x: number, y: number) => {
    const floor = bottomAt(x)
    return halfAt(x, (y - floor) / (DECK - floor)) - 0.0101
  }
  const walls = body('bulkheads', 'bulkheads')
  for (let h = 0; h <= HOLDS; h++) {
    const x = HOLD0 + h * PITCH
    // Slices follow the shape of the hull
    const slices = by(5, 9, 14)
    for (let s = 0; s < slices; s++) {
      const [y0, y1] = [KEEL + 0.0098, DECK - 0.0015]
      const [a, b] = [y0 + ((y1 - y0) * s) / slices, y0 + ((y1 - y0) * (s + 1)) / slices]
      const w = min(inside(x - 0.001, a), inside(x + 0.001, a)) + 0.0012
      walls(box(x - 0.0008, x + 0.0008, a, b, -w, w), 'paint', COLORS.wall)
    }
  }

  const FLOOR = KEEL + 0.0106
  const boxes = body('hold-containers', 'hold-containers')
  const guides = body('guides', 'guides')
  /** One container. Ribs on its sides show from the middle tier on. */
  const container = (
    add: ReturnType<typeof body>,
    x: number,
    y: number,
    z: number,
    color: number,
    ribs = true,
  ) => {
    add(box(x, x + LONG, y, y + HIGH, z - WIDE, z), 'paint', color)
    if (tier === 'low' || !ribs) return
    const count = by(0, 5, 11)
    for (let i = 0; i < count; i++) {
      const at = x + ((i + 0.5) / count) * LONG
      const w = (LONG / count) * 0.28
      add(box(at - w, at + w, y + 0.0009, y + HIGH - 0.0009, z - WIDE - 0.0002, z + 0.0002), 'paint', color)
    }
    for (const end of [x, x + LONG])
      for (const height of [y, y + HIGH - 0.0008])
        add(
          box(end - 0.0002, end + 0.0002, height, height + 0.0008, z - WIDE, z),
          'dark-steel',
          COLORS.steel,
        )
  }
  const OPEN = 1 // the hold that is being loaded
  const places = (hold: number) =>
    [0, 1].map((bay) => HOLD0 + hold * PITCH + 0.0021 + bay * (LONG + 0.0016))
  const SLOT = { x: places(OPEN)[0]!, y: FLOOR + 3 * 0.0106, z: -0.0006 }
  for (let hold = 0; hold < HOLDS; hold++)
    places(hold).forEach((x, bay) => {
      for (let column = 0; column < 2; column++) {
        const z = -0.0006 - column * STEP
        const fits = (y: number) => min(inside(x, y), inside(x + LONG, y)) > -z + WIDE
        for (let level = 0; level < 4; level++) {
          const y = FLOOR + level * 0.0106
          if (hold === OPEN && bay === 0 && column === 0 && level === 3) continue
          if (fits(y)) container(boxes, x, y, z, BOXES[(hold * 5 + bay * 3 + column * 2 + level * 4) % 7]!)
        }
      }
      for (const post of [x - 0.0007, x + LONG + 0.0001])
        for (const z of [0, 1, 2].map((k) => -0.0002 - k * STEP)) {
          const low = [0, 1, 2, 3]
            .map((k) => FLOOR + k * 0.0106)
            .find((y) => min(inside(x, y), inside(x + LONG, y)) > -z)
          if (low !== undefined)
            guides(
              box(post, post + 0.0006, low - 0.0004, DECK - 0.001, z - 0.0004, z + 0.0002),
              'paint',
              COLORS.guide,
            )
        }
    })
  const holdBox = body('hold-containers', 'hold-box')
  container(holdBox, SLOT.x, SLOT.y, SLOT.z, COLORS.orange)

  // --- Lids and the containers on them ---
  const lids = body('hatch-covers', 'hatch-covers')
  const lidBody = body('hatch-covers', 'lid')
  const TOP = DECK + 0.0035
  for (let hold = 0; hold < HOLDS; hold++) {
    const [x0, x1] = [HOLD0 + hold * PITCH + 0.0012, HOLD0 + (hold + 1) * PITCH - 0.0012]
    const w = min(wide(x1), wide(x0)) - 0.0088
    ;(hold === OPEN ? lidBody : lids)(box(x0, x1, DECK + 0.0007, TOP - 0.0002, -w, w), 'paint', COLORS.lid)
  }
  const deckBoxes = body('deck-containers', 'deck-containers')
  const deckBox = body('deck-containers', 'deck-box')
  const levels = [4, 0, 4, 3]
  for (let hold = 0; hold < HOLDS; hold++)
    places(hold).forEach((x, bay) => {
      for (let level = 0; level < levels[hold]!; level++)
        for (let column = -3; column < 3; column++) {
          const z = column < 0 ? -0.0004 - (-column - 1) * STEP : 0.0004 + column * STEP + WIDE
          if (abs(column < 0 ? z - WIDE : z) > halfAt(x + LONG, 1) + 0.001) continue
          const color = BOXES[(hold * 3 + bay * 5 + (column + 3) * 4 + level * 2) % 7]!
          container(
            deckBoxes,
            x,
            TOP + level * 0.0101,
            z,
            color,
            column === 2 || column === -3 || level === levels[hold]! - 1,
          )
        }
    })
  container(deckBox, SLOT.x, TOP, SLOT.z, BOXES[1]!)

  // --- The grab of the crane, with its cables ---
  const grab = body('grab', 'grab')
  for (const z of [SLOT.z - WIDE, SLOT.z - 0.0012])
    grab(box(SLOT.x, SLOT.x + LONG, 0, 0.0014, z, z + 0.0012), 'paint', COLORS.grab)
  for (const x of [SLOT.x, SLOT.x + LONG / 2 - 0.002, SLOT.x + LONG - 0.0014])
    grab(
      box(
        x,
        x + (x > SLOT.x && x < SLOT.x + LONG - 0.002 ? 0.004 : 0.0014),
        0.0002,
        0.0022,
        SLOT.z - WIDE,
        SLOT.z,
      ),
      'paint',
      COLORS.grab,
    )
  for (const x of [SLOT.x + 0.004, SLOT.x + LONG - 0.004])
    for (const z of [SLOT.z - WIDE + 0.002, SLOT.z - 0.002])
      grab(
        new CylinderGeometry(0.0003, 0.0003, 0.03, by(5, 8, 12)).translate(x, 0.0165, z),
        'dark-steel',
        COLORS.steel,
      )

  // --- House with the bridge, funnel ---
  const house = body('bridge', 'bridge')
  const [A0, A1, W] = [-0.133, -0.107, 0.026]
  const FLOORS = 6
  const TALL = 0.0098
  for (let f = 0; f <= FLOORS; f++) {
    const wing = f >= FLOORS - 1 ? 0.034 : W
    const y = DECK + 0.0004 + f * TALL
    house(
      box(A0 - (f === FLOORS ? 0.001 : 0), A1 + (f >= FLOORS - 1 ? 0.002 : 0), y, y + 0.0011, -wing, wing),
      'paint',
      COLORS.white,
    )
    if (f === FLOORS) continue
    const [y0, y1] = [y + 0.0011, y + TALL]
    const inWing = f === FLOORS - 1 ? 0.03 : W
    for (const x of [A0, A1 - 0.0009])
      house(box(x, x + 0.0009, y0, y1, -inWing, inWing), 'paint', COLORS.white)
    for (const z of [-inWing, inWing - 0.0009])
      house(box(A0 + 0.0009, A1 - 0.0009, y0, y1, z, z + 0.0009), 'paint', COLORS.white)
    // Windows lie on the walls. The bridge has one wide band of glass
    const count = f === FLOORS - 1 ? by(5, 9, 11) : by(3, 6, 8)
    for (let k = 0; k < count; k++) {
      const pitch = (2 * inWing) / count
      const z = -inWing + (k + 0.5) * pitch
      const w = pitch * (f === FLOORS - 1 ? 0.42 : 0.22)
      house(
        box(A1 - 0.0001, A1 + 0.0002, y0 + 0.0028, y1 - 0.0024, z - w, z + w),
        'dark-steel',
        COLORS.glass,
      )
    }
    const along = by(2, 4, 5)
    for (let k = 0; k < along; k++) {
      const pitch = (A1 - A0) / along
      const x = A0 + (k + 0.5) * pitch
      for (const z of [-inWing - 0.0002, inWing - 0.0001])
        house(
          box(x - pitch * 0.2, x + pitch * 0.2, y0 + 0.003, y1 - 0.0028, z, z + 0.0003),
          'dark-steel',
          COLORS.glass,
        )
    }
  }
  const roof = DECK + 0.0004 + FLOORS * TALL + 0.0011
  house(
    new CylinderGeometry(0.0005, 0.0007, 0.014, by(6, 12, 18)).translate(-0.12, roof + 0.007, -0.004),
    'paint',
    COLORS.white,
  )
  house(box(-0.1235, -0.1165, roof + 0.0105, roof + 0.0117, -0.0046, -0.0034), 'paint', COLORS.white)

  const funnel = body('funnel', 'funnel')
  const outline = new Shape()
  outline.absellipse(0, 0, 0.0095, 0.0075, 0, 2 * PI, false, 0)
  const slab = (y0: number, y1: number) =>
    new ExtrudeGeometry(outline, { depth: y1 - y0, bevelEnabled: false, curveSegments: by(8, 18, 30) })
      .rotateX(-PI / 2)
      .translate(-0.151, y0, 0)
  funnel(slab(DECK + 0.0004, 0.1), 'paint', COLORS.navy)
  funnel(slab(0.1, 0.107), 'paint', COLORS.orange)
  funnel(slab(0.107, 0.112), 'paint', COLORS.navy)
  for (const x of [-0.155, -0.15, -0.145])
    funnel(
      new CylinderGeometry(0.0014, 0.0014, 0.007, by(7, 14, 22)).translate(x, 0.1145, 0),
      'dark-steel',
      COLORS.steel,
    )

  // --- Engine, shaft, propeller, rudder ---
  const AXIS = 0.036
  const engine = body('engine', 'engine')
  engine(box(-0.146, -0.108, KEEL + 0.0125, AXIS + 0.006, -0.0085, 0.0085), 'paint', COLORS.engine)
  engine(box(-0.144, -0.11, AXIS + 0.006, AXIS + 0.015, -0.006, 0.006), 'paint', COLORS.engine)
  for (let k = 0; k < 6; k++) {
    const x = -0.1412 + k * 0.0057
    engine(
      new CylinderGeometry(0.0022, 0.0022, 0.007, by(8, 18, 28)).translate(x, AXIS + 0.0185, 0),
      'dark-steel',
      COLORS.steel,
    )
    engine(
      box(x - 0.0014, x + 0.0014, AXIS + 0.0215, AXIS + 0.0235, -0.0014, 0.0014),
      'brass',
      COLORS.bronze,
    )
  }
  engine(
    new CylinderGeometry(0.0023, 0.0023, 0.034, by(8, 16, 26))
      .rotateZ(PI / 2)
      .translate(-0.127, AXIS + 0.013, -0.0085),
    'machined',
    COLORS.steel,
  )

  const shaft = body('shaft', 'shaft')
  shaft(
    new CylinderGeometry(0.0016, 0.0016, 0.034, by(8, 18, 28)).rotateZ(PI / 2).translate(-0.163, 0, 0),
    'machined',
    COLORS.steel,
  )
  shaft(
    new CylinderGeometry(0.0062, 0.0062, 0.002, by(14, 30, 48)).rotateZ(PI / 2).translate(-0.1478, 0, 0),
    'machined',
    COLORS.steel,
  )
  for (let k = 0; k < 3; k++)
    shaft(
      box(-0.1494, -0.1486, 0.0026, 0.005, -0.0008, 0.0008).rotateX((2 * PI * k) / 3),
      'paint',
      COLORS.orange,
    )

  const propeller = body('propeller', 'propeller')
  propeller(
    new SphereGeometry(0.0034, by(10, 20, 32), by(8, 14, 22)).scale(1.5, 1, 1).translate(-0.18, 0, 0),
    'brass',
    COLORS.bronze,
  )
  const blade = new Shape()
  blade.moveTo(-0.0014, 0.002)
  blade.bezierCurveTo(-0.0075, 0.006, -0.006, 0.0165, 0.001, 0.0168)
  blade.bezierCurveTo(0.006, 0.0155, 0.0055, 0.007, 0.0014, 0.002)
  for (let k = 0; k < 5; k++)
    propeller(
      new ExtrudeGeometry(blade, { depth: 0.0007, bevelEnabled: false, curveSegments: by(5, 12, 20) })
        .translate(0, 0, -0.00035)
        .rotateY(PI / 2 - 0.55)
        .translate(0, 0, 0)
        .rotateX((2 * PI * k) / 5)
        .translate(-0.18, 0, 0),
      'brass',
      COLORS.bronze,
    )

  const rudder = body('rudder', 'rudder')
  const fin = new Shape()
  fin.absellipse(0, 0, 0.0055, 0.0011, 0, 2 * PI, false, 0)
  rudder(
    new ExtrudeGeometry(fin, { depth: 0.036, bevelEnabled: false, curveSegments: by(6, 14, 24) })
      .rotateX(-PI / 2)
      .translate(-0.1935, 0.0185, 0),
    'paint',
    COLORS.bottom,
  )

  const X = new Vector3(1, 0, 0)
  const size = (seen: number) => new Vector3(1, 1, 1).multiplyScalar(max(seen, 1e-4))
  /** Moves a body up, and shrinks it to its own place while it is not there. */
  const bring = (up: number, seen: number, about: Vector3): Pose => ({
    position: about
      .clone()
      .multiplyScalar(1 - max(seen, 1e-4))
      .add(new Vector3(0, up, 0)),
    scale: size(seen),
  })
  const pose = (phase: number): Record<string, Pose> => {
    const middle = (y: number) => new Vector3(SLOT.x + LONG / 2, y, SLOT.z - WIDE / 2)
    const turn = {
      position: new Vector3(0, AXIS, 0),
      rotation: new Quaternion().setFromAxisAngle(X, 2 * PI * (turnsAt(phase) % 1)),
    }
    // The grab holds on to what it brings, then it goes up again
    const jobs = [
      { times: TIMES.hold, at: holdBoxAt(phase), top: SLOT.y + HIGH },
      { times: TIMES.lid, at: lidAt(phase), top: TOP },
      { times: TIMES.deck, at: deckBoxAt(phase), top: TOP + HIGH },
    ]
    const job = jobs.find(({ times }) => phase <= times[2] + 0.015) ?? jobs[2]!
    const away = between(phase, job.times[1] + 0.005, job.times[2])
    const seen =
      between(phase, job.times[0] - 0.02, job.times[0]) -
      between(phase, job.times[2] - 0.005, job.times[2] + 0.015)
    return {
      'hold-box': bring(holdBoxAt(phase), holdBoxSeen(phase), middle(SLOT.y)),
      lid: bring(lidAt(phase), lidSeen(phase), new Vector3(HOLD0 + (OPEN + 0.5) * PITCH, DECK, 0)),
      'deck-box': bring(deckBoxAt(phase), deckBoxSeen(phase), middle(TOP)),
      grab: {
        position: middle(0)
          .multiplyScalar(1 - max(seen, 1e-4))
          .add(new Vector3(0, job.top + job.at + RISE * away, 0)),
        scale: size(seen),
      },
      shaft: turn,
      propeller: turn,
    }
  }
  return { bodies, pose, frames: by(60, 120, 160) }
}
