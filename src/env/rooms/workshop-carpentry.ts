import { Group } from 'three'
import { PANEL, sheetSizes, tiltOf, volumeOf, type CARPENTRY } from '../equipment/carpentry'
import { gloves, type Model } from '../equipment/models'
import { plate } from '../equipment/plate'
import { remade } from '../equipment/rig-parts'
import { placed, WALL, type Bay } from '../equipment/shop'
import { COLOR, Kit, SAFETY, SIZE, type Vec3 } from '../look'
import { table } from './furniture'
import { loose, type View } from './workshop-trades'

// How the house frame, the slab and the window look. The rules are in equipment/carpentry.ts.

type EquipmentId = keyof typeof CARPENTRY
const { PI } = Math
const BENCH = SIZE.benchHeight
const LYING: Vec3 = [0, 0, PI / 2]
const FACING: Vec3 = [PI / 2, 0, 0]

export const CARPENTRY_MODELS: Partial<Record<EquipmentId, Model>> = {
  // Its drawing changes, so the view adds it.
  'drawing-set': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.52, 0.38, 0.008], COLOR.paper, { turn: [0, 0, 0.03] })
        .box([0.52, 0.38, 0.008], COLOR.paper, { at: [0, 0, 0.006] })
        .box([0.02, 0.38, 0.014], COLOR.denim, { at: [-0.25, 0, 0.006] }),
  },
  'waterproof-gloves': { pose: 'flat', draw: (kit) => gloves(kit, COLOR.leaf, 0.14) },
  // The view adds the board, which turns with its crown.
  joist: { pose: 'standing', draw: (kit) => bowed(kit, 0.04) },
}

/** A board on its edge, higher in the middle. */
function bowed(kit: Kit, y: number): Kit {
  for (const [i, up] of [0, 0.004, 0.006, 0.004, 0].entries())
    kit.box([0.108, 0.06, 0.02], COLOR.pine, { at: [(i - 2) * 0.106, y + up - 0.005, 0] })
  return kit
}

/** `high` and `long` are the most that a flight may take up. */
const STAIR = { high: 0.97, long: 1.6, landing: 0.62, deep: 0.5 }
const ROOF = { wide: 1.45, wall: 0.3, deep: 0.7 }
/** The hole for the stairs, in inches along the panel. It lies clear of the missing joist. */
const HOLE = { from: 60, to: 84 }
const FLOOR = { inch: 0.0112, long: 120, deep: 0.56, high: 0.24, tall: 0.07 }

function houseFrame(): Bay {
  const landing = new Kit()
    .box([0.3, 0.02, STAIR.deep], COLOR.oak, { at: [STAIR.landing + 0.12, 0.01, 0] })
    .box([0.02, 0.2, STAIR.deep], COLOR.pine, { at: [STAIR.landing + 0.26, 0.1, 0] })
  const walls = new Kit()
  for (const side of [-1, 1]) {
    const x = side * (ROOF.wide / 2 - 0.03)
    for (const y of [0.02, ROOF.wall - 0.02])
      walls.box([0.06, 0.04, ROOF.deep], COLOR.pine, { at: [x, y, 0] })
    for (const z of [-0.33, 0, 0.33])
      walls.box([0.06, ROOF.wall - 0.08, 0.03], COLOR.pine, { at: [x, ROOF.wall / 2, z] })
  }
  const { inch, long, deep, high, tall } = FLOOR
  const frame = new Kit()
  for (const z of [-deep / 2, deep / 2])
    frame.box([long * inch, tall, 0.02], COLOR.oak, { at: [0, high, z] })
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      frame.box([0.12, high - tall / 2, 0.12], COLOR.concrete, {
        at: [x * (long * inch * 0.46), (high - tall / 2) / 2, z * deep * 0.38],
      })
  return {
    wall: COLOR.sky,
    ground: COLOR.sandstone,
    build(kit) {
      for (let i = 0; i < 12; i++)
        kit.ball(0.36 + (i % 3) * 0.12, COLOR.leaf, { at: [-2.4 + i * 0.44, 0.1, WALL - 0.2] })
      table(kit, [-0.17, 0, -2.2], [0.95, BENCH, 0.6], COLOR.pine, COLOR.oak)
    },
    fixed: {
      'stair-frame': placed(landing, [-1.45, 0, -1.9]),
      'roof-frame': placed(walls, [1.22, 0, -2.1]),
      'floor-frame': placed(frame, [0.98, 0, -1.1]),
    },
    slots: { 'floor-frame': [{ at: [0, high - 0.04, 0], turn: [0, PI / 2, 0] }] },
    board: [-0.17, 1.6, WALL + 0.03],
    bench: { at: [-0.17, BENCH, -2.2], width: 0.9, depth: 0.55 },
    shadows: [
      { at: [-0.17, 0, -2.2], size: [1.2, 0.8] },
      { at: [-1.5, 0, -1.9], size: [1.9, 0.7] },
      { at: [0.98, 0, -1.1], size: [1.6, 0.8] },
    ],
    lamp: [-0.2, 2.4, -1],
    view: { eye: [0, 1.75, 2.6], target: [0, 1, -1.9] },
  }
}

