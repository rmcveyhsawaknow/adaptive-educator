import { Group } from 'three'
import { RAIL, SHEET, type BUILDING } from '../equipment/building'
import type { Model } from '../equipment/models'
import { plate } from '../equipment/plate'
import { placed, WALL, type Bay } from '../equipment/shop'
import { COLOR, Kit, SAFETY, type Vec3 } from '../look'
import { loose, type View } from './workshop-trades'

// How the corner of the building site looks. The rules are in equipment/building.ts.

type EquipmentId = keyof typeof BUILDING
const { PI } = Math
const LYING: Vec3 = [0, 0, PI / 2]
const FACING: Vec3 = [PI / 2, 0, 0]

/** The roof edge that the ladders lean on. It stands for one that is about 15 feet high. */
const EDGE = 2.1
const LOWER = 1.45
const UPPER = 1.7
/** The scaffold is drawn at about two thirds of its size. */
const SCAFFOLD = { inch: 0.0165, platform: 0.8, width: 0.95, depth: 0.55 }

const hat = (kit: Kit) =>
  kit
    .spin(
      [
        [0.115, 0],
        [0.11, 0.05],
        [0.08, 0.105],
        [0, 0.13],
      ],
      SAFETY.caution,
      { at: [0, -0.05, 0] },
      14,
    )
    .cylinder(0.14, 0.012, SAFETY.caution, { at: [0, -0.05, 0.015] }, 16)
    .box([0.025, 0.02, 0.2], SAFETY.caution, { at: [0, 0.075, 0] })

export const BUILDING_MODELS: Partial<Record<EquipmentId, Model>> = {
  'hard-hat': { pose: 'flat', draw: hat },
  'do-not-use-tag': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.1, 0.16, 0.006], COLOR.paper)
        .box([0.1, 0.05, 0.008], SAFETY.stop, { at: [0, 0.045, 0] })
        .box([0.07, 0.01, 0.009], COLOR.iron, { at: [0, -0.005, 0] })
        .box([0.05, 0.01, 0.009], COLOR.iron, { at: [0, -0.03, 0] })
        .ring(0.018, 0.003, COLOR.steel, { at: [0, 0.095, 0], finish: 'metal' }),
  },
  // Its writing changes, so the view adds it.
  'data-sheet': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.28, 0.37, 0.016], COLOR.coral)
        .box([0.25, 0.34, 0.012], COLOR.paper, { at: [0, 0, 0.006] })
        .box([0.1, 0.02, 0.02], COLOR.steel, { at: [0, 0.175, 0.006], finish: 'metal' }),
  },
  'spray-bottle': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .cylinder(0.045, 0.13, COLOR.lamplight, { at: [0, -0.04, 0] })
        .cylinder([0.018, 0.045], 0.05, COLOR.daylight, { at: [0, 0.05, 0] })
        .box([0.035, 0.03, 0.03], COLOR.teal, { at: [0, 0.088, 0] })
        .box([0.075, 0.024, 0.026], COLOR.teal, { at: [-0.02, 0.113, 0] })
        .box([0.01, 0.045, 0.016], COLOR.teal, { at: [-0.038, 0.085, 0], turn: [0, 0, -0.4] }),
  },
  crate: {
    pose: 'standing',
    draw: (kit) => {
      kit.box([0.35, 0.27, 0.27], COLOR.pine, { at: [0, 0.15, 0] })
      for (const y of [0.05, 0.15, 0.25]) kit.box([0.37, 0.06, 0.29], COLOR.oak, { at: [0, y, 0] })
      for (const x of [-0.16, 0.16])
        for (const z of [-0.15, 0.15]) kit.box([0.04, 0.29, 0.012], COLOR.walnut, { at: [x, 0.15, z] })
      return kit
    },
  },
  'floor-scale': {
    pose: 'standing',
    draw: (kit) =>
      kit
        .box([0.4, 0.03, 0.3], COLOR.steel, { at: [0, 0.02, 0], finish: 'metal' })
        .box([0.12, 0.012, 0.05], COLOR.iron, { at: [0, 0.038, 0.11] })
        .box([0.09, 0.006, 0.03], COLOR.daylight, { at: [0, 0.046, 0.11] }),
  },
  'hand-truck': {
    pose: 'standing',
    draw: (kit) => {
      for (const x of [-0.13, 0.13])
        kit
          .cylinder(0.012, 0.95, COLOR.coral, { at: [x, 0.52, -0.17] }, 8)
          .cylinder(0.075, 0.035, COLOR.rubber, { at: [x * 1.45, 0.075, -0.2], turn: LYING })
      for (const y of [0.25, 0.5, 0.75])
        kit.cylinder(0.01, 0.26, COLOR.coral, { at: [0, y, -0.17], turn: LYING }, 8)
      return kit
        .cylinder(0.016, 0.3, COLOR.rubber, { at: [0, 0.99, -0.17], turn: LYING }, 8)
        .box([0.32, 0.012, 0.3], COLOR.steel, { at: [0, 0.012, 0], finish: 'metal' })
    },
  },
}

