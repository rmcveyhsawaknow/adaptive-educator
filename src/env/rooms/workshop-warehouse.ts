import { Box3, Group, type Object3D } from 'three'
import type { Model } from '../equipment/models'
import { plate } from '../equipment/plate'
import { placed, WALL, type Bay } from '../equipment/shop'
import type { LEVELS, WAREHOUSE } from '../equipment/warehouse'
import { COLOR, Kit, SAFETY, SIZE, type Vec3 } from '../look'
import { table } from './furniture'
import { loose, type Look, type View } from './workshop-trades'

// How the warehouse looks. The rules are in equipment/warehouse.ts. Everything is about two thirds of its size.

type EquipmentId = keyof typeof WAREHOUSE
const { PI } = Math
const LYING: Vec3 = [0, 0, PI / 2]
const FACING: Vec3 = [PI / 2, 0, 0]

const RACK = { at: [-1.42, 0, -2.2] as Vec3, width: 1.16, depth: 0.55, height: 2.05 }
/** The top of each level's deck. */
const DECKS = { 'rack-bottom': 0.06, 'rack-middle': 0.86, 'rack-top': 1.52 } satisfies Record<
  (typeof LEVELS)[number],
  number
>
/** The middle of the dock, with its door, and where the floor of the warehouse ends. */
const DOCK = { x: 1.08, edge: -1.75, trailer: -1.92, width: 0.92, height: 1.7 }

const carton = (kit: Kit) =>
  kit
    .box([0.25, 0.2, 0.21], 0xb98a55, { at: [0, 0.1, 0] })
    .box([0.252, 0.004, 0.04], COLOR.cream, { at: [0, 0.2, 0] })
    .box([0.09, 0.05, 0.004], COLOR.paper, { at: [-0.05, 0.12, 0.106] })

function pallet(kit: Kit): Kit {
  for (const x of [-0.27, 0, 0.27]) kit.box([0.05, 0.06, 0.5], COLOR.walnut, { at: [x, 0.03, 0] })
  for (let i = 0; i < 5; i++)
    kit.box([0.6, 0.016, 0.082], i % 2 ? COLOR.pine : COLOR.oak, { at: [0, 0.068, -0.209 + i * 0.1045] })
  return kit
}

function barrier(kit: Kit): Kit {
  for (const x of [-0.45, 0.45])
    kit
      .box([0.035, 0.62, 0.035], COLOR.iron, { at: [x, 0.32, 0] })
      .box([0.05, 0.025, 0.3], COLOR.iron, { at: [x, 0.0125, 0] })
  for (const y of [0.3, 0.53])
    for (let i = 0; i < 8; i++)
      kit.box([0.126, 0.1, 0.02], i % 2 ? COLOR.rubber : SAFETY.caution, {
        at: [-0.441 + i * 0.126, y, 0.02],
      })
  return kit
}

function dockPlate(kit: Kit): Kit {
  kit.box([0.7, 0.012, 0.32], COLOR.steel, { at: [0, 0.006, 0], finish: 'metal' })
  for (let i = 0; i < 6; i++)
    kit.box([0.66, 0.006, 0.012], COLOR.iron, { at: [0, 0.014, -0.125 + i * 0.05] })
  for (const x of [-0.29, 0.29]) kit.box([0.03, 0.022, 0.12], COLOR.rubber, { at: [x, 0.008, 0] })
  for (const x of [-0.34, 0.34]) kit.box([0.02, 0.018, 0.32], SAFETY.caution, { at: [x, 0.012, 0] })
  return kit
}

/** Its forks move, so the view adds them. The handle points to the learner. */
const jack = (kit: Kit) =>
  kit
    .box([0.3, 0.13, 0.09], COLOR.coral, { at: [0, 0.12, 0.05] })
    .cylinder(0.03, 0.14, COLOR.steel, { at: [0, 0.23, 0.05], finish: 'metal' })
    .cylinder(0.045, 0.1, COLOR.rubber, { at: [0, 0.045, 0.06], turn: LYING })
    .cylinder(0.014, 0.6, COLOR.coral, { at: [0, 0.52, 0.17], turn: [0.38, 0, 0] }, 8)
    .cylinder(0.015, 0.22, COLOR.rubber, { at: [0, 0.8, 0.28], turn: LYING }, 8)

