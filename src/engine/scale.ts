// The common ability and difficulty scale, in logits. See docs/adaptive/model.md, section 1.

/** The last grade of school. Higher numbers are the years after it, in college or in training for a career. */
export const LAST_GRADE = 12

/** Difficulty of on-grade work from kindergarten (0) to the fourth year after grade 12 (16). Zero logits is grade 5. */
export const GRADE_LEVEL: readonly number[] = [
  -4.3, -3.1, -2.1, -1.3, -0.6, 0, 0.5, 0.95, 1.35, 1.7, 2, 2.3, 2.6, 2.9, 3.2, 3.5, 3.8,
]

export type Challenge = 'easier' | 'on-grade' | 'harder'

const CHALLENGE_STEP: Record<Challenge, number> = { easier: -0.5, 'on-grade': 0, harder: 0.5 }

export function difficultyOf(grade: number, challenge: Challenge = 'on-grade'): number {
  const level = GRADE_LEVEL[grade]
  if (level === undefined) throw new RangeError(`There is no grade ${grade}`)
  return level + CHALLENGE_STEP[challenge]
}
