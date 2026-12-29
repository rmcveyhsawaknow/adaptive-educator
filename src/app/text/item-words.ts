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

/** Reading skills of children who may not be able to read the question about a word yet. */
const FIRST_READING = new Set(['ela.foundations.decode-short', 'ela.foundations.decode-long'])

/** How much of an item may be read aloud. `direction` says what to do and leaves out the words to read. */
export type Aloud = 'all' | 'prompt' | 'direction' | 'none'

/** Words that a direction may share with the text to read, because they are not what the item asks for. */
const PLAIN = new Set(
  'a an and did do does has have he how in is it its many of on one or she that the they this to two was what where which who word words you'.split(
    ' ',
  ),
)
const wordsIn = (text: string) => text.toLowerCase().match(/[\p{L}’']+/gu) ?? []

/**
 * What to do in an item such as "Read this word: rope. Which one has the same middle sound?", without "rope". A
 * question that holds a word of the text or of an option is left for the learner to read.
 */
function directionOf(item: Pick<Item, 'prompt'>): string | undefined {
  const prompt = speakable(item.prompt)
  // In 'Read “basket”. Clap it. How many claps?' all that follows the word is the question.
  const quoted = /^Read [“"]([^”"]+)[”"]\.\s(.*\?)$/s.exec(prompt)
  const parts =
    quoted ?? /^(Read (?:this|these|the)(?: words?)?)[:.]\s(.*?)([^.!?:]+\?)$/s.exec(prompt)?.slice(1)
  if (!parts) return undefined
  const [, text, asked] = parts
  const start = quoted ? (/\s/.test(text!) ? 'Read the words' : 'Read the word') : parts[0]
  const question = asked!.trim().replace(/[“"][^”"\s]+[”"]/g, 'the word in the question')
  const options = 'options' in item ? (item as Extract<Item, { type: 'choice' }>).options : []
  const toRead = new Set([text!, ...options.map((option) => option.text)].flatMap(wordsIn))
  const tells = wordsIn(question).some((word) => toRead.has(word) && !PLAIN.has(word))
  return `${start}. ${tells ? 'Then read the question.' : question}`
}

/** Hearing an item that measures reading or spelling gives its answer away. */
export function aloudOf(item: Pick<Item, 'skills' | 'prompt'>): Aloud {
  const { skills, prompt } = item
  const skill = skills[0]!
  if (FIRST_READING.has(skill) && directionOf(item)) return 'direction'
  if (READING.has(skill)) return 'none'
  const seen = skill.startsWith('ela.') && prompt.startsWith('Look at')
  return seen || skill === 'ela.foundations.spelling' ? 'prompt' : 'all'
}

/** Whether someone who listens has heard the prompt itself. */
export const givesPrompt = (aloud: Aloud): boolean => aloud === 'all' || aloud === 'prompt'

/** An item in words, or nothing when it may not be heard. What a picture shows is left out, because it can
 * give the answer away. A screen reader reads it with the picture. Choices come in the order on screen, because the order in the file gives answers away. */
export function itemWords(item: Item, seed: number): string {
  const aloud = aloudOf(item)
  if (aloud === 'none') return ''
  if (aloud === 'direction') return directionOf(item)!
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
  const options = aloud === 'all' ? choices().map(speakableLine) : []
  return [speakable(item.prompt), ...options].join(' ')
}
