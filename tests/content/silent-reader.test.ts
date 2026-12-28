import { expect, it } from 'vitest'
import { buildIndex, readContentFolder } from '../../scripts/content-files'
import { guessChance } from '../../src/app/assessment/score'
import { catalogOf } from '../../src/app/engine'
import type { LearningEvent } from '../../src/engine/events'
import { createLearn } from '../../src/engine/learn'
import { Mastery } from '../../src/engine/mastery'
import { Planner } from '../../src/engine/plan'
import type { EngineState } from '../../src/engine/records'
import { SkillGraph } from '../../src/engine/skill-graph'
import type { Item } from '../../src/schema/content'
import { validateContent } from '../../src/schema/validate'

const { library } = validateContent(readContentFolder('content'))
const graph = new SkillGraph([...library.skills.values()].flatMap((file) => file.skills))
const catalog = catalogOf(buildIndex(library, true))
const learn = createLearn(graph, catalog)
const planner = new Planner(graph, catalog)
const NOW = new Date(2027, 0, 4, 12).getTime()

const silent = { hints: 0, attempt: 1, seconds: 20, readAloud: false, time: NOW }
const answered = (item: Item, activity: string, score = 1): LearningEvent => ({
  ...silent,
  verb: 'answered',
  type: 'lesson',
  activity,
  object: item.id,
  skills: item.skills,
  difficulty: item.difficulty,
  guess: guessChance(item),
  score,
  modality: 'read',
})
const learned = (state: EngineState, events: LearningEvent[]): EngineState => {
  const { mastery = [], records } = learn(state, events)
  const all = new Map([...state.mastery, ...mastery].map((record) => [record.skill, record]))
  return { mastery: [...all.values()], records: { ...state.records, ...records } }
}

/** What issue 370 reported: reading at grade 8, then right answers in the welding course, all read silently. */
it('credits a grade 8 learner who reads silently and welds well', () => {
  const reading = library.banks
    .get('placement-ela-6-8')!
    .items.filter(({ skills }) => (graph.get(skills[0]!).aptitudes.verbal ?? 0) >= 0.6)
    .slice(0, 12)
    // Two in three right on work of their grade: a reader on grade level, and not far above it.
    .map((item, i) => answered(item, 'read', i % 3 ? 1 : 0))
  const start = learned({ mastery: [], records: { start: { grade: 8 } } }, reading)
  const level = new Mastery(graph, start).readingLevel()
  expect(level).toBeGreaterThan(1)
  expect(level).toBeLessThan(2.3)

  const { course, lessons, labs } = library.courses.get('first-weld')!
  const work = course.units
    .flatMap(({ activities }) => activities)
    .flatMap(({ type, id }): LearningEvent[] => {
      if (type === 'lesson')
        return lessons
          .get(id)!
          .steps.flatMap((step) => (step.type === 'check' ? [answered(step.item, id)] : []))
      const lab = type === 'lab' && labs.get(id)
      if (!lab) return []
      const { skills, difficulty } = lab
      const step = {
        ...silent,
        verb: 'performed',
        type: 'lab',
        activity: id,
        modality: 'hands-on',
      } as const
      return Array.from({ length: 10 }, (_, i) => ({
        ...step,
        object: `step-${i}`,
        skills,
        difficulty,
        score: 1,
      }))
    })
  const mastery = new Mastery(graph, learned(start, work))
  for (const skill of ['practical.welding.bead', 'practical.welding.safety'])
    expect(mastery.get(skill).attempts, skill).toBeGreaterThanOrEqual(4)

  const path = library.pathways.get('welding')!.stages.flatMap(({ skills }) => skills)
  const have = (state: EngineState) =>
    path.filter((id) => planner.hasSkill(id, new Mastery(graph, state), NOW)).length
  expect(have(learned(start, work))).toBeGreaterThan(have(start))
})
