import { Group, Mesh, Object3D } from 'three'
import type { Model } from '../equipment/models'
import { plate } from '../equipment/plate'
import { placed, WALL, type Bay } from '../equipment/shop'
import { frameWidth, SOCKET, type TRADES } from '../equipment/trades'
import type { World } from '../interaction/world'
import { COLOR, Kit, SAFETY, SIZE, type Vec3 } from '../look'
import { table } from './furniture'

// How pipes, the lathe, cooling, wall framing and the starting bench look. The rules are in equipment/trades.ts.

type EquipmentId = keyof typeof TRADES
const BENCH = SIZE.benchHeight
const { PI } = Math
/** As for boards: a pipe of 24 inches is 0.6 meters long. */
const INCH = 0.025
/** The wall frame is a fifth of its real size. */
const WALL_INCH = 0.0254 / 5
const WHOLE_PIPE = 24
const LYING: Vec3 = [0, 0, PI / 2]
const FACING: Vec3 = [PI / 2, 0, 0]

const dial = (kit: Kit, [x, y]: [number, number], color: number, radius = 0.04) =>
  kit
    .cylinder(radius, 0.022, color, { at: [x, y, 0], turn: FACING })
    .cylinder(radius * 0.84, 0.004, COLOR.paper, { at: [x, y, 0.013], turn: FACING })
    .box([0.003, radius * 0.7, 0.003], COLOR.iron, { at: [x, y + radius * 0.25, 0.017], turn: [0, 0, 0] })

