// Which kind of path the learner leans toward, from what they chose after labs. See docs/adaptive/model.md,
// section 17. It only orders. Every route stays open, and the basics never depend on it.
import type { CatalogCourse, CatalogPathway } from './catalog.ts'
import type { EngineRecords, RouteAnswer } from './records.ts'

export const FAMILIES = ['trade', 'technical', 'advanced'] as const
export type PathwayFamily = (typeof FAMILIES)[number]

/** What learners read in a sentence, such as "the trade route". */
export const ROUTE_LABELS: Record<PathwayFamily, string> = {
  trade: 'trade',
  technical: 'technical',
  advanced: 'study',
}

/** The numbers of the specification. Change docs/adaptive/model.md first. */
export const ROUTE = {
  /** A choice counts half after so many days, because people change. */
  halfLifeDays: 180,
  /** With n choices the lean has n / (n + doubt) of its full size. */
  doubt: 1,
  /** How much a full lean adds to the match of a pathway. */
  pathway: 0.4,
} as const

export type Leans = Record<PathwayFamily, number>

const DAY = 86_400_000
const each = (value: (family: PathwayFamily) => number) =>
  Object.fromEntries(FAMILIES.map((family) => [family, value(family)])) as Leans

/**
 * From -0.5 to 1 for each route. 0 is no lean, and the three add up to 0. "All the same" counts for each route
 * alike, so it makes the lean fainter.
 */
export function leansOf(routes: EngineRecords['routes'] | undefined, time: number): Leans {
  const answers = Object.values(routes ?? {}).map(({ answer, time: given }) => ({
    answer,
    weight: 2 ** (-Math.max(0, time - given) / DAY / ROUTE.halfLifeDays),
  }))
  const total = answers.reduce((sum, { weight }) => sum + weight, 0)
  if (!total) return each(() => 0)
  const size = (1.5 * total) / (total + ROUTE.doubt)
  return each((family) => {
    const chosen = answers.reduce(
      (sum, { answer, weight }) => sum + (answer === family ? weight : answer === 'equal' ? weight / 3 : 0),
      0,
    )
    const lean = size * (chosen / total - 1 / 3)
    // Rounding must not make a lean out of three equal answers.
    return Math.abs(lean) < 1e-9 ? 0 : lean
  })
}

/** How often each answer was given. */
export const routeCounts = (routes: EngineRecords['routes'] | undefined): Record<RouteAnswer, number> => {
  const counts = { trade: 0, technical: 0, advanced: 0, equal: 0 }
  for (const { answer } of Object.values(routes ?? {})) counts[answer]++
  return counts
}

export interface Lean {
  route: PathwayFamily
  /** Above 0. */
  size: number
}

/** Finds the route that a skill or an activity is on, among those the learner leans toward. */
export class Routes {
  readonly leans: Leans
  readonly #skills: Record<PathwayFamily, ReadonlySet<string>>

  constructor(
    pathways: readonly CatalogPathway[] | undefined,
    records: Partial<EngineRecords>,
    time: number,
  ) {
    this.leans = leansOf(records.routes, time)
    const skillsOf = (family: PathwayFamily) =>
      new Set(
        // Without a lean nothing is looked up.
        this.leans[family] > 0
          ? (pathways ?? []).filter((path) => path.family === family).flatMap(({ skills }) => skills)
          : [],
      )
    this.#skills = {
      trade: skillsOf('trade'),
      technical: skillsOf('technical'),
      advanced: skillsOf('advanced'),
    }
  }

  /** The strongest lean among the routes whose pathways have the skill. */
  ofSkill(skill: string): Lean | undefined {
    return this.#strongest(FAMILIES.filter((family) => this.#skills[family].has(skill)))
  }

  /** A trade course is on the trade route, and no other course is. */
  ofActivity(course: Pick<CatalogCourse, 'trade'>, skill: string): Lean | undefined {
    if (course.trade) return this.#strongest(['trade'])
    return this.#strongest(
      FAMILIES.filter((family) => family !== 'trade' && this.#skills[family].has(skill)),
    )
  }

  #strongest(families: readonly PathwayFamily[]): Lean | undefined {
    let best: Lean | undefined
    for (const route of families) {
      const size = this.leans[route]
      if (size > (best?.size ?? 0)) best = { route, size }
    }
    return best
  }
}
