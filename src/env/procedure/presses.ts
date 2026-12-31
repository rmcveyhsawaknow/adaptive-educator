import type { Outcome, World } from '../interaction/world'
import { isSetting, type Step, type StepChecks } from './checks'

/**
 * Remembers which steps were done with a control that is let go after its work, such as a cutting lever (`momentary`).
 * The cut is there when the lever is up again, so the step is, too.
 */
export class Presses {
  readonly #done = new Set<string>()

  /**
   * Returns the step that was done with this press.
   *
   * @param open Steps that are left, in their order. One press counts for the first that asks for it.
   */
  follow(world: World, checks: StepChecks, open: readonly Step[], { deed }: Outcome): Step | undefined {
    if (deed.action !== 'set') return undefined
    const control = world
      .thing(deed.target)
      .controls?.find(({ type, property }) => type === 'choice' && property === deed.property)
    if (control?.type !== 'choice' || !control.momentary || deed.value === control.value) return undefined
    const step = open.find(
      (one) => isSetting(one) && checks.matches(one, deed) && checks.passes(one, [], deed.target),
    )
    if (step) this.#done.add(step.id)
    return step
  }

  has(step: Step): boolean {
    return this.#done.has(step.id)
  }
}