export const TRADE_MODELS: Partial<Record<EquipmentId, Model>> = {
  'water-pipe': {
    pose: 'standing',
    draw: (kit) =>
      kit.cylinder(0.011, WHOLE_PIPE * INCH, COLOR.copper, {
        at: [0, 0.011, 0],
        turn: LYING,
        finish: 'metal',
      }),
  },
  'pipe-fitting': {
    pose: 'standing',
    draw: (kit) => {
      kit.cylinder(0.018, 0.05, COLOR.brass, { at: [0, 0.02, 0], turn: LYING, finish: 'metal' })
      for (const x of [-0.021, 0.021])
        kit.cylinder(0.021, 0.008, COLOR.iron, { at: [x, 0.02, 0], turn: LYING })
      return kit
    },
  },
  'pipe-cutter': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.08, 0.02, 0.025], COLOR.teal, { at: [0, 0.05, 0] })
        .box([0.02, 0.06, 0.025], COLOR.teal, { at: [-0.032, 0.025, 0] })
        .box([0.06, 0.018, 0.022], COLOR.teal, { at: [-0.005, -0.008, 0] })
        .cylinder(0.014, 0.006, COLOR.steel, { at: [0.01, 0.032, 0], turn: FACING, finish: 'metal' })
        .cylinder(0.012, 0.08, COLOR.rubber, { at: [0, -0.06, 0] }),
  },
  reamer: {
    pose: 'flat',
    draw: (kit) =>
      kit
        .cone(0.018, 0.05, COLOR.steel, { at: [0, 0.055, 0], finish: 'metal' }, 6)
        .cylinder(0.018, 0.08, COLOR.coral, { at: [0, -0.01, 0] }),
  },
  'pressure-gauge': {
    pose: 'flat',
    draw: (kit) =>
      dial(kit, [0, 0.03], COLOR.brass).cylinder(
        0.01,
        0.06,
        COLOR.brass,
        { at: [0, -0.04, 0], finish: 'metal' },
        6,
      ),
  },
  'spirit-level': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.4, 0.05, 0.022], SAFETY.caution)
        .box([0.06, 0.02, 0.024], COLOR.mint, { at: [0, 0.008, 0] })
        .ball(0.007, COLOR.paper, { at: [0.004, 0.01, 0.012] }),
  },
  'gauge-part': {
    pose: 'standing',
    draw: (kit) =>
      kit.cylinder(0.013, 0.07, COLOR.steel, { at: [0, 0.013, 0], turn: LYING, finish: 'metal' }, 20),
  },
  caliper: {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.26, 0.018, 0.006], COLOR.steel, { finish: 'metal' })
        .box([0.012, 0.06, 0.006], COLOR.steel, { at: [-0.122, -0.03, 0], finish: 'metal' })
        .box([0.012, 0.06, 0.006], COLOR.steel, { at: [-0.07, -0.03, 0], finish: 'metal' })
        .box([0.075, 0.036, 0.014], COLOR.iron, { at: [-0.04, 0, 0.003] })
        .box([0.045, 0.018, 0.003], COLOR.daylight, { at: [-0.04, 0.003, 0.011] }),
  },
  micrometer: {
    pose: 'flat',
    draw: (kit) => {
      const bow: Vec3[] = [-1, -0.75, -0.5, -0.25, 0].map((t) => [
        0.045 * Math.cos(t * PI),
        0.045 * Math.sin(t * PI) - 0.004,
        0,
      ])
      return kit
        .tube(bow, 0.008, COLOR.teal)
        .cylinder(0.005, 0.025, COLOR.steel, { at: [-0.034, 0, 0], turn: LYING, finish: 'metal' })
        .cylinder(0.005, 0.05, COLOR.steel, { at: [0.03, 0, 0], turn: LYING, finish: 'metal' })
        .cylinder(0.012, 0.07, COLOR.steel, { at: [0.09, 0, 0], turn: LYING, finish: 'metal' }, 16)
    },
  },
  'round-bar': {
    pose: 'standing',
    draw: (kit) =>
      kit.cylinder(0.03, 0.26, COLOR.steel, { at: [0, 0.03, 0], turn: LYING, finish: 'metal' }, 20),
  },
  'turning-tool': {
    pose: 'flat',
    draw: (kit) =>
      kit.box([0.02, 0.12, 0.02], COLOR.iron, { finish: 'metal' }).box([0.018, 0.022, 0.018], COLOR.brass, {
        at: [-0.004, 0.066, 0],
        turn: [0, 0, 0.5],
        finish: 'metal',
      }),
  },
  'gauge-set': {
    pose: 'flat',
    draw: (kit) => {
      kit.box([0.2, 0.04, 0.03], COLOR.brass, { at: [0, -0.01, 0], finish: 'metal' })
      dial(dial(kit, [-0.052, 0.055], COLOR.denim, 0.046), [0.052, 0.055], SAFETY.stop, 0.046)
      for (const [x, color] of [
        [-0.07, COLOR.denim],
        [0.07, SAFETY.stop],
      ] as const)
        kit.tube(
          [
            [x, -0.03, 0],
            [x * 1.2, -0.09, 0],
            [x * 0.7, -0.15, 0],
          ],
          0.007,
          color,
        )
      return kit
    },
  },
  'air-thermometer': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .cylinder(0.004, 0.12, COLOR.steel, { at: [0, -0.07, 0], finish: 'metal' }, 6)
        .box([0.045, 0.09, 0.02], COLOR.coral, { at: [0, 0.03, 0] })
        .box([0.034, 0.03, 0.004], COLOR.daylight, { at: [0, 0.045, 0.011] }),
  },
  'coil-brush': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .cylinder(0.012, 0.13, COLOR.oak, { at: [0, -0.05, 0] })
        .box([0.14, 0.025, 0.03], COLOR.oak, { at: [0, 0.025, 0] })
        .box([0.135, 0.035, 0.024], COLOR.cream, { at: [0, 0.053, 0] }),
  },
  'air-filter': {
    pose: 'flat',
    draw: (kit) => {
      kit.box([0.34, 0.24, 0.018], COLOR.denim).box([0.31, 0.21, 0.02], COLOR.paper)
      for (let i = 0; i < 9; i++)
        kit.box([0.004, 0.2, 0.024], COLOR.cream, { at: [-0.14 + i * 0.035, 0, 0] })
      return kit
    },
  },
  // Its plates move with the settings, so `viewTrades` adds them.
  'wall-frame': {
    pose: 'standing',
    draw: (kit) => {
      for (const x of [-0.12, 0.12]) kit.box([0.03, 0.012, 0.16], COLOR.iron, { at: [x, 0.006, 0] })
      return kit
    },
  },
  stud: {
    pose: 'standing',
    draw: (kit) => kit.box([45 * WALL_INCH, 0.012, 0.022], COLOR.pine, { at: [0, 0.006, 0] }),
  },
  'framing-square': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.26, 0.03, 0.004], COLOR.steel, { at: [0.02, -0.075, 0], finish: 'metal' })
        .box([0.036, 0.17, 0.004], COLOR.steel, { at: [-0.092, 0.01, 0], finish: 'metal' }),
  },
  drill: {
    pose: 'flat',
    draw: (kit) =>
      kit
        .cylinder(0.028, 0.13, COLOR.teal, { at: [0, 0.06, 0], turn: LYING })
        .cylinder([0.012, 0.022], 0.04, COLOR.iron, { at: [-0.085, 0.06, 0], turn: LYING })
        .cylinder(0.004, 0.05, COLOR.steel, { at: [-0.125, 0.06, 0], turn: LYING, finish: 'metal' }, 6)
        .box([0.035, 0.11, 0.035], COLOR.iron, { at: [0.03, -0.01, 0], turn: [0, 0, 0.15] })
        .box([0.09, 0.035, 0.055], COLOR.teal, { at: [0.03, -0.075, 0] }),
  },
  'car-battery': {
    pose: 'standing',
    draw: (kit) => {
      kit
        .box([0.25, 0.16, 0.16], COLOR.rubber, { at: [0, 0.08, 0] })
        .box([0.252, 0.02, 0.162], COLOR.iron, { at: [0, 0.15, 0] })
      for (const [x, color] of [
        [-0.085, SAFETY.stop],
        [0.085, COLOR.denim],
      ] as const)
        kit.cylinder(0.012, 0.03, COLOR.steel, { at: [x, 0.175, 0], finish: 'metal' }).tube(
          [
            [x, 0.18, 0],
            [x, 0.2, -0.05],
            [x * 1.1, 0.1, -0.1],
            [x * 1.2, 0.008, -0.12],
          ],
          0.008,
          color,
        )
      return kit
    },
  },
  starter: {
    pose: 'standing',
    draw: (kit) =>
      kit
        .cylinder(0.05, 0.16, COLOR.iron, { at: [0, 0.055, 0], turn: LYING }, 18)
        .cylinder(0.026, 0.1, COLOR.iron, { at: [-0.01, 0.125, 0], turn: LYING })
        .cylinder(0.006, 0.02, COLOR.brass, { at: [-0.068, 0.13, 0], turn: LYING, finish: 'metal' })
        .cylinder([0.04, 0.05], 0.05, COLOR.steel, { at: [0.105, 0.055, 0], turn: LYING, finish: 'metal' })
        .cylinder(0.018, 0.03, COLOR.brass, { at: [0.145, 0.055, 0], turn: LYING, finish: 'metal' }, 9)
        .box([0.1, 0.012, 0.08], COLOR.steel, { at: [0, 0.006, 0] }),
  },
  // Its key turns, so `viewTrades` adds it.
  'ignition-key': {
    pose: 'standing',
    draw: (kit) =>
      kit
        .box([0.12, 0.012, 0.08], COLOR.iron, { at: [0, 0.006, 0] })
        .box([0.12, 0.11, 0.02], COLOR.iron, { at: [0, 0.06, -0.02] })
        .cylinder(0.026, 0.012, COLOR.steel, { at: [0, 0.065, -0.006], turn: FACING, finish: 'metal' }, 18),
  },
  'battery-charger': {
    pose: 'standing',
    draw: (kit) => {
      kit
        .box([0.17, 0.13, 0.12], SAFETY.caution, { at: [0, 0.065, 0] })
        .box([0.07, 0.012, 0.02], COLOR.rubber, { at: [0, 0.15, 0] })
        .box([0.09, 0.05, 0.004], COLOR.iron, { at: [0, 0.08, 0.062] })
      for (const [x, color] of [
        [-0.05, SAFETY.stop],
        [0.05, COLOR.rubber],
      ] as const)
        kit
          .tube(
            [
              [x, 0.03, 0.06],
              [x, 0.008, 0.09],
              [x * 1.3, 0.008, 0.12],
            ],
            0.005,
            color,
          )
          .box([0.018, 0.014, 0.05], color, { at: [x * 1.3, 0.008, 0.135] })
      return kit
    },
  },
  'gear-set': {
    pose: 'standing',
    draw: (kit) =>
      kit
        .box([0.5, 0.3, 0.015], COLOR.oak, { at: [0, 0.165, -0.03] })
        .box([0.42, 0.02, 0.12], COLOR.oak, { at: [0, 0.01, -0.01] }),
  },
}

