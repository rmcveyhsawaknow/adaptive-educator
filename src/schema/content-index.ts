import type { Course, Subject } from './content.ts'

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
  }[]
}

export interface ContentIndex {
  subjects: Subject[]
  /** Subjects that have a file of skills. */
  skills: string[]
  /** Museum wings that the courses use. */
  wings: string[]
  courses: CourseCard[]
}
