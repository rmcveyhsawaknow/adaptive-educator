import type { Item } from '../../schema/content.ts'
import { shuffle, shuffleEntries, shuffleOptions } from '../assessment/shuffle.ts'
import { speakable, speakableLine } from './speakable.ts'

/** The materials of a practical task, in words. */
export const neededThings = ({ materials }: Extract<Item, { type: 'task' }>) =>
  materials.map(({ name, quantity = 1 }) => (quantity > 1 ? `${name} (${quantity})` : name)).join(', ')

const READING = new Set(
  ['decode-short', 'decode-long', 'multisyllable', 'fluency', 'fluency-grade-5'].map(
    (skill) => `ela.foundations.${skill}`,
  ),
)

/** How much of an item may be read aloud. */
export type Aloud = 'all' | 'prompt' | 'none'

/** Hearing an item that measures reading or spelling gives its answer away. */
export function aloudOf({ skills: [skill], prompt }: Item): Aloud {
  if (READING.has(skill)) return 'none'
  const seen = skill.startsWith('ela.') && prompt.startsWith('Look at')
  return seen || skill === 'ela.foundations.spelling' ? 'prompt' : 'all'
}

/** An item in words, or nothing when it may not be heard. What a picture shows is left out, because it can
 * give the answer away. A screen reader reads it with the picture. Choices come in the order on screen, because the order in the file gives answers away. */
export function itemWords(item: Item, seed: number): string {
  if (aloudOf(item) === 'none') return ''
  const choices = () => {
    switch (item.type) {
      case 'choice':
      case 'multi':
        return shuffleOptions(item.options, seed, item.id).map(({ text }) => text)
      case 'order':
        return shuffleEntries(item.entries, seed, item.id).map(({ text }) => text)
      case 'match':
        return [
          ...item.pairs.map(({ left }) => left),
          ...shuffle(item.pairs, seed, item.id).map(({ right }) => right),
        ]
      case 'hotspot':
        return item.regions.map(({ label }) => label)
      case 'task':
        return [item.goal, `You need: ${neededThings(item)}.`]
      default:
        return []
    }
  }
  const options = aloudOf(item) === 'all' ? choices().map(speakableLine) : []
  return [speakable(item.prompt), ...options].join(' ')
}
