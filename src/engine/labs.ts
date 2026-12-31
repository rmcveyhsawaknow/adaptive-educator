// Which lab to do next, and the way back after one that did not go well. See docs/adaptive/model.md, section 16.
// It only orders and explains. Every lab stays open.
import type { Catalog, CatalogCourse } from './catalog.ts'
import type { LearningEvent } from './events.ts'
import { INTERESTS, interestsAt, interestsKnown, type InterestProfile } from './interests.ts'
import { dayOf, Mastery } from './mastery.ts'
import { mix, PLAN, type Offered, type Planner } from './plan.ts'
import type { EngineState, PlanOption } from './records.ts'
import { FAMILIES, ROUTE_LABELS, Routes, type PathwayFamily } from './routes.ts'
import { domainOf, type Dimension, type SkillGraph, type SkillNode } from './skill-graph.ts'
import { rankStrengths, STRENGTH_LABELS } from './strengths.ts'

/** The numbers of the specification. Change docs/adaptive/model.md first. */
export const LABS = {
  /** How many labs are suggested at once, and how many steps a way back has. */
  count: 3,
  /** The main skill of a suggested lab is less than this above the learner, in logits, and the others than twice this. */
  reach: 0.5,
  /** The same for a lab that goes further after one that was passed. No two grades are further apart than this. */
  further: 1.25,
  /** It is not more than this below them either. */
  below: 1.5,
  /** Labs this close together, in logits, are equally near. Then the order of the catalog decides. */
  near: 0.25,
  /** How many lab paths the Path page shows (section 17). */
  paths: 6,
} as const

/** How one lab went so far, by "course.lab". */
export interface LabTry {
  /** When it was last finished. */
  time: number
  /** Passed at least once. */
  passed: boolean
}
export type LabTries = ReadonlyMap<string, LabTry>

/** An activity with the reason for it, which the learner reads. */
export interface LabStep extends PlanOption {
  reason: string
}

export interface WayBack {
  /** What to do before the next try, in order. Empty when it is time to try again. */
  steps: LabStep[]
  /** How many activities that help were finished since the last try. */
  done: number
}

/** A theme with one lab for each route. The cards of the content index have it. */
export interface LabPathProfile {
  id: string
  /** The labs are "course.lab". */
  routes: Record<PathwayFamily, { pathway: string; labs: readonly string[] }>
}

/** The lab of one route in a lab path. */
export interface LabStop extends PlanOption {
  route: PathwayFamily
  /** The pathway that goes on from here. */
  pathway: string
  tried: boolean
  passed: boolean
  /** The safety activity to do before it, while its safety skills are not shown. */
  first?: LabStep
  /** The lesson of its course that explains it best. */
  lesson?: LabStep
}

export interface LabPath<P extends LabPathProfile = LabPathProfile> {
  path: P
  /** One for each route. */
  stops: LabStop[]
}

/** The course that a free choice was made from, and one for each other subject that was on screen with it. */
export function offeredBeside(
  course: string,
  shown: readonly Pick<CatalogCourse, 'id' | 'subject'>[],
): Extract<LearningEvent, { verb: 'chose' }>['offered'] {
  const subject = shown.find(({ id }) => id === course)?.subject
  const others = new Map<string, string>()
  for (const entry of shown)
    if (entry.subject !== subject && !others.has(entry.subject)) others.set(entry.subject, entry.id)
  return [course, ...others.values()]
}

export class LabGuide {
  readonly #graph: SkillGraph
  readonly #catalog: Catalog
  readonly #planner: Planner
  readonly #state: EngineState
  readonly #time: number
  /** Decides between equals, so that there is something else to see on another day. */
  readonly #day: number
  readonly #tries: LabTries
  readonly #mastery: Mastery
  readonly #labs: readonly Offered[]
  readonly #strong: ReadonlyMap<Dimension, number>
  readonly #subjects: ReadonlySet<string>
  readonly #routes: Routes

