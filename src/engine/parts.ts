// The result of an assessment across several disciplines, such as the engineering capstone. Being strong in one
// does not make up for another. See docs/adaptive/model.md, section 15.

export const PARTS = {
  /** With fewer points than this in a part, one slip decides about it. The content check asks for them. */
  minPoints: 4,
  /** Skills named to review in each part. */
  review: 3,
} as const

/** A discipline. It covers every skill whose id starts with one of the domains. */
export interface Part {
  id: string
  title: string
  /** The first two parts of the skill ids, such as "engineering.fluids". */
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

export const covers = ({ domains }: Pick<Part, 'domains'>, skill: string): boolean =>
  domains.some((domain) => skill === domain || skill.startsWith(`${domain}.`))

/** One result for each part, in their order. A task that needs two disciplines counts in both. */
export function scoreParts(parts: readonly Part[], answers: readonly Scored[]): PartResult[] {
  return parts.map((part) => {
    const mine = answers.filter(({ skills }) => skills.some((skill) => covers(part, skill)))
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
  results.filter(({ reached }) => !reached).sort((a, b) => (a.score ?? 0) - (b.score ?? 0))

/** What the result says first, in one or two sentences. */
export function partsSummary(results: readonly PartResult[]): string {
  const weak = toStrengthen(results)
  if (!weak.length) return `You reached the goal in all ${results.length} parts.`
  const names = (list: readonly PartResult[]) => {
    const titles = list.map(({ part }) => part.title)
    return titles.length < 2 ? titles.join() : `${titles.slice(0, -1).join(', ')} and ${titles.at(-1)}`
  }
  const good = results.filter(({ reached }) => reached)
  return `${good.length ? `You reached the goal in ${names(good)}. ` : ''}Strengthen ${names(weak)} before you try again.`
}
