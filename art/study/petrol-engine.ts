// One cylinder of a four-stroke petrol engine, built from its measurements. The crankshaft lies along z and is the
// origin. The cut takes away the front half, where z is above 0. Lengths are in meters: it is about 45 centimeters
// high. How it moves is in petrol-engine-motion.ts.
import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Quaternion,
  Shape,
  ShapeUtils,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  Curve,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import { CRANK, pose as motion, ROD } from './petrol-engine-motion.ts'

const { PI, cos, sin } = Math
const BORE = 0.04
const DECK = 0.22
/** From the piston's pin to its top. At the top of a stroke it almost touches the head. */
const CROWN = 0.048
const VALVE = { x: 0.024, y: 0.232, radius: 0.0125, top: 0.312 }
/** The round side of a cam rests on the top of its valve, and the tip pushes the valve down by its lift. */
const CAM_Y = VALVE.top + 0.0015 + 0.0085
const PORT_Y = 0.25
/** Where the chain runs: behind the fins, in front of the flywheel. */
const BACK = -0.0895
const FLYWHEEL = -0.121
const WHEEL = 0.0108
const FRONT = new Vector3(0, 0, 1)

const COLORS = {
  cast: 0xb4babf,
  castDark: 0x9aa1a7,
  steel: 0xd3d7da,
  dark: 0x4c5358,
  crank: 0x5d7a58,
  piston: 0xd9d5cb,
  brass: 0xcf9f45,
  white: 0xf3efe6,
  paint: 0x35608f,
  filter: 0x2f3a45,
  oil: 0xc98a1e,
  heat: 0x8a7767,
  fresh: 0x9cc8e8,
  burning: 0xf08a3a,
  burnt: 0x8c8c8a,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const fine = tier !== 'low'
  const round = by(24, 56, 128)
  const small = by(8, 16, 32)
  const curve = by(3, 6, 20)

  const bodies: Body[] = []
  const body = (part: string, name: string, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, more: Partial<Piece> = {}) => {
      made.pieces.push({ geometry, surface, color, ...more })
      return geometry
    }
  }
  type Outline = readonly (readonly [number, number])[]
  /** A shape turned around y. */
  const lathe = (outline: Outline, segments = round) => {
    const points = outline.map(([radius, y]) => new Vector2(radius, y))
    // The outside is on the right of the line that is turned.
    if (ShapeUtils.area(points) < 0) points.reverse()
    return new LatheGeometry(points, segments)
  }
  /** The same, turned around z. */
  const latheZ = (outline: Outline, segments = round) => lathe(outline, segments).rotateX(PI / 2)
  /** A flat shape in the xy plane, made thick from `from` to `to` along z, with its edges taken off. */
  const plate = (shape: Shape | Shape[], from: number, to: number, bevel = 0) =>
    new ExtrudeGeometry(shape, {
      depth: to - from - 2 * bevel,
      curveSegments: curve,
      bevelEnabled: fine && bevel > 0,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelThickness: bevel,
      bevelSegments: by(1, 1, 2),
    }).translate(0, 0, from + (fine ? bevel : 0))
  /** The same, lying flat, from height `from` to `to`. */
  const layer = (shape: Shape, from: number, to: number, bevel = 0) =>
    plate(shape, from, to, bevel).rotateX(-PI / 2)
  const polygon = (points: Outline) => new Shape(points.map(([x, y]) => new Vector2(x, y)))
  const rounded = <T extends Path>(shape: T, w: number, h: number, r: number): T => {
    shape
      .moveTo(-w + r, -h)
      .lineTo(w - r, -h)
      .absarc(w - r, -h + r, r, -PI / 2, 0, false)
    shape.lineTo(w, h - r).absarc(w - r, h - r, r, 0, PI / 2, false)
    shape.lineTo(-w + r, h).absarc(-w + r, h - r, r, PI / 2, PI, false)
    shape.lineTo(-w, -h + r).absarc(-w + r, -h + r, r, PI, 1.5 * PI, false)
    return shape
  }
  const ring = (w: number, h: number, r: number, inner: readonly [number, number, number]) => {
    const shape = rounded(new Shape(), w, h, r)
    shape.holes.push(rounded(new Path(), ...inner))
    return shape
  }
  const circle = (radius: number, x = 0, y = 0) =>
    new Shape().absarc(x, y, radius, 0, 2 * PI, false) as Shape
  /** A hexagon bolt with a washer, its head pointing along +y. */
  const bolt = (
    add: ReturnType<typeof body>,
    x: number,
    y: number,
    z: number,
    along: 'y' | 'z' | 'x' = 'y',
  ) => {
    if (!fine) return
    for (const geometry of [
      new CylinderGeometry(0.0046, 0.0046, 0.001, 14).translate(0, 0.0005, 0),
      new CylinderGeometry(0.0034, 0.0036, 0.004, 6).translate(0, 0.003, 0),
    ]) {
      if (along === 'z') geometry.rotateX(PI / 2)
      if (along === 'x') geometry.rotateZ(-PI / 2)
      add(geometry.translate(x, y, z), 'machined', COLORS.steel)
    }
  }

  // --- Shell ---
  const barrel = body('barrel', 'barrel')
  // The cylinder with its fins is one closed solid, so its cut face is filled.
  const wall: [number, number][] = [
    [BORE + 0.0006, 0.082],
    [0.0525, 0.082],
  ]
  const fins = by(5, 10, 11)
  const pitch = (DECK - 0.082 - 0.012) / fins
  for (let i = 0; i < fins; i++) {
    const y = 0.09 + i * pitch
    if (fine) wall.push([0.054, y - 0.001], [0.056, y + 0.0006], [0.0835, y + 0.0014], [0.084, y + 0.0022])
    else wall.push([0.054, y], [0.084, y + 0.001])
    wall.push([0.084, y + 0.0036], [0.056, y + 0.0048], [0.054, y + 0.0062])
  }
  wall.push(
    [0.054, DECK - 0.004],
    [0.066, DECK - 0.003],
    [0.066, DECK],
    [BORE + 0.0006, DECK],
    [BORE + 0.0006, 0.082],
  )
  barrel(lathe(wall), 'cast', COLORS.cast)

  // The head. Its middle slice has the passages for gas and the space above the piston, drawn from the front.
  const head = body('head', 'head')
  const [top, wide, deep] = [0.274, 0.07, 0.066]
  const [low, high] = [PORT_Y - 0.0115, PORT_Y + 0.0115]
  const seat = [VALVE.x - VALVE.radius + 0.0012, VALVE.x + VALVE.radius - 0.0012] as const
  /** The floor of a passage, from the seat of its valve to the side of the head. */
  const under = (side: number) => {
    const shape = new Shape()
    shape.moveTo(side * wide, VALVE.y)
    shape.lineTo(side * seat[1], VALVE.y)
    shape.quadraticCurveTo(side * (seat[1] + 0.001), low, side * (seat[1] + 0.013), low)
    shape.lineTo(side * wide, low)
    return shape.closePath() as Shape
  }
  const middle = new Shape()
  middle.moveTo(-wide, high)
  middle.lineTo(-0.034, high)
  middle.quadraticCurveTo(-seat[0], high, -seat[0], VALVE.y)
  middle.lineTo(seat[0], VALVE.y)
  middle.quadraticCurveTo(seat[0], high, 0.034, high)
  middle.lineTo(wide, high).lineTo(wide, top).lineTo(-wide, top).closePath()
  // Wider than a valve, so that its disc has room
  const slice = 0.0128
  // The solids stand a hair apart, so that no two faces lie in the same place.
  const gap = 0.0002
  for (const shape of [under(-1), under(1), middle])
    head(plate(shape, gap - slice, slice - gap), 'cast', COLORS.cast)
  const block = polygon([
    [-wide, VALVE.y],
    [wide, VALVE.y],
    [wide, top],
    [-wide, top],
  ])
  head(plate(block, slice, deep), 'cast', COLORS.cast)
  head(plate(block, -deep, -slice), 'cast', COLORS.cast)
  // Below them lies the space above the piston, as wide as the cylinder.
  const floor = polygon([
    [-wide, -deep],
    [wide, -deep],
    [wide, deep],
    [-wide, deep],
  ])
  floor.holes.push(
    new Path(
      Array.from({ length: round }, (_, i) => {
        const a = (-i / round) * 2 * PI
        return new Vector2((BORE + 0.0006) * cos(a), (BORE + 0.0006) * sin(a))
      }),
    ),
  )
  head(layer(floor, DECK, VALVE.y - gap), 'cast', COLORS.cast)
  for (const y of fine ? [0.2222, 0.2675] : [0.2222])
    head(
      layer(ring(0.084, 0.078, 0.012, [wide - 0.0005, deep - 0.0005, 0.001]), y, y + 0.0032, 0.0008),
      'cast',
      COLORS.cast,
    )

  // The cover over the cams and springs: a tray upside down, with a hole for the spark plug
  const cover = body('cover', 'cover')
  const [coverW, coverD, coverTop] = [0.062, 0.05, 0.356]
  cover(
    layer(ring(coverW, coverD, 0.012, [coverW - 0.004, coverD - 0.004, 0.009]), top, coverTop - 0.004),
    'paint',
    COLORS.paint,
  )
  cover(
    layer(
      ring(coverW + 0.006, coverD + 0.006, 0.014, [coverW - 0.004, coverD - 0.004, 0.009]),
      top,
      top + 0.005,
      0.001,
    ),
    'paint',
    COLORS.paint,
  )
  const lid = rounded(new Shape(), coverW, coverD, 0.012)
  lid.holes.push(new Path().absarc(0, 0, 0.0125, 0, 2 * PI, false) as Path)
  cover(layer(lid, coverTop - 0.004, coverTop + 0.001, 0.0018), 'paint', COLORS.paint)
  if (fine)
    for (const x of [-0.044, -0.03, 0.03, 0.044])
      cover(
        layer(rounded(new Shape(), 0.0022, 0.036, 0.002), coverTop, coverTop + 0.003, 0.0008).translate(
          x,
          0,
          0,
        ),
        'paint',
        COLORS.paint,
      )
  for (const x of [-0.062, 0.062])
    for (const z of [-0.05, 0.05]) bolt(cover, x * 0.97, top + 0.005, z * 0.97)

  // A can around the crank, lying along z, with a neck up to the cylinder
  const crankcase = body('crankcase', 'crankcase')
  const [outer, bore, end] = [0.088, 0.0795, 0.045]
  crankcase(
    latheZ([
      [0, 0.062],
      [0.026, 0.062],
      [0.028, 0.057],
      [0.08, 0.056],
      [outer, 0.048],
      [outer, end],
      [bore, end],
      [0.079, 0.047],
      [0.022, 0.048],
      [0.018, 0.052],
      [0, 0.054],
    ]),
    'cast',
    COLORS.castDark,
  )
  crankcase(
    latheZ([
      [0.0135, -0.062],
      [0.026, -0.062],
      [0.028, -0.057],
      [0.08, -0.056],
      [outer, -0.048],
      [outer, -end],
      [bore, -end],
      [0.079, -0.047],
      [0.022, -0.048],
      [0.0135, -0.05],
      [0.0135, -0.062],
    ]),
    'cast',
    COLORS.castDark,
  )
  // Between its two ends the can is open at the top, where the rod and the piston come down.
  const opening = BORE + 0.004
  const arc = (radius: number): [number, number][] => {
    const from = PI / 2 + Math.asin(opening / radius)
    const turn = 2 * PI - 2 * Math.asin(opening / radius)
    return Array.from({ length: round + 1 }, (_, i) => {
      const a = from + (i / round) * turn
      return [radius * cos(a), radius * sin(a)]
    })
  }
  crankcase(
    plate(polygon([...arc(outer), ...arc(bore).reverse()]), 0.0002 - end, end - 0.0002),
    'cast',
    COLORS.castDark,
  )
  crankcase(
    lathe([
      [BORE + 0.004, 0.0705],
      [0.058, 0.066],
      [0.06, 0.072],
      [0.066, 0.076],
      [0.066, 0.082],
      [BORE + 0.004, 0.082],
      [BORE + 0.004, 0.0705],
    ]),
    'cast',
    COLORS.castDark,
  )
  for (const x of [-0.064, 0.064]) {
    crankcase(
      plate(
        polygon([
          [x - 0.026, -0.1],
          [x + 0.026, -0.1],
          [x + 0.026, -0.09],
          [x * 0.86 + 0.012, -0.058],
          [x * 0.86 - 0.012, -0.058],
          [x - 0.026, -0.09],
        ]),
        -0.045,
        0.045,
        0.0015,
      ),
      'cast',
      COLORS.castDark,
    )
    for (const z of [-0.034, 0.034]) bolt(crankcase, x * 1.24, -0.09, z)
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * 2 * PI
    bolt(crankcase, 0.07 * cos(a), 0.07 * sin(a), 0.0562, 'z')
  }

  // --- Turns the wheel ---
  const piston = body('piston', 'piston')
  const rings = [CROWN - 0.0065, CROWN - 0.0135, CROWN - 0.0205]
  const skirt: [number, number][] = [
    [0, CROWN],
    [BORE - 0.003, CROWN],
    [BORE - 0.0005, CROWN - 0.0015],
  ]
  for (const y of rings)
    if (fine)
      skirt.push(
        [BORE - 0.0005, y + 0.0016],
        [BORE - 0.0035, y + 0.0015],
        [BORE - 0.0035, y - 0.0015],
        [BORE - 0.0005, y - 0.0016],
      )
  skirt.push(
    [BORE - 0.0005, -0.03],
    [BORE - 0.004, -0.03],
    [BORE - 0.0045, 0.018],
    [BORE - 0.012, 0.036],
    [0, 0.037],
  )
  piston(lathe(skirt), 'machined', COLORS.piston)
  for (const y of rings)
    piston(
      fine
        ? lathe([
            [BORE - 0.003, y + 0.0011],
            [BORE + 0.0001, y + 0.0011],
            [BORE + 0.0001, y - 0.0011],
            [BORE - 0.003, y - 0.0011],
          ])
        : new CylinderGeometry(BORE, BORE, 0.0024, round, 1, true).translate(0, y, 0),
      'dark-steel',
      COLORS.dark,
    )
  piston(new CylinderGeometry(0.0062, 0.0062, 0.07, small).rotateX(PI / 2), 'machined', COLORS.steel)

  const rod = body('rod', 'rod')
  const eye = (radius: number, hole: number, y: number, thick: number) => {
    const shape = circle(radius, 0, y)
    shape.holes.push(new Path().absarc(0, y, hole, 0, 2 * PI, false) as Path)
    return plate(shape, -thick / 2, thick / 2, 0.0012)
  }
  rod(eye(0.0195, 0.0104, 0, 0.014), 'machined', COLORS.steel)
  rod(eye(0.0115, 0.0064, ROD, 0.014), 'machined', COLORS.steel)
  rod(
    plate(
      polygon([
        [-0.0085, 0.016],
        [0.0085, 0.016],
        [0.0062, ROD - 0.009],
        [-0.0062, ROD - 0.009],
      ]),
      -0.0022,
      0.0022,
    ),
    'machined',
    COLORS.steel,
  )
  for (const side of [-1, 1])
    rod(
      plate(
        polygon([
          [side * 0.0095, 0.0155],
          [side * 0.007, ROD - 0.0085],
          [side * 0.0045, ROD - 0.0085],
          [side * 0.006, 0.0155],
        ]),
        -0.0052,
        0.0052,
        0.0008,
      ),
      'machined',
      COLORS.steel,
    )
  for (const side of [-1, 1])
    if (fine)
      rod(
        new CylinderGeometry(0.0034, 0.0034, 0.026, 12).translate(side * 0.0168, 0, 0),
        'dark-steel',
        COLORS.dark,
      )

  const crankshaft = body('crankshaft', 'crankshaft')
  crankshaft(
    latheZ(
      [
        [0, 0.0],
        [0.0128, 0],
        [0.0128, 0.042],
        [0.0112, 0.0435],
        [0.0112, 0.086],
        [0.0085, 0.088],
        [0.0085, 0.116],
        [0, 0.116],
      ],
      small * 2,
    )
      .rotateY(PI)
      .translate(0, 0, -0.02),
    'machined',
    COLORS.steel,
  )
  // The arm with its counterweight, behind the rod
  const web = new Shape()
  web.absarc(0, CRANK, 0.0185, -0.35, PI + 0.35, false)
  web.quadraticCurveTo(-0.018, 0.008, -0.045, -0.02)
  web.absarc(0, 0, 0.066, PI + 0.42, 2 * PI - 0.42, false)
  web.quadraticCurveTo(0.018, 0.008, 0.0185 * cos(-0.35), CRANK + 0.0185 * sin(-0.35))
  crankshaft(plate(web, -0.026, -0.011, 0.0018), 'cast', COLORS.crank)
  crankshaft(
    new CylinderGeometry(0.0102, 0.0102, 0.026, small * 2).rotateX(PI / 2).translate(0, CRANK, 0),
    'machined',
    COLORS.steel,
  )
  /** A toothed wheel for the chain. */
  const sprocket = (radius: number, teeth: number) => {
    if (!fine) return plate(circle(radius), BACK - 0.0018, BACK + 0.0018)
    const shape = new Shape()
    for (let i = 0; i < teeth * 4; i++) {
      const a = ((i + 0.5) / (teeth * 4)) * 2 * PI
      const r = radius + [0.0022, 0.0022, -0.0012, -0.0012][i % 4]
      if (i) shape.lineTo(r * cos(a), r * sin(a))
      else shape.moveTo(r * cos(a), r * sin(a))
    }
    shape.closePath()
    return plate(shape, BACK - 0.0015, BACK + 0.0015, 0.0004)
  }

  const flywheel = body('flywheel', 'flywheel')
  flywheel(
    latheZ([
      [0.0088, -0.013],
      [0.024, -0.013],
      [0.028, -0.006],
      [0.078, -0.004],
      [0.082, -0.017],
      [0.099, -0.018],
      [0.101, -0.016],
      [0.101, 0.016],
      [0.099, 0.018],
      [0.082, 0.017],
      [0.078, 0.004],
      [0.028, 0.006],
      [0.024, 0.013],
      [0.0088, 0.013],
      [0.0088, -0.013],
    ]).translate(0, 0, FLYWHEEL),
    'paint',
    COLORS.crank,
  )
  // A mark on the rim, so the turning can be seen
  flywheel(new BoxGeometry(0.013, 0.0024, 0.0364).translate(0, 0.1005, FLYWHEEL), 'paint', COLORS.white)
  if (fine)
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 2 * PI
      flywheel(
        plate(circle(0.0105, 0.053 * cos(a), 0.053 * sin(a)), FLYWHEEL - 0.0065, FLYWHEEL + 0.0065, 0.001),
        'paint',
        0x3f5640,
      )
    }

  // --- Opens the valves ---
  const spring = { from: top + 0.0015, to: VALVE.top - 0.004 }
  for (const id of ['inlet-valve', 'exhaust-valve']) {
    const valve = body(id, id)
    const height = VALVE.top - VALVE.y
    valve(
      lathe(
        [
          [0, 0],
          [VALVE.radius, 0],
          [VALVE.radius, 0.0012],
          [VALVE.radius - 0.002, 0.003],
          [0.0042, 0.0085],
          [0.0028, 0.014],
          [0.0028, height - 0.004],
          [0.0085, height - 0.004],
          [0.0085, height - 0.001],
          [0.0032, height],
          [0, height + 0.0015],
        ],
        small * 2,
      ),
      'machined',
      id === 'inlet-valve' ? COLORS.steel : 0xc9b9a4,
    )
    const coils = body(id, `${id}-spring`)
    coils(
      new TubeGeometry(
        new Helix(0.0068, spring.to - spring.from, 6),
        by(34, 120, 260),
        by(0.0009, 0.0009, 0.0009),
        by(3, 6, 10),
      ),
      'dark-steel',
      COLORS.dark,
      { crease: 85 },
    )
  }

  for (const name of ['inlet-cam', 'exhaust-cam']) {
    const cam = body('cams', name)
    cam(
      new CylinderGeometry(0.0046, 0.0046, 0.124, small).rotateX(PI / 2).translate(0, 0, -0.034),
      'machined',
      COLORS.steel,
    )
    const lobe = new Shape()
    const points = by(24, 48, 96)
    for (let i = 0; i <= points; i++) {
      const a = (i / points) * 2 * PI
      const away = a > PI ? a - 2 * PI : a
      // The tip points down at angle 0, and its height is the lift of the valve.
      const r = 0.0085 + 0.008 * (Math.abs(away) < PI / 4 ? cos(2 * away) : 0)
      if (i) lobe.lineTo(r * sin(a), -r * cos(a))
      else lobe.moveTo(r * sin(a), -r * cos(a))
    }
    cam(plate(lobe, -0.006, 0.006, 0.0005), 'machined', COLORS.brass)
    cam(sprocket(2 * WHEEL, 28), 'dark-steel', COLORS.dark)
    // A mark, so the turning can be seen
    cam(
      new CylinderGeometry(0.003, 0.003, 0.0052, small).rotateX(PI / 2).translate(0, 0.0185, BACK),
      'dark-steel',
      COLORS.white,
    )
  }
  crankshaft(sprocket(WHEEL, 14), 'dark-steel', COLORS.dark)

  // The chain runs round the small wheel on the crank and both wheels on the cams.
  const loop = chainLoop()
  const links = Math.round(loop.getLength() / ((2 * PI * WHEEL) / 14) / by(3, 1, 1))
  const step = loop.getLength() / links
  const chain = body('chain', 'chain', {
    // Each link moves to the place of the next one, and starts again from there.
    morphs: [(point) => loop.shift(point, step)],
    laps: Math.round((4 * PI * WHEEL) / step),
  })
  for (let i = 0; i < links; i++) {
    const [at, along] = loop.place(i * step)
    const turn = Math.atan2(along.y, along.x)
    const put = (geometry: BufferGeometry, color: number, surface: Surface = 'machined') =>
      chain(geometry.rotateZ(turn).translate(at.x, at.y, at.z), surface, color)
    if (!fine) {
      put(new BoxGeometry(step * 0.72, 0.004, 0.005), COLORS.steel)
      continue
    }
    const link = new Shape()
    link.absarc(-step * 0.5, 0, 0.0021, PI / 2, 1.5 * PI, false)
    link.absarc(step * 0.5, 0, 0.0021, -PI / 2, PI / 2, false)
    link.closePath()
    const outer = i % 2 ? 0.0024 : 0.0033
    for (const side of [-1, 1]) {
      const plateAt = new ExtrudeGeometry(link, {
        depth: 0.0008,
        bevelEnabled: false,
        curveSegments: by(2, 2, 6),
      })
      put(plateAt.translate(0, 0, side * outer - 0.0004), i % 2 ? COLORS.steel : 0xaeb4b8)
    }
    put(
      new CylinderGeometry(0.0013, 0.0013, 0.0082, by(4, 4, 10))
        .rotateX(PI / 2)
        .translate(step * 0.5, 0, 0),
      COLORS.steel,
    )
  }

  // --- Spark, fuel and gas ---
  const plug = body('spark-plug', 'spark-plug')
  plug(
    lathe(
      [
        [0.0032, 0.229],
        [0.0036, 0.236],
        [0.0046, 0.262],
        [0.0046, 0.293],
        [0.0072, 0.297],
        [0.0068, 0.302],
        ...(fine
          ? ([0, 1, 2, 3].flatMap((i) => [
              [0.0064, 0.306 + i * 0.008],
              [0.0056, 0.308 + i * 0.008],
              [0.0056, 0.31 + i * 0.008],
              [0.0063, 0.312 + i * 0.008],
            ]) as [number, number][])
          : []),
        [0.005, 0.356],
        [0.0032, 0.358],
        [0, 0.358],
      ],
      small * 2,
    ),
    'ceramic',
    COLORS.white,
  )
  plug(
    lathe(
      [
        [0.0038, 0.2315],
        [0.0062, 0.232],
        [0.0062, 0.272],
        [0.009, 0.273],
        [0.009, 0.275],
      ],
      small * 2,
    ),
    'machined',
    COLORS.steel,
  )
  plug(new CylinderGeometry(0.0098, 0.0098, 0.009, 6).translate(0, 0.281, 0), 'machined', COLORS.steel)
  plug(new CylinderGeometry(0.0034, 0.0034, 0.012, small).translate(0, 0.363, 0), 'machined', COLORS.steel)
  plug(new CylinderGeometry(0.0011, 0.0011, 0.006, small).translate(0, 0.2272, 0), 'machined', COLORS.steel)
  plug(
    plate(
      polygon([
        [-0.0055, 0.232],
        [-0.0055, 0.2215],
        [0.001, 0.2215],
        [0.001, 0.223],
        [-0.004, 0.223],
        [-0.004, 0.232],
      ]),
      -0.0012,
      0.0012,
    ),
    'machined',
    COLORS.steel,
  )
  body('spark-plug', 'spark', { unshaded: true })(
    new CylinderGeometry(0.0009, 0.0009, 0.0016, 8),
    'spark',
    0xfff1c4,
  )

  const carburettor = body('carburettor', 'carburettor')
  const across = (outline: Outline, segments = round / 2) =>
    lathe(outline, segments)
      .rotateZ(PI / 2)
      .translate(0, PORT_Y, 0)
  // Along the pipe, distances are measured to the left of the engine.
  carburettor(
    across([
      [0.0105, 0.07],
      [0.02, 0.07],
      [0.02, 0.0745],
      [0.0145, 0.0765],
      [0.0135, 0.1],
      [0.0105, 0.1],
      [0.0105, 0.07],
    ]),
    'cast',
    COLORS.cast,
  )
  carburettor(
    across([
      [0.0105, 0.1],
      [0.0185, 0.101],
      [0.0195, 0.104],
      [0.0195, 0.142],
      [0.0185, 0.146],
      [0.0105, 0.147],
    ]),
    'cast',
    COLORS.castDark,
  )
  carburettor(
    lathe(
      [
        [0, 0.288],
        [0.0125, 0.288],
        [0.0145, 0.286],
        [0.0145, 0.262],
        [0.0135, 0.25],
      ],
      small * 2,
    ).translate(-0.123, 0, 0),
    'cast',
    COLORS.castDark,
  )
  carburettor(
    lathe(
      [
        [0.018, 0.236],
        [0.0185, 0.228],
        [0.0165, 0.205],
        [0.012, 0.2],
        [0.004, 0.199],
        [0.004, 0.194],
        [0, 0.194],
      ],
      small * 2,
    ).translate(-0.123, 0, 0),
    'brass',
    COLORS.brass,
  )
  const folds = by(1, 9, 14)
  const filter: [number, number][] = [
    [0.0105, 0.147],
    [0.03, 0.147],
    [0.033, 0.149],
  ]
  for (let i = 0; i < folds; i++)
    if (fine)
      filter.push([0.033, 0.151 + (i * 0.036) / folds], [0.0305, 0.151 + ((i + 0.5) * 0.036) / folds])
  filter.push([0.033, 0.188], [0.03, 0.191], [0, 0.192])
  carburettor(across(filter, round), 'rubber', COLORS.filter)
  for (const z of [-0.015, 0.015]) bolt(carburettor, -0.0745, PORT_Y, z, 'x')

  const exhaust = body('exhaust-pipe', 'exhaust-pipe')
  const bend = new CatmullRomCurve3(
    [
      [0.07, PORT_Y],
      [0.092, PORT_Y],
      [0.125, 0.238],
      [0.144, 0.2],
      [0.146, 0.12],
      [0.146, 0],
      [0.146, -0.055],
    ].map(([x, y]) => new Vector3(x, y, 0)),
  )
  // One wall outside and one inside, so the end of the pipe is open.
  exhaust(new TubeGeometry(bend, by(12, 48, 90), 0.0125, by(10, 28, 48)), 'dark-steel', COLORS.heat)
  const inner = new TubeGeometry(bend, by(6, 16, 24), 0.0108, by(10, 16, 24))
  inner.setIndex([...inner.index!.array].reverse())
  exhaust(inner, 'dark-steel', 0x3a322c)
  exhaust(
    across([
      [0.0108, 0],
      [0.021, 0],
      [0.021, 0.005],
      [0.0125, 0.0055],
    ])
      .rotateY(PI)
      .translate(0.07, 0, 0),
    'dark-steel',
    COLORS.heat,
  )
  exhaust(
    new TorusGeometry(0.01165, 0.0009, by(4, 6, 6), by(10, 28, 48))
      .rotateX(PI / 2)
      .translate(0.146, -0.055, 0),
    'dark-steel',
    COLORS.heat,
  )
  for (const z of [-0.0165, 0.0165]) bolt(exhaust, 0.0755, PORT_Y, z, 'x')

  // The gas fills the space between the piston and the head. Each color is a body of its own, and only one shows.
  for (const [name, color] of [
    ['fresh', COLORS.fresh],
    ['burning', COLORS.burning],
    ['burnt', COLORS.burnt],
  ] as const)
    body('mixture', name, { unshaded: true })(
      new CylinderGeometry(BORE - 0.0008, BORE - 0.0008, 1, round / 2).translate(0, 0.5, 0),
      name === 'burning' ? 'flame' : 'gas',
      color,
    )

  const pool = new Shape()
  pool.absarc(0, 0, 0.0788, PI + 0.72, 2 * PI - 0.72, false)
  pool.closePath()
  body('oil', 'oil', { unshaded: true })(plate(pool, -0.0435, 0.0435), 'oil', COLORS.oil)

  const turned = (angle: number) => new Quaternion().setFromAxisAngle(FRONT, angle)
  const pose = (phase: number): Record<string, Pose> => {
    const now = motion(phase)
    const crown = now.pin + CROWN
    const gone = new Vector3(1e-5, 1e-5, 1e-5)
    const room = new Vector3(1, VALVE.y - 0.0025 - crown, 1)
    const gas = (kind: number) => ({
      position: new Vector3(0, crown, 0),
      scale: now.gas === kind ? room : gone,
    })
    const wheel = turned(-now.crank)
    const pressed = (lift: number) => (spring.to - lift - spring.from) / (spring.to - spring.from)
    const coil = (side: number, lift: number) => ({
      position: new Vector3(side * VALVE.x, spring.from, 0),
      scale: new Vector3(1, pressed(lift), 1),
    })
    return {
      crankshaft: { rotation: wheel },
      flywheel: { rotation: wheel },
      rod: {
        position: new Vector3(CRANK * sin(now.crank), CRANK * cos(now.crank), 0),
        rotation: turned(now.lean),
      },
      piston: { position: new Vector3(0, now.pin, 0) },
      'inlet-valve': { position: new Vector3(-VALVE.x, VALVE.y - now.inlet, 0) },
      'exhaust-valve': { position: new Vector3(VALVE.x, VALVE.y - now.exhaust, 0) },
      'inlet-valve-spring': coil(-1, now.inlet),
      'exhaust-valve-spring': coil(1, now.exhaust),
      // The tip of the inlet cam points down halfway through the first stroke, that of the exhaust cam in the last.
      'inlet-cam': { position: new Vector3(-VALVE.x, CAM_Y, 0), rotation: turned(PI / 4 - now.cam) },
      'exhaust-cam': { position: new Vector3(VALVE.x, CAM_Y, 0), rotation: turned((7 * PI) / 4 - now.cam) },
      fresh: gas(0),
      burning: gas(1),
      burnt: gas(2),
      spark: {
        position: new Vector3(0, 0.2235, 0),
        scale: now.spark ? new Vector3(1, 1, 1).multiplyScalar(now.spark * 3) : gone,
      },
    }
  }
  return { bodies, pose, frames: by(48, 144, 144), jumps: [0.5, 0.75] }
}

