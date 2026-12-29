// An interferometer for single photons under a dark cover. The light runs level, 34 mm above the table. The cut takes away
// the front half of the cover, where z is above 0. How the light moves is in photon-interferometer-motion.ts.
import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import {
  HEIGHT,
  lampAt,
  lightAt,
  LOWER,
  PLACES,
  plateAt,
  RUNS,
  TURN,
  UPPER,
  type Point,
} from './photon-interferometer-motion.ts'

const { PI } = Math

const COLORS = {
  cover: 0x4b5157,
  table: 0xaab0b5,
  hole: 0x3c4146,
  post: 0x8e959b,
  mount: 0x33383e,
  screw: 0xd9a93f,
  glass: 0xbfe0f2,
  coat: 0x6f9fd0,
  mirror: 0xe6ebef,
  plate: 0x9fd8c4,
  source: 0x7a3b36,
  detector: 0x2d4a73,
  path: 0xe59a8c,
  photon: 0xd8332b,
  half: 0xf07a5e,
  lampOff: 0x6a6f55,
  lampOn: 0xffd23c,
  counter: 0xd9dcdf,
  screen: 0x1f2b33,
  cable: 0x24282c,
}

/** The cover from inside to outside: half the width and depth, the wall and the height. */
const COVER = { x: 0.118, z: 0.101, wall: 0.002, top: 0.07 }

