// How each tool in the workshop looks. The words and rules for it are in workshop.world.ts.
import type { Group } from 'three'
import { COLOR, Kit, SAFETY } from '../look'
import type { WORKSHOP_EQUIPMENT } from './workshop.world'

type EquipmentId = keyof typeof WORKSHOP_EQUIPMENT

interface Model {
  /**
   * `flat` tools are drawn upright around their middle, as they hang on the wall, and lie down on a bench.
   * `standing` ones are drawn from their underside up.
   */
  pose: 'flat' | 'standing'
  draw(kit: Kit): Kit
}

const { PI } = Math

/** Equipment the learner picks up or puts on. Machines are built by their bay. */
const MODELS: Partial<Record<EquipmentId, Model>> = {
  'safety-glasses': {
    pose: 'flat',
    draw(kit) {
      for (const s of [-1, 1]) {
        kit.box([0.085, 0.065, 0.012], COLOR.daylight, { at: [s * 0.05, 0, 0.03] })
        kit.box([0.012, 0.014, 0.1], COLOR.coral, { at: [s * 0.1, 0.03, -0.015] })
      }
      return kit.box([0.21, 0.016, 0.02], COLOR.coral, { at: [0, 0.038, 0.03] })
    },
  },
  'ear-defenders': {
    pose: 'flat',
    draw(kit) {
      for (const s of [-1, 1]) {
        kit.cylinder(0.05, 0.045, COLOR.teal, { at: [s * 0.095, -0.06, 0], turn: [0, 0, PI / 2] })
        kit.cylinder(0.052, 0.018, COLOR.rubber, { at: [s * 0.07, -0.06, 0], turn: [0, 0, PI / 2] })
        kit.box([0.016, 0.1, 0.022], COLOR.iron, { at: [s * 0.1, 0.005, 0] })
      }
      const band = [-0.1, -0.075, 0, 0.075, 0.1]
      return kit.tube(
        band.map((x) => [x, 0.05 + 0.065 * Math.sqrt(1 - (x / 0.101) ** 2), 0] as const),
        0.011,
        COLOR.iron,
      )
    },
  },
  'work-gloves': { pose: 'flat', draw: (kit) => gloves(kit, COLOR.denim, 0.06) },
  'welding-gloves': { pose: 'flat', draw: (kit) => gloves(kit, COLOR.brass, 0.14) },
  'welding-helmet': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .spin(
          [
            [0.1, -0.17],
            [0.15, -0.06],
            [0.14, 0.08],
            [0.09, 0.15],
            [0, 0.17],
          ],
          COLOR.rubber,
          {},
          10,
        )
        .box([0.18, 0.12, 0.04], COLOR.iron, { at: [0, 0.03, 0.135] })
        .box([0.14, 0.07, 0.01], COLOR.spruce, { at: [0, 0.03, 0.158] }),
  },
  'welding-jacket': {
    pose: 'flat',
    draw(kit) {
      kit.box([0.42, 0.56, 0.1], COLOR.walnut)
      for (const s of [-1, 1]) {
        kit.box([0.12, 0.5, 0.1], COLOR.walnut, { at: [s * 0.27, -0.02, 0], turn: [0, 0, s * 0.14] })
        kit.box([0.12, 0.07, 0.03], COLOR.terracotta, {
          at: [s * 0.07, 0.25, 0.045],
          turn: [0, 0, s * 0.4],
        })
      }
      for (let i = 0; i < 4; i++)
        kit.cylinder(0.012, 0.01, COLOR.brass, {
          at: [0, 0.15 - i * 0.11, 0.053],
          turn: [PI / 2, 0, 0],
          finish: 'metal',
        })
      return kit
    },
  },

  'welding-gun': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.15, 0.04, 0.045], COLOR.rubber, { at: [0.07, -0.02, 0], turn: [0, 0, -0.25] })
        .box([0.03, 0.035, 0.015], COLOR.coral, { at: [0.03, -0.045, 0] })
        .tube(
          [
            [0, 0, 0],
            [-0.07, 0.015, 0],
            [-0.13, -0.025, 0],
          ],
          0.012,
          COLOR.steel,
          { finish: 'metal' },
        )
        .cylinder([0.012, 0.017], 0.05, COLOR.copper, {
          at: [-0.145, -0.045, 0],
          turn: [0, 0, -0.75],
          finish: 'metal',
        }),
  },
  'steel-plate': {
    pose: 'standing',
    draw: (kit) =>
      kit
        .box([0.4, 0.012, 0.11], COLOR.steel, { at: [0, 0.006, -0.057], finish: 'metal' })
        .box([0.4, 0.012, 0.11], COLOR.steel, { at: [0, 0.006, 0.057], finish: 'metal' }),
  },
  'wire-brush': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.14, 0.035, 0.022], COLOR.oak, { at: [-0.08, 0, 0] })
        .box([0.14, 0.04, 0.018], COLOR.oak, { at: [0.06, 0, 0] })
        .box([0.12, 0.034, 0.03], COLOR.steel, { at: [0.06, 0, 0.02], finish: 'metal' }),
  },

  'electrical-cable': {
    pose: 'standing',
    draw(kit) {
      for (let i = 0; i < 3; i++)
        kit.ring(0.11, 0.012, COLOR.cream, { at: [0, 0.014 + i * 0.02, 0], turn: [PI / 2, 0, 0] })
      for (const [i, color] of [COLOR.rubber, COLOR.paper, COLOR.copper].entries())
        kit.cylinder(
          0.005,
          0.07,
          color,
          { at: [0.12 + i * 0.012, 0.03, 0.1], turn: [PI / 2, 0, i * 0.2 - 0.2] },
          6,
        )
      return kit
    },
  },
  'light-switch': {
    pose: 'standing',
    draw: (kit) =>
      kit
        .box([0.075, 0.03, 0.12], COLOR.paper, { at: [0, 0.015, 0] })
        .box([0.018, 0.024, 0.03], COLOR.cream, { at: [0, 0.04, -0.005], turn: [0.4, 0, 0] }),
  },
  outlet: {
    pose: 'standing',
    draw(kit) {
      kit.box([0.075, 0.03, 0.12], COLOR.cream, { at: [0, 0.015, 0] })
      for (const z of [-0.028, 0.028]) {
        kit.cylinder(0.022, 0.006, COLOR.paper, { at: [0, 0.032, z] })
        for (const x of [-0.008, 0.008]) kit.box([0.004, 0.004, 0.012], COLOR.rubber, { at: [x, 0.036, z] })
      }
      return kit
    },
  },
  'wire-strippers': {
    pose: 'flat',
    draw(kit) {
      for (const s of [-1, 1]) {
        kit.box([0.022, 0.14, 0.018], COLOR.coral, { at: [s * 0.028, -0.06, 0], turn: [0, 0, s * 0.16] })
        kit.box([0.024, 0.08, 0.012], COLOR.steel, { at: [s * 0.009, 0.05, 0], finish: 'metal' })
      }
      return kit.cylinder(0.014, 0.022, COLOR.iron, { at: [0, 0.01, 0], turn: [PI / 2, 0, 0] })
    },
  },
  multimeter: {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.09, 0.17, 0.035], COLOR.brass)
        .box([0.066, 0.045, 0.01], COLOR.cream, { at: [0, 0.048, 0.016] })
        .cylinder(0.024, 0.012, COLOR.rubber, { at: [0, -0.02, 0.02], turn: [PI / 2, 0, 0] })
        .cylinder(0.006, 0.08, COLOR.coral, { at: [0.06, -0.02, 0] }, 6)
        .cylinder(0.006, 0.08, COLOR.rubber, { at: [-0.06, -0.02, 0] }, 6),
  },
  screwdriver: {
    pose: 'flat',
    draw: (kit) =>
      kit
        .cylinder(0.018, 0.1, COLOR.coral, { at: [0, 0.07, 0] }, 8)
        .cylinder(0.005, 0.13, COLOR.steel, { at: [0, -0.04, 0], finish: 'metal' }, 6)
        .box([0.012, 0.012, 0.003], COLOR.steel, { at: [0, -0.108, 0], finish: 'metal' }),
  },

  'hand-saw': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.46, 0.09, 0.005], COLOR.steel, { at: [0.07, 0, 0], turn: [0, 0, -0.06], finish: 'metal' })
        .ring(0.045, 0.016, COLOR.walnut, { at: [-0.2, 0.01, 0] }),
  },
  hammer: {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.03, 0.28, 0.024], COLOR.oak, { at: [0, -0.03, 0] })
        .box([0.08, 0.036, 0.036], COLOR.iron, { at: [0.012, 0.12, 0], finish: 'metal' })
        .cylinder(0.022, 0.025, COLOR.iron, { at: [0.06, 0.12, 0], turn: [0, 0, PI / 2], finish: 'metal' })
        .box([0.07, 0.014, 0.026], COLOR.iron, {
          at: [-0.055, 0.112, 0],
          turn: [0, 0, 0.4],
          finish: 'metal',
        }),
  },
  'combination-square': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.028, 0.3, 0.005], COLOR.steel, { finish: 'metal' })
        .box([0.11, 0.032, 0.02], COLOR.iron, { at: [0.045, -0.08, 0] })
        .box([0.09, 0.02, 0.018], COLOR.iron, { at: [0.045, -0.055, 0], turn: [0, 0, -PI / 4] }),
  },
  'tape-measure': {
    pose: 'standing',
    draw: (kit) =>
      kit
        .box([0.08, 0.075, 0.04], COLOR.coral, { at: [0, 0.038, 0] })
        .cylinder(0.026, 0.044, COLOR.iron, { at: [0, 0.04, 0], turn: [PI / 2, 0, 0] })
        .box([0.07, 0.003, 0.024], COLOR.cream, { at: [0.07, 0.008, 0] })
        .box([0.004, 0.02, 0.026], COLOR.steel, { at: [0.106, 0.01, 0], finish: 'metal' }),
  },
  pencil: {
    pose: 'standing',
    draw: (kit) =>
      kit
        .box([0.15, 0.009, 0.014], COLOR.teal, { at: [0, 0.0045, 0] })
        .cone(0.006, 0.02, COLOR.pine, { at: [0.085, 0.005, 0], turn: [0, 0, -PI / 2] }, 5),
  },
  clamp: {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.018, 0.34, 0.012], COLOR.iron, { at: [-0.05, 0, 0], finish: 'metal' })
        .box([0.11, 0.026, 0.024], COLOR.teal, { at: [0, 0.15, 0] })
        .box([0.11, 0.026, 0.024], COLOR.teal, { at: [0, -0.04, 0] })
        .cylinder(0.008, 0.12, COLOR.steel, { at: [0.04, -0.06, 0], finish: 'metal' }, 6)
        .cylinder(0.014, 0.07, COLOR.oak, { at: [0.04, -0.15, 0] }, 8),
  },
  'pine-board': {
    pose: 'standing',
    draw(kit) {
      kit.box([0.6, 0.02, 0.14], COLOR.pine, { at: [0, 0.01, 0] })
      for (const z of [-0.045, -0.01, 0.035])
        kit.box([0.59, 0.001, 0.003], COLOR.oak, { at: [0, 0.0205, z] })
      return kit
    },
  },

  'lug-wrench': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .cylinder(0.011, 0.34, COLOR.iron, { finish: 'metal' }, 8)
        .cylinder(0.02, 0.05, COLOR.iron, { at: [0, 0.17, 0.02], turn: [PI / 2, 0, 0], finish: 'metal' }, 6)
        .cylinder(0.016, 0.1, COLOR.coral, { at: [0, -0.13, 0] }, 8),
  },
  'torque-wrench': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .cylinder(0.012, 0.34, COLOR.steel, { finish: 'metal' }, 8)
        .box([0.045, 0.06, 0.03], COLOR.steel, { at: [0, 0.18, 0], finish: 'metal' })
        .cylinder(0.018, 0.12, COLOR.rubber, { at: [0, -0.15, 0] }, 8)
        .cylinder(0.02, 0.012, COLOR.brass, { at: [0, -0.08, 0] }, 8),
  },
  'tire-gauge': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .cylinder(0.045, 0.022, COLOR.rubber, { at: [0, 0.03, 0], turn: [PI / 2, 0, 0] })
        .cylinder(0.037, 0.004, COLOR.paper, { at: [0, 0.03, 0.013], turn: [PI / 2, 0, 0] })
        .box([0.003, 0.03, 0.003], COLOR.coral, { at: [0.006, 0.04, 0.017], turn: [0, 0, -0.5] })
        .cylinder(0.009, 0.1, COLOR.brass, { at: [0, -0.06, 0], finish: 'metal' }, 8),
  },
  'oil-filter': {
    pose: 'standing',
    draw: (kit) =>
      kit
        .cylinder(0.045, 0.1, COLOR.denim, { at: [0, 0.05, 0] })
        .cylinder(0.046, 0.012, COLOR.rubber, { at: [0, 0.106, 0] })
        .cylinder(0.03, 0.004, COLOR.steel, { at: [0, 0.113, 0], finish: 'metal' }),
  },
  'drain-pan': {
    pose: 'standing',
    draw: (kit) =>
      kit
        .cylinder([0.17, 0.14], 0.07, COLOR.iron, { at: [0, 0.035, 0] })
        .cylinder(0.155, 0.004, COLOR.rubber, { at: [0, 0.071, 0] }),
  },
}