class Helix extends Curve<Vector3> {
  readonly #radius: number
  readonly #height: number
  readonly #turns: number
  constructor(radius: number, height: number, turns: number) {
    super()
    this.#radius = radius
    this.#height = height
    this.#turns = turns
  }
  override getPoint(t: number, target = new Vector3()): Vector3 {
    const a = t * this.#turns * 2 * PI
    return target.set(this.#radius * cos(a), t * this.#height, this.#radius * sin(a))
  }
}

/** The line of the chain: round the outside of the three wheels, clockwise from the front. */
function chainLoop() {
  const wheels = [
    { x: 0, y: 0, r: WHEEL },
    { x: -VALVE.x, y: CAM_Y, r: 2 * WHEEL },
    { x: VALVE.x, y: CAM_Y, r: 2 * WHEEL },
  ]
  // The direction from which each straight run leaves its wheel and meets the next
  const angles = wheels.map((from, i) => {
    const to = wheels[(i + 1) % 3]
    const along = Math.atan2(to.y - from.y, to.x - from.x)
    return along + Math.acos((from.r - to.r) / Math.hypot(to.x - from.x, to.y - from.y))
  })
  type Run = { length: number; at(s: number): [Vector3, Vector3]; find(point: Vector3): number }
  const runs: Run[] = []
  wheels.forEach(({ x, y, r }, i) => {
    const [from, to] = [angles[(i + 2) % 3], angles[i]]
    const turn = (((from - to) % (2 * PI)) + 2 * PI) % (2 * PI)
    const place = (a: number) => new Vector3(x + r * cos(a), y + r * sin(a), BACK)
    runs.push({
      length: turn * r,
      at: (s) => [place(from - s / r), new Vector3(sin(from - s / r), -cos(from - s / r), 0)],
      find: (point) =>
        ((((from - Math.atan2(point.y - y, point.x - x)) % (2 * PI)) + 2 * PI) % (2 * PI)) * r,
    })
    const start = place(to)
    const next = wheels[(i + 1) % 3]
    const end = new Vector3(next.x + next.r * cos(to), next.y + next.r * sin(to), BACK)
    const way = end.clone().sub(start).normalize()
    runs.push({
      length: end.distanceTo(start),
      at: (s) => [start.clone().addScaledVector(way, s), way],
      find: (point) => point.clone().sub(start).dot(way),
    })
  })
  const length = runs.reduce((sum, run) => sum + run.length, 0)
  const place = (s: number): [Vector3, Vector3] => {
    let left = ((s % length) + length) % length
    for (const run of runs) {
      if (left <= run.length) return run.at(left)
      left -= run.length
    }
    return runs[0].at(0)
  }
  return {
    getLength: () => length,
    place,
    /** Where a point beside the chain is when the chain has moved on by `step`. */
    shift(point: Vector3, step: number): Vector3 {
      let [best, s, before] = [Infinity, 0, 0]
      for (const run of runs) {
        const here = Math.min(Math.max(run.find(point), 0), run.length)
        const [at] = run.at(here)
        const distance = Math.hypot(at.x - point.x, at.y - point.y)
        if (distance < best) [best, s] = [distance, before + here]
        before += run.length
      }
      const [from, way] = place(s)
      const [to, on] = place(s + step)
      const [dx, dy] = [point.x - from.x, point.y - from.y]
      const [ahead, aside] = [dx * way.x + dy * way.y, dy * way.x - dx * way.y]
      return new Vector3(to.x + ahead * on.x - aside * on.y, to.y + ahead * on.y + aside * on.x, point.z)
    },
  }
}