export function build(tier: Tier): StudySource {
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const thin = by(8, 20, 36)
  const bodies: Body[] = []
  const body = (part: string, name = part) => {
    const made: Body = { part, name, pieces: [] }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number) =>
      void made.pieces.push({ geometry, surface, color })
  }
  type Add = ReturnType<typeof body>
  const box = (wide: number, high: number, deep: number, x = 0, y = 0, z = 0) =>
    new BoxGeometry(wide, high, deep).translate(x, y, z)
  const post = (radius: number, from: number, to: number, x = 0, z = 0, sides = thin) =>
    new CylinderGeometry(radius, radius, to - from, sides).translate(x, (from + to) / 2, z)
  /** A lying cylinder along x or z, around the height of the light. */
  const lying = (radius: number, long: number, axis: 'x' | 'z', x: number, z: number, y = HEIGHT) => {
    const made = new CylinderGeometry(radius, radius, long, thin)
    if (axis === 'x') made.rotateZ(PI / 2)
    else made.rotateX(PI / 2)
    return made.translate(x, y, z)
  }
  /** A ring that lies around an axis, `long` deep. */
  const ring = (outer: number, inner: number, long: number) => {
    const shape = new Shape().absarc(0, 0, outer, 0, 2 * PI, false)
    shape.holes.push(new Path().absarc(0, 0, inner, 0, 2 * PI, true))
    return new ExtrudeGeometry(shape, {
      depth: long,
      bevelEnabled: false,
      curveSegments: by(10, 24, 40),
    }).translate(0, 0, -long / 2)
  }

  // --- The table ---
  const table = body('table')
  table(box(0.316, 0.012, 0.232, 0.023, -0.006, 0), 'machined', COLORS.table)
  const step = by(0.05, 0.025, 0.0125)
  for (let x = -0.125; x <= 0.176; x += step)
    for (const z of [-0.11, 0.11])
      table(post(0.0016, -0.0002, 0.0002, x, z, by(5, 8, 12)), 'dark-steel', COLORS.hole)

  // --- The dark cover: four walls and a lid ---
  const cover = body('cover')
  {
    const { x, z, wall, top } = COVER
    const outline = new Shape()
      .moveTo(-x - wall, -z - wall)
      .lineTo(x + wall, -z - wall)
      .lineTo(x + wall, z + wall)
      .lineTo(-x - wall, z + wall)
      .closePath()
    outline.holes.push(new Path().moveTo(-x, -z).lineTo(-x, z).lineTo(x, z).lineTo(x, -z).closePath())
    cover(
      new ExtrudeGeometry(outline, { depth: top - 0.0004, bevelEnabled: false })
        .rotateX(-PI / 2)
        .translate(0, 0.0003, 0),
      'paint',
      COLORS.cover,
    )
    cover(box(2 * x + 0.01, 0.003, 2 * z + 0.01, 0, top + 0.0017, 0), 'paint', COLORS.cover)
  }

  /** A post on a foot that holds something at the height of the light. */
  const stand = (add: Add, { x, z }: Point, to: number) => {
    add(post(0.0085, 0.0003, 0.0035, x, z), 'dark-steel', COLORS.mount)
    add(post(0.0042, 0.0035, to, x, z), 'machined', COLORS.post)
  }

  // --- The source ---
  const source = body('source')
  stand(source, { x: -0.094, z: PLACES.source.z }, HEIGHT - 0.011)
  source(box(0.034, 0.022, 0.024, -0.096, HEIGHT, PLACES.source.z), 'paint', COLORS.source)
  source(lying(0.0052, 0.007, 'x', -0.0756, PLACES.source.z), 'machined', COLORS.post)

  // --- Two splitters: cubes of glass with a thin half mirror from corner to corner ---
  const side = 0.017
  for (const [part, at] of [
    ['first-splitter', PLACES.first],
    ['second-splitter', PLACES.second],
  ] as const) {
    const add = body(part)
    stand(add, at, HEIGHT - side / 2 - 0.003)
    add(box(0.022, 0.003, 0.022, at.x, HEIGHT - side / 2 - 0.0015, at.z), 'dark-steel', COLORS.mount)
    // Two prisms with the layer between them, so that the layer can be seen
    for (const turn of [0, PI]) {
      const half = side / 2
      const prism = new Shape()
        .moveTo(-half + 0.0006, -half)
        .lineTo(half, -half)
        .lineTo(half, half - 0.0006)
        .closePath()
      add(
        new ExtrudeGeometry(prism, { depth: side, bevelEnabled: false })
          .rotateX(-PI / 2)
          .translate(0, -side / 2, 0)
          .rotateY(turn)
          .translate(at.x, HEIGHT, at.z),
        'glass',
        COLORS.glass,
      )
    }
    add(
      box(side * 1.38, side + 0.0014, 0.0005)
        .rotateY(PI / 4)
        .translate(at.x, HEIGHT, at.z),
      'glass',
      COLORS.coat,
    )
  }

  // --- Two mirrors, each on the outside of its corner ---
  for (const [part, at, sign] of [
    ['upper-mirror', PLACES.upperMirror, -1],
    ['lower-mirror', PLACES.lowerMirror, 1],
  ] as const) {
    const add = body(part)
    // The face of the mirror goes through the corner of the path. `back` points away from the light.
    const place = (geometry: BufferGeometry) =>
      geometry.rotateY((sign < 0 ? -3 : 1) * (PI / 4)).translate(at.x, HEIGHT, at.z)
    add(place(lying(0.0105, 0.004, 'z', 0, 0.002, 0)), 'machined', COLORS.mirror)
    add(place(ring(0.0128, 0.0107, 0.005).translate(0, 0, 0.0025)), 'dark-steel', COLORS.mount)
    add(place(box(0.026, 0.026, 0.004, 0, 0, 0.0072)), 'dark-steel', COLORS.mount)
    for (const [x, y] of [
      [0.009, 0.009],
      [-0.009, -0.009],
    ] as const) {
      add(place(lying(0.0014, 0.01, 'z', x, 0.014, y)), 'machined', COLORS.post)
      add(place(lying(0.0032, 0.004, 'z', x, 0.019, y)), 'brass', COLORS.screw)
    }
    const foot = 0.0072 * Math.SQRT1_2
    stand(add, { x: at.x + sign * foot, z: at.z + sign * foot }, HEIGHT - 0.013)
  }

  // --- The glass plate in the upper path ---
  const holder = body('phase-plate', 'plate-foot')
  stand(holder, PLACES.plate, HEIGHT - 0.0155)
  holder(
    post(0.0075, HEIGHT - 0.0155, HEIGHT - 0.0135, PLACES.plate.x, PLACES.plate.z),
    'brass',
    COLORS.screw,
  )
  const plate = body('phase-plate', 'plate')
  plate(box(0.0032, 0.022, 0.022), 'glass', COLORS.plate)
  plate(box(0.0052, 0.002, 0.024, 0, -0.0122, 0), 'dark-steel', COLORS.mount)
  for (const z of [-0.0118, 0.0118]) plate(box(0.0052, 0.0225, 0.0012, 0, 0, z), 'dark-steel', COLORS.mount)

  // --- Detectors, their lamps, and the counter ---
  const cable = (add: Add, points: readonly (readonly [number, number, number])[]) =>
    add(
      new TubeGeometry(
        new CatmullRomCurve3(
          points.map(([x, y, z]) => new Vector3(x, y, z)),
          false,
          'centripetal',
        ),
        by(12, 40, 70),
        0.0014,
        by(5, 10, 14),
      ),
      'paint',
      COLORS.cable,
    )
  const lamps: Record<'one' | 'two', Vector3> = {
    one: new Vector3(0.092, HEIGHT + 0.0135, PLACES.one.z),
    two: new Vector3(PLACES.two.x, HEIGHT + 0.0135, -0.0895),
  }
  const lamp = () => new SphereGeometry(0.0042, by(8, 18, 26), by(6, 12, 18))
  const counter = body('counter')
  for (const [part, key] of [
    ['detector-1', 'one'],
    ['detector-2', 'two'],
  ] as const) {
    const add = body(part)
    const along = key === 'one'
    const at = along ? { x: 0.092, z: PLACES.one.z } : { x: PLACES.two.x, z: -0.0895 }
    stand(add, at, HEIGHT - 0.0115)
    add(
      box(along ? 0.022 : 0.026, 0.023, along ? 0.026 : 0.014, at.x, HEIGHT, at.z),
      'paint',
      COLORS.detector,
    )
    const tip = along ? { x: at.x - 0.0135, z: at.z } : { x: at.x, z: at.z + 0.0095 }
    add(lying(0.0062, 0.005, along ? 'x' : 'z', tip.x, tip.z), 'machined', COLORS.post)
    add(
      lamp()
        .scale(0.9, 0.9, 0.9)
        .translate(...lamps[key].toArray()),
      'plastic',
      COLORS.lampOff,
    )
    const lit = body(part, `lamp-${key}`)
    lit(lamp().scale(1.25, 1.25, 1.25), 'plastic', COLORS.lampOn)
  }
  // The cables pass under the wall of the cover and lie on the table.
  cable(counter, [
    [0.102, HEIGHT - 0.006, -0.044],
    [0.109, 0.018, -0.044],
    [0.114, 0.0035, -0.042],
    [0.123, 0.0018, -0.036],
    [0.13, 0.004, -0.032],
    [0.136, 0.012, -0.03],
  ])
  cable(counter, [
    [0.054, HEIGHT - 0.004, -0.0895],
    [0.064, 0.018, -0.0905],
    [0.075, 0.0022, -0.091],
    [0.104, 0.0018, -0.082],
    [0.123, 0.0018, -0.062],
    [0.13, 0.004, -0.054],
    [0.136, 0.012, -0.05],
  ])
  counter(box(0.042, 0.046, 0.076, 0.153, 0.0233, -0.028), 'paint', COLORS.counter)
  // Two windows for the two counts, toward the learner
  for (const x of [0.1435, 0.1625])
    counter(box(0.016, 0.012, 0.0008, x, 0.032, 0.0103), 'paint', COLORS.screen)
  for (const x of [0.1435, 0.1625])
    counter(lying(0.0028, 0.003, 'z', x, 0.012, 0.0143), 'brass', COLORS.screw)

  // --- The way of the light, drawn as thin lines ---
  const paths = body('paths')
  const line = (a: Point, b: Point) => {
    const long = Math.hypot(b.x - a.x, b.z - a.z)
    const axis = Math.abs(b.x - a.x) > Math.abs(b.z - a.z) ? 'x' : 'z'
    paths(lying(0.0008, long, axis, (a.x + b.x) / 2, (a.z + b.z) / 2), 'paint', COLORS.path)
  }
  line(PLACES.source, PLACES.first)
  for (const way of [UPPER, LOWER]) way.slice(1).forEach((to, i) => line(way[i]!, to))
  line(PLACES.second, PLACES.one)
  line(PLACES.second, PLACES.two)

  // --- The photon: one ball, or a pale half ball on each path ---
  const ball = (radius: number) => new SphereGeometry(radius, by(10, 20, 30), by(8, 14, 22))
  body('photon', 'whole')(ball(0.0056), 'paint', COLORS.photon)
  body('photon', 'upper')(ball(0.0042), 'paint', COLORS.half)
  body('photon', 'lower')(ball(0.0042), 'paint', COLORS.half)

  const nowhere = new Vector3(1e-5, 1e-5, 1e-5)
  const one = new Vector3(1, 1, 1)
  const at = (place: Point | null): Pose => ({
    position: new Vector3(place?.x ?? PLACES.source.x, HEIGHT, place?.z ?? PLACES.source.z),
    rotation: new Quaternion(),
    scale: place ? one : nowhere,
  })
  const up = new Vector3(0, 1, 0)
  const pose = (phase: number): Record<string, Pose> => {
    const light = lightAt(phase)
    const lit = lampAt(phase)
    return {
      whole: at(light.whole),
      upper: at(light.upper),
      lower: at(light.lower),
      plate: {
        position: new Vector3(PLACES.plate.x, HEIGHT, PLACES.plate.z),
        rotation: new Quaternion().setFromAxisAngle(up, plateAt(phase)),
        scale: one,
      },
      'lamp-one': { position: lamps.one, rotation: new Quaternion(), scale: lit === 'one' ? one : nowhere },
      'lamp-two': { position: lamps.two, rotation: new Quaternion(), scale: lit === 'two' ? one : nowhere },
    }
  }
  return {
    bodies,
    pose,
    frames: 200,
    jumps: [
      ...RUNS.flatMap(({ leaves, parts, meets, clicks, ends }) => [leaves, parts, meets, clicks, ends]),
      TURN.from,
    ],
  }
}