// --- Bays ---

export const tools = (x: number) => ({
  board: [x, 1.7, WALL + 0.03] as Vec3,
  bench: { at: [x, BENCH, -2.05] as Vec3, width: 1.45, depth: 0.65 },
})

function plumbingBench(): Bay {
  const rig = new Kit().box([1.44, 0.5, 0.03], COLOR.pine)
  for (const x of [-0.45, 0.45])
    rig.box([0.03, 0.05, 0.03], COLOR.steel, { at: [x, -0.02, 0.025], finish: 'metal' })
  const valve = new Kit()
    .cylinder(0.018, 0.75, COLOR.copper, { at: [0, -0.35, 0], finish: 'metal' })
    .box([0.06, 0.07, 0.05], COLOR.brass, { finish: 'metal' })
    .cylinder(0.014, 0.12, COLOR.brass, { at: [0.08, 0, 0], turn: LYING, finish: 'metal' })
  // Its hangers follow the pipe, so `viewTrades` adds them. This is the rail that they hang from.
  const drain = new Kit().box([1.2, 0.02, 0.05], COLOR.iron, { at: [0, 0.26, -0.03] })
  return {
    wall: COLOR.mint,
    build(kit) {
      table(kit, [-1.1, 0, -2.05], [1.6, BENCH, 0.8], COLOR.oak, COLOR.iron)
      // A sink under the test wall catches the water.
      kit
        .box([1.3, 0.3, 0.5], COLOR.steel, { at: [0.75, 0.72, -2.3], finish: 'metal' })
        .box([1.2, 0.02, 0.4], COLOR.iron, { at: [0.75, 0.865, -2.3] })
        .cylinder(0.03, 0.55, COLOR.paper, { at: [0.75, 0.3, -2.35] })
      for (const x of [0.2, 1.3]) kit.box([0.05, 0.6, 0.4], COLOR.iron, { at: [x, 0.3, -2.3] })
      // Pipes in a rack below the bench
      for (let i = 0; i < 6; i++)
        kit.cylinder(0.025, 1.3, i % 2 ? COLOR.copper : COLOR.paper, {
          at: [-1.1, 0.25 + (i % 3) * 0.055, -2.15 + (i > 2 ? 0.07 : 0)],
          turn: LYING,
        })
    },
    fixed: {
      'test-rig': placed(rig, [0.78, 1.32, WALL + 0.03]),
      'water-valve': placed(valve, [-0.12, 1.32, WALL + 0.08]),
      'drain-pipe': placed(drain, [0.78, 1.85, WALL + 0.12]),
    },
    slots: { 'test-rig': Array.from({ length: 3 }, () => ({ at: [0, -0.02, 0.04] as Vec3 })) },
    ...tools(-1.1),
    shadows: [
      { at: [-1.1, 0, -2.05], size: [1.9, 1] },
      { at: [0.75, 0, -2.3], size: [1.5, 0.7] },
    ],
    lamp: [0, 2.3, -1.2],
  }
}

