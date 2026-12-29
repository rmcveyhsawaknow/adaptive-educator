import { describe, expect, it } from 'vitest'
import { NEED, NeedModel, type Figure } from '../../src/engine/need'
import type { FieldList } from '../../src/schema/content-index'
import { needRecords, type NeedFile, type NeedRecord } from '../../src/schema/fields'

type NumberExactness = Figure['exactness']
type Job = FieldList['fields'][number]['jobs'][number]
const job = (code: string, level: Job['level'] = 'professional'): Job => ({
  code,
  title: `Job ${code}`,
  level,
})
const field = (id: string, ...jobs: Job[]) => ({
  id,
  title: id,
  summary: `About ${id}.`,
  group: 'science' as const,
  icon: 'flask' as const,
  jobs,
  days: {},
  industries: ['power'],
})
const record = (more: Partial<NeedRecord>) =>
  ({
    id: 'r',
    name: 'People',
    measure: 'employed',
    value: 1000,
    place: 'us',
    when: { year: 2025 },
    kind: 'count',
    sources: ['office'],
    ...more,
  }) as NeedRecord

/** All numbers here are made up. */
const table: NeedFile = {
  id: 'made-up',
  title: 'Made up',
  sources: [],
  tables: [
    {
      id: 't',
      about: 'occupation',
      place: 'us',
      from: 2025,
      to: 2035,
      payYear: 2025,
      sources: ['office'],
      rows: [
        ['17-2051', 300_000, 315_000, 5, 20_000],
        ['17-3022', 100_000, 101_000, 1, 9_000],
        ['19-2012', 20_000, 24_000, 20, 1_500],
        ['51-0001', 80_000, 72_000, -10, 5_000],
      ].map(([code, employed, projected, changePercent, openings]) => ({
        code: String(code),
        name: `People ${code}`,
        employed: Number(employed),
        projected: Number(projected),
        changePercent: Number(changePercent),
        openings: Number(openings),
        pay: 50_000,
        education: 'bachelor' as const,
      })),
    },
    {
      id: 'i',
      about: 'naics',
      place: 'us',
      from: 2025,
      to: 2035,
      sources: ['office'],
      rows: [
        {
          code: '31-33',
          name: 'Making things',
          employed: 1_000_000,
          projected: 1_010_000,
          changePercent: 1,
        },
        { code: '3254', name: 'Medicines', employed: 300_000, projected: 330_000, changePercent: 10 },
      ],
    },
  ],
}
const period = { from: 2025, to: 2035 }
const allWork = record({
  about: { group: NEED.allWork },
  measure: 'change-percent',
  value: 3.5,
  when: period,
  kind: 'projection',
})
const driver = (direction: FieldList['drivers'][number]['direction'], fields: string[]) => ({
  id: `${direction}-${fields[0]}`,
  title: direction,
  body: 'Because.',
  direction,
  place: 'us' as const,
  fields,
  sources: ['census'],
})
const list: FieldList = {
  fields: [
    field('civil', job('17-2051'), job('17-3022', 'technician')),
    field('physics', job('19-2012', 'researcher')),
    field('press', job('51-0001', 'technician')),
    field('partly', job('17-2051'), job('17-3022'), job('99-0001')),
    field('mostly-unknown', job('17-2051'), job('99-0001'), job('99-0002')),
    field('quantum', job('99-0003')),
    field('nothing', job('99-0004')),
  ],
  industries: [
    { ...field('making'), naics: ['31-33', '3254'] },
    { ...field('medicine'), naics: ['3254'] },
  ],
  need: [
    ...needRecords(table),
    allWork,
    // The same occupation in an older table.
    record({ about: { occupation: '17-2051' }, value: 290_000, when: { year: 2024 }, sources: ['old'] }),
    record({
      about: { field: 'quantum' },
      measure: 'hires',
      value: 5000,
      when: { from: 2024, to: 2030 },
      kind: 'industry-study',
      sources: ['study'],
      note: 'Made by companies in the field.',
    }),
    record({ about: { occupation: '99-0004' }, sources: [] }),
  ],
  drivers: [
    driver('rising', ['civil']),
    driver('rising', ['press']),
    driver('falling', ['press']),
    driver('steady', ['physics']),
  ],
  sources: {},
}
const model = new NeedModel(list, 2026)

/** Every number in an answer, however deep. */
function figures(value: unknown): Figure[] {
  if (typeof value !== 'object' || !value) return []
  if ('measure' in value) return [value as Figure]
  return Object.values(value).flatMap(figures)
}

