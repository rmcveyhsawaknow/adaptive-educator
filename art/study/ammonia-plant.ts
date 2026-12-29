// A small plant that makes ammonia: a reactor with iron, a cooler, a drum for the liquid and a pump that sends the rest
// round again. All pipes lie in the plane of the cut. How the gas moves is in ammonia-plant-motion.ts.
import {
  BufferAttribute,
  BufferGeometry,
  IcosahedronGeometry,
  OctahedronGeometry,
  SphereGeometry,
  Vector3,
} from 'three'
import {
  AGAIN,
  againAt,
  ammoniaAt,
  atomAt,
  ATOMS,
  BEDS,
  COOLER,
  CORNERS,
  dropAt,
  DRUM,
  FEED,
  FRESH,
  freshAt,
  HALF,
  liquidAt,
  PUMP,
  REACTOR,
  tapAt,
  TOP,
  type Spot,
} from './ammonia-plant-motion.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, turned, workshop } from './parts.ts'
import { dice } from './shapes.ts'

const { PI, cos, hypot, sin } = Math
const COLORS = {
  base: 0x8b9095,
  steel: 0xb9c2c9,
  drum: 0xcbd2d7,
  pipe: 0x9fb0bb,
  dark: 0x4a5056,
  tray: 0x7c858c,
  iron: 0x3a3634,
  iron2: 0x5a4a41,
  coil: 0x2f7fd0,
  liquid: 0xa88be8,
  pump: 0x3f7d5a,
  blade: 0xe0b23a,
  tap: 0xc4472f,
}
/** Blue for nitrogen and white for hydrogen, as in most drawings. */
const LOOK = {
  nitrogen: { color: 0x3b6fd4, radius: 0.0029 },
  hydrogen: { color: 0xf4f5f6, radius: 0.0021 },
}
const BORE = 0.0062
const PIPE = 0.0078

