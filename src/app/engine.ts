// Connects the adaptive engine to the content. Loaded on demand, because most screens do not need it.
import { createLearn } from '../engine/learn.ts'
import type { Learn } from '../engine/records.ts'
import { SkillGraph } from '../engine/skill-graph.ts'
import type { Content } from './content.ts'

export async function loadEngine(content: Content): Promise<Learn> {
  const { skills: subjects } = await content.index()
  const files = await Promise.all(subjects.map(content.skills))
  return createLearn(new SkillGraph(files.flatMap(({ skills }) => skills)))
}