/** The thickness of the slab is drawn four times as large as its length. */
const SLAB = { wide: 1.5, inch: 0.04 }
/** The middle of the opening for the window, and its size */
const OPENING = { y: 1.3, wide: 0.84, high: 1.12 }

function slabAndWindow(): Bay {
  const gloves = CARPENTRY_MODELS['waterproof-gloves']!.draw(new Kit())
  const ground = new Kit().box([SLAB.wide + 0.2, 0.012, 1.3], COLOR.oak, { at: [0, 0.006, 0] })
  const { wide, high } = OPENING
  const opening = new Kit()
  for (const side of [-1, 1]) {
    opening.box([0.04, high + 0.08, 0.1], COLOR.pine, { at: [side * (wide / 2 + 0.02), 0, 0] })
    opening.box([wide, 0.04, 0.1], COLOR.pine, { at: [0, side * (high / 2 + 0.02), 0] })
  }
  return {
    wall: COLOR.sky,
    ground: COLOR.sandstone,
    build(kit) {
      for (let i = 0; i < 6; i++)
        kit.ball(0.36 + (i % 3) * 0.1, COLOR.leaf, { at: [-2.4 + i * 0.5, 0.1, WALL - 0.2] })
      // The wall around the opening
      const [x, y] = [1.45, OPENING.y]
      for (const side of [-1, 1]) {
        kit.box([0.36, 2.4, 0.08], COLOR.cream, { at: [x + side * (wide / 2 + 0.22), 1.2, -2.3] })
        const [from, to] = side < 0 ? [0, y - high / 2 - 0.04] : [y + high / 2 + 0.04, 2.4]
        kit.box([wide + 0.1, to - from, 0.08], COLOR.cream, { at: [x, (from + to) / 2, -2.3] })
      }
      kit
        .box([0.24, 0.05, 0.04], COLOR.oak, { at: [-0.65, 1.72, WALL + 0.03] })
        .cylinder(
          0.012,
          0.1,
          COLOR.steel,
          { at: [-0.65, 1.7, WALL + 0.09], turn: FACING, finish: 'metal' },
          6,
        )
      table(kit, [-1.7, 0, -2.15], [1.1, BENCH, 0.65], COLOR.pine, COLOR.oak)
    },
    fixed: {
      'slab-form': placed(ground, [-0.15, 0, -1.55]),
      'window-unit': placed(opening, [1.45, OPENING.y, -2.29]),
      'waterproof-gloves': placed(gloves, [-0.65, 1.55, WALL + 0.14]),
    },
    board: [-1.7, 1.7, WALL + 0.03],
    bench: { at: [-1.7, BENCH, -2.15], width: 1.05, depth: 0.6 },
    shadows: [
      { at: [-1.7, 0, -2.15], size: [1.3, 0.85] },
      { at: [1.45, 0, -2.2], size: [1.6, 0.4] },
    ],
    lamp: [-0.2, 2.4, -1],
    view: { eye: [0, 1.75, 2.6], target: [0, 1, -1.9] },
  }
}

/** A trench as a cut through the ground: a block of earth that stands on the floor. */
const CUT = { wide: 1.5, deep: 0.9, high: 0.62, gap: 0.52, foot: 0.085 }

