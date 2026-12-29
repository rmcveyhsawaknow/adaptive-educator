// Numbers about the need for people, in words. Pure, so it runs in tests.
import {
  DIRECTION_LABELS,
  PACE_LABELS,
  type Direction,
  type Education,
  type Figure,
  type Need,
  type Pace,
} from '../../../engine/need.ts'
import type { NeedRecord } from '../../../schema/fields.ts'

export type Place = Need['place']
export type When = 'now' | 'ten-years' | 'later'

export const PLACES: Record<Place, string> = { us: 'US', world: 'World' }
export const IN_PLACE: Record<Place, string> = { us: 'in the US', world: 'worldwide' }
export const WHENS: Record<When, string> = { now: 'Now', 'ten-years': '10 years', later: 'Later' }
/** Said about every number, so a survey never looks like a count. */
export const KIND_LABELS: Record<NeedRecord['kind'], string> = {
  count: 'Official count',
  projection: 'Official projection',
  estimate: 'Estimate by an agency',
  survey: 'Survey',
  'industry-study': 'Industry study',
  scenario: 'What could happen',
}
export const EDUCATION_LABELS: Record<Education, string> = {
  none: 'No school certificate',
  'high-school': 'High school',
  'some-college': 'Some college',
  certificate: 'A certificate after high school',
  associate: 'Associate degree (about 2 years)',
  bachelor: 'Bachelor’s degree (about 4 years)',
  master: 'Master’s degree',
  doctorate: 'Doctorate',
}

type Exactness = Figure['exactness']
/** "At least 368,900" stays true only when it is rounded down, and "up to" only when it is rounded up. */
const roundingOf = (exactness: Exactness) =>
  exactness === 'at-least' || exactness === 'more-than'
    ? 'floor'
    : exactness === 'less-than' || exactness === 'up-to'
      ? 'ceil'
      : 'halfExpand'
const full = (value: number, exactness?: Exactness) =>
  new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 1,
    roundingMode: roundingOf(exactness),
  }).format(value)
const short = (value: number, exactness?: Exactness) =>
  new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumSignificantDigits: 3,
    roundingMode: roundingOf(exactness),
  }).format(value)
const EXACTNESS = {
  about: 'About ',
  'at-least': 'At least ',
  'more-than': 'More than ',
  'less-than': 'Less than ',
  'up-to': 'Up to ',
} as const

/** A true minus sign, and a plus for growth. */
const signed = (value: number) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${full(Math.abs(value))}`
export const percent = (value: number) => `${signed(value)}%`
/** Small numbers in full, and big ones such as 78.2 million. */
const people = (value: number, exactness?: Exactness) =>
  value >= 1_000_000 ? `${full(value / 1_000_000, exactness)} million` : full(value, exactness)

function amount({ measure, value, exactness }: Figure): string {
  switch (measure) {
    case 'employed':
      return `${people(value, exactness)} people`
    case 'openings':
      return `${people(value, exactness)} openings a year`
    case 'hires':
      return `${people(value, exactness)} people to be hired`
    // Also in place of those who leave, so it is not growth.
    case 'needed':
      return `${people(value, exactness)} people needed`
    case 'shortfall':
      return `${people(value, exactness)} people missing`
    case 'change-count':
      return `${value < 0 ? `${people(-value)} fewer` : `${people(value, exactness)} more`} people`
    case 'change-percent':
      return percent(value)
    case 'share-percent':
      return `${full(value)}%`
    case 'pay':
      return `$${full(value, exactness)} a year`
  }
}
export function figureWords(figure: Figure): string {
  const words = amount(figure)
  return figure.exactness ? `${EXACTNESS[figure.exactness]}${words}` : words
}
export const whenWords = (when: Figure['when']) =>
  'year' in when ? `in ${when.year}` : `from ${when.from} to ${when.to}`

/** An arrow that is never alone, and the word beside it. */
export interface Mark {
  arrow: string
  word: string
}
const PACE_ARROWS: Record<Pace, string> = { faster: '↗', average: '→', slower: '↘', fewer: '↓' }
const DIRECTION_ARROWS: Record<Direction, string> = { rising: '↗', steady: '→', falling: '↘', unknown: '?' }
export const NO_FIGURE: Mark = { arrow: '?', word: 'No figure' }

export const directionMark = (direction: Direction): Mark => ({
  arrow: DIRECTION_ARROWS[direction],
  word: DIRECTION_LABELS[direction],
})
/** What a tile says. A missing number is said in words, so it never looks like low need. */
export function markOf(need: Need | undefined, when: When): Mark {
  if (!need) return NO_FIGURE
  if (when === 'later') return directionMark(need.later.direction)
  if (when === 'now') {
    if (!need.now) return NO_FIGURE
    const { value, exactness } = need.now
    return { arrow: '', word: `${exactness ? EXACTNESS[exactness] : ''}${short(value, exactness)} people` }
  }
  const { growth } = need
  if (!growth) return NO_FIGURE
  if (growth.pace) return { arrow: PACE_ARROWS[growth.pace], word: PACE_LABELS[growth.pace] }
  return { arrow: '', word: figureWords(growth.percent) }
}

const PACE_WORDS: Record<Pace, string> = {
  faster: 'Growing faster than average',
  average: 'Growing about as fast as average',
  slower: 'Growing slower than average',
  fewer: 'Fewer jobs than now',
}

/** The headline over the growth of a field. Below the average is not always growth. */
export function growthHeadline({ percent: { value }, pace }: NonNullable<Need['growth']>): string {
  if (pace === 'fewer') return PACE_WORDS.fewer
  // So little less that the tile says Slower, not Fewer jobs.
  if (value <= 0)
    return pace ? 'About as many jobs as now' : value ? PACE_WORDS.fewer : 'As many jobs as now'
  return pace ? PACE_WORDS[pace] : 'Growing'
}

/** The last year of the official numbers. What employers expect is not one of them. */
export function countedUntil(need: Need | undefined): number | undefined {
  const years = [need?.growth?.percent, need?.openings].flatMap((figure) =>
    figure?.kind === 'projection' ? ['year' in figure.when ? figure.when.year : figure.when.to] : [],
  )
  return years.length ? Math.max(...years) : undefined
}

/** Said over the map, because a word like Faster means nothing without what it is compared with. */
export function captionOf(kind: 'fields' | 'industries', place: Place, when: When): string {
  if (when === 'now')
    return kind === 'fields'
      ? `How many people work in the jobs it leads to, ${IN_PLACE[place]}. A job can count for more than one field.`
      : `How many people work in it ${IN_PLACE[place]}.`
  if (when === 'later')
    return `Where it is heading ${IN_PLACE[place]} after the official numbers end. A direction, not a count.`
  return `Growth over about ten years ${IN_PLACE[place]}. A word such as Faster compares it with all jobs.`
}
