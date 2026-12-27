// Connects the adaptive engine to the content. Loaded on demand, because most screens do not need it.
import type { Catalog } from '../engine/catalog.ts'
import { createLearn } from '../engine/learn.ts'
import { Planner } from '../engine/plan.ts'
import type { Learn } from '../engine/records.ts'
import { SkillGraph } from '../engine/skill-graph.ts'
import type { ContentIndex } from '../schema/content-index.ts'
import type { Content } from './content.ts'

async function loadGraph(content: Content): Promise<SkillGraph> {
  const { skills: subjects } = await content.index()
  const files = await Promise.all(subjects.map(content.skills))
  return new SkillGraph(files.flatMap(({ skills }) => skills))
}

/** What the engine can plan with. No subject has a placement assessment yet (docs/adaptive/plan.md). */
export const catalogOf = ({ subjects, courses }: ContentIndex): Catalog => ({
  subjects: subjects.map(({ id, title, interests }) => ({
    id,
    // Inside a sentence, but English is always written with a capital.
    name: title.startsWith('English') ? title : title.charAt(0).toLowerCase() + title.slice(1),
    ...(interests && { interests }),
  })),
  courses: courses.map(({ id, subject, environment, activities, interests }) => ({
    id,
    subject,
    trade: environment.kind === 'trade',
    ...(interests && { interests }),
    activities,
  })),
})

export interface Engine {
  graph: SkillGraph
  planner: Planner
  learn: Learn
}

export async function openEngine(content: Content): Promise<Engine> {
  const [graph, index] = await Promise.all([loadGraph(content), content.index()])
  const catalog = catalogOf(index)
  return { graph, planner: new Planner(graph, catalog), learn: createLearn(graph, catalog) }
}

export const loadEngine = async (content: Content): Promise<Learn> => (await openEngine(content)).learn