function gloves(kit: Kit, color: number, cuff: number): Kit {
  for (const s of [-1, 1]) {
    const x = s * 0.075
    kit.box([0.095, 0.1, 0.035], color, { at: [x, 0, 0] })
    for (let i = 0; i < 4; i++)
      kit.box([0.02, 0.075, 0.028], color, { at: [x - 0.036 + i * 0.024, -0.08, 0] })
    kit.box([0.024, 0.065, 0.028], color, { at: [x + s * 0.055, -0.025, 0], turn: [0, 0, s * 0.5] })
    kit.box([0.115, cuff, 0.04], COLOR.cream, { at: [x, 0.05 + cuff / 2, 0] })
  }
  return kit
}

/** A cardboard box with a label, for equipment that has no model yet. */
const PLAIN: Model = {
  pose: 'standing',
  draw: (kit) =>
    kit
      .box([0.17, 0.11, 0.13], COLOR.pine, { at: [0, 0.055, 0] })
      .box([0.03, 0.112, 0.132], COLOR.cream, { at: [0, 0.055, 0] }),
}

export const hasModel = (equipment: string): equipment is EquipmentId => Object.hasOwn(MODELS, equipment)

const modelOf = (equipment = ''): Model => (hasModel(equipment) && MODELS[equipment]) || PLAIN

export const poseOf = (equipment: string | undefined) => modelOf(equipment).pose
export function buildTool(equipment = ''): Group {
  const object = modelOf(equipment).draw(new Kit()).build()
  object.name = hasModel(equipment) ? equipment : 'plain-box'
  return object
}

/** First aid is green with a white cross, which is the one use of that green. */
export function firstAidKit(): Group {
  return new Kit()
    .box([0.34, 0.26, 0.1], SAFETY.safe)
    .box([0.05, 0.15, 0.012], COLOR.paper, { at: [0, 0, 0.052] })
    .box([0.15, 0.05, 0.012], COLOR.paper, { at: [0, 0, 0.052] })
    .build()
}
