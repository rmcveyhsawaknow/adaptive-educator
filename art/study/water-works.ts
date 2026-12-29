// A small water treatment plant, cut along the way of the water. Walls, floors, water and filter beds have a back and
// a front half with a face of their own, a little on each side of the cut. Dirt, germs and clean water are chains of
// beads: in one lap, each bead takes the place of the next. Sizes, ways and times are in water-works-motion.ts.
import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, turned, workshop } from './parts.ts'
import {
  along,
  BAFFLES,
  BASINS,
  BED,
  cleanWays,
  DEEP,
  fineWays,
  flocSize,
  flocWays,
  FRAMES,
  germSize,
  germWays,
  isWashing,
  JUMPS,
  mudAt,
  plateAt,
  sectionOf,
  sections,
  swellAt,
  TOP,
  TURNS,
  WALL,
  WASH_CHANNEL,
  washWays,
  WEIR,
} from './water-works-motion.ts'

const { PI } = Math
/** The back halves end at -0.4 mm, and the front halves start at -0.3 mm. The cut lies between them. */
const BACK = -0.0004
const FRONT = -0.0003
const BED_FACE = -0.0045
const GROUND = 0.004
const COLORS = {
  concrete: 0xb4bbc1,
  base: 0x5f6b57,
  steel: 0xc3ccd3,
  blade: 0x2458a6,
  motor: 0x2f6fb0,
  board: 0x2458a6,
  brown: 0x9a7b4f,
  pale: 0xb9ab7c,
  light: 0x8fc0cf,
  clear: 0x4aa3df,
  floc: 0x8a5a2b,
  speck: 0xd19a4e,
  mud: 0x5f4326,
  gravel: 0x8b8d8c,
  sand: 0xe0c48a,
  coal: 0x33383d,
  pipe: 0x4b7f98,
  dose: 0xe07b39,
  chlorine: 0x9ac93c,
  clean: 0xdff4ff,
  germ: 0x2e8b3d,
  wash: 0x7a4f27,
}
type Spot = readonly [x: number, y: number]

