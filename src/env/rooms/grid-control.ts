import { firstAidKit, ModelSet, type Model } from '../equipment/models'
import { casing, rigTable as table } from '../equipment/rig-parts'
import { placed, WALL, type Bay } from '../equipment/shop'
import { siteScene } from '../equipment/site-scene'
import { standing } from '../lab/drawing'
import { COLOR, Kit, SAFETY } from '../look'
import type { GRID_EQUIPMENT } from './grid-control.world'
import { BOARD, BRING, PLANNER, RELAYS, YARD } from './grid-control-rigs'

// The grid control center: a control room, a desk to plan at, relays, and a door to the substation yard. What can be
// done there is in grid-control.world.ts, and what changes is in grid-control-rigs.ts.

const { PI } = Math
const WALLS = 0x5f7480

/** A desk with two screens and a chair, as in a control room */
function desk(kit: Kit, x: number, z: number) {
  kit
    .box([1.5, 0.05, 0.6], COLOR.oak, { at: [x, 0.74, z] })
    .box([1.4, 0.7, 0.05], COLOR.slate, { at: [x, 0.36, z - 0.2] })
  for (const s of [-1, 1])
    kit
      .box([0.05, 0.72, 0.5], COLOR.slate, { at: [x + s * 0.7, 0.36, z] })
      .box([0.46, 0.27, 0.03], COLOR.rubber, { at: [x + s * 0.27, 0.99, z - 0.14], turn: [-0.12, 0, 0] })
      .box([0.42, 0.23, 0.006], 0x31596b, { at: [x + s * 0.27, 0.992, z - 0.122], turn: [-0.12, 0, 0] })
      .box([0.04, 0.12, 0.04], COLOR.iron, { at: [x + s * 0.27, 0.82, z - 0.16] })
}
function controlRoom(): Bay {
  const board = new Kit()
  casing(board, BOARD.at, BOARD.size)
  return {
    wall: WALLS,
    ground: 0x7f8a8e,
    build(kit) {
      desk(kit, -1.95, -1.55)
      table(kit, [1.1, 0.74, -1.6], 1.4, 0.5)
      kit.box([3.4, 0.05, 0.1], COLOR.brass, { at: [0, 0.9, WALL + 0.06] })
    },
    fixed: { 'grid-board': placed(board, [0, 0, WALL + 0.1]) },
    bench: { at: [1.1, 0.74, -1.6], width: 1.3, depth: 0.42 },
    shadows: [
      { at: [-1.95, 0.01, -1.55], size: [1.8, 0.8] },
      { at: [1.1, 0.01, -1.6], size: [1.6, 0.7] },
    ],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 1.65, 1.35], target: [0, 1.5, -2.5] },
  }
}

function planning(): Bay {
  const planner = new Kit()
  casing(planner, PLANNER.at, PLANNER.size)
  // The region as a model on the table below the screen
  table(planner, [0, 0.78, 0.45], 2.4, 0.7)
  planner.box([2.2, 0.03, 0.56], 0x86a75c, { at: [0, 0.795, 0.45] })
  for (let i = 0; i < 6; i++)
    planner.box([0.2, 0.012, 0.1], 0x2f4a78, {
      at: [-0.95 + (i % 3) * 0.24, 0.84, i < 3 ? 0.36 : 0.54],
      turn: [0.45, 0, 0],
    })
  for (const [x, z] of [
    [-0.2, 0.3],
    [0.08, 0.5],
    [0.34, 0.3],
  ] as const) {
    planner
      .cylinder([0.005, 0.009], 0.3, COLOR.paper, { at: [x, 0.96, z] }, 6)
      .ball(0.013, COLOR.paper, { at: [x, 1.11, z + 0.01] })
    for (let i = 0; i < 3; i++) {
      const turn = (i * 2 * PI) / 3 + x
      planner.box([0.012, 0.13, 0.004], COLOR.paper, {
        at: [x - Math.sin(turn) * 0.065, 1.11 + Math.cos(turn) * 0.065, z + 0.02],
        turn: [0, 0, turn],
      })
    }
  }
  planner
    .box([0.16, 0.1, 0.12], COLOR.concrete, { at: [0.66, 0.86, 0.36] })
    .cylinder([0.018, 0.025], 0.24, COLOR.concrete, { at: [0.78, 0.92, 0.36] }, 10)
    .box([0.14, 0.09, 0.12], COLOR.brick, { at: [0.98, 0.855, 0.36] })
    .cylinder(0.014, 0.18, COLOR.steel, { at: [0.98, 0.95, 0.36] }, 8)
  for (let i = 0; i < 3; i++)
    planner.box([0.12, 0.07, 0.06], COLOR.leaf, { at: [0.62 + i * 0.16, 0.845, 0.58] })
  return {
    wall: COLOR.cream,
    build(kit) {
      table(kit, [-2.15, 0.78, -1.7], 1, 0.5)
      kit.box([0.9, 1.9, 0.35], COLOR.pine, { at: [2.3, 0.95, WALL + 0.2] })
      for (let i = 0; i < 4; i++)
        kit.box([0.78, 0.26, 0.05], [COLOR.denim, COLOR.brick, COLOR.leaf, COLOR.brass][i]!, {
          at: [2.3, 0.35 + i * 0.43, WALL + 0.37],
        })
    },
    fixed: { 'region-planner': placed(planner, [0, 0, WALL + 0.1]) },
    bench: { at: [-2.15, 0.78, -1.7], width: 0.9, depth: 0.42 },
    shadows: [{ at: [0, 0.01, WALL + 0.55], size: [2.8, 1] }],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 1.75, 1.2], target: [0, 1.4, -2.5] },
  }
}