function machiningBench(): Bay {
  const lathe = new Kit()
    .box([0.4, 0.72, 0.5], COLOR.teal, { at: [-0.5, 0.36, 0] })
    .box([0.4, 0.72, 0.5], COLOR.teal, { at: [0.5, 0.36, 0] })
    .box([1.55, 0.05, 0.6], COLOR.iron, { at: [0, 0.74, 0] })
    .box([1.45, 0.09, 0.22], COLOR.steel, { at: [0.02, 0.81, 0], finish: 'metal' })
    .box([0.42, 0.42, 0.42], COLOR.teal, { at: [-0.54, 1.02, 0] })
    .box([0.18, 0.05, 0.02], COLOR.iron, { at: [-0.56, 1.12, 0.215] })
    .box([0.16, 0.24, 0.2], COLOR.teal, { at: [0.6, 0.97, 0] })
    .cylinder(0.03, 0.16, COLOR.steel, { at: [0.46, 1.05, 0], turn: LYING, finish: 'metal' })
    .box([0.2, 0.06, 0.4], COLOR.iron, { at: [0.02, 0.88, 0.06] })
    .box([0.08, 0.07, 0.08], COLOR.steel, { at: [0.02, 0.95, 0.16], finish: 'metal' })
    .cylinder(0.05, 0.02, COLOR.steel, { at: [0.02, 0.86, 0.3], turn: FACING, finish: 'metal' })
  return {
    wall: COLOR.slate,
    build(kit) {
      table(kit, [-1.1, 0, -2.05], [1.6, BENCH, 0.8], COLOR.steel, COLOR.iron)
      kit.box([1.4, 0.03, 0.6], COLOR.iron, { at: [-1.1, 0.3, -2.05] })
      for (const [i, size] of [0.05, 0.035, 0.06, 0.028].entries())
        kit.cylinder(size, 0.7, COLOR.steel, {
          at: [-1.1, 0.32 + size, -2.25 + i * 0.13],
          turn: LYING,
          finish: 'metal',
        })
      // A chart of sizes
      kit.box([0.5, 0.6, 0.01], COLOR.paper, { at: [0.9, 1.95, WALL + 0.01] })
      for (let i = 0; i < 6; i++)
        kit.box([0.4 - i * 0.05, 0.02 + i * 0.006, 0.004], COLOR.denim, {
          at: [0.88 - i * 0.025, 2.16 - i * 0.08, WALL + 0.018],
        })
    },
    fixed: { lathe: placed(lathe, [0.85, 0, -1.95]) },
    slots: { lathe: [{ at: [-0.08, 1.02, 0] }] },
    ...tools(-1.1),
    shadows: [
      { at: [-1.1, 0, -2.05], size: [1.9, 1] },
      { at: [0.85, 0, -1.95], size: [1.8, 0.8] },
    ],
    lamp: [0.4, 2.3, -1],
  }
}

