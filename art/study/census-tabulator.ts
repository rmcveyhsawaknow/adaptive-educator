// The tabulating machine of Herman Hollerith, as it was used for the US census of 1890, as a small model. The cut goes
// through the press, so that the pins, the card and the cups of mercury show. How it moves is in census-tabulator-motion.ts.
import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  Path,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three'
import {
  CARD,
  cardAt,
  columnAt,
  countAt,
  currentAt,
  DESK,
  HOLES,
  lidAt,
  openAt,
  PINS,
  PLATE,
  slotAt,
  SORT,
  tipAt,
} from './census-tabulator-motion.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, turned, workshop, type Point } from './parts.ts'

const { PI } = Math

const COLORS = {
  oak: 0x9a6233,
  dark: 0x6f4323,
  rubber: 0x2d2b2a,
  hole: 0x0f0f10,
  mercury: 0xc9d0d6,
  steel: 0xaeb5bb,
  brass: 0xd2a84a,
  card: 0xecd9a4,
  face: 0xf5efdf,
  ink: 0x23252b,
  wire: 0x3f7d58,
  coil: 0xb5622f,
  glass: 0x7fa6a0,
  spark: 0xffc52e,
  live: 0xc4382c,
}

const DIALS = { columns: 10, rows: 4, apart: 0.0192, r: 0.008, left: -0.1049, low: 0.196, front: -0.058 }
const dialAt = (column: number, row: number): [number, number] => [
  DIALS.left + column * DIALS.apart,
  DIALS.low + row * 0.0205,
]
/** The dials that count this card, one for each hole. */
const LIVE = [dialAt(1, 2), dialAt(4, 1), dialAt(6, 3)] as const
const isLive = (x: number, y: number) => LIVE.some(([a, b]) => a === x && b === y)

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, bar, tube } = workshop(tier)
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  const shapeOf = (points: readonly (readonly [number, number])[]) =>
    new Shape(points.map(([x, y]) => new Vector2(x, y)))

  // --- Desk ---
  const desk = body('desk')
  desk(box(DESK.left, DESK.right, DESK.top - 0.008, DESK.top, DESK.back, DESK.front), 'wood', COLORS.oak)
  for (const x of [DESK.left + 0.008, DESK.right - 0.008])
    for (const z of [DESK.back + 0.008, DESK.front - 0.008])
      desk(box(x - 0.006, x + 0.006, 0, DESK.top - 0.0083, z - 0.006, z + 0.006), 'wood', COLORS.dark)
  desk(box(DESK.left + 0.0145, DESK.right - 0.0145, 0.014, 0.018, -0.082, -0.03), 'wood', COLORS.dark)

  // --- Case with the dials ---
  const [caseLow, caseHigh] = [DESK.top + 0.0003, 0.274]
  const [caseLeft, caseRight] = [DESK.left + 0.004, DESK.right - 0.004]
  const cabinet = body('case')
  cabinet(box(caseLeft, caseRight, caseLow, caseHigh, DIALS.front - 0.004, DIALS.front), 'wood', COLORS.oak)
  cabinet(box(caseLeft, caseRight, caseLow, caseHigh, -0.099, -0.096), 'wood', COLORS.oak)
  for (const x of [caseLeft, caseRight - 0.004])
    cabinet(box(x, x + 0.004, caseLow, caseHigh, -0.0957, DIALS.front - 0.0043), 'wood', COLORS.dark)
  cabinet(
    box(
      caseLeft - 0.003,
      caseRight + 0.003,
      caseHigh + 0.0003,
      caseHigh + 0.006,
      -0.0995,
      DIALS.front + 0.003,
    ),
    'wood',
    COLORS.dark,
  )

  const dials = body('dials')
  const still = body('dials', 'still-hands')
  const magnets = body('magnets')
  const sides = by(12, 28, 44)
  const hand = (long: number, wide: number, z: number) =>
    box(-wide / 2, wide / 2, -0.001, long, z, z + 0.0004)
  for (let row = 0; row < DIALS.rows; row++)
    for (let column = 0; column < DIALS.columns; column++) {
      const [x, y] = dialAt(column, row)
      const live = isLive(x, y)
      dials(
        new CylinderGeometry(DIALS.r + 0.0008, DIALS.r + 0.0008, 0.002, sides, 1, true)
          .rotateX(PI / 2)
          .translate(x, y, DIALS.front + 0.0011),
        'brass',
        COLORS.brass,
      )
      dials(
        new CircleGeometry(DIALS.r + 0.0008, sides).translate(x, y, DIALS.front + 0.0021),
        'ceramic',
        COLORS.face,
      )
      const ticks = by(4, 10, 20)
      for (let i = 0; i < ticks; i++)
        dials(
          box(-0.00025, 0.00025, DIALS.r - 0.002, DIALS.r - 0.0002, 0, 0.0002)
            .rotateZ((i / ticks) * 2 * PI)
            .translate(x, y, DIALS.front + 0.0021),
          'paint',
          COLORS.ink,
        )
      if (!live) {
        still(hand(0.0065, 0.0008, 0).translate(x, y, DIALS.front + 0.0024), 'paint', COLORS.ink)
        still(hand(0.004, 0.0012, 0).translate(x, y, DIALS.front + 0.0029), 'paint', COLORS.ink)
      }
      const coil = new CylinderGeometry(0.004, 0.004, 0.012, by(6, 14, 22)).rotateX(PI / 2)
      magnets(coil.translate(x, y - 0.002, -0.074), 'brass', COLORS.coil)
    }
  LIVE.forEach(([x, y], i) => {
    still(hand(0.004, 0.0012, 0).translate(x, y, DIALS.front + 0.0024), 'paint', COLORS.ink)
    body('dials', `hand-${i}`)(hand(0.0068, 0.0015, 0), 'paint', COLORS.live)
  })

  // --- Plate with cups. The row at the cut is a comb, so that its cups are open to see ---
  const plate = body('plate')
  const [low, high] = [DESK.top + 0.0003, PLATE.top]
  const [left, right] = [PLATE.x - PLATE.wide / 2, PLATE.x + PLATE.wide / 2]
  const cup = 0.003
  const teeth: [number, number][] = [
    [left, low],
    [right, low],
    [right, high],
  ]
  for (let i = PINS.columns - 1; i >= 0; i--) {
    const x = PLATE.x + columnAt(i)
    teeth.push([x + cup, high], [x + cup, high - PLATE.cup], [x - cup, high - PLATE.cup], [x - cup, high])
  }
  teeth.push([left, high])
  plate(extruded(shapeOf(teeth), 2 * cup, 0, 1), 'rubber', COLORS.rubber)
  plate(box(left, right, low, high, -PLATE.half, -cup - 0.0002), 'rubber', COLORS.rubber)
  plate(box(left, right, low, high, cup + 0.0002, PLATE.half), 'rubber', COLORS.rubber)
  const cups = body('cups')
  for (let i = 0; i < PINS.columns; i++) {
    const x = PLATE.x + columnAt(i)
    cups(
      box(
        x - cup + 0.0002,
        x + cup - 0.0002,
        high - PLATE.cup + 0.0002,
        high - PLATE.cup + PLATE.fill,
        -cup,
        cup,
      ),
      'machined',
      COLORS.mercury,
    )
    for (const z of PINS.rows)
      if (z !== 0)
        cups(
          new CircleGeometry(cup, by(6, 14, 20)).rotateX(-PI / 2).translate(x, high + 0.0001, z),
          'machined',
          COLORS.mercury,
        )
  }

  // --- Press: a box on two posts, with a lever. The pins slide in it ---
  const press = body('press')
  const wide = PLATE.wide / 2 - 0.0035
  const deep = 0.028
  const [floor, top] = [0.0105, 0.05]
  press(box(-wide, wide, top - 0.003, top, -deep, deep), 'brass', COLORS.brass)
  for (const side of [-1, 1]) {
    press(
      box(side * wide - 0.0012, side * wide + 0.0012, floor, top - 0.0032, -deep, deep),
      'brass',
      COLORS.brass,
    )
    press(
      box(-wide + 0.0015, wide - 0.0015, floor, top - 0.0032, side * deep - 0.0012, side * deep + 0.0012),
      'brass',
      COLORS.brass,
    )
  }
  press(
    bar([wide - 0.006, top + 0.002, -0.004], [wide - 0.006, top + 0.012, 0.066], 0.0018),
    'machined',
    COLORS.steel,
  )
  press(
    new SphereGeometry(0.0045, by(8, 18, 28), by(5, 12, 18)).translate(wide - 0.006, top + 0.012, 0.068),
    'wood',
    COLORS.dark,
  )
  const posts = body('plate', 'posts')
  for (const side of [-1, 1])
    posts(
      bar(
        [PLATE.x + side * (wide + 0.0032), high, -0.0305],
        [PLATE.x + side * (wide + 0.0032), high + 0.088, -0.0305],
        0.0014,
      ),
      'machined',
      COLORS.steel,
    )

  // --- Pins ---
  const through = body('pins', 'through')
  const stopped = body('pins', 'stopped')
  for (let i = 0; i < PINS.columns; i++)
    for (const z of PINS.rows) {
      const goes = z === 0 && HOLES.some((h) => h === i)
      const pin = bar([columnAt(i), 0, z], [columnAt(i), PINS.long, z], 0.0014, 0.0014, by(5, 10, 16))
      ;(goes ? through : stopped)(pin, 'machined', goes ? COLORS.live : COLORS.steel)
    }

  // --- Card, with one corner cut off ---
  const [w, d] = [CARD.wide / 2, CARD.deep / 2]
  const outline = shapeOf([
    [-w, -d],
    [w, -d],
    [w, d],
    [-w + 0.009, d],
    [-w, d - 0.009],
  ])
  for (const i of HOLES) outline.holes.push(new Path().absarc(columnAt(i), 0, 0.0024, 0, 2 * PI, true))
  body('card')(extruded(outline, CARD.thick, 0, by(4, 10, 16)).rotateX(-PI / 2), 'paint', COLORS.card)

  // --- Wires from the cups under the desk to the magnets, and the battery ---
  const wires = body('wires')
  const under = DESK.top - 0.013
  const ways = LIVE.map(([x, y], i) => {
    const from = PLATE.x + columnAt(HOLES[i]!)
    const lane = -0.0785 - i * 0.004
    const points: Point[] = [
      [from, high - PLATE.cup - 0.0002, 0.0008],
      [from, under + 0.006, 0.0008],
      [from, under - i * 0.004, -0.006],
      [from, under - i * 0.004, -0.045],
      [x, under - i * 0.004, lane],
      [x, under + 0.03, lane],
      [x, y - 0.006, -0.0805],
    ]
    return smoothPath(points)
  })
  for (const way of ways) wires(tube(way, 0.0009, by(22, 60, 100), by(4, 8, 12)), 'plastic', COLORS.wire)
  const battery = body('battery')
  for (const x of [-0.09, -0.06, -0.03]) {
    battery(
      new CylinderGeometry(0.011, 0.011, 0.036, by(10, 24, 36)).translate(x, 0.0365, -0.056),
      'ceramic',
      COLORS.glass,
    )
    battery(
      new CylinderGeometry(0.003, 0.003, 0.008, by(6, 14, 20)).translate(x, 0.0587, -0.056),
      'machined',
      COLORS.steel,
    )
  }
  battery(
    bar([-0.09, 0.06, -0.056], [-0.03, 0.06, -0.056], 0.0009, 0.0009, by(4, 8, 12)),
    'plastic',
    COLORS.wire,
  )
  battery(
    tube(
      smoothPath([
        [-0.03, 0.06, -0.056],
        [-0.015, 0.078, -0.056],
        [0.0, 0.0918, -0.05],
      ]),
      0.0009,
      by(8, 20, 36),
      by(4, 8, 12),
    ),
    'plastic',
    COLORS.wire,
  )
  const SPARKS = 3
  LIVE.forEach((_, i) => {
    for (let k = 0; k < SPARKS; k++)
      body('current', `spark-${i}-${k}`)(
        new SphereGeometry(0.0034, by(6, 14, 20), by(4, 10, 14)),
        'paint',
        COLORS.spark,
      )
  })

  // --- Bell ---
  const bell = body('bell')
  const bellAt = [caseRight - 0.02, caseHigh + 0.0063, -0.07] as const
  bell(
    new SphereGeometry(0.0105, by(10, 26, 40), by(4, 10, 16), 0, 2 * PI, 0, PI / 2).translate(...bellAt),
    'brass',
    COLORS.brass,
  )
  bell(
    new CircleGeometry(0.0105, by(10, 26, 40)).rotateX(PI / 2).translate(...bellAt),
    'brass',
    COLORS.brass,
  )
  bell(
    new CylinderGeometry(0.0014, 0.0014, 0.003, by(6, 12, 18)).translate(
      bellAt[0],
      bellAt[1] + 0.0118,
      bellAt[2],
    ),
    'machined',
    COLORS.steel,
  )

  // --- Box for sorting ---
  const sorter = body('sorter')
  const lids = body('lids', 'closed-lids')
  const [sLeft, sRight] = [SORT.left, SORT.left + SORT.wide * SORT.columns]
  const [sBack, sFront] = [SORT.back, SORT.back + SORT.slot * SORT.rows]
  const sLow = SORT.top - 0.05
  sorter(
    box(sLeft - 0.003, sRight + 0.003, sLow - 0.003, sLow, sBack - 0.003, sFront + 0.003),
    'wood',
    COLORS.dark,
  )
  for (const [x0, x1] of [
    [sLeft - 0.003, sLeft],
    [sRight, sRight + 0.003],
  ] as const)
    sorter(box(x0, x1, sLow + 0.0002, SORT.top, sBack - 0.003, sFront + 0.003), 'wood', COLORS.oak)
  for (const [z0, z1] of [
    [sBack - 0.003, sBack],
    [sFront, sFront + 0.003],
  ] as const)
    sorter(box(sLeft + 0.0002, sRight - 0.0002, sLow + 0.0002, SORT.top, z0, z1), 'wood', COLORS.oak)
  sorter(
    box(
      sLeft + SORT.wide - 0.0008,
      sLeft + SORT.wide + 0.0008,
      sLow + 0.0002,
      SORT.top - 0.0008,
      sBack + 0.0002,
      sFront - 0.0002,
    ),
    'wood',
    COLORS.dark,
  )
  for (const x of [sLeft + 0.004, sRight - 0.004])
    for (const z of [sBack + 0.004, sFront - 0.004])
      sorter(box(x - 0.005, x + 0.005, 0, sLow - 0.0033, z - 0.005, z + 0.005), 'wood', COLORS.dark)
  const lid = () => box(0.0015, SORT.wide - 0.0015, 0, 0.0014, 0.0004, SORT.slot - 0.0004)
  for (let column = 0; column < SORT.columns; column++)
    for (let row = 0; row < SORT.rows; row++) {
      if (row > 0 && column === 0)
        sorter(
          box(
            sLeft + 0.0002,
            sRight - 0.0002,
            sLow + 0.0002,
            SORT.top - 0.001,
            sBack + row * SORT.slot - 0.0004,
            sBack + row * SORT.slot + 0.0004,
          ),
          'wood',
          COLORS.dark,
        )
      if (column === 0 && row === SORT.open) continue
      lids(
        lid().translate(sLeft + column * SORT.wide, SORT.top + 0.0003, sBack + row * SORT.slot),
        'brass',
        COLORS.brass,
      )
    }
  body('lids', 'open-lid')(lid(), 'brass', COLORS.live)

  const pose = (phase: number): Record<string, Pose> => {
    const card = cardAt(phase)
    const made: Record<string, Pose> = {
      press: { position: new Vector3(PLATE.x, PLATE.top + openAt(phase), 0) },
      through: { position: new Vector3(PLATE.x, PLATE.top + tipAt(phase, true), 0) },
      stopped: { position: new Vector3(PLATE.x, PLATE.top + tipAt(phase, false), 0) },
      card: card.size
        ? {
            position: new Vector3(card.x, card.y, card.z),
            rotation: turned('x', card.turn),
            scale: new Vector3(card.size, card.size, card.size),
          }
        : HIDDEN,
      'open-lid': {
        position: new Vector3(sLeft, SORT.top + 0.0003, slotAt(SORT.open) - SORT.slot / 2),
        rotation: turned('x', -lidAt(phase)),
      },
    }
    LIVE.forEach(([x, y], i) => {
      made[`hand-${i}`] = {
        position: new Vector3(x, y, DIALS.front + 0.003),
        rotation: turned('z', (-2 * PI * countAt(phase)) / 10),
      }
      const size = currentAt(phase)
      for (let k = 0; k < SPARKS; k++) {
        const share = (k / SPARKS + phase * 12) % 1
        made[`spark-${i}-${k}`] =
          size > 0.01
            ? { position: ways[i]!.getPointAt(share), scale: new Vector3(size, size, size) }
            : HIDDEN
      }
    })
    return made
  }
  return { bodies, pose, frames: 240 }
}
