import type { NumberControl, Thing, World } from '../interaction/world'
import { tidyList } from './numbers'
import { TOWN, TOWN_MAP, townPlaces } from './order'
import { grid } from './grid'
import type { Catalog, Equipment } from './outfit'

// A map of a town that the learner lays out. No three.js here. `town-models.ts` draws it.

const PIECES = {
  'town-house': ['house', 'A small house with a red roof.'],
  'town-apartments': ['apartment house', 'A tall house with many windows, where many families live.'],
  'town-school': ['school', 'A long yellow building with a flag.'],
  'town-shop': ['shop', 'A low building with a striped awning.'],
  'town-park': ['park', 'A green field with trees and a pond.'],
  'town-forest': ['forest', 'A dark green field with many pointed trees.'],
  'town-farm': ['farm', 'Brown and green rows of plants beside a red barn.'],
  'town-factory': ['factory', 'A wide gray building with two chimneys.'],
  'town-hospital': ['hospital', 'A white building with a blue H on its roof.'],
  'town-library': ['library', 'A building with white columns and an open book on its roof.'],
  'town-fire-station': ['fire station', 'A red building with two large doors and a tower.'],
  'town-station': ['train station', 'A long building beside a piece of railroad track.'],
} as const
export type TownPiece = keyof typeof PIECES
export const isTownPiece = (equipment = ''): equipment is TownPiece => Object.hasOwn(PIECES, equipment)
/** Where people live. */
const HOMES = ['town-house', 'town-apartments']

/** The column that the river takes, or 0. It leaves room on both sides. */
export const riverOf = (values: Equipment | Thing['values'] = {}): number => {
  const river = Math.round((values as Record<string, number>).river ?? 0)
  return river > 1 && river < TOWN.columns ? river : 0
}
const letter = (column: number) => String.fromCharCode(64 + column)
/** Such as "B2". */
export const square = (column: number, row: number) => `${letter(column)}${row}`

export const TOWN_TABLE: Catalog = {
  ...Object.fromEntries(
    Object.entries(PIECES).map(([id, [name, about]]) => [
      id,
      { name, about, movable: true, controls: townPlaces as NumberControl[] },
    ]),
  ),
  [TOWN_MAP]: {
    name: 'town map',
    about: (values) =>
      `A map of a town with north at the top. Streets divide it into ${TOWN.columns} columns, A to ${letter(TOWN.columns)}, and ${TOWN.rows} rows, 1 to ${TOWN.rows} from the top.${
        riverOf(values) ? ` A river fills column ${letter(riverOf(values))}.` : ''
      }`,
    holds: { action: 'place', only: Object.keys(PIECES), capacity: TOWN.columns * TOWN.rows - TOWN.rows },
  },
}

const kindOf = (equipment = '') => equipment.replace('town-', '')
interface Spot {
  thing: Thing
  column: number
  row: number
}
const blocks = (a: Spot, b: Spot) => Math.abs(a.column - b.column) + Math.abs(a.row - b.row)
/** Where `a` is, seen from `b`. */
export function side(a: Pick<Spot, 'column' | 'row'>, b: Pick<Spot, 'column' | 'row'>): string {
  const [down, across] = [Math.sign(a.row - b.row), Math.sign(a.column - b.column)]
  return `${['north', '', 'south'][down + 1]}${['west', '', 'east'][across + 1]}`
}
/** The same in words that young children know. The two are side by side. */
function beside(a: Spot, b: Spot): string {
  if (a.row !== b.row) return a.row < b.row ? 'above it' : 'below it'
  return a.column < b.column ? 'on the left' : 'on the right'
}
/** What a distance is when one of the two is not on the map, so no limit is kept by accident. */
const NOT_THERE = 99
const count = (many: number) => `${many} ${many === 1 ? 'block' : 'blocks'}`