function climateBench(): Bay {
  const outdoor = new Kit()
    .box([0.7, 0.06, 0.6], COLOR.concrete, { at: [0, 0.03, 0] })
    .box([0.64, 0.72, 0.54], COLOR.cream, { at: [0, 0.42, 0] })
    .cylinder(0.24, 0.02, COLOR.iron, { at: [0, 0.79, 0] }, 24)
    .cylinder(0.015, 0.08, COLOR.brass, { at: [-0.24, 0.24, 0.29], turn: FACING, finish: 'metal' })
    .cylinder(0.02, 0.08, COLOR.brass, { at: [-0.24, 0.16, 0.29], turn: FACING, finish: 'metal' })
  for (let i = 0; i < 16; i++)
    outdoor.box([0.008, 0.4, 0.02], COLOR.steel, { at: [-0.24 + i * 0.032, 0.52, 0.272], finish: 'metal' })
  const indoor = new Kit()
    .box([0.55, 1.75, 0.5], COLOR.cream, { at: [0, 0.875, 0] })
    .box([0.36, 0.26, 0.012], COLOR.iron, { at: [0, 0.38, 0.25] })
  for (let i = 0; i < 5; i++)
    indoor.box([0.4, 0.012, 0.02], COLOR.steel, { at: [0, 1.42 + i * 0.045, 0.255], finish: 'metal' })
  const cutOff = new Kit()
    .box([0.18, 0.26, 0.08], COLOR.concrete)
    .box([0.12, 0.05, 0.004], SAFETY.caution, { at: [0, 0.08, 0.042] })
  return {
    wall: COLOR.sky,
    build(kit) {
      table(kit, [-1.1, 0, -2.05], [1.6, BENCH, 0.8], COLOR.pine, COLOR.iron)
      kit.box([1.4, 0.03, 0.6], COLOR.steel, { at: [-1.1, 0.3, -2.05], finish: 'metal' })
      // The duct above, and the two copper lines between the units
      kit.box([0.45, 0.5, 0.4], COLOR.steel, { at: [0.45, 2, -2.3], finish: 'metal' })
      for (const [y, size] of [
        [0.16, 0.02],
        [0.24, 0.012],
      ])
        kit.cylinder(size!, 0.5, COLOR.copper, { at: [0.95, y!, -2.1], turn: LYING, finish: 'metal' })
    },
    fixed: {
      'air-handler': placed(indoor, [0.45, 0, -2.3]),
      condenser: placed(outdoor, [1.45, 0, -2]),
      thermostat: placed(new Kit().box([0.18, 0.14, 0.02], COLOR.paper), [0.95, 1.55, WALL + 0.02]),
      'cut-off': placed(cutOff, [1.45, 1.5, WALL + 0.05]),
    },
    slots: { 'air-handler': [{ at: [0, 0.38, 0.268] }] },
    ...tools(-1.1),
    shadows: [
      { at: [-1.1, 0, -2.05], size: [1.9, 1] },
      { at: [0.45, 0, -2.3], size: [0.8, 0.7] },
      { at: [1.45, 0, -2], size: [0.95, 0.85] },
    ],
    lamp: [0.4, 2.3, -1],
  }
}

export const TRADE_BAYS: Record<string, () => Bay> = {
  'plumbing-bench': plumbingBench,
  'machining-bench': machiningBench,
  'climate-bench': climateBench,
}
export const TRADE_INDICATORS: Record<string, Vec3> = {
  'water-valve': [0, 0.075, 0.03],
  'cut-off': [0.05, 0.08, 0.05],
  lathe: [-0.45, 1.12, 0.23],
}

// --- What changes ---

export type Draw = (now: { delta: number; still: boolean }) => void
export interface Look {
  object: Object3D
  read(property: string): unknown
  slots: Object3D[]
  /** What lies in each of its places. */
  parts(): { id: string; equipment?: string; slot: number }[]
}

/** Parts that come and go, or change size. They do not count for the size of the thing. */
export function loose(object: Object3D): Object3D {
  object.traverse((part) => {
    part.userData.resizes = true
    part.castShadow = false
  })
  return object
}
const flat = (width: number, height: number, depth: number, color: number) =>
  loose(new Kit().box([width, height, depth], color).build())

function gear(teeth: number, color: number, crank = false): Object3D {
  const radius = teeth * TOOTH
  const kit = new Kit().cylinder(radius, 0.014, color, { turn: FACING }, 32)
  for (let i = 0; i < teeth; i++) {
    const angle = (i * 2 * PI) / teeth
    kit.box([0.007, 0.006, 0.013], color, {
      at: [Math.cos(angle) * radius, Math.sin(angle) * radius, 0],
      turn: [0, 0, angle],
    })
  }
  if (crank)
    kit
      .box([0.012, 0.055, 0.008], COLOR.iron, { at: [0, -0.022, 0.018] })
      .cylinder(0.007, 0.04, COLOR.oak, { at: [0, -0.045, 0.036], turn: FACING })
  // A dot, to see it turn
  return kit
    .cylinder(0.006, 0.004, COLOR.paper, { at: [0, radius * 0.7, 0.008], turn: FACING })
    .cylinder(0.008, 0.02, COLOR.iron, { at: [0, 0, 0.004], turn: FACING })
    .build()
}
const TOOTH = 0.0021

