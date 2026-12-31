import type { LabAction } from '../../schema/content'
import type { Deed, Outcome } from '../interaction/world'
import type { Step, StepChecks } from './checks'

/** Deeds that work on what they are done to. The others look, measure or fetch. */
const CHANGES: ReadonlySet<LabAction> = new Set([
  'set',
  'switch-on',
  'switch-off',
  'connect',
  'disconnect',
  'use',
  'mark',
])

/**
 * Remembers which steps showed something that may not be so any more, such as a board that was dead until somebody
 * switched the breaker on (`until` in a step).
 */
export class Proofs {
  readonly #lapsed = new Set<string>()
  /** Steps that were shown at least once. */
  readonly #shown = new Set<string>()

  /** Ids of these steps. The set stays the same one. */
  get lapsed(): ReadonlySet<string> {
    return this.#lapsed
  }

  /** @param from What the thing was on before the deed. */
  follow(
    checks: StepChecks,
    steps: readonly Step[],
    deed: Deed,
    from?: string,
    readings?: Outcome['readings'],
  ): void {
    const changed = changedBy(deed, from).map((id) => checks.material(id))
    const end = (ids: readonly string[]) => {
      for (const { id, until } of steps)
        if (until?.some((one) => one !== id && ids.includes(one))) this.#lapsed.add(id)
    }
    end(changed)
    const shown = steps.filter(
      (step) => checks.matches(step, deed) && checks.passes(step, readings, deed.target),
    )
    // An earlier proof that is shown anew ends a later one, such as a zero before the last test of the meter.
    // Showing it once more while it still counts, only to be sure, is nothing new.
    end(shown.filter(({ id }) => !this.#shown.has(id) || this.#lapsed.has(id)).map(({ id }) => id))
    // Showing it once more makes it count again.
    for (const { id } of shown) {
      this.#shown.add(id)
      this.#lapsed.delete(id)
    }
  }
}

function changedBy({ action, target, to }: Deed, from: string | undefined): string[] {
  // Fetching a thing and putting it back changes nothing. Taking it out of its place does.
  if (action === 'place' || action === 'pick-up') return to || from ? [target] : []
  if (!CHANGES.has(action)) return []
  // A joint is as much a part of one pipe as of the other.
  const joined = action === 'connect' || action === 'disconnect' ? [to, from] : []
  return [target, ...joined].filter((id) => id !== undefined)
}
