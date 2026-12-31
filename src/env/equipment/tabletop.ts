import type { Lab } from '../../schema/content'
import { World, type Reading, type Station, type Thing } from '../interaction/world'
import { ARRANGING, simulateArranging } from './arranging'
import { inches } from './inches'
import { MATH_TABLE, simulateMath } from './math-table'
import { WORK_TABLE } from './order'
import { MUSEUM_TABLE, simulateMuseumTable } from './museum-table'
import { PROP_TABLE } from './props'
import { CASE_SCENES, MAP_SCENES, MORE_SCENES, SCENES, STORY_SCENES } from './scenes'
import { simulateTown, TOWN_TABLE } from './town'
import { NETWORK, simulateNetwork } from './network'
import { PROGRAM, simulateProgram } from './program'
import { QUANTUM, simulateQuantum } from './quantum'
import { MACHINE, SIMULATIONS } from './simulation-names'
import { midSentence } from './names'
import { outfit, type Catalog } from './outfit'

// Things for work at a table: labs in the study nook, the classroom, the museum and at historic places.
// No three.js here. `tabletop-models.ts` has a model for each equipment id.

/** The station that such a room gets when a lab brings materials. */

/** The whole fraction strip, in inches. */
const WHOLE_INCHES = 12
/** Sizes of what a lab gives no `values` for. A `share` is a part of the whole strip, and a `length` is in inches. */
const USUAL = { share: 1, strip: 3, card: 5 }

const size = (world: World, id: string, property: string, usual: number) =>
  Number(world.value(id, property) ?? usual)
/** How much of the whole a fraction strip is. */
export const shareOf = (world: World, id: string) => size(world, id, 'share', USUAL.share)
/** In inches. */
export function lengthOf(world: World, id: string): number {
  const { equipment } = world.thing(id)
  if (equipment === 'fraction-strip') return shareOf(world, id) * WHOLE_INCHES
  return size(world, id, 'length', equipment === 'paper-card' ? USUAL.card : USUAL.strip)
}

const nearly = (a: number, b: number) => Math.abs(a - b) < 0.002

export const TABLETOP = {
  'fraction-strip': {
    name: 'fraction strip',
    about: 'A flat paper strip. Its length shows how much of the whole it is.',
    movable: true,
    accepts: [
      { with: 'fraction-strip', action: 'measure', label: 'Compare the {thing} with the {tool}' },
      { with: 'ruler', action: 'measure' },
    ],
    holds: { action: 'place', only: ['fraction-strip'], capacity: 24 },
  },
  'paper-strip': {
    name: 'paper strip',
    about: 'A colored strip of paper, cut straight at both ends.',
    movable: true,
    accepts: [{ with: 'ruler', action: 'measure' }],
  },
  'paper-card': {
    name: 'card',
    about: 'A plain card. Strips can be laid along its near edge, from the left end.',
    accepts: [{ with: 'ruler', action: 'measure' }],
    holds: { action: 'place', only: ['paper-strip'], capacity: 8 },
  },
  ruler: {
    name: 'ruler',
    about: 'A wooden ruler, 12 inches long. Eight small marks divide each inch.',
    movable: true,
  },
  counter: { name: 'counter', about: 'A small round disc for counting.', movable: true },
  tray: {
    name: 'tray',
    about: 'A shallow tray to sort things into.',
    movable: true,
    holds: { action: 'place', capacity: 24 },
  },
  card: {
    name: 'card',
    about: 'A paper card with a few lines of writing.',
    movable: true,
    accepts: [
      { with: 'pencil', action: 'mark', undoes: true },
      { with: 'highlighter', action: 'mark', undoes: true },
    ],
  },
  chart: {
    name: 'chart',
    about: 'A large sheet with room for cards.',
    holds: { action: 'place', only: ['card'], capacity: 12 },
  },
  ...MATH_TABLE,
  ...PROGRAM,
  ...NETWORK,
  ...QUANTUM,
  ...SIMULATIONS,
  ...ARRANGING,
  ...MUSEUM_TABLE,
  ...TOWN_TABLE,
  ...SCENES,
  ...PROP_TABLE,
  ...MORE_SCENES,
  ...MAP_SCENES,
  ...STORY_SCENES,
  ...CASE_SCENES,
  pencil: { name: 'pencil', about: 'A sharp pencil.', movable: true },
  highlighter: {
    name: 'highlighter',
    about: 'A yellow marker that words still show through.',
    movable: true,
  },
} as Catalog

export interface TableRoom {
  stations: Station[]
  /** What belongs to the room itself. A lab's materials must not use the ids of these. */
  things: Thing[]
  start?: string
  materials?: Lab['materials']
}