export type View = (look: Look, world: World) => Draw
const VIEWS: Partial<Record<EquipmentId, View>> = {
  'water-pipe'({ object, read }) {
    // The interaction sets the scale of the object itself, so what changes is one level further in.
    const tube = new Object3D().add(...object.children)
    object.add(tube)
    return () => void (tube.scale.x = Number(read('length') ?? WHOLE_PIPE) / WHOLE_PIPE)
  },
  'test-rig'({ object, read, slots, parts }, world) {
    const [feed, cap] = [
      loose(new Kit().cylinder(0.009, 1, COLOR.iron, { turn: LYING }).build()),
      loose(new Kit().cylinder(0.016, 0.03, COLOR.brass, { turn: LYING, finish: 'metal' }).build()),
    ]
    const water = new Kit()
    for (let i = 0; i < 14; i++) {
      const angle = (i / 13 - 0.5) * 2.4
      const far = 0.05 + (i % 3) * 0.035
      water.ball(0.006, COLOR.denim, {
        at: [Math.sin(angle) * far, Math.cos(angle) * far, 0.03],
        finish: 'glow',
      })
    }
    const spray = loose(water.build())
    const drops = new Kit()
    for (const y of [-0.035, -0.08, -0.15])
      drops.ball(0.007, COLOR.denim, { at: [0.02, y, 0.01], finish: 'glow' })
    const drip = loose(drops.build())
    for (const part of [spray, drip]) part.position.set(0, 0, 0.06)
    object.add(feed, cap, spray, drip)
    return () => {
      let side = -1
      let ends = [-0.05, 0.05]
      for (const { id, equipment, slot } of parts()) {
        const place = slots[slot]!
        if (equipment !== 'water-pipe') {
          place.position.x = 0
          continue
        }
        const value = (property: string, usual: number) => Number(world.value(id, property) ?? usual)
        const gap = (SOCKET - value('push-in', 0)) * INCH
        const long = value('length', WHOLE_PIPE) * INCH
        place.position.set(side * (gap + long / 2), -0.011, 0.04)
        ends = ends.map((end, i) => (i === (side < 0 ? 0 : 1) ? side * (gap + long) : end))
        side = 1
      }
      feed.position.set((ends[0]! - 0.8) / 2, 0, 0.04)
      feed.scale.x = Math.max(0.01, ends[0]! + 0.8)
      cap.position.set(ends[1]!, 0, 0.04)
      const leak = read('leak')
      spray.visible = leak === 'spray'
      drip.visible = leak === 'drip'
      feed.visible = cap.visible = parts().length > 0
    }
  },
  'drain-pipe'({ object, read }) {
    const pipe = loose(
      new Kit().cylinder(0.05, 1.3, COLOR.daylight, { turn: LYING, finish: 'glass' }, 18).build(),
    )
    const water = flat(1.28, 1, 0.06, COLOR.denim)
    const bits = new Kit()
    for (let i = 0; i < 9; i++)
      bits.ball(0.009, COLOR.walnut, { at: [-0.5 + i * 0.09 + (i % 3) * 0.03, -0.028, 0.02] })
    const scraps = loose(bits.build())
    pipe.add(water, scraps)
    const hangers = [-0.5, 0.5].map((x) => ({ x, rod: flat(0.012, 1, 0.012, COLOR.iron) }))
    object.add(pipe, ...hangers.map(({ rod }) => rod))
    return () => {
      // Drawn four times as steep as it is. A fall of 1/4 inch on a foot is hard to see.
      pipe.rotation.z = -4 * Math.atan(Number(read('fall')) / 12)
      for (const { x, rod } of hangers) {
        const [top, low] = [0.25, Math.tan(pipe.rotation.z) * x + 0.045]
        rod.scale.y = top - low
        rod.position.set(x, (top + low) / 2, 0)
      }
      const flow = read('flow')
      const deep = flow === 'too-slow' ? 0.045 : flow === 'clears' ? 0.022 : 0.01
      water.scale.y = deep
      water.position.y = -0.045 + deep / 2
      scraps.visible = flow === 'too-slow'
    }
  },
  'round-bar'({ object, read }) {
    const bar = new Object3D().add(...object.children)
    object.add(bar)
    const crust: [string, Object3D][] = (
      [
        ['torn', COLOR.iron],
        ['burned', COLOR.denim],
      ] as const
    ).map(([finish, color]) => {
      const kit = new Kit()
      for (let i = 0; i < 9; i++)
        kit.cylinder(0.0306, 0.006, color, { at: [-0.01 + i * 0.015, 0.03, 0], turn: LYING }, 20)
      const rings = loose(kit.build())
      bar.add(rings)
      return [finish, rings]
    })
    return () => {
      const wide = Number(read('diameter') ?? 1)
      bar.scale.set(1, wide, wide)
      for (const [finish, rings] of crust) rings.visible = read('finish') === finish
    }
  },
  lathe({ object, read, slots, parts }, world) {
    const chuck = new Kit().cylinder(0.11, 0.07, COLOR.steel, { turn: LYING, finish: 'metal' }, 24)
    for (let i = 0; i < 3; i++) {
      const angle = (i * 2 * PI) / 3
      chuck.box([0.05, 0.05, 0.035], COLOR.iron, {
        at: [0.05, Math.cos(angle) * 0.065, Math.sin(angle) * 0.065],
        turn: [angle, 0, 0],
      })
    }
    const jaws = chuck.build()
    jaws.position.set(-0.28, 1.05, 0)
    const guard = new Group()
    guard.position.set(-0.18, 1.2, -0.17)
    guard.add(
      new Kit()
        .box([0.3, 0.012, 0.34], COLOR.daylight, { at: [0, 0, 0.17], finish: 'glass' })
        .box([0.3, 0.24, 0.012], COLOR.daylight, { at: [0, -0.12, 0.34], finish: 'glass' })
        .box([0.3, 0.02, 0.02], SAFETY.caution, { at: [0, -0.24, 0.345] })
        .build(),
    )
    object.add(loose(jaws), loose(guard))
    const speed = () => (read('on') === true ? 6 : 0)
    return ({ delta, still }) => {
      guard.rotation.x = read('guard') === 'down' ? 0 : -1.3
      // It turns far slower than in life, so nothing flickers.
      if (!still) jaws.rotation.x += delta * speed()
      const [place] = slots
      const [bar] = parts()
      // The middle of the bar stays in the middle of the jaws, however thin it gets.
      if (place && bar) place.position.y = 1.05 - 0.03 * Number(world.value(bar.id, 'diameter') ?? 1)
    }
  },
  condenser({ object, read }, world) {
    const dust = flat(0.5, 0.4, 0.004, 0x8d867a)
    dust.position.set(0, 0.52, 0.284)
    const blades = new Kit()
    for (let i = 0; i < 4; i++)
      blades.box([0.2, 0.008, 0.07], COLOR.steel, {
        at: [Math.cos((i * PI) / 2) * 0.11, 0, Math.sin((i * PI) / 2) * 0.11],
        turn: [0.25, (-i * PI) / 2, 0],
        finish: 'metal',
      })
    const fan = loose(blades.build())
    fan.position.set(0, 0.812, 0)
    object.add(dust, fan)
    return ({ delta, still }) => {
      dust.visible = Number(read('dirty-coil') ?? 0) > 0
      const runs = world.noteOf(object.userData.thing as string).includes('fan turns')
      if (runs && !still) fan.rotation.y += delta * 5
    }
  },
  'air-handler'({ object, read, parts }) {
    const [clean, old] = [flat(0.34, 0.24, 0.01, COLOR.paper), flat(0.34, 0.24, 0.01, 0x7d766b)]
    for (const filter of [clean, old]) filter.position.set(0, 0.38, 0.256)
    object.add(clean, old)
    return () => {
      const blocked = Number(read('blocked-filter') ?? 0) > 0
      const fresh = parts().length > 0
      old.visible = blocked && !fresh
      clean.visible = !blocked && !fresh
    }
  },
  thermostat({ object, read }) {
    const screen = plate(0.13, 0.09, 512, (context, scale) => {
      context.font = `600 ${0.05 * scale}px sans-serif`
      context.fillText(`${Number(read('cool-to') ?? 72)}°`, 0, 0)
    })
    screen.rotation.x = PI / 2
    screen.position.z = 0.012
    object.add(loose(screen))
    let seen: unknown
    return () => {
      if (seen === read('cool-to')) return
      seen = read('cool-to')
      screen.write()
    }
  },
  'wall-frame'({ object, read, slots, parts }) {
    const [top, bottom] = [0, 1].map(() => flat(1, 0.012, 0.022, COLOR.pine)) as [Object3D, Object3D]
    const screws = loose(
      (() => {
        const kit = new Kit()
        for (let i = 0; i < 4; i++)
          for (const y of [-0.5, 0.5]) kit.ball(0.004, COLOR.iron, { at: [i - 1.5, y, 0] })
        return kit.build()
      })(),
    )
    object.add(top, bottom, screws)
    const high = 45 * WALL_INCH
    return () => {
      const [spacing, lean] = [Number(read('spacing')), Number(read('lean'))]
      const wide = frameWidth(spacing) * WALL_INCH
      const shift = 2 * lean * WALL_INCH // twice as much as it is, so it can be seen
      for (const [part, x, y] of [
        [bottom, 0, 0.018],
        // Without studs, the top plate lies on the other one.
        [top, parts().length ? shift : 0, parts().length ? 0.03 + high : 0.031],
      ] as const) {
        part.scale.x = wide
        part.position.set(x, y, 0)
      }
      const step = spacing * WALL_INCH
      for (const { slot } of parts()) {
        const place = slots[slot]
        if (!place) continue
        place.position.set((slot - 1.5) * step + shift / 2 + 0.006, 0.024 + high / 2, 0)
        place.rotation.z = PI / 2 - Math.atan(shift / high)
      }
      screws.visible = read('fastened') === true
      screws.scale.set(step, high, 1)
      screws.position.set(shift / 2, 0.024 + high / 2, 0.012)
    }
  },
  'car-battery'({ object, read }) {
    const kit = new Kit()
    for (const x of [-0.085, 0.085])
      for (const [dx, dz] of [
        [-0.014, 0.004],
        [0.012, 0.01],
        [0.002, -0.013],
        [0, 0.015],
      ])
        kit.ball(0.011, COLOR.paper, { at: [x + dx!, 0.17, dz!] })
    const crust = loose(kit.build())
    object.add(crust)
    return () => void (crust.visible = Number(read('corroded') ?? 0) > 0)
  },
  'ignition-key'({ object, read }) {
    const key = loose(
      new Kit()
        .box([0.01, 0.03, 0.03], COLOR.brass, { at: [0, 0, 0.015], finish: 'metal' })
        .box([0.012, 0.045, 0.02], COLOR.rubber, { at: [0, 0, 0.038] })
        .build(),
    )
    key.position.set(0, 0.065, 0)
    object.add(key)
    return () => void (key.rotation.z = read('on') === true ? -PI / 3 : 0)
  },
  'gear-set'({ object, read }) {
    let made: { left: Object3D; right: Object3D; small?: Object3D } | undefined
    let seen = ''
    return () => {
      const [driver, driven] = [Number(read('driver')), Number(read('driven'))]
      const between = read('between') === 'one'
      const now = [driver, driven, between].join()
      if (now !== seen) {
        seen = now
        for (const old of Object.values(made ?? {}) as Object3D[]) {
          old.removeFromParent()
          old.traverse((part) => part instanceof Mesh && (part.geometry.dispose(), part.material.dispose()))
        }
        const small = between ? 8 : 0
        const [a, b, c] = [driver, driven, small].map((teeth) => teeth * TOOTH + 0.0015) as [
          number,
          number,
          number,
        ]
        const apart = a + b + (between ? 2 * c : 0)
        const x = -(apart + b - a) / 2
        made = {
          left: loose(gear(driver, COLOR.coral, true)),
          right: loose(gear(driven, COLOR.denim)),
          ...(between ? { small: loose(gear(small, COLOR.brass)) } : {}),
        }
        made.left.position.set(x, 0.17, -0.01)
        made.right.position.set(x + apart, 0.17, -0.01)
        made.small?.position.set(x + a + c, 0.17, -0.01)
        object.add(...(Object.values(made) as Object3D[]))
      }
      const turned = Number(read('driven-turns') ?? 0) * 2 * PI
      // The crank turns to the right.
      made!.right.rotation.z = read('same-way') === true ? -turned : turned
    }
  },
}

