// One run through an assessment: which item is next, what was answered, and what it adds up to.
// No page code. The view in ./view.ts draws it.
import type { Assessment, Item } from '../../schema/content.ts'
import type { EventPlace } from '../../engine/events.ts'
import { scoreParts, type PartResult } from '../../engine/parts.ts'
import type { NewEvent } from '../storage/event-log.ts'
import {
  criticalDangers,
  criticalMissed,
  earnedPoints,
  fits,
  guessChance,
  isEmpty,
  pointsFor,
  scoreItem,
  type Response,
  type TaskHazard,
  type TaskStep,
} from './score.ts'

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
  /** The learner does not want to be asked about hearing the questions. */
  noOffers?: boolean
  /** The assessment is over. A finished state is never carried on, so nothing is recorded twice. */
  done: boolean
}

export interface Choice {
  /** Undefined when nothing suitable is left. */
  item: Item | undefined
  /** How precisely the ability is known, in logits. */
  standardError: number
}
export interface Answered {
  item: Item
  /** From 0 to 1, before hint cost. */
  score: number
  answer: Readonly<Answer>
}
/** Picks the next item in adaptive delivery. The adaptive engine provides it (#21). */
export type Chooser = (
  left: readonly Item[],
  answered: readonly Answered[],
  /** Time spent so far, also before a break. */
  seconds: number,
) => Choice

export interface ItemResult extends Answered {
  blank: boolean
  earned: number
}

export interface AssessmentResult {
  items: ItemResult[]
  earned: number
  possible: number
  /** Share of the points, from 0 to 1. */
  score: number
  /**
   * Undefined in adaptive delivery. It aims for a mix of right and wrong answers at every level, so the share
   * says nothing about the learner. The ability estimate does.
   */
  passed: boolean | undefined
  /** Average score per skill, best first. */
  skills: { skill: string; score: number }[]
  /** One for each discipline, when the assessment has several. */
  parts?: PartResult[]
  /** Critical steps that are not right, such as a lock on a breaker. With one of these it is not passed. */
  critical?: TaskStep[]
  /** Critical hazards that stopped the learner, such as sawing without glasses. It is not passed then either. */
  dangers?: TaskHazard[]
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
  noOffers: boolean
  readonly #options: SessionOptions
  readonly #shown: Item[]
  readonly #answers: Map<string, Answer>
  readonly #now: () => number
  #position: number
  #begun = false
  /** Seconds since the learner started or carried on. Events add up, so each one tells only its own part. */
  #sitting = 0
  #result: AssessmentResult | undefined
  /** Items that could not be shown. */
  readonly #broken = new Set<Item>()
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
    if (this.items.length === 0) throw new Error(`${assessment.id} has no items that can be done here`)
    this.seed = options.seed ?? crypto.getRandomValues(new Uint32Array(1))[0]
    this.#shown = this.#adaptive ? [] : [...this.items]
    this.#answers = new Map()
    this.#position = 0
    this.resumed = !!state && this.#restore(state)
    this.noOffers = this.resumed && !!state?.noOffers
    if (state && this.resumed) this.seed = state.seed
    else if (this.#adaptive && !this.#extend())
      throw new Error(`${assessment.id} has no item to start with`)
  }

