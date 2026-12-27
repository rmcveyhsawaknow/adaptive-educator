// The learning plan: the baseline first, more of what the learner is strong in, and something new.
// See docs/adaptive/model.md, section 7. The same saved state and time always give the same plan.
import type { Catalog, CatalogActivity, CatalogCourse } from './catalog.ts'
import { dayOf, Mastery, MASTERY } from './mastery.ts'
import { INTERESTS, interestsAt, interestsKnown, type InterestProfile } from './interests.ts'
import type { EngineRecords, EngineState, PlanItem, PlanOption, PlanRecord, Track } from './records.ts'
import type { SkillGraph, SkillNode } from './skill-graph.ts'
import { rankStrengths, STRENGTH_LABELS } from './strengths.ts'

/** The numbers of the specification. Change docs/adaptive/model.md first. */
export const PLAN = {
  days: 7,
  /** A day, unless the learner says otherwise. */
  minutes: 25,
  /** Credit beyond this is forgotten, so a neglected track does not take over whole days. */
  maxCredit: 3,
  /** After this many activities in one plan, a skill is taken as learned in the days that follow. */
  visits: 2,
  stretchReach: 0.5,
  /** How far below grade a subject outside the baseline may start. */
  newSubjectGrades: 2,
  offer: 3,
  /** An activity may run over the day by up to this share of its length. */
  overrun: 0.5,
} as const

const DAY = 86_400_000
const TRACKS: readonly Track[] = ['baseline', 'stretch', 'exploration']

/** Shares of the activities, by how much of the required baseline is secure (0 to 1). */
export function sharesFor(secured: number): Record<Track, number> {
  if (secured < 0.5) return { baseline: 0.7, stretch: 0.18, exploration: 0.12 }
  const t = Math.max(0, Math.min(1, (secured - 0.8) / 0.2))
  return { baseline: 0.6 - 0.35 * t, stretch: 0.25 + 0.3 * t, exploration: 0.15 + 0.05 * t }
}

const keyOf = (course: string, activity: string) => `${course}.${activity}`

interface Offered {
  course: CatalogCourse
  activity: CatalogActivity
  key: string
}

export interface PlanOptions {
  /** Time the learner has today. Kept for the rest of the day. */
  minutes?: number
  /** Ids of items to swap for something else today. */
  swap?: readonly string[]
  days?: number
}

export class Planner {
  readonly #graph: SkillGraph
  readonly #catalog: Catalog
  readonly #bySkill = new Map<string, Offered[]>()
  readonly #byKey = new Map<string, Offered>()

  constructor(graph: SkillGraph, catalog: Catalog) {
    this.#graph = graph
    this.#catalog = catalog
    for (const course of catalog.courses)
      for (const activity of course.activities) {
        const offered = { course, activity, key: keyOf(course.id, activity.id) }
        this.#byKey.set(offered.key, offered)
        for (const skill of activity.skills) {
          if (!graph.has(skill)) continue
          const list = this.#bySkill.get(skill)
          if (list) list.push(offered)
          else this.#bySkill.set(skill, [offered])
        }
      }
  }

  /** The baseline skills of the learner's grade and below. Without a grade, all of them. */
  required(records: Partial<EngineRecords>): SkillNode[] {
    const grade = records.start?.grade ?? 12
    return this.#graph.skills.filter((skill) => skill.baseline && skill.grade <= grade)
  }