function trenchSite(): Bay {
  const block = () => {
    const kit = new Kit()
    const { wide, deep, high, gap } = CUT
    for (const side of [-1, 1])
      kit
        .box([(wide - gap) / 2, high - 0.03, deep], COLOR.walnut, {
          at: [side * (gap + (wide - gap) / 2) * 0.5, (high - 0.03) / 2, 0],
        })
        .box([(wide - gap) / 2, 0.03, deep], COLOR.leaf, {
          at: [side * (gap + (wide - gap) / 2) * 0.5, high - 0.015, 0],
        })
    return kit
  }
  return {
    wall: COLOR.sky,
    ground: COLOR.sandstone,
    build(kit) {
      for (let i = 0; i < 12; i++)
        kit.ball(0.36 + (i % 3) * 0.12, COLOR.leaf, { at: [-2.4 + i * 0.44, 0.1, WALL - 0.2] })
      table(kit, [0, 0, -2.25], [0.7, BENCH, 0.5], COLOR.pine, COLOR.oak)
    },
    fixed: { trench: [placed(block(), [-1.15, 0, -1.6]), placed(block(), [1.15, 0, -1.6])] },
    board: [0, 1.65, WALL + 0.03],
    bench: { at: [0, BENCH, -2.25], width: 0.65, depth: 0.45 },
    shadows: [{ at: [-1.15, 0, -1.6], size: [1.8, 1.2] }],
    lamp: [0, 2.4, -1],
    view: { eye: [0, 1.75, 2.6], target: [0, 1, -1.9] },
  }
}

export const CARPENTRY_BAYS: Record<string, () => Bay> = {
  'trench-site': trenchSite,
  'slab-and-window': slabAndWindow,
  'house-frame': houseFrame,
}

// --- What changes ---

/** Lines on a sheet, from -1 to 1 across and up. */
const SHEETS: Record<string, { title: string; lines: number[][] }> = {
  'floor-plan': {
    title: 'Floor plan',
    lines: [
      [-0.8, -0.6, 0.8, -0.6, 0.8, 0.6, -0.8, 0.6, -0.8, -0.6],
      [-0.72, -0.5, 0.72, -0.5, 0.72, 0.5, -0.72, 0.5, -0.72, -0.5],
      [0.1, -0.5, 0.1, 0.05],
      [0.1, 0.3, 0.1, 0.5],
    ],
  },
  section: {
    title: 'Section',
    lines: [
      [-0.8, -0.62, 0.8, -0.62, 0.8, -0.5, -0.8, -0.5, -0.8, -0.62],
      [-0.7, -0.5, -0.7, 0.25, 0, 0.75, 0.7, 0.25, 0.7, -0.5],
      ...[-0.6, -0.36, -0.12, 0.12, 0.36, 0.6].map((x) => [x, -0.55, x + 0.12, -0.55]),
      [-0.7, -0.08, 0.7, -0.08],
      [-0.7, 0, 0.7, 0],
      ...[-0.45, -0.2, 0.05, 0.3, 0.55].map((x) => [x, -0.08, x, 0]),
    ],
  },
  'stair-detail': {
    title: 'Stairs',
    lines: [
      [
        -0.8,
        -0.6,
        ...[0, 1, 2, 3, 4, 5].flatMap((i) => [
          -0.6 + i * 0.2,
          -0.6 + i * 0.2,
          -0.6 + i * 0.2,
          -0.4 + i * 0.2,
        ]),
        0.8,
        0.6,
      ],
      [0.5, -0.6, 0.5, 0.6],
    ],
  },
  'roof-detail': {
    title: 'Roof',
    lines: [
      [-0.8, -0.1, 0, 0.6, 0.8, -0.1, -0.8, -0.1],
      [-0.7, -0.1, -0.7, -0.6],
      [0.7, -0.1, 0.7, -0.6],
      [0, 0.6, 0, -0.1],
    ],
  },
}

