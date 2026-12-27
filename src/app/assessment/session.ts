// One run through an assessment: which item is next, what was answered, and what it adds up to.
// No page code. The view in ./view.ts draws it.
import type { Assessment, Item } from '../../schema/content.ts'
import type { NewEvent } from '../storage/event-log.ts'
import { earnedPoints, guessChance, pointsFor, scoreItem, type Response } from './score.ts'

export interface Answer {
  response?: Response
  /** The learner said they have not learned this yet. */
  notLearned?: boolean
  /** How many hints were opened. */
  hints: number
  seconds: number
  readAloud: boolean
}

/** Everything needed to carry on after the page closed. Plain data. */
export interface SessionState {
  assessment: string
  seed: number
  /** Ids of the items shown so far, in order. */
  shown: string[]
  position: number
  answers: Record<string, Answer>
}

export interface Choice {
  /** Undefined when nothing suitable is left. */
  item: Item | undefined
  /** How precisely the ability is known, in logits. */
  standardError: number
}
/** Picks the next item in adaptive delivery. The adaptive engine provides it (#21). */
export type Chooser = (left: readonly Item[], answered: readonly { item: Item; score: number }[]) => Choice

export interface ItemResult {
  item: Item
  answer: Answer
  blank: boolean
  /** From 0 to 1, before hint cost. */
  score: number
  earned: number
}

export interface AssessmentResult {
  items: ItemResult[]
  earned: number
  possible: number
  /** Share of the points, from 0 to 1. */
  score: number
  passed: boolean
  /** Average score per skill, best first. */
  skills: { skill: string; score: number }[]
}

export interface SessionOptions {
  assessment: Assessment
  /** Course id. Left out for placement. */
  course?: string
  /** Decides the order in which options are shown. */
  seed?: number
  /** From `snapshot()`, to carry on. */
  state?: SessionState
  /** Required for adaptive delivery. */
  choose?: Chooser
  /** Whether practical tasks can be done here. Without it they are left out, and never count against anyone. */
  tasks?: boolean
  record?: (...events: NewEvent[]) => void
  /** Milliseconds. Replaced in tests. */
  now?: () => number
}

const noAnswer = (): Answer => ({ hints: 0, seconds: 0, readAloud: false })

export class AssessmentSession {
  readonly assessment: Assessment
  readonly seed: number
  readonly items: readonly Item[]
  /** Whether this carries on from a saved state. */
  readonly resumed: boolean
  readonly #options: SessionOptions
  readonly #shown: Item[]
  readonly #answers: Map<string, Answer>
  readonly #now: () => number
  #position: number
  #begun = false
  #result: AssessmentResult | undefined
  /** When the clock was started, or undefined while it is paused. */
  #since: number | undefined

