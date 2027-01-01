import type { Modality } from '../schema/content.ts'
import type { ActivityType, LearningEvent } from './events.ts'
import type { InterestProfile, InterestValues } from './interests.ts'
import type { PathwayFamily } from './routes.ts'
import type { Dimension } from './skill-graph.ts'

// What the engine keeps about a learner between sessions. Saved on the device by src/app/storage.
// The adaptive engine team owns these shapes. To add one, extend EngineRecords here and engineRecordsSchema in
// src/app/storage/schema.ts. A change to a released shape also needs an upgrade step in src/app/storage/database.ts.

/** The estimate for one skill, on the same logit scale as item difficulty. */
export interface MasteryRecord {
  skill: string
  ability: number
  /** Standard error of the ability. Large means not sure yet. */
  uncertainty: number
  /** Where the estimate began, from placement or the learner's grade. */
  startAbility: number
  startUncertainty: number
  /** Days until predicted recall falls to one half. */
  halfLife: number
  attempts: number
  /** The last counted answer, in milliseconds since 1970. 0 before the first. */
  lastSeen: number
  /** When the estimate last changed through placement or an answer, or 0. */
  updated: number
  /** Different days with a right answer, and the time of the first right answer on the last of them. */
  successDays: number
  lastSuccess: number
  /** Running sums over the learner's own answers, used to rank strengths (section 5 of the model). */
  information: number
  weighted: number
}

export type Track = 'baseline' | 'stretch' | 'exploration'

/** Something the learner can pick for an exploration item. */
export interface PlanOption {
  course: string
  activity: string
  subject: string
  type: ActivityType
  skill: string
  minutes: number
}

export interface PlanItem {
  id: string
  /** Days since 1970 on this device. */
  day: number
  /** Why the item is in the plan. "check" places a subject that has not been placed yet. */
  kind: Track | 'check'
  type: ActivityType
  /** Left out for a check. */
  course?: string
  activity: string
  subject: string
  /** The skill it was chosen for. */
  skill?: string
  /** The followed path it was chosen for. */
  path?: string
  /** The chosen field or industry it was chosen for. */
  field?: string
  /** The route the learner leans toward, when it was chosen for that. */
  route?: PathwayFamily
  /** For exploration: everything on offer. The item itself is the suggestion. */
  offer?: PlanOption[]
  minutes: number
  /** Shown to the learner. */
  reason: string
  done: boolean
}

export interface PlanRecord {
  created: number
  /** The day it was made for. */
  day: number
  /** Time for that day. */
  minutes: number
  /** How much of its share each track is still owed, in activities. */
  credit: Record<Track, number>
  /** Skills, activities, courses and checks the learner swapped away that day. */
  skipped: string[]
  items: PlanItem[]
}

/** Set when a profile is made, before anything has been measured. */
export interface StartRecord {
  /** The school year to assume, from kindergarten (0) to 12. */
  grade: number
  /** Time to spend a day. */
  minutes?: number
}

/** A mean in which old events count less and less. */
export interface RunningMean {
  sum: number
  weight: number
  /** How many events went in, however old. */
  events: number
  updated: number
}

/** How the learner works. Read it with describeBehavior in behavior.ts. */
export interface BehaviorRecord {
  persistence?: RunningMean
  /** Of the logarithm of the seconds. */
  pace?: RunningMean
  hintUse?: RunningMean
  hintSuccess?: RunningMean
  /** Success above what was expected, per form of presentation. */
  modality?: Partial<Record<Modality, RunningMean>>
}

/** The strength scores at the end of each week, oldest first. */
export type StrengthHistory = { week: number; scores: Record<Dimension, number> }[]

/** One placement answer that counted. */
export interface PlacementAnswer {
  /** Item id. An item that is answered again after a crash replaces its first answer. */
  item: string
  /** The second part of the skill id. */
  domain: string
  difficulty: number
  guess: number
  /** As counted, after help. */
  score: number
}