export const CARPENTRY_VIEWS: Partial<Record<EquipmentId, View>> = {
  'drawing-set'({ object, read }, world) {
    const page = plate(0.46, 0.35, 512, (context, scale) => {
      const { title, lines } = SHEETS[String(read('sheet'))] ?? SHEETS['floor-plan']!
      context.lineWidth = 0.004 * scale
      context.strokeStyle = context.fillStyle
      for (const line of lines) {
        context.beginPath()
        for (let i = 0; i < line.length; i += 2)
          context.lineTo(line[i]! * 0.21 * scale, (0.015 - line[i + 1]! * 0.13) * scale)
        context.stroke()
      }
      context.font = `600 ${0.023 * scale}px sans-serif`
      context.fillText(title, 0, -0.145 * scale)
      const { values } = world.thing(String(object.userData.thing))
      for (const [size, x, y] of sheetSizes(String(read('sheet')), values))
        context.fillText(size, x * 0.21 * scale, (0.015 - y * 0.13) * scale)
    })
    page.rotation.x = PI / 2
    page.position.set(0.012, 0, 0.0115)
    object.add(loose(page))
    let seen = read('sheet')
    return () => {
      if (seen === read('sheet')) return
      seen = read('sheet')
      page.write()
    }
  },
  'stair-frame'({ object, read }) {
    const part = remade(object)
    const { high, long, landing, deep } = STAIR
    return () => {
      const of = (property: string) => Number(read(property))
      const [risers, rise, run, total] = [of('risers'), of('rise'), of('run'), of('total-rise')]
      const even = read('even') === true
      part([risers, rise, run].join(), (kit) => {
        // A long flight is drawn smaller, so that all of it is in sight.
        const inch = Math.min(0.013, high / total, long / (risers * run))
        const top = total * inch
        kit
          .box([0.3, 0.04, deep], COLOR.oak, { at: [landing + 0.12, top - 0.02, 0] })
          .box([0.03, top - 0.04, 0.03], COLOR.pine, { at: [landing + 0.24, top / 2, deep / 2 - 0.02] })
          .box([0.03, top - 0.04, 0.03], COLOR.pine, { at: [landing + 0.24, top / 2, 0.02 - deep / 2] })
        for (let i = 1; i < risers; i++) {
          // The step before the landing is the last one, and the others go down from there.
          const x = landing - 0.03 - (risers - i - 0.5) * run * inch
          const y = i * rise * inch
          kit
            .box([run * inch + 0.012, 0.018, deep], COLOR.oak, { at: [x, y - 0.009, 0] })
            .box([0.01, rise * inch - 0.018, deep - 0.04], COLOR.pine, {
              at: [x - (run * inch) / 2 + 0.006, y - (rise * inch) / 2 - 0.009, 0],
            })
          for (const z of [-1, 1])
            kit.box([run * inch, Math.min(rise * inch * 1.6, y), 0.02], COLOR.walnut, {
              at: [x, y - 0.018 - Math.min(rise * inch * 1.6, y) / 2 + 0.009, z * (deep / 2 - 0.03)],
            })
        }
        if (!even)
          kit.box(
            [0.012, Math.max(Math.abs(total - (risers - 1) * rise) * inch, 0.01), 0.03],
            COLOR.coral,
            {
              at: [landing - 0.03, (top + (risers - 1) * rise * inch) / 2, deep / 2 + 0.02],
            },
          )
      })
    }
  },
  'roof-frame'({ object, read }) {
    const part = remade(object)
    return () => {
      const [pitch, rafter, span] = ['pitch', 'rafter', 'span'].map((property) => Number(read(property)))
      const inch = ROOF.wide / (span! * 12)
      part([pitch, rafter].join(), (kit) => {
        const slope = Math.atan(pitch! / 12)
        const ridge = ROOF.wall + ((ROOF.wide / 2) * pitch!) / 12
        const long = Math.min(rafter! * inch, 1.6)
        kit.box([0.024, 0.09, ROOF.deep + 0.06], COLOR.walnut, { at: [0, ridge - 0.02, 0] })
        kit.box([0.03, ridge - ROOF.wall - 0.06, 0.03], COLOR.pine, {
          at: [0, (ridge + ROOF.wall - 0.06) / 2, -ROOF.deep / 2 - 0.02],
        })
        kit.box([ROOF.wide, 0.03, 0.03], COLOR.pine, { at: [0, ROOF.wall - 0.02, -ROOF.deep / 2 - 0.02] })
        for (const z of [-0.33, 0, 0.33])
          for (const side of [-1, 1])
            kit.box([long, 0.05, 0.024], COLOR.oak, {
              at: [
                side * (ROOF.wide / 2 - (Math.cos(slope) * long) / 2),
                ROOF.wall + (Math.sin(slope) * long) / 2 + 0.012,
                z + side * 0.012,
              ],
              turn: [0, 0, -side * slope],
            })
      })
    }
  },
  'floor-frame'({ object, read, slots }) {
    const part = remade(object)
    const { inch, long, deep, high, tall } = FLOOR
    return () => {
      const spacing = Number(read('spacing'))
      const at = (place: number) => (place - long / 2) * inch
      slots[0]?.position.setX(at(spacing * 2))
      const opening = String(read('opening'))
      const [top, back] = [high + tall / 2 + 0.006, deep / 2 + 0.01]
      part([spacing, opening].join(), (kit) => {
        for (let place = 0; place <= long; place += spacing)
          if (place !== spacing * 2)
            kit.box([0.02, tall - 0.006, deep - 0.02], COLOR.pine, {
              at: [Math.max(at(place), at(1)), high, 0],
            })
        kit
          .box([0.02, tall - 0.006, deep - 0.02], COLOR.pine, { at: [at(long - 1), high, 0] })
          // Half of the panel, so that the joists in front of it can be seen. It goes around the hole.
          .box([HOLE.from * inch, 0.012, back], COLOR.sandstone, {
            at: [at(HOLE.from / 2), top, -deep / 4],
          })
          .box([(PANEL - HOLE.to) * inch, 0.012, back], COLOR.sandstone, {
            at: [at((PANEL + HOLE.to) / 2), top, -deep / 4],
          })
        const middle = at((HOLE.from + HOLE.to) / 2)
        const wide = (HOLE.to - HOLE.from) * inch
        for (const side of [-1, 1])
          kit.box([wide, 0.012, 0.05], COLOR.sandstone, {
            at: [middle, top, -deep / 4 + side * (back / 2 - 0.025)],
          })
        if (opening === 'loose-board')
          kit.box([wide + 0.04, 0.014, back - 0.12], COLOR.oak, {
            at: [middle + 0.02, top + 0.013, -deep / 4],
            turn: [0, 0.16, 0],
          })
        if (opening === 'marked-cover')
          kit
            .box([wide + 0.04, 0.014, back - 0.05], SAFETY.caution, {
              at: [middle, top + 0.013, -deep / 4],
            })
            .box([wide * 0.6, 0.002, 0.03], COLOR.iron, { at: [middle, top + 0.021, -deep / 4] })
        kit.box([0.008, 0.016, deep / 2 + 0.01], COLOR.coral, {
          at: [at(PANEL) - 0.004, high + tall / 2 + 0.008, -deep / 4],
        })
      })
    }
  },
  joist({ object, read }) {
    const turning = new Group().add(...object.children)
    const mark = new Kit()
    for (const face of [-1, 1])
      for (const side of [-1, 1])
        mark.box([0.006, 0.03, 0.003], COLOR.iron, {
          at: [side * 0.007, 0.006, face * 0.011],
          turn: [0, 0, side * 0.5],
        })
    turning.add(loose(mark.build()))
    for (const child of turning.children) child.position.y -= child === turning.children.at(-1) ? 0 : 0.04
    turning.position.y = 0.04
    object.add(turning)
    // The mark points to the crown.
    return () => void (turning.rotation.x = read('crown') === 'up' ? 0 : PI)
  },
  'slab-form'({ object, read }) {
    const part = remade(object)
    return () => {
      const of = (property: string) => Number(read(property))
      const [length, width, depth] = [of('length'), of('width'), of('depth')]
      const [up, order] = [of('bars-up'), of('order')]
      const share = Math.min(1, order / volumeOf(length, width, depth))
      const packed = read('ground') === 'packed'
      const [poured, sheet] = [read('pour') === 'poured', read('curing') === 'damp-sheet']
      part([depth, up, poured && order, packed, sheet].join(), (kit) => {
        const long = SLAB.wide
        const deep = Math.min(1.1, Math.max(0.5, (long * width) / length))
        const tall = depth * SLAB.inch
        const floor = 0.03
        kit.box([long, 0.02, deep], packed ? COLOR.concrete : COLOR.walnut, { at: [0, 0.02, 0] })
        if (!packed)
          for (let i = 0; i < 16; i++)
            kit.ball(0.035 + (i % 3) * 0.012, COLOR.walnut, {
              at: [
                -long / 2 + 0.08 + ((i * 0.37) % 1) * (long - 0.16),
                0.02,
                -deep / 2 + 0.06 + ((i * 0.61) % 1) * (deep - 0.12),
              ],
            })
        // The board in front is low, so that one can look in.
        kit
          .box([long + 0.06, tall, 0.03], COLOR.pine, { at: [0, floor + tall / 2, -deep / 2 - 0.015] })
          .box([long + 0.06, 0.02, 0.03], COLOR.pine, { at: [0, floor, deep / 2 + 0.015] })
        for (const side of [-1, 1])
          kit.box([0.03, tall, deep], COLOR.pine, { at: [side * (long / 2 + 0.015), floor + tall / 2, 0] })
        const height = floor + up * SLAB.inch
        for (let i = 0; i < 6; i++)
          kit.cylinder(
            0.007,
            deep - 0.04,
            COLOR.iron,
            { at: [-long / 2 + ((i + 0.5) * long) / 6, height, 0], turn: FACING },
            6,
          )
        for (let i = 0; i < 4; i++)
          kit.cylinder(
            0.007,
            long - 0.04,
            COLOR.iron,
            { at: [0, height + 0.01, -deep / 2 + ((i + 0.5) * deep) / 4], turn: LYING },
            6,
          )
        if (up)
          for (const x of [-1, 0, 1])
            kit.box([0.03, up * SLAB.inch, 0.03], COLOR.steel, {
              at: [(x * long) / 3, floor + (up * SLAB.inch) / 2, deep / 4],
            })
        // Only the back half shows the concrete, so that the bars stay in sight.
        if (poured && sheet)
          kit.box([long * share - 0.02, 0.012, deep * 0.55], COLOR.denim, {
            at: [(-long * (1 - share)) / 2, floor + tall + 0.006, -deep * 0.225],
          })
        if (poured)
          kit.box([long * share, tall, deep * 0.55], 0xa9a9a3, {
            at: [(-long * (1 - share)) / 2, floor + tall / 2, -deep * 0.225],
          })
      })
    }
  },
  'window-unit'({ object, read }) {
    const part = remade(object)
    const { wide, high } = OPENING
    const [w, h] = [wide - 0.1, high - 0.14]
    return () => {
      const of = (property: string) => Number(read(property))
      const [left, right, lean] = [
        of('shim-left') / 16,
        of('shim-right') / 16,
        (of('lean') - of('skew')) / 16,
      ]
      const [tape, caulk] = [String(read('tape')), String(read('caulk'))]
      part([left, right, lean, tape, caulk].join(), (kit) => {
        // Errors are drawn four times as large as they are.
        const scale = (w / of('width')) * 4
        const tilt = Math.atan((tiltOf(of) * scale) / w)
        const skew = lean * scale
        // One end of the bottom of the opening is lower, and the window stands on it or on its shims.
        const drop = (-of('low-left') / 16) * scale
        const sill = (x: number) => 0.055 - high / 2 - drop * (0.5 + x / w)
        const middle = 0.055 - high / 2 + ((left + right) * scale - drop) / 2 + h / 2
        kit.box([wide, 0.03, 0.1], COLOR.pine, {
          at: [0, sill(0) - 0.016, 0],
          turn: [0, 0, -Math.atan(drop / w)],
        })
        const at = (x: number, y: number, z: number): Vec3 => {
          const across = x + (y / h) * skew
          return [
            across * Math.cos(tilt) + y * Math.sin(tilt),
            middle + y * Math.cos(tilt) - across * Math.sin(tilt),
            z,
          ]
        }
        const upright = -Math.atan(skew / h) - tilt
        kit.box([w - 0.05, h - 0.05, 0.012], COLOR.daylight, {
          at: at(0, 0, 0.02),
          turn: [0, 0, upright * 0.5 - tilt * 0.5],
        })
        for (const side of [-1, 1]) {
          kit
            .box([0.05, h, 0.05], COLOR.paper, {
              at: at(side * (w / 2 - 0.025), 0, 0.03),
              turn: [0, 0, upright],
            })
            .box([w, 0.05, 0.052], COLOR.paper, {
              at: at(0, side * (h / 2 - 0.025), 0.03),
              turn: [0, 0, -tilt],
            })
          const shim = side < 0 ? left : right
          const x = side * (w / 2 - 0.06)
          if (shim)
            kit.box([0.09, shim * scale, 0.05], COLOR.coral, {
              at: [x, sill(x) + (shim * scale) / 2, 0.035],
              turn: [0, 0, -tilt],
            })
        }
        kit.box([0.03, h - 0.06, 0.03], COLOR.paper, { at: at(0, 0, 0.03), turn: [0, 0, upright] })
        if (caulk !== 'none') {
          for (const side of [-1, 1])
            kit.box([0.018, h, 0.02], COLOR.steel, {
              at: at(side * (w / 2 + 0.008), 0, 0.03),
              turn: [0, 0, upright],
            })
          for (const side of caulk === 'all-around' ? [-1, 1] : [1])
            kit.box([w, 0.018, 0.02], COLOR.steel, {
              at: at(0, side * (h / 2 + 0.006), 0.05),
              turn: [0, 0, -tilt],
            })
        }
        if (tape === 'none') return
        // The piece that went on last lies in front.
        const layer = (order: number) => 0.062 + (tape === 'bottom-up' ? order : 2 - order) * 0.006
        kit
          .box([wide + 0.2, 0.09, 0.005], COLOR.denim, { at: [0, -high / 2, layer(0)] })
          .box([wide + 0.24, 0.09, 0.005], COLOR.denim, { at: [0, high / 2, layer(2)] })
        for (const side of [-1, 1])
          kit.box([0.09, high + 0.12, 0.005], COLOR.teal, { at: [(side * wide) / 2, 0, layer(1)] })
      })
    }
  },
  trench({ object, read }) {
    const { wide, deep, high, gap, foot } = CUT
    const part = remade(object)
    return () => {
      const of = (property: string) => Number(read(property))
      const closed = read('barrier') === 'closed'
      part(String(closed), (kit) => {
        // A shallow trench has more earth at its bottom. One of more than 7 feet looks no deeper.
        const floor = Math.max(0.02, high - of('depth') * foot)
        kit.box([gap, floor, deep], COLOR.walnut, { at: [0, floor / 2, 0] })
        if (of('water'))
          kit.box([gap - 0.01, 0.05, deep - 0.01], COLOR.denim, { at: [0, floor + 0.025, 0] })
        if (of('box')) {
          for (const side of [-1, 1])
            kit.box([0.03, high - floor + 0.06, deep * 0.8], COLOR.steel, {
              at: [side * (gap / 2 - 0.02), (high + floor + 0.06) / 2, 0],
              finish: 'metal',
            })
          for (const z of [-0.3, 0.3])
            for (const y of [floor + 0.12, high - 0.04])
              kit.cylinder(
                0.016,
                gap - 0.06,
                COLOR.steel,
                { at: [0, y, z], turn: LYING, finish: 'metal' },
                8,
              )
        }
        if (of('ladder')) {
          for (const x of [-0.07, 0.07])
            kit.box([0.016, high - floor + 0.25, 0.02], SAFETY.caution, {
              at: [x, (high + floor + 0.25) / 2, -0.1],
            })
          for (let y = floor + 0.08; y < high + 0.2; y += 0.09)
            kit.box([0.14, 0.012, 0.014], SAFETY.caution, { at: [0, y, -0.1] })
        }
        // The soil that was dug out
        const away = gap / 2 + Math.min(of('soil'), 4) * foot
        const heap = Math.max(0.12, Math.min(0.17, (wide / 2 - away) / 2))
        for (const z of [-0.28, 0, 0.28])
          kit.ball(heap, COLOR.walnut, { at: [away + heap, high - 0.02, z] })
        // Posts with a band. An open barrier has none in front.
        for (const z of [-deep / 2 + 0.03, deep / 2 - 0.03])
          for (const x of [-gap / 2 - 0.08, wide / 2 - 0.03]) {
            kit.cylinder(0.01, 0.3, COLOR.coral, { at: [x, high + 0.15, z] }, 8)
          }
        for (const z of closed ? [-deep / 2 + 0.03, deep / 2 - 0.03] : [-deep / 2 + 0.03])
          kit.box([wide / 2 + gap / 2 + 0.05, 0.035, 0.008], COLOR.coral, {
            at: [(wide / 2 - gap / 2 - 0.11) / 2, high + 0.26, z],
          })
        for (const x of closed ? [-gap / 2 - 0.08, wide / 2 - 0.03] : [wide / 2 - 0.03])
          kit.box([0.008, 0.035, deep - 0.06], COLOR.coral, { at: [x, high + 0.26, 0] })
      })
    }
  },
}
