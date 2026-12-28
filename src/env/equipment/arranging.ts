import type { Consequence, Thing, World } from '../interaction/world'
import { runModels } from '../lab/model-table'
import { number, tidyList } from './numbers'
import { arrange } from './order'
import type { Catalog, Equipment } from './outfit'
import { PICTURE_CARDS, PICTURES } from './pictures'

// Pictures, letters and words that a learner sorts or puts in a row. No three.js here. `arranging-models.ts` draws them.

/** Holders that keep an order. */
const ROWS = ['row']
export const IN_ROW = 10
const place = number('position', 'place in the row', {
  min: 1,
  max: IN_ROW,
  step: 1,
  value: 0,
  on: ROWS,
  moves: ['Move it to the right', 'Move it to the left'],
})
const movable = (equipment: Equipment): Equipment => ({ ...equipment, movable: true, controls: [place] })

/** "a" for 1 to "z" for 26. */
export const letterOf = (values: Equipment | Record<string, number> = {}): string => {
  const { letter = 1, capital = 0 } = values as Record<string, number>
  const at = Math.min(26, Math.max(1, Math.round(letter)))
  return String.fromCharCode((capital ? 64 : 96) + at)
}
/** What a word card says: what its name has in quotation marks, or else the whole name, as the lab wrote it. */
export const wordOf = ({ name, label = name }: Pick<Thing, 'name' | 'label'>): string =>
  /["“]([^"”]+)["”]/.exec(label)?.[1] ?? label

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
  'word-card': movable({ name: 'word card', about: 'A white card with a word on it.' }),
  row: {
    name: 'row',
    about: `A long wooden rack. What is put on it stands in a row, from left to right. It has room for ${IN_ROW}.`,
    holds: { action: 'place', only: [...PIECES, 'letter-tile', 'word-card'], capacity: IN_ROW },
  },
  'number-card': {
    name: 'number card',
    about: (values) =>
      `A large card with the number ${numberOn(values)} and an empty field to put counters on.`,
    holds: { action: 'place', only: ['counter'], capacity: 20 },
  },
}

/** From 0 to 20, because that many counters fit. */
export const numberOn = ({ number: value = 1 }: Record<string, number> = {}) =>
  Math.min(20, Math.max(0, Math.round(value)))

/** What letters and words say together: "cat", or "the-dog-runs" for word cards. */
export function spells(world: World, order: readonly string[]): string {
  let text = ''
  let before = ''
  for (const id of order) {
    const thing = world.thing(id)
    const { equipment = '' } = thing
    const part =
      equipment === 'letter-tile'
        ? letterOf(thing.values).toLowerCase()
        : equipment === 'word-card'
          ? wordOf(thing)
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '')
          : ''
    if (part) text += text && !(before === 'letter-tile' && equipment === before) ? `-${part}` : part
    before = equipment
  }
  return text || 'none'
}

export function simulateArranging(world: World): void {
  runModels(world, { 'number-card': ARRANGING['number-card']! }, ({ id, show, say }) => {
    const many = world.things.filter((thing) => {
      const at = world.placeOf(thing.id)
      return at.at === 'on' && at.id === id
    }).length
    const wanted = numberOn(world.thing(id).values)
    show({ pieces: many, matches: many === wanted })
    // Whether that is right is for the learner to see.
    say(`it says ${wanted}, with ${many === 1 ? '1 counter' : `${many || 'no'} counters`} on it`)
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
    const all = (kind: string) => now.length > 0 && now.every((one) => world.thing(one).equipment === kind)
    const [letters, sentence] = [all('letter-tile'), all('word-card')]
    const said = now.map((one) => {
      const thing = world.thing(one)
      if (thing.equipment === 'letter-tile') return letterOf(thing.values)
      return thing.equipment === 'word-card' ? wordOf(thing) : `the ${thing.name}`
    })
    const reads = letters ? said.join(', ') : sentence ? said.join(' ') : tidyList(said)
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