export function build(tier: Tier): StudySource {
  const { by, bodies, body, bar, tube } = workshop(tier)
  type Add = ReturnType<typeof body>
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  const both = (
    add: Add,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    color: number,
    finish: Parameters<Add>[1],
    deep = DEEP,
  ) => {
    add(box(x0, x1, y0, y1, -deep, BACK), finish, color)
    add(box(x0, x1, y0, y1, FRONT, deep), finish, color)
  }

  // --- Ground, floors and walls ---
  const { mix, grow1, grow2, grow3, settle, filter, store } = BASINS
  const [left, right] = [mix.from - WALL, store.to + WALL]
  body('ground')(
    box(left - 0.022, right + 0.022, -0.006, GROUND, -DEEP - 0.012, DEEP + 0.012),
    'paint',
    COLORS.base,
  )
  const walls = body('walls', 'walls', true)
  const wall = (x: number, low: number, high: number, thick = WALL) =>
    both(walls, x, x + thick, low, high, COLORS.concrete, 'cast')
  for (const [from, to, floor] of [
    [left, settle.from, mix.floor],
    [settle.from, right, settle.floor],
  ] as const)
    both(walls, from, to, GROUND, floor, COLORS.concrete, 'cast')
  wall(left, mix.floor, TOP)
  wall(mix.to, 0.036, TOP)
  wall(grow1.to, mix.floor, 0.06)
  wall(grow2.to, 0.036, TOP)
  // The wall before the settling basin has slots, so that the clumps drift in gently.
  for (const [low, high] of [
    [mix.floor, 0.034],
    [0.0365, 0.0395],
    [0.0685, TOP],
  ] as const)
    wall(grow3.to, low, high)
  wall(settle.to, settle.floor, 0.069)
  wall(filter.to, filter.floor, TOP)
  wall(store.to, store.floor, 0.056)
  wall(BAFFLES[0], 0.022, 0.056, 0.003)
  wall(BAFFLES[1], store.floor, 0.036, 0.003)
  // The long walls at the back and in front. Those of the storage tank are lower.
  const sides = body('sides', 'sides', true)
  for (const [z0, z1] of [
    [-DEEP - WALL, -DEEP],
    [DEEP, DEEP + WALL],
  ] as const) {
    sides(box(left, store.from, GROUND, TOP, z0, z1), 'cast', COLORS.concrete)
    sides(box(store.from, right, GROUND, 0.056, z0, z1), 'cast', COLORS.concrete)
  }
  both(body('lid', 'lid', true), store.from, right, 0.0562, 0.0602, COLORS.concrete, 'cast', DEEP + WALL)

  // --- Water ---
  const G = 0.0003
  const water = (
    part: string,
    name: string,
    color: number,
    parts: readonly (readonly [number, number, number, number])[],
  ) => {
    const add = body(part, name, true)
    for (const [x0, x1, y0, y1] of parts) both(add, x0 + G, x1 - G, y0 + G, y1, color, 'glass', DEEP - G)
  }
  water('raw-water', 'raw-water', COLORS.brown, [
    [mix.from, mix.to, mix.floor, mix.level],
    [mix.to, grow1.from, mix.floor, 0.0355],
  ])
  water('slow-water', 'slow-water', COLORS.pale, [
    [grow1.from, grow1.to, mix.floor, grow1.level],
    [grow1.to, grow2.from, 0.0602, grow2.level],
    [grow2.from, grow2.to, mix.floor, grow2.level],
    [grow2.to, grow3.from, mix.floor, 0.0355],
    [grow3.from, grow3.to, mix.floor, grow3.level],
  ])
  water('still-water', 'still-water', COLORS.light, [[settle.from, settle.to, settle.floor, settle.level]])
  water('filter-water', 'filter-water', COLORS.light, [[filter.from, filter.to, BED.coal, filter.level]])
  water('clean-water', 'stored', COLORS.clear, [
    [store.from, BAFFLES[0], store.floor, store.level],
    [BAFFLES[0] + 0.003, BAFFLES[1], store.floor, store.level],
    [BAFFLES[1] + 0.003, store.to, store.floor, store.level],
    [BAFFLES[0], BAFFLES[0] + 0.003, store.floor, 0.0217],
    [BAFFLES[1], BAFFLES[1] + 0.003, 0.0363, store.level],
  ])

  // --- Pipes ---
  const pipes = body('pipes')
  const sidesOf = by(9, 16, 24)
  const run = (
    spots: readonly (readonly [number, number, number])[],
    r: number,
    color: number,
    add: Add = pipes,
  ) => add(tube(smoothPath(spots), r, by(12, 30, 60), sidesOf), 'paint', color)
  // The dirty water comes over the wall at the left.
  run(
    [
      [left - 0.018, 0.02, -0.02],
      [left - 0.018, 0.075, -0.02],
      [left - 0.012, 0.094, -0.02],
      [mix.from + 0.004, 0.094, -0.02],
      [mix.from + 0.008, 0.081, -0.02],
    ],
    0.0045,
    COLORS.pipe,
  )
  pipes(bar([store.to + 0.001, 0.0215, -0.02], [right + 0.02, 0.0215, -0.02], 0.0045), 'paint', COLORS.pipe)
  const under = body('under-pipe')
  under(
    bar([filter.from + 0.002, 0.0165, BED_FACE], [store.from + 0.003, 0.0165, BED_FACE], 0.0038),
    'paint',
    COLORS.pipe,
  )
  for (let i = 0; i < 7; i++)
    under(
      new CylinderGeometry(0.0013, 0.0013, 0.0008, by(6, 10, 14))
        .rotateX(PI / 2)
        .translate(filter.from + 0.007 + i * 0.006, 0.0165, -0.0009),
      'rubber',
      0x20262c,
    )
  const doses = body('dose-pipe')
  run(
    [
      [mix.from + 0.006, 0.1, -0.008],
      [mix.from + 0.006, 0.08, -0.008],
    ],
    0.0018,
    COLORS.dose,
    doses,
  )
  const chlorine = body('chlorine-pipe')
  run(
    [
      [0.142, 0.075, -0.014],
      [0.142, 0.05, -0.014],
    ],
    0.0018,
    COLORS.chlorine,
    chlorine,
  )
  chlorine(
    new CylinderGeometry(0.0055, 0.0055, 0.014, by(12, 20, 32)).translate(0.142, 0.081, -0.014),
    'paint',
    COLORS.chlorine,
  )
  doses(
    new CylinderGeometry(0.0055, 0.0055, 0.014, by(12, 20, 32)).translate(mix.from + 0.006, 0.106, -0.008),
    'paint',
    COLORS.dose,
  )

  // --- Propeller. Its middle is on its shaft ---
  const MID = (mix.from + mix.to) / 2 + 0.003
  const propeller = body('propeller')
  propeller(bar([0, -0.001, 0], [0, 0.058, 0], 0.0011), 'paint', COLORS.blade)
  for (let i = 0; i < 3; i++)
    propeller(
      new BoxGeometry(0.0105, 0.0012, 0.0055)
        .rotateX(0.55)
        .translate(0.005, 0, 0)
        .rotateY((i * 2 * PI) / 3),
      'paint',
      COLORS.blade,
    )
  body('motor')(
    new CylinderGeometry(0.0055, 0.0055, 0.013, by(12, 20, 32)).translate(MID, 0.0945, -0.014),
    'paint',
    COLORS.motor,
  )

  // --- Three wheels with paddles. Their shafts lie across the way of the water ---
  const REACH = 0.0128
  const wheels = [grow1, grow2, grow3].map(({ from, to }, i) => {
    const add = body('paddles', `wheel-${i}`)
    for (const [z0, z1] of [
      [-DEEP + 0.004, -0.0024],
      [0.002, DEEP - 0.004],
    ] as const) {
      add(bar([0, 0, z0], [0, 0, z1], 0.0012), 'dark-steel', COLORS.steel)
      for (let arm = 0; arm < 4; arm++) {
        const at = turned('z', (arm * PI) / 2)
        for (const z of [z0 + 0.003, z1 - 0.003])
          add(
            box(0.001, REACH - 0.001, -0.0006, 0.0006, z - 0.0006, z + 0.0006).applyQuaternion(at),
            'dark-steel',
            COLORS.steel,
          )
        for (const out of [REACH - 0.0045, REACH - 0.0005])
          add(
            box(out - 0.001, out + 0.001, -0.0007, 0.0007, z0, z1).applyQuaternion(at),
            'paint',
            COLORS.board,
          )
      }
    }
    return { name: `wheel-${i}`, x: (from + to) / 2, y: 0.0445 }
  })

  // --- Settling basin: mud, the plate and the channel at the end ---
  const mud = body('mud', 'mud', true)
  const line = Array.from(
    { length: by(9, 20, 40) },
    (_, i, all = by(9, 20, 40)) => settle.from + G + ((settle.to - settle.from - 2 * G) * i) / (all - 1),
  )
  const layer = new Shape([
    new Vector2(settle.from + G, settle.floor + G),
    new Vector2(settle.to - G, settle.floor + G),
    ...line.toReversed().map((x) => new Vector2(x, mudAt(x))),
  ])
  for (const [z0, z1] of [
    [-DEEP + G, BACK],
    [FRONT, DEEP - G],
  ] as const)
    mud(
      new ExtrudeGeometry(layer, { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0),
      'cast',
      COLORS.mud,
    )
  const plate = body('plate')
  plate(box(-0.0009, 0.0009, 0.0215, 0.0335, -DEEP + 0.003, -0.0012), 'dark-steel', COLORS.steel)
  plate(box(-0.0009, 0.0009, 0.0215, 0.0335, 0.0006, DEEP - 0.003), 'dark-steel', COLORS.steel)
  const channel = body('channel')
  const trough = (x0: number, x1: number, y0: number, y1: number) => {
    both(channel, x0, x1, y0, y0 + 0.0012, COLORS.steel, 'dark-steel', DEEP - 0.001)
    both(channel, x0, x0 + 0.0012, y0 + 0.0013, y1, COLORS.steel, 'dark-steel', DEEP - 0.001)
    both(channel, x1 - 0.0012, x1, y0 + 0.0013, y1, COLORS.steel, 'dark-steel', DEEP - 0.001)
  }
  both(channel, WEIR.x, WEIR.x + 0.0012, 0.0675, WEIR.y, COLORS.steel, 'dark-steel', DEEP - 0.001)
  both(
    channel,
    WEIR.x + 0.0013,
    filter.from + 0.004,
    0.0692,
    0.0701,
    COLORS.steel,
    'dark-steel',
    DEEP - 0.001,
  )
  trough(WASH_CHANNEL.x - 0.0045, WASH_CHANNEL.x + 0.0045, 0.0555, WASH_CHANNEL.y)

  // --- Filter ---
  // The grains at the back end a little deeper, so that the beads in them can be seen in front of them.
  const halves = (add: Add, low: number, high: number, color: number) => {
    add(box(filter.from + G, filter.to - G, low, high, -DEEP + G, BED_FACE), 'cast', color)
    add(box(filter.from + G, filter.to - G, low, high, FRONT, DEEP - G), 'cast', color)
  }
  const bed = (name: string, low: number, high: number, color: number) => {
    const add = body(name, name, true)
    halves(add, 0, high - low - 0.0002, color)
    return { name, low }
  }
  halves(body('gravel', 'gravel', true), filter.floor + G, BED.gravel, COLORS.gravel)
  const sand = bed('sand', BED.gravel, BED.sand, COLORS.sand)
  const coal = bed('coal', BED.sand, BED.coal, COLORS.coal)

  // --- Chains of beads ---
  const chain = (
    part: string,
    ways: readonly (readonly Spot[])[],
    {
      gap,
      size,
      color,
      laps,
      depth = (_, __, i) => -0.0035 - i * 0.0045,
    }: {
      gap: number
      size: (x: number) => number
      color: number
      laps: number
      /** How far a bead lies behind the cut. Beads of two lines must never be closer than their own size. */
      depth?: (x: number, y: number, line: number) => number
    },
  ) => {
    const add = body(part, part, true)
    const made = bodies.at(-1)!
    const beads: { from: Vector3; to: Vector3; grow: number }[] = []
    ways.forEach((way, i) => {
      const spots = along(way, gap)
      spots.slice(0, -1).forEach(([x, y], k) => {
        const next = spots[k + 1]!
        const [r, r2] = [size(x), size(next[0])]
        if (r < 0.00012) return
        const from = new Vector3(x, y, depth(x, y, i))
        beads.push({ from, to: new Vector3(...next, depth(...next, i)), grow: r2 / r })
        const bead: BufferGeometry = new SphereGeometry(r, by(5, 6, 10), by(3, 4, 7))
        add(bead.translate(...from.toArray()), 'plastic', color, { smooth: true })
      })
    })
    made.laps = laps
    made.morphs = [
      (point) => {
        let near = beads[0]!
        for (const bead of beads)
          if (point.distanceToSquared(bead.from) < point.distanceToSquared(near.from)) near = bead
        return point.clone().sub(near.from).multiplyScalar(near.grow).add(near.to)
      },
    ]
  }
  const inBed = (i: number, isIn: boolean) => (isIn ? -0.0014 - (i % 2) * 0.0019 : -0.0035 - i * 0.0055)
  const few = <T>(ways: readonly T[]) => (tier === 'low' ? ways.filter((_, i) => i % 2 === 0) : ways)
  for (const { part, from, to } of sections)
    chain(
      part,
      few(flocWays).map((way) => sectionOf(way, from, to)),
      { gap: by(0.011, 0.0085, 0.006), size: flocSize, color: COLORS.floc, laps: 40 },
    )
  chain('specks', few(fineWays), {
    gap: by(0.0065, 0.006, 0.0045),
    size: () => 0.0011,
    color: COLORS.speck,
    laps: 40,
    depth: (x, y, i) => (x > 0.0855 && y < 0.056 ? inBed(i, true) : -0.0035 - i * 0.0045),
  })
  chain('clean-drops', few(cleanWays), {
    gap: by(0.0105, 0.0085, 0.006),
    size: () => 0.0011,
    color: COLORS.clean,
    laps: 40,
    depth: (x, y, i) => inBed(i, y > 0.02 && x < 0.127),
  })
  chain('germs', few(germWays), {
    gap: by(0.012, 0.01, 0.008),
    size: germSize,
    color: COLORS.germ,
    laps: 30,
    depth: (_, __, i) => -0.0065 - i * 0.0055,
  })
  chain('wash', few(washWays), {
    gap: by(0.008, 0.0065, 0.005),
    size: () => 0.0013,
    color: COLORS.wash,
    laps: 60,
    depth: (_, __, i) => inBed(i, true),
  })

  const when = (shown: boolean, pose: Pose = {}): Pose => (shown ? pose : { ...pose, ...HIDDEN })
  const pose = (phase: number): Record<string, Pose> => {
    const washes = isWashing(phase)
    const swell = swellAt(phase)
    const [x, y] = plateAt(phase)
    return {
      propeller: {
        position: new Vector3(MID, 0.036, -0.014),
        rotation: turned('y', phase * TURNS.propeller * 2 * PI),
      },
      ...Object.fromEntries(
        wheels.map(({ name, x: at, y: high }, i) => [
          name,
          { position: new Vector3(at, high, 0), rotation: turned('z', -phase * TURNS.wheels[i]! * 2 * PI) },
        ]),
      ),
      plate: { position: new Vector3(x, y, 0) },
      [sand.name]: { position: new Vector3(0, sand.low, 0), scale: new Vector3(1, swell, 1) },
      [coal.name]: {
        position: new Vector3(0, sand.low + (coal.low - sand.low) * swell, 0),
        scale: new Vector3(1, 1 + (swell - 1) * 0.45, 1),
      },
      specks: when(!washes),
      'clean-drops': when(!washes),
      germs: when(!washes),
      wash: when(washes),
    }
  }
  return { bodies: bodies as Body[], pose, frames: FRAMES, jumps: JUMPS }
}
