// How much people are needed in a field or an industry: now, over the official ten years, and as a direction after
// that. See docs/adaptive/model.md, section 13. It only reads numbers that somebody published, and says from where.
import type { FieldList } from '../schema/content-index.ts'
import type { Field, Industry, NeedDriver, NeedRecord } from '../schema/fields.ts'

/** The numbers of the specification. Change docs/adaptive/model.md first. */
export const NEED = {
  /** Growth this close to that of all jobs, in percentage points, is average. */
  average: 1,
  /** A change of this many percent or below is called fewer jobs. */
  fewer: -1,
  /** With fewer people than this, even fast growth means few jobs. */
  small: 50_000,
  /** The total that growth is compared with, a `group` in the need files. */
  allWork: 'all-work',
} as const

export type Place = NeedRecord['place']
type NumberRecord = Exclude<NeedRecord, { measure: 'education' }>
type Measure = NumberRecord['measure']
export type Education = Extract<NeedRecord, { measure: 'education' }>['value']

/** A number as somebody published it, or a sum of such numbers. It always has a source and a year or period. */
export interface Figure {
  /** What or who is counted. A sum has all names. */
  names: string[]
  measure: Measure
  value: number
  exactness?: NumberRecord['exactness']
  place: Place
  when: NeedRecord['when']
  kind: NeedRecord['kind']
  /** Keys of `sources` in the field list. Never empty. */
  sources: string[]
  notes: string[]
  /** Set when the app worked it out from several published numbers. */
  sum?: true
}

export type Pace = 'faster' | 'average' | 'slower' | 'fewer'
/** Page and report use the same words. */
export const PACE_LABELS: Record<Pace, string> = {
  faster: 'Faster',
  average: 'Average',
  slower: 'Slower',
  fewer: 'Fewer jobs',
}
export type Direction = NeedDriver['direction']
export const DIRECTION_LABELS: Record<Direction, string> = {
  rising: 'Rising',
  steady: 'Steady',
  falling: 'Falling',
  unknown: 'Not known',
}

/** How far to trust it. The weakest kind of number behind it decides. */
export type Confidence =
  'official' | 'estimate' | 'survey' | 'industry-study' | 'scenario' | 'direction-only' | 'none'
export const CONFIDENCE_LABELS: Record<Confidence, string> = {
  official: 'Official projection',
  estimate: 'Estimate by an agency',
  survey: 'Survey',
  'industry-study': 'Industry study',
  scenario: 'What could happen',
  'direction-only': 'Direction only',
  none: 'No figure',
}

export interface JobNeed {
  code: string
  title: string
  level: Field['jobs'][number]['level']
  employed?: Figure
  growth?: Figure
  openings?: Figure
  pay?: Figure
  education?: { value: Education; when: NeedRecord['when']; kind: NeedRecord['kind']; sources: string[] }
}

export interface Need {
  place: Place
  /** People who work in it now. */
  now?: Figure
  /** The change over the projected years. */
  growth?: {
    percent: Figure
    /** The same for all jobs, over the same years. Without it there is no `pace`. */
    allWork?: Figure
    pace?: Pace
  }
  /** A year, over the projected years. Mostly to replace people who leave. */
  openings?: Figure
  /** After the projected years. A direction and its reasons, never a number. */
  later: {
    direction: Direction
    drivers: NeedDriver[]
    /** Reasons that look no further than the projected years, so they set no direction for later. */
    early: NeedDriver[]
  }
  /** Its jobs, in the order of the content, each with its own numbers. Pay is never averaged. */
  jobs: JobNeed[]
  /** Everything else that was published about it, such as people missing or to be hired. */
  more: Figure[]
  confidence: Confidence
  /** So few people work in it that growth in percent says little. */
  small: boolean
}

type Item = Omit<Field, '$schema' | 'courses' | 'pathways'> | Omit<Industry, '$schema'>

const same = (a: NeedRecord['when'], b: NeedRecord['when']) =>
  endOf(a) === endOf(b) && startOf(a) === startOf(b)
const startOf = (when: NeedRecord['when']) => ('year' in when ? when.year : when.from)
const endOf = (when: NeedRecord['when']) => ('year' in when ? when.year : when.to)
const isExpected = ({ kind }: NeedRecord) => kind !== 'scenario'
const isNumber = (record: NeedRecord): record is NumberRecord => record.measure !== 'education'
/** The newest, and of the same age the one that comes first. */
const newest = <T extends NeedRecord>(records: readonly T[]): T | undefined =>
  records.reduce<T | undefined>((a, b) => (a && endOf(a.when) >= endOf(b.when) ? a : b), undefined)