export const WAREHOUSE_MODELS: Partial<Record<EquipmentId, Model>> = {
  carton: { pose: 'standing', draw: carton },
  pallet: { pose: 'standing', draw: pallet },
  barrier: { pose: 'standing', draw: barrier },
  'dock-plate': { pose: 'standing', draw: dockPlate },
  'pallet-jack': { pose: 'standing', draw: jack },
}

function rackFrame(): Group {
  const kit = new Kit()
  const [x, z] = [RACK.width / 2 + 0.03, RACK.depth / 2]
  for (const s of [-1, 1]) {
    // The view draws the right front post, because it can be bent.
    for (const front of s > 0 ? [-1] : [-1, 1])
      kit.box([0.05, RACK.height, 0.05], COLOR.denim, { at: [s * x, RACK.height / 2, front * z] })
    for (let i = 0; i < 4; i++)
      kit.box([0.02, 0.02, Math.hypot(RACK.depth, 0.42)], COLOR.denim, {
        at: [s * x, 0.35 + i * 0.42, 0],
        turn: [(i % 2 ? 1 : -1) * Math.atan(0.42 / RACK.depth), 0, 0],
      })
  }
  return placed(kit, RACK.at)
}

function rackLevel(deck: number): Group {
  const kit = new Kit()
  for (const z of [-RACK.depth / 2, RACK.depth / 2])
    kit.box([RACK.width, 0.06, 0.035], COLOR.terracotta, { at: [0, -0.03, z] })
  for (let i = 0; i < 6; i++)
    kit.box([0.17, 0.014, RACK.depth], i % 2 ? COLOR.pine : COLOR.oak, {
      at: [-RACK.width / 2 + (i + 0.5) * (RACK.width / 6), -0.007, 0],
    })
  return placed(kit, [RACK.at[0], deck, RACK.at[2]])
}