function relays(): Bay {
  const panel = new Kit()
  panel.box([3.1, 2.3, 0.12], COLOR.slate, { at: [0, 1.17, -0.1] })
  casing(panel, RELAYS.map.at, RELAYS.map.size)
  casing(panel, RELAYS.curves.at, RELAYS.curves.size)
  for (const [i, x] of [-1.1, -0.4, 0.4, 1.1].entries())
    panel
      .box([0.4, 0.5, 0.05], COLOR.rubber, { at: [x, 0.82, -0.02] })
      .box([0.28, 0.12, 0.01], i % 2 ? 0x31596b : 0x3d6b4f, { at: [x, 0.95, 0.01] })
      .cylinder(0.035, 0.03, COLOR.brass, { at: [x - 0.09, 0.76, 0.015], turn: [PI / 2, 0, 0] })
      .cylinder(0.035, 0.03, COLOR.brass, { at: [x + 0.09, 0.76, 0.015], turn: [PI / 2, 0, 0] })
  return {
    wall: WALLS,
    ground: 0x7f8a8e,
    build(kit) {
      table(kit, [0, 0.62, -1], 1.3, 0.42)
      for (const x of [-2.35, 2.35])
        kit
          .box([0.8, 2.1, 0.5], COLOR.concrete, { at: [x, 1.05, WALL + 0.28] })
          .box([0.04, 0.2, 0.03], COLOR.iron, { at: [x + 0.3, 1.1, WALL + 0.55] })
    },
    fixed: { 'relay-panel': placed(panel, [0, 0, WALL + 0.2]) },
    bench: { at: [0, 0.62, -1], width: 1.2, depth: 0.36 },
    shadows: [{ at: [0, 0.01, -1], size: [1.6, 0.6] }],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 1.7, 1.2], target: [0, 1.35, -2.5] },
  }
}

function yardDoor(): Bay {
  const hang = (equipment: string, x: number, y: number) => {
    const object = MODEL_SET.build(equipment)
    object.position.set(x, y, WALL + 0.14)
    return object
  }
  const aid = firstAidKit()
  aid.position.set(1.6, 1.62, WALL + 0.06)
  return {
    wall: COLOR.cream,
    build(kit) {
      kit
        .box([2.3, 0.07, 0.05], COLOR.walnut, { at: [-0.9, 1.85, WALL + 0.03] })
        // The way out to the yard
        .box([1.05, 2.15, 0.08], COLOR.teal, { at: [2.4, 1.08, WALL + 0.03] })
        .box([0.4, 0.4, 0.02], COLOR.sky, { at: [2.4, 1.6, WALL + 0.08] })
        .box([0.14, 0.04, 0.06], COLOR.steel, { at: [2.03, 1.05, WALL + 0.1] })
        .box([0.5, 0.34, 0.02], SAFETY.caution, { at: [0.85, 1.65, WALL + 0.02] })
        .box([0.4, 0.05, 0.022], COLOR.iron, { at: [0.85, 1.71, WALL + 0.022] })
        .box([0.34, 0.03, 0.022], COLOR.iron, { at: [0.85, 1.62, WALL + 0.022] })
        .box([0.28, 0.03, 0.022], COLOR.iron, { at: [0.85, 1.56, WALL + 0.022] })
      table(kit, [-0.4, 0.8, -2.1], 2.4, 0.6)
    },
    fixed: {
      'hard-hat': hang('hard-hat', -1.6, 1.62),
      'face-shield': hang('face-shield', -0.95, 1.62),
      'insulating-gloves': hang('insulating-gloves', -0.3, 1.6),
      'first-aid-kit': aid,
    },
    bench: { at: [-0.4, 0.8, -2.1], width: 2.2, depth: 0.5 },
    shadows: [{ at: [-0.4, 0.01, -2.1], size: [2.7, 0.8] }],
    lamp: [0, 2.2, -1],
  }
}

