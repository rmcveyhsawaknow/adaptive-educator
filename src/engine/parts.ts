// The result of an assessment across several disciplines, such as the engineering capstone. Being strong in one
// does not make up for another. See docs/adaptive/model.md, section 15.

export const PARTS = {
  /** With fewer points than this a part says too little. The content check asks for them. */
  minPoints: 4,
  /** Enough where the floor only asks for one of them, as in a check for young children. */
  fewPoints: 3,
  /** Skills named to review in each part. */
  review: 3,
} as const

/** A discipline, or one skill of a check. It covers every skill whose id is, or starts with, one of the domains. */
export interface Part {
  id: string
  title: string
  /** The first two parts of the skill ids, such as "engineering.fluids", or the whole id of a skill. */
  domains: readonly string[]
  /** The least share of its points, from 0 to 1. */
  floor: number
}

/** One answer as it was scored. */
export interface Scored {
  skills: readonly string[]
  earned: number
  possible: number
}

export interface PartResult {
  part: Part
  earned: number
  possible: number
  /** Share of its points. Undefined when nothing in it could be asked. */
  score: number | undefined
  reached: boolean
  /** Its skills that went least well, the weakest first. Empty when everything was right. */
  review: string[]
}

/** The least points that a part has to be about alone. */
export const pointsNeeded = (floor: number): number =>
  floor * PARTS.fewPoints <= 1 + 1e-9 ? PARTS.fewPoints : PARTS.minPoints

export const covers = ({ domains }: Pick<Part, 'domains'>, skill: string): boolean =>
  domains.some((domain) => skill === domain || skill.startsWith(`${domain}.`))

/** The only part that a task or question is about. Undefined when it needs several, or none. */
export function partOf<P extends Pick<Part, 'domains'>>(
  parts: readonly P[],
  skills: readonly string[],
): P | undefined {
  const about = parts.filter((part) => skills.some((skill) => covers(part, skill)))
  return about.length === 1 ? about[0] : undefined
}

/**
 * One result for each part, in their order. A task that needs two disciplines counts for the whole only, because a
 * miss does not say which of the two was missing.
 */
export function scoreParts(parts: readonly Part[], answers: readonly Scored[]): PartResult[] {
  return parts.map((part) => {
    const mine = answers.filter(({ skills }) => partOf(parts, skills) === part)
    const { earned, possible } = sumOf(mine)
    const score = possible ? earned / possible : undefined
    const skills = [...new Set(mine.flatMap(({ skills }) => skills.filter((skill) => covers(part, skill))))]
    const review = skills
      .map((skill) => {
        const about = sumOf(mine.filter(({ skills }) => skills.includes(skill)))
        return { skill, score: about.earned / about.possible }
      })
      .filter(({ score }) => score < 1 - 1e-9)
      .sort((a, b) => a.score - b.score)
      .slice(0, PARTS.review)
      .map(({ skill }) => skill)
    // Rounding must not hold back a learner who is exactly at the floor.
    return {
      part,
      earned,
      possible,
      score,
      reached: score !== undefined && score >= part.floor - 1e-9,
      review,
    }
  })
}

const sumOf = (answers: readonly Scored[]) => ({
  earned: answers.reduce((sum, { earned }) => sum + earned, 0),
  possible: answers.reduce((sum, { possible }) => sum + possible, 0),
})

/** The parts to strengthen before the next try, the weakest first. */
export const toStrengthen = (results: readonly PartResult[]): PartResult[] =>
  results
    .filter(({ reached, score }) => !reached && score !== undefined)
    .sort((a, b) => (a.score ?? 0) - (b.score ?? 0))

/** What the result says first, in one or two sentences. */
export function partsSummary(results: readonly PartResult[]): string {
  const weak = toStrengthen(results)
  const good = results.filter(({ reached }) => reached)
  if (good.length === results.length) return `You reached the goal in all ${results.length} parts.`
  const names = (list: readonly PartResult[]) => {
    const titles = list.map(({ part }) => part.title)
    return titles.length < 2 ? titles.join() : `${titles.slice(0, -1).join(', ')} and ${titles.at(-1)}`
  }
  return [
    good.length && `You reached the goal in ${names(good)}.`,
    weak.length && `Strengthen ${names(weak)} before you try again.`,
  ]
    .filter(Boolean)
    .join(' ')
}
