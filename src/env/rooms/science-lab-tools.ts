// How each thing in the science lab looks. The words and rules for it are in science-lab.world.ts.
import { gloves, ModelSet, type Model } from '../equipment/models'
import { FORCE_MODELS } from '../lab/forces-models'
import { NATURE_MODELS } from '../lab/nature-models'
import { COLOR, type Kit } from '../look'
import type { LAB_EQUIPMENT } from './science-lab.world'

const { PI } = Math

/** A bottle with a label and a cap, from its underside up. */
const bottle =
  (liquid: number, cap: number, size = 1) =>
  (kit: Kit): Kit =>
    kit
      .cylinder(0.042 * size, 0.15 * size, liquid, { at: [0, 0.075 * size, 0] })
      .cylinder([0.018 * size, 0.042 * size], 0.04 * size, liquid, { at: [0, 0.17 * size, 0] })
      .cylinder(0.02 * size, 0.03 * size, cap, { at: [0, 0.2 * size, 0] })
      .cylinder(0.043 * size, 0.06 * size, COLOR.paper, { at: [0, 0.07 * size, 0] })

/** Drawn thicker than life, so that it can be seen from where the learner stands. */
const rod = (color: number, finish: 'matte' | 'metal'): Model => ({
  pose: 'flat',
  draw: (kit) => kit.cylinder(0.018, 0.115, color, { finish }),
})

/** Two metal legs on a tan tube with three bands. */
const resistor = (bands: readonly number[]): Model => ({
  pose: 'standing',
  draw(kit) {
    kit
      .cylinder(0.02, 0.09, COLOR.pine, { at: [0, 0.045, 0], turn: [0, 0, PI / 2] })
      .cylinder(0.004, 0.19, COLOR.steel, { at: [0, 0.045, 0], turn: [0, 0, PI / 2], finish: 'metal' }, 6)
    for (const s of [-1, 1])
      kit.cylinder(0.004, 0.045, COLOR.steel, { at: [s * 0.093, 0.022, 0], finish: 'metal' }, 6)
    bands.forEach((color, i) =>
      kit.cylinder(0.0212, 0.011, color, { at: [-0.026 + i * 0.024, 0.045, 0], turn: [0, 0, PI / 2] }),
    )
    return kit
  },
})

const meter = (color: number): Model => ({
  pose: 'flat',
  draw: (kit) =>
    kit
      .box([0.11, 0.17, 0.04], color)
      .box([0.084, 0.055, 0.01], COLOR.cream, { at: [0, 0.04, 0.019] })
      .cylinder(0.024, 0.012, COLOR.rubber, { at: [0, -0.035, 0.022], turn: [PI / 2, 0, 0] })
      .cylinder(0.006, 0.09, COLOR.coral, { at: [0.072, -0.02, 0] }, 6)
      .cylinder(0.006, 0.09, COLOR.rubber, { at: [-0.072, -0.02, 0] }, 6),
})