/** A stack of brown rings that keeps a live part away from the steel below */
function insulator(kit: Kit, x: number, bottom: number, height: number, z = 0) {
  kit.cylinder(0.035, height, COLOR.walnut, { at: [x, bottom + height / 2, z] }, 8)
  for (let i = 0; i < 5; i++)
    kit.cylinder(0.065, 0.025, COLOR.walnut, { at: [x, bottom + ((i + 0.5) * height) / 5, z] }, 10)
}
function yard(): Bay {
  const line = new Kit()
  const { y, isolators, breaker, ground } = YARD
  const wire = (from: number, to: number) =>
    line.box([to - from, 0.025, 0.025], COLOR.steel, {
      at: [(from + to) / 2, y + 0.02, 0],
      finish: 'metal',
    })
  wire(-2.75, isolators[0]! - 0.21)
  wire(isolators[0]! + 0.21, breaker - 0.16)
  wire(breaker + 0.16, isolators[1]! - 0.21)
  wire(isolators[1]! + 0.21, 2.75)
  for (const x of isolators) {
    line.box([0.56, 0.06, 0.16], COLOR.steel, { at: [x, 1.12, 0] })
    for (const s of [-1, 1]) insulator(line, x + s * 0.21, 1.15, y - 1.15)
    for (const s of [-1, 1]) line.box([0.06, 1.1, 0.06], COLOR.steel, { at: [x + s * 0.2, 0.55, 0] })
    line.box([0.2, 0.3, 0.1], COLOR.concrete, { at: [x, 0.9, 0.05] })
  }
  // The breaker: a gray box with two leaning columns
  line
    .box([0.5, 0.5, 0.36], COLOR.concrete, { at: [breaker, 0.78, 0] })
    .box([0.08, 0.55, 0.08], COLOR.steel, { at: [breaker - 0.17, 0.27, 0] })
    .box([0.08, 0.55, 0.08], COLOR.steel, { at: [breaker + 0.17, 0.27, 0] })
  for (const s of [-1, 1]) insulator(line, breaker + s * 0.13, 1.02, y - 1.0)
  // The ground switch hinges on a post that is joined to the ground.
  line
    .box([0.06, 1.06, 0.06], COLOR.steel, { at: [ground, 0.53, 0] })
    .box([0.03, 1.06, 0.012], COLOR.leaf, { at: [ground, 0.53, 0.04] })
    .box([0.05, 0.05, 0.07], COLOR.leaf, { at: [ground, y + 0.0, 0] })
  // The panel to work them from
  line
    .box([0.5, 0.36, 0.14], COLOR.slate, { at: [1.95, 0.98, 0.45], turn: [-0.3, 0, 0] })
    .box([0.08, 0.85, 0.08], COLOR.slate, { at: [1.95, 0.42, 0.42] })
  for (let i = 0; i < 4; i++)
    line.cylinder(0.026, 0.03, [SAFETY.stop, COLOR.copper, SAFETY.caution, COLOR.leaf][i]!, {
      at: [1.79 + i * 0.107, 1, 0.53],
      turn: [PI / 2 - 0.3, 0, 0],
    })
  return {
    // The sky above the yard
    wall: COLOR.sky,
    ground: 0xb5afa3,
    build(kit) {
      // Hills, and a fence in front of them
      kit.box([5.86, 0.5, 0.02], 0x93ad74, { at: [0, 0.25, WALL + 0.02] })
      for (const y of [0.45, 0.9, 1.25])
        kit.box([5.86, 0.025, 0.02], COLOR.steel, { at: [0, y, WALL + 0.08] })
      for (let i = 0; i < 7; i++)
        kit.box([0.05, 1.3, 0.04], COLOR.steel, { at: [-2.7 + i * 0.9, 0.65, WALL + 0.08] })
      // A tower far away, with its arms
      kit.box([0.05, 1.7, 0.02], 0x8fa3ab, { at: [-1.6, 1.6, WALL + 0.03] })
      for (const y of [1.95, 2.25]) kit.box([0.7, 0.04, 0.02], 0x8fa3ab, { at: [-1.6, y, WALL + 0.03] })
      kit.box([1.3, 0.05, 0.4], COLOR.pine, { at: [-0.5, 0.6, -0.75] })
      for (const x of [-1.05, 0.05]) kit.box([0.06, 0.58, 0.34], COLOR.walnut, { at: [x, 0.29, -0.75] })
    },
    fixed: { 'line-bay': placed(line, [0, 0, -1.9]) },
    bench: { at: [-0.5, 0.63, -0.75], width: 1.2, depth: 0.34 },
    shadows: [
      { at: [0, 0.01, -1.9], size: [3.2, 0.7] },
      { at: [-0.5, 0.01, -0.75], size: [1.5, 0.6] },
    ],
    lamp: [0, 2.3, -0.8],
    view: { eye: [0, 1.7, 1.75], target: [0, 1.1, -1.9] },
  }
}

