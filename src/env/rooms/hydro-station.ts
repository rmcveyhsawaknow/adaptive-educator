import { firstAidKit, ModelSet, type Model } from '../equipment/models'
import { casing, rigTable as table } from '../equipment/rig-parts'
import { placed, WALL, type Bay } from '../equipment/shop'
import { siteScene } from '../equipment/site-scene'
import { standing } from '../lab/drawing'
import { COLOR, Kit, SAFETY } from '../look'
import type { HYDRO_EQUIPMENT } from './hydro-station.world'
import { BOARD, BRING, DAM, DESK, GENERATOR, PIPE, TURBINE } from './hydro-station-rigs'

// The pumped-storage station of the engineering capstone, from the reservoir to the grid. What can be done there is
// in hydro-station.world.ts, and what changes is in hydro-station-rigs.ts.

const { PI } = Math
const CONCRETE = 0xb8b4aa
const BENCH: Bay['bench'] = { at: [2.05, 0.66, -1.15], width: 0.8, depth: 0.4 }
const bench = (kit: Kit) => table(kit, BENCH.at, BENCH.width + 0.1, BENCH.depth + 0.06)
const shadows: Bay['shadows'] = [
  { at: [0, 0.01, -1.9], size: [3.2, 1.3] },
  { at: [BENCH.at[0], 0.01, BENCH.at[2]], size: [1.1, 0.6] },
]
const VIEW: Bay['view'] = { eye: [0, 1.75, 1.6], target: [0, 1.3, -2.1] }

function office(): Bay {
  const board = new Kit()
  casing(board, BOARD.at, BOARD.size)
  const aid = firstAidKit()
  aid.position.set(2.45, 1.2, WALL + 0.06)
  return {
    wall: COLOR.cream,
    build(kit) {
      table(kit, [0, 0.76, -1.5], 2.6, 0.6)
      // Rolled drawings, and a small model of the hill
      for (let i = 0; i < 3; i++)
        kit.cylinder(0.025, 0.6, i % 2 ? COLOR.paper : COLOR.sky, {
          at: [-0.8 + i * 0.03, 0.785 + (i % 2) * 0.04, -1.5 - i * 0.05],
          turn: [0, 0, PI / 2],
        })
    },
    fixed: { 'station-board': placed(board, [0, 0, WALL + 0.1]), 'first-aid-kit': aid },
    bench: { at: [0.45, 0.76, -1.5], width: 1.5, depth: 0.5 },
    shadows: [{ at: [0, 0.01, -1.5], size: [3, 0.9] }],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 1.65, 1.3], target: [0, 1.5, -2.5] },
  }
}

function dam(): Bay {
  const model = new Kit()
  table(model, [0, 0.72, 0], 3.3, 0.9)
  casing(model, DAM.screen.at, DAM.screen.size)
  return {
    wall: COLOR.sky,
    ground: 0xb5afa3,
    build(kit) {
      // Hills behind the reservoir
      kit
        .box([5.86, 0.8, 0.02], 0x93ad74, { at: [0, 0.4, WALL + 0.02] })
        .box([5.86, 0.12, 0.03], COLOR.denim, { at: [0, 0.86, WALL + 0.02] })
      for (const [x, size] of [
        [-2.1, 0.8],
        [2.2, 1],
      ] as const)
        kit.cone(size, size * 0.7, 0x86a068, { at: [x, 0.92 + size * 0.35, WALL - 0.2] })
      bench(kit)
    },
    fixed: { 'earth-dam': placed(model, [-0.3, 0, -1.95]) },
    bench: BENCH,
    shadows,
    lamp: [0, 2.3, -0.8],
    view: VIEW,
  }
}

function tunnel(): Bay {
  const pipe = new Kit()
  // The block of concrete that holds the ring
  pipe.box([2.3, 0.35, 0.8], CONCRETE, { at: [0, 0.175, 0] })
  casing(pipe, PIPE.screen.at, PIPE.screen.size)
  return {
    wall: 0x8c8980,
    ground: 0x9a968c,
    build(kit) {
      // The rock of the tunnel, held by beams
      for (const x of [-2.75, -1.35, 1.35, 2.75])
        kit.box([0.14, 2.7, 0.12], COLOR.steel, { at: [x, 1.35, WALL + 0.07] })
      kit.box([5.7, 0.14, 0.12], COLOR.steel, { at: [0, 2.72, WALL + 0.07] })
      bench(kit)
    },
    fixed: { 'pressure-pipe': placed(pipe, [-0.65, 0, -1.9]) },
    bench: BENCH,
    shadows,
    lamp: [0, 2.3, -0.8],
    view: VIEW,
  }
}

