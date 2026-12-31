import { describe, expect, it } from 'vitest'
import { buildFields, buildIndex, readContentFolder } from '../../scripts/content-files'
import { catalogOf } from '../../src/app/engine'
import { fieldProfiles } from '../../src/engine/fit'
import { LabGuide, LABS, type LabTries } from '../../src/engine/labs'
import { chooseRoute } from '../../src/engine/learn'
import { Mastery } from '../../src/engine/mastery'
import { outlook, OUTLOOK } from '../../src/engine/outlook'
import { Planner } from '../../src/engine/plan'
import type { EngineRecords, EngineState } from '../../src/engine/records'
import { FAMILIES } from '../../src/engine/routes'
import { SkillGraph } from '../../src/engine/skill-graph'
import { validateContent } from '../../src/schema/validate'

const { library } = validateContent(readContentFolder('content'))
const graph = new SkillGraph([...library.skills.values()].flatMap((file) => file.skills))
const index = buildIndex(library, false)
const catalog = { ...catalogOf(index), fields: fieldProfiles(graph, buildFields(library), index) }
const planner = new Planner(graph, catalog)
const NOW = new Date(2027, 0, 4, 12).getTime()
const stateAt = (grade: number, records: Partial<EngineRecords> = {}): EngineState => ({
  mastery: [],
  records: { start: { grade }, ...records },
})
const pathsFor = (state: EngineState, tries: LabTries = new Map()) =>
  new LabGuide(graph, catalog, planner, state, NOW, tries).paths(index.labPaths)

/** The rules of docs/adaptive/model.md, section 17, over the published courses. */
describe('lab paths', () => {
  it.each([6, 7, 8, 9, 10, 11, 12])('give a new grade %i learner six themes with three routes', (grade) => {
    const found = pathsFor(stateAt(grade))
    expect(found).toHaveLength(LABS.paths)
    const mastery = new Mastery(graph, stateAt(grade))
    for (const { path, stops } of found) {
      expect(stops.map(({ route }) => route)).toEqual(FAMILIES)
      expect(new Set(stops.map(({ course, activity }) => `${course}.${activity}`)).size, path.id).toBe(3)
      for (const { course, activity, skill, first, lesson } of stops) {
        expect(graph.difficulty(skill) - mastery.get(skill).ability).toBeLessThan(LABS.further)
        const missing = planner.missingSafety(planner.find(course, activity)!, mastery, NOW)
        // Safety stands in front of the lab, and can itself be started at once.
        if (missing.length) {
          expect(first, `${path.id}: ${activity}`).toBeDefined()
          expect(
            planner.missingSafety(planner.find(first!.course, first!.activity)!, mastery, NOW),
          ).toEqual([])
        } else expect(first).toBeUndefined()
        if (lesson) {
          expect(lesson.course).toBe(course)
          expect(planner.missingSafety(planner.find(course, lesson.activity)!, mastery, NOW)).toEqual([])
        }
      }
    }
  })

  it('give younger learners only what is at their level', () => {
    expect(pathsFor(stateAt(4)).length).toBeGreaterThanOrEqual(3)
    expect(pathsFor(stateAt(1))).toEqual([])
  })

  it('put a theme that was started first, and one that was answered last', () => {
    const before = pathsFor(stateAt(8))
    const { path, stops } = before[3]!
    const { course, activity } = stops[1]!
    const tries: LabTries = new Map([[`${course}.${activity}`, { time: NOW - 1, passed: true }]])
    const started = pathsFor(stateAt(8), tries)
    expect(started[0]!.path.id).toBe(path.id)
    expect(started[0]!.stops[1]).toMatchObject({ course, activity, tried: true, passed: true })
    const routes = { [path.id]: { answer: 'trade' as const, time: NOW } }
    const answered = new LabGuide(graph, catalog, planner, stateAt(8, { routes }), NOW, tries)
    expect(answered.paths(index.labPaths, 99).at(-1)!.path.id).toBe(path.id)
  })
})

it('keeps safety in front of a lab that was tried without it', () => {
  const key = 'wire-a-light.prove-it-dead'
  const guide = new LabGuide(
    graph,
    catalog,
    planner,
    stateAt(8),
    NOW,
    new Map([[key, { time: 1, passed: false }]]),
  )
  const { stops } = guide.path(index.labPaths.find(({ id }) => id === 'light-and-power')!)!
  expect(stops[0]).toMatchObject({
    activity: 'prove-it-dead',
    tried: true,
    first: { course: 'workshop-start' },
  })
})

it('gives every lab one route, whichever theme it is in', () => {
  const routes = new Map<string, string>()
  for (const { routes: own } of index.labPaths)
    for (const family of FAMILIES)
      for (const lab of own[family].labs) {
        expect(routes.get(lab) ?? family, lab).toBe(family)
        routes.set(lab, family)
        expect(catalog.courses.find(({ id }) => lab.startsWith(`${id}.`))!.trade, lab).toBe(
          family === 'trade',
        )
      }
})

it.each([6, 8, 10])('a followed path is not pushed aside by a lean, grade %i', (grade) => {
  const routes = Object.fromEntries(
    index.labPaths.map(({ id }) => [id, { answer: 'trade' as const, time: NOW }]),
  )
  for (const { id, family } of index.pathways.filter(({ family }) => family !== 'trade')) {
    const first = (records: Partial<EngineRecords>) =>
      planner
        .plan(stateAt(grade, { pathways: { [id]: { choice: 'followed' } }, ...records }), NOW)
        .items.find(({ kind }) => kind === 'stretch')
    if (first({})?.path === id) expect(first({ routes })?.path, `${family} ${id}`).toBe(id)
  }
})

it.each(FAMILIES)('three answers for the %s route bring its labs forward, with the reason', (family) => {
  const routes = Object.fromEntries(['a', 'b', 'c'].map((id) => [id, { answer: family, time: NOW }]))
  const steps = new LabGuide(graph, catalog, planner, stateAt(8, { routes }), NOW, new Map()).start()
  expect(steps.some(({ reason }) => /^This is on the .+ route/.test(reason))).toBe(true)
})

describe('the outlook of a choice', () => {
  it.each([7, 10])('compares the next activities in grade %i and keeps the basics', (grade) => {
    const state = stateAt(grade)
    const { records } = chooseRoute(planner, state, 'light-and-power', 'trade', NOW)
    const ahead = outlook(planner, state, records, NOW)
    expect(ahead.steps).toBe(OUTLOOK.steps)
    expect(ahead.added[0]).toMatchObject({ route: 'trade' })
    expect(ahead.added.length).toBeLessThan(ahead.steps)
    // The basics keep their share. Activities differ in length, so one more or less may fit.
    const basics = (records: Partial<EngineRecords>) =>
      planner
        .plan({ ...state, records: { ...state.records, ...records } }, NOW)
        .items.filter(({ kind }) => kind === 'baseline').length
    expect(Math.abs(basics(records) - basics({}))).toBeLessThanOrEqual(1)
    expect(outlook(planner, state, {}, NOW).added).toEqual([])
  })
})