// --- Tools ---

const flat = (draw: Model['draw']): Model => ({ pose: 'flat', draw })
const MODELS: Partial<Record<keyof typeof GRID_EQUIPMENT, Model>> = {
  'hard-hat': flat((kit) =>
    kit
      .ball(0.13, SAFETY.caution, { at: [0, 0, 0] }, 2)
      .cylinder(0.165, 0.02, SAFETY.caution, { at: [0, -0.05, 0.02] })
      .box([0.03, 0.03, 0.22], 0xd9a91f, { at: [0, 0.115, 0] }),
  ),
  'face-shield': flat((kit) =>
    kit
      .box([0.24, 0.05, 0.1], COLOR.rubber, { at: [0, 0.12, 0] })
      .box([0.23, 0.24, 0.012], 0xa9c9b4, { at: [0, -0.02, 0.05] }),
  ),
  'insulating-gloves': flat((kit) => {
    for (const s of [-1, 1])
      kit
        .box([0.1, 0.2, 0.05], COLOR.brick, { at: [s * 0.08, 0.06, 0] })
        .box([0.1, 0.13, 0.045], COLOR.cream, { at: [s * 0.08, -0.08, 0] })
        .box([0.03, 0.08, 0.04], COLOR.cream, { at: [s * 0.14, -0.05, 0], turn: [0, 0, s * -0.5] })
    return kit
  }),
  'data-logger': standing((kit) =>
    kit
      .box([0.2, 0.02, 0.14], COLOR.iron, { at: [0, 0.01, 0] })
      .box([0.16, 0.004, 0.1], COLOR.daylight, { at: [0, 0.022, 0] })
      .box([0.03, 0.02, 0.03], COLOR.coral, { at: [0.12, 0.012, 0] }),
  ),
  'voltage-detector': standing((kit) =>
    kit
      .cylinder(0.016, 0.95, SAFETY.caution, { at: [0, 0.03, 0], turn: [0, 0, PI / 2] })
      .cylinder(0.018, 0.2, COLOR.rubber, { at: [-0.38, 0.03, 0], turn: [0, 0, PI / 2] })
      .cylinder(0.032, 0.11, COLOR.coral, { at: [0.5, 0.032, 0], turn: [0, 0, PI / 2] })
      .cylinder(0.012, 0.06, COLOR.copper, { at: [0.58, 0.032, 0], turn: [0, 0, PI / 2] }),
  ),
}
const MODEL_SET = new ModelSet(MODELS)

export const create = siteScene({
  bays: {
    'planning-desk': planning,
    'control-room': controlRoom,
    'relay-room': relays,
    'yard-door': yardDoor,
    'substation-yard': yard,
  },
  models: MODEL_SET,
  bring: BRING,
  ends: WALLS,
  floor: 0xb9b6ad,
  post: COLOR.slate,
})
