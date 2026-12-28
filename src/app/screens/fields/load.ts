// What the pages about fields and industries share (docs/design/flows.md, 15).
import { industryKey, suggestFields, type FieldProfile, type Fit } from '../../../engine/fit.ts'
import { Mastery } from '../../../engine/mastery.ts'
import type { Need } from '../../../engine/need.ts'
import type { ContentIndex, FieldList } from '../../../schema/content-index.ts'
import { FIELD_GROUPS, type FieldGroup } from '../../../schema/field-names.ts'
import type { Route } from '../../router.ts'
import type { Dashboard } from '../dashboard/load.ts'

export type Kind = 'fields' | 'industries'
type Field = FieldList['fields'][number]
type Industry = FieldList['industries'][number]

/** One field or industry, with everything that belongs to it. */
export interface Entry {
  kind: Kind
  place: Field | Industry
  /** The other kind: industries that a field leads to, or fields that lead to an industry. */
  joined: (Field | Industry)[]
  pathways: ContentIndex['pathways']
  courses: ContentIndex['courses']
  examples: { course: string; id: string; title: string }[]
  /** Skills of its paths, or of its courses while it has no path. */
  skills: string[]
}

/** In front of an id in the address. No file id holds a dot, so nothing else can match. */
const INDUSTRY = 'industry.'
const GROWN = 'grown.'
/** The map for the grown-ups of a learner up to grade 5, who sees names only. */
export const GROWN_UPS = `${GROWN}ups`

export interface Address {
  /** Opened from the page for grown-ups. It is in the address, so a child who opens a field never gets it. */
  grownUps: boolean
  /** The field or industry. Without it, the map. */
  open?: string
}
export function readAddress(id = ''): Address {
  const grownUps = id.startsWith(GROWN)
  const open = id === GROWN_UPS ? '' : grownUps ? id.slice(GROWN.length) : id
  return { grownUps, ...(open && { open }) }
}

export const routeOf = (kind: Kind, id: string, grownUps = false): Route => ({
  name: 'fields',
  id: `${grownUps ? GROWN : ''}${kind === 'industries' ? INDUSTRY : ''}${id}`,
})
export const mapRoute = (grownUps: boolean): Route => ({
  name: 'fields',
  ...(grownUps && { id: GROWN_UPS }),
})

const byTitle = (a: Entry, b: Entry) => a.place.title.localeCompare(b.place.title, 'en')
const unique = <T>(list: readonly T[]) => [...new Set(list)]

/** Joins fields and industries with the courses and paths of this edition. */
export function entriesOf(
  { fields, industries }: Pick<FieldList, 'fields' | 'industries'>,
  { courses, pathways }: Pick<ContentIndex, 'courses' | 'pathways'>,
): Record<Kind, Entry[]> {
  const make = (kind: Kind, place: Field | Industry, own: readonly Field[]): Entry => {
    const of = <T extends { fields?: string[] }>(cards: readonly T[], list: readonly Field[]) =>
      cards.filter((card) => list.some(({ id }) => card.fields?.includes(id)))
    const taught = of(courses, own)
    return {
      kind,
      place,
      joined:
        'industries' in place
          ? place.industries.flatMap((id) => industries.find((industry) => industry.id === id) ?? [])
          : [...own],
      pathways: of(pathways, own),
      courses: taught,
      examples: (kind === 'fields' ? taught : courses).flatMap((course) =>
        (course.examples ?? [])
          .filter(({ industry }) => kind === 'fields' || industry === place.id)
          .map(({ id, title }) => ({ course: course.id, id, title })),
      ),
      skills: unique(
        own.flatMap((field) => {
          const paths = of(pathways, [field])
          return (paths.length ? paths : of(courses, [field])).flatMap(({ skills }) => skills)
        }),
      ),
    }
  }
  return {
    fields: fields.map((field) => make('fields', field, [field])).sort(byTitle),
    industries: industries
      .map((industry) =>
        make(
          'industries',
          industry,
          fields.filter((field) => field.industries.includes(industry.id)),
        ),
      )
      .sort(byTitle),
  }
}

export const findEntry = (all: Record<Kind, Entry[]>, id: string): Entry | undefined =>
  id.startsWith(INDUSTRY)
    ? all.industries.find(({ place }) => place.id === id.slice(INDUSTRY.length))
    : all.fields.find(({ place }) => place.id === id)

/** In the order of FIELD_GROUPS, which no view changes, so that everybody finds a field again. */
export const grouped = (entries: readonly Entry[]): { title: string; entries: Entry[] }[] =>
  (Object.keys(FIELD_GROUPS) as FieldGroup[])
    .map((group) => ({
      title: FIELD_GROUPS[group],
      entries: entries.filter(({ place }) => place.group === group),
    }))
    .filter(({ entries }) => entries.length > 0)

export interface Progress {
  have: number
  of: number
}
export type ProgressOf = (entry: Entry) => Progress | undefined

/** How many of its skills the learner has. Undefined when it has no skills in this edition. */
export function progressFor({ graph, planner, state }: Dashboard, now: number): ProgressOf {
  const mastery = new Mastery(graph, state)
  const known = new Map<string, boolean>()
  const has = (id: string) => {
    if (!known.has(id)) known.set(id, planner.hasSkill(id, mastery, now))
    return known.get(id)!
  }
  return ({ skills }) => {
    const real = skills.filter((id) => graph.has(id))
    return real.length ? { have: real.filter(has).length, of: real.length } : undefined
  }
}

export const skillWords = ({ have, of }: Progress) => `${have} of ${of} ${of === 1 ? 'skill' : 'skills'}`

export interface FitsOf {
  /** Strengths or interests are not known yet, so nothing can be named. */
  tooEarly: boolean
  /** The ones to mark with a star, best first. Nothing ever says that one does not fit. */
  marked: Record<Kind, Fit[]>
}
export const fitOf = (fits: FitsOf | undefined, { kind, place }: Entry): Fit | undefined =>
  fits?.marked[kind].find(({ profile }) => profile.id === keyOf(kind, place.id))
/** Where the engine keeps its profile of a field or an industry. */
const keyOf = (kind: Kind, id: string) => (kind === 'industries' ? industryKey(id) : id)

/** Undefined for a learner who is too young to be told, below grade 6. Their grown-ups are. */
export function fitsFor(
  { graph, state, fields }: Dashboard,
  entries: Record<Kind, Entry[]>,
  needOf: ((entry: Entry) => Need | undefined) | undefined,
  { now, grownUps }: { now: number; grownUps: boolean },
): FitsOf | undefined {
  const suggest = (kind: Kind) => {
    const byKey = new Map(entries[kind].map((entry) => [keyOf(kind, entry.place.id), entry]))
    const need = ({ id }: FieldProfile) => {
      const entry = byKey.get(id)
      return entry && needOf?.(entry)
    }
    return suggestFields(graph, state, fields, now, {
      kind: kind === 'fields' ? 'field' : 'industry',
      ...(needOf && { needOf: need }),
    })
  }
  const found = { fields: suggest('fields'), industries: suggest('industries') }
  if (found.fields.audience === 'grown-up' && !grownUps) return undefined
  // One that the learner chose can be in the list without a fit.
  const marked = (kind: Kind) => found[kind].fits.filter(({ fits }) => fits)
  return {
    tooEarly: found.fields.missing.length > 0,
    marked: { fields: marked('fields'), industries: marked('industries') },
  }
}
