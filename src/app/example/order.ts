import type { CourseCard } from '../../schema/content-index.ts'
import type { Field, Industry } from '../../schema/fields.ts'

type Entry = NonNullable<CourseCard['examples']>[number]

/** A list up to this long is shown in full, in the order of the course. */
export const EXAMPLES_SHOWN = 6

/**
 * What the course page shows at once, and what it folds away. A long list goes by the name of the industry, with the
 * industries of the learner's chosen fields first.
 */
export function orderExamples(
  examples: readonly Entry[],
  industries: ReadonlyMap<string, Pick<Industry, 'title'>>,
  chosen: readonly Pick<Field, 'industries'>[] = [],
): { shown: Entry[]; folded: Entry[] } {
  if (examples.length <= EXAMPLES_SHOWN) return { shown: [...examples], folded: [] }
  const near = new Set(chosen.flatMap((field) => field.industries))
  const name = ({ industry, title }: Entry) => industries.get(industry)?.title ?? title
  const sorted = [...examples].sort(
    (a, b) =>
      Number(near.has(b.industry)) - Number(near.has(a.industry)) || name(a).localeCompare(name(b), 'en'),
  )
  return { shown: sorted.slice(0, EXAMPLES_SHOWN), folded: sorted.slice(EXAMPLES_SHOWN) }
}
