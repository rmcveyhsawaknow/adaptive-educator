// A slice of an earth dam with a lake on its left. It is built in thin layers around a core of clay. The cut runs across
// the dam, so that its section shows. Each solid has a back and a front half with a face of its own, a little on each
// side of the cut, so that the section keeps the real colors. Sizes and motion are in earth-dam-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  Shape,
  ExtrudeGeometry,
  SphereGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, workshop } from './parts.ts'
import {
  arrowAt,
  ARROWS,
  CORE,
  DRAIN,
  dropAt,
  DROPS,
  FILTER,
  FRAMES,
  FULL,
  GRAIN,
  grainsAt,
  GROUND,
  HIGH,
  isCarried,
  isWeight,
  JUMPS,
  lakeAt,
  lakeSide,
  LOW,
  OUT,
  shareOf,
  TOE,
  valleySide,
  WAYS,
  wetAt,
} from './earth-dam-motion.ts'

const { PI, sin } = Math
/** One meter of the dam, in meters of the model */
const S = 0.0023
/** Half of the slice along the dam */
const DEEP = 30
/** The back half ends at -0.4 mm, and the front half starts at -0.3 mm. The cut lies between them. */
const BACK = -0.0004 / S
const FRONT = -0.0003 / S
const COLORS = {
  rock: 0x8d9196,
  soil: [0xb08a5a, 0x9f7a4c],
  clay: 0x8a4b38,
  filter: 0xe8d9a8,
  drain: 0x9aa3ab,
  stone: 0x74797e,
  grass: 0x5f9440,
  young: 0x86b850,
  road: 0xc9c4b8,
  lake: 0x2f86d6,
  wet: 0x6f5236,
  wetClay: 0x532a20,
  drop: 0x38b6ff,
  push: 0x1f4fc4,
  weight: 0xf0b323,
  grain: 0xd2502f,
  box: 0xd9dde0,
  truck: 0xd9402c,
  cab: 0xf2efe6,
  tire: 0x24282c,
}
type Line = readonly (readonly [x: number, y: number])[]

