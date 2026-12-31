import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { engineRecordsSchema } from '../../src/app/storage/schema'
import type { Catalog } from '../../src/engine/catalog'
import { chooseRoute } from '../../src/engine/learn'
import { dayOf } from '../../src/engine/mastery'
import { outlook } from '../../src/engine/outlook'
import { suggestPathways, type PathwayProfile } from '../../src/engine/pathways'
import { Planner } from '../../src/engine/plan'
import type { EngineRecords, EngineState, MasteryRecord, RouteAnswer } from '../../src/engine/records'
import { FAMILIES, leansOf, routeCounts, Routes } from '../../src/engine/routes'
import { DIMENSIONS, SkillGraph } from '../../src/engine/skill-graph'

const NOW = Date.UTC(2026, 11, 31, 12)
const DAY = 86_400_000
const answers = (list: readonly RouteAnswer[], time = NOW): EngineRecords['routes'] =>
  Object.fromEntries(list.map((answer, i) => [`theme-${i}`, { answer, time }]))

describe('the lean', () => {
  it('is what the table of the model says', () => {
    const LETTERS: Record<string, RouteAnswer> = {
      T: 'trade',
      C: 'technical',
      S: 'advanced',
      E: 'equal',
    }
    const rows = [
      ...readFileSync('docs/adaptive/model.md', 'utf8').matchAll(
        /^\| ([TCSE](?: [TCSE])*) \| (-?[\d.]+) \| (-?[\d.]+) \| (-?[\d.]+) \|/gm,
      ),
    ]
    expect(rows.length).toBeGreaterThanOrEqual(9)
    for (const [, letters, ...numbers] of rows) {
      const leans = leansOf(answers(letters!.split(' ').map((letter) => LETTERS[letter]!)), NOW)
      FAMILIES.forEach((family, i) =>
        expect(Math.abs(leans[family] - Number(numbers[i])), `${letters}: ${family}`).toBeLessThan(0.0051),
      )
    }
  })

  it('adds up to 0, and is nothing without answers', () => {
    expect(leansOf(undefined, NOW)).toEqual({ trade: 0, technical: 0, advanced: 0 })
    const { trade, technical, advanced } = leansOf(answers(['trade', 'equal', 'advanced', 'trade']), NOW)
    expect(trade + technical + advanced).toBeCloseTo(0)
  })

  it('fades, so a new answer counts more than an old one', () => {
    const old = answers(['trade'], NOW - 360 * DAY)
    expect(leansOf(old, NOW).trade).toBeLessThan(leansOf(answers(['trade']), NOW).trade)
    const both = leansOf({ ...old, new: { answer: 'advanced', time: NOW } }, NOW)
    expect(both.advanced).toBeGreaterThan(both.trade)
  })

  it('counts answers for the learner to read', () => {
    expect(routeCounts(answers(['trade', 'trade', 'equal']))).toEqual({
      trade: 2,
      technical: 0,
      advanced: 0,
      equal: 1,
    })
  })
})

// Two skills for each route, all alike apart from the pathway they are on.
const graph = new SkillGraph(
  FAMILIES.flatMap((family) =>
    [1, 2, 3].map((part) => ({
      id: `${family}.work.s${part}`,
      name: `${family} ${part}`,
      grade: 8,
      prerequisites: [],
      standards: [{ framework: 'test', code: `${family}.${part}` }],
      aptitudes: { procedural: 1 },
      baseline: false,
    })),
  ),
)
const catalog: Catalog = {
  subjects: FAMILIES.map((id) => ({ id, name: id })),
  courses: FAMILIES.map((id) => ({
    id: `${id}-course`,
    subject: id,
    trade: id === 'trade',
    activities: [1, 2, 3].map((part) => ({
      type: 'lab' as const,
      id: `lab-${part}`,
      skills: [`${id}.work.s${part}`],
      minutes: 10,
    })),
  })),
  pathways: FAMILIES.map((family) => ({
    id: `${family}-path`,
    title: family,
    family,
    skills: [1, 2, 3].map((part) => `${family}.work.s${part}`),
  })),
}
const planner = new Planner(graph, catalog)
const start: EngineState = { mastery: [], records: { start: { grade: 8 } } }

