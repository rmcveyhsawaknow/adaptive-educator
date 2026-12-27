// What a learner did, as evidence for the engine. Saved on the device by src/app/storage/event-log.ts.
// Verbs follow the style of xAPI. Every field is an id, a number or a fixed word: no event may hold free
// text or personal data (docs/privacy.md, P3 and P4). The platform team owns these shapes.

export type ActivityType = 'lesson' | 'lab' | 'assessment' | 'placement'

/** Where it happened. Placement has no course. */
export interface EventPlace {
  course?: string
  type: ActivityType
  activity: string
}

interface Scored {
  /** Item or lab step id. */
  object: string
  skills: string[]
  /** From 0 to 1, after the cost of hints. */
  score: number
  seconds: number
  hints: number
  /** 1 for the first try. */
  attempt: number
}

export type LearningEvent = { time: number } & (
  | ({ verb: 'started' } & EventPlace)
  /** Reached the end. The score is there when the activity has one. */
  | ({ verb: 'completed'; seconds: number; score?: number } & EventPlace)
  /** Stopped before the end. */
  | ({ verb: 'left'; seconds: number } & EventPlace)
  | ({
      verb: 'answered'
      /** Rasch difficulty of the item in logits. */
      difficulty: number
      /** The learner said it has not been learned yet, in place of a guess. */
      notLearned?: boolean
    } & EventPlace &
      Scored)
  /** Did a lab or task step. */
  | ({ verb: 'performed' } & EventPlace & Scored)
  /** Set off a hazard in a lab. The object is the hazard id. */
  | ({ verb: 'endangered'; object: string } & EventPlace)
  /** Made a free choice, which shows interest. */
  | {
      verb: 'chose'
      among: 'course' | 'plan-item' | 'pathway' | 'subject' | 'space' | 'modality' | 'widget'
      object: string
    }
)

export type LearningVerb = LearningEvent['verb']

/** Totals of older events: one row per day, verb, course and skill. */
export interface EventSummary {
  /** Whole days since 1970 in the time zone of the device. */
  day: number
  verb: LearningVerb
  /** Course id, or empty. */
  course: string
  /** Skill id, or empty. An event with several skills counts once for each. */
  skill: string
  count: number
  score: number
  seconds: number
  hints: number
}

export function dayOf(time: number): number {
  return Math.floor((time - new Date(time).getTimezoneOffset() * 60_000) / 86_400_000)
}

/** Adds events to the totals and returns only the rows that changed. */
export function summarize(
  events: readonly LearningEvent[],
  totals: readonly EventSummary[],
): EventSummary[] {
  const keyOf = (row: Pick<EventSummary, 'day' | 'verb' | 'course' | 'skill'>) =>
    [row.day, row.verb, row.course, row.skill].join('|')
  const known = new Map(totals.map((row) => [keyOf(row), row]))
  const changed = new Map<string, EventSummary>()
  for (const event of events) {
    const skills = 'skills' in event && event.skills.length > 0 ? event.skills : ['']
    for (const skill of skills) {
      const group = {
        day: dayOf(event.time),
        verb: event.verb,
        course: ('course' in event && event.course) || '',
        skill,
      }
      const key = keyOf(group)
      const row = changed.get(key) ??
        known.get(key) ?? { ...group, count: 0, score: 0, seconds: 0, hints: 0 }
      changed.set(key, {
        ...row,
        count: row.count + 1,
        score: row.score + (('score' in event && event.score) || 0),
        seconds: row.seconds + ('seconds' in event ? event.seconds : 0),
        hints: row.hints + ('hints' in event ? event.hints : 0),
      })
    }
  }
  return [...changed.values()]
}
