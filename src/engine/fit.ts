// Which fields of study and industries fit a learner, and why. See docs/adaptive/model.md, section 14.
// It only orders and explains. Every field stays open, and there is no word for a poor fit.
import type { CourseCard, FieldList, PathwayCard } from '../schema/content-index.ts'
import type { InterestProfile } from './interests.ts'
import { INTERESTS } from './interests.ts'
import { Mastery, MASTERY } from './mastery.ts'
import type { Need } from './need.ts'
import {
  evidenceOf,
  explain,
  FAMILIES,
  rankPathways,
  type Evidence,
  type FitProfile,
  type Missing,
  type PathwayFamily,
  type Suggestion,
} from './pathways.ts'
import type { EngineState } from './records.ts'
import { GRADE_LEVEL } from './scale.ts'
import { DIMENSIONS, type SkillGraph } from './skill-graph.ts'
import { STRENGTHS } from './strengths.ts'

/** The numbers of the specification. Change docs/adaptive/model.md first. */
export const FIT = {
  /** From here up a field is said to fit, when there is also a reason to name. */
  fits: 0.2,
  /** How much the learner's own work in the field counts beside strengths and interests. */
  own: 0.25,
  /** Two fields this close fit equally well, and need may decide which comes first. */
  tie: 0.05,
  top: 3,
  /** An industry is made of the fields that name it among this many first ones. */
  main: 2,
  /** Suggestions are for the learner from this grade, and for grown-ups below it. */
  fromGrade: 6,
} as const

export type FitKind = 'field' | 'industry'

export interface FieldProfile extends FitProfile {
  /** The key of its note in `records.fields`: the field id, or "industry." and the industry id. */
  id: string
  kind: FitKind
  title: string
  /** Trade, technical or advanced. One field can lead to all three. */
  families: PathwayFamily[]
  /** What its pathways and courses teach, in learning order. */
  skills: string[]
  /** For an industry: the fields that mainly lead to it. */
  fields: string[]
}

export const industryKey = (id: string) => `industry.${id}`

interface Cards {
  courses: readonly Pick<CourseCard, 'fields' | 'skills' | 'interests' | 'subject' | 'environment'>[]
  pathways: readonly Pick<PathwayCard, 'fields' | 'skills' | 'interests' | 'aptitudes' | 'family'>[]
  subjects: readonly { id: string; interests?: InterestProfile | undefined }[]
}

/**
 * What matters in each field and industry. A field takes it from its pathways, whose authors chose the weights, or
 * else from its courses. An industry takes it from the fields that lead to it.
 */
export function fieldProfiles(graph: SkillGraph, list: FieldList, cards: Cards): FieldProfile[] {
  const order = new Map(graph.skills.map(({ id }, i) => [id, i]))
  const inOrder = (ids: Iterable<string>) =>
    [...new Set(ids)].filter((id) => order.has(id)).sort((a, b) => order.get(a)! - order.get(b)!)
  const liked = new Map(cards.subjects.map(({ id, interests }) => [id, interests]))
  const fields = list.fields.map((field): FieldProfile => {
    const mine = ({ fields = [] }: { fields?: string[] | undefined }) => fields.includes(field.id)
    const pathways = cards.pathways.filter(mine)
    const courses = cards.courses.filter(mine)
    const taught = inOrder(courses.flatMap(({ skills }) => skills))
    const families = new Set<PathwayFamily>(pathways.map(({ family }) => family))
    if (courses.some(({ environment }) => environment.kind === 'trade')) families.add('trade')
    // Without a pathway, its jobs say where it leads.
    if (!pathways.length)
      for (const { level } of field.jobs) families.add(level === 'technician' ? 'technical' : 'advanced')
    return {
      id: field.id,
      kind: 'field',
      title: field.title,
      families: FAMILIES.filter((family) => families.has(family)),
      aptitudes: average(
        DIMENSIONS,
        pathways.length
          ? pathways.map(({ aptitudes }) => aptitudes)
          : taught.map((id) => graph.get(id).aptitudes),
      ),
      interests: average(
        INTERESTS,
        pathways.length
          ? pathways.map(({ interests }) => interests)
          : courses.flatMap(({ interests, subject }) => interests ?? liked.get(subject) ?? []),
      ),
      skills: inOrder([...pathways.flatMap(({ skills }) => skills), ...taught]),
      fields: [],
    }
  })
  const industries = list.industries.map((industry): FieldProfile => {
    const place = (id: string) =>
      list.fields.find((field) => field.id === id)!.industries.indexOf(industry.id)
    const all = fields.filter(({ id }) => place(id) >= 0).sort((a, b) => place(a.id) - place(b.id))
    // A field names up to eight industries. The last ones say little about what the work there is like.
    const last = Math.max(FIT.main - 1, all.length ? place(all[0]!.id) : 0)
    const leading = all.filter(({ id }) => place(id) <= last)
    return {
      id: industryKey(industry.id),
      kind: 'industry',
      title: industry.title,
      families: FAMILIES.filter((family) => leading.some(({ families }) => families.includes(family))),
      aptitudes: average(
        DIMENSIONS,
        leading.map(({ aptitudes }) => aptitudes),
      ),
      interests: average(
        INTERESTS,
        leading.map(({ interests }) => interests),
      ),
      skills: inOrder(leading.flatMap(({ skills }) => skills)),
      fields: leading.map(({ id }) => id),
    }
  })
  return [...fields, ...industries]
}

