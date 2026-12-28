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
  survey: 'Survey',
  'industry-study': 'Industry study',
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

const FULL = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
const SHORT = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 3 })
const EXACTNESS = {
  about: 'About ',
  'at-least': 'At least ',
  'more-than': 'More than ',
  'less-than': 'Less than ',
  'up-to': 'Up to ',
} as const

/** A true minus sign, and a plus for growth. */
const signed = (value: number) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${FULL.format(Math.abs(value))}`
export const percent = (value: number) => `${signed(value)}%`
/** Small numbers in full, and big ones such as 78.2 million. */
const people = (value: number) =>
  value >= 1_000_000 ? `${FULL.format(value / 1_000_000)} million` : FULL.format(value)

function amount({ measure, value }: Figure): string {
  switch (measure) {
    case 'employed':
      return `${people(value)} people`
    case 'openings':
      return `${people(value)} openings a year`
    case 'hires':
      return `${people(value)} people to be hired`
    case 'shortfall':
      return `${people(value)} people missing`
    case 'change-count':
      return `${value < 0 ? `${people(-value)} fewer` : `${people(value)} more`} people`
    case 'change-percent':
      return percent(value)
    case 'share-percent':
      return `${FULL.format(value)}%`
    case 'pay':
      return `$${FULL.format(value)} a year`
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
    return { arrow: '', word: `${exactness ? EXACTNESS[exactness] : ''}${SHORT.format(value)} people` }
  }
  const { growth } = need
  if (!growth) return NO_FIGURE
  if (growth.pace) return { arrow: PACE_ARROWS[growth.pace], word: PACE_LABELS[growth.pace] }
  return { arrow: '', word: percent(growth.percent.value) }
}

/** The headline over the growth of a field. */
export const PACE_WORDS: Record<Pace, string> = {
  faster: 'Growing faster than average',
  average: 'Growing about as fast as average',
  slower: 'Growing slower than average',
  fewer: 'Fewer jobs than now',
}

/** Said over the map, because a word like Faster means nothing without what it is compared with. */
export function captionOf(place: Place, when: When): string {
  if (when === 'now') return `How many people work in it ${IN_PLACE[place]}.`
  if (when === 'later')
    return `Where it is heading ${IN_PLACE[place]} after the official numbers end. A direction, not a count.`
  return `Growth over about ten years, compared with all jobs ${IN_PLACE[place]}.`
}
