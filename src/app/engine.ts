// Connects the adaptive engine to the content. Loaded on demand, because most screens do not need it.
import type { Catalog } from '../engine/catalog.ts'
import { Coach, type Run } from '../engine/coach.ts'
import { fieldProfiles, type FieldProfile } from '../engine/fit.ts'
import { createLearn } from '../engine/learn.ts'
import { dayOf } from '../engine/mastery.ts'
import { Planner } from '../engine/plan.ts'
import type { EngineRecords, Learn } from '../engine/records.ts'
import { SkillGraph } from '../engine/skill-graph.ts'
import type { ContentIndex } from '../schema/content-index.ts'
import type { Item } from '../schema/content.ts'
import { guessChance } from './assessment/score.ts'
import type { Content } from './content.ts'
import { PLACEMENT_MINUTES, placementId } from './placement.ts'
import type { AppContext } from './screen.ts'

async function loadGraph(content: Content): Promise<SkillGraph> {
  const { skills: subjects } = await content.index()
  const files = await Promise.all(subjects.map(content.skills))
  return new SkillGraph(files.flatMap(({ skills }) => skills))
}

/** Checks come in this order. The other subjects follow in the order of the content. */
const FIRST_CHECKS = ['ela', 'math']
const checkOrder = (subject: string) => {
  const at = FIRST_CHECKS.indexOf(subject)
  return at < 0 ? FIRST_CHECKS.length : at
}

/** What the engine can plan with. See docs/adaptive/plan.md. */
export const catalogOf = ({
  subjects,
  placements,
  courses,
  pathways,
  labPaths,
}: ContentIndex): Catalog => ({
  // Reading is checked first, because every other check has text to read. Math is
  // second, because most of the baseline is math, so the plan learns most from that check.
  subjects: [...subjects]
    .sort((a, b) => checkOrder(a.id) - checkOrder(b.id))
    .map(({ id, title, interests }) => ({
      id,
      // Inside a sentence, but English is always written with a capital.
      name: title.startsWith('English') ? title : title.charAt(0).toLowerCase() + title.slice(1),
      ...(interests && { interests }),
      ...(placements.some(({ subject }) => subject === id) && {
        placement: { id: placementId(id), minutes: PLACEMENT_MINUTES },
      }),
    })),
  courses: courses.map(({ id, subject, environment, activities, interests, fields }) => ({
    id,
    subject,
    trade: environment.kind === 'trade',
    ...(interests && { interests }),
    ...(fields && { fields }),
    activities,
  })),
  pathways: pathways.map(({ id, title, family, interests, skills }) => ({
    id,
    title,
    family,
    interests,
    skills,
  })),
  labPaths,
})

export interface Engine {
  graph: SkillGraph
  catalog: Catalog
  /** Fields of study and industries. Empty when their file could not be read. */
  fields: readonly FieldProfile[]
  planner: Planner
  learn: Learn
}

export async function openEngine(content: Content): Promise<Engine> {
  const [graph, index, list] = await Promise.all([
    loadGraph(content),
    content.index(),
    // Learning goes on without them.
    content.fields().catch(() => undefined),
  ])
  const fields = list ? fieldProfiles(graph, list, index) : []
  const catalog = { ...catalogOf(index), fields }
  return {
    graph,
    catalog,
    fields,
    planner: new Planner(graph, catalog),
    learn: createLearn(graph, catalog),
  }
}

export const loadEngine = async (content: Content): Promise<Learn> => (await openEngine(content)).learn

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
