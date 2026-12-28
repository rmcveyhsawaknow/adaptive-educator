import type { NumberControl, World } from '../interaction/world'
import { number } from './numbers'

// Places in a row and on a wall, which the learner changes.

/** The station of the table that a lab brings. */
export const WORK_TABLE = 'work-table'
/** The station of the study model. Its stand is where the table would be, and only one of them shows at a time. */
export const STUDY_STAND = 'study-stand'
/** Whether a station is in the open floor, where a lab's table or a study model stands. */
export const isOpenFloor = (station: string) => station === WORK_TABLE || station === STUDY_STAND

/** Holders that keep an order. */
const ROWS = ['row', 'timeline']
const WALLS = ['gallery-wall']
export const IN_ROW = 10
/** Two rows on the wall. */
export const WALL = { columns: 4, rows: 2 }
export const ON_WALL = WALL.columns * WALL.rows
const NTH = ['first', 'second', 'third', 'fourth']
/** Such as "second in the upper row". */
export const spotName = (spot: number) =>
  `${NTH[(spot - 1) % WALL.columns]} in the ${spot > WALL.columns ? 'lower' : 'upper'} row`

export const TOWN_MAP = 'town-map'
/** The squares of a town map, with north at the top. */
export const TOWN = { columns: 6, rows: 4 }
export const townPlaces: NumberControl[] = [
  number('across', 'place across', {
    min: 1,
    max: TOWN.columns,
    value: 0,
    on: [TOWN_MAP],
    moves: ['Move it to the east', 'Move it to the west'],
    toldByModel: true,
    show: (column) => `column ${String.fromCharCode(64 + Math.max(1, column))}`,
  }),
  number('down', 'place down', {
    min: 1,
    max: TOWN.rows,
    value: 0,
    on: [TOWN_MAP],
    moves: ['Move it to the south', 'Move it to the north'],
    toldByModel: true,
    show: (row) => `row ${row}`,
  }),
]

/** The places a thing can have. Each is on offer only on such a holder. */
export const PLACES: NumberControl[] = [
  number('position', 'place from the left', {
    min: 1,
    max: IN_ROW,
    value: 0,
    on: ROWS,
    among: true,
    moves: ['Move it to the right', 'Move it to the left'],
  }),
  number('column', 'place from the left', {
    min: 1,
    max: WALL.columns,
    value: 0,
    on: WALLS,
    moves: ['Move it to the right', 'Move it to the left'],
  }),
  number('level', 'row on the wall', {
    min: 1,
    max: WALL.rows,
    value: 0,
    on: WALLS,
    moves: ['Move it down', 'Move it up'],
    show: (level) => (level > 1 ? 'the lower row' : 'the upper row'),
  }),
]

/**
 * Keeps what lies on a holder in an order that the learner can change. A new piece goes to the end. Each piece
 * has a number control `position`, which moves it, and the others make room. Call the result for the ids in order.
 */
export function arrange(world: World, holder: string, what: string): () => string[] {
  let order: string[] = []
  const isOn = (id: string) => {
    const place = world.placeOf(id)
    return place.at === 'on' && place.id === holder
  }
  const refresh = () => {
    const on = world.things.filter(({ id }) => isOn(id)).map(({ id }) => id)
    const before = order
    order = [...order.filter((id) => on.includes(id)), ...on.filter((id) => !order.includes(id))]
    // Beside a holder nothing has a place, so a check on its place can't pass.
    for (const id of before) if (world.placeOf(id).at !== 'on') world.setValue(id, 'position', 0)
    for (const [i, id] of order.entries()) world.setValue(id, 'position', i + 1)
  }
  world.addGuard(({ action, target, property }) => {
    if (action !== 'set' || property !== 'position') return null
    if (!order.includes(target))
      // Another holder can have it.
      return world.placeOf(target).at === 'on'
        ? null
        : `Put the ${world.thing(target).name} in the ${what} first.`
    return null
  })
  world.addEffect(({ action, target, property, value }) => {
    if (action === 'set' && property === 'position' && order.includes(target)) {
      order = order.filter((id) => id !== target)
      order.splice(Number(value) - 1, 0, target)
    }
    refresh()
    return undefined
  })
  refresh()
  return () => order
}
