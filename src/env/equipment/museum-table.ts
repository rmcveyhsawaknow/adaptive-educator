import type { Consequence, Thing, World } from '../interaction/world'
import { wordOf } from './arranging'
import { yearName } from '../museum/wing'
import { choice } from '../lab/model-table'
import { tidy, tidyList } from './numbers'
import { arrange, ON_WALL, PLACES, spotName, WALL } from './order'
import type { Catalog, Equipment, Values } from './outfit'
import { PICTURES } from './pictures'

// Objects, events and works of art that a learner puts on a timeline or hangs on a wall. No three.js here.
// `museum-table-models.ts` draws them.

/** Small copies of what the museum shows. The shapes are in `src/env/museum/forms.ts`. */
const OBJECTS = {
  jar: ['clay jar', 'A round clay jar with a narrow neck and a brass band.'],
  bowl: ['bowl', 'A wide bowl, blue-green outside and pale inside.'],
  tablet: ['clay tablet', 'A thick clay tablet on a stand, with rows of small pressed marks.'],
  scroll: ['scroll', 'A scroll, rolled open between two wooden rods, with lines of writing.'],
  book: ['old book', 'An open book with a brown cover.'],
  statue: ['statue', 'A small stone statue of a person, on a dark base.'],
  mask: ['mask', 'A golden mask of a calm face, on a stand.'],
  necklace: ['necklace', 'A necklace of red, blue-green and golden beads, on a dark bust.'],
  tool: ['stone tool', 'A gray stone with chipped, sharp edges, on a stand.'],
  boat: ['model boat', 'A small wooden model of a boat with raised ends and one sail.'],
  pyramid: ['model pyramid', 'A small model of a pyramid with steps and a golden top.'],
  temple: ['model temple', 'A small model of a temple with white columns and a red roof.'],
  house: ['model house', 'A small model of a house with a brown roof, on a green base.'],
  coin: ['old coin', 'A large golden coin, on a stand.'],
  lamp: ['oil lamp', 'A small clay oil lamp with a handle and a spout for the flame.'],
  globe: ['old globe', 'A blue-green globe with a brass ring around it.'],
  helmet: ['helmet', 'A golden helmet with a red crest.'],
  textile: ['woven cloth', 'A cloth with colored stripes, in a wooden frame.'],
  figurine: ['small figure', 'A small blue-green figure of an animal with four legs.'],
  machine: ['machine', 'Two gear wheels that turn each other, on a wooden base.'],
} as const
export type Form = keyof typeof OBJECTS

export const ART = {
  landscape: ['landscape', 'hills with a road that leads to the back, under a wide sky'],
  'still-life': ['still life', 'a jug and three fruits on a table'],
  city: ['picture of a city', 'tall buildings in front of a low sun'],
  waves: ['picture of waves', 'waves that curl over each other'],
  shapes: ['picture of shapes', 'large circles, squares and lines, and nothing that has a name'],
  pattern: ['picture of a pattern', 'the same leaf again and again, in even rows'],
} as const
export type Art = keyof typeof ART

export const formOf = (equipment = ''): Form | undefined => named(equipment, 'museum-', OBJECTS)
export const artOf = (equipment = ''): Art | undefined => named(equipment, 'art-', ART)
function named<T extends object>(equipment: string, start: string, all: T): keyof T | undefined {
  const name = equipment.startsWith(start) ? equipment.slice(start.length) : ''
  return Object.hasOwn(all, name) ? (name as keyof T) : undefined
}

export const ON_LINE = 8
const movable = (equipment: Equipment): Equipment => ({ ...equipment, movable: true, controls: PLACES })
const ids = (start: string, all: object) => Object.keys(all).map((name) => `${start}-${name}`)