/** Equipment the learner picks up or puts on. What stays in its place is built by its bay. */
const MODELS: Partial<Record<keyof typeof LAB_EQUIPMENT, Model>> = {
  'safety-goggles': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.2, 0.09, 0.05], COLOR.teal)
        .box([0.175, 0.066, 0.02], COLOR.daylight, { at: [0, 0, 0.022] })
        .ring(0.1, 0.008, COLOR.rubber, { at: [0, 0.01, -0.06], turn: [PI / 2.6, 0, 0] }),
  },
  'lab-coat': {
    pose: 'flat',
    draw(kit) {
      kit.box([0.44, 0.8, 0.1], COLOR.paper)
      for (const s of [-1, 1]) {
        kit
          .box([0.12, 0.56, 0.1], COLOR.paper, { at: [s * 0.28, 0.08, 0], turn: [0, 0, s * 0.12] })
          .box([0.1, 0.16, 0.02], COLOR.cream, { at: [s * 0.07, 0.3, 0.05], turn: [0, 0, s * 0.4] })
          .box([0.12, 0.1, 0.012], COLOR.cream, { at: [s * 0.12, -0.16, 0.052] })
      }
      for (let i = 0; i < 4; i++)
        kit.cylinder(0.011, 0.01, COLOR.iron, { at: [0, 0.16 - i * 0.13, 0.053], turn: [PI / 2, 0, 0] })
      return kit
    },
  },
  'heat-gloves': { pose: 'flat', draw: (kit) => gloves(kit, COLOR.brass, 0.12) },

  beaker: {
    pose: 'standing',
    draw(kit) {
      kit
        .cylinder(BEAKER.radius, BEAKER.height, COLOR.daylight, {
          at: [0, BEAKER.height / 2, 0],
          finish: 'glass',
        })
        .cylinder(BEAKER.radius, 0.006, COLOR.daylight, { at: [0, 0.003, 0] })
        .ring(BEAKER.radius, 0.004, COLOR.paper, { at: [0, BEAKER.height, 0], turn: [PI / 2, 0, 0] })
      for (let i = 1; i < 5; i++)
        kit.box([0.022, 0.003, 0.004], COLOR.paper, { at: [0, i * 0.026, BEAKER.radius] })
      return kit
    },
  },
  water: { pose: 'standing', draw: bottle(COLOR.daylight, COLOR.denim) },
  vinegar: { pose: 'standing', draw: bottle(COLOR.cream, COLOR.coral) },
  'cabbage-juice': { pose: 'standing', draw: bottle(COLOR.plum, COLOR.rubber, 0.75) },
  'baking-soda': {
    pose: 'standing',
    draw: (kit) =>
      kit
        .box([0.11, 0.15, 0.06], COLOR.denim, { at: [0, 0.075, 0] })
        .box([0.08, 0.06, 0.004], COLOR.paper, { at: [0, 0.085, 0.031] })
        .box([0.09, 0.006, 0.014], COLOR.steel, { at: [0.09, 0.004, 0.06], finish: 'metal' })
        .ball(0.016, COLOR.paper, { at: [0.045, 0.01, 0.06] }),
  },
  'white-powder': {
    pose: 'standing',
    draw: (kit) =>
      kit
        .cylinder(0.044, 0.07, COLOR.paper, { at: [0, 0.04, 0] })
        .cylinder(0.05, 0.12, COLOR.daylight, { at: [0, 0.06, 0], finish: 'glass' })
        .cylinder(0.052, 0.02, COLOR.iron, { at: [0, 0.128, 0] })
        .box([0.09, 0.006, 0.014], COLOR.steel, { at: [0.09, 0.004, 0.05], finish: 'metal' })
        .ball(0.016, COLOR.paper, { at: [0.045, 0.01, 0.05] }),
  },
  'beaker-lid': {
    pose: 'standing',
    draw: (kit) =>
      kit
        .cylinder(BEAKER.radius + 0.006, 0.016, COLOR.oak, { at: [0, 0.008, 0] }, 20)
        .cylinder(0.006, 0.002, COLOR.iron, { at: [0.022, 0.0165, 0] }, 8),
  },
  // Each is a little lower and wider than the one before, so wraps over each other can all be seen.
  'foil-wrap': { pose: 'standing', draw: (kit) => sleeve(kit, 0.002, 0.004, 0.128, COLOR.steel, 'metal') },
  'wool-wrap': {
    pose: 'standing',
    draw(kit) {
      sleeve(kit, 0.004, 0.01, 0.11, COLOR.coral)
      for (let i = 1; i < 5; i++)
        kit.ring(BEAKER.radius + 0.0105, 0.0022, COLOR.cream, {
          at: [0, i * 0.022, 0],
          turn: [PI / 2, 0, 0],
        })
      return kit
    },
  },
  'foam-wrap': { pose: 'standing', draw: (kit) => sleeve(kit, 0.013, 0.024, 0.09, COLOR.denim) },
  thermometer: {
    pose: 'flat',
    draw: (kit) =>
      kit
        .cylinder(0.005, 0.2, COLOR.steel, { at: [0, -0.05, 0], finish: 'metal' }, 6)
        .box([0.05, 0.075, 0.022], COLOR.coral, { at: [0, 0.08, 0] })
        .box([0.036, 0.026, 0.006], COLOR.cream, { at: [0, 0.09, 0.011] }),
  },
  'ph-meter': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.045, 0.14, 0.028], COLOR.teal, { at: [0, 0.05, 0] })
        .box([0.032, 0.034, 0.006], COLOR.cream, { at: [0, 0.085, 0.014] })
        .cylinder(0.011, 0.07, COLOR.daylight, { at: [0, -0.05, 0] }, 8)
        .ball(0.013, COLOR.daylight, { at: [0, -0.088, 0] }),
  },
  timer: {
    pose: 'standing',
    draw: (kit) =>
      kit
        .box([0.1, 0.1, 0.045], COLOR.cream, { at: [0, 0.05, 0] })
        .box([0.076, 0.036, 0.006], COLOR.iron, { at: [0, 0.066, 0.022] })
        .cylinder(0.014, 0.01, COLOR.coral, { at: [0, 0.027, 0.024], turn: [PI / 2, 0, 0] }),
  },

  'aluminum-rod': rod(COLOR.steel, 'metal'),
  'brass-rod': rod(COLOR.brass, 'metal'),
  'oak-rod': rod(COLOR.oak, 'matte'),
  pebble: {
    pose: 'standing',
    draw: (kit) =>
      kit
        .ball(0.021, COLOR.concrete, { at: [0, 0.02, 0] }, 1)
        .ball(0.018, COLOR.concrete, { at: [0.006, 0.032, 0.004] }, 1),
  },
  ruler: {
    pose: 'standing',
    draw(kit) {
      kit.box([0.34, 0.006, 0.036], COLOR.pine, { at: [0, 0.003, 0] })
      for (let i = 0; i < 16; i++)
        kit.box([0.002, 0.001, i % 5 ? 0.008 : 0.016], COLOR.iron, {
          at: [-0.15 + i * 0.02, 0.0065, 0.008],
        })
      return kit
    },
  },

  'resistor-100': resistor([COLOR.walnut, COLOR.rubber, COLOR.walnut]),
  'resistor-200': resistor([COLOR.coral, COLOR.rubber, COLOR.walnut]),
  bulb: {
    pose: 'standing',
    draw: (kit) =>
      kit
        .cylinder(0.042, 0.03, COLOR.rubber, { at: [0, 0.015, 0] })
        .cylinder(0.02, 0.035, COLOR.brass, { at: [0, 0.046, 0], finish: 'metal' })
        .ball(0.04, COLOR.daylight, { at: [0, 0.095, 0], finish: 'glass' }, 2),
  },
  voltmeter: meter(COLOR.brass),
  ammeter: meter(COLOR.terracotta),

  cart: {
    pose: 'standing',
    draw(kit) {
      kit.box([0.2, 0.045, 0.1], COLOR.coral, { at: [0, 0.045, 0] })
      for (const x of [-0.065, 0.065])
        for (const z of [-0.05, 0.05])
          kit.cylinder(0.022, 0.012, COLOR.rubber, { at: [x, 0.022, z], turn: [PI / 2, 0, 0] })
      return kit
    },
  },
  weight: {
    pose: 'standing',
    draw: (kit) =>
      kit
        .box([0.1, 0.05, 0.07], COLOR.iron, { at: [0, 0.025, 0], finish: 'metal' })
        .ring(0.014, 0.004, COLOR.steel, { at: [0, 0.056, 0], finish: 'metal' }),
  },
  stopwatch: {
    pose: 'flat',
    draw: (kit) =>
      kit
        .cylinder(0.05, 0.022, COLOR.steel, { turn: [PI / 2, 0, 0], finish: 'metal' }, 18)
        .cylinder(0.041, 0.004, COLOR.paper, { at: [0, 0, 0.012], turn: [PI / 2, 0, 0] }, 18)
        .box([0.003, 0.032, 0.003], COLOR.coral, { at: [0.005, 0.012, 0.015], turn: [0, 0, -0.4] })
        .cylinder(0.009, 0.022, COLOR.iron, { at: [0, 0.06, 0] }, 8),
  },
}

/** The inside of the beaker, which the liquid fills. */
export const BEAKER = { radius: 0.055, height: 0.14 }

/** An open tube around a beaker. `inside` and `outside` are how far it is from the glass. */
function sleeve(
  kit: Kit,
  inside: number,
  outside: number,
  height: number,
  color: number,
  finish?: 'metal',
): Kit {
  const [from, to] = [BEAKER.radius + inside, BEAKER.radius + outside]
  return kit.spin(
    [
      [from, height],
      [from, 0],
      [to, 0],
      [to, height],
      [from, height],
    ],
    color,
    { finish: finish ?? 'matte' },
    20,
  )
}

export const LAB_MODELS = new ModelSet({ ...MODELS, ...NATURE_MODELS, ...FORCE_MODELS })
