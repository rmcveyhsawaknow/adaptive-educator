import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { engineRecordsSchema } from '../../src/app/storage/schema'
import { catalogOf } from '../../src/app/engine'
import { answerInventory, INTERESTS, type Interest } from '../../src/engine/interests'
import { INVENTORIES } from '../../src/engine/inventory'
import { createLearn } from '../../src/engine/learn'
import {
  explainPathway,
  PATHWAY,
  rankPathways,
  suggestPathways,
  type PathwayProfile,
} from '../../src/engine/pathways'
import type { EngineRecords, EngineState, MasteryRecord } from '../../src/engine/records'
import { GRADE_LEVEL } from '../../src/engine/scale'
import { DIMENSIONS, SkillGraph, type Dimension } from '../../src/engine/skill-graph'

const NOW = Date.UTC(2026, 11, 27, 12)
const GRADE = 8

/** Two skills of each kind. */
const graph = new SkillGraph(
  DIMENSIONS.flatMap((dimension) =>
    [1, 2].map((part) => ({
      id: `test.${dimension}.s${part}`,
      name: `${dimension} ${part}`,
      grade: GRADE,
      prerequisites: [],
      standards: [{ framework: 'test', code: `${dimension}.${part}` }],
      aptitudes: { [dimension]: 1 },
      baseline: true,
    })),
  ),
)
const answered = (skill: string, above: number, information = 30): MasteryRecord => ({
  skill,
  ability: GRADE_LEVEL[GRADE]! + above,
  uncertainty: 0.2,
  startAbility: 0,
  startUncertainty: 1,
  halfLife: 30,
  attempts: 40,
  lastSeen: NOW,
  updated: NOW,
  successDays: 5,
  lastSuccess: NOW,
  information,
  weighted: information * (GRADE_LEVEL[GRADE]! + above),
})
const likes = (liked: readonly Interest[]) => {
  const inventory = INVENTORIES['6-8']
  const ratings = Object.fromEntries(
    inventory.statements.map(({ id, type }) => [id, liked.includes(type) ? 5 : 2]),
  )
  return answerInventory(undefined, inventory, ratings, NOW)
}
const learner = (
  strong: readonly Dimension[],
  liked: readonly Interest[],
  records: Partial<EngineRecords> = {},
): EngineState => ({
  mastery: DIMENSIONS.flatMap((dimension) =>
    [1, 2].map((part) => answered(`test.${dimension}.s${part}`, strong.includes(dimension) ? 1.5 : -0.5)),
  ),
  records: { start: { grade: GRADE }, interests: likes(liked), ...records },
})

const path = (
  id: string,
  family: PathwayProfile['family'],
  aptitudes: PathwayProfile['aptitudes'],
  interests: PathwayProfile['interests'],
): PathwayProfile => ({ id, family, aptitudes, interests })
const PATHS = [
  path('welding', 'trade', { mechanical: 0.5, spatial: 0.5 }, { realistic: 1 }),
  path('carpentry', 'trade', { spatial: 0.6, mechanical: 0.4 }, { realistic: 1, artistic: 0.4 }),
  path('plumbing', 'trade', { mechanical: 0.7, procedural: 0.3 }, { realistic: 1, conventional: 0.3 }),
  path('support', 'technical', { procedural: 0.6, social: 0.4 }, { conventional: 1, social: 0.5 }),
  path('lab', 'technical', { scientific: 0.7, procedural: 0.3 }, { investigative: 1 }),
  path('math', 'advanced', { quantitative: 0.7, verbal: 0.3 }, { investigative: 1 }),
  path('law', 'advanced', { verbal: 0.7, social: 0.3 }, { enterprising: 1, social: 0.4 }),
]
const suggest = (state: EngineState) => suggestPathways(graph, state, PATHS, NOW)
const ids = (state: EngineState) => suggest(state).suggestions.map(({ pathway }) => pathway.id)

