// What the learner knows, skill by skill, and when to review it. See docs/adaptive/model.md, section 4.
import { logistic, normalCdf, weigh } from './evidence.ts'
import type { LearningEvent } from './events.ts'
import type { EngineState, MasteryRecord } from './records.ts'
import { GRADE_LEVEL } from './scale.ts'
import { isAfterSchool, type SkillGraph, type SkillNode } from './skill-graph.ts'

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
  /** What a person beside the learner ticked weighs this much of a checked answer. */
  helperShare: 0.5,
  startHalfLife: 7,
  minHalfLife: 3,
  maxHalfLife: 180,
  reviewRecall: 0.8,
  forgetVariancePerDay: 0.003,
  /** Skills with at least this verbal weight show how well the learner reads. */
  readingSkill: 0.6,
  /** Skills with less verbal weight than this must not be judged through text that may block the learner. */
  readingProtected: 0.3,
  /** A reader this far below the grade of a skill can read its text half the time. */
  readingReach: 1,
  /** Text never asks for a higher reading grade than this, however hard the skill is. */
  readingGrade: 10,
  /** Below this chance of reading the text, an answer is not evidence. */
  readingLikely: 0.5,
  /** Below this chance of reading the text, the app offers to read it aloud. It is that of a reader on grade level. */
  readingOffer: 0.73,
} as const

const DAY = 86_400_000

export type MasteryState = 'not-started' | 'learning' | 'proficient' | 'mastered' | 'needs-review'

type ScoredEvent = Extract<LearningEvent, { verb: 'answered' | 'performed' }>

/** The calendar day on this device, as a count of days. */
export const dayOf = (time: number) =>
  Math.floor((time - new Date(time).getTimezoneOffset() * 60_000) / DAY)

/** The parts of an answer that decide whether and how it counts. */
export interface ScoredTry {
  skills: readonly string[]
  score: number
  hints: number
  attempt: number
  readAloud: boolean
  notLearned?: boolean
}

/**
 * The score the engine counts, or undefined when the try is not evidence. Help halves it. After a miss,
 * only a right second try counts.
 */
export function countedScore(event: ScoredTry): number | undefined {
  const { notLearned } = event
  if (event.attempt > 2) return undefined
  if (event.attempt === 2)
    return !notLearned && event.score >= MASTERY.success ? MASTERY.helpedScore : undefined
  if (notLearned) return 0
  return event.hints > 0 ? Math.min(event.score, MASTERY.helpedScore) : event.score
}