const unique = <T>(list: readonly T[]) => [...new Set(list)]

const figure = ({
  name,
  measure,
  value,
  exactness,
  place,
  when,
  kind,
  sources,
  note,
}: NumberRecord): Figure => ({
  names: [name],
  measure,
  value,
  ...(exactness && { exactness }),
  place,
  when,
  kind,
  sources: [...sources],
  notes: note ? [note] : [],
})

export class NeedModel {
  readonly #fields: ReadonlyMap<string, FieldList['fields'][number]>
  readonly #industries: ReadonlyMap<string, FieldList['industries'][number]>
  readonly #drivers: readonly NeedDriver[]
  readonly #records = new Map<string, NeedRecord[]>()
  readonly #year: number

  /** @param year The present one. Numbers for later years are not shown as now, and older growth not as ahead. */
  constructor({ fields, industries, need, drivers }: FieldList, year: number) {
    this.#year = year
    this.#fields = new Map(fields.map((field) => [field.id, field]))
    this.#industries = new Map(industries.map((industry) => [industry.id, industry]))
    this.#drivers = drivers
    for (const record of need) {
      // The content check refuses these. A number nobody can check must not be shown, even so.
      if (!record.sources.length) continue
      const key = Object.entries(record.about)[0]!.join(' ')
      const list = this.#records.get(key)
      if (list) list.push(record)
      else this.#records.set(key, [record])
    }
  }

  /** Undefined when there is no such field. */
  field(id: string, place: Place): Need | undefined {
    const field = this.#fields.get(id)
    const jobs = field?.jobs.map(({ code }) => `occupation ${code}`) ?? []
    const drivers = this.#drivers.filter(({ fields }) => fields?.includes(id))
    return field && this.#need(field, place, jobs, `field ${id}`, drivers)
  }

