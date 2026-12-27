// What one answer says about an ability. See docs/adaptive/model.md, sections 1 and 2.

export const logistic = (x: number): number => 1 / (1 + Math.exp(-x))

/** Chance that a standard normal value is below x. */
export function normalCdf(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x))
  const tail =
    (Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI)) *
    t *
    (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))))
  return x > 0 ? 1 - tail : tail
}

export interface AnswerEvidence {
  /** Chance of a right answer, before it was given. */
  expected: number
  /** How strongly the answer moves the ability, up or down. */
  pull: number
  /** How much the answer tells us. */
  information: number
}

/**
 * @param guess Chance of being right by guessing: 1 / options, or 0.
 * @param score From 0 to 1.
 */
export function weigh(ability: number, difficulty: number, guess: number, score: number): AnswerEvidence {
  const known = logistic(ability - difficulty)
  const expected = guess + (1 - guess) * known
  return {
    expected,
    pull: ((score - expected) * known) / expected,
    information: ((1 - expected) / expected) * known * known,
  }
}
