import { STUDY_STAND } from '../../env/equipment/order.ts'
import type { World } from '../../env/interaction/world.ts'
import type { Guidance } from '../../env/procedure/session.ts'
import type { Lab } from '../../schema/content.ts'

/**
 * A lab with a study model opens at its stand. When the work begins with something else, this takes the learner there.
 * Someone who has walked elsewhere before pressing Start stays where they are. Call it before the session follows the room.
 */
export function goToWork(
  world: World,
  { materials, stages }: Pick<Lab, 'materials' | 'stages'>,
  guidance: Guidance,
): void {
  const model = materials.find(({ model }) => model !== undefined)
  if (!model || world.station !== STUDY_STAND) return
  const step = stages[0]!.steps[0]!
  const stationsOf = (material: string) =>
    world.things
      .filter((thing) => thing.id === material || thing.material === material)
      .map(({ id }) => world.stationOf(id))
  // What the learner takes in hand first, and then what it is for.
  const first = [step.with, step.target].flatMap((id) => (id === undefined ? [] : stationsOf(id)))
  const isAtModel = [step.with, step.target, step.to].every(
    (id) => id === undefined || stationsOf(id).every((station) => station === STUDY_STAND),
  )
  if (isAtModel) return
  // Finding it is the task, or the learner works alone. Then it is enough to see where the materials are.
  const sought = step.find || guidance === 'independent'
  const others = materials.filter(({ id }) => id !== model.id).flatMap(({ id }) => stationsOf(id))
  const to = (sought ? [...others, ...first] : [...first, ...others]).find(
    (station) => station !== null && station !== STUDY_STAND,
  )
  if (to) world.pointAt(to)
}
