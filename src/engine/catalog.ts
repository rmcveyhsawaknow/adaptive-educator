// What the app can offer, in the few fields the engine needs. The app builds it from the published content.
import type { ActivityType } from './events.ts'
import type { InterestProfile, ProfileOf } from './interests.ts'
import type { PathwayFamily } from './routes.ts'

export interface CatalogActivity {
  type: Exclude<ActivityType, 'placement'>
  id: string
  /** What it teaches, the main skill first. */
  skills: readonly string[]
  minutes: number
  /** It ends with a task that a person beside the learner checks. */
  helper?: boolean
}

export interface CatalogCourse {
  id: string
  subject: string
  /** A course that leads to a trade. One is always on offer to explore. */
  trade: boolean
  /** Left out when it is the same as for the subject. */
  interests?: InterestProfile
  /** Ids of the fields of study that list it. */
  fields?: readonly string[]
  /** In the order of the course. */
  activities: readonly CatalogActivity[]
}

export interface CatalogSubject {
  id: string
  /** As the learner reads it inside a sentence, such as "math". */
  name: string
  interests?: InterestProfile
  /** Its placement assessment, when there is one. */
  placement?: { id: string; minutes: number }
}

export interface CatalogPathway {
  id: string
  title: string
  family: PathwayFamily
  interests?: InterestProfile
  /** In learning order. */
  skills: readonly string[]
}

/** A theme with labs for each route. The cards of the content index have it. */
export interface CatalogLabPath {
  id: string
  /** The labs are "course.lab". */
  routes: Record<PathwayFamily, { pathway: string; labs: readonly string[] }>
}

/** A field of study or an industry. `fieldProfiles` in fit.ts makes them. */
export interface CatalogField {
  /** The key of its note in the learner's records. */
  id: string
  kind: 'field' | 'industry'
  title: string
  /** In learning order. */
  skills: readonly string[]
}

export interface Catalog {
  /** Checked for placement in this order, so reading comes first. */
  subjects: readonly CatalogSubject[]
  /** Published courses only. */
  courses: readonly CatalogCourse[]
  pathways?: readonly CatalogPathway[]
  labPaths?: readonly CatalogLabPath[]
  fields?: readonly CatalogField[]
}

/** Finds the interest profile of a course, subject or pathway. */
export function profilesOf({ subjects, courses, pathways = [] }: Catalog): ProfileOf {
  const bySubject = new Map(subjects.map(({ id, interests }) => [id, interests]))
  const byCourse = new Map(
    courses.map(({ id, subject, interests }) => [id, interests ?? bySubject.get(subject)]),
  )
  const byPathway = new Map(pathways.map(({ id, interests }) => [id, interests]))
  return (among, id) => {
    if (among === 'course') return byCourse.get(id)
    if (among === 'subject') return bySubject.get(id)
    return among === 'pathway' ? byPathway.get(id) : undefined
  }
}