  /** Share of the required baseline that is secure, from 0 to 1. */
  secured(state: EngineState, time: number, mastery = new Mastery(this.#graph, state)): number {
    const required = this.required(state.records)
    if (!required.length) return 1
    return required.filter(({ id }) => mastery.isSecure(id, time)).length / required.length
  }

  /**
   * Builds the plan for today and the days after. On the same day it keeps what is done and what still makes
   * sense, and fills the time that is left. Later days are a forecast.
   */
  plan(
    state: EngineState,
    time: number,
    options: PlanOptions = {},
    mastery = new Mastery(this.#graph, state),
  ): PlanRecord {
    return new Draft(
      this.#graph,
      this.#catalog,
      this.#bySkill,
      this.#byKey,
      this,
      state,
      time,
      mastery,
    ).build(options)
  }

  /**
   * Marks what was finished in the plan, and settles which track is due next. A placement has no course.
   */
  finish(
    state: EngineState,
    course: string | undefined,
    activity: string,
    time: number,
    mastery = new Mastery(this.#graph, state),
  ): Partial<EngineRecords> {
    const { plan } = state.records
    const finished = {
      ...state.records.finished,
      ...(course && { [keyOf(course, activity)]: time }),
    }
    const matches = (entry: { course?: string; activity?: string }) =>
      entry.course === course && entry.activity === activity
    const item = plan?.items.find((entry) => !entry.done && (matches(entry) || entry.offer?.some(matches)))
    if (!plan || !item) return { finished }
    const credit = { ...plan.credit }
    if (item.kind !== 'check') {
      const shares = sharesFor(this.secured(state, time, mastery))
      for (const track of TRACKS) credit[track] += shares[track]
      credit[item.kind]--
      for (const track of TRACKS)
        credit[track] = Math.max(-PLAN.maxCredit, Math.min(PLAN.maxCredit, credit[track]))
    }
    const option = item.offer?.find(matches)
    const done: PlanItem = { ...item, ...option, day: dayOf(time), done: true }
    return {
      finished,
      plan: { ...plan, credit, items: plan.items.map((entry) => (entry === item ? done : entry)) },
    }
  }
}

/** One plan being made. */
class Draft {
  readonly #graph: SkillGraph
  readonly #catalog: Catalog
  readonly #bySkill: ReadonlyMap<string, readonly Offered[]>
  readonly #byKey: ReadonlyMap<string, Offered>
  readonly #records: Partial<EngineRecords>
  readonly #time: number
  readonly #mastery: Mastery
  readonly #grade: number | undefined
  readonly #required: readonly SkillNode[]
  readonly #shares: Record<Track, number>
  readonly #names: ReadonlyMap<string, string>
  /** Activities in this plan, and how often each skill is in it. */
  readonly #used = new Set<string>()
  readonly #visits = new Map<string, number>()
  /** Skills and activities the learner swapped away today. */
  #skipped = new Set<string>()
  /** Skills of the day being filled. */
  #today = new Set<string>()
  #now: number
  #strong: { dimension: keyof typeof STRENGTH_LABELS; score: number; sure: boolean }[] | undefined

  constructor(
    graph: SkillGraph,
    catalog: Catalog,
    bySkill: ReadonlyMap<string, readonly Offered[]>,
    byKey: ReadonlyMap<string, Offered>,
    planner: Planner,
    state: EngineState,
    time: number,
    mastery: Mastery,
  ) {
    this.#graph = graph
    this.#catalog = catalog
    this.#bySkill = bySkill
    this.#byKey = byKey
    this.#records = state.records
    this.#time = time
    this.#now = time
    this.#mastery = mastery
    this.#grade = state.records.start?.grade
    this.#required = planner.required(state.records)
    this.#shares = sharesFor(planner.secured(state, time, mastery))
    this.#names = new Map(catalog.subjects.map(({ id, name }) => [id, name]))
  }

  build({ minutes, swap = [], days = PLAN.days }: PlanOptions): PlanRecord {
    const today = dayOf(this.#time)
    const before = this.#records.plan
    const same = before?.day === today ? before : undefined
    const usual = this.#records.start?.minutes ?? PLAN.minutes
    const budget = minutes ?? same?.minutes ?? usual
    const swapped = same?.items.filter(({ id, done }) => !done && swap.includes(id)) ?? []
    const skipped = [
      ...(same?.skipped ?? []),
      ...swapped.flatMap(({ skill, course, activity, subject, offer }) => [
        ...(skill ? [skill] : []),
        ...(course && activity ? [keyOf(course, activity)] : []),
        ...(!course && subject ? [subject] : []),
        ...(offer ?? []).map((option) => keyOf(option.course, option.activity)),
      ]),
    ]
    this.#skipped = new Set(skipped)
    const credit = { ...(before?.credit ?? { baseline: 0, stretch: 0, exploration: 0 }) }
    const saved = { ...credit }

    const done = same?.items.filter((item) => item.done && item.day === today) ?? []
    const items: PlanItem[] = []
    for (let i = 0; i < days; i++) {
      this.#now = this.#time + i * DAY
      this.#today = new Set()
      const kept = i ? [] : this.#keep(same, today, swapped, done, budget)
      items.push(...this.#fill(today + i, kept, i ? usual : budget, credit))
      if (i === 0) this.#skipped = new Set()
    }
    return { created: this.#time, day: today, minutes: budget, credit: saved, skipped, items }
  }

  /** What stays of today's plan: everything done, and open items that still make sense and fit. */
  #keep(
    same: PlanRecord | undefined,
    today: number,
    swapped: readonly PlanItem[],
    done: readonly PlanItem[],
    budget: number,
  ): PlanItem[] {
    const kept = [...done]
    let used = done.reduce((sum, item) => sum + item.minutes, 0)
    for (const item of same?.items ?? []) {
      if (item.done || item.day !== today || swapped.includes(item) || !this.#stillFits(item)) continue
      if (kept.length && !fits(item.minutes, budget - used)) continue
      kept.push(item)
      used += item.minutes
    }
    return kept
  }

  #stillFits({ kind, skill, course, activity, subject, offer }: PlanItem): boolean {
    if (kind === 'check') return this.#unchecked().some(({ id }) => id === subject)
    if (offer?.some((option) => !this.#byKey.has(keyOf(option.course, option.activity)))) return false
    if (!this.#byKey.has(keyOf(course ?? '', activity ?? ''))) return false
    if (kind === 'exploration') return true
    if (!skill || !this.#graph.has(skill)) return false
    if (kind === 'stretch') return !this.#mastery.isSecure(skill, this.#now)
    return this.#mastery.state(skill, this.#now) === 'needs-review' || this.#isOpen(this.#graph.get(skill))
  }

  #fill(day: number, kept: readonly PlanItem[], budget: number, credit: Record<Track, number>): PlanItem[] {
    const items: PlanItem[] = []
    let left = budget
    const add = (item: PlanItem) => {
      items.push(item)
      left -= item.minutes
      if (item.skill) {
        this.#today.add(item.skill)
        if (!item.done) this.#visits.set(item.skill, (this.#visits.get(item.skill) ?? 0) + 1)
      }
      if (item.course && item.activity) this.#used.add(keyOf(item.course, item.activity))
      for (const option of item.offer ?? []) this.#used.add(keyOf(option.course, option.activity))
      if (item.kind === 'check') this.#checked.add(item.subject!)
      else if (!item.done) {
        for (const track of TRACKS) credit[track] += this.#shares[track]
        credit[item.kind]--
      }
    }
    kept.forEach(add)
    if (!items.some(({ kind }) => kind === 'check')) {
      const check = this.#check(day)
      if (check && (!items.length || fits(check.minutes, left))) add(check)
    }
    // A track with nothing to offer today gives its turn away.
    const open = new Set(TRACKS)
    while (open.size) {
      const track = this.#nextTrack(credit, open)
      const item = this.#pick(track, day)
      if (!item) open.delete(track)
      else if (items.length && !fits(item.minutes, left)) break
      else add(item)
    }
    return items
  }

  /** The track with the most credit, once this activity has been shared out. */
  #nextTrack(credit: Readonly<Record<Track, number>>, open: ReadonlySet<Track>): Track {
    const due = (track: Track) => credit[track] + this.#shares[track]
    return TRACKS.filter((track) => open.has(track)).reduce((a, b) => (due(b) > due(a) ? b : a))
  }

  #pick(track: Track, day: number): PlanItem | undefined {
    if (track === 'exploration') return this.#explore(day)
    const found = track === 'baseline' ? this.#baseline() : this.#stretch()
    if (!found) return undefined
    const { skill, reason } = found
    const { course, activity } = this.#activityFor(skill.id)!
    return {
      ...entry(course, activity, day),
      kind: track,
      skill: skill.id,
      reason,
      done: false,
    }
  }

  // --- Checks ---

  readonly #checked = new Set<string>()

  /** Subjects with a placement the learner has not taken. */
  #unchecked() {
    const results = this.#records.placement?.results ?? {}
    return this.#catalog.subjects.filter(
      ({ id, placement }) => placement && !results[id] && !this.#checked.has(id),
    )
  }

  /** One a day. Not on a day when a placement was already taken. */
  #check(day: number): PlanItem | undefined {
    const results = Object.values(this.#records.placement?.results ?? {})
    if (results.some(({ time }) => dayOf(time) === day)) return undefined
    if (this.#catalog.subjects.some(({ id }) => this.#skipped.has(id))) return undefined
    const subject = this.#unchecked()[0]
    if (!subject) return undefined
    return {
      id: `${day}.check.${subject.id}`,
      day,
      kind: 'check',
      type: 'placement',
      subject: subject.id,
      activity: subject.placement!.id,
      minutes: subject.placement!.minutes,
      reason: `This finds where to start in ${subject.name}.`,
      done: false,
    }
  }

  // --- Baseline ---

  #baseline(): { skill: SkillNode; reason: string } | undefined {
    const required = new Set(this.#required.map(({ id }) => id))
    const due = this.#mastery
      .dueForReview(this.#now)
      .find((skill) => required.has(skill.id) && !this.#visits.has(skill.id) && this.#available(skill))
    if (due) return { skill: due, reason: 'A quick review keeps this fresh.' }
    // Lowest grade first. Within a grade, turns between subjects, then the skill closest to done.
    const subjects = new Map<string, number>()
    for (const id of this.#today) {
      const subject = subjectOf(id)
      subjects.set(subject, (subjects.get(subject) ?? 0) + 1)
    }
    const turns = (skill: SkillNode) => subjects.get(subjectOf(skill.id)) ?? 0
    const near = new Map<string, number>()
    const nearness = (skill: SkillNode) => {
      let value = near.get(skill.id)
      if (value === undefined)
        near.set(skill.id, (value = this.#mastery.confidence(skill.id, MASTERY.proficient, this.#now)))
      return value
    }
    const skill = this.#required
      .filter((candidate) => this.#available(candidate) && this.#isOpen(candidate))
      .sort((a, b) => a.grade - b.grade || turns(a) - turns(b) || nearness(b) - nearness(a))[0]
    return skill && { skill, reason: this.#baselineReason(skill, nearness(skill)) }
  }

  #baselineReason(skill: SkillNode, nearness: number): string {
    if (nearness >= 0.5 && this.#mastery.get(skill.id).attempts) return 'You are close to this one.'
    const next = this.#graph.unlocks(skill.id)[0]
    if (next && this.#grade !== undefined && skill.grade < this.#grade)
      return `This helps with a later skill: ${next.name}.`
    return `This is the next step in ${this.#nameOf(subjectOf(skill.id))}.`
  }

  /** Not secure, and ready to be learned. */
  #isOpen(skill: SkillNode): boolean {
    return (
      !this.#isDone(skill.id) &&
      skill.prerequisites.every((id) => this.#isDone(id) || !this.#bySkill.has(id))
    )
  }

  /** Secure, or expected to be by then. A prerequisite nothing teaches yet must not block what follows. */
  #isDone(id: string): boolean {
    const planned = (this.#visits.get(id) ?? 0) >= PLAN.visits && !this.#today.has(id)
    return planned || this.#mastery.isSecure(id, this.#now)
  }

  /** There is something to do for it today that the plan does not have yet. */
  #available({ id }: SkillNode): boolean {
    return !this.#today.has(id) && !this.#skipped.has(id) && !!this.#activityFor(id)
  }

  /** The next activity of a skill: a new one in course order, or else the one done longest ago. */
  #activityFor(skill: string): Offered | undefined {
    const free = (this.#bySkill.get(skill) ?? []).filter(
      ({ key }) => !this.#used.has(key) && !this.#skipped.has(key),
    )
    const finished = ({ key }: Offered) => this.#records.finished?.[key] ?? 0
    return free.reduce<Offered | undefined>(
      (best, option) => (!best || finished(option) < finished(best) ? option : best),
      undefined,
    )
  }

  // --- Stretch ---

  #strengths() {
    const dismissed = this.#records.dismissedStrengths ?? []
    return (this.#strong ??= rankStrengths(this.#graph, this.#mastery.all(), this.#grade)
      .filter(({ dimension }) => !dismissed.includes(dimension))
      .slice(0, 2)
      .map(({ dimension, score, status }) => ({ dimension, score, sure: status === 'strength' })))
  }

  #stretch(): { skill: SkillNode; reason: string } | undefined {
    const top = this.#strengths()
    const value = ({ aptitudes }: SkillNode) =>
      top.reduce((sum, { dimension, score }) => sum + (aptitudes[dimension] ?? 0) * (1 + score), 0)
    const above = ({ id }: SkillNode) => this.#graph.difficulty(id) - this.#mastery.get(id).ability
    const grade = this.#grade ?? 0
    const available = this.#graph.skills.filter((skill) => this.#available(skill))
    const reachable = available.filter(
      (skill) =>
        !this.#isDone(skill.id) &&
        (skill.baseline
          ? this.#grade === undefined || skill.grade > grade
          : skill.grade >= grade - PLAN.newSubjectGrades) &&
        above(skill) < PLAN.stretchReach,
    )
    const pool = reachable.length ? reachable : available.filter((skill) => Math.abs(above(skill)) < 1)
    if (!pool.length) return undefined
    const skill = pool.reduce((a, b) => (value(b) > value(a) + 1e-9 ? b : a))
    const strength = top.find(({ dimension, sure }) => sure && (skill.aptitudes[dimension] ?? 0) >= 0.3)
    const reason = strength
      ? `You are strong in ${STRENGTH_LABELS[strength.dimension]}, so this goes further.`
      : this.#grade !== undefined && skill.grade > this.#grade
        ? 'This goes beyond your grade.'
        : 'This is a bit harder. See how far you get.'
    return { skill, reason }
  }

  // --- Exploration ---

  /** Three subjects, led by those the app knows least about. A trade is always one of them. */
  #explore(day: number): PlanItem | undefined {
    const known = new Map<string, number>()
    for (const { skill, information } of this.#mastery.all())
      known.set(subjectOf(skill), (known.get(subjectOf(skill)) ?? 0) + information)
    const options = this.#catalog.subjects
      .flatMap(({ id }) => {
        const first = this.#firstIn(id)
        return first ? [{ subject: id, ...first, evidence: known.get(id) ?? 0 }] : []
      })
      .sort((a, b) => a.evidence - b.evidence || mix(day, a.subject) - mix(day, b.subject))
    const trade = options.find(({ course }) => course.trade)
    const offered = [...(trade ? [trade] : []), ...options.filter((option) => option !== trade)].slice(
      0,
      PLAN.offer,
    )
    if (!offered.length) return undefined
    const { interests } = this.#records
    const liked = interestsAt(interests, this.#now)
    const match = ({ course }: Offered) => {
      const profile: InterestProfile =
        course.interests ?? this.#catalog.subjects.find(({ id }) => id === course.subject)?.interests ?? {}
      return INTERESTS.reduce((sum, type) => sum + (profile[type] ?? 0) * liked[type], 0)
    }
    const best = offered.reduce((a, b) => (match(b) > match(a) ? b : a))
    const suited = interestsKnown(interests) && match(best) > 0
    const first = suited ? best : offered[0]!
    return {
      ...entry(first.course, first.activity, day),
      kind: 'exploration',
      reason: suited ? 'This fits what you like to do.' : 'This is something new to try.',
      offer: offered.map(({ course, activity }): PlanOption => ({
        course: course.id,
        activity: activity.id,
        subject: course.subject,
        type: activity.type,
        minutes: activity.minutes,
      })),
      done: false,
    }
  }

  /** The first activity not done yet in the course of a subject that fits the learner best. */
  #firstIn(subject: string): Offered | undefined {
    let best: { offered: Offered; gap: number } | undefined
    for (const course of this.#catalog.courses) {
      if (course.subject !== subject) continue
      const activity = course.activities.find(({ id, skills }) => {
        const key = keyOf(course.id, id)
        const free = !this.#records.finished?.[key] && !this.#used.has(key) && !this.#skipped.has(key)
        return free && skills.some((skill) => this.#graph.has(skill) && !this.#isDone(skill))
      })
      if (!activity) continue
      const skill = activity.skills.find((id) => this.#graph.has(id))!
      // Something new should go well, so it sits about one logit below the learner.
      const gap = Math.abs(this.#mastery.get(skill).ability - this.#graph.difficulty(skill) - 1)
      if (!best || gap < best.gap)
        best = { offered: { course, activity, key: keyOf(course.id, activity.id) }, gap }
    }
    return best?.offered
  }

  #nameOf(subject: string): string {
    return this.#names.get(subject) ?? subject
  }
}

const subjectOf = (skill: string) => skill.slice(0, skill.indexOf('.'))
const fits = (minutes: number, left: number) => left > 0 && minutes * (1 - PLAN.overrun) <= left

const entry = (course: CatalogCourse, { id, type, minutes }: CatalogActivity, day: number) => ({
  id: `${day}.${course.id}.${id}`,
  day,
  type,
  course: course.id,
  activity: id,
  subject: course.subject,
  minutes,
})

/** A fixed shuffle that changes from day to day, so equal choices take turns. */
function mix(day: number, text: string): number {
  let hash = 2166136261 ^ day
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return (hash ^ (hash >>> 15)) >>> 0
}
