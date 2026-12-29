import type { Group } from 'three'
import { COLOR, Kit, SAFETY } from '../look'

// How equipment looks. Each room with equipment has a set of models, by equipment id.

export interface Model {
  /**
   * `flat` tools are drawn upright around their middle, as they hang on the wall, and lie down on a bench.
   * `standing` ones are drawn from their underside up.
   */
  pose: 'flat' | 'standing'
  draw(kit: Kit): Kit
}

/** A cardboard box with a label, for equipment that has no model yet. */
const PLAIN: Model = {
  pose: 'standing',
  draw: (kit) =>
    kit
      .box([0.17, 0.11, 0.13], COLOR.pine, { at: [0, 0.055, 0] })
      .box([0.03, 0.112, 0.132], COLOR.cream, { at: [0, 0.055, 0] }),
}

export class ModelSet {
  readonly #models: Readonly<Record<string, Model>>

  constructor(models: Readonly<Record<string, Model>>) {
    this.#models = models
  }

  /** The same set with more models in it. */
  with(more: Readonly<Record<string, Model>>): ModelSet {
    return new ModelSet({ ...this.#models, ...more })
  }

  poseOf(equipment = ''): Model['pose'] {
    return (this.#find(equipment) ?? PLAIN).pose
  }

  build(equipment = ''): Group {
    const model = this.#find(equipment)
    const object = (model ?? PLAIN).draw(new Kit()).build()
    object.name = model ? equipment : 'plain-box'
    return object
  }

  #find(equipment: string): Model | undefined {
    return Object.hasOwn(this.#models, equipment) ? this.#models[equipment] : undefined
  }
}

/** First aid is green with a white cross, which is the one use of that green. */
export function firstAidKit(): Group {
  return new Kit()
    .box([0.34, 0.26, 0.1], SAFETY.safe)
    .box([0.05, 0.15, 0.012], COLOR.paper, { at: [0, 0, 0.052] })
    .box([0.15, 0.05, 0.012], COLOR.paper, { at: [0, 0, 0.052] })
    .build()
}

export function gloves(kit: Kit, color: number, cuff: number): Kit {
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

/** With its sign above it. */
export function fireExtinguisher(): Kit {
  return new Kit()
    .cylinder(0.075, 0.38, SAFETY.stop)
    .cylinder([0.03, 0.07], 0.07, SAFETY.stop, { at: [0, 0.22, 0] })
    .box([0.05, 0.05, 0.12], COLOR.rubber, { at: [0, 0.29, 0.02] })
    .box([0.3, 0.3, 0.02], SAFETY.stop, { at: [0, 0.65, -0.1] })
    .cone(0.07, 0.15, COLOR.paper, { at: [0, 0.65, -0.08] }, 6)
}