const PIECES: Catalog = {
  ...Object.fromEntries(
    Object.entries(OBJECTS).map(([form, [name, about]]) => [`museum-${form}`, movable({ name, about })]),
  ),
  ...Object.fromEntries(
    Object.entries(ART).map(([art, [name, about]]) => [
      `art-${art}`,
      movable({
        name,
        about: (values) =>
          `A framed picture in ${values?.warm ? 'warm reds and yellows' : 'cool blues and greens'}: ${about}.`,
      }),
    ]),
  ),
  'event-card': movable({ name: 'event card', about: 'A card with the name of an event.' }),
}

export const MUSEUM_TABLE: Catalog = {
  ...PIECES,
  timeline: {
    name: 'timeline',
    about: `A long board with an arrow from the earliest on the left to the latest on the right. It has room for ${ON_LINE} things.`,
    holds: {
      action: 'place',
      only: [...Object.keys(PIECES), ...ids('picture', PICTURES)],
      capacity: ON_LINE,
    },
    controls: (values) => (values?.dates ? [choice('dates', 'dates', ['hidden', 'shown'])] : []),
  },
  'gallery-wall': {
    name: 'gallery wall',
    about: `A dark wall with ${WALL.rows} rows of ${WALL.columns} places to hang things.`,
    holds: {
      action: 'place',
      only: [...Object.keys(PIECES), ...ids('picture', PICTURES)].filter((id) => !id.startsWith('museum-')),
      capacity: ON_WALL,
    },
  },
}

const yearOf = ({ values }: Pick<Thing, 'values'>): number | undefined =>
  (values as Values | undefined)?.year

export function simulateMuseumTable(world: World): void {
  const lines = world.things
    .filter(({ equipment }) => equipment === 'timeline')
    .map(({ id }) => ({ id, order: arrange(world, id, 'row') }))
  /** How many things have to be there: as many as the lab says, or else all that it set out for this. */
  const wanted = (id: string, fits: (thing: Thing) => boolean, holders: string) =>
    world.thing(id).values?.pieces ??
    world.things.filter((thing) => {
      const place = world.placeOf(thing.id)
      const elsewhere = place.at === 'on' && place.id !== id && world.thing(place.id).equipment === holders
      return fits(thing) && !elsewhere && !world.isHidden(thing.id)
    }).length
  const isThere = (id: string | undefined): id is string => id !== undefined && !world.isHidden(id)

  const settleLine = ({ id, order }: (typeof lines)[number]): string => {
    const now = order()
      .filter(isThere)
      .map((one) => world.thing(one))
    const years = now.flatMap((thing) => yearOf(thing) ?? [])
    world.setValue(id, 'pieces', now.length)
    world.setValue(id, 'order', now.map(({ id: one, material }) => material ?? one).join('-') || 'none')
    world.setValue(
      id,
      'in-order',
      years.length > 1 &&
        years.length >= wanted(id, (thing) => yearOf(thing) !== undefined, 'timeline') &&
        years.every((year, i) => !i || year >= years[i - 1]!),
    )
    const shown = world.value(id, 'dates') === 'shown'
    const said = now.map((thing) => {
      const year = yearOf(thing)
      const name = thing.equipment === 'event-card' ? wordOf(thing) : `the ${thing.name}`
      return shown && year !== undefined ? `${name}, ${yearName(year)}` : name
    })
    world.setNote(id, shown && now.length ? `with dates: ${said.join('; ')}` : '')
    return now.length
      ? `On the timeline, from left to right: ${shown ? said.join('; ') : tidyList(said)}.`
      : 'Nothing is on the timeline now.'
  }

  const walls = world.things
    .filter(({ equipment }) => equipment === 'gallery-wall')
    .map(({ id }) => ({ id, ...hang(world, id) }))
  const settleWall = ({ id, spots }: (typeof walls)[number]): string => {
    const now = spots().map((one) => (isThere(one) ? one : undefined))
    const hung = now.filter(isThere).map((one) => world.thing(one))
    const weigh = (isLeft: boolean) =>
      tidy(
        now.reduce(
          (sum, one, i) =>
            one && i % WALL.columns < WALL.columns / 2 === isLeft
              ? sum + (world.thing(one).values?.weight ?? 1)
              : sum,
          0,
        ),
      )
    const [left, right] = [weigh(true), weigh(false)]
    const balance = tidy(left - right)
    const { only = [] } = world.thing(id).holds ?? {}
    const all = wanted(id, (thing) => only.includes(thing.id), 'gallery-wall')
    const results = {
      pieces: hung.length,
      order: hung.map(({ id: one, material }) => material ?? one).join('-') || 'none',
      'left-weight': left,
      'right-weight': right,
      balance,
      balanced: balance === 0 && hung.length > 1 && hung.length >= Math.min(ON_WALL, all),
    }
    for (const [property, value] of Object.entries(results)) world.setValue(id, property, value)
    const side =
      left === right
        ? 'Both halves of the wall draw the eye equally'
        : `The ${left > right ? 'left' : 'right'} half of the wall draws the eye more`
    world.setNote(id, hung.length ? side.toLowerCase() : '')
    return hung.length ? `${side}.` : 'Nothing hangs on the wall now.'
  }
  const settle = () =>
    new Map([
      ...lines.map((line) => [line.id, settleLine(line)] as const),
      ...walls.map((wall) => [wall.id, settleWall(wall)] as const),
    ])
  if (!lines.length && !walls.length) return
  settle()
  world.subscribe((outcome) => {
    // A lesson can set things out without a deed.
    if (!outcome) settle()
  })
  world.addEffect(({ action, target, to }): Consequence | undefined => {
    if (action === 'travel') return undefined
    const messages = settle()
    if (action !== 'place' && action !== 'set') return undefined
    const place = world.placeOf(target)
    const holder = action === 'place' ? (to ?? '') : place.at === 'on' ? place.id : target
    const message = messages.get(holder)
    const wall = walls.find(({ id }) => id === holder)
    if (!message || !wall || target === holder) return message ? { message } : undefined
    const swapped = wall.swapped()
    const where = `It hangs ${spotName(wall.spots().indexOf(target) + 1)}.`
    const other = swapped ? ` It changed places with the ${world.thing(swapped).name}.` : ''
    return { message: `${where}${other} ${message}` }
  })
}

