import { describe, expect, it } from 'vitest'
import { engineRecordsSchema } from '../../src/app/storage/schema'
import {
  explainField,
  fieldProfiles,
  fieldProgress,
  FIT,
  industryKey,
  suggestFields,
  type FieldProfile,
} from '../../src/engine/fit'
import { answerInventory, INTERESTS, type Interest } from '../../src/engine/interests'
import { INVENTORIES } from '../../src/engine/inventory'
import type { Need, Pace } from '../../src/engine/need'
import type { EngineState, FieldNote, MasteryRecord } from '../../src/engine/records'
import { GRADE_LEVEL } from '../../src/engine/scale'
import { DIMENSIONS, SkillGraph, type Dimension } from '../../src/engine/skill-graph'
import type { FieldList } from '../../src/schema/content-index'

const NOW = Date.UTC(2026, 11, 28, 12)
const GRADE = 8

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
const skillsOf = (...dimensions: Dimension[]) =>
  dimensions.flatMap((dimension) => [`test.${dimension}.s1`, `test.${dimension}.s2`])

type Level = FieldList['fields'][number]['jobs'][number]['level']
const field = (id: string, level: Level, industries: string[]) => ({
  id,
  title: `Field ${id}`,
  summary: `About ${id}.`,
  jobs: [{ code: '11-1111', title: 'Job', level }],
  days: {},
  industries,
})
const list = {
  fields: [
    field('building', 'technician', ['homes']),
    field('labs', 'professional', ['medicine', 'homes']),
    field('law', 'professional', ['courts']),
    field('care', 'professional', ['medicine']),
  ],
  industries: ['homes', 'medicine', 'courts'].map((id) => ({ id, title: `Industry ${id}`, summary: id })),
  need: [],
  drivers: [],
  sources: {},
} as unknown as FieldList
const course = (id: string, skills: string[], interests: Partial<Record<Interest, number>>) => ({
  fields: [id],
  skills,
  interests,
  subject: 'any',
  environment: { kind: 'study' } as never,
})
const profiles = fieldProfiles(graph, list, {
  subjects: [],
  pathways: [
    {
      fields: ['building'],
      family: 'trade',
      skills: skillsOf('mechanical'),
      aptitudes: { mechanical: 0.6, spatial: 0.4 },
      interests: { realistic: 1 },
    },
  ],
  courses: [
    course('labs', skillsOf('scientific', 'quantitative'), { investigative: 1 }),
    course('law', skillsOf('verbal'), { enterprising: 1 }),
    course('care', skillsOf('social'), { social: 1 }),
  ],
})
const of = (id: string) => profiles.find((profile) => profile.id === id)!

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
  fields: Record<string, FieldNote> = {},
  grade = GRADE,
): EngineState => ({
  mastery: DIMENSIONS.flatMap((dimension) =>
    skillsOf(dimension).map((id) => answered(id, strong.includes(dimension) ? 1.5 : -0.5)),
  ),
  records: { start: { grade }, interests: likes(liked), fields },
})
const suggest = (state: EngineState, options?: Parameters<typeof suggestFields>[4]) =>
  suggestFields(graph, state, profiles, NOW, options)
const ids = (state: EngineState, options?: Parameters<typeof suggestFields>[4]) =>
  suggest(state, options).fits.map(({ profile }) => profile.id)
const maker = (fields?: Record<string, FieldNote>) =>
  learner(['mechanical', 'spatial'], ['realistic'], fields)

describe('profiles', () => {
  it('come from pathways, or else from courses', () => {
    expect(of('building')).toMatchObject({ families: ['trade'], skills: skillsOf('mechanical') })
    expect(of('building').aptitudes.mechanical).toBeCloseTo(0.6)
    expect(of('labs').families).toEqual(['advanced'])
    expect(of('labs').aptitudes.scientific).toBeCloseTo(0.5)
    expect(of('labs').interests.investigative).toBe(1)
  })

  it('of an industry are those of the fields that lead to it, the main ones first', () => {
    const homes = of(industryKey('homes'))
    expect(homes).toMatchObject({
      kind: 'industry',
      fields: ['building', 'labs'],
      families: ['trade', 'advanced'],
    })
    expect(homes.aptitudes.mechanical).toBeCloseTo(0.3)
    expect(new Set(homes.skills)).toEqual(new Set(skillsOf('mechanical', 'scientific', 'quantitative')))
  })
})

describe('the fields of an industry', () => {
  const main = (order: Record<string, string[]>) =>
    fieldProfiles(
      graph,
      {
        ...list,
        fields: Object.entries(order).map(([id, industries]) => field(id, 'professional', industries)),
      } as FieldList,
      { subjects: [], pathways: [], courses: [] },
    ).find(({ id }) => id === industryKey('courts'))!.fields

  it('are those that name it first or second', () => {
    expect(main({ a: ['homes', 'medicine', 'courts'], b: ['homes', 'courts'], c: ['courts'] })).toEqual([
      'c',
      'b',
    ])
  })

  it('are the ones that name it soonest when none does', () => {
    expect(main({ a: ['homes', 'medicine', 'courts'], b: ['homes', 'medicine', 'x', 'courts'] })).toEqual([
      'a',
    ])
    expect(main({ a: ['homes'] })).toEqual([])
  })
})

