// The caravel Niña, 60 times smaller than the real ship. All lengths here are in meters of the real ship, and are made small
// at the end. The bow is at the right (+x), and the cut along the middle takes away the front half (+z).
// What happens on the way is in caravel-nina-motion.ts.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  anchorAt,
  boatAt,
  crossed,
  deckAt,
  drinkAt,
  floorAt,
  halfAt,
  insideAt,
  lateenAt,
  mainAt,
  mizzenAt,
  PLANK,
  POOP,
  railAt,
  reportAt,
  seaAt,
  SHIP,
  squareAt,
} from './caravel-nina-motion.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import { dice } from './shapes.ts'

const { PI, abs, max, min, sign, sin } = Math

const COLORS = {
  planks: [0x8a5a34, 0x7d5030, 0x94643b, 0x83552f],
  tar: [0x4c3a2c, 0x463528],
  wale: 0x5b3a22,
  deck: 0xb58a5a,
  frame: 0xa9794a,
  mast: 0xb08350,
  cloth: 0xe9dfc8,
  seam: 0xd6c8a8,
  rope: 0x5a4a38,
  cask: 0xa06b3a,
  hoop: 0x4a4038,
  stone: [0x8b8d8c, 0x777a7b, 0x9b9a94],
  water: 0x7fc4e8,
  biscuit: 0xe2b878,
  sea: 0x1f6f78,
  iron: 0x3b3f44,
  report: 0xc8452f,
  stand: 0x3f3a38,
}

/** The real size divided by the size of the model. */
const SCALE = 60
/** The stand lies this far below the keel, and the model is moved a little so that its middle is at 0. */
const [DOWN, ASIDE] = [1.7, 1.2]

type Point = readonly [number, number, number]