/** A room for reading and looking. When a lab brings materials, they are set out on a table of their own. */
export function tableRoom({ stations, things, start, materials }: TableRoom): World {
  // A material can stand for something of the room, such as the globe. It then has the id and name that the lab gave it.
  const open = [...(materials ?? [])]
  const room = things.map((thing) => {
    const at = open.findIndex(({ equipment }) => equipment !== undefined && equipment === thing.equipment)
    if (at === -1) return thing
    const [{ id, name, values }] = open.splice(at, 1)
    return { ...thing, id, name: midSentence(name), material: id, values }
  })
  // With nothing left to set out, the lab happens in the room itself.
  if (!open.length) return new World({ stations, things: room, start })
  const world = outfit({
    catalog: TABLETOP,
    stations: [{ id: WORK_TABLE, name: 'work table' }, ...stations],
    room,
    start: WORK_TABLE,
    materials: open,
    // The things on the table need no safety gear.
    gearStation: 'work table',
    fixed: {},
    tools: {},
  })
  simulateTable(world)
  return world
}

/** Makes the things on the work table do what they do. */
export function simulateTable(world: World): void {
  simulate(world)
  simulateMath(world)
  simulateProgram(world)
  simulateNetwork(world)
  simulateQuantum(world)
  MACHINE.board?.simulate(world)
  simulateArranging(world)
  simulateMuseumTable(world)
  simulateTown(world)
}

/** The strips on a card or on a longer strip, from left to right, with their lengths in inches. */
export function stripsOn(world: World, holder: string): { id: string; slot: number; length: number }[] {
  return world.things
    .flatMap(({ id }) => {
      const place = world.placeOf(id)
      return place.at === 'on' && place.id === holder
        ? [{ id, slot: place.slot, length: lengthOf(world, id) }]
        : []
    })
    .sort((a, b) => a.slot - b.slot)
}

/** Strips cover a part of what they lie on, instruments show a value, and marks stay. */
function simulate(world: World) {
  const holders = world.things.filter(
    ({ equipment }) => equipment === 'fraction-strip' || equipment === 'paper-card',
  )
  /** In inches on a card, and as a part of the strip below on a fraction strip. */
  const cover = () => {
    for (const { id, equipment } of holders) {
      const sum = stripsOn(world, id).reduce((total, { length }) => total + length, 0)
      const covered = equipment === 'paper-card' ? sum : sum / lengthOf(world, id)
      world.setValue(id, 'covered', Number(covered.toFixed(6)))
    }
  }
  cover()

  world.addGuard(({ action, target, to }) => {
    if (action !== 'place' || !to || world.thing(to).equipment !== 'fraction-strip') return null
    const used = stripsOn(world, to).reduce((sum, { length }) => sum + length, 0)
    return used + lengthOf(world, target) > lengthOf(world, to) + 0.01
      ? `There is not enough room left on the ${world.thing(to).name}.`
      : null
  })
  world.addEffect(({ action, target, with: tool, value }) => {
    cover()
    // The room can have things of its own, with rulers of its own.
    if (action === 'travel' || !Object.hasOwn(TABLETOP, world.thing(target).equipment ?? '')) return
    if (action === 'mark') {
      world.setValue(target, 'marked', value !== false)
      world.setValue(target, 'marked-with', value === false ? 'none' : tool!)
      world.setNote(target, value === false ? '' : `marked with the ${world.thing(tool!).name}`)
    }
    if (action !== 'measure' || !tool) return
    const { name, equipment } = world.thing(target)
    const reading = (property: string, value: number, text: string): Reading => ({
      property,
      of: target,
      name,
      value,
      text,
    })
    if (world.thing(tool).equipment === 'ruler') {
      if (equipment === 'paper-card') {
        const covered = Number(world.value(target, 'covered'))
        const [edge, border] = [inches(lengthOf(world, target)), inches(covered)]
        return {
          message: `The edge is ${edge} long. The strips on it cover ${border}.`,
          readings: [reading('length', lengthOf(world, target), edge), reading('covered', covered, border)],
        }
      }
      const length = lengthOf(world, target)
      return {
        message: `It is ${inches(length)} long.`,
        readings: [reading('length', length, inches(length))],
      }
    }
    return compare(reading, shareOf(world, target), shareOf(world, tool), world.thing(tool).name)
  })
}

/** Lays one fraction strip beside another, with the left ends in line. */
function compare(
  reading: (property: string, value: number, text: string) => Reading,
  share: number,
  other: number,
  otherName: string,
): { message: string; readings: Reading[] } {
  const twelfths = (share - other) * 12
  const count = Math.round(twelfths)
  const by = Math.abs(count) === 1 ? '1 twelfth' : `${Math.abs(count)} twelfths`
  const times = Math.round(other / share)
  const fits = times > 1 && nearly(times * share, other)
  const message = nearly(share, other)
    ? `Both are the same length.`
    : fits
      ? `${times} of these are as long as the ${otherName}.`
      : nearly(count, twelfths)
        ? `It is ${by} of the whole ${count > 0 ? 'longer' : 'shorter'} than the ${otherName}.`
        : `It is ${twelfths > 0 ? 'longer' : 'shorter'} than the ${otherName}.`
  const difference = Number(twelfths.toFixed(4))
  return {
    message,
    readings: [
      ...(nearly(other, 1)
        ? [reading('share-of-whole', share, fits ? `1/${times}` : `${Number(share.toFixed(2))}`)]
        : []),
      reading('twelfths-longer', difference, `${difference}`),
    ],
  }
}
