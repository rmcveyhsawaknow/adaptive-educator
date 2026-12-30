import { MathUtils, type Vector3 } from 'three'
import type { World } from '../interaction/world'

/**
 * For a holder with columns and rows, such as a map: how a piece gets to the cell it was let go over. It goes across
 * and down in two moves, and a move to a taken cell would swap two pieces. So it goes the way that is free, and when
 * nothing can go to the cell it stays where the holder put it.
 */
export const inCells =
  (
    world: World,
    holder: string,
    [across, down]: readonly [string, string],
    { columns, rows, without }: { columns: number; rows: number; without?: number },
    cellAt: (point: Vector3) => [number, number],
  ) =>
  (piece: string, point: Vector3): [string, number][] => {
    const [x, z] = cellAt(point)
    const column = MathUtils.clamp(Math.round(x), 1, columns)
    const row = MathUtils.clamp(Math.round(z), 1, rows)
    const isTaken = (c: number, r: number) =>
      world.things.some(({ id }) => {
        const at = world.placeOf(id)
        const isThere = at.at === 'on' && at.id === holder && id !== piece
        return isThere && world.value(id, across) === c && world.value(id, down) === r
      })
    if (column === without || isTaken(column, row)) return []
    const now = [Number(world.value(piece, across)), Number(world.value(piece, down))] as const
    if (!isTaken(column, now[1]))
      return [
        [across, column],
        [down, row],
      ]
    if (!isTaken(now[0], row))
      return [
        [down, row],
        [across, column],
      ]
    return []
  }