function average<T extends string>(
  names: readonly T[],
  profiles: readonly Partial<Record<T, number | undefined>>[],
): Partial<Record<T, number>> {
  if (!profiles.length) return {}
  return Object.fromEntries(
    names.map((name) => [
      name,
      profiles.reduce((sum, profile) => sum + (profile[name] ?? 0), 0) / profiles.length,
    ]),
  ) as Partial<Record<T, number>>
}

export interface Fit extends Omit<Suggestion<FieldProfile>, 'pathway'> {
  profile: FieldProfile
  /** The learner chose it. The reason still says how it fits, once that is known. */
  chosen: boolean
  /** Whether to mark it with "Fits you". There is no opposite. */
  fits: boolean
  /** Set when equal fits were put in order by need. It stands beside the reason and is never part of it. */
  need?: string
}

export interface Fits {
  /** What is still missing before anything but the learner's own choices can be named. */
  missing: Missing[]
  /** The learner's choices first, then what fits best. */
  fits: Fit[]
  /** Below grade 6 suggestions belong on the page for grown-ups. */
  audience: 'learner' | 'grown-up'
}

/**
 * The fields, or the industries, to name for a learner: what they chose, the best fits, and the best fit of every
 * family that would be missing.
 * @param needOf Decides between equal fits. Leave it out to keep their order.
 */
export function suggestFields(
  graph: SkillGraph,
  state: EngineState,
  profiles: readonly FieldProfile[],
  time: number,
  { needOf, kind = 'field' }: { needOf?: (profile: FieldProfile) => Need | undefined; kind?: FitKind } = {},
): Fits {
  const { records } = state
  const judge = new Judge(graph, state, profiles, time)
  const mine = profiles.filter((profile) => profile.kind === kind)
  const choice = ({ id }: FieldProfile) => records.fields?.[id]?.choice
  const chosen = mine
    .filter((profile) => choice(profile) === 'followed')
    .map((profile) => judge.fit(profile))
  const open = mine
    .filter((profile) => !choice(profile))
    .map((profile) => judge.fit(profile))
    .filter(({ fits }) => fits)
    .sort((a, b) => b.match - a.match)
  const ranked = needOf ? byNeed(open, needOf) : open
  const named = ranked.slice(0, FIT.top)
  const has = (family: PathwayFamily) =>
    [...chosen, ...named].some(({ profile }) => profile.families.includes(family))
  for (const family of FAMILIES) {
    const best = has(family) ? undefined : ranked.find(({ profile }) => profile.families.includes(family))
    if (best) named.push(best)
  }
  return {
    missing: judge.missing,
    fits: [...chosen, ...named],
    audience: (records.start?.grade ?? FIT.fromGrade) < FIT.fromGrade ? 'grown-up' : 'learner',
  }
}

/** How one field or industry fits, also when it is not named. Undefined while there is too little evidence. */
export function explainField(
  graph: SkillGraph,
  state: EngineState,
  profiles: readonly FieldProfile[],
  id: string,
  time: number,
): Fit | undefined {
  const profile = profiles.find((entry) => entry.id === id)
  const judge = new Judge(graph, state, profiles, time)
  return profile && !judge.missing.length ? judge.fit(profile) : undefined
}

/** How many of its skills the learner has. */
export function fieldProgress(
  { skills }: FieldProfile,
  hasSkill: (id: string) => boolean,
): { secure: number; all: number } {
  return { secure: skills.filter(hasSkill).length, all: skills.length }
}

/** Neither good nor bad news, because it is shown for fields without a mark. */
const UNNAMED = 'Nothing stands out yet, so this is one to compare.'

class Judge {
  readonly missing: Missing[]
  readonly #state: EngineState
  readonly #evidence: Evidence
  readonly #byId: ReadonlyMap<string, FieldProfile>
  /** How far each skill is above the learner's own average, and how much that is worth. */
  readonly #shown = new Map<string, { above: number; trust: number }>()
  readonly #fits = new Map<string, Fit>()