export function simulateTown(world: World): void {
  const maps = world.things
    .filter(({ equipment }) => equipment === TOWN_MAP)
    .map(({ id, values }) => ({
      id,
      ...grid(world, id, { ...TOWN, names: ['across', 'down'], without: riverOf(values) }),
    }))
  if (!maps.length) return
  const kinds = [
    ...new Set(world.things.flatMap(({ equipment }) => (isTownPiece(equipment) ? [equipment] : []))),
  ]

  const laidOut = ({ spots }: (typeof maps)[number]): Spot[] =>
    spots().flatMap((id, i) =>
      id && !world.isHidden(id)
        ? [
            {
              thing: world.thing(id),
              column: (i % TOWN.columns) + 1,
              row: Math.floor(i / TOWN.columns) + 1,
            },
          ]
        : [],
    )
  const settle = (map: (typeof maps)[number]) => {
    const all = laidOut(map)
    const homes = all.filter(({ thing }) => HOMES.includes(thing.equipment!))
    world.setValue(map.id, 'pieces', all.length)
    for (const kind of kinds) {
      const those = all.filter(({ thing }) => thing.equipment === kind)
      const ways = those.length
        ? homes.map((home) => Math.min(...those.map((one) => blocks(home, one))))
        : []
      if (!HOMES.includes(kind)) {
        world.setValue(map.id, `farthest-${kindOf(kind)}`, ways.length ? Math.max(...ways) : NOT_THERE)
        // Without any on the map nobody lives close to it, but then the piece is still missing.
        world.setValue(map.id, `nearest-${kindOf(kind)}`, ways.length ? Math.min(...ways) : 0)
      }
      // Which way one lies from another is only clear when there is one of each.
      const [one] = those
      for (const other of kinds) {
        const [seenFrom, second] = all.filter(({ thing }) => thing.equipment === other)
        if (other === kind) continue
        const isClear = one && seenFrom && !second && those.length === 1
        world.setValue(
          map.id,
          `${kindOf(kind)}-from-${kindOf(other)}`,
          isClear ? side(one, seenFrom) : 'none',
        )
      }
    }
    world.setNote(
      map.id,
      all.map(({ thing, column, row }) => `${square(column, row)}: ${thing.name}`).join('; '),
    )
    return all
  }
  maps.forEach(settle)
  world.subscribe((outcome) => {
    // A lesson can set things out without a deed.
    if (!outcome) maps.forEach(settle)
  })
  world.addEffect(({ action, target }) => {
    if (action === 'travel') return undefined
    const laid = maps.map((map) => ({ map, all: settle(map) }))
    const { map, all } = laid.find(({ all }) => all.some(({ thing }) => thing.id === target)) ?? {}
    const here = all?.find(({ thing }) => thing.id === target)
    if (!map || !all || !here || (action !== 'place' && action !== 'set')) return undefined
    const neighbors = all
      .filter((other) => blocks(here, other) === 1)
      .map((other) => `the ${other.thing.name} ${beside(other, here)}`)
    const homes = all.filter(({ thing }) => HOMES.includes(thing.equipment!) && thing.id !== target)
    const nearest = homes.length ? Math.min(...homes.map((home) => blocks(home, here))) : 0
    const swapped = all.find(({ thing }) => thing.id === map.swapped())
    return {
      message: [
        `The ${here.thing.name} is on ${square(here.column, here.row)}.`,
        swapped &&
          `It changed places with the ${swapped.thing.name}, which is now on ${square(swapped.column, swapped.row)}.`,
        neighbors.length && `Next to it: ${tidyList(neighbors)}.`,
        nearest > 1 &&
          `The nearest ${HOMES.includes(here.thing.equipment!) ? 'other ' : ''}home is ${count(nearest)} away.`,
      ]
        .filter(Boolean)
        .join(' '),
    }
  })
}

export const isTown = (equipment = ''): boolean => equipment === TOWN_MAP || isTownPiece(equipment)