function warehouseCorner(): Bay {
  const { x: dockX, edge, trailer, width, height } = DOCK
  const [left, right] = [dockX - width / 2, dockX + width / 2]
  const dock = new Kit()
  // The gap, with the trailer behind it. The learner looks into the trailer from its open end.
  dock
    .box([width, 0.006, edge - trailer], COLOR.rubber, { at: [0, 0.003, (edge + trailer) / 2] })
    .box([width, 0.012, trailer - WALL], COLOR.oak, { at: [0, 0.006, (trailer + WALL) / 2] })
    .box([width, height, 0.02], COLOR.steel, { at: [0, height / 2, WALL + 0.02] })
  for (const s of [-1, 1])
    dock.box([0.02, height, trailer - WALL], COLOR.paper, {
      at: [s * (width / 2 - 0.02), height / 2, (trailer + WALL) / 2],
    })
  for (let i = 0; i < 10; i++)
    dock.box([width / 10, 0.008, 0.07], i % 2 ? COLOR.rubber : SAFETY.caution, {
      at: [-width / 2 + (i + 0.5) * (width / 10), 0.004, edge + 0.05],
    })
  // The frame of the door, in yellow, and the window that shows a wheel
  for (const s of [-1, 1])
    dock.box([0.05, height, 0.05], SAFETY.caution, {
      at: [s * (width / 2 + 0.025), height / 2, edge + 0.01],
    })
  dock
    .box([0.48, 0.42, 0.02], COLOR.iron, { at: [width / 2 + 0.31, 1.15, edge + 0.01] })
    .box([0.43, 0.37, 0.02], COLOR.daylight, { at: [width / 2 + 0.31, 1.15, edge + 0.014] })
    .box([0.43, 0.06, 0.02], COLOR.concrete, { at: [width / 2 + 0.31, 0.995, edge + 0.016] })
  const lines = new Kit()
  for (const z of [-0.31, 0.31]) lines.box([3.1, 0.008, 0.05], SAFETY.caution, { at: [-0.95, 0.004, z] })
  lines.box([3.1, 0.004, 0.57], 0x8f8f88, { at: [-0.95, 0.002, 0] })
  // The packing area at its end
  lines
    .box([1.44, 0.005, 0.72], COLOR.denim, { at: [1.385, 0.0025, 0] })
    .box([1.36, 0.006, 0.64], 0x9fb0bf, { at: [1.385, 0.003, 0] })
  const [fence, board] = [placed(barrier(new Kit()), [0.39, 0, -2.02]), new Kit()]
  fence.rotation.y = PI / 2
  const leaning = placed(dockPlate(board), [right + 0.38, 0.17, edge + 0.1])
  leaning.rotation.x = PI / 2 - 0.2
  return {
    wall: COLOR.plaster,
    build(kit) {
      table(kit, [-0.3, 0, -2.25], [0.9, SIZE.benchHeight, 0.6], COLOR.oak, COLOR.iron)
      // The wall in front of the trailer, with an opening for the door
      kit
        .box([0.12, 2.5, edge - WALL], COLOR.sky, { at: [left - 0.06 - 0.05, 1.25, (edge + WALL) / 2] })
        .box([2.3 - right, 2.5, 0.06], COLOR.sky, { at: [(2.3 + right) / 2 + 0.03, 1.25, edge - 0.04] })
        .box([width + 0.1, 2.5 - height, 0.06], COLOR.sky, {
          at: [dockX, (2.5 + height) / 2, edge - 0.04],
        })
        .box([2.3 - left, 0.02, edge - WALL], COLOR.sky, {
          at: [(2.3 + left) / 2, 2.5, (edge + WALL) / 2],
        })
    },
    fixed: {
      'pallet-rack': rackFrame(),
      'rack-bottom': rackLevel(DECKS['rack-bottom']),
      'rack-middle': rackLevel(DECKS['rack-middle']),
      'rack-top': rackLevel(DECKS['rack-top']),
      pallet: placed(pallet(new Kit()), [-0.6, 0, -1.45]),
      'pallet-jack': placed(jack(new Kit()), [0, 0, -1.3]),
      walkway: placed(lines, [0.1, 0, -0.6]),
      barrier: fence,
      'loading-dock': placed(dock, [dockX, 0, 0]),
      'dock-plate': leaning,
    },
    // The view moves them to where each kind of thing belongs.
    slots: {
      'pallet-rack': [{ at: [0, 0, 0.5] }],
      'rack-bottom': [-0.29, 0.29].map((x) => ({ at: [x, 0, 0] as Vec3 })),
      'rack-middle': [-0.37, 0, 0.37].map((x) => ({ at: [x, 0, 0] as Vec3 })),
      'rack-top': [-0.37, 0, 0.37].map((x) => ({ at: [x, 0, 0] as Vec3 })),
      pallet: [
        [-0.14, 0.12],
        [0.14, 0.12],
        [-0.14, -0.12],
        [0.14, -0.12],
      ].map(([x, z]) => ({ at: [x!, 0.077, z!] as Vec3 })),
      'pallet-jack': [{ at: [0, 0, -0.27] }],
      walkway: [1.05, 1.72].map((x) => ({ at: [x, 0.008, 0] as Vec3 })),
      'loading-dock': Array.from({ length: 4 }, () => ({ at: [0, 0, trailer - 0.3] as Vec3 })),
    },
    bench: { at: [-0.3, SIZE.benchHeight, -2.25], width: 0.86, depth: 0.5 },
    shadows: [
      { at: RACK.at, size: [1.35, 0.8] },
      { at: [-0.3, 0, -2.25], size: [1.05, 0.8] },
    ],
    lamp: [0.1, 2.4, -0.8],
    view: { eye: [0.02, 1.75, 2.65], target: [0.02, 0.88, -1.9] },
  }
}

export const WAREHOUSE_BAYS: Record<string, () => Bay> = { 'warehouse-corner': warehouseCorner }

// --- What changes ---

