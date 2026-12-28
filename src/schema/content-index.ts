import type { Course, Pathway, Subject } from './content.ts'
import type { Coverage } from './coverage.ts'
import type { StateCode, StateSubject } from './state-names.ts'
import type { StateFacts } from './states.ts'

/** What the app knows about every course before it opens one. */
export interface CourseCard extends Pick<
  Course,
  | 'id'
  | 'status'
  | 'subject'
  | 'title'
  | 'summary'
  | 'gradeBand'
  | 'environment'
  | 'skills'
  | 'interests'
  | 'minutes'
> {
  activities: {
    type: 'lesson' | 'lab' | 'assessment'
    id: string
    title: string
    minutes: number
    /** The main one first. */
    skills: string[]
    /** From 0 to 1. A lesson has none. */
    passScore?: number
  }[]
}

/** What the app knows about every pathway before it opens one. */
export interface PathwayCard extends Pick<
  Pathway,
  'id' | 'title' | 'summary' | 'family' | 'aptitudes' | 'interests'
> {
  /** Skills of all stages, in learning order. */
  skills: string[]
  /** The parts are labs, each as "course.lab". */
  project?: { title: string; parts: string[] }
}

export interface ContentIndex {
  subjects: Subject[]
  /** Subjects with a placement check, and the item banks it is made of, from the lowest grades up. */
  placements: { subject: string; banks: string[] }[]
  /** Subjects that have a file of skills. */
  skills: string[]
  /** Museum wings that the courses use. */
  wings: string[]
  /** Journeys on the globe that the courses use. */
  journeys: string[]
  /** Study models that the courses show. */
  models: string[]
  courses: CourseCard[]
  /** Everything needed to rank pathways without opening their files. */
  pathways: PathwayCard[]
}

type CoverageEntry = NonNullable<Coverage['subjects'][StateSubject]>[number]
/** The page counts what is covered and names what is missing. */
export type CoverageCount = Omit<CoverageEntry, 'covered' | 'part' | 'courses'> & {
  covered: number
  part: number
  courses: { id: string; title: string }[]
}
export interface StateCoverage {
  compared: string
  subjects: Partial<Record<StateSubject, CoverageCount[]>>
}

/** The facts about each state, by postal code, with the shared standards by name. */
export type StateList = Partial<Record<StateCode, StateFacts & { coverage?: StateCoverage }>>
