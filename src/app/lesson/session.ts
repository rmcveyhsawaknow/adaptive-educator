// One sitting of a lesson: which step is open, and how the quick checks went. No page code.
import { COACH, type Coach, type Help, type Run } from '../../engine/coach.ts'
import type { Adaptation } from '../../engine/events.ts'
import type { Item, Lesson, LessonStep, Modality } from '../../schema/content.ts'
import { fits, isEmpty, scoreItem, type Response } from '../assessment/score.ts'
import { answerEvent } from '../assessment/session.ts'
import type { NewEvent } from '../storage/event-log.ts'

export interface Check {
  /** Id of the item shown, once the learner has seen it. It stays the same from then on. */
  item?: string
  response?: Response
  misses: number
  /** Hints on the page. */
  hints: number
  /** How many of them the app opened unasked. */
  given?: number
  /** Time on the open try, also from an earlier sitting. */
  seconds: number
  /** Right, or explained after the last try. It can be read again but not answered again. */
  settled: boolean
  /** Help that stays on offer after a miss. */
  help?: 'example' | 'review'
  /** The skill whose lesson was offered to go back to. */
  review?: string
  /** The question was heard. */
  readAloud?: boolean
}

/** How a task for a helper stands. It holds ids and numbers only: nobody's name, and nothing the learner said or wrote. */
export interface HelperCheck {
  step: string
  /** Ids of what the helper saw or heard. */
  seen: string[]
  tries: number
  /** Time on the open try, also from an earlier sitting. */
  seconds: number
}
export type HelperStep = Extract<LessonStep, { type: 'helper' }>
export type LookFor = HelperStep['lookFor'][number]

export interface LessonState {
  kind: 'lesson'
  step: string
  checks: Record<string, Check>
  /** The task for a helper, once the learner has opened it. */
  helper?: HelperCheck
  /** The learner does not want to be asked about hearing the questions. */
  noOffers?: boolean
  /** The last answers, for the coach. */
  run?: Run
}

/** After this many misses the answer is explained, and other ways into the idea are offered. */
export const TRIES = 2

export interface LessonOptions {
  lesson: Lesson
  course: string
  state?: LessonState
  /** Fits the questions and the help to the learner. Without it every check shows the item the author planned. */
  coach?: Coach<Item>
  record?: (...events: NewEvent[]) => void
  /** Milliseconds. Replaced in tests. */
  now?: () => number
}

/** Steps that show an idea in another form, and the form each one uses. */
const WAYS: Partial<Record<LessonStep['type'], Modality>> = {
  example: 'read',
  widget: 'interact',
  narrated: 'listen',
  image: 'watch',
}

const newCheck = (): Check => ({ misses: 0, hints: 0, seconds: 0, settled: false })

export class LessonSession {
  readonly lesson: Lesson
  readonly resumed: boolean
  noOffers: boolean
  readonly #options: LessonOptions
  readonly #now: () => number
  readonly #checks: Map<string, Check>
  #position: number
  #helper: HelperCheck | undefined
  #sitting = 0
  #since: number | undefined
  #begun = false
  #over = false
  /** Checks that were passed over in this sitting, which is recorded once. */
  readonly #passed = new Set<string>()
  /** Changes made before the clock started. A lesson that never opens records nothing. */
  #early: NewEvent[] = []

  constructor(options: LessonOptions) {
    const { lesson, state, now = () => performance.now() } = options
    this.lesson = lesson
    this.#options = options
    this.#now = now
    this.noOffers = !!state?.noOffers
    const position = lesson.steps.findIndex(({ id }) => id === state?.step)
    // A step that is gone starts the lesson again, but answers that still fit are kept.
    this.resumed = position >= 0
    this.#position = Math.max(0, position)
    this.#checks = new Map()
    for (const step of lesson.steps) {
      const saved = state?.checks[step.id]
      if (step.type !== 'check' || !saved) continue
      const { response, ...rest } = structuredClone(saved)
      const item = itemsOf(step).find(({ id }) => id === (rest.item ?? step.item.id))
      // A question that is gone is replaced by another one, which starts afresh.
      if (item && (!response || fits(item, response))) this.#checks.set(step.id, { ...rest, response })
    }
    const helper = lesson.steps.find((step) => step.type === 'helper')
    if (helper && state?.helper?.step === helper.id) {
      const known = (id: string) => helper.lookFor.some((one) => one.id === id)
      this.#helper = { ...state.helper, seen: state.helper.seen.filter(known) }
    }
    this.#prepare()
  }

  /** The learner is in it now. */
  get open(): boolean {
    return this.#begun && !this.#over
  }

  get position(): number {
    return this.#position
  }

