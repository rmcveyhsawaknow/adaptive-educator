import type { World } from '../interaction/world'

interface Plan {
  columns: number
  rows: number
  /** The settings of a piece that move it across and down. */
  names: readonly [across: string, down: string]
  /** A column where nothing can go. A piece that is moved there goes on to the next one. */
  without?: number
}

/**
 * Keeps where each piece on a holder lies, in columns and rows that count from 1. A new piece takes the first free
 * place, and moving one to a taken place swaps the two.
 */
export function grid(world: World, holder: string, { columns, rows, names, without = 0 }: Plan) {
  const [across, down] = names
  let spots: (string | undefined)[] = Array.from({ length: columns * rows })
  /** What the last move changed places with. */
  let swapped: string | undefined
  const isOn = (id?: string) => {
    const place = id === undefined ? undefined : world.placeOf(id)
    return place?.at === 'on' && place.id === holder
  }
  const put = (id: string, column: number, row: number) => {
    world.setValue(id, across, column)
    world.setValue(id, down, row)
  }
  const refresh = () => {
    for (const id of spots) if (id && world.placeOf(id).at !== 'on') put(id, 0, 0)
    spots = spots.map((id) => (isOn(id) ? id : undefined))
    for (const { id } of world.things)
      if (isOn(id) && !spots.includes(id))
        spots[spots.findIndex((taken, i) => !taken && (i % columns) + 1 !== without)] = id
    for (const [i, id] of spots.entries()) if (id) put(id, (i % columns) + 1, Math.floor(i / columns) + 1)
  }
  world.addEffect(({ action, target, property, value }) => {
    const from = spots.indexOf(target)
    swapped = undefined
    if (action === 'set' && from >= 0 && (property === across || property === down)) {
      const old = from % columns
      let column = property === across ? Number(value) - 1 : old
      if (column + 1 === without) column += column > old ? 1 : -1
      const row = property === down ? Number(value) - 1 : Math.floor(from / columns)
      const to = row * columns + column
      if (to !== from) swapped = spots[to]
      ;[spots[from], spots[to]] = [spots[to], spots[from]]
    }
    refresh()
    return undefined
  })
  refresh()
  return { spots: () => spots, swapped: () => swapped }
}