/** Moves each slot to where the kind of thing in it belongs. */
const settle = (
  { slots, parts }: Pick<Look, 'slots' | 'parts'>,
  put: (slot: Object3D, kind?: string) => void,
) => {
  for (const { slot, equipment } of parts()) if (slots[slot]) put(slots[slot], equipment)
}
/** From the middle of a pallet to the middle of the jack below it. */
const FORKS = 0.27

const level =
  (deck: number): View =>
  ({ object, read, slots, parts }) => {
    const sign = plate(0.34, 0.11, 256, (context, scale) => {
      context.font = `700 ${0.062 * scale}px sans-serif`
      context.fillText(`${Number(read('limit')).toLocaleString('en-US')} lb`, 0, 0.004 * scale)
    })
    sign.rotation.x = PI / 2
    sign.position.set(0.36, deck > 0.5 ? -0.03 : 0.02, RACK.depth / 2 + 0.024)
    object.add(loose(sign))
    return () => {
      settle({ slots, parts }, (slot, kind) => void (slot.position.z = kind === 'pallet-jack' ? FORKS : 0))
    }
  }

export const WAREHOUSE_VIEWS: Partial<Record<EquipmentId, View>> = {
  'pallet-rack'({ object, read }) {
    const [x, z] = [RACK.width / 2 + 0.03, RACK.depth / 2]
    const straight = new Kit().box([0.05, RACK.height, 0.05], COLOR.denim, {
      at: [x, RACK.height / 2, z],
    })
    const bent = new Kit()
    const [low, high, out] = [0.25, 0.6, 0.06]
    const slope = Math.atan(out / ((high - low) / 2))
    const long = Math.hypot(out, (high - low) / 2)
    bent
      .box([0.05, low, 0.05], COLOR.denim, { at: [x, low / 2, z] })
      .box([0.05, RACK.height - high, 0.05], COLOR.denim, { at: [x, (RACK.height + high) / 2, z] })
      .box([0.05, long + 0.03, 0.05], COLOR.denim, {
        at: [x - out / 2, low + (high - low) / 4, z],
        turn: [0, 0, slope],
      })
      .box([0.05, long + 0.03, 0.05], COLOR.denim, {
        at: [x - out / 2, high - (high - low) / 4, z],
        turn: [0, 0, -slope],
      })
    object.add((Number(read('bent-post') ?? 0) > 0 ? bent : straight).build())
    return () => {}
  },
  'rack-bottom': level(DECKS['rack-bottom']),
  'rack-middle': level(DECKS['rack-middle']),
  'rack-top': level(DECKS['rack-top']),
  pallet({ object, read, slots, parts }) {
    // Two bands around a box of one meter, which grows and shrinks with the cartons
    const wrap = new Kit()
    for (const y of [0.13, 0.21])
      for (const s of [-1, 1])
        wrap
          .box([1, 0.045, 0.012], COLOR.daylight, { at: [0, y, s * 0.5] })
          .box([0.012, 0.045, 1], COLOR.daylight, { at: [s * 0.5, y, 0] })
    const film = loose(wrap.build())
    film.scale.set(0.5, 1, 0.45)
    object.add(film)
    return () => {
      const places = parts().flatMap(({ slot }) => slots[slot]?.position ?? [])
      film.visible = read('wrapped') === 'yes' && places.length > 0
      if (!film.visible) return
      const { min, max } = new Box3().setFromPoints(places)
      film.position.set((min.x + max.x) / 2, 0, (min.z + max.z) / 2)
      film.scale.set(max.x - min.x + 0.265, 1, max.z - min.z + 0.225)
    }
  },
  'pallet-jack'({ object, read, slots }) {
    const kit = new Kit().box([0.28, 0.05, 0.04], COLOR.coral, { at: [0, 0.045, 0] })
    for (const x of [-0.135, 0.135])
      kit
        .box([0.09, 0.022, 0.52], COLOR.coral, { at: [x, 0.036, -0.26] })
        .cylinder(0.018, 0.06, COLOR.rubber, { at: [x, 0.02, -0.46], turn: LYING }, 10)
    const forks = loose(kit.build())
    object.add(forks)
    return () => {
      const up = read('forks') === 'up' ? 0.05 : 0
      forks.position.y = up
      slots[0]?.position.setY(up)
    }
  },
  walkway({ object, read, slots, parts }) {
    const mess = new Kit()
      .cylinder(0.013, 0.8, COLOR.oak, { at: [-0.5, 0.03, 0], turn: [0, 0.7, PI / 2] }, 8)
      .box([0.1, 0.06, 0.24], COLOR.teal, { at: [-0.83, 0.03, 0.27], turn: [0, 0.7, 0] })
      .box([0.5, 0.006, 0.1], COLOR.daylight, { at: [0, 0.012, 0.03], turn: [0, -0.8, 0] })
      .box([0.35, 0.006, 0.1], COLOR.daylight, { at: [0.1, 0.018, -0.06], turn: [0, 0.4, 0] })
    const clutter = loose(mess.build())
    object.add(clutter)
    return () => {
      clutter.visible = read('cleared') !== 'yes'
      settle({ slots, parts }, (slot, kind) => void (slot.position.z = kind === 'pallet-jack' ? FORKS : 0))
    }
  },
  'loading-dock'({ object, read, slots, parts }) {
    const { edge, trailer, width, height } = DOCK
    const isThere = !read('no-trailer')
    const shut = new Kit()
    for (let i = 0; i < 7; i++)
      shut.box([width, height / 7 - 0.008, 0.025], i % 2 ? COLOR.steel : COLOR.cream, {
        at: [0, ((i + 0.5) * height) / 7, edge + 0.005],
      })
    const door = loose(shut.build())
    const rolled = loose(
      new Kit()
        .cylinder(0.075, width, COLOR.steel, { at: [0, height - 0.06, edge + 0.03], turn: LYING })
        .build(),
    )
    const look = width / 2 + 0.31
    const wheel = new Kit()
      .cylinder(0.11, 0.01, COLOR.rubber, { at: [look, 1.13, edge + 0.03], turn: FACING })
      .cylinder(0.05, 0.012, COLOR.steel, { at: [look, 1.13, edge + 0.032], turn: FACING, finish: 'metal' })
      .box([0.43, 0.07, 0.012], COLOR.steel, { at: [look, 1.3, edge + 0.03] })
    // Outside, seen through the door when no trailer is there
    const yard = new Kit()
      .box([width - 0.06, height * 0.62, 0.012], COLOR.daylight, { at: [0, height * 0.69, WALL + 0.045] })
      .box([width - 0.06, height * 0.4, 0.014], COLOR.concrete, { at: [0, height * 0.2, WALL + 0.045] })
      .box([width - 0.06, 0.014, trailer - WALL], COLOR.concrete, { at: [0, 0.007, (trailer + WALL) / 2] })
    const wedges = (at: Vec3[]) => {
      const kit = new Kit()
      for (const [x, y, z] of at)
        kit
          .box([0.075, 0.03, 0.02], SAFETY.caution, { at: [x, y - 0.012, z] })
          .box([0.045, 0.03, 0.02], SAFETY.caution, { at: [x, y + 0.016, z] })
      return loose(kit.build())
    }
    const hung = wedges([
      [look - 0.06, 0.85, edge + 0.03],
      [look + 0.06, 0.85, edge + 0.03],
    ])
    const set = wedges([
      [look - 0.12, 1.055, edge + 0.04],
      [look + 0.12, 1.055, edge + 0.04],
    ])
    object.add(door, rolled, loose((isThere ? wheel : yard).build()), hung, set)
    return () => {
      const open = read('door') === 'open'
      door.visible = !open
      rolled.visible = open
      set.visible = read('blocks') === 'set'
      hung.visible = !set.visible
      settle({ slots, parts }, (slot, kind) => {
        if (kind === 'dock-plate') slot.position.set(0, 0.014, (edge + trailer) / 2)
        else if (kind === 'barrier') slot.position.set(0, 0, edge + 0.25)
        else slot.position.set(0, 0.014, trailer - 0.29 + (kind === 'pallet-jack' ? FORKS : 0))
      })
    }
  },
}