  get step(): LessonStep {
    return this.lesson.steps[this.#position]
  }

  get isLast(): boolean {
    return this.#position === this.lesson.steps.length - 1
  }

  /** The question on the open step, which must be a check. */
  get item(): Item {
    const { step } = this
    if (step.type !== 'check') throw new Error(`${step.id} is not a check`)
    return itemsOf(step).find(({ id }) => id === this.check.item) ?? step.item
  }

  /** Skills to go back to, the most useful first, once enough misses in a row ask for it. */
  get reviewSkills(): string[] {
    const { help, review } = this.check
    if (this.step.type !== 'check' || help !== 'review') return []
    if (review) return [review]
    return this.#options.coach?.prerequisites(this.step.item.skills, Date.now()) ?? []
  }

  /** Positions of the steps that show the idea in another form, the most useful first. */
  get ways(): number[] {
    const { steps } = this.lesson
    const form = this.#options.coach?.form
    const rank = ({ type }: LessonStep) =>
      type === 'example' && this.check.help
        ? 0
        : form && WAYS[type] === (form === 'hands-on' ? 'interact' : form)
          ? 1
          : 2
    return steps
      .flatMap((step, position) => (WAYS[step.type] ? [position] : []))
      .sort((a, b) => rank(steps[a]) - rank(steps[b]) || a - b)
  }

  /** How the check on the open step stands. */
  get check(): Readonly<Check> {
    return this.#checks.get(this.step.id) ?? newCheck()
  }

  /** The open step waits for a helper, whose check finishes the lesson. */
  get waiting(): boolean {
    return this.step.type === 'helper' && !this.#over
  }

  /** How the task for a helper stands. */
  get helper(): Readonly<HelperCheck> | undefined {
    return this.#helper
  }

  /** The helper ticks what they saw or heard. */
  tick(seen: readonly string[]): void {
    if (this.#helper && this.waiting) this.#helper = { ...this.#helper, seen: [...seen] }
  }

  /**
   * The helper is through with the list. Returns what is missing. When that is enough, the lesson is done. Undefined
   * when nothing was ticked, because that is no try yet.
   */
  checkHelper(): { done: boolean; missing: LookFor[] } | undefined {
    const { step } = this
    if (step.type !== 'helper' || !this.waiting || !this.#helper?.seen.length) return undefined
    this.#tick()
    const { seen, tries, seconds } = this.#helper
    const { lookFor, enough = lookFor.length, skills, difficulty } = step
    const missing = lookFor.filter(({ id }) => !seen.includes(id))
    const done = seen.length >= enough && !missing.some(({ must }) => must)
    this.#record({
      verb: 'answered',
      ...this.#place,
      object: step.id,
      skills,
      difficulty,
      guess: 0,
      // Below what the engine counts as right, however few are missing.
      score: done ? 1 : Math.min(0.6, seen.length / lookFor.length),
      hints: 0,
      attempt: tries + 1,
      seconds: round(seconds),
      // The helper sees the task done, so no text stood between the learner and the result.
      readAloud: true,
      modality: 'hands-on',
      helper: true,
    })
    // The next try starts with an empty list, or old ticks would pass for new ones.
    this.#helper = { step: step.id, seen: [], tries: tries + 1, seconds: 0 }
    if (done) this.#finish()
    return { done, missing }
  }

  /** The family says no to the task. The lesson is done without it. Tries that the helper checked before still count. */
  leaveOut(): void {
    if (this.step.type !== 'helper' || !this.step.optional || !this.waiting) return
    this.#tick()
    this.#finish(true)
  }

  /** Starts, or carries on. The clock runs from here. */
  begin(): void {
    if (this.#begun) return
    this.#begun = true
    if (!this.resumed) this.#record({ verb: 'started', ...this.#place })
    for (const event of this.#early) this.#record(event)
    this.#early = []
    this.resume()
  }

  pause(): void {
    this.#tick()
    this.#since = undefined
  }

  resume(): void {
    if (this.#begun && !this.#over) this.#since ??= this.#now()
  }

  goTo(position: number): void {
    if (!this.lesson.steps[position] || this.#over) return
    this.#tick()
    this.#position = position
    this.#prepare()
  }

  /** Goes on. Passing a check without trying it is recorded, and never counts against the learner. */
  next(): void {
    const { step } = this
    if (this.#over || this.waiting) return
    this.#tick()
    if (step.type === 'check' && !this.check.settled && this.check.misses === 0) {
      if (!this.#passed.has(step.id))
        this.#record({
          verb: 'skipped',
          ...this.#place,
          object: this.item.id,
          skills: this.item.skills,
          seconds: round(this.check.seconds),
        })
      this.#passed.add(step.id)
    }
    if (this.isLast) this.#finish()
    else this.goTo(this.#position + 1)
  }

  /** Keeps an answer that was not checked yet, for when the learner comes back. */
  respond(response: Response | undefined): void {
    if (!this.check.settled) this.#change({ response })
  }

  takeHint(): void {
    this.#change({ hints: Math.min(this.check.hints + 1, this.item.hints?.length ?? 0) })
  }

  markReadAloud(): void {
    this.#change({ readAloud: true })
  }

  /** Checks the answer. Undefined when there is nothing to check. */
  tryAnswer(): { score: number; settled: boolean; hint?: string } | undefined {
    this.#tick()
    const { response, misses, hints, given = 0, seconds, settled, readAloud = false } = this.check
    const { item } = this
    if (settled || isEmpty(response)) return undefined
    // A hint the learner did not ask for makes the question easier. It is not a sign that they needed help.
    const asked = { ...item, difficulty: item.difficulty - (given ? COACH.givenHint : 0) }
    const answer = { response, hints: hints - given, seconds, readAloud }
    const event = answerEvent(asked, answer, this.#place, misses + 1)
    this.#record(event)
    const score = scoreItem(item, response)
    const right = score >= 1 - 1e-9
    const missed = misses + (right ? 0 : 1)
    this.#change({ misses: missed, seconds: 0, settled: right || missed >= TRIES })
    if (event.verb === 'answered' && this.#options.coach)
      this.#help(this.#options.coach.observe({ ...event, time: Date.now() }))
    const { check } = this
    const opened = check.hints > hints ? item.hints?.[hints]?.text : undefined
    return { score, settled: check.settled, ...(opened && { hint: opened }) }
  }

  /** The way back to a prerequisite is on the page. Recorded once for each check. */
  offeredReview(skill: string): void {
    if (this.check.review) return
    this.#change({ review: skill })
    this.#adapted('prerequisite', skill)
  }

  /** The learner leaves before the end. */
  leave(): void {
    if (this.#over || !this.#begun) return
    this.pause()
    this.#begun = false
    this.#record({
      verb: 'left',
      ...this.#place,
      seconds: round(this.#sitting),
      ...(this.waiting && { waiting: true as const }),
    })
    this.#sitting = 0
  }

  /** What to save. Undefined once the lesson is done, so it starts at the beginning next time. */
  snapshot(): LessonState | undefined {
    if (this.#over) return undefined
    this.#tick()
    return structuredClone({
      kind: 'lesson',
      step: this.step.id,
      checks: Object.fromEntries(this.#checks),
      ...(this.#helper && { helper: this.#helper }),
      ...(this.noOffers && { noOffers: true }),
      ...(this.#options.coach && { run: this.#options.coach.run }),
    })
  }

  get #place() {
    return { course: this.#options.course, type: 'lesson' as const, activity: this.lesson.id }
  }

  /** Settles which question the open check asks. */
  #prepare() {
    const { step } = this
    const { coach } = this.#options
    if (step.type === 'helper') this.#helper ??= { step: step.id, seen: [], tries: 0, seconds: 0 }
    if (step.type !== 'check' || !coach || step.item.type === 'task' || this.#checks.has(step.id)) return
    const { item, change, hint } = coach.choose(step.item, step.others ?? [])
    this.#change({ item: item.id, ...(hint && { hints: 1, given: 1 }) })
    if (change) this.#adapted(change, item.id)
    if (hint) this.#adapted('hint', item.id)
  }

  /** Puts help within reach after a miss. Where one kind is missing, the kind before it is used. */
  #help(help: Help | undefined) {
    if (!help) return
    const { check, item } = this
    if (help !== 'hint') {
      this.#change({ help })
      const first = this.lesson.steps[this.ways[0]]
      if (first?.type === 'example') {
        if (!check.help) this.#adapted('example', first.id)
        return
      }
    }
    if (check.settled) {
      const { ways } = this
      if (ways.length && ways[0] !== Math.min(...ways)) this.#adapted('form', this.lesson.steps[ways[0]].id)
    }
    if (check.settled || check.hints >= (item.hints?.length ?? 0)) return
    this.takeHint()
    this.#change({ given: (check.given ?? 0) + 1 })
    this.#adapted('hint', item.id)
  }

  #adapted(change: Adaptation, object: string) {
    const event: NewEvent = {
      verb: 'adapted',
      ...this.#place,
      change,
      object,
      skills: this.item.skills,
    }
    if (this.#begun) this.#record(event)
    else this.#early.push(event)
  }

  #record(event: NewEvent) {
    this.#options.record?.(event)
  }

  #change(changes: Partial<Check>) {
    this.#checks.set(this.step.id, { ...this.check, ...changes })
  }

  #tick() {
    if (this.#since === undefined) return
    const now = this.#now()
    const seconds = (now - this.#since) / 1000
    this.#sitting += seconds
    if (this.step.type === 'check' && !this.check.settled)
      this.#change({ seconds: this.check.seconds + seconds })
    if (this.#helper && this.waiting)
      this.#helper = { ...this.#helper, seconds: this.#helper.seconds + seconds }
    this.#since = now
  }

  #finish(leftOut = false) {
    this.#over = true
    this.#since = undefined
    this.#record({
      verb: 'completed',
      ...this.#place,
      seconds: round(this.#sitting),
      ...(leftOut && { leftOut: true as const }),
    })
  }
}

const itemsOf = (step: Extract<LessonStep, { type: 'check' }>) => [step.item, ...(step.others ?? [])]

const round = (seconds: number) => Math.round(seconds * 10) / 10
