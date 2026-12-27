import { Rng } from './rng'
import { DIMENSIONS, domainOf, GRADE_LEVEL, SUBJECTS, type Item, type Skill } from './world'

/**
 * A simulated learner. The truth in here is hidden from the engine, which sees only scored answers and choices.
 * Learning, forgetting and slips deliberately follow different rules from the engine's own model.
 */

export interface LearnerTraits {
  grade: number
  /** Overall level compared with the grade, in logits. */
  general: number
  /** One value per dimension, in logits. */
  aptitude: number[]
  /** One value per interest type, R I A S E C, mean 0. */
  interest: number[]
  /** Extra difficulty with any item that must be read, in logits. */
  readingDifficulty: number
  /** Average gain per practice item, in logits. */
  learningRate: number
  /** Days until half of a newly learned skill fades. */
  memoryDays: number
}

const centered = (values: number[]) => {
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  return values.map((v) => v - mean)
}

export function randomTraits(rng: Rng): LearnerTraits {
  return {
    grade: 1 + rng.int(12),
    general: rng.normal(0, 0.9),
    aptitude: centered(DIMENSIONS.map(() => rng.normal(0, 0.9))),
    interest: centered(Array.from({ length: 6 }, () => rng.normal(0, 1))),
    // About one learner in ten finds reading itself hard.
    readingDifficulty: rng.chance(0.1) ? 1.5 : 0,
    learningRate: 0.06 * Math.exp(rng.normal(0, 0.35)),
    memoryDays: 14 * Math.exp(rng.normal(0, 0.4)),
  }
}

interface SkillTruth {
  ability: number
  lastDay: number
  halfLife: number
}

export class SimulatedLearner {
  readonly traits: LearnerTraits
  private skills: Skill[]
  private rng: Rng
  private truth: SkillTruth[]

  constructor(traits: LearnerTraits, skills: Skill[], rng: Rng) {
    this.traits = traits
    this.skills = skills
    this.rng = rng
    // Skills of one domain go together a little. Domain and skill noise add up to a spread of 0.4.
    const domains = SUBJECTS.map(() => [0, 1, 2].map(() => rng.normal(0, 0.28)))
    this.truth = skills.map((skill) => ({
      ability:
        this.expectedAbility(skill.weights) + domains[skill.subject][domainOf(skill)] + rng.normal(0, 0.28),
      lastDay: -1,
      halfLife: traits.memoryDays,
    }))
  }

  private expectedAbility(weights: number[]): number {
    const lean = weights.reduce((sum, w, d) => sum + w * this.traits.aptitude[d], 0)
    return GRADE_LEVEL[this.traits.grade] + this.traits.general + lean
  }

  /** True ability on a skill today. Only what was gained in the app fades, down to one logit lost. */
  ability(skill: number, day: number): number {
    const t = this.truth[skill]
    if (t.lastDay < 0) return t.ability
    return t.ability - (1 - 2 ** (-(day - t.lastDay) / t.halfLife))
  }

  subjectLevel(subject: number): number {
    const own = this.skills.filter((s) => s.subject === subject)
    return own.reduce((sum, s) => sum + this.truth[s.id].ability, 0) / own.length
  }

  /** Answers one item. Practice also teaches; a placement item does not. */
  answer(item: Item, day: number, teaches: boolean): number {
    let ability = this.ability(item.skill, day)
    if (item.needsReading) ability -= this.traits.readingDifficulty
    const known = 1 / (1 + Math.exp(-(ability - item.trueLevel)))
    const correct = this.rng.chance(item.guess + (0.98 - item.guess) * known)
    if (teaches) this.practice(item, day, known)
    return correct ? 1 : 0
  }

  private practice(item: Item, day: number, known: number) {
    const t = this.truth[item.skill]
    const skill = this.skills[item.skill]
    const talent = skill.weights.reduce((sum, w, d) => sum + w * this.traits.aptitude[d], 0)
    // Most is learned from work that is neither trivial nor out of reach.
    const fit = 4 * known * (1 - known)
    const gap = t.lastDay < 0 ? 0 : day - t.lastDay
    if (gap >= 1) t.halfLife *= 1 + Math.min(1, gap / t.halfLife)
    t.ability += this.traits.learningRate * Math.exp(0.4 * talent) * fit
    t.lastDay = day
  }

  /** Picks one of the offered subjects, more often one that fits the learner's interests. */
  choose(offered: number[]): number {
    const pull = offered.map((s) =>
      Math.exp(SUBJECTS[s].interest.reduce((sum, w, i) => sum + w * this.traits.interest[i], 0)),
    )
    let draw = this.rng.next() * pull.reduce((a, b) => a + b, 0)
    for (let i = 0; i < offered.length; i++) {
      draw -= pull[i]
      if (draw <= 0) return offered[i]
    }
    return offered[offered.length - 1]
  }

  /** Answers an inventory statement for one interest type on a 1 to 5 scale. */
  rate(type: number): number {
    return Math.max(1, Math.min(5, Math.round(3 + this.traits.interest[type] + this.rng.normal(0, 1))))
  }
}
