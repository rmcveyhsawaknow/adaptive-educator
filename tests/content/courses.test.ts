import { describe, expect, it } from 'vitest'
import { readContentFolder } from '../../scripts/content-files'
import { AssessmentSession } from '../../src/app/assessment/session'
import { parseNumber, scoreItem, type Response } from '../../src/app/assessment/score'
import { LessonSession } from '../../src/app/lesson/session'
import type { World } from '../../src/env/interaction/world'
import { createWorld as scienceLab } from '../../src/env/rooms/science-lab.world'
import { createWorld as workshop } from '../../src/env/rooms/workshop.world'
import type { Item, Lab, ProcedureStep } from '../../src/schema/content'
import { validateContent, type CourseContent } from '../../src/schema/validate'

const { library } = validateContent(readContentFolder('content'))
// The sample shows the format to authors and is never taught.
const courses = [...library.courses].filter(([id]) => id !== 'sample-fractions')

const itemsOf = ({ lessons, assessments }: CourseContent): Item[] => [
  ...[...lessons.values()].flatMap(({ steps }) =>
    steps.flatMap((step) => (step.type === 'check' ? [step.item, ...(step.others ?? [])] : [])),
  ),
  ...[...assessments.values()].flatMap(({ items }) => items),
]

/** What a learner who knows everything would answer. */
function rightAnswer(item: Item): Response {
  switch (item.type) {
    case 'choice':
      return { type: 'choice', picked: item.answer }
    case 'multi':
      return { type: 'multi', picked: item.answers }
    case 'numeric':
      return { type: 'numeric', text: `${item.answer}` }
    case 'order':
      return { type: 'order', order: item.entries.map(({ id }) => id) }
    case 'match':
      return { type: 'match', pairs: Object.fromEntries(item.pairs.map(({ id }) => [id, id])) }
    case 'hotspot':
      return { type: 'hotspot', picked: item.answers }
    case 'task':
      return { type: 'task', passed: item.stages.flatMap(({ steps }) => steps.map(({ id }) => id)) }
  }
}

/** Rooms that a lab can be played in without the lab framework. */
const ROOMS = { science: scienceLab, trade: workshop }

/**
 * Readings that a course asks for and its room does not give yet. The steps are still done. When a room learns to
 * give one, this list has to be changed, and the reading is checked from then on.
 */
const NOT_SIMULATED: Record<string, string[]> = {}

/** Does one step the way a learner would, by the actions on offer. Returns why it could not be done. */
function doStep(world: World, step: ProcedureStep, missing: Set<string>): string | undefined {
  const { action, target, with: tool, to, check } = step
  const wanted = check.type === 'equals' ? check.value : undefined
  world.pointAt(to ?? target)
  const carried = tool ?? (action === 'connect' || action === 'place' ? target : undefined)
  const outcomes = []
  // Where the pencil draws is set on the board first.
  if (action === 'mark' && check.type === 'range')
    outcomes.push(world.set(target, check.property, (check.min + check.max) / 2))
  if (carried !== undefined && world.held !== carried) outcomes.push(world.perform(`pick-up:${carried}`))
  for (let tries = 0; tries < 100; tries++) {
    if (action === 'set' && check.type === 'equals' && world.value(target, check.property) === wanted) break
    const offered = world.actions.filter(
      ({ deed }) =>
        deed.action === action && deed.target === target && deed.with === tool && deed.to === to,
    )
    const next =
      action !== 'set' || typeof wanted !== 'number'
        ? offered.find(({ deed }) => action !== 'set' || deed.value === wanted)
        : offered.find(({ id }) =>
            id.startsWith(
              (world.value(target, check.type === 'equals' ? check.property : '') as number) < wanted
                ? 'raise'
                : 'lower',
            ),
          )
    if (!next) return `nobody can ${action} ${target} now`
    outcomes.push(world.perform(next.id))
    if (action !== 'set') break
  }
  const refused = outcomes.find(({ done }) => !done)
  if (refused) return refused.message
  if (check.type === 'done') return
  const shown = outcomes.flatMap(({ readings = [] }) => readings)
  const value =
    world.value(target, check.property) ??
    shown.findLast(({ property }) => property === check.property)?.value
  if (value === undefined) {
    missing.add(check.property)
    return
  }
  const right =
    check.type === 'equals'
      ? value === check.value
      : typeof value === 'number' && value >= check.min && value <= check.max
  return right ? undefined : `${check.property} of ${target} is ${value}`
}