export function build(tier: Tier): StudySource {
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  /** `at` is the point around which the body turns and grows. */
  const homes = new Map<string, Vector3>()
  const body = (part: string, name = part, at: Point = [0, 0, 0]) => {
    const made: Body = { part, name, pieces: [] }
    bodies.push(made)
    homes.set(name, new Vector3(...at))
    return (geometry: BufferGeometry, surface: Surface, color: number, more: Partial<Piece> = {}) =>
      void made.pieces.push({ geometry, surface, color, ...more })
  }
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  /** A box across the cut, as two halves, so that its own color shows where it is cut. */
  const halves = (x0: number, x1: number, y0: number, y1: number, w: number) => [
    box(x0, x1, y0, y1, -w, -0.02),
    box(x0, x1, y0, y1, 0.02, w),
  ]
  const bar = (from: Point, to: Point, radius: number, end = radius, sides = by(6, 12, 20)) => {
    const [a, b] = [new Vector3(...from), new Vector3(...to)]
    const way = b.clone().sub(a)
    return new CylinderGeometry(end, radius, way.length(), sides)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize()))
      .translate(...a.add(b).multiplyScalar(0.5).toArray())
  }
  const lathe = (outline: readonly Point[] | readonly (readonly [number, number])[], sides: number) =>
    new LatheGeometry(
      outline.map(([r, y]) => new Vector2(r, y)),
      sides,
    )

  /** A solid between two sheets of points, which face each other. */
  const solid = (
    rows: number,
    count: number,
    outer: (row: number, i: number) => Point,
    inner: (row: number, i: number) => Point,
  ) => {
    const points: number[] = []
    for (let r = 0; r <= rows; r++)
      for (const side of [outer, inner]) for (let i = 0; i <= count; i++) points.push(...side(r, i))
    const at = (r: number, side: 0 | 1, i: number) => (r * 2 + side) * (count + 1) + i
    const faces: number[] = []
    const quad = (a: number, b: number, c: number, d: number) => faces.push(a, b, c, a, c, d)
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < count; i++) {
        quad(at(r, 0, i), at(r + 1, 0, i), at(r + 1, 0, i + 1), at(r, 0, i + 1))
        quad(at(r, 1, i), at(r, 1, i + 1), at(r + 1, 1, i + 1), at(r + 1, 1, i))
      }
      quad(at(r, 1, 0), at(r + 1, 1, 0), at(r + 1, 0, 0), at(r, 0, 0))
      quad(at(r, 0, count), at(r + 1, 0, count), at(r + 1, 1, count), at(r, 1, count))
    }
    for (let i = 0; i < count; i++) {
      quad(at(0, 0, i), at(0, 0, i + 1), at(0, 1, i + 1), at(0, 1, i))
      quad(at(rows, 1, i), at(rows, 1, i + 1), at(rows, 0, i + 1), at(rows, 0, i))
    }
    // The faces must look outward. A solid that is inside out has a volume below 0
    let volume = 0
    const corner = (i: number) => new Vector3(points[3 * i], points[3 * i + 1], points[3 * i + 2])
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

  // --- Hull ---
  const [STERN, BOW] = [-SHIP.half, SHIP.half - 0.02]
  /** A place on the skin of the ship. The bow leans forward. */
  const skin = (x: number, up: number, side: number, inset: number): Point => {
    const [low, high] = [floorAt(x), railAt(x)]
    return [
      x + 1.6 * up * max(x / SHIP.half, 0) ** 4,
      max(low + up * (high - low), low + inset),
      side * max(halfAt(x, up) - inset, 0.004),
    ]
  }
  const stations = by(12, 40, 72)
  const strip = (
    x0: number,
    x1: number,
    u0: number,
    u1: number,
    side: number,
    out: number,
    into: number,
  ) => {
    const count = by(1, 2, 3)
    const rows = max(2, Math.round((stations * (x1 - x0)) / 18))
    const place =
      (inset: number) =>
      (r: number, i: number): Point =>
        skin(x0 + ((x1 - x0) * r) / rows, u0 + ((u1 - u0) * i) / count, side, inset)
    return solid(rows, count, place(out), place(into))
  }
  const hull = body('hull')
  const strakes = by(5, 10, 14)
  for (let k = 0; k < strakes; k++) {
    const [u0, u1] = [(k / strakes) ** 1.5, ((k + 1) / strakes) ** 1.5]
    // Below the water, ships were covered with tar and other stuff against worms
    const colors = u1 < 0.4 ? COLORS.tar : COLORS.planks
    for (const side of [-1, 1])
      hull(strip(STERN, BOW, u0, u1, side, 0, PLANK), 'wood', colors[k % colors.length]!, { crease: 50 })
  }
  for (const [u0, u1] of [
    [0.62, 0.66],
    [0.79, 0.83],
    [0.965, 1],
  ] as const)
    for (const side of [-1, 1]) hull(strip(STERN, BOW, u0, u1, side, -0.09, 0.02), 'wood', COLORS.wale)
  /** A wall across the ship that fills the hull between two heights. */
  const across = (x: number, thick: number, y0: number, y1: number, inset: number, side: number) => {
    const steps = by(5, 10, 16)
    const shape = new Shape()
    shape.moveTo(0, y0)
    for (let i = 0; i <= steps; i++) {
      const y = y0 + ((y1 - y0) * i) / steps
      const w = max(halfAt(x, (y - floorAt(x)) / (railAt(x) - floorAt(x))) - inset, 0.01)
      shape.lineTo(w, y)
    }
    shape.lineTo(0, y1)
    const made = new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).rotateY(-PI / 2)
    return side > 0 ? made.translate(x + thick, 0, 0.004) : made.rotateY(PI).translate(x, 0, -0.004)
  }
  for (const side of [-1, 1])
    hull(
      across(STERN - 0.02, 0.2, floorAt(STERN) + 0.02, railAt(STERN), 0, side),
      'wood',
      COLORS.planks[1]!,
    )
  for (const half of halves(-8.9, 6.4, -0.3, 0.1, 0.16)) hull(half, 'wood', COLORS.wale)
  for (const half of halves(-9.2, -8.95, -0.3, 5, 0.14)) hull(half, 'wood', COLORS.wale)

  // --- Decks ---
  const decks = body('deck')
  /** A level surface between two edges. On each side of the cut lies one of its own. */
  const plate = (
    add: ReturnType<typeof body>,
    x0: number,
    x1: number,
    y: (x: number) => number,
    color: number,
    from = 0,
    reach = Infinity,
  ) => {
    const rows = max(2, Math.round((stations * (x1 - x0)) / 24))
    for (const side of [-1, 1])
      for (let k = 0, planks = by(2, 4, 6); k < planks; k++) {
        const place =
          (down: number) =>
          (r: number, i: number): Point => {
            const x = x0 + ((x1 - x0) * r) / rows
            const edge = min(insideAt(x, y(x) - 0.06) + 0.05, reach)
            const z = max(from, 0.004) + (max(edge - max(from, 0.004), 0.01) * (k + i)) / planks
            return [x, y(x) - down, side * z]
          }
        add(solid(rows, 1, place(0), place(0.12)), 'wood', k % 2 ? color : color - 0x0a0a08)
      }
  }
  const HATCH = [1.5, 3.5, 1] as const
  plate(decks, STERN + 0.2, HATCH[0], deckAt, COLORS.deck)
  plate(decks, HATCH[0], HATCH[1], deckAt, COLORS.deck, HATCH[2])
  plate(decks, HATCH[1], 8.5, deckAt, COLORS.deck)
  plate(decks, STERN + 0.2, POOP.to, () => POOP.y, COLORS.deck)
  for (const side of [-1, 1]) {
    decks(
      across(POOP.to - 0.05, 0.12, deckAt(POOP.to), POOP.y - 0.1, PLANK, side),
      'wood',
      COLORS.planks[2]!,
    )
    // The rim of the hatch
    decks(
      box(
        HATCH[0] - 0.12,
        HATCH[1] + 0.12,
        3.5,
        3.85,
        side * HATCH[2] - (side < 0 ? 0.12 : 0),
        side * HATCH[2] + (side > 0 ? 0.12 : 0),
      ),
      'wood',
      COLORS.wale,
    )
  }
  for (const x of [HATCH[0] - 0.12, HATCH[1]])
    for (const half of halves(x, x + 0.12, 3.5, 3.85, HATCH[2])) decks(half, 'wood', COLORS.wale)

  // --- Ribs, and the floor of the hold ---
  const frames = body('frames')
  const FLOOR = 1.3
  for (let k = 0, count = by(8, 13, 17); k < count; k++) {
    const x = -7.6 + (14.4 * k) / (count - 1)
    const [low, high] = [floorAt(x), deckAt(x) - 0.13]
    const steps = by(3, 9, 14)
    const edge = (inset: number, i: number): Vector2 => {
      const y = low + PLANK + (high - low - PLANK) * (i / steps) ** 1.6
      return new Vector2(
        max(insideAt(x, y) + 0.03 - inset, 0),
        min(max(y, low + PLANK + inset * 1.3), high),
      )
    }
    const outline = [
      ...Array.from({ length: steps + 1 }, (_, i) => edge(0, i)),
      ...Array.from({ length: steps + 1 }, (_, i) => edge(0.22, steps - i)),
    ]
    outline.unshift(new Vector2(0, low + PLANK))
    outline.push(new Vector2(0, low + PLANK + 0.29))
    for (const side of [-1, 1]) {
      const rib = new ExtrudeGeometry(new Shape(outline), { depth: 0.24, bevelEnabled: false }).rotateY(
        -PI / 2,
      )
      frames(
        side > 0 ? rib.translate(x + 0.12, 0, 0.004) : rib.rotateY(PI).translate(x - 0.12, 0, -0.004),
        'wood',
        COLORS.frame,
      )
    }
  }
  plate(frames, -6.6, 5.6, () => FLOOR, COLORS.frame)

  // --- Stones below the floor ---
  const ballast = body('ballast')
  const roll = dice(41)
  const gap = by(1.05, 0.52, 0.4)
  for (let x = -5.4; x < 5.2; x += gap)
    for (const side of [-1, 1])
      for (let z = gap * 0.55; z < 2; z += gap) {
        const r = gap * (0.44 + 0.12 * roll())
        const y = 0.56 + 0.36 * roll()
        if (insideAt(x, y - r * 0.6) < z + r * 0.8) continue
        ballast(
          new SphereGeometry(r, by(5, 9, 12), by(3, 6, 8))
            .scale(1.1, 0.75 + 0.2 * roll(), 0.95)
            .rotateY(roll() * 3)
            .translate(x + 0.1 * roll(), y, side * max(z, r * 1.08)),
          'ceramic',
          COLORS.stone[Math.floor(roll() * 3)]!,
          { crease: 60 },
        )
      }

  // --- Barrels. Those in the middle are cut open and show what is in them ---
  const casks = body('barrels')
  const [WIDE, TALL] = [0.6, 1.5]
  const sides = by(8, 22, 34)
  const belly = (y: number) => WIDE * (1 - 0.32 * ((y / TALL - 0.5) * 2) ** 2 * 0.6)
  const heights = Array.from({ length: by(3, 6, 8) + 1 }, (_, i, all = by(3, 6, 8)) => (TALL * i) / all)
  const cask = (
    add: ReturnType<typeof body>,
    [x, y, z]: Point,
    size: number,
    color: number,
    open: boolean,
  ) => {
    const outer = heights.map((h) => [belly(h), h] as const)
    const rest = open
      ? [...heights.map((h) => [belly(h) - 0.09, max(h, 0.1)] as const).reverse(), [0.0001, 0.1] as const]
      : [
          [belly(TALL) - 0.09, TALL] as const,
          [belly(TALL) - 0.1, TALL - 0.07] as const,
          [0.0001, TALL - 0.07] as const,
        ]
    const place = (made: BufferGeometry) => made.scale(size, size, size).translate(x, y, z)
    add(place(lathe([[0.0001, 0], ...outer, ...rest], sides)), 'wood', color)
    for (const h of tier === 'low' ? [0.3, 1.2] : [0.12, 0.42, 1.08, 1.38]) {
      const r = belly(h)
      add(
        place(
          lathe(
            [
              [r - 0.02, h - 0.05],
              [r + 0.025, h - 0.05],
              [r + 0.025, h + 0.05],
              [r - 0.02, h + 0.05],
              [r - 0.02, h - 0.05],
            ],
            sides,
          ),
        ),
        'dark-steel',
        COLORS.hoop,
      )
    }
  }
  const MASTS = { fore: 5.9, main: -0.3, mizzen: -6.4 }
  const row = [-5, -3.7, -2.4, 1.1, 2.4, 3.7]
  for (const x of row) cask(casks, [x, FLOOR + 0.01, 0], 1, COLORS.cask, true)
  for (const x of tier === 'low' ? [-3.4, -1.7, 0, 1.7] : [-3.7, -2.4, -1.1, 0.2, 1.5, 2.8])
    for (const side of [-1, 1])
      if (min(insideAt(x - 0.4, FLOOR + 0.2), insideAt(x + 0.4, FLOOR + 0.2)) > 1.72)
        cask(casks, [x + 0.1, FLOOR + 0.01, side * 1.22], 0.9, COLORS.cask, false)
  const FOOD = [-5, 2.4]
  const filling = (
    name: string,
    color: number,
    places: readonly number[],
    high: number,
    surface: Surface,
  ) => {
    const add = body('barrels', name, [0, FLOOR + 0.12, 0])
    const outline = new Shape()
    outline.absarc(0, 0, WIDE * 0.72, 0, PI, false)
    outline.closePath()
    for (const x of places)
      for (const side of [-1, 1])
        add(
          new ExtrudeGeometry(outline, { depth: high, bevelEnabled: false, curveSegments: by(6, 12, 18) })
            .rotateX(-PI / 2)
            .rotateY(side > 0 ? PI : 0)
            .translate(x, 0, side * 0.004),
          surface,
          color,
        )
  }
  filling(
    'drink',
    COLORS.water,
    row.filter((x) => !FOOD.includes(x)),
    1.15,
    'paint',
  )
  filling('food', COLORS.biscuit, FOOD, 1.15, 'wood')
  filling('sea', COLORS.sea, row, 1.1, 'paint')

  // --- Masts and the pole at the bow ---
  const masts = body('masts')
  const TOPS = { fore: 12.4, main: 17, mizzen: 12.6 }
  masts(bar([MASTS.fore, 0.6, 0], [MASTS.fore, TOPS.fore, 0], 0.2, 0.11), 'wood', COLORS.mast)
  masts(bar([MASTS.main, 0.3, 0], [MASTS.main, TOPS.main, 0], 0.27, 0.13), 'wood', COLORS.mast)
  masts(bar([MASTS.mizzen, 3.8, 0], [MASTS.mizzen, TOPS.mizzen, 0], 0.18, 0.1), 'wood', COLORS.mast)
  masts(bar([7.2, 4.6, 0], [12.6, 7.4, 0], 0.18, 0.1), 'wood', COLORS.mast)

  // --- Sails ---
  const cloth = by(5, 12, 20)
  const THIN = 0.035
  const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.4)
  /** A square sail below its yard. The wind blows from behind. */
  const square = (name: string, x: number, y: number, wide: number, high: number) => {
    const add = body('square-sails', name, [x + 0.35, y, 0])
    const at =
      (off: number) =>
      (r: number, i: number): Point => {
        const [v, u] = [r / cloth, (2 * i) / cloth - 1]
        const w = (wide / 2) * (0.94 + 0.08 * v)
        return [
          0.12 + off + 0.24 * wide * sin(PI * (0.12 + 0.8 * v)) * (1 - 0.75 * u * u),
          -high * v,
          u * w,
        ]
      }
    add(solid(cloth, cloth, at(THIN), at(-THIN)), 'rubber', COLORS.cloth, { smooth: true })
    const yard = body('square-sails', `${name}-yard`, [x + 0.35, y, 0])
    yard(bar([0, 0.02, -wide / 2 - 0.3], [0, 0.02, wide / 2 + 0.3], 0.13), 'wood', COLORS.mast)
  }
  square('fore', MASTS.fore, 10.8, 5.6, 4.6)
  square('main', MASTS.main, 14.6, 8.6, 7.6)
  /** The angle of a slanted yard. Its upper end points to the stern. */
  const SLANT = PI - 0.9
  /** A three-cornered sail. In its own frame, the yard runs along x and the sail hangs to +y. */
  const lateen = (name: string, x: number, y: number, long: number, drop: number) => {
    const add = body('lateen-sails', name, [x, y, -0.32])
    const [a, b, c] = [new Vector2(-long / 2, 0), new Vector2(long / 2, 0), new Vector2(long * 0.14, drop)]
    const at =
      (off: number) =>
      (r: number, i: number): Point => {
        const [v, u] = [(0.985 * r) / cloth, i / cloth]
        const p = a.clone().lerp(b, u).lerp(c, v)
        return [p.x, p.y, off - 0.13 * drop * sin(PI * v) * sin(PI * (0.1 + 0.8 * u))]
      }
    add(solid(cloth, cloth, at(THIN), at(-THIN)), 'rubber', COLORS.cloth, { smooth: true })
    const yard = body('lateen-sails', `${name}-yard`, [x, y, -0.32])
    yard(bar([-long / 2 - 0.2, 0, 0], [long / 2 + 0.2, 0, 0], 0.14, 0.09), 'wood', COLORS.mast)
  }
  lateen('mizzen', MASTS.mizzen, 9.9, 7, 3)
  lateen('fore-lateen', MASTS.fore, 9.4, 7.4, 3.8)
  lateen('main-lateen', MASTS.main, 11.8, 13, 7)

  // --- Ropes that hold the masts ---
  const ropes = body('ropes')
  const line = (from: Point, to: Point) =>
    ropes(bar(from, to, 0.045, 0.045, by(4, 5, 7)), 'rubber', COLORS.rope, { smooth: true })
  for (const [x, top, reach] of [
    [MASTS.fore, TOPS.fore - 0.8, [-0.9, -0.1]],
    [MASTS.main, TOPS.main - 1, [-1.8, -1, -0.2]],
    [MASTS.mizzen, TOPS.mizzen - 0.8, [-0.8, 0.4]],
  ] as const)
    for (const side of [-1, 1])
      for (const dx of reach) {
        const [bx, by_, bz] = skin(x - 0.4 + dx * 1.2, 1, side, 0)
        line([bx, by_, bz], [x, top, side * 0.1])
      }
  line([MASTS.main, TOPS.main - 0.8, 0], [MASTS.fore, TOPS.fore - 0.8, 0])
  line([MASTS.fore, TOPS.fore - 0.5, 0], [12.2, 7.2, 0])

  // --- Rudder with its tiller ---
  const rudder = body('rudder')
  rudder(box(-10.25, -9.24, -0.2, 3.2, -0.09, 0.09), 'wood', COLORS.planks[1]!)
  rudder(box(-9.7, -9.24, 3.2, 5.1, -0.09, 0.09), 'wood', COLORS.planks[1]!)
  rudder(bar([-9.6, 4.95, 0], [-6.9, 5.1, 0], 0.09, 0.07), 'wood', COLORS.mast)
  for (const y of [0.5, 1.7, 2.9])
    rudder(box(-9.9, -9.1, y, y + 0.14, -0.12, 0.12), 'dark-steel', COLORS.iron)

  // --- Anchor and its rope ---
  const HANG = [11.1, 4.6, 0] as const
  const anchor = body('anchor', 'anchor', HANG)
  anchor(bar([0, 0, 0], [0, -2.3, 0], 0.09), 'dark-steel', COLORS.iron)
  anchor(bar([0, -0.2, -0.8], [0, -0.2, 0.8], 0.11), 'wood', COLORS.wale)
  for (const s of [-1, 1]) {
    anchor(bar([0, -2.3, 0], [s * 0.55, -2, 0], 0.1), 'dark-steel', COLORS.iron)
    anchor(bar([s * 0.55, -2, 0], [s * 0.85, -1.45, 0], 0.1, 0.04), 'dark-steel', COLORS.iron)
  }
  const cable = body('anchor', 'cable', [HANG[0], 6.6, 0])
  cable(bar([0, 0, 0], [0, -2, 0], 0.06), 'rubber', COLORS.rope)

  // --- The ship's boat ---
  const AFT = [-12.6, 1, 0] as const
  const boat = body('boat', 'boat', AFT)
  const small =
    (inset: number) =>
    (r: number, i: number): Point => {
      const rows = by(8, 16, 26)
      const half = by(4, 7, 10)
      const x = -1.9 + (3.8 * r) / rows
      const t = abs(x) / 1.9
      const along = i / half - 1
      const w = max(0.8 * (1 - (x > 0 ? t ** 2.6 : 0.4 * t ** 3)) * abs(along) ** 0.5 - inset, 0.004)
      return [x, max(abs(along) * (1 + 0.25 * t * t), inset), sign(along) * w]
    }
  boat(solid(by(8, 16, 26), 2 * by(4, 7, 10), small(0), small(0.09)), 'wood', COLORS.planks[2]!, {
    crease: 45,
  })
  for (const x of [-1.1, 0, 0.9])
    boat(box(x - 0.13, x + 0.13, 0.68, 0.76, -0.62, 0.62), 'wood', COLORS.deck)
  for (const s of [-1, 1])
    boat(bar([-1.4, 0.86, s * 0.25], [1.3, 0.86, s * 0.25], 0.045), 'wood', COLORS.mast, { smooth: true })
  const tow = body('ropes', 'tow', [-8.95, 4, -0.6])
  tow(bar([0, 0, 0], [-1.8, -2, 0.55], 0.045), 'rubber', COLORS.rope)

  // --- The small barrel with the report ---
  const REPORT = [-5.1, POOP.y + 0.01, 0] as const
  const report = body('report-barrel', 'report-barrel', REPORT)
  cask(report, [0, 0, 0], 0.72, COLORS.report, false)

  // --- Stand ---
  const stand = body('stand')
  stand(box(-7, 7, -DOWN, -DOWN + 0.4, -2.6, 2.6), 'rubber', COLORS.stand)
  for (const x of [-4.6, 4.2]) {
    stand(box(x - 0.2, x + 0.2, -DOWN + 0.4, -0.3, -1.6, 1.6), 'rubber', COLORS.stand)
    for (const s of [-1, 1])
      stand(bar([x, -0.5, s * 1.5], [x, 0.9, s * 2.05], 0.17), 'rubber', COLORS.stand)
  }

  // --- From the real size to the size of the model ---
  const place = (at: Vector3) => new Vector3(at.x - ASIDE, at.y + DOWN, at.z).divideScalar(SCALE)
  for (const { pieces } of bodies)
    for (const { geometry } of pieces) geometry.scale(1 / SCALE, 1 / SCALE, 1 / SCALE)
  const Z = new Vector3(0, 0, 1)
  const slanted = new Quaternion().setFromAxisAngle(Z, SLANT)
  const seen = (t: number, whole = 1) => max(t, 1e-4) * whole
  const pose = (phase: number): Record<string, Pose> => {
    const poses: Record<string, Pose> = {}
    for (const [name, at] of homes) poses[name] = { position: place(at) }
    /** A sail that is rolled up lies along its yard. */
    const rolled = (t: number) => new Vector3(0.25 + 0.75 * t, max(t, 0.05), 1)
    const none = new Vector3(1e-4, 1e-4, 1e-4)
    const one = new Vector3(1, 1, 1)
    const now = crossed(phase)
    for (const [name, up] of [
      ['fore', squareAt(phase)],
      ['main', mainAt(phase)],
    ] as const) {
      Object.assign(poses[name]!, { rotation: turn, scale: now ? rolled(up) : none })
      Object.assign(poses[`${name}-yard`]!, { rotation: turn, scale: now ? one : none })
    }
    const flat = (t: number) => new Vector3(1, max(t, 0.06), 0.3 + 0.7 * t)
    for (const [name, up, there] of [
      ['mizzen', mizzenAt(phase), true],
      ['fore-lateen', lateenAt(phase), !now],
      ['main-lateen', lateenAt(phase), !now],
    ] as const) {
      Object.assign(poses[name]!, { rotation: slanted, scale: there ? flat(up) : none })
      Object.assign(poses[`${name}-yard`]!, { rotation: slanted, scale: there ? one : none })
    }
    for (const [name, t] of [
      ['drink', drinkAt(phase)],
      ['food', drinkAt(phase)],
      ['sea', seaAt(phase)],
    ] as const)
      poses[name]!.scale = t > 0.002 ? new Vector3(1, t, 1) : none
    const down = 3 * anchorAt(phase)
    poses.anchor!.position = place(new Vector3(HANG[0], HANG[1] - down, HANG[2]))
    poses.cable!.scale = new Vector3(1, 1 + down / 2, 1)
    const away = boatAt(phase)
    poses.boat = {
      position: place(new Vector3(AFT[0] - 1.6 * away, AFT[1], AFT[2] + 1.6 * away)),
      rotation: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.7 * away),
    }
    poses.tow!.scale = away > 0.01 ? none : one
    const there = seen(reportAt(phase))
    poses['report-barrel']!.scale = new Vector3(there, there, there)
    return poses
  }
  return { bodies, pose, frames: by(100, 160, 200), jumps: [0.05, 0.3] }
}
