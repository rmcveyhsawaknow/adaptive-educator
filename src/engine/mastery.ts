// What the learner knows, skill by skill, and when to review it. See docs/adaptive/model.md, section 4.
import { normalCdf, weigh } from './evidence.ts'
import type { LearningEvent } from './events.ts'
import type { EngineState, Learn, MasteryRecord } from './records.ts'
import { GRADE_LEVEL } from './scale.ts'
import type { SkillGraph, SkillNode } from './skill-graph.ts'

/** The numbers of the specification. Change docs/adaptive/model.md first. */
export const MASTERY = {
  startUncertainty: 1.5,
  /** How far single skills are expected to sit from the level of their subject. */
  skillSpread: 0.5,
  practiceGain: 0.04,
  practiceVariance: 0.01,
  spread: 0.3,
  proficient: Math.log(0.7 / 0.3),
  mastered: Math.log(0.85 / 0.15),
  claimConfidence: 0.8,
  knownConfidence: 0.95,
  minAttempts: 4,
  masteredDays: 2,
  /** A score from here up counts as right. */
  success: 0.7,
  helpedScore: 0.5,
  startHalfLife: 7,
  minHalfLife: 3,
  maxHalfLife: 180,
  reviewRecall: 0.8,
  forgetVariancePerDay: 0.003,
  /** Skills with at least this verbal weight show how well the learner reads. */
  readingSkill: 0.6,
  /** Skills with less verbal weight than this must not be judged through text that may block the learner. */
  readingProtected: 0.3,
  readingMargin: 1,
} as const

const DAY = 86_400_000

export type MasteryState = 'not-started' | 'learning' | 'proficient' | 'mastered' | 'needs-review'

type ScoredEvent = Extract<LearningEvent, { verb: 'answered' | 'performed' }>

/** The calendar day on this device, as a count of days. */
const dayOf = (time: number) => Math.floor((time - new Date(time).getTimezoneOffset() * 60_000) / DAY)

/**
 * The score the engine counts, or undefined when the try is not evidence. Help halves it. After a miss,
 * only a right second try counts.
 */
export function countedScore(event: ScoredEvent): number | undefined {
  if (event.verb === 'answered' && event.notLearned) return 0
  if (event.attempt > 2) return undefined
  if (event.attempt === 2) return event.score >= MASTERY.success ? MASTERY.helpedScore : undefined
  return event.hints > 0 ? Math.min(event.score, MASTERY.helpedScore) : event.score
}

/** An estimate for a skill with no answers of its own yet. */
function freshRecord(skill: string, ability: number, uncertainty: number): MasteryRecord {
  return {
    skill,
    ability,
    uncertainty,
    startAbility: ability,
    startUncertainty: uncertainty,
    halfLife: MASTERY.startHalfLife,
    attempts: 0,
    lastSeen: 0,
    successDays: 0,
    lastSuccess: 0,
    information: 0,
    weighted: 0,
  }
}

/** Adds to the sums behind the strengths, without the gain that practice alone should bring. */
function addEvidence(
  record: MasteryRecord,
  difficulty: number,
  guess: number,
  score: number,
  share: number,
  ability: number,
): void {
  const { pull, information } = weigh(ability, difficulty, guess, score)
  const gained = MASTERY.practiceGain * record.attempts
  record.information += share * information
  record.weighted += share * (information * (ability - gained) + pull)
}

/** The mastery of one learner. Only `answer`, `seed` and `notePlacement` change it. */
export class Mastery {
  readonly #graph: SkillGraph
  readonly #startGrade: number | undefined
  readonly #records: Map<string, MasteryRecord>
  /** Starting estimates of skills with no record, made once. */
  readonly #untouched = new Map<string, MasteryRecord>()
  readonly #changed = new Set<string>()

  constructor(graph: SkillGraph, state: EngineState) {
    this.#graph = graph
    this.#startGrade = state.records.start?.grade
    this.#records = new Map(state.mastery.map((record) => [record.skill, { ...record }]))
  }

  get(skill: string): Readonly<MasteryRecord> {
    let record = this.#records.get(skill) ?? this.#untouched.get(skill)
    if (!record) this.#untouched.set(skill, (record = this.#fresh(this.#graph.get(skill))))
    return record
  }