function play(
  createWorld: typeof scienceLab,
  bay: string | undefined,
  lab: Pick<Lab, 'materials' | 'stages'>,
  missing: Set<string>,
) {
  const world = createWorld({ bay, materials: lab.materials })
  return lab.stages.flatMap(({ steps }) =>
    steps.flatMap((step) => {
      const problem = doStep(world, step, missing)
      return problem ? [`${step.id}: ${problem}`] : []
    }),
  )
}

describe.each(courses)('course %s', (id, content) => {
  const { course, lessons, labs, assessments } = content

  it('can be taken from the first lesson to the end', () => {
    for (const lesson of lessons.values()) {
      const session = new LessonSession({ lesson, course: id, now: () => 0 })
      session.begin()
      for (const step of lesson.steps) {
        expect(session.step).toBe(step)
        if (step.type === 'check') {
          session.respond(rightAnswer(session.item))
          expect(session.tryAnswer(), step.id).toMatchObject({ score: 1, settled: true })
        }
        session.next()
      }
    }
    for (const assessment of assessments.values()) {
      if (assessment.delivery.mode !== 'fixed') continue
      const session = new AssessmentSession({ assessment, course: id, tasks: true, now: () => 0 })
      session.begin()
      for (let i = 0; i < assessment.items.length; i++) {
        session.respond(rightAnswer(session.current))
        if (!session.isLast) session.next()
      }
      expect(session.handIn()).toMatchObject({ score: 1, passed: true })
    }
  })

  it('assesses every skill with an easier, a middle and a harder item', () => {
    const items = [...assessments.values()].flatMap((assessment) => assessment.items)
    for (const skill of course.skills) {
      const levels = items.filter(({ skills }) => skills.includes(skill)).map((item) => item.difficulty)
      expect(new Set(levels).size, skill).toBeGreaterThanOrEqual(3)
    }
  })

  it('offers an easier and a harder question in every lesson, each with a hint', () => {
    for (const lesson of lessons.values()) {
      const checks = lesson.steps.flatMap((step) => (step.type === 'check' ? [step] : []))
      const fitted = checks.filter(({ item, others = [] }) => {
        const same = others.filter(({ skills }) => skills.some((skill) => item.skills.includes(skill)))
        return (
          same.some(({ difficulty }) => difficulty < item.difficulty) &&
          same.some(({ difficulty }) => difficulty > item.difficulty)
        )
      })
      expect(fitted.length, lesson.id).toBeGreaterThan(0)
      for (const { item, others = [] } of checks)
        for (const each of [item, ...others]) expect(each.hints?.length, each.id).toBeGreaterThan(0)
      expect(
        lesson.steps.some(({ type }) => type === 'example'),
        lesson.id,
      ).toBe(true)
    }
  })

  it('says what went wrong for every wrong option, and gives the right one no feedback', () => {
    for (const item of itemsOf(content)) {
      if (item.type !== 'choice') continue
      for (const option of item.options)
        expect(!!option.feedback, `${item.id} ${option.id}`).toBe(option.id !== item.answer)
    }
  })

  it('does not put the right answer in the same place each time', () => {
    const choices = itemsOf(content).flatMap((item) => (item.type === 'choice' ? [item.answer] : []))
    for (const place of new Set(choices))
      expect(choices.filter((answer) => answer === place).length / choices.length).toBeLessThanOrEqual(0.5)
  })

  it('never rewards hurrying in a lab, and weighs safety in trades', () => {
    for (const { rubric } of labs.values()) {
      expect(rubric.weights.time).toBe(0)
      if (course.environment.kind === 'trade') expect(rubric.weights.safety).toBeGreaterThanOrEqual(0.3)
    }
  })

  const room = ROOMS[course.environment.kind as keyof typeof ROOMS]
  if (room)
    it('has labs and tasks that can be done in the room, with the readings they expect', () => {
      const tasks = [...assessments.values()].flatMap(({ items, place }) =>
        items.flatMap((item) => (item.type === 'task' ? [{ ...item, place }] : [])),
      )
      const missing = new Set<string>()
      for (const each of [...labs.values(), ...tasks])
        expect(play(room, each.place?.bay ?? course.environment.bay, each, missing), each.id).toEqual([])
      expect([...missing].sort()).toEqual(NOT_SIMULATED[id] ?? [])
    })

  const wing = library.wings.get(course.environment.variant ?? '')
  if (wing)
    it('points at exhibits that its wing has, and shows every one of its rooms', () => {
      const exhibits = wing.rooms.flatMap((room) => room.exhibits.map((exhibit) => exhibit.id))
      for (const lesson of lessons.values())
        for (const step of lesson.steps)
          if (step.type === 'scene') expect(exhibits, lesson.id).toContain(step.target)
      const activities = [...lessons.values(), ...labs.values(), ...assessments.values()]
      expect(new Set(activities.map(({ place }) => place?.bay))).toEqual(
        new Set(wing.rooms.map(({ id }) => id)),
      )
    })

  if (course.environment.kind === 'trade')
    it('says in its first lesson that it does not replace hands-on training', () => {
      const first = course.units[0].activities.find(({ type }) => type === 'lesson')!
      expect(JSON.stringify(lessons.get(first.id))).toContain(
        'This simulation teaches ideas, steps and safety. It does not replace hands-on training with a qualified teacher.',
      )
    })
})