function turbine(): Bay {
  const { x, y } = TURBINE
  const machine = new Kit()
    .box([1.7, 0.3, 1], CONCRETE, { at: [x, 0.15, 0] })
    // The housing, wound like a snail shell and cut off at the top
    .cylinder([0.2, 0.34], 0.36, COLOR.steel, { at: [x, y - 0.28, 0], finish: 'metal' }, 20)
  for (let i = 0; i < 14; i++) {
    const angle = -0.4 + (i / 14) * 1.75 * PI
    const size = 0.1 + 0.012 * i
    machine.cylinder(
      size,
      0.24,
      COLOR.teal,
      {
        at: [x + Math.cos(angle) * 0.55, y - 0.03, Math.sin(angle) * 0.42],
        turn: [PI / 2, 0, angle],
      },
      10,
    )
  }
  casing(machine, TURBINE.screen.at, TURBINE.screen.size)
  return {
    wall: CONCRETE,
    ground: 0x9a968c,
    build(kit) {
      kit.box([5.8, 0.16, 0.5], COLOR.concrete, { at: [0, 2.72, WALL + 0.26] })
      for (const x of [-2.4, 2.4])
        kit
          .cylinder(0.07, 2.6, COLOR.denim, { at: [x, 1.3, WALL + 0.12] })
          .cylinder(0.11, 0.05, COLOR.denim, { at: [x, 1.1, WALL + 0.12] })
      // A yellow rail around the pit
      kit.box([1.7, 0.04, 0.04], SAFETY.caution, { at: [-1, 0.95, -1.15] })
      for (const x of [-1.83, -1, -0.17])
        kit.box([0.04, 0.95, 0.04], SAFETY.caution, { at: [x, 0.475, -1.15] })
      bench(kit)
    },
    fixed: { 'pump-turbine': placed(machine, [0, 0, -1.95]) },
    bench: BENCH,
    shadows,
    lamp: [0, 2.3, -0.8],
    view: VIEW,
  }
}

function generator(): Bay {
  const { x, y, radius } = GENERATOR
  const machine = new Kit()
    .cylinder(radius + 0.16, 0.3, CONCRETE, { at: [x, 0.15, 0] }, 24)
    .cylinder(radius + 0.06, 0.05, COLOR.slate, { at: [x, 0.33, 0] }, 24)
  // The standing part, open at the front, with its copper windings
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * 2 * PI
    if (Math.sin(angle) > 0.45) continue
    const [dx, dz] = [Math.cos(angle), Math.sin(angle)]
    machine
      .box([0.1, 0.5, 0.17], COLOR.denim, {
        at: [x + dx * (radius + 0.02), y, dz * (radius + 0.02)],
        turn: [0, -angle, 0],
      })
      .box([0.04, 0.56, 0.05], COLOR.copper, {
        at: [x + dx * (radius - 0.06), y, dz * (radius - 0.06)],
        turn: [0, -angle, 0],
        finish: 'metal',
      })
  }
  casing(machine, GENERATOR.screen.at, GENERATOR.screen.size)
  return {
    wall: 0xb9c7ae,
    ground: 0xa9a69c,
    build(kit) {
      // The crane that lifts the rotor
      kit
        .box([5.8, 0.18, 0.2], SAFETY.caution, { at: [0, 2.68, WALL + 0.3] })
        .box([0.3, 0.14, 0.26], COLOR.iron, { at: [1.6, 2.52, WALL + 0.32] })
        .cylinder(0.012, 0.4, COLOR.iron, { at: [1.6, 2.26, WALL + 0.34] })
        .ring(0.05, 0.014, COLOR.iron, { at: [1.6, 2.02, WALL + 0.34] })
      bench(kit)
    },
    fixed: { 'motor-generator': placed(machine, [0, 0, -1.9]) },
    bench: BENCH,
    shadows,
    lamp: [0, 2.3, -0.8],
    view: VIEW,
  }
}

function control(): Bay {
  const desk = new Kit()
    .box([2.4, 0.05, 0.62], COLOR.oak, { at: [0, 0.76, 0.75] })
    .box([2.3, 0.7, 0.05], COLOR.slate, { at: [0, 0.37, 0.55] })
    .box([1.7, 0.05, 0.3], COLOR.iron, { at: [0, 0.82, 0.68], turn: [0.25, 0, 0] })
  for (const s of [-1, 1]) desk.box([0.05, 0.74, 0.55], COLOR.slate, { at: [s * 1.15, 0.37, 0.75] })
  for (let i = 0; i < 8; i++)
    desk.cylinder(0.025, 0.03, [COLOR.leaf, COLOR.brass, COLOR.denim, COLOR.paper][i % 4]!, {
      at: [-0.7 + i * 0.17, 0.85, 0.7],
      turn: [0.25, 0, 0],
    })
  // The button that stops everything
  desk
    .box([0.16, 0.05, 0.16], SAFETY.caution, { at: [0.98, 0.81, 0.72] })
    .cylinder(0.05, 0.05, SAFETY.stop, { at: [0.98, 0.86, 0.72] })
  for (const panel of [DESK.curves, DESK.words]) casing(desk, panel.at, panel.size)
  return {
    wall: 0x5f7480,
    ground: 0x7f8a8e,
    build(kit) {
      bench(kit)
    },
    fixed: { 'station-controller': placed(desk, [0, 0, WALL + 0.1]) },
    bench: BENCH,
    shadows: [{ at: [0, 0.01, WALL + 0.85], size: [2.8, 0.9] }, shadows[1]!],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 1.65, 1.4], target: [0, 1.4, -2.5] },
  }
}

const MODELS: Partial<Record<keyof typeof HYDRO_EQUIPMENT, Model>> = {
  'data-logger': standing((kit) =>
    kit
      .box([0.2, 0.02, 0.14], COLOR.iron, { at: [0, 0.01, 0] })
      .box([0.16, 0.004, 0.1], COLOR.daylight, { at: [0, 0.022, 0] })
      .box([0.03, 0.02, 0.03], COLOR.coral, { at: [0.12, 0.012, 0] }),
  ),
}

export const create = siteScene({
  bays: {
    'design-office': office,
    'dam-crest': dam,
    'pipe-tunnel': tunnel,
    'turbine-floor': turbine,
    'generator-hall': generator,
    'control-room': control,
  },
  models: new ModelSet(MODELS),
  bring: BRING,
  ends: CONCRETE,
  floor: 0xb0ada4,
  post: COLOR.slate,
})