  /**
   * Takes over a saved state. Items that are gone, or cannot be done here any more, are dropped, and so are
   * answers that no longer fit their item. Every other answer is kept.
   */
  #restore(state: SessionState): boolean {
    if (state.assessment !== this.assessment.id || state.done) return false
    const byId = new Map(this.items.map((item) => [item.id, item]))
    const shown = state.shown.flatMap((id) => byId.get(id) ?? [])
    if (shown.length === 0) return false
    for (const item of shown) {
      const answer = state.answers[item.id]
      if (!answer) continue
      const { response, ...rest } = structuredClone(answer)
      this.#answers.set(item.id, response && fits(item, response) ? { ...rest, response } : rest)
    }
    if (this.#adaptive) {
      // Only the last item may still be open. An earlier answer that was dropped cannot be asked again.
      const settled = shown.filter((item, i) => i === shown.length - 1 || !this.#isBlank(item))
      this.#shown.push(...settled)
      if (!this.#isBlank(settled.at(-1)!) && state.shown.at(-1) !== settled.at(-1)!.id && !this.#extend()) {
        this.#shown.length = 0
        this.#answers.clear()
        return false
      }
      this.#position = this.#shown.length - 1
    } else {
      const position = this.#shown.findIndex((item) => item.id === state.shown[state.position])
      this.#position = position >= 0 ? position : (this.blanks[0] ?? 0)
    }
    return true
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

  /** The learner is in it now. */
  get open(): boolean {
    return this.#begun && !this.#result
  }

  // --- Answering ---

  respond(response: Response | undefined): void {
    this.#change({ response, notLearned: undefined })
  }

  sayNotLearned(): void {
    const { response } = this.answer
    // A danger in a practical task happened, whatever the learner says afterwards.
    const isMarked = response?.type === 'task' && (response.unsafe || response.dangers)
    this.#change({ response: isMarked ? { ...response, passed: [] } : undefined, notLearned: true })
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

  /** Puts another item in place of one that could not be shown. It does not count. Only in adaptive delivery. */
  replace(): void {
    if (!this.#adaptive || this.#result) return
    this.#tick()
    const item = this.#shown.pop()!
    this.#broken.add(item)
    this.#answers.delete(item.id)
    if (!this.#extend()) this.#finish()
  }

  goTo(position: number): void {
    if (this.#adaptive || this.#result || !this.#shown[position]) return
    this.#tick()
    this.#position = position
  }

  /** Positions where something was typed that is not a number. */
  get unread(): number[] {
    return this.blanks.filter((position) => this.#answers.get(this.#shown[position].id)?.response)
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
    this.#record({ verb: 'left', ...this.#place, seconds: round(this.#sitting) })
    this.#sitting = 0
  }

  snapshot(): SessionState {
    this.#tick()
    return structuredClone({
      assessment: this.assessment.id,
      seed: this.seed,
      shown: this.#shown.map((item) => item.id),
      position: this.#position,
      answers: Object.fromEntries(this.#answers),
      ...(this.noOffers && { noOffers: true }),
      done: !!this.#result,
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
    return [...this.#answers.values()].reduce((sum, answer) => sum + answer.seconds, 0)
  }

  #record(...events: NewEvent[]): void {
    this.#options.record?.(...events)
  }

  #isBlank(item: Item): boolean {
    const answer = this.#answers.get(item.id)
    return !answer?.notLearned && isEmpty(answer?.response)
  }

  #change(changes: Partial<Answer>): void {
    if (this.#result) return
    this.#answers.set(this.current.id, { ...this.answer, ...changes })
  }

  /** Adds the time since the last call to the current item. */
  #tick(): void {
    if (this.#since === undefined || this.#result) return
    const now = this.#now()
    const seconds = (now - this.#since) / 1000
    this.#sitting += seconds
    this.#change({ seconds: this.answer.seconds + seconds })
    this.#since = now
  }

  /** Shows one more item. False when the assessment is over. */
  #extend(): boolean {
    const { delivery } = this.assessment
    if (delivery.mode !== 'adaptive') return false
    if (this.#shown.length >= delivery.maxItems) return false
    const left = this.items.filter((item) => !this.#shown.includes(item) && !this.#broken.has(item))
    const answered = this.#shown.map((item) => {
      const answer = this.#answers.get(item.id) ?? noAnswer()
      return { item, score: scoreItem(item, answer.response), answer }
    })
    const { item, standardError } = this.#options.choose!(left, answered, this.#seconds)
    if (!item || (this.#shown.length >= delivery.minItems && standardError <= delivery.standardError))
      return false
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
    const score = possible && earned / possible
    const skills = [...new Set(items.flatMap(({ item }) => item.skills))]
      .map((skill) => {
        const scores = items.filter(({ item }) => item.skills.includes(skill)).map((entry) => entry.score)
        return { skill, score: scores.reduce((sum, value) => sum + value, 0) / scores.length }
      })
      .sort((a, b) => b.score - a.score)
    // Rounding must not fail a learner who has exactly the pass score.
    const enough = score >= this.assessment.passScore - 1e-9
    const parts =
      this.assessment.parts &&
      scoreParts(
        this.assessment.parts,
        items.map(({ item, earned }) => ({ skills: item.skills, earned, possible: pointsFor(item) })),
      )
    const critical = this.#adaptive
      ? []
      : items.flatMap(({ item, answer }) => criticalMissed(item, answer.response))
    const dangers = this.#adaptive
      ? []
      : items.flatMap(({ item, answer }) => criticalDangers(item, answer.response))
    // Reaching the pass score is not enough then.
    const held = critical.length > 0 || dangers.length > 0 || (parts ?? []).some(({ reached }) => !reached)
    const passed = this.#adaptive ? undefined : enough && !held
    this.#result = {
      items,
      earned,
      possible,
      score,
      passed,
      skills,
      ...(parts && { parts }),
      ...(critical.length && { critical }),
      ...(dangers.length && { dangers }),
    }
    this.#since = undefined
    this.#record({
      verb: 'completed',
      ...this.#place,
      seconds: round(this.#sitting),
      ...(!this.#adaptive && { score: Math.min(1, score) }),
      // The score alone would say that it was passed.
      ...(held && { floorMissed: true as const }),
    })
    return this.#result
  }

  #eventFor(item: Item): NewEvent {
    return answerEvent(item, this.#answers.get(item.id) ?? noAnswer(), this.#place)
  }
}

const round = (seconds: number) => Math.round(seconds * 10) / 10

/** The event for one answer. Quick checks in lessons use it too, with the number of the try. */
export function answerEvent(item: Item, answer: Answer, place: EventPlace, attempt = 1): NewEvent {
  const about = { ...place, object: item.id, skills: item.skills, seconds: round(answer.seconds) }
  // A blank says nothing about ability, so the engine is told it was passed over.
  if (!answer.notLearned && isEmpty(answer.response)) return { verb: 'skipped', ...about }
  const read = answer.readAloud ? 'listen' : 'read'
  return {
    verb: 'answered',
    ...about,
    difficulty: item.difficulty,
    guess: guessChance(item),
    score: scoreItem(item, answer.response),
    hints: answer.hints,
    attempt,
    readAloud: answer.readAloud,
    modality: item.type === 'task' ? 'hands-on' : item.type === 'hotspot' ? 'interact' : read,
    ...(answer.notLearned && { notLearned: true }),
  }
}