/** Two rails with rungs between them. It stands on its lower end. */
function rails(length: number, width: number, from: number, left?: number): Kit {
  const kit = new Kit()
  for (const z of [-width / 2, width / 2])
    kit.box([0.035, length, 0.016], COLOR.steel, { at: [0, length / 2, z], finish: 'metal' })
  for (let i = 0; from + i * RUNG < length - 0.04; i++)
    if (i !== left)
      kit.cylinder(
        0.009,
        width,
        COLOR.steel,
        { at: [0, from + i * RUNG, 0], turn: FACING, finish: 'metal' },
        6,
      )
  return kit
}
const RUNG = 0.15
/** The rung that a bad ladder has bent, counted from the bottom. */
const BENT = 3

/** It leans along x, with the roof edge above its middle. */
function ladder(at: Vec3, turn: number): Group {
  const object = placed(rails(LOWER, 0.24, 0.1, BENT), at)
  object.rotation.y = turn
  return object
}

function siteCorner(): Bay {
  const { platform, width, depth, inch } = SCAFFOLD
  const frame = new Kit()
  const posts = platform + 48 * inch
  for (const x of [-width / 2, width / 2]) {
    for (const z of [-depth / 2, depth / 2])
      frame
        .cylinder(0.016, posts - 0.1, COLOR.teal, { at: [x, 0.1 + (posts - 0.1) / 2, z] }, 8)
        .cylinder(0.05, 0.03, COLOR.rubber, { at: [x, 0.05, z], turn: FACING })
    for (const y of [0.25, 0.5, platform - 0.03])
      frame.cylinder(0.012, depth, COLOR.teal, { at: [x, y, 0], turn: FACING }, 8)
  }
  const slope = Math.atan((platform - 0.25) / width)
  for (const turn of [slope, -slope])
    frame.box([Math.hypot(width, platform - 0.25), 0.014, 0.014], COLOR.steel, {
      at: [0, (platform + 0.2) / 2, -depth / 2],
      turn: [0, 0, turn],
      finish: 'metal',
    })
  const path = new Kit()
  for (let i = 0; i < 8; i++)
    path.box([0.38, 0.016, 0.5], i % 2 ? COLOR.concrete : 0x8f8f88, { at: [-1.4 + i * 0.4, 0.008, 0] })
  path.box([0.85, 0.01, 0.42], COLOR.denim, { at: [-1.15, 0.018, 0] })
  return {
    wall: COLOR.sky,
    ground: COLOR.sandstone,
    build(kit) {
      // Trees far away
      for (let i = 0; i < 9; i++)
        kit.ball(0.4 + (i % 3) * 0.12, COLOR.leaf, { at: [-0.4 + i * 0.42, 0.12, WALL - 0.22] })
      // The house: a wing toward the learner, and its back part
      kit
        .box([0.95, EDGE, 1.35], COLOR.cream, { at: [-2.32, EDGE / 2, -1.92] })
        .box([1.6, EDGE, 0.22], COLOR.cream, { at: [-1.1, EDGE / 2, -2.48] })
        .box([1.05, 0.07, 1.5], COLOR.terracotta, { at: [-2.3, EDGE - 0.035, -1.9] })
        .box([1.65, 0.07, 0.36], COLOR.terracotta, { at: [-1.07, EDGE - 0.035, -2.42] })
        .box([0.9, 0.5, 0.2], COLOR.terracotta, { at: [-2.25, EDGE + 0.2, -2.45] })
        .box([1.5, 0.3, 0.12], COLOR.terracotta, { at: [-1.1, EDGE + 0.12, -2.52] })
      for (let y = 0.25; y < EDGE - 0.1; y += 0.25)
        kit
          .box([0.96, 0.01, 1.36], 0xd9caa8, { at: [-2.32, y, -1.92] })
          .box([1.61, 0.01, 0.23], 0xd9caa8, { at: [-1.1, y, -2.48] })
      // A pad of concrete for what is delivered
      kit
        .box([1.7, 0.03, 1.05], COLOR.concrete, { at: [1.85, 0.015, -1.85] })
        .cylinder(
          0.012,
          0.12,
          COLOR.steel,
          { at: [0.82, 1.98, WALL + 0.06], turn: FACING, finish: 'metal' },
          6,
        )
        .box([0.16, 0.24, 0.03], COLOR.oak, { at: [0.82, 1.98, WALL + 0.02] })
    },
    fixed: {
      'extension-ladder': [ladder([-1.76, 0, -1.4], 0), ladder([-0.62, 0, -2.22], -PI / 2)],
      scaffold: placed(frame, [0.45, 0, -1.95]),
      'site-path': placed(path, [1, 0, -0.85]),
      'hard-hat': placed(hat(new Kit()), [0.82, 1.94, WALL + 0.17]),
    },
    slots: {
      'extension-ladder': [{ at: [0.05, 0.95, 0], turn: [0, PI / 2, 0] }],
      'site-path': [{ at: [-1.3, 0.024, 0.02] }, { at: [-0.85, 0.024, 0.02] }, { at: [-0.4, 0.024, 0.02] }],
    },
    board: [1.78, 1.7, WALL + 0.03],
    bench: { at: [1.85, 0.03, -1.85], width: 1.55, depth: 0.95 },
    shadows: [
      { at: [-2.32, 0, -1.9], size: [1, 1.6] },
      { at: [0.45, 0, -1.95], size: [1.4, 0.9] },
    ],
    lamp: [0.2, 2.5, -0.8],
    view: { eye: [0.1, 1.8, 2.65], target: [0, 1.05, -1.9] },
  }
}