describe('in the plan', () => {
  it.each(FAMILIES)('the %s route leads harder work, with its reason', (family) => {
    const { records } = chooseRoute(planner, start, 'theme', family, NOW)
    const { items } = planner.plan({ ...start, records: { ...start.records, ...records } }, NOW)
    const first = items.find(({ kind }) => kind === 'stretch')!
    expect(first).toMatchObject({ subject: family, route: family })
    expect(first.reason).toMatch(/^This is on the .+ route, and you want more of that\.$/)
    expect(engineRecordsSchema.parse(records)).toEqual(records)
    expect(engineRecordsSchema.parse({ plan: { ...planner.plan(start, NOW), items } }).plan!.items).toEqual(
      items,
    )
  })

  it.each(FAMILIES)('the %s route decides what is suggested among new things', (family) => {
    const records = { ...start.records, routes: answers([family, family]) }
    const { items } = planner.plan({ mastery: [], records }, NOW, { days: 14 })
    const tries = items.filter(({ kind }) => kind === 'exploration')
    expect(tries.length).toBeGreaterThan(0)
    for (const { offer, route, subject } of tries)
      if (offer!.some((option) => option.subject === family))
        expect({ route, subject }).toEqual({ route: family, subject: family })
  })

  it('a followed path goes before a route', () => {
    const records: Partial<EngineRecords> = {
      ...start.records,
      routes: answers(['trade', 'trade', 'trade']),
      pathways: { 'advanced-path': { choice: 'followed' } },
    }
    const { items } = planner.plan({ mastery: [], records }, NOW)
    expect(items.find(({ kind }) => kind === 'stretch')).toMatchObject({ path: 'advanced-path' })
  })

  it('lets go of what it brought in when the answer is taken back', () => {
    const plan = planner.plan(start, NOW)
    const saved = (state: EngineState, changes: Partial<EngineRecords>): EngineState => ({
      ...state,
      records: { ...state.records, ...changes },
    })
    const planned = saved(start, { plan })
    const chosen = saved(planned, {
      routes: answers(['trade']),
      plan: planner.plan(saved(start, { routes: answers(['trade']) }), NOW),
    })
    const isOnRoute = ({ route }: { route?: unknown }) => !!route
    expect(chosen.records.plan!.items.some(isOnRoute)).toBe(true)
    const { records } = chooseRoute(planner, chosen, 'theme-0', undefined, NOW + 1000)
    expect(records.routes).toEqual({})
    expect(records.plan!.day).toBe(dayOf(NOW))
    expect(records.plan!.items.some(isOnRoute)).toBe(false)
  })

  it('the outlook names what a choice brings, and nothing when it changes nothing', () => {
    const { records } = chooseRoute(planner, start, 'theme', 'technical', NOW)
    const ahead = outlook(planner, start, records, NOW)
    expect(ahead.steps).toBeGreaterThan(0)
    expect(ahead.steps).toBeLessThanOrEqual(10)
    expect(ahead.today).toBe(true)
    expect(ahead.added[0]).toMatchObject({ route: 'technical', subject: 'technical' })
    expect(outlook(planner, start, {}, NOW)).toEqual({ steps: ahead.steps, today: false, added: [] })
  })
})

it('only trade courses are on the trade route', () => {
  const routes = new Routes(catalog, { routes: answers(['trade']) }, NOW)
  expect(routes.ofActivity({ trade: true }, 'advanced.work.s1', 'x.y')).toMatchObject({ route: 'trade' })
  expect(routes.ofActivity({ trade: false }, 'trade.work.s1', 'x.y')).toBeUndefined()
  expect(routes.ofSkill('trade.work.s1')).toMatchObject({ route: 'trade' })
})

describe('in the suggested pathways', () => {
  const dimensions = new SkillGraph(
    DIMENSIONS.map((dimension) => ({
      id: `test.${dimension}.s`,
      name: dimension,
      grade: 8,
      prerequisites: [],
      standards: [{ framework: 'test', code: dimension }],
      aptitudes: { [dimension]: 1 },
      baseline: true,
    })),
  )
  const seen = (skill: string): MasteryRecord => ({
    skill,
    ability: 1.35,
    uncertainty: 0.2,
    startAbility: 0,
    startUncertainty: 1,
    halfLife: 30,
    attempts: 40,
    lastSeen: NOW,
    updated: NOW,
    successDays: 5,
    lastSuccess: NOW,
    information: 30,
    weighted: 40,
  })
  const paths = FAMILIES.flatMap((family) =>
    [1, 2, 3, 4].map((part): PathwayProfile => ({
      id: `${family}-${part}`,
      family,
      aptitudes: { verbal: 0.5, spatial: 0.5 },
      interests: { realistic: 1 },
    })),
  )
  const suggest = (routes: EngineRecords['routes']) =>
    suggestPathways(
      dimensions,
      {
        mastery: DIMENSIONS.map((dimension) => seen(`test.${dimension}.s`)),
        records: {
          start: { grade: 8 },
          routes,
          interests: {
            values: {
              realistic: 0,
              investigative: 0,
              artistic: 0,
              social: 0,
              enterprising: 0,
              conventional: 0,
            },
            answersPerType: 5,
            choices: 0,
            updated: NOW,
          },
        },
      },
      paths,
      NOW,
    ).suggestions

  it.each(FAMILIES)('ten answers for %s lead the list and close no other family', (family) => {
    const found = suggest(answers(Array.from({ length: 10 }, () => family)))
    expect(found.slice(0, 3).map(({ pathway }) => pathway.family)).toEqual([family, family, family])
    expect(new Set(found.map(({ pathway }) => pathway.family)).size).toBe(3)
    expect(found[0]!.reason).toMatch(/^You want more of the \w+ route\.$/)
  })
})
