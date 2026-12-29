// Which kinds of thinking a learner is strong in, compared with their own average, and how sure we are.
// See docs/adaptive/model.md, section 5.
import { normalCdf } from './evidence.ts'
import { MASTERY } from './mastery.ts'
import type { MasteryRecord } from './records.ts'
import { GRADE_LEVEL } from './scale.ts'
import { DIMENSIONS, type Dimension, type SkillGraph } from './skill-graph.ts'

/** The numbers of the specification. Change docs/adaptive/model.md first. */
export const STRENGTHS = {
  dimensionSd: 0.8,
  overallSd: 1.2,
  /** Skills with less information than this are left out. */
  minInformation: 0.05,
  confident: 0.8,
  /** The learner's level is only a starting point, so an unknown grade changes little. */
  unknownGrade: 5,
  /** How many skills are named as the reason for a score. */
  reasons: 3,
} as const

/** What learners read, inside a sentence: "You are strong in ...". */
export const STRENGTH_LABELS: Record<Dimension, string> = {
  verbal: 'reading and words',
  quantitative: 'numbers',
  spatial: 'shapes and space',
  mechanical: 'how things work',
  scientific: 'science',
  procedural: 'working step by step',
  creative: 'making new things',
  social: 'working with people',
}

export interface Strength {
  dimension: Dimension
  /** Logits above (or below) the learner's own average over the eight dimensions. */
  score: number
  /** Standard deviation of the score. Large means not sure yet. */
  uncertainty: number
  /** Chance that this is above the learner's own average. */
  confidence: number
  /** "unsure" until the evidence is clear either way. Only "strength" may be called one. */
  status: 'strength' | 'unsure' | 'growing'
  /** Skills with the most evidence for the score, for the explanation. Empty while there is none. */
  skills: string[]
}

/** How strongly a skill shows a dimension, for the explanation. */
interface Reason {
  skill: string
  size: number
}

/** All eight dimensions, highest score first. Only the learner's own answers count. */
export function rankStrengths(
  graph: SkillGraph,
  mastery: Iterable<MasteryRecord>,
  grade: number = STRENGTHS.unknownGrade,
): Strength[] {
  // One unknown for the overall level, then one per dimension. They are solved together, because a skill
  // that needs two dimensions says something about both.
  const size = DIMENSIONS.length + 1
  const precision = Array.from({ length: size }, (_, i) =>
    Array.from({ length: size }, (_, j) =>
      i === j ? 1 / (i ? STRENGTHS.dimensionSd : STRENGTHS.overallSd) ** 2 : 0,
    ),
  )
  const right = Array<number>(size).fill(0)
  const rows: { skill: string; x: number[]; above: number; trust: number }[] = []
  for (const record of mastery) {
    if (record.information < STRENGTHS.minInformation || !graph.has(record.skill)) continue
    const { aptitudes } = graph.get(record.skill)
    const x = [1, ...DIMENSIONS.map((dimension) => aptitudes[dimension] ?? 0)]
    const above = record.weighted / record.information - GRADE_LEVEL[grade]!
    const trust = 1 / (1 / record.information + MASTERY.skillSpread ** 2)
    rows.push({ skill: record.skill, x, above, trust })
    for (let i = 0; i < size; i++) {
      right[i]! += trust * x[i]! * above
      for (let j = 0; j < size; j++) precision[i]![j]! += trust * x[i]! * x[j]!
    }
  }
  const covariance = invert(precision)
  const mean = covariance.map((row) => dot(row, right))
  const average = mean.slice(1).reduce((sum, value) => sum + value, 0) / DIMENSIONS.length

  return DIMENSIONS.map((dimension, d): Strength => {
    // This dimension minus the average of all eight.
    const contrast = mean.map((_, i) => (i === 0 ? 0 : (i === d + 1 ? 1 : 0) - 1 / DIMENSIONS.length))
    const score = dot(contrast, mean)
    const uncertainty = Math.sqrt(
      dot(
        contrast,
        covariance.map((row) => dot(row, contrast)),
      ),
    )
    const confidence = normalCdf(score / uncertainty)
    const reasons = rows
      .map(({ skill, x, above, trust }): Reason => ({
        skill,
        size: Math.sign(score) * x[d + 1]! * trust * (above - mean[0]! - average),
      }))
      .filter((reason) => reason.size > 0)
      .sort((a, b) => b.size - a.size)
    return {
      dimension,
      score,
      uncertainty,
      confidence,
      status:
        confidence >= STRENGTHS.confident
          ? 'strength'
          : confidence > 1 - STRENGTHS.confident
            ? 'unsure'
            : 'growing',
      skills: reasons.slice(0, STRENGTHS.reasons).map((reason) => reason.skill),
    }
  }).sort((a, b) => b.score - a.score)
}

const dot = (a: readonly number[], b: readonly number[]) => a.reduce((sum, v, i) => sum + v * b[i]!, 0)

/** The inverse of a symmetric positive definite matrix, by elimination. */
function invert(matrix: readonly number[][]): number[][] {
  const n = matrix.length
  const a = matrix.map((row, i) => [...row, ...row.map((_, j) => (i === j ? 1 : 0))])
  for (let i = 0; i < n; i++) {
    const pivot = a[i]![i]!
    for (let j = 0; j < 2 * n; j++) a[i]![j]! /= pivot
    for (let r = 0; r < n; r++) {
      if (r === i) continue
      const factor = a[r]![i]!
      for (let j = 0; j < 2 * n; j++) a[r]![j]! -= factor * a[i]![j]!
    }
  }
  return a.map((row) => row.slice(n))
}
