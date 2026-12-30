import { LABS, type LabTries } from '../../../engine/labs.ts'
import type { EngineState } from '../../../engine/records.ts'
import { LAST_GRADE } from '../../../engine/scale.ts'
import { el, type Child } from '../../../ui'
import type { AppContext } from '../../screen.ts'

/** What the end of a lab suggests: where to go from here, or a way back when it did not go well. */
export async function afterLab(context: AppContext, key: string, passed: boolean): Promise<Child[]> {
  const { content, learner, store, saved } = context
  // Downloaded at the end of a lab, so that its start does not wait for them.
  const [{ openEngine }, { guideOf, stepList }, { activitiesOf, labTries, resultsOf }] = await Promise.all([
    import('../../engine.ts'),
    import('./steps.ts'),
    import('../dashboard/work.ts'),
  ])
  await saved()
  const [engine, index] = await Promise.all([openEngine(content), content.index()])
  const activities = activitiesOf(index.courses)
  let state: EngineState
  let tries: LabTries
  if (learner) {
    const { id } = learner.profile
    const [mastery, records, results] = await Promise.all([
      store.mastery(id),
      store.records(id),
      resultsOf(store, id),
    ])
    state = { mastery, records }
    tries = labTries(activities, records.finished, results)
  } else {
    // Nothing is known about a guest, so the lab they chose says where they are.
    const [skill] = activities.get(key)?.skills ?? []
    const grade = skill && engine.graph.has(skill) ? engine.graph.get(skill).grade : undefined
    state = {
      mastery: [],
      records: grade === undefined ? {} : { start: { grade: Math.min(grade, LAST_GRADE) } },
    }
    tries = new Map([[key, { time: Date.now(), passed }]])
  }
  const guide = guideOf(engine, state, tries)
  if (passed) {
    const steps = guide.next(key)
    return [steps.length > 0 && el('h3', {}, 'Labs to try next'), stepList(steps, activities)]
  }
  const { steps } = guide.wayBack(key)
  return steps.length > 0
    ? [
        el('h3', {}, 'A way to get there'),
        el(
          'p',
          {},
          steps.length === 1
            ? 'This helps. Then do the lab again.'
            : `These ${steps.length === LABS.count ? 'three' : 'two'} steps help. Then do the lab again.`,
        ),
        stepList(steps, activities, { ordered: true }),
      ]
    : []
}
