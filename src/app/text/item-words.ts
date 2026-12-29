import type { Item, Lab } from '../../schema/content.ts'
import { shuffle, shuffleEntries, shuffleOptions } from '../assessment/shuffle.ts'
import { speakable, speakableLine } from './speakable.ts'

type Procedure = Pick<Lab, 'materials' | 'stages' | 'hazards'>

const inWords = (materials: Lab['materials']) =>
  materials.map(({ name, quantity = 1 }) => (quantity > 1 ? `${name} (${quantity})` : name)).join(', ')

/** The materials that no step uses and that are never safe to touch, such as a machine for trained people. */
function untouchable({ materials, stages, hazards }: Procedure) {
  const used = new Set(
    stages
      .flatMap(({ steps }) => steps)
      .flatMap((step) => [
        step.target,
        step.with,
        step.to,
        ...(step.given ?? []).map(({ target }) => target),
      ]),
  )
  const forbidden = new Set(hazards.map(({ rule }) => rule.type === 'forbid' && rule.target))
  return materials.filter(({ id }) => forbidden.has(id) && !used.has(id))
}

/** What a lab or a practical task needs, in words. */
export function neededThings(procedure: Procedure) {
  const not = untouchable(procedure)
  return inWords(procedure.materials.filter((material) => !not.includes(material)))
}

/** What to keep your hands off in a lab, in words. A test does not say it, because it asks who knows. */
export const thingsToLeave = (procedure: Procedure) => inWords(untouchable(procedure))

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
