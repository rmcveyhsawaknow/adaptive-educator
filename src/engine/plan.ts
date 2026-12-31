// The learning plan: the baseline first, more of what the learner is strong in, and something new.
// See docs/adaptive/model.md, section 7. The same saved state and time always give the same plan.
import type { Catalog, CatalogActivity, CatalogCourse, CatalogField } from './catalog.ts'
import { dayOf, Mastery, MASTERY } from './mastery.ts'
import { INTERESTS, interestsAt, interestsKnown, type InterestProfile } from './interests.ts'
import { isFollowed } from './pathways.ts'
import type { EngineRecords, EngineState, PlanItem, PlanOption, PlanRecord, Track } from './records.ts'
import { isAfterSchool, type SkillGraph, type SkillNode } from './skill-graph.ts'
import { leansOf, ROUTE_LABELS, Routes, type Lean, type PathwayFamily } from './routes.ts'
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
  /** Core work further below the learner's grade than this waits, as long as they likely have the skill. */
  nearGrades: 2,
  offer: 3,
  /** An activity may run over the day by up to this share of its length. */
  overrun: 0.5,
  /** A skill shows a strength when that strength has at least this weight in it. */
  showsStrength: 0.3,
  /** Added to the value of stretch work for a path the learner follows, or a field or industry they chose. */
  followed: 1,
  /** Skills here come before everything that builds on them. */
  safetyDomain: 'practical.safety',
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

/** An activity of a course, as the engine finds it by what it teaches. */
export interface Offered {
  course: CatalogCourse
  activity: CatalogActivity
  key: string
  /** The first of its skills that is in the graph. */
  skill: string
}

