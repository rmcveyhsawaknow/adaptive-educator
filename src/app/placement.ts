// The placement check of a subject, made from its item banks (docs/adaptive/placement.md).
import { PLACEMENT, PLACEMENT_DELIVERY } from '../engine/placement.ts'
import type { Assessment, Item, ItemBank } from '../schema/content.ts'
import { aloudOf, type Aloud } from './text/item-words.ts'

export const PLACEMENT_MINUTES = PLACEMENT.maxSeconds / 60

/** The name of a check never changes, because the engine finds an unfinished one by it. */
export const placementId = (subject: string): string => `placement-${subject}`

/** Holds the items of every grade, because a learner may work far from their own. */
export const placementOf = (
  subject: string,
  title: string,
  banks: readonly ItemBank[],
  young = false,
): Assessment => ({
  id: placementId(subject),
  title,
  summary: young
    ? 'Some questions are easy. Some are hard. Just try.'
    : 'It finds a good place to start. Some questions will be too easy and some too hard. That is how it works.',
  minutes: PLACEMENT_MINUTES,
  passScore: 0,
  delivery: PLACEMENT_DELIVERY,
  items: banks.flatMap(({ items }) => items),
})

/**
 * How much of an item a placement may read aloud. From grade 3 the reading check measures reading, and what the
 * learner reaches in it decides which answers in other subjects count.
 */
export const placementAloud = (item: Item, gradeOf: (skill: string) => number): Aloud =>
  item.skills[0]!.startsWith('ela.') && gradeOf(item.skills[0]!) >= 3 ? 'none' : aloudOf(item)