/** How many places these have. A tool can stand anywhere, so no bay makes them. */
const OWN_PLACES: Record<string, number> = { 'wall-frame': 4, 'hand-truck': 1 }

/** Shows what the work has changed. Call the result for each frame. */
export function viewTrades(
  world: World,
  objects: Record<string, Object3D>,
  slots: Record<string, Object3D[]>,
  more: Record<string, View> = {},
): Draw {
  const views: Record<string, View> = { ...VIEWS, ...more }
  const draws = world.things.flatMap(({ id, equipment = '' }): Draw[] => {
    const [object, view] = [objects[id], views[equipment]]
    if (!object || !view) return []
    const places = OWN_PLACES[equipment]
    if (places) {
      slots[id] = Array.from({ length: places }, () => new Object3D())
      object.add(...slots[id])
    }
    object.userData.thing = id
    const parts = () =>
      world.things.flatMap((thing) => {
        const place = world.placeOf(thing.id)
        return place.at === 'on' && place.id === id
          ? [{ id: thing.id, equipment: thing.equipment, slot: place.slot }]
          : []
      })
    return [
      view({ object, slots: slots[id] ?? [], parts, read: (property) => world.value(id, property) }, world),
    ]
  })
  return (now) => draws.forEach((draw) => draw(now))
}