  constructor(
    graph: SkillGraph,
    catalog: Catalog,
    planner: Planner,
    state: EngineState,
    time: number,
    tries: LabTries,
  ) {
    this.#graph = graph
    this.#catalog = catalog
    this.#planner = planner
    this.#state = state
    this.#time = time
    this.#day = dayOf(time)
    this.#tries = tries
    this.#mastery = new Mastery(graph, state)
    this.#routes = new Routes(catalog.pathways, state.records, time)
    this.#labs = catalog.courses.flatMap(({ id, activities }) =>
      activities.flatMap((activity) =>
        activity.type === 'lab' ? (planner.find(id, activity.id) ?? []) : [],
      ),
    )
    const dismissed = state.records.dismissedStrengths ?? []
    this.#strong = new Map(
      rankStrengths(graph, this.#mastery.all(), state.records.start?.grade)
        .filter(({ dimension, status }) => status === 'strength' && !dismissed.includes(dimension))
        .map(({ dimension, score }) => [dimension, score]),
    )
    this.#subjects = new Set(
      [...this.#mastery.all()].filter(({ attempts }) => attempts).map(({ skill }) => skill.split('.')[0]!),
    )
  }

  /** Labs to open now: what follows from the last one, what suits the learner, and something from a trade. */
  start(count: number = LABS.count): LabStep[] {
    const picks = new Picks(count)
    const last = [...this.#tries]
      .filter(([, { passed }]) => passed)
      .sort(([, a], [, b]) => b.time - a.time)[0]
    if (last) picks.add(this.next(last[0], 1)[0])
    const best = this.#best()
    const trade = best.find(({ course }) => course.trade)
    const lead = trade ? undefined : this.#wayToTrade()
    const other = best.find((lab) => !picks.hasSubjectOf(lab))
    if (other) picks.add(this.#suited(other))
    if (trade && !picks.hasSubjectOf(trade)) picks.add(this.#suited(trade))
    else if (lead) picks.add(lead)
    // Different subjects first, so that three labs are three different things to try.
    for (const lab of best) if (!picks.hasSubjectOf(lab)) picks.add(this.#suited(lab))
    for (const lab of best) picks.add(this.#suited(lab))
    return picks.steps
  }

  /** After a lab that went well: one that goes further, one that uses the same skill elsewhere, one from the same field. */
  next(key: string, count: number = LABS.count): LabStep[] {
    const from = this.#find(key)
    if (!from) return []
    const own = from.activity.skills.filter((id) => this.#graph.has(id))
    const picks = new Picks(count, key)
    const open = this.#open()
    const level = this.#graph.difficulty(from.skill)
    const above = new Set(own.flatMap((id) => this.#graph.unlocks(id).map((skill) => skill.id)))
    const domains = new Set(own.map(domainOf))

    const builds = ({ activity }: Offered) => activity.skills.find((id) => above.has(id))
    const harder = ({ skill }: Offered) =>
      domains.has(domainOf(skill)) && this.#graph.difficulty(skill) > level
    const onward = this.#openWithin(LABS.further)
    const further = this.#nearest(onward.filter(builds)) ?? this.#nearest(onward.filter(harder))
    if (further)
      picks.add(this.#step(further, `This goes further: ${this.#name(builds(further) ?? further.skill)}.`))

    const shared = ({ activity }: Offered) => activity.skills.find((id) => own.includes(id))
    const again = this.#nearest(open.filter((lab) => shared(lab) && !picks.has(lab)))
    if (again)
      picks.add(this.#step(again, `This uses the same skill in a new way: ${this.#name(shared(again)!)}.`))

    const fieldOf = ({ course }: Offered) => course.fields?.find((id) => from.course.fields?.includes(id))
    const beside = this.#best().find(
      (lab) => fieldOf(lab) && lab.course.subject !== from.course.subject && !picks.hasSubjectOf(lab),
    )
    const field = beside && this.#catalog.fields?.find(({ id }) => id === fieldOf(beside))
    if (field) picks.add(this.#step(beside, `This belongs to the same field: ${field.title}.`))

    for (const lab of this.#best()) if (!picks.hasSubjectOf(lab)) picks.add(this.#suited(lab))
    return picks.steps
  }

  /**
   * After a lab that did not go well: missing safety, one basic it builds on, the lesson about it, and an easier lab.
   * What was finished since the last try counts, so the way gets shorter and ends.
   */
  wayBack(key: string): WayBack {
    const lab = this.#find(key)
    const since = this.#tries.get(key)?.time
    if (!lab || since === undefined) return { steps: [], done: 0 }
    const finished = this.#state.records.finished ?? {}
    const isDone = (offered: Offered) => (finished[offered.key] ?? 0) > since
    const own = lab.activity.skills.filter((id) => this.#graph.has(id))
    const beneath = new Set(
      own.flatMap((id) => this.#graph.prerequisites(id, true).map((skill) => skill.id)),
    )
    const lessons = this.#lessonsFor(lab, own)
    // The safety that a lesson of the way asks for is a part of the way too.
    const nothing = new Mastery(this.#graph, { mastery: [], records: {} })
    const safeties = new Set(
      lessons.flatMap(({ offered }) =>
        this.#planner.missingSafety(offered, nothing, this.#time).map(({ id }) => id),
      ),
    )
    const helps = ({ key: other, activity }: Offered) =>
      other !== key && activity.skills.some((id) => own.includes(id) || beneath.has(id) || safeties.has(id))
    const done = Object.keys(finished).filter((other) => {
      const offered = this.#find(other)
      return offered && helps(offered) && isDone(offered)
    }).length
    const left = LABS.count - done
    if (left <= 0) return { steps: [], done }

    const picks = new Picks(LABS.count, key)
    const teach = (skill: SkillNode | undefined, reason: string) => {
      const offered = skill && this.#toLearn(skill.id, (other) => !isDone(other) && !picks.has(other))
      if (offered) picks.add(this.#step(offered, reason, skill.id))
    }
    const waiting = lessons.filter(({ offered }) => !isDone(offered))
    const lesson = waiting.find(({ offered }) => this.#isSafe(offered))
    // When every lesson still waits for safety, that safety is the way to the lesson.
    const needsSafety = [lab, ...(lesson ? [] : waiting.slice(0, 1).map(({ offered }) => offered))]
    const safety = needsSafety
      .flatMap((offered) => this.#planner.missingSafety(offered, this.#mastery, this.#time))
      .find(({ id }) => this.#toLearn(id, (other) => !isDone(other)))
    teach(safety, `Safety comes first: ${safety?.name}.`)
    const basic = this.#gap([...beneath])
    if (basic && basic !== safety) teach(basic, `The lab builds on this: ${basic.name}.`)
    if (lesson)
      picks.add(
        this.#step(lesson.offered, `This lesson is about: ${this.#name(lesson.skill)}.`, lesson.skill),
      )
    const smaller = this.#nearest(
      this.#open().filter(
        (other) =>
          !picks.has(other) &&
          !isDone(other) &&
          this.#graph.difficulty(other.skill) < this.#graph.difficulty(lab.skill) &&
          other.activity.skills.some((id) => beneath.has(id) || own.includes(id)),
      ),
    )
    if (smaller) picks.add(this.#step(smaller, `A smaller lab on the way: ${this.#name(smaller.skill)}.`))
    return { steps: picks.steps.slice(0, left), done }
  }

  /**
   * Themes to try, each with one lab of every route at the learner's level. What was started comes first and what
   * was answered last. Leaves out a theme with a route that is still far above the learner.
   */
  paths<P extends LabPathProfile>(cards: readonly P[], count: number = LABS.paths): LabPath<P>[] {
    const answers = this.#state.records.routes ?? {}
    return cards
      .flatMap((path) => {
        const found = this.path(path)
        if (!found?.inReach) return []
        const { stops } = found
        const worth = stops.reduce((sum, { course, activity }) => {
          const { strength, interest } = this.#appeal(this.#planner.find(course, activity)!)
          return sum + (strength?.value ?? 0) + Math.max(0, interest)
        }, 0)
        const turn = answers[path.id] ? 2 : stops.some(({ tried }) => tried) ? 0 : 1
        return [{ path, stops, worth, turn }]
      })
      .sort(
        (a, b) =>
          a.turn - b.turn || b.worth - a.worth || mix(this.#day, a.path.id) - mix(this.#day, b.path.id),
      )
      .slice(0, count)
      .map(({ path, stops }) => ({ path, stops }))
  }

  /** One lab path, also when it is far above the learner. Undefined when a route has no lab. */
  path<P extends LabPathProfile>(path: P): (LabPath<P> & { inReach: boolean }) | undefined {
    const stops: LabStop[] = []
    let inReach = true
    for (const route of FAMILIES) {
      const { pathway, labs } = path.routes[route]
      const own = labs.flatMap((key) => this.#find(key) ?? [])
      const near = own.filter((lab) => this.#above(lab.skill) < LABS.further)
      const latest = own
        .filter(({ key }) => this.#tries.has(key))
        .sort((a, b) => this.#tries.get(b.key)!.time - this.#tries.get(a.key)!.time)[0]
      const lab = latest ?? this.#nearest(near) ?? own[0]
      if (!lab) return undefined
      if (!latest && !near.length) inReach = false
      const { reason: _, ...step } = this.#step(lab, '')
      const tried = this.#tries.get(lab.key)
      const first = tried ? undefined : this.#safetyFor(lab)
      const lesson = this.#lessonsFor(
        lab,
        lab.activity.skills.filter((id) => this.#graph.has(id)),
      )[0]
      stops.push({
        ...step,
        route,
        pathway,
        tried: !!tried,
        passed: !!tried?.passed,
        ...(first && { first }),
        ...(lesson && {
          lesson: this.#step(lesson.offered, `It explains: ${this.#name(lesson.skill)}.`, lesson.skill),
        }),
      })
    }
    return { path, stops, inReach }
  }

  /** What to do before a lab whose safety skills are not shown yet: a lab before a lesson, new before known. */
  #safetyFor(lab: Offered): LabStep | undefined {
    const finished = this.#state.records.finished ?? {}
    const order = ({ key, activity }: Offered) =>
      (finished[key] ? 2 : 0) + (activity.type === 'lab' ? 0 : 1)
    for (const need of this.#planner.missingSafety(lab, this.#mastery, this.#time)) {
      const lead = this.#planner
        .teaching(need.id)
        .filter(
          (other) =>
            other.key !== lab.key &&
            other.skill === need.id &&
            other.activity.type !== 'assessment' &&
            this.#isSafe(other),
        )
        .sort((a, b) => order(a) - order(b) || (finished[a.key] ?? 0) - (finished[b.key] ?? 0))[0]
      if (lead) return this.#step(lead, `Safety comes first: ${need.name}.`, need.id)
    }
    return undefined
  }

  /** Labs that were tried and never passed, the latest first. */
  unfinished(): string[] {
    return [...this.#tries]
      .filter(([key, { passed }]) => !passed && this.#find(key))
      .sort(([, a], [, b]) => b.time - a.time)
      .map(([key]) => key)
  }

  // --- What fits ---

  #find(key: string): Offered | undefined {
    // Neither id holds a dot.
    const [course = '', activity = ''] = key.split('.')
    return this.#planner.find(course, activity)
  }

  /** Logits above the learner's estimate. */
  #above(skill: string): number {
    return this.#graph.difficulty(skill) - this.#mastery.get(skill).ability
  }

  #isInReach({ skill, activity }: Offered, reach: number = LABS.reach): boolean {
    return (
      this.#above(skill) < reach &&
      this.#above(skill) > -LABS.below &&
      activity.skills.every((id) => !this.#graph.has(id) || this.#above(id) < 2 * reach)
    )
  }

  #isSafe(offered: Offered): boolean {
    return !this.#planner.missingSafety(offered, this.#mastery, this.#time).length
  }

  /** Not tried yet, in reach and safe to start. A lab that did not go well has its own way back. */
  #open(): readonly Offered[] {
    return (this.#ready ??= this.#openWithin(LABS.reach))
  }
  #ready: readonly Offered[] | undefined

  #openWithin(reach: number): Offered[] {
    return this.#labs.filter(
      (lab) => !this.#tries.has(lab.key) && this.#isInReach(lab, reach) && this.#isSafe(lab),
    )
  }

  /** The one closest to the learner's own level. */
  #nearest(labs: readonly Offered[]): Offered | undefined {
    const distance = ({ skill }: Offered) => Math.round(Math.abs(this.#above(skill)) / LABS.near)
    return labs.length ? labs.reduce((a, b) => (distance(b) < distance(a) ? b : a)) : undefined
  }

  /** How much a lab uses each strength of the learner, and how much they like such work or its route. */
  #appeal({ course, activity, skill }: Offered) {
    const skills = activity.skills.filter((id) => this.#graph.has(id))
    let strength: { dimension: Dimension; value: number } | undefined
    for (const [dimension, score] of this.#strong) {
      const weight =
        skills.reduce((sum, id) => sum + (this.#graph.get(id).aptitudes[dimension] ?? 0), 0) / skills.length
      const value = weight * score
      if (weight >= PLAN.showsStrength && value > (strength?.value ?? 0)) strength = { dimension, value }
    }
    const { interests } = this.#state.records
    const liked = interestsAt(interests, this.#time)
    const profile: InterestProfile =
      course.interests ?? this.#catalog.subjects.find(({ id }) => id === course.subject)?.interests ?? {}
    const interest = interestsKnown(interests)
      ? INTERESTS.reduce((sum, type) => sum + (profile[type] ?? 0) * liked[type], 0)
      : 0
    const lean = this.#routes.ofActivity(course, skill)
    return { strength, interest, lean }
  }

  #worth(lab: Offered): number {
    const { strength, interest, lean } = this.#appeal(lab)
    return (strength?.value ?? 0) + Math.max(0, interest) + (lean?.size ?? 0)
  }

  /** What suits the learner best comes first, then what is nearest to their level. */
  #best(): readonly Offered[] {
    return (this.#ranked ??= this.#open()
      .map((lab) => {
        return {
          lab,
          value: this.#worth(lab),
          distance: Math.round(Math.abs(this.#above(lab.skill)) / LABS.near),
        }
      })
      .sort(
        (a, b) =>
          b.value - a.value ||
          a.distance - b.distance ||
          mix(this.#day, a.lab.key) - mix(this.#day, b.lab.key),
      )
      .map(({ lab }) => lab))
  }
  #ranked: readonly Offered[] | undefined

  /** Trade labs wait until safety is shown, so the lab that teaches it is offered in their place. */
  #wayToTrade(): LabStep | undefined {
    for (const lab of this.#labs) {
      if (!lab.course.trade || this.#tries.has(lab.key) || !this.#isInReach(lab)) continue
      for (const need of this.#planner.missingSafety(lab, this.#mastery, this.#time)) {
        const first = this.#planner
          .teaching(need.id)
          .find(
            (other) => other.activity.type === 'lab' && !this.#tries.has(other.key) && this.#isSafe(other),
          )
        if (first)
          return this.#step(first, `Safety comes first. This leads to: ${this.#name(lab.skill)}.`, need.id)
      }
    }
    return undefined
  }

  // --- The way back ---

  /** The first thing beneath the lab that the learner more likely than not would still miss. */
  #gap(beneath: readonly string[]): SkillNode | undefined {
    const isMissing = (id: string) => this.#above(id) > 0 && this.#planner.teaches(id)
    const missing = this.#graph.skills.filter(
      ({ id, prerequisites }) => beneath.includes(id) && isMissing(id) && !prerequisites.some(isMissing),
    )
    return missing.length
      ? missing.reduce((a, b) => (this.#above(b.id) < this.#above(a.id) ? b : a))
      : undefined
  }

  /** An activity mainly about a skill: a lesson before a lab, and a new one before one the learner knows. */
  #toLearn(skill: string, isOpen: (offered: Offered) => boolean): Offered | undefined {
    const finished = this.#state.records.finished ?? {}
    const order = ({ key, activity }: Offered) =>
      (activity.type === 'lesson' ? 0 : 2) + (finished[key] ? 1 : 0)
    return this.#planner
      .teaching(skill)
      .filter(
        (offered) =>
          offered.skill === skill &&
          offered.activity.type !== 'assessment' &&
          !this.#tries.has(offered.key) &&
          isOpen(offered) &&
          this.#isSafe(offered),
      )
      .sort((a, b) => order(a) - order(b))[0]
  }

  /** The lessons of the same course about what the lab asks for. The least sure skill comes first. */
  #lessonsFor(lab: Offered, own: readonly string[]): { offered: Offered; skill: string }[] {
    const weakest = [...own].sort((a, b) => this.#above(b) - this.#above(a))
    const { activities } = lab.course
    const at = activities.findIndex(({ id }) => id === lab.activity.id)
    // The nearest lesson before the lab prepares it best.
    const lessons = [...activities.slice(0, at).reverse(), ...activities.slice(at + 1)]
      .filter(({ type }) => type === 'lesson')
      .flatMap(({ id }) => this.#planner.find(lab.course.id, id) ?? [])
    return weakest.flatMap((skill) => {
      const about = lessons.filter(({ activity }) => activity.skills.includes(skill))
      const main = about.filter((lesson) => lesson.skill === skill)
      return [...main, ...about.filter((lesson) => lesson.skill !== skill)].map((offered) => ({
        offered,
        skill,
      }))
    })
  }

  // --- Words ---

  #name(skill: string): string {
    return this.#graph.get(skill).name
  }

  #suited(lab: Offered): LabStep {
    const { strength, interest, lean } = this.#appeal(lab)
    return this.#step(
      lab,
      lean && lean.size > (strength?.value ?? 0)
        ? `This is on the ${ROUTE_LABELS[lean.route]} route, and you want more of that.`
        : strength
          ? `You are strong in ${STRENGTH_LABELS[strength.dimension]}, and this lab uses it.`
          : interest > 0
            ? 'This fits what you like to do.'
            : this.#subjects.has(lab.course.subject)
              ? 'This is close to where you are now.'
              : 'This is something new to try.',
    )
  }

  #step({ course, activity, skill: main }: Offered, reason: string, skill = main): LabStep {
    const { id, type, minutes } = activity
    return { course: course.id, activity: id, subject: course.subject, type, skill, minutes, reason }
  }
}

/** Suggestions so far, each activity once. */
class Picks {
  readonly steps: LabStep[] = []
  readonly #count: number
  readonly #without: string | undefined

  constructor(count: number, without?: string) {
    this.#count = count
    this.#without = without
  }

  add(step: LabStep | undefined): void {
    if (!step || this.steps.length >= this.#count) return
    const key = `${step.course}.${step.activity}`
    if (key !== this.#without && !this.#keys().includes(key)) this.steps.push(step)
  }

  has({ key }: Offered): boolean {
    return key === this.#without || this.#keys().includes(key)
  }

  hasSubjectOf({ course }: Offered): boolean {
    return this.steps.some(({ subject }) => subject === course.subject)
  }

  #keys = () => this.steps.map(({ course, activity }) => `${course}.${activity}`)
}