/** Certainty fades with the days since the estimate last changed. */
const agedVariance = ({ uncertainty, updated }: MasteryRecord, time: number) =>
  uncertainty ** 2 + (updated ? (MASTERY.forgetVariancePerDay * Math.max(0, time - updated)) / DAY : 0)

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
    updated: 0,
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
  /** The same for skills after grade 12, which start from what they build on. Emptied when any record changes. */
  readonly #later = new Map<string, MasteryRecord>()
  readonly #changed = new Set<string>()

  constructor(graph: SkillGraph, state: EngineState) {
    this.#graph = graph
    this.#startGrade = state.records.start?.grade
    this.#records = new Map(state.mastery.map((record) => [record.skill, { ...record }]))
  }

  get(skill: string): Readonly<MasteryRecord> {
    const saved = this.#records.get(skill)
    if (saved) return saved
    const node = this.#graph.get(skill)
    const starts = isAfterSchool(node) ? this.#later : this.#untouched
    let record = starts.get(skill)
    if (!record) starts.set(skill, (record = this.#fresh(node)))
    return record
  }

  #fresh(skill: SkillNode): MasteryRecord {
    const { startUncertainty, skillSpread } = MASTERY
    // Without a grade, assume work at the skill's own level. The uncertainty is wide either way.
    const { prerequisites, grade } = skill
    const ability =
      isAfterSchool(skill) && prerequisites.length
        ? prerequisites.reduce((sum, id) => sum + this.get(id).ability, 0) / prerequisites.length
        : GRADE_LEVEL[this.#startGrade ?? grade]!
    return freshRecord(skill.id, ability, Math.hypot(startUncertainty, skillSpread))
  }

  #edit(skill: string): MasteryRecord {
    let record = this.#records.get(skill)
    if (!record) this.#records.set(skill, (record = this.#fresh(this.#graph.get(skill))))
    this.#changed.add(skill)
    this.#later.clear()
    return record
  }

  /** The skills an answer is evidence for: those in the graph whose text the learner could likely read. */
  countedSkills(event: ScoredTry, readingLevel = this.readingLevel()): string[] {
    return event.skills.filter(
      (id) =>
        this.#graph.has(id) &&
        this.#readingChance(id, event.readAloud, readingLevel) >= MASTERY.readingLikely,
    )
  }

  /** Every record with an estimate of its own. */
  all(): Iterable<Readonly<MasteryRecord>> {
    return this.#records.values()
  }

  /** The records that changed since this was made. */
  changes(): MasteryRecord[] {
    return [...this.#changed].map((skill) => ({ ...this.#records.get(skill)! }))
  }

  /**
   * Starts skills from a placement result. `uncertainty` is that of a single skill, wider than that of the
   * subject. A skill with answers of its own knows more than the placement does, so its estimate is only pulled
   * towards the result, by how sure each of the two is.
   */
  seed(skills: readonly string[], ability: number, uncertainty: number, time: number): void {
    for (const skill of skills) {
      const record = this.#edit(skill)
      const own = record.attempts ? 1 / agedVariance(record, time) : 0
      const placed = 1 / uncertainty ** 2
      Object.assign(record, {
        ability: (own * record.ability + placed * ability) / (own + placed),
        uncertainty: Math.sqrt(1 / (own + placed)),
        startAbility: ability,
        startUncertainty: uncertainty,
        updated: time,
      })
    }
  }

  /**
   * Keeps a placement answer as evidence for strengths and reading, without changing any estimate. `ability`
   * is the placement estimate before the answer. `seed` sets the estimates when placement ends.
   */
  notePlacement(event: ScoredEvent, ability: number): void {
    const counted = this.#count(event)
    if (!counted) return
    const { skills, score, guess } = counted
    for (const { id, share } of skills)
      addEvidence(this.#edit(id), event.difficulty, guess, score, share, ability)
  }

  /** Counts one answer or lab step. Skills that are no longer in the graph are ignored. */
  answer(event: ScoredEvent): void {
    const counted = this.#count(event)
    if (!counted) return
    const { skills, score, guess } = counted
    // Records first, because some start from others in the same answer.
    for (const { id } of skills) this.#edit(id)
    const gains = skills.map(({ id, share }) => this.#practice(id, event, score, guess, share))
    // After all of them, so a skill with evidence from this answer is not moved a second time.
    skills.forEach(({ id }, i) => this.#spread(id, gains[i]!))
  }

  /** Which skills an answer counts for, and how. Undefined when it is not evidence. */
  #count(event: ScoredEvent) {
    const score = countedScore(event)
    if (score === undefined) return undefined
    const guess = event.verb === 'answered' && !event.notLearned ? event.guess : 0
    // Several skills share the evidence of one item, because we cannot tell which one decided it.
    // Where text may have been in the way, right and wrong weigh less alike. If only one did, estimates would lean.
    const reading = this.readingLevel()
    const weight = event.verb === 'answered' && event.helper ? MASTERY.helperShare : 1
    const skills = this.countedSkills(event, reading).map((id) => ({
      id,
      share: (weight * this.#readingChance(id, event.readAloud, reading)) / event.skills.length,
    }))
    return { skills, score, guess }
  }

  /** Updates one skill and returns how far its estimate moved. */
  #practice(id: string, event: ScoredEvent, score: number, guess: number, share: number): number {
    const record = this.#edit(id)
    const { time, difficulty } = event
    const success = score >= MASTERY.success
    if (record.lastSeen && dayOf(time) > dayOf(record.lastSeen)) {
      const factor = success ? 1.2 + 2 * (1 - this.recall(id, time)) : 0.6
      record.halfLife = Math.min(
        MASTERY.maxHalfLife,
        Math.max(MASTERY.minHalfLife, record.halfLife * factor),
      )
    }

    addEvidence(record, difficulty, guess, score, share, record.ability)

    if (success && (!record.lastSuccess || dayOf(time) !== dayOf(record.lastSuccess))) {
      record.successDays++
      record.lastSuccess = time
    }
    // Also when the clock was set back, or a wrong date would hold up review until it arrives.
    record.lastSeen = time
    record.attempts++

    const before = record.ability
    const expected = before + MASTERY.practiceGain
    const variance = agedVariance(record, time) + MASTERY.practiceVariance
    record.updated = time
    const { pull, information } = weigh(expected, difficulty, guess, score)
    const next = 1 / (1 / variance + share * information)
    record.uncertainty = Math.sqrt(next)
    record.ability = expected + next * share * pull
    return record.ability - before
  }

  /** Success hints at the prerequisites, failure at what builds on the skill. One step, and faintly. */
  #spread(id: string, change: number): void {
    const related = change > 0 ? this.#graph.prerequisites(id) : this.#graph.unlocks(id)
    for (const { id: other } of related) {
      // Skills after grade 12 follow what they build on, see below.
      if (change < 0 && isAfterSchool(this.#graph.get(other))) continue
      if (this.get(other).attempts === 0) this.#edit(other).ability += MASTERY.spread * change
    }
    this.#follow(id, change)
  }

  /** Skills after grade 12 without answers move with the average of what they build on, all the way up. */
  #follow(id: string, change: number): void {
    for (const next of this.#graph.unlocks(id)) {
      if (!isAfterSchool(next) || this.get(next.id).attempts > 0) continue
      const share = change / next.prerequisites.length
      // Without a record it has moved already.
      if (this.#records.has(next.id)) this.#edit(next.id).ability += share
      this.#follow(next.id, share)
    }
  }

  /**
   * Chance that text about a skill was no obstacle. 1 when it was read aloud, and for skills that are about
   * language, because there reading is part of what is measured.
   */
  #readingChance(id: string, readAloud: boolean, readingLevel: number): number {
    const { aptitudes, grade } = this.#graph.get(id)
    if (readAloud || (aptitudes.verbal ?? 0) >= MASTERY.readingProtected) return 1
    return logistic(
      readingLevel - GRADE_LEVEL[Math.min(grade, MASTERY.readingGrade)]! + MASTERY.readingReach,
    )
  }

  /**
   * Whether to offer to read the text of a question aloud, because the learner may not be able to read it. Never when
   * reading is part of what it measures.
   */
  offersReading(skills: readonly string[]): boolean {
    const known = skills.filter((id) => this.#graph.has(id))
    if (known.some((id) => (this.#graph.get(id).aptitudes.verbal ?? 0) >= MASTERY.readingProtected))
      return false
    const reading = this.readingLevel()
    return known.some((id) => this.#readingChance(id, false, reading) < MASTERY.readingOffer)
  }

  /** Today's estimate over the reading skills with answers. Unlimited until there are any. */
  readingLevel(): number {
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
    const record = this.get(skill)
    const above = record.ability - this.#graph.difficulty(skill) - bar
    return normalCdf(above / Math.sqrt(agedVariance(record, time)))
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

  /** Placement showed that the learner almost surely has this skill. */
  alreadyKnown(skill: string): boolean {
    const { startAbility, startUncertainty } = this.get(skill)
    const above = startAbility - this.#graph.difficulty(skill) - MASTERY.proficient
    return normalCdf(above / startUncertainty) >= MASTERY.knownConfidence
  }

  /** The learner has the skill, also when it is due for review. */
  isSecure(skill: string, time: number): boolean {
    const { attempts } = this.get(skill)
    if (attempts >= MASTERY.minAttempts) return this.#isProficient(skill, time)
    // A few answers do not undo what placement showed, unless they cast doubt on it.
    return (
      this.alreadyKnown(skill) &&
      (attempts === 0 || this.confidence(skill, MASTERY.proficient, time) >= MASTERY.claimConfidence)
    )
  }

  /**
   * Secure, and the learner's own answers alone say so. Placement and grade set where an estimate starts, and a
   * high start could hide wrong answers. Used for safety skills.
   */
  isShown(skill: string, time: number): boolean {
    const { attempts, information, weighted } = this.get(skill)
    return (
      attempts >= MASTERY.minAttempts &&
      information > 0 &&
      weighted / information >= this.#graph.difficulty(skill) + MASTERY.proficient &&
      this.isSecure(skill, time)
    )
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