describe('suggestions', () => {
  it('lead mechanical and spatial learners to trades', () => {
    const state = learner(['mechanical', 'spatial'], ['realistic'])
    const { suggestions } = suggest(state)
    expect(suggestions[0]).toMatchObject({
      pathway: { family: 'trade' },
      likes: ['realistic'],
      reason: expect.stringMatching(/^You are strong in .+, and you like making and fixing\.$/),
    })
    expect([...suggestions[0]!.strengths].sort()).toEqual(['mechanical', 'spatial'])
  })

  it('lead verbal and quantitative learners to advanced study', () => {
    expect(ids(learner(['verbal', 'quantitative'], ['investigative']))[0]).toBe('math')
  })

  it('always include all three families, best first', () => {
    for (const strong of DIMENSIONS)
      for (const liked of INTERESTS) {
        const { suggestions } = suggest(learner([strong], [liked]))
        expect(new Set(suggestions.map(({ pathway }) => pathway.family)).size).toBe(3)
        const top = suggestions.slice(0, PATHWAY.top).map(({ match }) => match)
        expect(top).toEqual([...top].sort((a, b) => b - a))
        for (const { reason } of suggestions) expect(reason).toMatch(/^(You|This) .+\.$/)
      }
  })

  it('wait for enough evidence of both kinds, and say what is missing', () => {
    expect(suggest({ mastery: [], records: {} })).toEqual({
      missing: ['strengths', 'interests'],
      suggestions: [],
    })
    const state = learner(['mechanical'], ['realistic'])
    const { interests: _interests, ...records } = state.records
    expect(suggest({ ...state, records }).missing).toEqual(['interests'])
    // Three kinds of work are not enough to compare eight.
    const few = state.mastery.filter(({ skill }) => /verbal|spatial|social/.test(skill))
    expect(suggest({ ...state, mastery: few }).missing).toEqual(['strengths'])
    expect(explainPathway(graph, { ...state, mastery: few }, PATHS[0]!, NOW)).toBeUndefined()
  })

  it('leave out a path the learner turned down, and bring in the next one', () => {
    const before = ids(learner(['mechanical', 'spatial'], ['realistic']))
    const pathways = { [before[0]!]: { choice: 'dismissed' as const, why: 'unsafe' as const } }
    const after = ids(learner(['mechanical', 'spatial'], ['realistic'], { pathways }))
    expect(after).not.toContain(before[0])
    expect(after[0]).toBe(before[1])
    expect(engineRecordsSchema.parse({ pathways })).toEqual({ pathways })
  })

  it('do not use or name a strength the learner said does not fit', () => {
    const state = learner(['mechanical', 'spatial'], ['realistic'], { dismissedStrengths: ['mechanical'] })
    for (const { strengths, growing, reason } of suggest(state).suggestions) {
      expect([...strengths, ...growing]).not.toContain('mechanical')
      expect(reason).not.toContain('how things work')
    }
  })

  it('do not claim a strength or a like that is not there', () => {
    const { suggestions } = suggest(learner([], []))
    for (const { reason } of suggestions) expect(reason).toMatch(/so (this is one to|you can) compare\.$/)
  })

  it('name what a path needs that is still growing', () => {
    const state = learner(['mechanical', 'spatial', 'scientific'], ['realistic'])
    expect(explainPathway(graph, state, PATHS.at(-1)!, NOW)!.growing).toEqual(
      expect.arrayContaining(['verbal']),
    )
  })

  it('rest on strengths alone when interests have faded', () => {
    const none = Object.fromEntries(INTERESTS.map((type) => [type, 0])) as Record<Interest, number>
    const [best] = rankPathways({ scientific: 1 }, none, PATHS)
    expect(best!.pathway.id).toBe('lab')
    expect(best!.match).toBeLessThanOrEqual(0.5)
  })
})

describe('the published paths', () => {
  const read = (folder: string) =>
    readdirSync(`content/${folder}`)
      .filter((name) => name.endsWith('.json'))
      .map((name) => JSON.parse(readFileSync(`content/${folder}/${name}`, 'utf8')))
  const paths = read('pathways') as PathwayProfile[]

  it('can each be the best match for someone', () => {
    for (const { id, aptitudes, interests } of paths) {
      const all = Object.fromEntries(INTERESTS.map((type) => [type, interests[type] ?? 0]))
      const ranked = rankPathways(aptitudes, all as Record<Interest, number>, paths)
      expect(ranked[0]!.pathway.id).toBe(id)
    }
  })
})

it('counts opening a path as a free choice', () => {
  const catalog = catalogOf({
    subjects: [],
    placements: [],
    skills: [],
    wings: [],
    journeys: [],
    models: [],
    courses: [],
    labPaths: [],
    pathways: PATHS.map((entry) => ({ ...entry, title: entry.id, summary: entry.id, skills: [] })),
  })
  const { records } = createLearn(graph, catalog)({ mastery: [], records: {} }, [
    { verb: 'chose', among: 'pathway', object: 'welding', offered: ['welding', 'lab', 'law'], time: NOW },
  ])
  expect(records!.interests!.choices).toBe(1)
  expect(records!.interests!.values.realistic).toBeGreaterThan(0)
})
