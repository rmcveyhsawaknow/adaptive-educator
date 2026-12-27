// One sitting of a lesson: which step is open, and how the quick checks went. No page code.
import type { Item, Lesson, LessonStep } from '../../schema/content.ts'
import { fits, isEmpty, scoreItem, type Response } from '../assessment/score.ts'
import { answerEvent } from '../assessment/session.ts'
import type { NewEvent } from '../storage/event-log.ts'

export interface Check {
  response?: Response
  misses: number
  hints: number
  /** Time on the open try, also from an earlier sitting. */
  seconds: number
  /** Right, or explained after the last try. It can be read again but not answered again. */
  settled: boolean
}

export interface LessonState {
  kind: 'lesson'
  step: string
  checks: Record<string, Check>
}

/** After this many misses the answer is explained, and other ways into the idea are offered. */
export const TRIES = 2

export interface LessonOptions {
  lesson: Lesson
  course: string
  state?: LessonState
  record?: (...events: NewEvent[]) => void
  /** Milliseconds. Replaced in tests. */
  now?: () => number
}

const newCheck = (): Check => ({ misses: 0, hints: 0, seconds: 0, settled: false })

export class LessonSession {
  readonly lesson: Lesson
  readonly resumed: boolean
  readonly #options: LessonOptions
  readonly #now: () => number
  readonly #checks: Map<string, Check>
  #position: number
  #sitting = 0
  #since: number | undefined
  #begun = false
  #over = false
  /** Checks that were passed over in this sitting, which is recorded once. */
  readonly #passed = new Set<string>()

  constructor(options: LessonOptions) {
    const { lesson, state, now = () => performance.now() } = options
    this.lesson = lesson
    this.#options = options
    this.#now = now
    const position = lesson.steps.findIndex(({ id }) => id === state?.step)
    // A step that is gone starts the lesson again, but answers that still fit are kept.
    this.resumed = position >= 0
    this.#position = Math.max(0, position)
    this.#checks = new Map()
    for (const step of lesson.steps) {
      const saved = state?.checks[step.id]
      if (step.type !== 'check' || !saved) continue
      const { response, ...rest } = structuredClone(saved)
      if (!response || fits(step.item, response)) this.#checks.set(step.id, { ...rest, response })
    }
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

  /** How the check on the open step stands. */
  get check(): Readonly<Check> {
    return this.#checks.get(this.step.id) ?? newCheck()
  }

  /** Starts, or carries on. The clock runs from here. */
  begin(): void {
    if (this.#begun) return
    this.#begun = true
    if (!this.resumed) this.#record({ verb: 'started', ...this.#place })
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
  }

  /** Goes on. Passing a check without trying it is recorded, and never counts against the learner. */
  next(): void {
    const { step } = this
    this.#tick()
    if (step.type === 'check' && !this.check.settled && this.check.misses === 0) {
      if (!this.#passed.has(step.id))
        this.#record({
          verb: 'skipped',
          ...this.#place,
          object: step.item.id,
          skills: step.item.skills,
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
    this.#change({ hints: Math.min(this.check.hints + 1, this.#item().hints?.length ?? 0) })
  }

  /** Checks the answer. Undefined when there is nothing to check. */
  tryAnswer({ readAloud = false } = {}): { score: number; settled: boolean } | undefined {
    this.#tick()
    const { response, misses, hints, seconds, settled } = this.check
    const item = this.#item()
    if (settled || isEmpty(response)) return undefined
    const answer = { response, hints, seconds, readAloud }
    this.#record(answerEvent(item, answer, this.#place, misses + 1))
    const score = scoreItem(item, response)
    const right = score >= 1 - 1e-9
    const missed = misses + (right ? 0 : 1)
    this.#change({ misses: missed, seconds: 0, settled: right || missed >= TRIES })
    return { score, settled: this.check.settled }
  }

  /** The learner leaves before the end. */
  leave(): void {
    if (this.#over || !this.#begun) return
    this.pause()
    this.#begun = false
    this.#record({ verb: 'left', ...this.#place, seconds: round(this.#sitting) })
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
    })
  }

  get #place() {
    return { course: this.#options.course, type: 'lesson' as const, activity: this.lesson.id }
  }

  #item(): Item {
    const { step } = this
    if (step.type !== 'check') throw new Error(`${step.id} is not a check`)
    return step.item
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
    this.#since = now
  }

  #finish() {
    this.#over = true
    this.#since = undefined
    this.#record({ verb: 'completed', ...this.#place, seconds: round(this.#sitting) })
  }
}

const round = (seconds: number) => Math.round(seconds * 10) / 10