/** Keeps where each thing hangs. A new one takes the first free place, and moving to a taken place swaps the two. */
function hang(world: World, holder: string) {
  let spots: (string | undefined)[] = Array.from({ length: ON_WALL })
  /** What the last move changed places with. */
  let swapped: string | undefined
  const isOn = (id?: string) => {
    const place = id === undefined ? undefined : world.placeOf(id)
    return place?.at === 'on' && place.id === holder
  }
  const put = (id: string, column: number, level: number) => {
    world.setValue(id, 'column', column)
    world.setValue(id, 'level', level)
  }
  const refresh = () => {
    for (const id of spots) if (id && world.placeOf(id).at !== 'on') put(id, 0, 0)
    spots = spots.map((id) => (isOn(id) ? id : undefined))
    for (const { id } of world.things)
      if (isOn(id) && !spots.includes(id)) spots[spots.indexOf(undefined)] = id
    for (const [i, id] of spots.entries())
      if (id) put(id, (i % WALL.columns) + 1, Math.floor(i / WALL.columns) + 1)
  }
  world.addEffect(({ action, target, property, value }) => {
    const from = spots.indexOf(target)
    swapped = undefined
    if (action === 'set' && from >= 0 && (property === 'column' || property === 'level')) {
      const column = property === 'column' ? Number(value) - 1 : from % WALL.columns
      const level = property === 'level' ? Number(value) - 1 : Math.floor(from / WALL.columns)
      const to = level * WALL.columns + column
      if (to !== from) swapped = spots[to]
      ;[spots[from], spots[to]] = [spots[to], spots[from]]
    }
    refresh()
    return undefined
  })
  refresh()
  return { spots: () => spots, swapped: () => swapped }
}