  /** Undefined when there is no such industry. Its people are counted by industry code, whatever their job. */
  industry(id: string, place: Place): Need | undefined {
    const industry = this.#industries.get(id)
    const drivers = this.#drivers.filter(({ industries }) => industries?.includes(id))
    return (
      industry &&
      this.#need(
        industry,
        place,
        withoutNested(industry.naics).map((code) => `naics ${code}`),
        `industry ${id}`,
        drivers,
      )
    )
  }

  #need(
    item: Item,
    place: Place,
    codes: readonly string[],
    own: string,
    drivers: readonly NeedDriver[],
  ): Need {
    const about = (key: string) =>
      (this.#records.get(key) ?? []).filter((record) => record.place === place).filter(isNumber)
    // Numbers about the field itself are for fields without a code. Codes are official, so they go first.
    const published = [codes.map(about), [about(own)]]
    // What holds only if something is done is told beside the others. It is never the growth or the people now.
    const groups = published.map((lists) => lists.map((records) => records.filter(isExpected)))
    const first = (find: (list: NumberRecord[][]) => Figure | undefined) =>
      groups.reduce<Figure | undefined>((found, list) => found ?? find(list), undefined)

    const now = first((list) => total(list, 'employed', this.#isNow))
    const percent = first((list) => growthOf(list, this.#isAhead))
    const openings = first((list) => total(list, 'openings'))
    const allWork = percent && this.#allWork(percent)
    const pace = percent && allWork && paceOf(percent.value, allWork.value)
    const reasons = drivers.filter((driver) => driver.place === place)
    const projectedTo = this.#projectedTo(place)
    const isEarly = ({ until }: NeedDriver) => until !== undefined && until <= projectedTo
    const lasting = reasons.filter((driver) => !isEarly(driver))
    const later = { direction: directionOf(lasting), drivers: lasting, early: reasons.filter(isEarly) }
    const isElsewhere = (record: NumberRecord) => {
      if (!isExpected(record)) return false
      if (record.measure === 'employed') return this.#isNow(record) || record.kind === 'projection'
      if (record.measure === 'change-percent') return this.#isAhead(record)
      return record.measure === 'openings' || record.measure === 'pay'
    }
    const more = published
      .flat(2)
      .filter((record) => !isElsewhere(record))
      .map(figure)
    const shown = [now, percent, openings, ...more].filter((entry) => entry !== undefined)
    return {
      place,
      ...(now && { now }),
      ...(percent && { growth: { percent, ...(allWork && { allWork }), ...(pace && { pace }) } }),
      ...(openings && { openings }),
      later,
      jobs: item.jobs.map((job) => this.#job(job, place)),
      more,
      confidence: confidenceOf(shown, later.direction),
      // A sum that is not complete may be much larger.
      small: !!now && now.value < NEED.small && !isLeast(now.exactness),
    }
  }

  #job({ code, title, level }: Field['jobs'][number], place: Place): JobNeed {
    const records = (this.#records.get(`occupation ${code}`) ?? []).filter(
      (record) => record.place === place,
    )
    const numbers = [records.filter(isNumber).filter(isExpected)]
    const education = newest(records.filter((record) => record.measure === 'education'))
    const entries = {
      employed: total(numbers, 'employed', this.#isNow),
      growth: growthOf(numbers, this.#isAhead),
      openings: total(numbers, 'openings'),
      pay: total(numbers, 'pay'),
    }
    return {
      code,
      title,
      level,
      ...Object.fromEntries(Object.entries(entries).filter(([, value]) => value)),
      ...(education && {
        education: {
          value: education.value as Education,
          when: education.when,
          kind: education.kind,
          sources: [...education.sources],
        },
      }),
    }
  }

  /** An estimate for a later year is not how many there are now, whoever made it. */
  readonly #isNow = ({ kind, when }: NumberRecord) => kind !== 'projection' && endOf(when) <= this.#year
  readonly #isAhead = ({ kind, when }: NumberRecord) => kind !== 'count' && endOf(when) > this.#year

  /** The last year of the official projection of all jobs. For a place without one, that of the others. */
  #projectedTo(place: Place): number {
    const all = (this.#records.get(`group ${NEED.allWork}`) ?? []).filter(
      ({ kind, measure }) => kind === 'projection' && measure === 'change-percent',
    )
    const here = all.filter((record) => record.place === place)
    return Math.max(...(here.length ? here : all).map(({ when }) => endOf(when)))
  }

  /** The growth of all jobs in the same place over the same years. */
  #allWork({ place, when }: Figure): Figure | undefined {
    const records = (this.#records.get(`group ${NEED.allWork}`) ?? []).filter(
      (record) => record.place === place && same(record.when, when),
    )
    const found = records
      .filter(isNumber)
      .filter(isExpected)
      .find(({ measure }) => measure === 'change-percent')
    return found && figure(found)
  }
}

/** Leaves out a code that is part of another one, so nobody is counted twice. "31-33" covers 31, 32 and 33. */
function withoutNested(codes: readonly string[]): string[] {
  const parts = (code: string) => {
    const [from, to = from] = code.split('-') as [string, string?]
    return Array.from({ length: Number(to) - Number(from) + 1 }, (_, i) => String(Number(from) + i))
  }
  return codes.filter((code) => {
    const own = parts(code)
    return !codes.some(
      (other) => other !== code && own.every((part) => parts(other).some((wide) => part.startsWith(wide))),
    )
  })
}

/** The records of the years that most codes have, the newest of those. Undefined with fewer than half of the codes. */
function gather<T>(
  size: number,
  whens: readonly NeedRecord['when'][],
  at: (when: NeedRecord['when']) => T[],
): T[] | undefined {
  let best: T[] = []
  for (const when of [...whens].sort((a, b) => endOf(b) - endOf(a) || startOf(b) - startOf(a))) {
    const found = at(when)
    if (found.length > best.length) best = found
  }
  return best.length && best.length * 2 >= size ? best : undefined
}

/** One measure added up over several codes. Says "at least" when some of the codes have no number. */
function total(
  list: readonly NumberRecord[][],
  measure: Measure,
  counts: (record: NumberRecord) => boolean = () => true,
): Figure | undefined {
  const lists = list.map((records) =>
    records.filter((record) => record.measure === measure && counts(record)),
  )
  const found = gather(
    list.length,
    lists.flat().map(({ when }) => when),
    (when) => lists.flatMap((records) => records.find((record) => same(record.when, when)) ?? []),
  )
  return found && sum(found, found.length < list.length)
}

function sum(records: readonly NumberRecord[], partial: boolean): Figure {
  const figures = records.map(figure)
  const [only] = figures as [Figure]
  if (figures.length === 1 && !partial) return only
  const { measure, place, when } = only
  // Nothing in it may be too high, or it is not a least.
  const least = figures.every(({ exactness }) => !exactness || isLeast(exactness))
  const vague = partial || figures.some(({ exactness }) => exactness)
  const exactness = vague ? (least ? 'at-least' : 'about') : undefined
  if (figures.length === 1) return { ...only, exactness }
  return {
    names: figures.flatMap(({ names }) => names),
    measure,
    value: figures.reduce((all, { value }) => all + value, 0),
    ...(exactness && { exactness }),
    place,
    when,
    kind: weakest(figures.map(({ kind }) => kind)),
    sources: unique(figures.flatMap(({ sources }) => sources)),
    notes: unique(figures.flatMap(({ notes }) => notes)),
    sum: true,
  }
}

const isLeast = (exactness: Figure['exactness']) => exactness === 'at-least' || exactness === 'more-than'

/**
 * Change in percent. Of several codes, from their people in the first and the last year together. Undefined when
 * most of the known people work in jobs without a figure.
 */
function growthOf(
  list: readonly NumberRecord[][],
  isAhead: (record: NumberRecord) => boolean,
): Figure | undefined {
  if (list.length === 1) return total(list, 'change-percent', isAhead)
  const changes = list.map((records) =>
    records.filter((record) => record.measure === 'change-percent' && isAhead(record)),
  )
  const found = gather(
    list.length,
    changes.flat().map(({ when }) => when),
    (when) =>
      list.flatMap((records, i) => {
        const change = changes[i]!.find((record) => same(record.when, when))
        const employed = records.filter(({ measure }) => measure === 'employed')
        const before = employed.find(
          (record) => record.kind !== 'projection' && endOf(record.when) === startOf(when),
        )
        const after = employed.find(
          (record) => record.kind === 'projection' && endOf(record.when) === endOf(when),
        )
        return change && before && after ? [{ change, before, after, records }] : []
      }),
  )
  if (!found) return undefined
  const covered = new Set(found.map(({ records }) => records))
  const without = list
    .filter((records) => !covered.has(records))
    .map((records) =>
      newest(records.filter(({ measure, kind }) => measure === 'employed' && kind !== 'projection')),
    )
    .reduce((all, record) => all + (record?.value ?? 0), 0)
  if (without > found.reduce((all, { before }) => all + before.value, 0)) return undefined
  if (found.length === 1) return figure(found[0]!.change)
  const people = (side: 'before' | 'after') => found.reduce((all, code) => all + code[side].value, 0)
  if (!people('before')) return undefined
  return {
    ...sum(
      found.map(({ change }) => change),
      false,
    ),
    value: Math.round((people('after') / people('before') - 1) * 1000) / 10,
  }
}

function paceOf(percent: number, allWork: number): Pace {
  if (percent <= NEED.fewer) return 'fewer'
  // Both have one decimal, and 4.4 - 3.4 is not exactly 1 for a computer.
  const off = Math.round((percent - allWork) * 10) / 10
  return off > NEED.average ? 'faster' : off < -NEED.average ? 'slower' : 'average'
}

/** Drivers that pull both ways leave the direction open. */
function directionOf(drivers: readonly NeedDriver[]): Direction {
  const has = (direction: Direction) => drivers.some((driver) => driver.direction === direction)
  if (has('rising') && has('falling')) return 'unknown'
  return has('rising') ? 'rising' : has('falling') ? 'falling' : has('steady') ? 'steady' : 'unknown'
}

/** The surest first. */
const KINDS: readonly NeedRecord['kind'][] = [
  'count',
  'projection',
  'estimate',
  'survey',
  'industry-study',
  'scenario',
]
const weakest = (kinds: readonly NeedRecord['kind'][]) =>
  KINDS[Math.max(...kinds.map((kind) => KINDS.indexOf(kind)))]!

function confidenceOf(figures: readonly Figure[], direction: Direction): Confidence {
  if (!figures.length) return direction === 'unknown' ? 'none' : 'direction-only'
  // One number about what could happen says nothing about the others.
  const expected = figures.filter(({ kind }) => kind !== 'scenario')
  const kind = weakest((expected.length ? expected : figures).map((entry) => entry.kind))
  return kind === 'count' || kind === 'projection' ? 'official' : kind
}
