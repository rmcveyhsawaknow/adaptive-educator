// Connects the adaptive engine to the content. Loaded on demand, because most screens do not need it.
import { Coach, type Run } from '../engine/coach.ts'
import { createLearn } from '../engine/learn.ts'
import type { EngineRecords, Learn } from '../engine/records.ts'
import { dayOf } from '../engine/mastery.ts'
import { SkillGraph } from '../engine/skill-graph.ts'
import type { Item } from '../schema/content.ts'
import { guessChance } from './assessment/score.ts'
import type { Content } from './content.ts'
import type { AppContext } from './screen.ts'

async function loadGraph(content: Content): Promise<SkillGraph> {
  const { skills: subjects } = await content.index()
  const files = await Promise.all(subjects.map(content.skills))
  return new SkillGraph(files.flatMap(({ skills }) => skills))
}

export const loadEngine = async (content: Content): Promise<Learn> => createLearn(await loadGraph(content))

/** Follows the learner through one activity. Without a learner it starts from the grade of each skill. */
export async function loadCoach(
  { content, store, learner }: AppContext,
  { course, activity, run }: { course: string; activity: string; run?: Run },
): Promise<Coach<Item>> {
  const id = learner?.profile.id
  const [graph, mastery, records] = await Promise.all([
    loadGraph(content),
    id ? store.mastery(id) : [],
    id ? store.records(id) : ({} as Partial<EngineRecords>),
  ])
  const { plan } = records
  const planned =
    plan?.day === dayOf(Date.now())
      ? plan.items.find((item) => item.course === course && item.activity === activity)
      : undefined
  return new Coach<Item>({
    graph,
    state: { mastery, records },
    guessOf: guessChance,
    ...(run && { run }),
    ...(planned && planned.kind !== 'check' && { track: planned.kind }),
  })
}
