import type { World } from '../interaction/world'
import { WORK_TABLE } from './order'

type WorkTable = typeof import('./work-table')
type Add = WorkTable['addWorkTable']

/**
 * Puts the table with a lab's materials into a room, as `addWorkTable` does. Its many models are downloaded only for
 * a lab that has a table, so the other lessons in the room open sooner.
 */
export async function setTableIn(
  scene: Parameters<Add>[0],
  world: World,
  setup: Parameters<Add>[2],
  at: Parameters<Add>[3],
): Promise<ReturnType<Add>> {
  if (!world.stations.some(({ id }) => id === WORK_TABLE)) return () => {}
  const { addWorkTable, loadBoards } = await import('./work-table')
  await loadBoards(world)
  return addWorkTable(scene, world, setup, at)
}
