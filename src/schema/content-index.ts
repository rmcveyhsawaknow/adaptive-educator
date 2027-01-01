import type { Course, LabPath, Pathway, Source, Subject } from './content.ts'
import type { Coverage } from './coverage.ts'
import type { Example, Field, Industry, NeedDriver, NeedRecord } from './fields.ts'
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
    /** It ends with a task that a person beside the learner checks. */
    helper?: true
    /** The family may leave that task out. */
    optional?: true
  }[]
  /** Fields of study that list it. */
  fields?: string[]
  /** People who use what it teaches, each with an industry. */
  people?: Course['people']
  /** Questions from an industry. */
  examples?: Pick<Example, 'id' | 'title' | 'industry'>[]
}

/** What the app knows about every pathway before it opens one. */
export interface PathwayCard extends Pick<
  Pathway,
  'id' | 'title' | 'summary' | 'family' | 'aptitudes' | 'interests'
> {
  /** Fields of study that list it. */
  fields?: string[]
  /** Skills of all stages, in learning order. */
  skills: string[]
  /** The parts are labs, each as "course.lab". */
  project?: { title: string; parts: string[] }
}

/** A theme with one lab for each route. The labs are "course.lab", easiest first, from published courses only. */
export interface LabPathCard extends Pick<LabPath, 'id' | 'title' | 'summary'> {
  routes: Record<Pathway['family'], { pathway: string; labs: string[] }>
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
  labPaths: LabPathCard[]
}

type CoverageEntry = NonNullable<Coverage['subjects'][StateSubject]>[number]
/** The page counts what is covered and names what is missing. */
export type CoverageCount = Omit<CoverageEntry, 'covered' | 'helper' | 'part' | 'courses'> & {
  covered: number
  /** Covered with a task that a helper checks. */
  helper?: number
  part: number
  courses: { id: string; title: string }[]
}
export interface StateCoverage {
  compared: string
  /** The state's own documents could not be read, so its list may have mistakes. */
  unproven?: true
  subjects: Partial<Record<StateSubject, CoverageCount[]>>
}

/** The facts about each state, by postal code, with the shared standards by name. */
export type StateList = Partial<Record<StateCode, StateFacts & { coverage?: StateCoverage }>>

/** Codes covered in full, codes covered in part, all codes, and codes covered with a task that a helper checks. */
export type StandardsCount = [covered: number, part: number, total: number, helper?: number]

/** What a standard that is not covered in full still needs (scripts/standards-gaps.ts). */
export type Need =
  | 'waiting'
  | 'written'
  | 'deepen'
  | 'state-adds'
  | 'both'
  | 'no-course'
  | 'unlinked'
  | 'state-only'
  | 'repeated'
  | 'out'
/** The standards of each state that are left, by subject and grades. They say how many need what, and how many there are. */
export type StandardsLeft = Partial<
  Record<
    StateCode,
    Partial<
      Record<StateSubject, { grades: number[]; total: number; left: Partial<Record<Need, number>> }[]>
    >
  >
>

/** The report on state standards in short (scripts/alignment.ts), for the page about it. */
export interface AlignmentReport {
  /** The day the report was made. */
  written: string
  /** Published courses that were compared. */
  published: number
  /** Career programs that the trades courses were compared with. */
  programs: number
  /** All compared courses, with the few that are not published. `codes` counts the standards they name, and `full` those taught, practiced and tested. */
  groups: { name: string; courses: number; full: number; codes: number }[]
  /** Percent of the codes that are covered in the state in the middle. `helper` needs a task that a helper checks. */
  middle: { subject: StateSubject; full: number; helper: number; part: number }[]
  /** The counts stand in the order of `middle`. Null when a state could not be compared. */
  states: { id: StateCode; counts: (StandardsCount | null)[] }[]
}

/** All fields, industries and numbers in one file, which the page about them and the engine read. */
export interface FieldList {
  /** Their courses and pathways are in the index, where each card names its fields. */
  fields: Omit<Field, '$schema' | 'courses' | 'pathways'>[]
  industries: Omit<Industry, '$schema'>[]
  /** The sources of a number or a driver are keys of `sources`. */
  need: NeedRecord[]
  drivers: NeedDriver[]
  sources: Record<string, Source>
}

/** What a list of labs shows beside the title, by "course.lab". */
export type LabCards = Record<string, { summary: string; picture?: true }>
