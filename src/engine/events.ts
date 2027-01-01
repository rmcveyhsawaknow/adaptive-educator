// What a learner did, as evidence for the engine. Saved on the device by src/app/storage/event-log.ts.
// Verbs follow the style of xAPI. Every field is an id, a number or a fixed word: no event may hold free
// text or personal data (docs/privacy.md, P3 and P4). The platform team owns these shapes.

import type { Modality } from '../schema/content.ts'

export type ActivityType = 'lesson' | 'lab' | 'assessment' | 'placement'

/** Where it happened. Placement has no course. */
export interface EventPlace {
  course?: string
  type: ActivityType
  activity: string
}

/**
 * How the app stepped in: another item than the author planned, a hint opened unasked, a worked example, the way
 * back to a prerequisite, or the form that works best put first.
 */
export type Adaptation = 'easier' | 'harder' | 'hint' | 'example' | 'prerequisite' | 'form'

/** One thing the learner looked at on a study model: a view, a step of its process, a part or a setting, by id. */
export interface Exploration {
  /** Id of the file in content/models/. */
  model: string
  what: 'view' | 'step' | 'part' | 'setting'
  object: string
}

/** What every answered item and lab step carries. Section 2 of docs/adaptive/model.md uses all of it. */
interface Scored {
  /** Item or lab step id. */
  object: string
  skills: string[]
  /** In logits. */
  difficulty: number
  /** From 0 to 1, before any hint cost, so the engine can apply its own rule for hints. */
  score: number
  hints: number
  /** 1 for the first try. */
  attempt: number
  seconds: number
  /** The prompt was read aloud or needed no reading. */
  readAloud: boolean
  /** The form the learner used. */
  modality: Modality
}

export type LearningEvent = { time: number } & (
  | ({ verb: 'started' } & EventPlace)
  /** Reached the end. The score is there when the activity has one. */
  | ({
      verb: 'completed'
      seconds: number
      score?: number
      /** A part stayed below its floor or a critical step was missing, so it was not passed, whatever the score. */
      floorMissed?: true
      /** Its task for a helper was left out, because the family may say no. */
      leftOut?: true
      modality?: Modality
    } & EventPlace)
  /** Stopped before the end. */
  | ({
      verb: 'left'
      seconds: number
      /** All that is left is a task for a helper, who may not be there now. */
      waiting?: true
    } & EventPlace)
  | ({
      verb: 'answered'
      /** Chance of being right by guessing: 1 / options for choice, 0 when nothing can be guessed. */
      guess: number
      /** The learner said it has not been learned yet, in place of a guess. */
      notLearned?: boolean
      /** A person beside the learner checked it, and not the app. */
      helper?: true
    } & EventPlace &
      Scored)
  /** Did a lab or task step. */
  | ({ verb: 'performed' } & EventPlace & Scored)
  /** Passed over an item or ran out of time. Never scored. */
  | ({ verb: 'skipped'; object: string; skills: string[]; seconds: number } & EventPlace)
  /**
   * The app changed something to suit the learner. The object is the item or lesson step that was brought in, or
   * the prerequisite skill to go back to.
   */
  | ({ verb: 'adapted'; change: Adaptation; object: string; skills: string[] } & EventPlace)
  /** Set off a hazard in a lab. The object is the hazard id. */
  | ({ verb: 'endangered'; object: string } & EventPlace)
  /** Looked at something on the study model of the activity. Recorded once each time the activity is opened. */
  | ({ verb: 'explored' } & EventPlace & Exploration)
  /** Changed the input of an industry example. Recorded once each time the example is opened. */
  | { verb: 'tried'; course: string; example: string; industry: string }
  /** Made a free choice, which shows interest against what else was on offer. */
  | {
      verb: 'chose'
      among: 'course' | 'plan-item' | 'pathway' | 'subject' | 'space' | 'modality' | 'widget'
      object: string
      /** Every id on offer, the chosen one included. */
      offered: string[]
    }
)

export type LearningVerb = LearningEvent['verb']

/**
 * Totals of older events for one week. Answers and steps are added up by skill. What was finished, chosen or
 * set off keeps its id in `object`, so the app never forgets it.
 */
export interface EventSummary {
  /** Weeks since the one that holds 1 January 1970, starting on Monday, in the time zone of the device. */
  week: number
  verb: LearningVerb
  /** Course id, or empty. */
  course: string
  /** Skill id, or empty. An event with several skills counts once for each. */
  skill: string
  /** For completed: type and activity, such as "lesson.one-part". For chose: the choice. For adapted: the change. For explored: the study model and the kind of thing. For tried: the industry and the example. Otherwise empty. */
  object: string
  count: number
  /** How many of them had a score. */
  scored: number
  score: number
  /** The highest score, for completed activities that have one. Leaves out tries that missed a floor. */
  best?: number
  seconds: number
  hints: number
}

export function weekOf(time: number): number {
  const day = Math.floor((time - new Date(time).getTimezoneOffset() * 60_000) / 86_400_000)
  // 1 January 1970 was a Thursday.
  return Math.floor((day + 3) / 7)
}

function objectOf(event: LearningEvent): string {
  switch (event.verb) {
    case 'completed':
      return `${event.type}.${event.activity}`
    case 'chose':
      return `${event.among}.${event.object}`
    case 'adapted':
      return event.change
    case 'explored':
      return `${event.model}.${event.what}`
    case 'tried':
      return `${event.industry}.${event.example}`
    case 'endangered':
      return `${event.activity}.${event.object}`
    default:
      return ''
  }
}

/** Adds events to the totals and returns only the rows that changed. */
export function summarize(
  events: readonly LearningEvent[],
  totals: readonly EventSummary[],
): EventSummary[] {
  const keyOf = (row: Pick<EventSummary, 'week' | 'verb' | 'course' | 'skill' | 'object'>) =>
    [row.week, row.verb, row.course, row.skill, row.object].join('|')
  const known = new Map(totals.map((row) => [keyOf(row), row]))
  const changed = new Map<string, EventSummary>()
  for (const event of events) {
    const score = 'score' in event ? event.score : undefined
    const skills = 'skills' in event && event.skills.length > 0 ? event.skills : ['']
    for (const skill of skills) {
      const group = {
        week: weekOf(event.time),
        verb: event.verb,
        course: ('course' in event && event.course) || '',
        skill,
        object: objectOf(event),
      }
      const key = keyOf(group)
      const row = changed.get(key) ??
        known.get(key) ?? { ...group, count: 0, scored: 0, score: 0, seconds: 0, hints: 0 }
      changed.set(key, {
        ...row,
        count: row.count + 1,
        scored: row.scored + (score === undefined ? 0 : 1),
        score: row.score + (score ?? 0),
        ...(event.verb === 'completed' &&
          score !== undefined &&
          !event.floorMissed && { best: Math.max(row.best ?? 0, score) }),
        seconds: row.seconds + ('seconds' in event ? event.seconds : 0),
        hints: row.hints + ('hints' in event ? event.hints : 0),
      })
    }
  }
  return [...changed.values()]
}
