// The vessel of a pressurized water reactor, about 1:26, built from its measurements. Its axis is y. Cool water comes
// in on the left and hot water leaves on the right. The cut takes away the front half, where z is above 0, and runs
// through the middle of a row of fuel bundles. How the neutrons and the water move is in reactor-vessel-motion.ts.
import {
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Quaternion,
  Shape,
  ShapeUtils,
  SphereGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import {
  BARREL,
  COOL,
  CORE,
  DROPS,
  dropAt,
  HOT,
  NEUTRONS,
  neutronAt,
  pieceAt,
  PIPE,
  PITCH,
  RODS,
  SPLITS,
  VESSEL,
  wholeAt,
} from './reactor-vessel-motion.ts'

const { PI, asin, cos, hypot, sin, sqrt } = Math
const WALL = 0.0085
const OUT = VESSEL + WALL
const FLOOR = -0.105
const BORE = 0.0125
const BAND = { from: PIPE.y - 0.0155, to: PIPE.y + 0.0155 }
const TOP = 0.128
/** The particles float just in front of the cut. */
const FRONT = 0.009

const COLORS = {
  steel: 0xa9afb3,
  lid: 0x8f979c,
  inner: 0xc9ced1,
  dark: 0x596066,
  fuel: 0xc79a3a,
  grid: 0x8c7440,
  rod: 0x3c4750,
  proton: 0xd1495b,
  neutron: 0xe9ecef,
  cool: 0x2f7fd0,
  hot: 0xe0592a,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const fine = tier !== 'low'
  const round = by(18, 64, 120)

  const bodies: Body[] = []
  const body = (part: string, name: string) => {
    const made: Body = { part, name, pieces: [] }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number) =>
      void made.pieces.push({ geometry, surface, color })
  }
  /** A closed outline of [radius, y], turned around y. */
  const turned = (outline: readonly (readonly [number, number])[]) => {
    const points = outline.map(([radius, y]) => new Vector2(radius, y))
    if (ShapeUtils.area(points) < 0) points.reverse()
    return new LatheGeometry([...points, points[0]!.clone()], round)
  }
  /** Points on a bowl of this radius from its lowest point to its rim, or the other way for a dome. */
  const bowl = (radius: number, height: number, y: number, side: 1 | -1): [number, number][] =>
    Array.from({ length: by(5, 14, 24) + 1 }, (_, i, { length } = { length: by(5, 14, 24) + 1 }) => {
      const a = (i / (length - 1)) * (PI / 2)
      return [Math.max(radius * sin(a), 0), y + side * height * cos(a)]
    })
  /** A ring between two radii with gaps for the pipes on the given sides. */
  const ring = (
    inner: number,
    outer: number,
    gaps: readonly (1 | -1)[],
    add: (g: BufferGeometry) => void,
  ) => {
    const open = asin((BORE + 0.0005) / inner)
    const arcs: [number, number][] =
      gaps.length === 2
        ? [
            [open, PI - open],
            [PI + open, 2 * PI - open],
          ]
        : [[open, 2 * PI - open]]
    for (const [from, to] of arcs) {
      const shape = new Shape()
      shape.absarc(0, 0, outer, from, to, false)
      shape.absarc(0, 0, inner, to, from, true)
      shape.closePath()
      add(
        new ExtrudeGeometry(shape, {
          depth: BAND.to - BAND.from,
          bevelEnabled: false,
          curveSegments: by(12, 32, 60),
        })
          .rotateX(-PI / 2)
          .translate(0, BAND.from, 0),
      )
    }
  }
  /** A pipe along x. */
  const pipe = (from: number, to: number, outer: number) =>
    new LatheGeometry(
      [
        new Vector2(BORE, from),
        new Vector2(outer, from),
        new Vector2(outer, to),
        new Vector2(BORE, to),
        new Vector2(BORE, from),
      ],
      by(16, 32, 64),
    )
      .rotateZ(-PI / 2)
      .translate(0, PIPE.y, 0)

  // --- Shell ---
  const vessel = body('vessel', 'vessel')
  vessel(
    turned([
      ...bowl(VESSEL, VESSEL, FLOOR, -1),
      [VESSEL, BAND.from - 0.0002],
      [OUT, BAND.from - 0.0002],
      ...bowl(OUT, OUT, FLOOR, -1).reverse(),
    ]),
    'machined',
    COLORS.steel,
  )
  ring(VESSEL, OUT + 0.002, [1, -1], (geometry) => vessel(geometry, 'machined', COLORS.steel))
  vessel(
    turned([
      [VESSEL, BAND.to + 0.0002],
      [OUT, BAND.to + 0.0002],
      [OUT, TOP - 0.014],
      [OUT + 0.012, TOP - 0.012],
      [OUT + 0.012, TOP],
      [VESSEL, TOP],
    ]),
    'machined',
    COLORS.steel,
  )
  for (const side of [-1, 1]) {
    const [a, b] = [side * (OUT - 0.001), side * PIPE.end]
    vessel(pipe(Math.min(a, b), Math.max(a, b), BORE + 0.005), 'machined', COLORS.steel)
  }
  const lid = body('lid', 'lid')
  const dome = TOP + 0.013
  lid(
    turned([
      [VESSEL, TOP + 0.0004],
      [OUT + 0.012, TOP + 0.0004],
      [OUT + 0.012, dome],
      [OUT, dome],
      ...bowl(OUT, 0.046, dome, 1).reverse().slice(1),
      ...bowl(VESSEL, 0.0375, dome, 1),
    ]),
    'dark-steel',
    COLORS.lid,
  )
  const bolts = by(8, 24, 36)
  for (let i = 0; i < bolts; i++) {
    const a = ((i + 0.5) / bolts) * 2 * PI
    lid(
      new CylinderGeometry(0.0032, 0.0032, 0.008, fine ? 6 : 4).translate(
        (OUT + 0.0065) * cos(a),
        dome + 0.0044,
        (OUT + 0.0065) * sin(a),
      ),
      'dark-steel',
      COLORS.dark,
    )
  }

  const thin = 0.0022
  const barrel = body('barrel', 'barrel')
  const lower = CORE.from - 0.008
  barrel(
    turned([
      [BARREL - thin, lower],
      [BARREL, lower],
      [BARREL, BAND.from - 0.0002],
      [BARREL - thin, BAND.from - 0.0002],
    ]),
    'machined',
    COLORS.inner,
  )
  ring(BARREL - thin, BARREL, [1], (geometry) => barrel(geometry, 'machined', COLORS.inner))
  barrel(
    turned([
      [BARREL - thin, BAND.to + 0.0002],
      [BARREL, BAND.to + 0.0002],
      [BARREL, TOP - 0.006],
      [VESSEL - 0.0004, TOP - 0.005],
      [VESSEL - 0.0004, TOP - 0.001],
      [BARREL - thin, TOP - 0.001],
    ]),
    'machined',
    COLORS.inner,
  )
  // The sleeve that leads the hot water through the gap to the pipe on the right
  barrel(pipe(BARREL - 0.0005, VESSEL + 0.003, BORE + 0.0004 + thin / 2), 'machined', COLORS.inner)

  // --- Inside ---
  // Bundles of fuel rods, one row with its middle in the cut
  const places: [number, number][] = []
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) if (hypot(i, j) < 3.3) places.push([i * PITCH, j * PITCH])
  const fuel = body('fuel', 'fuel')
  const apart = 0.0051
  const slots = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j): [number, number] => [i * apart, j * apart]))
  for (const [x, z] of places) {
    for (const [dx, dz] of slots) {
      if (!fine && dx && dz) continue
      fuel(
        new CylinderGeometry(0.0018, 0.0018, CORE.to - CORE.from, by(4, 10, 16)).translate(
          x + dx,
          (CORE.from + CORE.to) / 2,
          z + dz,
        ),
        'brass',
        COLORS.fuel,
      )
    }
    // The grids that hold the rods of a bundle apart
    for (const y of [CORE.from + 0.004, ...(fine ? [-0.055, -0.005] : []), CORE.to - 0.004]) {
      const half = apart + 0.0028
      const frame = new Shape([
        new Vector2(-half, -half),
        new Vector2(half, -half),
        new Vector2(half, half),
        new Vector2(-half, half),
      ])
      if (fine)
        frame.holes.push(
          new Path([
            new Vector2(-half + 0.0007, -half + 0.0007),
            new Vector2(-half + 0.0007, half - 0.0007),
            new Vector2(half - 0.0007, half - 0.0007),
            new Vector2(half - 0.0007, -half + 0.0007),
          ]),
        )
      fuel(
        new ExtrudeGeometry(frame, { depth: 0.003, bevelEnabled: false })
          .rotateX(-PI / 2)
          .translate(x, y - 0.0015, z),
        'dark-steel',
        COLORS.grid,
      )
    }
  }

  // Control rods hang in every second bundle. Their drives stand on the lid.
  const rods = body('control-rods', 'control-rods')
  const drives = body('drives', 'drives')
  for (const [x, z] of places) {
    if ((Math.round(x / PITCH) + Math.round(z / PITCH)) % 2) continue
    const far = hypot(x, z)
    if (far > 2.9 * PITCH) continue
    const onLid = dome + 0.046 * sqrt(Math.max(1 - (far / OUT) ** 2, 0))
    const top = CORE.to + 0.012
    for (const [dx, dz] of [
      [-0.5, -0.5],
      [0.5, -0.5],
      [-0.5, 0.5],
      [0.5, 0.5],
    ] as const)
      rods(
        new CylinderGeometry(0.0011, 0.0011, top - RODS, by(3, 8, 12)).translate(
          x + dx * apart,
          (top + RODS) / 2,
          z + dz * apart,
        ),
        'dark-steel',
        COLORS.rod,
      )
    rods(
      new CylinderGeometry(0.0055, 0.0055, 0.003, by(5, 16, 24)).translate(x, top + 0.0015, z),
      'dark-steel',
      COLORS.rod,
    )
    rods(
      new CylinderGeometry(0.0016, 0.0016, onLid - 0.012 - top, by(4, 10, 16)).translate(
        x,
        (onLid - 0.012 + top) / 2,
        z,
      ),
      'dark-steel',
      COLORS.rod,
    )
    drives(
      new CylinderGeometry(0.0038, 0.0038, 0.05, by(5, 16, 24)).translate(x, onLid + 0.0245, z),
      'machined',
      COLORS.steel,
    )
    drives(
      new CylinderGeometry(0.0056, 0.0056, 0.016, by(5, 16, 24)).translate(x, onLid + 0.03, z),
      'dark-steel',
      COLORS.dark,
    )
  }

  // --- Nuclei, neutrons and water ---
  const ball = (radius: number) => new SphereGeometry(radius, by(5, 10, 16), by(3, 7, 11))
  /** A heap of small balls: protons and neutrons, far fewer than there are. */
  const nucleus = (part: string, name: string, many: number) => {
    const add = body(part, name)
    const small = 0.0031
    const radius = small * 0.92 * Math.cbrt(many)
    for (let i = 0; i < many; i++) {
      // Spread evenly from the middle outward, so no ball hides in another one
      const y = 1 - (2 * (i + 0.5)) / many
      const a = i * PI * (3 - sqrt(5))
      const out = sqrt(1 - y * y)
      const far = many < 4 ? 0.6 : 0.82
      add(
        ball(small).translate(radius * far * out * cos(a), radius * far * y, radius * far * out * sin(a)),
        'paint',
        (i * i * 7 + i * 3) % 11 < 4 ? COLORS.proton : COLORS.neutron,
      )
    }
  }
  for (const { uranium, pieces } of SPLITS) {
    nucleus('uranium', uranium.name, by(12, 26, 26))
    for (const one of pieces) nucleus('pieces', one.name, Math.round(by(12, 26, 26) * (one.mass / 235)))
  }
  for (const { name } of NEUTRONS) body('neutrons', name)(ball(0.0042), 'paint', COLORS.neutron)
  for (const [part, color] of [
    ['cool-water', COLORS.cool],
    ['hot-water', COLORS.hot],
  ] as const)
    for (let i = 0; i < DROPS; i++) {
      const add = body(part, `${part}-${i}`)
      add(ball(0.0046), 'paint', color)
      add(ball(0.0033).translate(0.004, 0.0042, 0), 'paint', color)
      add(ball(0.0033).translate(-0.0043, 0.0035, 0), 'paint', color)
    }

  const nowhere = new Vector3(1e-5, 1e-5, 1e-5)
  const at = (place: { x: number; y: number } | null, size = 1): Pose => ({
    position: new Vector3(place?.x ?? 0, place?.y ?? 0, FRONT),
    rotation: new Quaternion(),
    scale: place && size > 0 ? new Vector3(size, size, size) : nowhere,
  })
  const pose = (phase: number): Record<string, Pose> => {
    const poses: Record<string, Pose> = {}
    for (const one of SPLITS) {
      poses[one.uranium.name] = at(one.place, wholeAt(one, phase))
      for (const { name, to } of one.pieces) {
        const place = pieceAt(one, to, phase)
        poses[name] = at(place, place?.size)
      }
    }
    for (const one of NEUTRONS) poses[one.name] = at(neutronAt(one, phase))
    for (let i = 0; i < DROPS; i++)
      for (const [part, way] of [
        ['cool-water', COOL],
        ['hot-water', HOT],
      ] as const) {
        const place = dropAt(way, i, phase)
        poses[`${part}-${i}`] = at(place, place.size)
      }
    return poses
  }
  return { bodies, pose, frames: by(50, 100, 100), jumps: [0.1, ...SPLITS.map((one) => one.at), 0.5, 0.76] }
}
