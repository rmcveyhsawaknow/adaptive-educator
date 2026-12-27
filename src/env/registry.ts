import {
  pickEnvironment,
  type CourseKind,
  type EnvironmentId,
  type LearnerSpacePreference,
} from '../engine/environment'
import type { Course, Lesson } from '../schema/content'
import type { EnvironmentContext, Stage } from './core/stage'
import { interactive, type InteractionHost, type InteractiveEnvironment } from './interaction/interactive'

/** What a course can ask of a room. The ids come from course data, so a room must accept ones it does not know. */
export interface RoomRequest {
  /** A theme, such as a museum wing or a historic site. */
  variant?: string
  /** The station to start at, such as "welding-booth". */
  bay?: string
}

export interface Place extends RoomRequest {
  environment: EnvironmentId
}

/** What each file in `rooms/` exports. */
export interface RoomModule {
  create(
    context: EnvironmentContext,
    request: RoomRequest,
  ): Promise<InteractiveEnvironment> | InteractiveEnvironment
}

export type Rooms = Partial<Record<EnvironmentId, () => Promise<RoomModule>>> &
  Record<'study-nook', () => Promise<RoomModule>>

/** Every room that is built. Each one is its own download. A kind without a room yet uses the study nook. */
export const ROOMS: Rooms = {
  'study-nook': () => import('./rooms/study-nook'),
}

/** The part of a course and its lesson, lab or assessment that says where it happens. */
export interface Setting {
  course: Pick<Course, 'environment'>
  /** Set by a lesson or lab that happens somewhere else in the room than the course does. */
  place?: Lesson['place']
}

/** Works out where an activity happens, from course data and the learner's choice of space. */
export function placeFor({ course, place }: Setting, preference: LearnerSpacePreference): Place {
  const { kind, variant, bay } = { ...course.environment, ...place }
  return { environment: pickEnvironment(kind as CourseKind, preference), variant, bay }
}

/** Moves the learner between rooms as activities start. */
export class EnvironmentGuide {
  readonly #stage: Stage
  readonly #host: InteractionHost
  readonly #preference: () => LearnerSpacePreference
  readonly #rooms: Rooms
  /** The latest request, whether it is still loading or already on screen. */
  #latest: { key: string; entered: Promise<boolean> } | null = null

  /** `preference` is read each time an activity starts, so a change applies from the next one. */
  constructor(
    stage: Stage,
    host: InteractionHost,
    preference: () => LearnerSpacePreference,
    rooms: Rooms = ROOMS,
  ) {
    this.#stage = stage
    this.#host = host
    this.#preference = preference
    this.#rooms = rooms
  }

  /**
   * Takes the learner to the place for an activity, and stays when they are already there. Resolves to false
   * when a later call replaced this one. When loading fails it rejects and the learner stays where they are.
   */
  enter(setting: Setting): Promise<boolean> {
    const place = placeFor(setting, this.#preference())
    const key = JSON.stringify([place.environment, place.variant, place.bay])
    if (key === this.#latest?.key) return this.#latest.entered
    const load = this.#roomFor(place)
    const entered = this.#stage.goTo(
      interactive(async (context) => (await load()).create(context, place), this.#host),
    )
    const request = { key, entered }
    this.#latest = request
    entered.catch(() => {
      if (this.#latest === request) this.#latest = null // so that a retry loads again
    })
    return entered
  }

  /** Downloads the code of the next activity's room ahead of time. A failure waits until `enter` needs it. */
  prepare(setting: Setting): void {
    this.#roomFor(placeFor(setting, this.#preference()))().catch(() => {})
  }

  #roomFor({ environment }: Place) {
    return this.#rooms[environment] ?? this.#rooms['study-nook']
  }
}