export interface PlanOptions {
  /** Time the learner has today. Kept for the rest of the day. */
  minutes?: number
  /** Ids of items to swap for something else today. */
  swap?: readonly string[]
  /** One activity more than planned, however long it is. */
  more?: boolean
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
        const main = activity.skills.find((id) => graph.has(id))
        if (!main) continue
        const offered = { course, activity, key: keyOf(course.id, activity.id), skill: main }
        this.#byKey.set(offered.key, offered)
        for (const skill of activity.skills) {
          if (!graph.has(skill)) continue
          const list = this.#bySkill.get(skill)
          if (list) list.push(offered)
          else this.#bySkill.set(skill, [offered])
        }
      }
  }

  /** Undefined for an activity that is not in the catalog, or teaches nothing in the graph. */
  find(course: string, activity: string): Offered | undefined {
    return this.#byKey.get(keyOf(course, activity))
  }

  /** Everything that teaches a skill, in the order of the catalog. */
  teaching(skill: string): readonly Offered[] {
    return this.#bySkill.get(skill) ?? []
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
    const item = plan?.items.find((entry) => !entry.done && optionOf(entry, course, activity))
    if (!plan || !item) return { finished }
    const shares = sharesFor(this.secured(state, time, mastery))
    return { finished, plan: settle(plan, item, optionOf(item, course, activity)!, time, shares) }
  }

  /**
   * The learner wants an earlier plan back. Takes its items, but keeps what was finished since and the shares
   * that are owed.
   */
  restore(state: EngineState, earlier: PlanRecord): PlanRecord {
    const { plan, finished } = state.records
    const { items } = settleFinished(earlier, finished, sharesFor(0))
    const mastery = new Mastery(this.#graph, state)
    const time = plan?.created ?? earlier.created
    // What the learner has shown about safety may have changed since the earlier plan.
    const safe = (option: Option) => {
      const offered = this.#byKey.get(keyOf(option.course ?? '', option.activity))
      return !offered || !this.missingSafety(offered, mastery, time).length
    }
    return {
      ...earlier,
      items: items.filter(
        (item) =>
          item.done ||
          (isStillWanted(item, state.records, time) && [item, ...(item.offer ?? [])].every(safe)),
      ),
      credit: plan?.credit ?? earlier.credit,
    }
  }

  /**
   * The next activities toward some skills, such as those of a pathway. Each starts from what the learner is
   * ready for, so an earlier skill or a safety skill can come first.
   */
  towards(state: EngineState, skills: readonly string[], time: number, count: number): Step[] {
    return new Draft(
      this.#graph,
      this.#catalog,
      this.#bySkill,
      this.#byKey,
      this,
      state,
      time,
      new Mastery(this.#graph, state),
    ).towards(skills, count)
  }

  /** Whether to offer the check of a subject now. One that starts after grade 12 waits until the learner is ready. */
  offersCheck(
    state: EngineState,
    subject: string,
    time: number,
    mastery = new Mastery(this.#graph, state),
  ): boolean {
    return new Draft(
      this.#graph,
      this.#catalog,
      this.#bySkill,
      this.#byKey,
      this,
      state,
      time,
      mastery,
    ).isForLearner(subject)
  }

  /** The fields and industries the learner chose, with their skills and everything those build on. */
  chosenFields(records: Partial<EngineRecords>): ChosenField[] {
    return (this.#catalog.fields ?? [])
      .filter(({ id }) => isChosen(records, id))
      .map((field) => {
        let needed = this.#needed.get(field.id)
        if (!needed) {
          const own = field.skills.filter((id) => this.#graph.has(id))
          const below = own.flatMap((id) => this.#graph.prerequisites(id, true).map((skill) => skill.id))
          this.#needed.set(field.id, (needed = { own: new Set(own), all: new Set([...own, ...below]) }))
        }
        return { ...field, ...needed }
      })
  }
  readonly #needed = new Map<string, Pick<ChosenField, 'own' | 'all'>>()

  readonly #safety = new Map<string, readonly SkillNode[]>()

  /** Every safety skill beneath a skill, the first to learn first. */
  #safetyBelow(id: string): readonly SkillNode[] {
    let below = this.#safety.get(id)
    if (!below)
      this.#safety.set(
        id,
        (below = this.#graph.prerequisites(id, true).filter((skill) => isSafety(skill.id))),
      )
    return below
  }

  /** The safety skills beneath anything in the activity that the learner has not shown yet. */
  missingSafety(offered: Offered, mastery: Mastery, time: number): SkillNode[] {
    let needs = this.#needs.get(offered)
    if (!needs) this.#needs.set(offered, (needs = this.#safetyFor(offered)))
    return needs.filter(({ id }) => !mastery.isShown(id, time))
  }
  /** Asked for every activity many times a plan, and the same for all learners. */
  readonly #needs = new Map<Offered, readonly SkillNode[]>()

  #safetyFor({ activity: { skills } }: Offered): SkillNode[] {
    const needs = new Set<SkillNode>()
    for (const id of skills) {
      if (!this.#graph.has(id)) continue
      for (const need of this.#safetyBelow(id)) {
        // A safety lesson may teach two safety skills that build on each other. A tool lesson may not.
        if (!isSafety(id) || !skills.includes(need.id)) needs.add(need)
      }
    }
    return [...needs]
  }

  /** Whether the learner has a skill: secure, and for safety also shown in their own answers. */
  hasSkill(id: string, mastery: Mastery, time: number): boolean {
    return isSafety(id) ? mastery.isShown(id, time) : mastery.isSecure(id, time)
  }

  /** Whether some activity has it as its main skill, and every safety skill that activity needs can be learned. */
  teaches(id: string): boolean {
    return !!this.#bySkill.get(id)?.some(
      ({ skill, activity }) =>
        skill === id &&
        activity.skills
          .filter((each) => this.#graph.has(each))
          .flatMap((each) => this.#safetyBelow(each))
          .every((need) => this.#bySkill.get(need.id)?.some((entry) => entry.skill === need.id)),
    )
  }
}

interface ChosenField extends CatalogField {
  own: ReadonlySet<string>
  /** Also what its own skills build on. */
  all: ReadonlySet<string>
}

const isChosen = (records: Partial<EngineRecords>, id: string) =>
  records.fields?.[id]?.choice === 'followed'

/** Not chosen for a path, a field or a route that the learner has let go of since. */
const isStillWanted = (
  { path, field, route }: Pick<PlanItem, 'path' | 'field' | 'route'>,
  records: Partial<EngineRecords>,
  time: number,
) =>
  (!path || isFollowed(records.pathways?.[path])) &&
  (!field || isChosen(records, field)) &&
  (!route || leansOf(records.routes, time)[route] > 0)

/** An activity on the way to a skill. */
export interface Step extends PlanOption {
  /** The skill it leads to. */
  towards: string
}

type Option = Pick<PlanOption, 'activity'> & Partial<PlanOption>

/** The option of an item that is this activity, or undefined. */
const optionOf = (item: PlanItem, course: string | undefined, activity: string): Option | undefined =>
  [item, ...(item.offer ?? [])].find((entry) => entry.course === course && entry.activity === activity)

/** Ticks an item off, and pays for it from its track. */
function settle(
  plan: PlanRecord,
  item: PlanItem,
  { course, activity, subject, type, skill, minutes }: Option,
  time: number,
  shares: Record<Track, number>,
): PlanRecord {
  const credit = { ...plan.credit }
  if (item.kind !== 'check') {
    for (const track of TRACKS) credit[track] += shares[track]
    credit[item.kind]--
    for (const track of TRACKS)
      credit[track] = Math.max(-PLAN.maxCredit, Math.min(PLAN.maxCredit, credit[track]))
  }
  const done: PlanItem = {
    ...item,
    activity,
    ...(course && { course }),
    ...(subject && { subject }),
    ...(type && { type }),
    ...(skill && { skill }),
    ...(minutes !== undefined && { minutes }),
    day: dayOf(time),
    done: true,
  }
  return { ...plan, credit, items: plan.items.map((entry) => (entry === item ? done : entry)) }
}

/** Ticks off what was finished after the plan was made, in case it was saved over a newer one. */
function settleFinished(
  plan: PlanRecord,
  finished: Readonly<Record<string, number>> = {},
  shares: Record<Track, number>,
): PlanRecord {
  const at = ({ course = '', activity }: Option) => finished[keyOf(course, activity)] ?? 0
  let settled = plan
  for (const item of plan.items) {
    if (item.done) continue
    const option = [item, ...(item.offer ?? [])].find((entry) => at(entry) > plan.created)
    if (option) settled = settle(settled, item, option, at(option), shares)
  }
  return settled
}

/** What a track works on next, and why. */
interface Found {
  skill: SkillNode
  path?: string
  field?: string
  route?: PathwayFamily
  reason: string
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
  readonly #planner: Planner
  readonly #grade: number | undefined
  readonly #required: readonly SkillNode[]
  readonly #shares: Record<Track, number>
  readonly #names: ReadonlyMap<string, string>
  readonly #fields: readonly ChosenField[]
  readonly #routes: Routes
  /** Activities in this plan, and how often each skill is in it. */
  readonly #used = new Set<string>()
  readonly #visits = new Map<string, number>()
  /** Skills and activities the learner swapped away today. */
  #skipped = new Set<string>()
  /** Subjects with a placement that has no result yet. A check in the forecast has not shown anything. */
  readonly #waiting: ReadonlySet<string>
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
    this.#planner = planner
    this.#grade = state.records.start?.grade
    this.#required = planner.required(state.records)
    this.#shares = sharesFor(planner.secured(state, time, mastery))
    this.#waiting = new Set(this.#unchecked().map(({ id }) => id))
    this.#fields = planner.chosenFields(state.records)
    this.#routes = new Routes(catalog, state.records, time)
    this.#names = new Map(catalog.subjects.map(({ id, name }) => [id, name]))
  }

  build({ minutes, swap = [], more = false, days = PLAN.days }: PlanOptions): PlanRecord {
    const today = dayOf(this.#time)
    const saved = this.#records.plan
    const before = saved && settleFinished(saved, this.#records.finished, this.#shares)
    const same = before?.day === today ? before : undefined
    const usual = this.#records.start?.minutes ?? PLAN.minutes
    let budget = minutes ?? same?.minutes ?? usual
    const swapped = same?.items.filter(({ id, done }) => !done && swap.includes(id)) ?? []
    const skipped = [
      ...(same?.skipped ?? []),
      ...swapped.flatMap(({ kind, skill, course, activity, subject, offer }) => [
        ...(skill ? [skill] : []),
        ...(course && activity ? [keyOf(course, activity)] : []),
        ...(kind === 'check' ? [`check.${subject}`] : []),
        // Another lesson of the same course would not be a change.
        ...(offer ?? []).map((option) => option.course),
      ]),
    ]
    this.#skipped = new Set(skipped)
    const credit = { ...(before?.credit ?? { baseline: 0, stretch: 0, exploration: 0 }) }
    const owed = { ...credit }

    // Also what was finished today from yesterday's plan.
    const done = before?.items.filter((item) => item.done && item.day === today) ?? []
    const planned = same?.items.filter((item) => item.day === today) ?? []
    // Once everything is done the day is over, unless the learner asks for more.
    const over = planned.length > 0 && planned.every((item) => item.done) && !more && minutes === undefined
    const items: PlanItem[] = []
    for (let i = 0; i < days; i++) {
      this.#now = this.#time + i * DAY
      this.#today = new Set()
      const kept = i ? [] : this.#keep(same, today, swapped, done, budget)
      if (i) {
        items.push(...this.#fill(today + i, kept, usual, credit))
        continue
      }
      const filled = this.#fill(today, kept, over ? 0 : budget, credit, more)
      items.push(...filled)
      if (more) budget = Math.max(budget, sumOf(filled))
      this.#skipped = new Set()
    }
    return { created: this.#time, day: today, minutes: budget, credit: owed, skipped, items }
  }

  towards(skills: readonly string[], count: number): Step[] {
    const steps = this.#stepsTo(skills, count, false)
    // Everything there is may be far below grade. The learner chose this path, so show that instead of nothing.
    return steps.length ? steps : this.#stepsTo(skills, count, true)
  }

  #stepsTo(skills: readonly string[], count: number, heldToo: boolean): Step[] {
    const steps: Step[] = []
    const skip = (id: string) => this.#isDone(id) || (!heldToo && this.#isAssumed(id))
    for (const id of skills) {
      if (steps.length === count) break
      if (!this.#graph.has(id) || skip(id)) continue
      for (const skill of [...this.#graph.prerequisites(id, true), this.#graph.get(id)]) {
        const way = !skip(skill.id) && this.#isOpen(skill) && this.#wayTo(skill)
        if (!way) continue
        const { course, activity, key } = this.#activityFor(way.id)!
        steps.push({ ...optionFor(course, activity, way.id), towards: id })
        this.#today.add(way.id)
        this.#used.add(key)
        break
      }
    }
    return steps
  }

  // --- Safety ---

  #isSafe(offered: Offered): boolean {
    return this.#planner.missingSafety(offered, this.#mastery, this.#now).length === 0
  }

  /** The missing safety skill to learn first for an activity. Undefined when nothing teaches one now. */
  #leadFor(offered: Offered): SkillNode | undefined {
    return this.#planner
      .missingSafety(offered, this.#mastery, this.#now)
      .find((need) => this.#available(need))
  }

  /** The skill to work on for this one: itself, or the safety skill that has to come first. */
  #wayTo(skill: SkillNode): SkillNode | undefined {
    if (this.#available(skill)) return skill
    if (this.#today.has(skill.id) || this.#skipped.has(skill.id)) return undefined
    for (const blocked of this.#activitiesFor(skill.id, false)) {
      const lead = this.#leadFor(blocked)
      if (lead) return lead
    }
    return undefined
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
    let used = sumOf(done)
    for (const item of same?.items ?? []) {
      if (item.done || item.day !== today || swapped.includes(item) || !this.#stillFits(item)) continue
      if (kept.length && !fits(item.minutes, budget - used)) continue
      kept.push(item)
      used += item.minutes
    }
    return kept
  }

  #stillFits(item: PlanItem): boolean {
    const { kind, skill, course, activity, subject, offer } = item
    if (kind === 'check')
      return !this.#placedOn(dayOf(this.#now)) && this.#unchecked().some(({ id }) => id === subject)
    const usable = (option: { course?: string | undefined; activity: string }) => {
      const offered = this.#byKey.get(keyOf(option.course ?? '', option.activity))
      return !!offered && this.#isSafe(offered)
    }
    if (!usable({ course, activity }) || offer?.some((option) => !usable(option))) return false
    if (!isStillWanted(item, this.#records, this.#time)) return false
    if (kind === 'exploration') return true
    if (!skill || !this.#graph.has(skill)) return false
    if (kind === 'stretch') {
      const { aptitudes } = this.#graph.get(skill)
      const dismissed = this.#records.dismissedStrengths ?? []
      return (
        !this.#isDone(skill) &&
        !dismissed.some((dimension) => (aptitudes[dimension] ?? 0) >= PLAN.showsStrength)
      )
    }
    if (!isSafety(skill) && !this.#required.some(({ id }) => id === skill)) return false
    if (this.#mastery.state(skill, this.#now) === 'needs-review') return true
    return !this.#isHeld(skill) && this.#isOpen(this.#graph.get(skill))
  }

  #fill(
    day: number,
    kept: readonly PlanItem[],
    budget: number,
    credit: Record<Track, number>,
    more = false,
  ): PlanItem[] {
    const items: PlanItem[] = []
    let left = budget
    const add = (item: PlanItem) => {
      items.push(item)
      left -= item.minutes
      if (item.skill) {
        this.#today.add(item.skill)
        for (const { skill } of item.offer ?? []) this.#today.add(skill)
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
    if (left > 0 && !items.some(({ kind }) => kind === 'check')) {
      const check = this.#check(day)
      if (check && (!items.length || fits(check.minutes, left))) add(check)
    }
    // A track with nothing to offer today, or nothing short enough, gives its turn away. It keeps its credit.
    const open = new Set(TRACKS)
    let extra = more
    while (open.size && (left > 0 || extra)) {
      const track = this.#nextTrack(credit, open)
      const item = this.#pick(track, day)
      if (item && (!items.length || extra || fits(item.minutes, left))) {
        add(item)
        extra = false
      } else open.delete(track)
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
    const found: Found | undefined = track === 'baseline' ? this.#baseline() : this.#stretch()
    if (!found) return undefined
    const { skill, path, field, route, reason } = found
    const { course, activity } = this.#activityFor(skill.id)!
    return {
      ...entry(course, activity, day),
      kind: track,
      skill: skill.id,
      ...(path && { path }),
      ...(field && { field }),
      ...(route && { route }),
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
      ({ id, placement }) => placement && !results[id] && !this.#checked.has(id) && this.isForLearner(id),
    )
  }

  /** A subject that only starts after grade 12 is checked once the learner is ready for some of it. */
  isForLearner(subject: string): boolean {
    const skills = this.#graph.skills.filter(({ id }) => subjectOf(id) === subject)
    return !skills.length || skills.some((skill) => !isAfterSchool(skill) || this.#isInReach(skill))
  }

  #placedOn(day: number): boolean {
    const results = Object.values(this.#records.placement?.results ?? {})
    return results.some(({ time }) => dayOf(time) === day)
  }

  /** One a day. Not on a day when a placement was already taken. */
  #check(day: number): PlanItem | undefined {
    if (this.#placedOn(day)) return undefined
    if (this.#catalog.subjects.some(({ id }) => this.#skipped.has(`check.${id}`))) return undefined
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

  #baseline(): Found | undefined {
    const required = new Set(this.#required.map(({ id }) => id))
    const due = this.#mastery
      .dueForReview(this.#now)
      .find((skill) => required.has(skill.id) && !this.#visits.has(skill.id) && this.#available(skill))
    if (due) return { skill: due, reason: 'A quick review keeps this fresh.' }
    // Lowest grade first, but what the learner likely has comes last. Within a grade, turns between subjects,
    // then what leads to a field they chose, then the skill closest to done.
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
    const likely = ({ id }: SkillNode) => Number(this.#isAssumed(id))
    const skill = this.#required
      .filter(
        (candidate) => !this.#isHeld(candidate.id) && this.#isOpen(candidate) && this.#wayTo(candidate),
      )
      .sort(
        (a, b) =>
          likely(a) - likely(b) ||
          a.grade - b.grade ||
          turns(a) - turns(b) ||
          Number(!!this.#fieldOf(b)) - Number(!!this.#fieldOf(a)) ||
          nearness(b) - nearness(a),
      )[0]
    if (!skill) return undefined
    const way = this.#wayTo(skill)!
    if (way !== skill) return { skill: way, reason: safetyReason(skill) }
    if (nearness(skill) >= 0.5 && this.#mastery.get(skill.id).attempts)
      return { skill, reason: 'You are close to this one.' }
    const field = this.#fieldOf(skill)
    if (field) return { skill, field: field.id, reason: fieldReason(field, skill) }
    return { skill, reason: this.#baselineReason(skill) }
  }

  /** The chosen field that a skill belongs to or leads to. One it belongs to comes first. */
  #fieldOf({ id }: SkillNode): ChosenField | undefined {
    return this.#fields.find(({ own }) => own.has(id)) ?? this.#fields.find(({ all }) => all.has(id))
  }

  #baselineReason(skill: SkillNode): string {
    const next = this.#graph.unlocks(skill.id)[0]
    if (next && this.#grade !== undefined && skill.grade < this.#grade)
      return `This helps with a later skill: ${next.name}.`
    return `This is the next step in ${this.#nameOf(subjectOf(skill.id))}.`
  }

  /** Not secure, and ready to be learned. */
  #isOpen(skill: SkillNode): boolean {
    return (
      !this.#isDone(skill.id) &&
      skill.prerequisites.every(
        (id) => this.#isDone(id) || this.#isAssumed(id) || !this.#planner.teaches(id),
      )
    )
  }

  /** Secure, or expected to be by then. A prerequisite nothing teaches yet must not block what follows. */
  #isDone(id: string): boolean {
    const planned = (this.#visits.get(id) ?? 0) >= PLAN.visits && !this.#today.has(id)
    return planned || this.#planner.hasSkill(id, this.#mastery, this.#now)
  }

  /**
   * Far below grade, and likely known. It does not block what builds on it, and core work gets to it last.
   * While the check of its subject waits, that holds until the learner's answers lower the estimate to where
   * they more likely do not have it. Safety is never assumed.
   */
  #isAssumed(id: string): boolean {
    const { baseline, grade } = this.#graph.get(id)
    if (!baseline || isSafety(id) || this.#grade === undefined) return false
    if (grade >= this.#grade - PLAN.nearGrades) return false
    const confidence = this.#mastery.confidence(id, MASTERY.proficient, this.#time)
    if (!this.#waiting.has(subjectOf(id))) return confidence >= MASTERY.claimConfidence
    const { ability, startAbility } = this.#mastery.get(id)
    return ability >= startAbility || confidence >= 0.5
  }

  /** Assumed, and the check that would show it still waits. Core work stays away from it. */
  #isHeld(id: string): boolean {
    return this.#waiting.has(subjectOf(id)) && this.#isAssumed(id)
  }

  /** How far the skill is above the learner, in logits. */
  #above(id: string): number {
    return this.#graph.difficulty(id) - this.#mastery.get(id).ability
  }

  /**
   * Work after grade 12 is offered once the learner more likely than not has what it builds on. Nothing keeps
   * them from opening it before that.
   */
  #isInReach(skill: SkillNode): boolean {
    if (!isAfterSchool(skill)) return true
    return (
      this.#above(skill.id) < PLAN.stretchReach &&
      skill.prerequisites.every(
        (id) =>
          this.#isDone(id) ||
          !this.#planner.teaches(id) ||
          this.#mastery.confidence(id, MASTERY.proficient, this.#now) >= 0.5,
      )
    )
  }

  /** There is something to do for it today that the plan does not have yet. */
  #available({ id }: SkillNode): boolean {
    return !this.#today.has(id) && !this.#skipped.has(id) && !!this.#activityFor(id)
  }

  /**
   * The next activity of a skill: a new one in course order, or else the one done longest ago. Activities that
   * are mainly about something else come after the others, and only when the learner is ready for that too.
   */
  #activityFor(id: string): Offered | undefined {
    return this.#activitiesFor(id)[0]
  }

  #activitiesFor(id: string, safely = true): Offered[] {
    const finished = ({ key }: Offered) => this.#records.finished?.[key] ?? 0
    const side = ({ skill }: Offered) => Number(skill !== id)
    // One that waits for a helper would come back every day.
    const helper = ({ activity }: Offered) => Number(!!activity.helper)
    return (this.#bySkill.get(id) ?? [])
      .filter((offered) => {
        const { key, skill } = offered
        if (this.#used.has(key) || this.#skipped.has(key)) return false
        if (safely && !this.#isSafe(offered)) return false
        if (skill === id || this.#isDone(skill)) return true
        if (this.#isHeld(skill)) return false
        return this.#isOpen(this.#graph.get(skill)) && this.#above(skill) < PLAN.stretchReach
      })
      .sort((a, b) => helper(a) - helper(b) || finished(a) - finished(b) || side(a) - side(b))
  }

  // --- Stretch ---

  #strengths() {
    const dismissed = this.#records.dismissedStrengths ?? []
    return (this.#strong ??= rankStrengths(this.#graph, this.#mastery.all(), this.#grade)
      .filter(({ dimension }) => !dismissed.includes(dimension))
      .slice(0, 2)
      .map(({ dimension, score, status }) => ({ dimension, score, sure: status === 'strength' })))
  }

  #stretch(): Found | undefined {
    const top = this.#strengths()
    const value = ({ aptitudes }: SkillNode) =>
      top.reduce((sum, { dimension, score }) => sum + (aptitudes[dimension] ?? 0) * (1 + score), 0)
    const above = ({ id }: SkillNode) => this.#above(id)
    const followed = (this.#catalog.pathways ?? []).filter(({ id }) =>
      isFollowed(this.#records.pathways?.[id]),
    )
    const pathOf = ({ id }: SkillNode) => followed.find(({ skills }) => skills.includes(id))
    const grade = this.#grade ?? 0
    const available = this.#graph.skills.filter((skill) => this.#isInReach(skill) && this.#wayTo(skill))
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
    // A path or field the learner named says more than a lean, so the lean only counts when they offer nothing.
    const isNamed = (skill: SkillNode) => !!(pathOf(skill) || this.#fieldOf(skill))
    const leans = !pool.some(isNamed)
    const leanOf = ({ id }: SkillNode) => (leans ? this.#routes.ofSkill(id) : undefined)
    const worth = (skill: SkillNode) =>
      value(skill) + (isNamed(skill) ? PLAN.followed : (leanOf(skill)?.size ?? 0))
    const skill = pool.reduce((a, b) => (worth(b) > worth(a) + 1e-9 ? b : a))
    const lean = leanOf(skill)
    const way = this.#wayTo(skill)!
    if (way !== skill)
      return { skill: way, reason: safetyReason(skill), ...(lean && { route: lean.route }) }
    const path = pathOf(skill)
    if (path) return { skill, path: path.id, reason: `This is part of a path you follow: ${path.title}.` }
    const field = this.#fieldOf(skill)
    if (field) return { skill, field: field.id, reason: fieldReason(field, skill) }
    if (lean) return { skill, route: lean.route, reason: routeReason(lean) }
    const strength = top.find(
      ({ dimension, sure }) => sure && (skill.aptitudes[dimension] ?? 0) >= PLAN.showsStrength,
    )
    const reason = strength
      ? `You are strong in ${STRENGTH_LABELS[strength.dimension]}, so this goes further.`
      : this.#grade !== undefined && skill.grade > this.#grade
        ? 'This goes beyond your grade.'
        : above(skill) > 0
          ? 'This is a bit harder. See how far you get.'
          : 'This is good practice for you.'
    return { skill, reason }
  }

  // --- Exploration ---

  /** Three subjects, led by those the app knows least about. A trade is always one of them. */
  #explore(day: number): PlanItem | undefined {
    const known = new Map<string, number>()
    for (const { skill, information } of this.#mastery.all())
      known.set(subjectOf(skill), (known.get(subjectOf(skill)) ?? 0) + information)
    const optionsFrom = (tradeOnly: boolean) =>
      this.#catalog.subjects
        .flatMap(({ id }) => {
          const first = this.#firstIn(id, tradeOnly)
          return first ? [{ ...first, evidence: known.get(id) ?? 0 }] : []
        })
        // Two subjects can lead to the same safety lesson.
        .filter(({ key }, i, all) => all.findIndex((other) => other.key === key) === i)
        .sort((a, b) => a.evidence - b.evidence || mix(day, a.course.subject) - mix(day, b.course.subject))
    const offered = optionsFrom(false).slice(0, PLAN.offer)
    const [trade] = optionsFrom(true)
    if (trade && !offered.some(({ course, key }) => course.trade || key === trade.key)) {
      // It takes the place of its own subject, or of the one we know most about.
      const own = offered.findIndex(({ course }) => course.subject === trade.course.subject)
      if (own >= 0) offered[own] = trade
      else offered.splice(PLAN.offer - 1, 1, trade)
    }
    if (!offered.length) return undefined
    const { interests } = this.#records
    const liked = interestsAt(interests, this.#now)
    const match = ({ course }: Offered) => {
      const profile: InterestProfile =
        course.interests ?? this.#catalog.subjects.find(({ id }) => id === course.subject)?.interests ?? {}
      return INTERESTS.reduce((sum, type) => sum + (profile[type] ?? 0) * liked[type], 0)
    }
    const isKnown = interestsKnown(interests)
    const leanOf = ({ course, key, skill }: Offered) => this.#routes.ofActivity(course, skill, key)
    const suits = (option: Offered) => (isKnown ? match(option) : 0) + (leanOf(option)?.size ?? 0)
    const best = offered.reduce((a, b) => (suits(b) > suits(a) ? b : a))
    const suited = suits(best) > 0
    const lean = suited ? leanOf(best) : undefined
    // The stronger of the two is the reason.
    const chosen = lean && (!isKnown || match(best) < lean.size) ? lean : undefined
    const first = suited ? best : offered[0]!
    return {
      ...entry(first.course, first.activity, day),
      kind: 'exploration',
      skill: first.skill,
      ...(chosen && { route: chosen.route }),
      reason: chosen
        ? routeReason(chosen)
        : suited
          ? 'This fits what you like to do.'
          : first.evidence
            ? 'This is a change from your other work.'
            : 'This is something new to try.',
      offer: offered.map(({ course, activity, skill }) => optionFor(course, activity, skill)),
      done: false,
    }
  }

  /**
   * The first activity not done yet in the course of a subject that fits the learner best. Where all that is left
   * needs safety skills first, it is the lesson for those.
   */
  #firstIn(subject: string, tradeOnly: boolean): Offered | undefined {
    let best: { offered: Offered; gap: number } | undefined
    for (const course of this.#catalog.courses) {
      if (course.subject !== subject || (tradeOnly && !course.trade) || this.#skipped.has(course.id))
        continue
      const left = course.activities
        .flatMap(({ id }) => this.#byKey.get(keyOf(course.id, id)) ?? [])
        .filter(
          ({ key, skill, activity }) =>
            // A taste of a subject needs nobody else.
            !activity.helper &&
            !this.#records.finished?.[key] &&
            !this.#used.has(key) &&
            !this.#skipped.has(key) &&
            !this.#today.has(skill) &&
            !this.#isDone(skill) &&
            this.#isInReach(this.#graph.get(skill)),
        )
      let offered = left.find((entry) => this.#isSafe(entry))
      for (let i = 0; !offered && i < left.length; i++) {
        const lead = this.#leadFor(left[i]!)
        if (lead) offered = this.#activityFor(lead.id)
      }
      if (!offered) continue
      // Something new should go well, so it sits about one logit below the learner.
      const { skill } = offered
      const gap = Math.abs(this.#mastery.get(skill).ability - this.#graph.difficulty(skill) - 1)
      if (!best || gap < best.gap) best = { offered, gap }
    }
    return best?.offered
  }

  #nameOf(subject: string): string {
    return this.#names.get(subject) ?? subject
  }
}

const optionFor = (course: CatalogCourse, activity: CatalogActivity, skill: string): PlanOption => ({
  course: course.id,
  activity: activity.id,
  subject: course.subject,
  type: activity.type,
  skill,
  minutes: activity.minutes,
})
const safetyReason = ({ name }: SkillNode) => `Safety comes first. This leads to: ${name}.`
const fieldReason = ({ kind, title, own }: ChosenField, { id }: SkillNode) =>
  `This ${own.has(id) ? 'is part of' : 'leads to'} ${kind === 'field' ? 'a field' : 'an industry'} you chose: ${title}.`
const routeReason = ({ route }: Lean) =>
  `This is on the ${ROUTE_LABELS[route]} route, and you want more of that.`
const IN_SAFETY = `${PLAN.safetyDomain}.`
/** Asked a great many times for each plan, so it does not take the id apart. */
const isSafety = (skill: string) => skill.startsWith(IN_SAFETY)
const sumOf = (items: readonly PlanItem[]) => items.reduce((sum, { minutes }) => sum + minutes, 0)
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
export function mix(day: number, text: string): number {
  let hash = 2166136261 ^ day
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return (hash ^ (hash >>> 15)) >>> 0
}