describe('need', () => {
  it('adds up the jobs of a field, and compares its growth with all jobs over the same years', () => {
    const need = model.field('civil', 'us')!
    expect(need.now).toMatchObject({ value: 400_000, when: { year: 2025 }, sources: ['office'], sum: true })
    expect(need.openings).toMatchObject({ value: 29_000, when: period })
    // From 400,000 to 416,000 people. The average of 5% and 1% would be 3%.
    expect(need.growth).toMatchObject({ percent: { value: 4 }, allWork: { value: 3.5 }, pace: 'average' })
    expect(need.confidence).toBe('official')
    expect(need.jobs[1]).toMatchObject({
      level: 'technician',
      pay: { value: 50_000 },
      education: { value: 'bachelor' },
    })
  })

  it('names the pace in one word', () => {
    expect(model.field('physics', 'us')!.growth!.pace).toBe('faster')
    expect(model.field('press', 'us')!.growth!.pace).toBe('fewer')
    expect(model.industry('making', 'us')!.growth!.pace).toBe('slower')
    const without = new NeedModel({ ...list, need: list.need.filter((each) => each !== allWork) }, 2026)
    expect(without.field('physics', 'us')!.growth).toEqual({
      percent: expect.objectContaining({ value: 20 }),
    })
  })

  it('says when growth in percent means few jobs', () => {
    expect(model.field('physics', 'us')!.small).toBe(true)
    expect(model.field('civil', 'us')!.small).toBe(false)
  })

  it('counts nobody twice when one industry code is part of another', () => {
    expect(model.industry('making', 'us')!.now!.value).toBe(1_000_000)
    expect(model.industry('medicine', 'us')!.now!.value).toBe(300_000)
  })

  it('says "at least" when a job has no number, and nothing when most have none', () => {
    expect(model.field('partly', 'us')!.now).toMatchObject({ value: 400_000, exactness: 'at-least' })
    expect(model.field('mostly-unknown', 'us')!.now).toBeUndefined()
  })

  it('has no world numbers for a field that nobody counted there', () => {
    const need = model.field('civil', 'world')!
    expect(figures(need)).toEqual([])
    expect(need).toMatchObject({
      later: { direction: 'unknown', drivers: [], early: [] },
      confidence: 'none',
      small: false,
    })
  })

  it('marks a field with only an industry study', () => {
    const need = model.field('quantum', 'us')!
    expect(need.now).toBeUndefined()
    expect(need.growth).toBeUndefined()
    expect(need.confidence).toBe('industry-study')
    expect(need.more).toEqual([
      expect.objectContaining({ value: 5000, kind: 'industry-study', sources: ['study'] }),
    ])
    expect(need.more[0]!.notes).toEqual(['Made by companies in the field.'])
  })

  it('looks further ahead only as a direction with its reasons', () => {
    expect(model.field('civil', 'us')!.later).toMatchObject({
      direction: 'rising',
      drivers: [{ sources: ['census'] }],
    })
    expect(model.field('press', 'us')!.later.direction).toBe('unknown')
    expect(model.field('press', 'us')!.later.drivers).toHaveLength(2)
    expect(model.field('physics', 'us')!.later.direction).toBe('steady')
  })

  it('takes no direction for later from a reason that ends within the projected years', () => {
    const until = (year: number) =>
      new NeedModel({ ...list, drivers: [{ ...driver('rising', ['civil']), until: year }] }, 2026).field(
        'civil',
        'us',
      )!.later
    expect(until(2035)).toMatchObject({ direction: 'unknown', drivers: [], early: [{ until: 2035 }] })
    // A longer projection for the world says nothing about the US.
    const world = { ...allWork, place: 'world' as const, when: { from: 2025, to: 2050 } }
    const both = {
      ...list,
      need: [...list.need, world],
      drivers: [{ ...driver('rising', ['civil']), until: 2045 }],
    }
    expect(new NeedModel(both, 2026).field('civil', 'us')!.later.direction).toBe('rising')
    expect(until(2036)).toMatchObject({ direction: 'rising', drivers: [{ until: 2036 }], early: [] })
  })

  it('never gives a number without a source and its years', () => {
    for (const place of ['us', 'world'] as const)
      for (const need of [
        ...list.fields.map(({ id }) => model.field(id, place)!),
        ...list.industries.map(({ id }) => model.industry(id, place)!),
      ])
        for (const { sources, when, kind } of figures(need)) {
          expect(sources.length).toBeGreaterThan(0)
          expect('year' in when || when.from < when.to).toBe(true)
          expect(kind).toBeTruthy()
        }
    // Its only record names no source.
    expect(figures(model.field('nothing', 'us'))).toEqual([])
  })

  describe('with other numbers', () => {
    const about = (more: Partial<NeedRecord>) => record({ about: { field: 'quantum' }, ...more })
    const quantum = (...need: NeedRecord[]) =>
      new NeedModel({ ...list, need: [allWork, ...need] }, 2026).field('quantum', 'us')!
    const ahead = { measure: 'change-percent', when: period, kind: 'projection' } as const

    it('does not take an estimate for a later year as now', () => {
      const need = quantum(
        about({ value: 30_000, when: { year: 2024 }, kind: 'survey' }),
        about({ value: 250_000, when: { year: 2030 }, kind: 'industry-study' }),
      )
      expect(need.now).toMatchObject({ value: 30_000 })
      expect(need.small).toBe(true)
      expect(need.more).toMatchObject([{ value: 250_000 }])
    })

    it('does not take what could happen as growth or as people now', () => {
      const need = quantum(
        about({ value: 30_000, when: { year: 2024 }, kind: 'estimate' }),
        about({ value: 90_000, when: { year: 2025 }, kind: 'scenario' }),
        about({ ...ahead, value: 40, kind: 'scenario' }),
      )
      expect(need.now).toMatchObject({ value: 30_000 })
      expect(need.growth).toBeUndefined()
      expect(need.more.map(({ value }) => value)).toEqual([90_000, 40])
      expect(need.confidence).toBe('estimate')
      expect(quantum(about({ ...ahead, value: 40, kind: 'scenario' })).confidence).toBe('scenario')
      expect(quantum(about({ value: 30_000, when: { year: 2024 }, kind: 'estimate' })).confidence).toBe(
        'estimate',
      )
    })

    it('does not take past growth as growth ahead', () => {
      const need = quantum(
        about({ measure: 'change-percent', value: 40, when: { from: 2015, to: 2025 } }),
        about({ measure: 'change-count', value: 9000, when: period, kind: 'projection' }),
      )
      expect(need.growth).toBeUndefined()
      expect(need.more.map(({ value }) => value)).toEqual([40, 9000])
    })

    it('calls growth within one point of all jobs average, also for a computer', () => {
      const pace = (percent: number, all: number) =>
        new NeedModel(
          {
            ...list,
            need: [{ ...allWork, value: all } as NeedRecord, about({ ...ahead, value: percent })],
          },
          2026,
        ).field('quantum', 'us')!.growth!.pace
      expect(pace(4.4, 3.4)).toBe('average')
      expect(pace(1.2, 2.2)).toBe('average')
      expect(pace(4.5, 3.4)).toBe('faster')
    })

    const two = (...need: NeedRecord[]) =>
      new NeedModel(
        { ...list, fields: [field('two', job('11-0001'), job('11-0002'))], need: [allWork, ...need] },
        2026,
      ).field('two', 'us')!
    const people = (code: string, more: Partial<NeedRecord>) =>
      record({ about: { occupation: code }, when: { year: 2025 }, ...more })

    it('does not call a field small when some of its jobs have no number', () => {
      expect(two(people('11-0001', { value: 40_000 }))).toMatchObject({
        now: { exactness: 'at-least' },
        small: false,
      })
    })

    it('has no growth for a field when most of its people work in a job without a projection', () => {
      const first = [
        people('11-0001', { value: 100_000 }),
        people('11-0001', { value: 130_000, when: { year: 2035 }, kind: 'projection' }),
        people('11-0001', { ...ahead, value: 30 }),
      ]
      expect(two(...first, people('11-0002', { value: 900_000 })).growth).toBeUndefined()
      expect(two(...first, people('11-0002', { value: 50_000 })).growth).toMatchObject({
        percent: { value: 30 },
      })
    })

    it('says "at least" only when nothing in the sum may be too high', () => {
      const exact = (...list: NumberExactness[]) =>
        two(
          ...list.map((exactness, i) =>
            people(`11-000${i + 1}`, { value: 60_000, ...(exactness && { exactness }) }),
          ),
        ).now!.exactness
      expect(exact('less-than')).toBe('about')
      expect(exact('more-than', 'more-than')).toBe('at-least')
      expect(exact('more-than', 'less-than')).toBe('about')
      expect(exact(undefined, undefined)).toBeUndefined()
    })
  })

  it('knows only what is in the content', () => {
    expect(model.field('no-such-field', 'us')).toBeUndefined()
    expect(model.industry('civil', 'us')).toBeUndefined()
  })
})