export const BUILDING_BAYS: Record<string, () => Bay> = { 'site-corner': siteCorner }

// --- What changes ---

const box = (size: Vec3, color: number, at: Vec3 = [0, 0, 0], turn: Vec3 = [0, 0, 0]) =>
  loose(new Kit().box(size, color, { at, turn }).build())

export const BUILDING_VIEWS: Partial<Record<EquipmentId, View>> = {
  'extension-ladder'({ object, read, slots }) {
    // What leans turns around the foot, one level further in.
    const leaning = new Group().add(...object.children)
    object.add(leaning)
    const upper = rails(UPPER, 0.2, 0.05).build()
    const feet = new Kit()
    for (const z of [-0.12, 0.12]) feet.box([0.08, 0.03, 0.04], COLOR.rubber, { at: [0, 0.01, z] })
    const height = 0.1 + BENT * RUNG
    const rung = loose(
      new Kit()
        .cylinder(0.009, 0.24, COLOR.steel, { at: [0, height, 0], turn: FACING, finish: 'metal' }, 6)
        .build(),
    )
    const drop = Math.atan(0.07 / 0.12)
    const bent = new Kit()
    for (const s of [-1, 1])
      bent.cylinder(
        0.009,
        0.14,
        COLOR.steel,
        { at: [0, height - 0.035, s * 0.06], turn: [PI / 2 + s * drop, 0, 0], finish: 'metal' },
        6,
      )
    bent.box([0.037, 0.006, 0.02], COLOR.iron, { at: [0, height + 0.05, 0.12], turn: [0, 0, 0.4] })
    const broken = loose(bent.build())
    const locks = [-0.1, 0.1].map((z) => {
      const lock = box([0.025, 0.09, 0.022], COLOR.coral, [0.02, -0.03, 0])
      const hinge = new Group().add(lock)
      hinge.position.set(0.02, LOWER - 0.12, z)
      return hinge
    })
    const ties = [-0.1, 0.1].map((z) => {
      const rope = new Kit()
      for (const y of [-0.02, 0.01]) rope.ring(0.05, 0.009, COLOR.coral, { at: [0, y, z], turn: FACING })
      return loose(rope.build())
    })
    leaning.add(loose(upper), loose(feet.build()), rung, broken, ...locks, ...ties, ...slots)
    const bad = Number(read('bent-rung') ?? 0) > 0
    rung.visible = !bad
    broken.visible = bad
    return () => {
      const foot = Number(read('foot-out'))
      // The roof edge stays where it is, so a longer ladder has a smaller scale.
      const scale = EDGE / Math.sqrt(Number(read('working-length')) ** 2 - foot ** 2)
      const out = foot * scale
      const long = Math.hypot(out, EDGE)
      leaning.position.x = out
      leaning.rotation.z = Math.atan(out / EDGE)
      upper.position.set(
        0.03,
        Math.min(long + Number(read('above-edge')) * scale, LOWER + UPPER - 0.1) - UPPER,
        0,
      )
      for (const lock of locks) lock.rotation.z = read('locks') === 'locked' ? 0 : 1.1
      for (const tie of ties) {
        tie.position.y = long
        tie.visible = read('tied') === 'yes'
      }
    }
  },
  scaffold({ object, read }) {
    const { platform, width, depth, inch } = SCAFFOLD
    const planks = (count: number, wide: number) => {
      const kit = new Kit()
      for (let i = 0; i < count; i++)
        kit.box([width + 0.08, 0.025, wide], i % 2 ? COLOR.pine : COLOR.oak, {
          at: [0, platform, -depth / 2 + ((i + 0.5) * depth) / count],
        })
      return loose(kit.build())
    }
    const [full, gaps] = [planks(4, depth / 4), planks(3, depth / 3 - 0.09)]
    const bars = () => {
      const kit = new Kit()
      for (const z of [-depth / 2, depth / 2])
        kit.cylinder(0.013, width, SAFETY.caution, { at: [0, 0, z], turn: LYING }, 8)
      for (const x of [-width / 2, width / 2])
        kit.cylinder(0.013, depth, SAFETY.caution, { at: [x, 0, 0], turn: FACING }, 8)
      return loose(kit.build())
    }
    const [top, middle] = [bars(), bars()]
    const brakes = [-width / 2, width / 2].map((x) => {
      const pedal = box([0.09, 0.012, 0.03], COLOR.coral, [0.045, 0, 0])
      pedal.position.set(x, 0.11, depth / 2 + 0.03)
      return pedal
    })
    object.add(full, gaps, top, middle, ...brakes)
    return () => {
      const rail = Number(read('top-rail') ?? RAIL.least) * inch
      top.position.y = platform + rail
      middle.position.y = platform + rail / 2
      full.visible = read('planks') === 'full'
      gaps.visible = !full.visible
      for (const brake of brakes) brake.rotation.z = read('wheels') === 'locked' ? -0.5 : 0.5
    }
  },
  'data-sheet'({ object, read }) {
    const page = plate(0.24, 0.3, 512, (context, scale) => {
      const section = Number(read('section') ?? 1)
      const write = (text: string, y: number, size: number) => {
        context.font = `600 ${size * scale}px sans-serif`
        context.fillText(text, 0, y * scale, 0.22 * scale)
      }
      write('Site Bond 40', -0.115, 0.026)
      write(String(section), -0.045, 0.075)
      write(SHEET[section - 1]?.[0] ?? '', 0.03, 0.026)
      for (let i = 0; i < 4; i++)
        context.fillRect(
          -0.09 * scale,
          (0.065 + i * 0.02) * scale,
          (i === 3 ? 0.1 : 0.18) * scale,
          0.005 * scale,
        )
    })
    page.rotation.x = PI / 2
    page.position.set(0, -0.01, 0.0135)
    object.add(loose(page))
    let seen = read('section')
    return () => {
      if (seen === read('section')) return
      seen = read('section')
      page.write()
    }
  },
  'spray-bottle'({ object, read }) {
    const label = box([0.066, 0.075, 0.006], COLOR.paper, [0, -0.04, 0.043])
    const name = box([0.05, 0.01, 0.008], COLOR.iron, [0, -0.015, 0.044])
    const dangers = loose(
      new Kit()
        .box([0.026, 0.026, 0.008], SAFETY.stop, { at: [0, -0.045, 0.044], turn: [0, 0, PI / 4] })
        .box([0.05, 0.006, 0.008], COLOR.iron, { at: [0, -0.07, 0.044] })
        .build(),
    )
    object.add(label, name, dangers)
    return () => {
      const now = read('label')
      label.visible = name.visible = now !== 'none'
      dangers.visible = now === 'name-and-dangers'
    }
  },
  'hand-truck'({ object, read, slots }) {
    const strap = loose(
      new Kit()
        .box([0.39, 0.03, 0.31], COLOR.denim, { at: [0, 0.2, 0] })
        .box([0.05, 0.045, 0.02], COLOR.steel, { at: [0.08, 0.2, 0.155], finish: 'metal' })
        .build(),
    )
    object.add(strap)
    return () => {
      strap.visible = read('strapped') === 'yes'
      const slid = read('slid') === true
      slots[0]?.position.set(slid ? 0.12 : 0, slid ? 0.08 : 0.018, slid ? 0.2 : 0)
      slots[0]?.rotation.set(slid ? 0.5 : 0, slid ? 0.4 : 0, 0)
    }
  },
  'site-path'({ object, read }) {
    const mess = new Kit()
      .box([0.75, 0.025, 0.1], COLOR.pine, { at: [0.45, 0.035, 0.05], turn: [0, 0.6, 0] })
      .box([0.7, 0.025, 0.1], COLOR.oak, { at: [0.6, 0.06, 0], turn: [0, -0.5, 0.03] })
      .tube(
        [
          [-0.5, 0.03, -0.3],
          [-0.3, 0.03, 0.12],
          [-0.12, 0.03, -0.12],
          [0.05, 0.03, 0.2],
          [0.2, 0.03, -0.3],
        ],
        0.016,
        COLOR.leaf,
      )
    const clutter = loose(mess.build())
    object.add(clutter)
    return () => void (clutter.visible = read('cleared') !== 'yes')
  },
}