  constructor(graph: SkillGraph, state: EngineState, profiles: readonly FieldProfile[], time: number) {
    const mastery = new Mastery(graph, state)
    this.#state = state
    this.#byId = new Map(profiles.map((profile) => [profile.id, profile]))
    this.#evidence = evidenceOf(graph, state, time, mastery)
    this.missing = this.#evidence.missing
    const level = GRADE_LEVEL[state.records.start?.grade ?? STRENGTHS.unknownGrade]!
    let sum = 0
    let all = 0
    for (const { skill, information, weighted } of mastery.all()) {
      if (information < STRENGTHS.minInformation || !graph.has(skill)) continue
      const trust = 1 / (1 / information + MASTERY.skillSpread ** 2)
      const above = weighted / information - level
      this.#shown.set(skill, { above, trust })
      sum += trust * above
      all += trust
    }
    for (const entry of this.#shown.values()) entry.above -= sum / all
  }

  fit(profile: FieldProfile): Fit {
    let fit = this.#fits.get(profile.id)
    if (!fit)
      this.#fits.set(
        profile.id,
        (fit = profile.kind === 'field' ? this.#field(profile) : this.#industry(profile)),
      )
    return fit
  }

  #field(profile: FieldProfile): Fit {
    const { scores, interests } = this.#evidence
    const [ranked] = rankPathways(scores, interests, [profile])
    const { own, best } = this.#ownWork(profile)
    const match = ranked!.match + FIT.own * own
    const { pathway: _, reason, skills, ...rest } = explain({ pathway: profile, match }, this.#evidence)
    const named = rest.strengths.length > 0 || rest.likes.length > 0
    const chosen = this.#state.records.fields?.[profile.id]?.choice === 'followed'
    const known = !this.missing.length
    return {
      ...rest,
      profile,
      chosen,
      fits: known && match >= FIT.fits && named,
      skills: best.length ? best : skills,
      reason: known ? (named ? reason : UNNAMED) : 'You chose this.',
    }
  }

  /** An industry fits through the fields that lead to it. */
  #industry(profile: FieldProfile): Fit {
    const fields = profile.fields
      .filter((id) => this.#state.records.fields?.[id]?.choice !== 'dismissed')
      .map((id) => this.fit(this.#byId.get(id)!))
      .sort((a, b) => Number(b.fits) - Number(a.fits) || b.match - a.match)
    const own = this.#field(profile)
    const good = fields.filter(({ fits }) => fits).slice(0, 2)
    if (!good.length) return { ...own, fits: false }
    const titles = good.map((fit) => fit.profile.title).join(' and ')
    const reason = `${titles} ${good.length > 1 ? 'lead' : 'leads'} here. ${good[0]!.reason}`
    return {
      ...own,
      match: good.reduce((sum, { match }) => sum + match, 0) / good.length,
      fits: true,
      strengths: good[0]!.strengths,
      likes: good[0]!.likes,
      skills: good[0]!.skills,
      reason,
    }
  }

  /** From -1 to 1: how the learner does in the field's own skills, compared with everything else they do. */
  #ownWork({ skills }: FieldProfile): { own: number; best: string[] } {
    let sum = 0
    let all = 1 / STRENGTHS.dimensionSd ** 2
    const good: { id: string; size: number }[] = []
    for (const id of skills) {
      const shown = this.#shown.get(id)
      if (!shown) continue
      sum += shown.trust * shown.above
      all += shown.trust
      if (shown.above > 0) good.push({ id, size: shown.trust * shown.above })
    }
    good.sort((a, b) => b.size - a.size)
    return {
      own: Math.max(-1, Math.min(1, sum / all)),
      best: good.slice(0, STRENGTHS.reasons).map(({ id }) => id),
    }
  }
}

/** Among fits that are as good as equal, those that need more people come first. Low need moves nothing. */
function byNeed(fits: readonly Fit[], needOf: (profile: FieldProfile) => Need | undefined): Fit[] {
  const result: Fit[] = []
  let rest = [...fits]
  while (rest.length) {
    const [head] = rest as [Fit]
    const equal = rest.filter(({ match }) => head.match - match <= FIT.tie)
    rest = rest.slice(equal.length)
    const needed = equal.filter(({ profile }) => needOf(profile)?.growth?.pace === 'faster')
    const others = equal.filter((fit) => !needed.includes(fit))
    result.push(
      ...needed.map((fit, i) =>
        i < equal.indexOf(fit)
          ? { ...fit, need: 'Jobs here are expected to grow faster than jobs as a whole.' }
          : fit,
      ),
      ...others,
    )
  }
  return result
}
