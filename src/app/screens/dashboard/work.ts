// What a learner has made and passed, for the pages about paths and the portfolio.
import type { LabTries, LabTry } from '../../../engine/labs.ts'
import type { CourseCard, PathwayCard } from '../../../schema/content-index.ts'
import type { ActivityRoute } from '../../router.ts'
import type { AppContext } from '../../screen.ts'

type Activity = CourseCard['activities'][number]

/** The best score of each lab and assessment, by "course.activity". Leaves out tries that missed a floor. */
export type Results = ReadonlyMap<string, number>

/** Every activity in the app by "course.activity". */
export const activitiesOf = (courses: readonly CourseCard[]) =>
  new Map(
    courses.flatMap(({ id, activities }) =>
      activities.map((activity): [string, Activity] => [`${id}.${activity.id}`, activity]),
    ),
  )

/** Trying again can only raise a result. Older events are kept as weekly totals, which hold the best score. */
export async function resultsOf(store: AppContext['store'], learner: string): Promise<Results> {
  const [events, totals] = await Promise.all([store.events(learner), store.eventSummaries(learner)])
  const best = new Map<string, number>()
  const add = (key: string, score: number) => best.set(key, Math.max(score, best.get(key) ?? 0))
  for (const event of events)
    if (event.verb === 'completed' && event.course && event.score !== undefined && !event.floorMissed)
      add(`${event.course}.${event.activity}`, event.score)
  for (const { verb, course, object, best: score } of totals)
    if (verb === 'completed' && course && score !== undefined)
      add(`${course}.${object.slice(object.indexOf('.') + 1)}`, score)
  return best
}

/** How each lab went so far. Nothing new is stored for it. */
export function labTries(
  activities: ReadonlyMap<string, Activity>,
  finished: Readonly<Record<string, number>> = {},
  results: Results,
): LabTries {
  return new Map(
    Object.entries(finished).flatMap(([key, time]): [string, LabTry][] => {
      const activity = activities.get(key)
      if (activity?.type !== 'lab') return []
      return [[key, { time, passed: hasPassed(activity.passScore, results.get(key)) }]]
    }),
  )
}

/** Rounding may not cost anyone a pass, as in the lab itself. */
export const hasPassed = (passScore: number | undefined, best: number | undefined) =>
  passScore !== undefined && best !== undefined && best >= passScore - 1e-9

export interface ProjectPart {
  title: string
  minutes: number
  route: ActivityRoute
  passScore: number
  best: number | undefined
  passed: boolean
}

export function projectParts(
  parts: NonNullable<PathwayCard['project']>['parts'],
  activities: ReadonlyMap<string, Activity>,
  results: Results,
): ProjectPart[] {
  return parts.flatMap((key) => {
    const lab = activities.get(key)
    if (!lab) return []
    const best = results.get(key)
    const { title, minutes, id, passScore = 0 } = lab
    const course = key.slice(0, key.indexOf('.'))
    return [
      {
        title,
        minutes,
        route: { name: 'lab', course, id },
        passScore,
        best,
        passed: hasPassed(passScore, best),
      },
    ]
  })
}

/** As the lab says it. A miss is rounded down, so nobody reads 80 percent when 80 was needed and not reached. */
export const percent = (share: number, passed = true) =>
  `${passed ? Math.round(share * 100) : Math.floor(share * 100 + 1e-9)}%`