describe('the Fractions course', () => {
  const content = library.courses.get('fractions')!

  /** Works out "$\frac{1}{2}$ + $1\frac{1}{4}$" from left to right. */
  function workOut(text: string): number {
    const plain = text
      .replace(/\\frac\{(\d+)\}\{(\d+)\}/g, ' $1/$2')
      .replaceAll('$', '')
      .replaceAll('−', '-')
    const [first, ...rest] = plain.split(/\s+([+-])\s+/)
    let total = parseNumber(first)!
    for (let i = 0; i < rest.length; i += 2) total += (rest[i] === '+' ? 1 : -1) * parseNumber(rest[i + 1])!
    return total
  }

  it('has the right answer to every sum and difference', () => {
    let checked = 0
    for (const item of itemsOf(content)) {
      const sum = /^What is ([^?]* [+−-] [^?]*)\?$/.exec(item.prompt)?.[1]
      if (!sum || item.type !== 'numeric') continue
      expect(scoreItem(item, { type: 'numeric', text: `${workOut(sum)}` }), item.prompt).toBe(1)
      checked++
    }
    expect(checked).toBeGreaterThanOrEqual(15)
  })

  it('has the right number in every blank', () => {
    let checked = 0
    for (const item of itemsOf(content)) {
      const blank = /\$\\frac\{(\d+)\}\{(\d+)\}\$ = \$\\frac\{(\?|\d+)\}\{(\?|\d+)\}\$$/.exec(item.prompt)
      if (!blank || item.type !== 'numeric') continue
      const [a, b, c, d] = blank.slice(1).map((n) => (n === '?' ? Number(item.answer) : Number(n)))
      expect(a * d, item.prompt).toBe(b * c)
      checked++
    }
    expect(checked).toBeGreaterThanOrEqual(5)
  })

  it('has strips in the second lab that fit the card, and only one that does', () => {
    const { stages } = content.labs.get('make-a-border')!
    const lengths = Object.fromEntries(
      stages[0].steps.map(({ target, check }) => [
        target,
        check.type === 'range' ? (check.min + check.max) / 2 : NaN,
      ]),
    )
    const rest = 5 - lengths['red-strip'] - lengths['blue-strip']
    expect(lengths['green-strip']).toBeCloseTo(rest)
    expect(Math.abs(lengths['yellow-strip'] - rest)).toBeGreaterThan(0.1)
  })
})