export function build(tier: Tier): StudySource {
  const { by, bodies, body: plain } = workshop(tier)
  const body = (part: string, name = part, unshaded = false) => {
    const add = plain(part, name, unshaded)
    return (
      geometry: BufferGeometry,
      surface: Piece['surface'],
      color: number,
      more: Partial<Piece> = {},
    ) => add(geometry.scale(S, S, S), surface, color, more)
  }
  const chance = (() => {
    let seed = 11
    return () => (seed = (seed * 16807) % 2147483647) / 2147483647
  })()
  /** A flat outline, made thick along the dam from z1 to z2 */
  const slab = (line: Line, z1: number, z2: number) =>
    new ExtrudeGeometry(new Shape(line.map(([x, y]) => new Vector2(x, y))), {
      depth: z2 - z1,
      bevelEnabled: false,
    }).translate(0, 0, z1)
  /** Both halves of an outline that runs through the whole slice */
  const both = (add: ReturnType<typeof body>, line: Line, surface: Piece['surface'], color: number) => {
    add(slab(line, -DEEP, BACK), surface, color)
    add(slab(line, FRONT, DEEP), surface, color)
  }

  // --- The ground, with a trench for the core ---
  const { half, foot, top } = CORE
  both(
    body('rock', 'rock', true),
    [
      [GROUND.from, GROUND.deep],
      [GROUND.to, GROUND.deep],
      [GROUND.to, 0],
      [half, 0],
      [half, foot],
      [-half, foot],
      [-half, 0],
      [GROUND.from, 0],
    ],
    'bone',
    COLORS.rock,
  )

  // --- The dam, layer by layer ---
  both(
    body('core', 'core', true),
    [
      [-half, foot],
      [half, foot],
      [half, top],
      [-half, top],
    ],
    'bone',
    COLORS.clay,
  )
  const fill = body('shoulders', 'shoulders', true)
  const levels = [0, 3, 6, 9, 12, 15, 18, 21, 24, FILTER.top, top, HIGH]
  levels.slice(1).forEach((high, i) => {
    const [low, color] = [levels[i]!, COLORS.soil[i % 2]!]
    if (low >= top)
      return both(
        fill,
        [
          [lakeSide(low), low],
          [valleySide(low), low],
          [valleySide(high), high],
          [lakeSide(high), high],
        ],
        'bone',
        color,
      )
    both(
      fill,
      [
        [lakeSide(low), low],
        [-half, low],
        [-half, high],
        [lakeSide(high), high],
      ],
      'bone',
      color,
    )
    const from = low >= FILTER.top ? half : DRAIN.to
    const start = Math.max(low, DRAIN.flat)
    both(
      fill,
      [
        [from, start],
        [valleySide(start), start],
        [valleySide(high), high],
        [from, high],
      ],
      'bone',
      color,
    )
  })
  both(
    body('filter', 'filter', true),
    [
      [FILTER.from, 0],
      [FILTER.to, 0],
      [FILTER.to, FILTER.top],
      [FILTER.from, FILTER.top],
    ],
    'bone',
    COLORS.filter,
  )
  both(
    body('drain', 'drain', true),
    [
      [DRAIN.from, 0],
      [TOE.valley, 0],
      [valleySide(DRAIN.flat), DRAIN.flat],
      [DRAIN.to, DRAIN.flat],
      [DRAIN.to, FILTER.top],
      [DRAIN.from, FILTER.top],
    ],
    'bone',
    COLORS.drain,
  )

  // --- What covers it ---
  const stones = body('stones')
  const size = by(2.1, 1.35, 1.1)
  for (let y = 14.5; y < HIGH - 0.6; y += size * 0.58)
    for (let z = -DEEP + size; z < DEEP - size / 2; z += size * 1.75) {
      const at = z + (chance() - 0.5) * size * 0.5
      if (Math.abs(at) < size * 1.2 + 0.3) continue
      stones(
        new IcosahedronGeometry(size * (0.85 + 0.3 * chance()), 0)
          .rotateY(chance() * 6)
          .rotateX(chance() * 6)
          .translate(lakeSide(y) - 0.1, y + 0.35, at),
        'bone',
        chance() > 0.5 ? COLORS.stone : COLORS.rock,
      )
    }
  const grass = body('grass')
  const [g1, g2] = [DRAIN.flat + 0.3, HIGH - 0.2]
  both(
    grass,
    [
      [valleySide(g1) - 0.02, g1],
      [valleySide(g1) + 1.4, g1],
      [valleySide(g2) + 1.4, g2],
      [valleySide(g2) - 0.02, g2],
    ],
    'leaf',
    COLORS.grass,
  )
  for (let i = 0; i < by(90, 420, 900); i++) {
    const y = g1 + 0.5 + chance() * (g2 - g1 - 1.5)
    const z = (chance() * 2 - 1) * (DEEP - 1)
    if (Math.abs(z) < 1) continue
    grass(
      new ConeGeometry(0.45, 1.6 + chance(), 3)
        .rotateZ((chance() - 0.5) * 0.7)
        .translate(valleySide(y) + 1.4, y + 0.7, z),
      'leaf',
      i % 2 ? COLORS.grass : COLORS.young,
    )
  }
  const road = body('road', 'road', true)
  both(
    road,
    [
      [-3.4, HIGH],
      [3.4, HIGH],
      [3.2, HIGH + 0.5],
      [-3.2, HIGH + 0.5],
    ],
    'bone',
    COLORS.road,
  )
  const truck = body('truck')
  const at = -15
  truck(new BoxGeometry(2.5, 2.7, 5.6).translate(0, HIGH + 2.75, at - 1.2), 'paint', COLORS.truck)
  truck(new BoxGeometry(2.4, 2.1, 2).translate(0, HIGH + 2.45, at + 2.8), 'paint', COLORS.cab)
  for (const x of [-1.1, 1.1])
    for (const z of [-3, -1.6, 2.8])
      truck(
        new CylinderGeometry(0.55, 0.55, 0.5, by(8, 14, 20))
          .rotateZ(PI / 2)
          .translate(x, HIGH + 1.06, at + z),
        'paint',
        COLORS.tire,
      )

  // --- Water: the lake, and where the soil is full of it ---
  /** Between the slope and a wall at `far`, with its level moved from FULL to `to` */
  const falling = (far: number, to: number) => (point: Vector3) => {
    const [x, y] = [point.x / S, point.y / S]
    const u = (x - far) / (lakeSide(y) - far)
    const high = (y * to) / FULL
    point.x = (far + u * (lakeSide(high) - far)) * S
    point.y = high * S
    return point
  }
  const lake = body('lake', 'lake', true)
  both(
    lake,
    [
      [GROUND.from, 0.05],
      [lakeSide(0.05) - 0.3, 0.05],
      [lakeSide(FULL) - 0.3, FULL],
      [GROUND.from, FULL],
    ],
    'glass',
    COLORS.lake,
  )
  bodies.at(-1)!.morphs = [falling(GROUND.from, LOW)]
  /** Thin plates on the section, so that the wet part shows */
  const plate = [BACK, BACK + 0.35] as const
  body('wet-soil', 'wet-shoulder', true)(
    slab(
      [
        [TOE.lake + 0.2, 0],
        [-half - 0.05, 0],
        [-half - 0.05, FULL],
        [lakeSide(FULL) + 0.2, FULL],
      ],
      ...plate,
    ),
    'bone',
    COLORS.wet,
  )
  bodies.at(-1)!.morphs = [falling(-half, LOW)]
  body('wet-soil', 'wet-core', true)(
    slab(
      [
        [-half + 0.05, foot + 0.05],
        [half - 0.05, foot + 0.05],
        [half - 0.05, OUT],
        [-half + 0.05, FULL],
      ],
      ...plate,
    ),
    'bone',
    COLORS.wetClay,
  )

  // --- Arrows, with their tip at 0 ---
  const arrow = (
    add: ReturnType<typeof body>,
    long: number,
    thick: number,
    turn: number,
    color: number,
  ) => {
    const head = Math.min(long * 0.45, thick * 3.4)
    for (const piece of [
      new CylinderGeometry(thick, thick, long - head, by(8, 14, 20)).translate(
        0,
        -head - (long - head) / 2,
        0,
      ),
      new ConeGeometry(thick * 2.2, head, by(10, 18, 28)).translate(0, -head / 2, 0),
    ])
      add(piece.rotateZ(turn), 'paint', color)
  }
  for (const y of ARROWS)
    arrow(body('push-arrows', `push-${y}`, true), arrowAt(y, 0), 1, -PI / 2, COLORS.push)
  const weight = body('weight-arrow', 'weight-arrow', true)
  arrow(weight, 19, 1.5, PI, COLORS.weight)

  // --- Water that seeps, and grains that it takes along ---
  const DROP = 1.4
  for (let way = 0; way < WAYS.length; way++)
    for (let i = 0; i < DROPS; i++)
      body('seepage', `drop-${way}-${i}`, true)(
        new SphereGeometry(DROP, by(8, 14, 20), by(6, 10, 14)),
        'paint',
        COLORS.drop,
        { smooth: true },
      )
  const grains = body('grains', 'grains', true)
  for (const y of [1.4, 4, 6.3, 8.4, 10.6])
    grains(
      new IcosahedronGeometry(GRAIN, by(0, 1, 1)).translate(half - GRAIN - 0.1, y, 0.9),
      'paint',
      COLORS.grain,
    )

  // --- The box where the water is measured, with a V cut into its end ---
  const box = body('measuring-box')
  const [x2, wide, tall, level] = [95, 5, 4.2, 2.45]
  // It starts on the slope of the drain, so that the water runs from the gravel into it
  const x1 = valleySide(2)
  box(
    new BoxGeometry(x2 - TOE.valley, 0.4, wide * 2).translate((TOE.valley + x2) / 2, 0.22, 0),
    'paint',
    COLORS.box,
  )
  for (const side of [-1, 1])
    box(
      slab(
        [
          [TOE.valley, 0.02],
          [x2, 0.02],
          [x2, tall + 0.44],
          [x1, tall + 0.44],
          [x1, 2],
        ],
        side * (wide - 0.2) - 0.2,
        side * (wide - 0.2) + 0.2,
      ),
      'paint',
      COLORS.box,
    )
  box(
    new ExtrudeGeometry(
      new Shape(
        [
          [-wide + 0.45, 0.44],
          [wide - 0.45, 0.44],
          [wide - 0.45, tall + 0.44],
          [2.6, tall + 0.44],
          [0, 1.7],
          [-2.6, tall + 0.44],
          [-wide + 0.45, tall + 0.44],
        ].map(([z, y]) => new Vector2(z, y)),
      ),
      { depth: 0.4, bevelEnabled: false },
    )
      .rotateY(PI / 2)
      .translate(x2 - 0.4, 0, 0),
    'paint',
    COLORS.box,
  )
  const pool = body('box-water', 'box-water', true)
  pool(
    slab(
      [
        [valleySide(0.46) + 0.05, 0.46],
        [x2 - 0.45, 0.46],
        [x2 - 0.45, level],
        [valleySide(level) + 0.05, level],
      ],
      -wide + 0.45,
      wide - 0.45,
    ),
    'glass',
    COLORS.lake,
  )
  pool(
    new CylinderGeometry(0.3, 0.45, level, by(6, 10, 16)).translate(x2 + 0.6, level / 2 + 0.05, 0),
    'paint',
    COLORS.drop,
  )

  const pose = (phase: number): Record<string, Pose> => {
    const poses: Record<string, Pose> = {
      lake: { morphs: [(FULL - lakeAt(phase)) / (FULL - LOW)] },
      'wet-shoulder': { morphs: [(FULL - wetAt(phase)) / (FULL - LOW)] },
      'weight-arrow': isWeight(phase)
        ? { position: new Vector3(-9.5, 5, 2.2).multiplyScalar(S) }
        : { ...HIDDEN, position: new Vector3(-9.5, 5, 2.2).multiplyScalar(S) },
      grains: isCarried(phase) ? { position: new Vector3(grainsAt(phase) * S, 0, 0) } : HIDDEN,
    }
    for (const y of ARROWS) {
      const long = arrowAt(y, phase) / arrowAt(y, 0)
      poses[`push-${y}`] = {
        position: new Vector3(lakeSide(y) - 0.6, y, 2.1).multiplyScalar(S),
        scale: long > 0.02 ? new Vector3(long, 1, 1) : HIDDEN.scale!,
      }
    }
    for (let way = 0; way < WAYS.length; way++)
      for (let i = 0; i < DROPS; i++) {
        const part = shareOf(way, i, phase)
        const [x, y] = dropAt(way, part)
        // It grows at the start of its way and shrinks at the end.
        const now = Math.max(1e-5, sin(PI * Math.min(0.5, Math.min(part, 1 - part) * 14)))
        poses[`drop-${way}-${i}`] = {
          position: new Vector3(x, y, 1.3).multiplyScalar(S),
          scale: new Vector3(now, now, now),
        }
      }
    return poses
  }
  return { bodies: bodies as Body[], pose, frames: FRAMES, jumps: JUMPS }
}