describe('fields that fit', () => {
  it('differ with what the learner is good at and likes', () => {
    expect(ids(maker())[0]).toBe('building')
    expect(ids(learner(['scientific', 'quantitative'], ['investigative']))[0]).toBe('labs')
    expect(ids(learner(['verbal'], ['enterprising']))[0]).toBe('law')
    expect(ids(learner(['social'], ['social']))[0]).toBe('care')
  })

  it('say why, in terms of the learner', () => {
    for (const strong of DIMENSIONS)
      for (const liked of INTERESTS)
        for (const kind of ['field', 'industry'] as const)
          for (const fit of suggest(learner([strong], [liked]), { kind }).fits) {
            expect(fit.match).toBeGreaterThanOrEqual(FIT.fits)
            expect(fit.strengths.length + fit.likes.length).toBeGreaterThan(0)
            expect(fit.reason).toMatch(/You (are strong|like)|you like/)
          }
    expect(suggest(maker()).fits[0]).toMatchObject({
      reason: expect.stringMatching(/^You are strong in .+, and you like making and fixing\.$/),
      skills: expect.arrayContaining(skillsOf('mechanical')),
    })
  })

  it('leave the other fields without a mark but still explain them', () => {
    const law = explainField(graph, maker(), profiles, 'law', NOW)!
    expect(law).toMatchObject({ fits: false, chosen: false })
    expect(law.reason).not.toMatch(/\b(not|poor|weak)\b/i)
  })

  it('count the learner’s own work in the field', () => {
    const state = learner(['verbal'], ['social'])
    const better = {
      ...state,
      mastery: state.mastery.map((record) =>
        record.skill.startsWith('test.social') ? answered(record.skill, 1.2) : record,
      ),
    }
    const match = (from: EngineState) => explainField(graph, from, profiles, 'care', NOW)!.match
    expect(match(better)).toBeGreaterThan(match(state))
  })

  it('name nothing before there is evidence, except what the learner chose', () => {
    const empty: EngineState = {
      mastery: [],
      records: { start: { grade: GRADE }, fields: { law: { choice: 'followed' } } },
    }
    const { missing, fits } = suggest(empty)
    expect(missing.length).toBeGreaterThan(0)
    expect(fits).toMatchObject([
      { profile: { id: 'law' }, chosen: true, fits: false, reason: 'You chose this.' },
    ])
    expect(explainField(graph, empty, profiles, 'building', NOW)).toBeUndefined()
  })

  it('are for grown-ups below grade 6', () => {
    expect(suggest(learner(['verbal'], ['social'], {}, 5)).audience).toBe('grown-up')
    expect(suggest(learner(['verbal'], ['social'], {}, 6)).audience).toBe('learner')
  })
})

describe('the learner’s own choice', () => {
  it('stays on top, however badly it matches', () => {
    for (const strong of DIMENSIONS)
      for (const liked of INTERESTS)
        for (const id of ['building', 'labs', 'law', 'care'])
          expect(
            ids(learner([strong], [liked], { [id]: { choice: 'followed' } }), {
              needOf: needs({ care: 'faster' }),
            })[0],
          ).toBe(id)
  })

  it('hides a field that was turned down', () => {
    expect(ids(maker({ building: { choice: 'dismissed' } }))).not.toContain('building')
  })

  it('is saved with the profile', () => {
    const fields = { building: { choice: 'followed' }, 'industry.homes': { choice: 'dismissed' } }
    expect(engineRecordsSchema.parse({ fields })).toEqual({ fields })
    expect(() => engineRecordsSchema.parse({ fields: { building: { choice: 'maybe' } } })).toThrow()
  })
})

const needs =
  (paces: Record<string, Pace>) =>
  ({ id }: FieldProfile) =>
    paces[id] ? ({ growth: { pace: paces[id] } } as unknown as Need) : undefined

describe('need', () => {
  const twin = (id: string): FieldProfile => ({ ...of('building'), id, title: id })
  const twins = [twin('one'), twin('two'), of('law')]
  const named = (paces: Record<string, Pace>) =>
    suggestFields(graph, maker(), twins, NOW, { needOf: needs(paces) }).fits

  it('decides between equal fits, beside the reason', () => {
    expect(named({}).map(({ profile }) => profile.id)).toEqual(['one', 'two'])
    const fits = named({ two: 'faster' })
    expect(fits.map(({ profile }) => profile.id)).toEqual(['two', 'one'])
    expect(fits[0]!.need).toMatch(/faster/)
    expect(fits[1]!.need).toBeUndefined()
    expect(fits[0]!.reason).not.toMatch(/job/i)
  })

  it('moves nothing down', () => {
    expect(named({ one: 'fewer' }).map(({ profile }) => profile.id)).toEqual(['one', 'two'])
  })

  it('never brings in a field that does not fit or lifts a weaker fit over a better one', () => {
    expect(named({ law: 'faster' }).map(({ profile }) => profile.id)).not.toContain('law')
    const both = learner(['mechanical', 'spatial', 'social'], ['realistic'])
    const plain = suggest(both).fits
    const pushed = suggest(both, { needOf: needs({ care: 'faster' }) }).fits
    expect(
      plain[0]!.match - (plain.find(({ profile }) => profile.id === 'care')?.match ?? 0),
    ).toBeGreaterThan(FIT.tie)
    expect(pushed.map(({ profile }) => profile.id)).toEqual(plain.map(({ profile }) => profile.id))
  })
})

describe('industries', () => {
  it('fit through the fields that lead to them', () => {
    const [first] = suggest(maker(), { kind: 'industry' }).fits
    expect(first).toMatchObject({
      profile: { id: 'industry.homes' },
      reason: expect.stringMatching(/^Field building leads here\. You/),
    })
    const turnedDown = suggest(maker({ building: { choice: 'dismissed' } }), { kind: 'industry' }).fits
    for (const { reason } of turnedDown) expect(reason).not.toMatch(/building/)
  })
})

it('counts progress over the skills of a field', () => {
  expect(fieldProgress(of('labs'), (id) => id.startsWith('test.scientific'))).toEqual({ secure: 2, all: 4 })
})