  #fresh(skill: SkillNode): MasteryRecord {
    const { startUncertainty, skillSpread } = MASTERY
    // Without a grade, assume work at the skill's own level. The uncertainty is wide either way.
    const ability = GRADE_LEVEL[this.#startGrade ?? skill.grade]!
    return freshRecord(skill.id, ability, Math.hypot(startUncertainty, skillSpread))
  }

  #edit(skill: string): MasteryRecord {
    let record = this.#records.get(skill)
    if (!record) this.#records.set(skill, (record = this.#fresh(this.#graph.get(skill))))
    this.#changed.add(skill)
    return record
  }

  /** The records that changed since this was made. */
  changes(): MasteryRecord[] {
    return [...this.#changed].map((skill) => ({ ...this.#records.get(skill)! }))
  }

  /**
   * Starts skills from a placement result. Skills with answers of their own keep their history, and take the
   * new estimate.
   */
  seed(skills: readonly string[], ability: number, uncertainty: number): void {
    const wide = Math.hypot(uncertainty, MASTERY.skillSpread)
    for (const skill of skills)
      Object.assign(this.#edit(skill), {
        ability,
        uncertainty: wide,
        startAbility: ability,
        startUncertainty: wide,
      })
  }

  /**
   * Keeps a placement answer as evidence for strengths and reading, without changing any estimate. `ability`
   * is the placement estimate before the answer. `seed` sets the estimates when placement ends.
   */
  notePlacement(event: ScoredEvent, ability: number): void {
    const counted = this.#count(event)
    if (!counted) return
    const { skills, score, guess, share } = counted
    for (const id of skills) addEvidence(this.#edit(id), event.difficulty, guess, score, share, ability)
  }

  /** Counts one answer or lab step. Skills that are no longer in the graph are ignored. */
  answer(event: ScoredEvent): void {
    const counted = this.#count(event)
    if (!counted) return
    const { skills, score, guess, share } = counted
    for (const id of skills) this.#practice(id, event, score, guess, share)
  }

  /** Which skills an answer counts for, and how. Undefined when it is not evidence. */
  #count(event: ScoredEvent) {
    const score = countedScore(event)
    if (score === undefined) return undefined
    const guess = event.verb === 'answered' && !event.notLearned ? event.guess : 0
    // Several skills share the evidence of one item, because we cannot tell which one decided it.
    const skills = event.skills.filter((id) => this.#graph.has(id) && !this.#blockedByReading(id, event))
    return { skills, score, guess, share: 1 / event.skills.length }
  }

  #practice(id: string, event: ScoredEvent, score: number, guess: number, share: number): void {
    const record = this.#edit(id)
    const { time, difficulty } = event
    const success = score >= MASTERY.success
    const away = record.lastSeen ? Math.max(0, time - record.lastSeen) / DAY : 0
    if (record.lastSeen && dayOf(time) > dayOf(record.lastSeen)) {
      const factor = success ? 1.2 + 2 * (1 - this.recall(id, time)) : 0.6
      record.halfLife = Math.min(
        MASTERY.maxHalfLife,
        Math.max(MASTERY.minHalfLife, record.halfLife * factor),
      )
    }

    addEvidence(record, difficulty, guess, score, share, record.ability)

    if (success && (!record.lastSuccess || dayOf(time) > dayOf(record.lastSuccess))) {
      record.successDays++
      record.lastSuccess = time
    }
    record.lastSeen = Math.max(time, record.lastSeen)
    record.attempts++

    const before = record.ability
    const expected = before + MASTERY.practiceGain
    const variance =
      record.uncertainty ** 2 + MASTERY.forgetVariancePerDay * away + MASTERY.practiceVariance
    const { pull, information } = weigh(expected, difficulty, guess, score)
    const next = 1 / (1 / variance + share * information)
    record.uncertainty = Math.sqrt(next)
    record.ability = expected + next * share * pull
    this.#spread(id, record.ability - before)
  }

  /** Success hints at the prerequisites, failure at what builds on the skill. One step, and faintly. */
  #spread(id: string, change: number): void {
    const related = change > 0 ? this.#graph.prerequisites(id) : this.#graph.unlocks(id)
    for (const { id: other } of related)
      if (this.get(other).attempts === 0) this.#edit(other).ability += MASTERY.spread * change
  }

  /** True when a wrong answer could be about reading instead of the skill itself. */
  #blockedByReading(id: string, event: ScoredEvent): boolean {
    if (event.readAloud) return false
    const skill = this.#graph.get(id)
    if ((skill.aptitudes.verbal ?? 0) >= MASTERY.readingProtected) return false
    return this.#readingLevel() < GRADE_LEVEL[skill.grade]! + MASTERY.readingMargin
  }

  /** Today's estimate over the reading skills with answers. Unlimited until there are any. */
  #readingLevel(): number {
    let sum = 0
    let information = 0
    for (const record of this.#records.values()) {
      if (!record.information || !this.#graph.has(record.skill)) continue
      if ((this.#graph.get(record.skill).aptitudes.verbal ?? 0) < MASTERY.readingSkill) continue
      sum += record.information * record.ability
      information += record.information
    }
    return information ? sum / information : Infinity
  }

  /** Chance that the learner still recalls the skill. 1 until it has been practiced. */
  recall(skill: string, time: number): number {
    const { lastSeen, halfLife } = this.get(skill)
    return lastSeen ? 2 ** (-Math.max(0, time - lastSeen) / DAY / halfLife) : 1
  }

  /** Chance that the learner is past a bar, in logits above the skill's difficulty. */
  confidence(skill: string, bar: number, time: number): number {
    const { ability, uncertainty, lastSeen } = this.get(skill)
    const away = lastSeen ? Math.max(0, time - lastSeen) / DAY : 0
    const spread = Math.sqrt(uncertainty ** 2 + MASTERY.forgetVariancePerDay * away)
    return normalCdf((ability - this.#graph.difficulty(skill) - bar) / spread)
  }

  state(skill: string, time: number): MasteryState {
    const { attempts, successDays } = this.get(skill)
    const { mastered, claimConfidence, masteredDays, reviewRecall } = MASTERY
    if (attempts === 0) return 'not-started'
    if (!this.#isProficient(skill, time)) return 'learning'
    if (this.recall(skill, time) < reviewRecall) return 'needs-review'
    return successDays >= masteredDays && this.confidence(skill, mastered, time) >= claimConfidence
      ? 'mastered'
      : 'proficient'
  }

  /** Placement showed that the learner almost surely has this skill, so it need not be taught. */
  alreadyKnown(skill: string): boolean {
    const { attempts, startAbility, startUncertainty } = this.get(skill)
    const above = startAbility - this.#graph.difficulty(skill) - MASTERY.proficient
    return attempts === 0 && normalCdf(above / startUncertainty) >= MASTERY.knownConfidence
  }

  /** The learner has the skill, also when it is due for review. */
  isSecure(skill: string, time: number): boolean {
    return this.get(skill).attempts === 0 ? this.alreadyKnown(skill) : this.#isProficient(skill, time)
  }

  #isProficient(skill: string, time: number): boolean {
    return (
      this.get(skill).attempts >= MASTERY.minAttempts &&
      this.confidence(skill, MASTERY.proficient, time) >= MASTERY.claimConfidence
    )
  }

  /** Secure skills that have started to fade, least remembered first. */
  dueForReview(time: number): SkillNode[] {
    return this.#graph.skills
      .filter((skill) => this.state(skill.id, time) === 'needs-review')
      .map((skill) => ({ skill, recall: this.recall(skill.id, time) }))
      .sort((a, b) => a.recall - b.recall)
      .map(({ skill }) => skill)
  }

  /** When recall of a practiced skill drops to the review line. Undefined until it has been practiced. */
  reviewAt(skill: string): number | undefined {
    const { lastSeen, halfLife } = this.get(skill)
    return lastSeen ? lastSeen - Math.log2(MASTERY.reviewRecall) * halfLife * DAY : undefined
  }
}

/** Updates mastery from new events. Placement items are left to the placement engine (#21), which seeds. */
export const learnMastery =
  (graph: SkillGraph): Learn =>
  (state, events) => {
    const mastery = new Mastery(graph, state)
    for (const event of events)
      if ((event.verb === 'answered' || event.verb === 'performed') && event.type !== 'placement')
        mastery.answer(event)
    return { mastery: mastery.changes() }
  }