/** Takes away the triangles whose middle is in a place, to open a hole in a wall. */
function open(solid: BufferGeometry, inside: (x: number, y: number, z: number) => boolean) {
  const flat = solid.index ? solid.toNonIndexed() : solid
  const from = flat.getAttribute('position')
  const kept: number[] = []
  for (let i = 0; i < from.count; i += 3) {
    const mean = (of: 'getX' | 'getY' | 'getZ') => (from[of](i) + from[of](i + 1) + from[of](i + 2)) / 3
    if (!inside(mean('getX'), mean('getY'), mean('getZ')))
      for (let k = 0; k < 3; k++) kept.push(from.getX(i + k), from.getY(i + k), from.getZ(i + k))
  }
  const out = new BufferGeometry()
  out.setAttribute('position', new BufferAttribute(new Float32Array(kept), 3))
  out.computeVertexNormals()
  return out
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, lathe, bar, tube, block, pipe } = workshop(tier)
  const round = by(17, 52, 96)
  const steps = by(4, 10, 16)

  /** A closed vessel with round ends and a hole for a pipe at both. The outline runs up outside and down inside. */
  const vessel = (inner: number, wall: number, from: number, to: number, rows: number) => {
    const end = inner * 0.42
    const bowl = (radius: number, high: number, y: number, up: number, back: boolean) => {
      const start = Math.asin(BORE / radius)
      const line = Array.from({ length: steps + 1 }, (_, i) => {
        const a = start + ((PI / 2 - start) * i) / steps
        return [radius * sin(a), y + up * high * cos(a)] as const
      })
      return back ? line.reverse() : line
    }
    const [low, high] = [from + end + wall, to - end - wall]
    const straight = (radius: number, a: number, b: number) =>
      Array.from({ length: rows - 1 }, (_, i) => [radius, a + ((b - a) * (i + 1)) / rows] as const)
    const line = [
      ...bowl(inner + wall, end + wall, low, -1, false),
      ...straight(inner + wall, low, high),
      ...bowl(inner + wall, end + wall, high, 1, true),
      ...bowl(inner, end, high, 1, false),
      ...straight(inner, high, low),
      ...bowl(inner, end, low, -1, true),
    ]
    return lathe([...line, line[0]!], round)
  }

  body('base')(block(0.33, 0.01, 0.11, 0.002).translate(-0.005, 0.005, -0.012), 'ceramic', COLORS.base)

  // --- Reactor, cooler and drum ---
  body('reactor', 'reactor', true)(
    vessel(REACTOR.inner, 0.004, REACTOR.from, REACTOR.to, 4).translate(REACTOR.x, 0, 0),
    'machined',
    COLORS.steel,
  )
  body('cooler', 'cooler', true)(
    vessel(COOLER.inner, 0.0026, COOLER.from, COOLER.to, 3)
      .rotateZ(-PI / 2)
      .translate(0, COOLER.y, 0),
    'machined',
    COLORS.pipe,
  )
  const hole = by(0.0062, 0.0064, 0.0063)
  body('drum', 'drum', true)(
    open(
      vessel(DRUM.inner, 0.0028, DRUM.from, DRUM.to, by(8, 34, 60)).translate(DRUM.x, 0, 0),
      (x, y, z) => x < DRUM.x && hypot(y - COOLER.y, z) < hole,
    ),
    'machined',
    COLORS.drum,
  )

  // --- Pipes. Bends are round, and each pipe is a closed tube that the cut opens ---
  const bend = (cx: number, cy: number, from: number, to: number, r = 0.012) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const a = from + ((to - from) * i) / steps
      return [cx + r * cos(a), cy + r * sin(a)] as const
    })
  const b = 0.012
  const loop = body('pipes', 'pipes', true)
  const feed = body('feed', 'feed', true)
  const lay = (put: typeof loop, line: readonly (readonly [number, number])[], color = COLORS.pipe) =>
    put(pipe(line, BORE, PIPE, by(9, 20, 32)), 'machined', color)
  const fine = (from: number, to: number, y: number, count: number) =>
    Array.from({ length: count + 1 }, (_, i) => [from + ((to - from) * i) / count, y] as const)
  // From the pump to the reactor. The hole below lets the gas down into the neck.
  const many = by(11, 44, 90)
  loop(
    open(
      pipe(fine(PUMP.x - 0.0155, FEED + 0.03, TOP, many), BORE, PIPE, by(9, 24, 36)),
      (x, y, z) => y < TOP - 0.003 && hypot(x - REACTOR.x, z) < BORE,
    ),
    'machined',
    COLORS.pipe,
  )
  lay(loop, [
    [REACTOR.x, TOP - BORE - 0.0002],
    [REACTOR.x, REACTOR.to - 0.0008],
  ])
  lay(
    feed,
    [
      [FEED + 0.0297, TOP],
      [FEED, TOP],
    ],
    0xc79a3a,
  )
  feed(
    pipe(
      [
        [FEED, TOP],
        [FEED - 0.003, TOP],
      ],
      BORE,
      0.0125,
      by(11, 28, 48),
    ),
    'machined',
    0xc79a3a,
  )
  // From the reactor to the cooler
  const low = 0.03
  lay(loop, [
    [REACTOR.x, REACTOR.from + 0.0008],
    [REACTOR.x, low + b],
    ...bend(REACTOR.x + b, low + b, PI, 1.5 * PI).slice(1),
    ...bend(-0.055 - b, low + b, 1.5 * PI, 2 * PI),
    [-0.055, COOLER.y - b],
    ...bend(-0.055 + b, COOLER.y - b, PI, PI / 2).slice(1),
    [COOLER.from + 0.0008, COOLER.y],
  ])
  // From the cooler to the drum
  lay(loop, [
    [COOLER.to - 0.0008, COOLER.y],
    [DRUM.x - DRUM.inner - 0.0014, COOLER.y],
  ])
  // From the drum up and back to the pump
  lay(loop, [
    [DRUM.x, DRUM.to - 0.0008],
    [DRUM.x, TOP - b],
    ...bend(DRUM.x - b, TOP - b, 0, PI / 2).slice(1),
    [PUMP.x + 0.0155, TOP],
  ])

  // --- Iron grains on three trays ---
  const trays = body('trays')
  const iron = body('iron')
  const next = dice(11)
  for (const y of BEDS) {
    trays(
      lathe(
        [
          [0, y - 0.0016],
          [REACTOR.inner - 0.0004, y - 0.0016],
          [REACTOR.inner - 0.0004, y],
          [0, y],
        ],
        round,
      ).translate(REACTOR.x, 0, 0),
      'dark-steel',
      COLORS.tray,
    )
    // Eight faces each are enough on the low tier
    const grain = (radius: number) =>
      by(0, 1, 1) ? new IcosahedronGeometry(radius, 0) : new OctahedronGeometry(radius, 0)
    const size = by(0.0034, 0.0025, 0.002)
    for (let layer = 0; layer < by(1, 3, 4); layer++)
      for (let ring = 0; ring * size * 2 < REACTOR.inner - size * 1.4; ring++) {
        const count = Math.max(1, Math.floor(ring * PI * by(1.8, 1, 1)))
        for (let i = 0; i < count; i++) {
          const a = ((i + 0.5 * (layer % 2) + 0.3 * next()) / count) * 2 * PI
          const [x, z] = [cos(a) * ring * size * 2, sin(a) * ring * size * 2]
          // None in the plane of the cut, where the gas goes by
          if (Math.abs(z) < size * 1.15) continue
          iron(
            grain(size * (0.9 + 0.2 * next()))
              .rotateX(next() * 3)
              .rotateY(next() * 3)
              .translate(REACTOR.x + x, y + size * (0.95 + layer * 1.5), z),
            'cast',
            next() > 0.5 ? COLORS.iron : COLORS.iron2,
          )
        }
      }
  }

  // --- The coil with cold water ---
  const turns = 5
  const winding = Array.from({ length: turns * 12 + 1 }, (_, i) => {
    const a = (i / 12) * 2 * PI - PI / 2
    return [
      COOLER.from + 0.015 + (i / (turns * 12)) * (COOLER.to - COOLER.from - 0.03),
      COOLER.y + 0.0138 * sin(a + PI),
      0.0138 * cos(a + PI),
    ] as const
  })
  const [first, last] = [winding[0]!, winding.at(-1)!]
  body('coil')(
    tube(
      smoothPath([
        [first[0], COOLER.y - 0.004, -0.04],
        [first[0], COOLER.y + 0.004, -0.024],
        ...winding.slice(1, -1),
        [last[0], COOLER.y + 0.004, -0.024],
        [last[0], COOLER.y - 0.004, -0.04],
      ]),
      0.0021,
      by(46, 160, 320),
      by(5, 9, 14),
    ),
    'paint',
    COLORS.coil,
  )

  // --- Liquid, tap and drain ---
  const liquid = body('liquid', 'liquid', true)
  const deep = DRUM.inner - 0.0004
  const floor = DRUM.from + 0.0032
  liquid(
    lathe(
      [
        [0, 0],
        [deep * 0.55, 0.0022],
        [deep * 0.85, 0.0055],
        [deep, 0.0095],
        [deep, 0.02],
        [0, 0.02],
      ],
      round,
    ),
    'glass',
    COLORS.liquid,
  )
  const drain = body('tap')
  drain(bar([DRUM.x, DRUM.from + 0.001, 0], [DRUM.x, 0.0215, 0], 0.0056), 'machined', COLORS.pipe)
  drain(bar([DRUM.x - 0.0056, 0.0215, 0], [0.15, 0.0215, 0], 0.0056), 'machined', COLORS.pipe)
  drain(bar([0.119, 0.0215, 0], [0.133, 0.0215, 0], 0.0088), 'dark-steel', COLORS.dark)
  drain(bar([0.126, 0.028, 0], [0.126, 0.037, 0], 0.0022), 'machined', COLORS.steel)
  body('tap', 'lever')(block(0.024, 0.004, 0.005, 0.001).translate(0.008, 0, 0), 'paint', COLORS.tap)

  // --- The pump that sends the gas round ---
  const housing = body('pump', 'pump', true)
  const [wide, deepness] = [PUMP.inner, 0.009]
  const side = by(3, 12, 18)
  const band = (radius: number, from: number, to: number) =>
    Array.from({ length: side + 1 }, (_, i) => [radius, from + ((to - from) * i) / side] as const)
  housing(
    open(
      lathe(
        [
          [0, -deepness - 0.0025],
          ...band(wide + 0.0025, -deepness - 0.0025, deepness + 0.0025),
          [0, deepness + 0.0025],
          [0, deepness],
          ...band(wide, deepness, -deepness),
          [0, -deepness],
          [0, -deepness - 0.0025],
        ],
        by(24, 72, 120),
      )
        .rotateX(PI / 2)
        .translate(PUMP.x, TOP, 0),
      (x, y, z) => Math.abs(x - PUMP.x) > wide - 0.001 && hypot(y - TOP, z) < BORE,
    ),
    'paint',
    COLORS.pump,
  )
  const wheel = body('wheel')
  wheel(bar([0, 0, -0.0085], [0, 0, -0.002], 0.003), 'machined', COLORS.steel)
  for (let i = 0; i < 6; i++)
    wheel(
      block(0.0098, 0.0014, 0.0045, 0.0004)
        .translate(0.0075, 0, -0.0055)
        .rotateZ((i * PI) / 3),
      'paint',
      COLORS.blade,
    )

  // --- What holds it all up ---
  const stand = body('stand')
  const post = (x: number, z: number, y: number, radius = 0.0026) =>
    stand(bar([x, 0.0098, z], [x, y, z], radius), 'dark-steel', COLORS.dark)
  for (const turn of [-0.2, -0.8].map((t) => t * PI))
    post(REACTOR.x + 0.0285 * cos(turn), 0.0285 * sin(turn), REACTOR.from + 0.02)
  for (const turn of [-0.2, -0.8].map((t) => t * PI))
    post(DRUM.x + 0.0215 * cos(turn), 0.0215 * sin(turn), DRUM.from + 0.016)
  for (const x of [-0.016, 0.026]) {
    post(x, -0.019, COOLER.y - 0.004)
    post(x, 0.014, COOLER.y - 0.012)
  }
  post(PUMP.x, -0.045, TOP, 0.003)
  stand(bar([PUMP.x, TOP, -0.047], [PUMP.x, TOP, -deepness - 0.0022], 0.003), 'dark-steel', COLORS.dark)

  // --- The gases ---
  const ball = (kind: keyof typeof LOOK, x: number, y: number) =>
    new SphereGeometry(LOOK[kind].radius, by(6, 16, 28), by(5, 12, 20)).translate(x, y, 0)
  for (const [part, list] of [
    ['mixture', FRESH],
    ['leftover', AGAIN],
  ] as const)
    for (const { name, kind } of list) {
      const add = body(part, name, true)
      for (const end of [-1, 1]) add(ball(kind, end * HALF[kind], 0), 'paint', LOOK[kind].color)
    }
  for (const { name, kind } of ATOMS) body('atoms', name, true)(ball(kind, 0, 0), 'paint', LOOK[kind].color)
  for (const which of [0, 1]) {
    const add = body('ammonia', `ammonia-${which + 1}`, true)
    add(ball('nitrogen', 0, 0), 'paint', LOOK.nitrogen.color)
    for (const [x, y] of CORNERS) add(ball('hydrogen', x, y), 'paint', LOOK.hydrogen.color)
    body('drops', `drop-${which + 1}`, true)(
      new SphereGeometry(0.0036, by(8, 18, 30), by(6, 14, 22)),
      'paint',
      COLORS.liquid,
    )
  }

  const pose = (phase: number): Record<string, Pose> => {
    const poses: Record<string, Pose> = {}
    const put = (name: string, spot: Spot | null, turn = 0) => {
      poses[name] = spot
        ? {
            position: new Vector3(spot[0], spot[1], 0),
            rotation: turned('z', turn),
            scale: new Vector3(1, 1, 1),
          }
        : HIDDEN
    }
    for (const one of FRESH) put(one.name, freshAt(one, phase))
    AGAIN.forEach((one, i) => put(one.name, againAt(one, phase), 0.5 * sin(2 * PI * phase * (1 + (i % 2)))))
    for (const one of ATOMS) put(one.name, atomAt(one, phase))
    for (const which of [0, 1]) {
      put(`ammonia-${which + 1}`, ammoniaAt(which, phase))
      put(`drop-${which + 1}`, dropAt(which, phase))
    }
    poses.liquid = {
      position: new Vector3(DRUM.x, floor, 0),
      scale: new Vector3(1, (liquidAt(phase) - floor) / 0.02, 1),
    }
    poses.lever = {
      position: new Vector3(0.126, 0.0375, 0),
      rotation: turned('y', ((1 - tapAt(phase)) * PI) / 2),
    }
    poses.wheel = { position: new Vector3(PUMP.x, TOP, 0), rotation: turned('z', phase * 24 * PI) }
    return poses
  }
  return { bodies, pose, frames: 200, jumps: [0.02, 0.03, 0.04, 0.05, 0.3, 0.42, 0.7, 0.8, 0.81] }
}
