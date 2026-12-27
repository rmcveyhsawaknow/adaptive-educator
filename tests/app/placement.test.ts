import { describe, expect, it } from 'vitest'
import { buildIndex, readContentFolder } from '../../scripts/content-files'
import { guessChance } from '../../src/app/assessment/score'
import { AssessmentSession } from '../../src/app/assessment/session'
import { catalogOf } from '../../src/app/engine'
import { placementAloud, placementOf } from '../../src/app/placement'
import type { NewEvent } from '../../src/app/storage/event-log'
import { itemWords } from '../../src/app/text/item-words'
import type { LearningEvent } from '../../src/engine/events'
import { createLearn } from '../../src/engine/learn'
import { createPlacementChooser, reportPlacement } from '../../src/engine/placement'
import type { EngineState } from '../../src/engine/records'
import { SkillGraph } from '../../src/engine/skill-graph'
import type { Item } from '../../src/schema/content'
import { assessmentSchema } from '../../src/schema/content'
import { validateContent } from '../../src/schema/validate'

const { library } = validateContent(readContentFolder('content'))
const index = buildIndex(library, true)
const graph = new SkillGraph([...library.skills.values()].flatMap((file) => file.skills))
const catalog = catalogOf(index)
const checkOf = (subject: string) => {
  const { banks } = index.placements.find((entry) => entry.subject === subject)!
  return placementOf(
    subject,
    `${subject} check`,
    banks.map((id) => library.banks.get(id)!),
  )
}
const item = (skill: string, prompt = 'What is this?'): Item => ({
  id: 'x',
  type: 'choice',
  skills: [skill],
  prompt,
  options: [
    { id: 'a', text: 'Trane' },
    { id: 'b', text: 'Train' },
  ],
  answer: 'b',
  explanation: '',
  difficulty: 0,
})

/** Takes a whole check. The learner knows everything up to a difficulty. */
function take(subject: string, state: EngineState, level: number, broken = 0) {
  const events: NewEvent[] = []
  const assessment = checkOf(subject)
  const session = new AssessmentSession({
    assessment,
    choose: createPlacementChooser({ graph, state, activity: assessment.id, guessOf: guessChance }),
    record: (...added) => events.push(...added),
    now: () => 0,
  })
  session.begin()
  for (let i = 0; i < broken; i++) session.replace()
  while (!session.result) {
    const { current } = session
    if (current.difficulty > level || (current.type !== 'choice' && current.type !== 'numeric'))
      session.sayNotLearned()
    else if (current.type === 'choice') session.respond({ type: 'choice', picked: current.answer })
    else session.respond({ type: 'numeric', text: `${current.answer}` })
    session.next()
  }
  const changes = createLearn(graph, catalog)(
    state,
    events.map((event, i) => ({ ...event, time: Date.UTC(2027, 0, 4) + i }) as LearningEvent),
  )
  return {
    events,
    session,
    state: { ...state, ...changes, records: { ...state.records, ...changes.records } },
  }
}

describe('the placement check', () => {
  it.each(index.placements.map(({ subject }) => subject))('of %s is a valid assessment', (subject) => {
    expect(assessmentSchema.safeParse(checkOf(subject)).error).toBeUndefined()
    expect(catalog.subjects.find(({ id }) => id === subject)!.placement).toEqual({
      id: `placement-${subject}`,
      minutes: 10,
    })
  })

  it('has none for a subject without banks', () => {
    const { subjects } = catalog
    expect(subjects.find(({ id }) => id === 'arts')).toBeDefined()
    expect(subjects.find(({ id }) => id === 'arts')!.placement).toBeUndefined()
  })

  it('starts every skill of the subject from its result, and makes a plan', () => {
    const start: EngineState = { mastery: [], records: { start: { grade: 5 } } }
    const [low, high] = [-2, 2].map((level) => take('math', start, level).state)
    const ability = (state: EngineState) => state.records.placement!.results.math!.ability
    expect(ability(low!)).toBeLessThan(ability(high!) - 1)
    const math = graph.skills.filter(({ id }) => id.startsWith('math.')).map(({ id }) => id)
    expect(low!.mastery.map(({ skill }) => skill).sort()).toEqual(math.sort())
    expect(low!.records.plan).toBeDefined()
    expect(reportPlacement(graph, high!, 'math', 'math')!.canDo).not.toHaveLength(0)
  })

  it('puts another question in place of one that cannot be shown, and does not count it', () => {
    const start: EngineState = { mastery: [], records: { start: { grade: 5 } } }
    const { events, session } = take('practical', start, 0, 3)
    const answered = events.filter(({ verb }) => verb === 'answered')
    expect(answered).toHaveLength(session.result!.items.length)
    expect(new Set(session.result!.items.map(({ item }) => item.id)).size).toBe(answered.length)
  })

  it('ends when no question can be shown', () => {
    const start: EngineState = { mastery: [], records: { start: { grade: 5 } } }
    const { session, state } = take('practical', start, 0, checkOf('practical').items.length)
    expect(session.result!.items).toEqual([])
    expect(reportPlacement(graph, state, 'practical', 'practical skills')).toBeUndefined()
  })
})

describe('reading aloud', () => {
  const gradeOf = (skill: string) => graph.get(skill).grade
  it('never gives away what an item measures', () => {
    expect(itemWords(item('ela.foundations.decode-short'), 1)).toBe('')
    expect(itemWords(item('ela.foundations.spelling'), 1)).toBe('What is this?')
    expect(itemWords(item('ela.language.grammar-basics', 'Look at these.'), 1)).toBe('Look at these.')
    expect(itemWords(item('practical.shapes.x', 'Look at the gap.'), 1)).toContain('Train')
  })

  it('leaves reading to the learner from grade 3 in the reading check only', () => {
    const aloud = (skill: string) => placementAloud(item(skill), gradeOf)
    expect(aloud('ela.literature.retell')).toBe('all')
    expect(aloud('ela.literature.theme')).toBe('none')
    expect(aloud('math.fractions.decimal-fractions')).toBe('all')
  })
})