  constructor(options: SessionOptions) {
    const { assessment, state, tasks = false, now = () => performance.now() } = options
    this.assessment = assessment
    this.#options = options
    this.#now = now
    this.items = assessment.items.filter((item) => tasks || item.type !== 'task')
    if (assessment.delivery.mode === 'adaptive' && !options.choose)
      throw new Error('Adaptive delivery needs a chooser')
    const byId = new Map(this.items.map((item) => [item.id, item]))
    // The content may have changed since the state was saved. Then it is safer to begin again.
    const resumable =
      state?.assessment === assessment.id &&
      state.shown.length > 0 &&
      state.shown.every((id) => byId.has(id))
    if (resumable) {
      this.seed = state.seed
      this.#shown = state.shown.map((id) => byId.get(id)!)
      this.#answers = new Map(Object.entries(structuredClone(state.answers)))
      this.#position = Math.min(state.position, state.shown.length - 1)
    } else {
      this.seed = options.seed ?? crypto.getRandomValues(new Uint32Array(1))[0]
      this.#shown = assessment.delivery.mode === 'fixed' ? [...this.items] : []
      this.#answers = new Map()
      this.#position = 0
      if (this.#adaptive) this.#extend()
    }
    this.resumed = resumable
  }

  get current(): Item {
    return this.#shown[this.#position]
  }

  get answer(): Readonly<Answer> {
    return this.#answers.get(this.current.id) ?? noAnswer()
  }

  /** From 0. */
  get position(): number {
    return this.#position
  }

  /** Undefined in adaptive delivery, where the length depends on the answers. */
  get total(): number | undefined {
    return this.#adaptive ? undefined : this.#shown.length
  }

  get isLast(): boolean {
    return !this.#adaptive && this.#position === this.#shown.length - 1
  }

  /** An adaptive assessment has already used the earlier answers to pick this item. */
  get canGoBack(): boolean {
    return !this.#adaptive && this.#position > 0
  }

  get canGoOn(): boolean {
    return !this.#adaptive || !this.#isBlank(this.current)
  }

  get result(): AssessmentResult | undefined {
    return this.#result
  }

  // --- Answering ---

  respond(response: Response | undefined): void {
    this.#change({ response, notLearned: undefined })
  }

  sayNotLearned(): void {
    this.#change({ response: undefined, notLearned: true })
  }

  /** Opens the next hint. */
  takeHint(): void {
    const hints = Math.min(this.answer.hints + 1, this.current.hints?.length ?? 0)
    this.#change({ hints })
  }

  markReadAloud(): void {
    this.#change({ readAloud: true })
  }

  // --- Moving ---

  /** Goes on. In adaptive delivery this settles the answer, and the assessment may end here. */
  next(): void {
    if (!this.canGoOn || this.#result) return
    this.#tick()
    if (this.#adaptive) {
      this.#record(this.#eventFor(this.current))
      if (this.#extend()) this.#position++
      else this.#finish()
    } else if (!this.isLast) this.#position++
  }

  goTo(position: number): void {
    if (this.#adaptive || this.#result || !this.#shown[position]) return
    this.#tick()
    this.#position = position
  }

  /** Positions with no answer, so the learner can be asked once before handing in. */
  get blanks(): number[] {
    return this.#shown.flatMap((item, position) => (this.#isBlank(item) ? [position] : []))
  }

  /** Scores a fixed assessment. Answers are recorded only now, because until now they could change. */
  handIn(): AssessmentResult {
    if (this.#result) return this.#result
    if (this.#adaptive) throw new Error('An adaptive assessment ends by itself')
    this.#tick()
    this.#record(...this.#shown.map((item) => this.#eventFor(item)))
    return this.#finish()
  }

  // --- Stopping and carrying on ---

  /** The learner starts, or carries on. The clock runs from here. */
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
    if (this.#begun && !this.#result) this.#since ??= this.#now()
  }

  /** The learner leaves before the end. */
  leave(): void {
    if (!this.#begun || this.#result) return
    this.pause()
    this.#record({ verb: 'left', ...this.#place, seconds: this.#seconds })
  }

  snapshot(): SessionState {
    this.#tick()
    return structuredClone({
      assessment: this.assessment.id,
      seed: this.seed,
      shown: this.#shown.map((item) => item.id),
      position: this.#position,
      answers: Object.fromEntries(this.#answers),
    })
  }

  // --- Inside ---

  get #adaptive(): boolean {
    return this.assessment.delivery.mode === 'adaptive'
  }

  get #place() {
    const { course } = this.#options
    const type = course ? ('assessment' as const) : ('placement' as const)
    return { ...(course && { course }), type, activity: this.assessment.id }
  }

  get #seconds(): number {
    return round([...this.#answers.values()].reduce((sum, answer) => sum + answer.seconds, 0))
  }

  #record(...events: NewEvent[]): void {
    this.#options.record?.(...events)
  }

  #isBlank(item: Item): boolean {
    const answer = this.#answers.get(item.id)
    return !answer?.response && !answer?.notLearned
  }

  #change(changes: Partial<Answer>): void {
    if (this.#result) return
    this.#answers.set(this.current.id, { ...this.answer, ...changes })
  }

  /** Adds the time since the last call to the current item. */
  #tick(): void {
    if (this.#since === undefined || this.#result) return
    const now = this.#now()
    this.#change({ seconds: this.answer.seconds + (now - this.#since) / 1000 })
    this.#since = now
  }

  /** Shows one more item. False when the assessment is over. */
  #extend(): boolean {
    const { delivery } = this.assessment
    if (delivery.mode !== 'adaptive') return false
    if (this.#shown.length >= delivery.maxItems) return false
    const left = this.items.filter((item) => !this.#shown.includes(item))
    const answered = this.#shown.map((item) => ({
      item,
      score: scoreItem(item, this.#answers.get(item.id)?.response),
    }))
    const { item, standardError } = this.#options.choose!(left, answered)
    if (!item || (this.#shown.length >= delivery.minItems && standardError <= delivery.standardError)) {
      if (this.#shown.length === 0) throw new Error(`${this.assessment.id} has no item to start with`)
      return false
    }
    this.#shown.push(item)
    return true
  }

  #finish(): AssessmentResult {
    const items = this.#shown.map((item): ItemResult => {
      const answer = this.#answers.get(item.id) ?? noAnswer()
      const score = scoreItem(item, answer.response)
      const earned = earnedPoints(item, score, answer.hints)
      return { item, answer, blank: this.#isBlank(item), score, earned }
    })
    const earned = items.reduce((sum, entry) => sum + entry.earned, 0)
    const possible = items.reduce((sum, entry) => sum + pointsFor(entry.item), 0)
    const score = earned / possible
    const skills = [...new Set(items.flatMap(({ item }) => item.skills))]
      .map((skill) => {
        const scores = items.filter(({ item }) => item.skills.includes(skill)).map((entry) => entry.score)
        return { skill, score: scores.reduce((sum, value) => sum + value, 0) / scores.length }
      })
      .sort((a, b) => b.score - a.score)
    // Rounding must not fail a learner who has exactly the pass score.
    const passed = score >= this.assessment.passScore - 1e-9
    this.#result = { items, earned, possible, score, passed, skills }
    this.#since = undefined
    this.#record({ verb: 'completed', ...this.#place, seconds: this.#seconds, score: Math.min(1, score) })
    return this.#result
  }

  #eventFor(item: Item): NewEvent {
    const answer = this.#answers.get(item.id) ?? noAnswer()
    const about = { ...this.#place, object: item.id, skills: item.skills, seconds: round(answer.seconds) }
    // A blank says nothing about ability, so the engine is told it was passed over.
    if (this.#isBlank(item)) return { verb: 'skipped', ...about }
    return {
      verb: 'answered',
      ...about,
      difficulty: item.difficulty,
      guess: guessChance(item),
      score: scoreItem(item, answer.response),
      hints: answer.hints,
      attempt: 1,
      readAloud: answer.readAloud,
      modality:
        item.type === 'task'
          ? 'hands-on'
          : item.type === 'hotspot'
            ? 'interact'
            : answer.readAloud
              ? 'listen'
              : 'read',
      ...(answer.notLearned && { notLearned: true }),
    }
  }
}

const round = (seconds: number) => Math.round(seconds * 10) / 10
