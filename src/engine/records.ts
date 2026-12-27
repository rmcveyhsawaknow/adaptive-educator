import type { LearningEvent } from './events.ts'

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

export interface PlanItem {
  id: string
  /** Why the item is in the plan. "check" places a subject that has not been placed yet. */
  kind: 'baseline' | 'stretch' | 'exploration' | 'check'
  course?: string
  activity?: string
  subject?: string
  /** Shown to the learner. */
  reason: string
  done: boolean
}

export interface PlanRecord {
  created: number
  items: PlanItem[]
}

/** Set when a profile is made, before anything has been measured. */
export interface StartRecord {
  /** The school year to assume, from kindergarten (0) to 12. */
  grade: number
}

/** One of each per learner, saved under its name. */
export interface EngineRecords {
  start: StartRecord
  plan: PlanRecord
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