/** A placement that is not finished. */
export interface PlacementRun {
  subject: string
  /** `reading` is how well the learner read at the start, when known. It decides which answers count. */
  start: { ability: number; uncertainty: number; reading?: number }
  answers: PlacementAnswer[]
}

export interface PlacementResult {
  time: number
  ability: number
  /** Standard error of the ability. */
  uncertainty: number
  /** How many answers counted. */
  items: number
  domains: Record<string, { ability: number; uncertainty: number }>
}

export interface PlacementRecord {
  /** By assessment id. */
  running: Record<string, PlacementRun>
  /** The latest result, by subject id. */
  results: Record<string, PlacementResult>
}

/** What the learner likes. Read it with interestsAt and rankInterests in interests.ts. */
export interface InterestRecord {
  /** As they were at `updated`. They fade from there. */
  values: InterestValues
  /** Inventory ratings behind the type with the fewest. 0 until every type has one. */
  answersPerType: number
  /** Free choices that said something about interest. */
  choices: number
  /** When the inventory was last finished or skipped. */
  inventoryAt?: number
  updated: number
  /** The course chosen last, until enough time was spent there to count. */
  stay?: { course: string; offered: InterestProfile[]; seconds: number }
}

export const PATHWAY_DOUBTS = ['tried', 'not-interested', 'unsafe', 'changed-mind'] as const
/** Why the learner said no to a path. */
export type PathwayDoubt = (typeof PATHWAY_DOUBTS)[number]

/** What the learner decided about a path. A path without one is open like any other. */
export interface PathwayNote {
  /** When they finished its taster. */
  tried?: number
  /** Followed paths come first and lead the harder work in the plan. Dismissed ones are not suggested. */
  choice?: 'followed' | 'dismissed'
  /** Only for a dismissed path, when the learner wants to say. */
  why?: PathwayDoubt
}

/** What the learner decided about a field of study or an industry. One without it is open like any other. */
export interface FieldNote {
  /** Chosen ones always come first and lead the harder work in the plan. Dismissed ones are not suggested. */
  choice: 'followed' | 'dismissed'
}

export const ROUTE_ANSWERS = ['trade', 'technical', 'advanced', 'equal'] as const
/** Which route the learner wants more of after the labs of a lab path, or that all are the same to them. */
export type RouteAnswer = (typeof ROUTE_ANSWERS)[number]

export interface RouteNote {
  answer: RouteAnswer
  time: number
}

/** One of each per learner, saved under its name. */
export interface EngineRecords {
  start: StartRecord
  placement: PlacementRecord
  behavior: BehaviorRecord
  interests: InterestRecord
  strengthHistory: StrengthHistory
  /** Strengths the learner said do not fit. The app does not name them or plan from them. */
  dismissedStrengths: Dimension[]
  /** By pathway id. */
  pathways: Record<string, PathwayNote>
  /** By field id, or "industry." and the industry id. */
  fields: Record<string, FieldNote>
  /** The latest answer for each lab path, by its id. Read it with leansOf in routes.ts. */
  routes: Record<string, RouteNote>
  plan: PlanRecord
  /** When each activity was last finished, by "course.activity". */
  finished: Record<string, number>
  /** Those of them that were only ever finished with the task for a helper left out. */
  leftOut: string[]
}

export interface EngineState {
  mastery: readonly MasteryRecord[]
  records: Partial<EngineRecords>
}

export interface EngineChanges {
  /** These skills are saved and the others are left as they are. */
  mastery?: readonly MasteryRecord[]
  records?: Partial<EngineRecords>
}

/**
 * Turns new events into changes to the estimates. It must be pure: the store runs it inside the transaction
 * that saves the events, so no evidence is saved without being counted, also with several tabs open.
 */
export type Learn = (state: EngineState, events: readonly LearningEvent[]) => EngineChanges
