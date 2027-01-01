import type { Consequence, Thing, World } from '../interaction/world'
import { runModels } from '../lab/model-table'
import { tidyList } from './numbers'
import { arrange, IN_ROW, PLACES } from './order'
import type { Catalog, Equipment } from './outfit'
import { PICTURE_CARDS, PICTURES } from './pictures'
import { TOYS } from './toys'

// Pictures, letters and words that a learner sorts or puts in a row. No three.js here. `arranging-models.ts` draws them.

const movable = (equipment: Equipment): Equipment => ({ ...equipment, movable: true, controls: PLACES })

/** "a" for 1 to "z" for 26. */
export const letterOf = (values: Equipment | Record<string, number> = {}): string => {
  const { letter = 1, capital = 0 } = values as Record<string, number>
  const at = Math.min(26, Math.max(1, Math.round(letter)))
  return String.fromCharCode((capital ? 64 : 96) + at)
}
/** What a word card says: what its name has in quotation marks, or else the whole name, as the lab wrote it. */
export const wordOf = ({ name, label = name }: Pick<Thing, 'name' | 'label'>): string =>
  /["“]([^"”]+)["”]/.exec(label)?.[1] ?? label

/** What a learner reads or looks at before it is put somewhere. It is larger on the table, as far as there is room. */
export const isLarge = ({ equipment = '', values }: Pick<Thing, 'equipment' | 'values'>): boolean =>
  values?.block === 1 || /^(card$|letter$|thing-|toy-|map-)/.test(equipment)

/** What stands for a letter, and what stands for a word. */
const LETTERS = ['letter-tile', 'tone-bar']
const WORDS = ['word-card', 'beat-block']
const PIECES = Object.keys(PICTURES).map((name) => `picture-${name}`)

export const ARRANGING: Catalog = {
  ...Object.fromEntries(
    Object.entries(PICTURE_CARDS).map(([id, card]) => [
      id,
      movable({
        ...card,
        about: (values) =>
          values?.unnamed ? 'A picture card. What it shows is for you to say.' : String(card.about),
      }),
    ]),
  ),
  'letter-tile': movable({
    name: 'letter',
    about: (values) =>
      `A small wooden tile with the ${values?.capital ? 'capital ' : ''}letter ${letterOf(values)}.`,
  }),
  ...Object.fromEntries(Object.entries(TOYS).map(([id, toy]) => [id, movable(toy)])),
  'word-card': movable({
    name: 'word card',
    about: (values) =>
      values?.block ? 'A wooden block with a word on it.' : 'A white card with a word on it.',
  }),
  'beat-block': movable({
    name: 'beat block',
    about: ({ beats = 1, sounds = 1 } = {}) =>
      `A wooden block, ${beats === 1 ? '1 beat' : `${beats} beats`} long. ${['Its middle is empty, for silence.', 'It is one piece, for one sound.'][sounds] ?? `It has ${sounds} parts, for ${sounds} sounds.`}`,
  }),
  'tone-bar': movable({
    name: 'tone bar',
    about: (values) =>
      `A metal bar with the letter ${letterOf(values)}, as on a glockenspiel. Lower notes have longer bars.`,
  }),
  row: {
    name: 'row',
    about: (values) =>
      `${values?.train ? 'A toy train on its track. What is put on it gets a wagon of its own' : values?.press ? 'A printing press with a roller and a sheet of paper. What is put in it lies side by side' : 'A long wooden rack. What is put on it stands in a row'}, from left to right. It has room for ${IN_ROW}.`,
    holds: {
      action: 'place',
      only: [...PIECES, ...Object.keys(TOYS), ...LETTERS, ...WORDS],
      capacity: IN_ROW,
    },
  },
  'number-card': {
    name: 'number card',
    about: (values) =>
      `A large card with the number ${numberOn(values)} and an empty field to put counters on.`,
    holds: { action: 'place', only: ['counter'], capacity: 20 },
  },
  'number-pond': {
    name: 'pond',
    about: (values) =>
      `A pond with stones around it. The number ${numberOn(values)} stands on a board at its side.`,
    holds: { action: 'place', only: ['duck'], capacity: 20 },
  },
  duck: { name: 'duck', about: 'A yellow toy duck.', movable: true },
}

export const isArranged = (equipment = ''): boolean => Object.hasOwn(ARRANGING, equipment)

/** From 0 to 20, because that many counters fit. */
export const numberOn = ({ number: value = 1 }: Record<string, number> = {}) =>
  Math.min(20, Math.max(0, Math.round(value)))

/** Words as they stand in a text, with no space before an end mark or a comma, and "cat’s" and "cats’" in one piece. */
export const joinWords = (words: readonly string[]): string =>
  words
    .join(' ')
    .replace(/ (?=[,.!?]( |$))/g, '')
    .replace(/ (?=(s )?[’']( |$))/g, '')
    .replace(/(\S[’']) (?=(s|t|d|m|re|ve|ll)(\W|$))/g, '$1')

/** What letters and words say together: "cat", or "the-dog-runs" for word cards. */
export function spells(world: World, order: readonly string[]): string {
  let text = ''
  let before = ''
  for (const id of order) {
    const thing = world.thing(id)
    const { equipment = '' } = thing
    const part = LETTERS.includes(equipment)
      ? letterOf(thing.values).toLowerCase()
      : WORDS.includes(equipment)
        ? wordOf(thing)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
        : ''
    if (part) text += text && !(LETTERS.includes(before) && equipment === before) ? `-${part}` : part
    before = equipment
  }
  return text || 'none'
}

export function simulateArranging(world: World): void {
  const numbered = { 'number-card': ARRANGING['number-card']!, 'number-pond': ARRANGING['number-pond']! }
  runModels(world, numbered, ({ id, show, say }) => {
    const many = world.things.filter((thing) => {
      const at = world.placeOf(thing.id)
      return at.at === 'on' && at.id === id
    }).length
    const wanted = numberOn(world.thing(id).values)
    show({ pieces: many, matches: many === wanted })
    // Whether that is right is for the learner to see.
    const piece = world.thing(id).equipment === 'number-pond' ? 'duck' : 'counter'
    say(`it says ${wanted}, with ${many === 1 ? `1 ${piece}` : `${many || 'no'} ${piece}s`} on it`)
  })

  const rows = world.things
    .filter(({ equipment }) => equipment === 'row')
    .map(({ id }) => ({ id, order: arrange(world, id, 'row') }))
  if (!rows.length) return
  const settle = ({ id, order }: (typeof rows)[number]): string => {
    const now = order()
    const words = spells(world, now)
    world.setValue(id, 'pieces', now.length)
    world.setValue(id, 'order', now.map((one) => world.thing(one).material ?? one).join('-') || 'none')
    world.setValue(id, 'spells', words)
    const all = (kinds: string[]) =>
      now.length > 0 && now.every((one) => kinds.includes(world.thing(one).equipment ?? ''))
    const [letters, sentence] = [all(LETTERS), all(WORDS)]
    const said = now.map((one) => {
      const thing = world.thing(one)
      if (LETTERS.includes(thing.equipment ?? '')) return letterOf(thing.values)
      return WORDS.includes(thing.equipment ?? '') ? wordOf(thing) : `the ${thing.name}`
    })
    const reads = letters ? said.join(', ') : sentence ? joinWords(said) : tidyList(said)
    // What stands in it is read in order anyway. Letters and words are clearer without the names of their cards.
    world.setNote(id, letters || sentence ? `it reads: ${reads.replace(/\.$/, '')}` : '')
    if (!now.length) return 'Nothing is in the row now.'
    const text = `${letters || sentence ? 'It reads' : 'From left to right'}: ${reads}`
    return /[.!?]$/.test(text) ? text : `${text}.`
  }
  for (const row of rows) settle(row)
  world.subscribe((outcome) => {
    // A lesson can set things out without a deed.
    if (!outcome) for (const row of rows) settle(row)
  })
  world.addEffect(({ action, target, to }): Consequence | undefined => {
    if (action === 'travel') return undefined
    const messages = rows.map(settle)
    const changed = rows.findIndex(({ id, order }) =>
      action === 'place' ? to === id : action === 'set' && order().includes(target),
    )
    return changed < 0 ? undefined : { message: messages[changed]! }
  })
}
