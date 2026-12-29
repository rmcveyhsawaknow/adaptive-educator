// Pure rules with no renderer imports. Everything in src/engine must run in Node for tests.

/** What kind of work a course asks the learner to do. */
export type CourseKind = 'book' | 'trade' | 'science' | 'history' | 'geography'

/** Rooms that a course asks for by name, because its kind alone does not lead there. */
export const NAMED_ROOMS = [
  'field-station',
  'test-hall',
  'research-lab',
  'grid-control',
  'cleanroom',
  'clinic',
  'hydro-station',
] as const

export type EnvironmentId =
  | 'classroom'
  | 'study-nook'
  | 'workshop'
  | 'science-lab'
  | 'museum'
  | 'world-location'
  | (typeof NAMED_ROOMS)[number]

export interface LearnerSpacePreference {
  /** Book work happens with simulated classmates or in the learner's own space. */
  space: 'shared' | 'private'
}

/** Places the learner in the space that matches the course. Unknown kinds fall back to the study nook. */
export function pickEnvironment(kind: CourseKind, preference: LearnerSpacePreference): EnvironmentId {
  switch (kind) {
    case 'book':
      return preference.space === 'shared' ? 'classroom' : 'study-nook'
    case 'trade':
      return 'workshop'
    case 'science':
      return 'science-lab'
    case 'history':
      return 'museum'
    case 'geography':
      return 'world-location'
    default:
      return 'study-nook'
  }
}
