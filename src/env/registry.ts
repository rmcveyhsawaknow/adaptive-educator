import {
  pickEnvironment,
  type CourseKind,
  type EnvironmentId,
  type LearnerSpacePreference,
} from '../engine/environment'
import type { Course, GradeBand, Lesson } from '../schema/content'
import type { EnvironmentContext, Stage } from './core/stage'
import type { InteractionHost, InteractiveEnvironment } from './interaction/interactive'
import type { World } from './interaction/world'

// No three.js here, not even through another file. The flat view uses the rooms' worlds without it.

/** What a course can ask of a room. The ids come from course data, so a room must accept ones it does not know. */
export interface RoomRequest {
  /** A theme, such as a museum wing or a historic site. */
  variant?: string
  /** The station to start at, such as "welding-booth". */
  bay?: string
  /** Rooms that seat other people match their age to it. */
  gradeBand?: GradeBand
}

export interface Place extends RoomRequest {
  environment: EnvironmentId
}

/** `rooms/<name>.world.ts`: what is in the room and what can be done there. It must not import three.js. */
export interface WorldModule {
  createWorld(request: RoomRequest): World
}

/** `rooms/<name>.ts`: how the room looks. It draws the world it is given and does not make its own. */
export interface SceneModule {
  create(
    context: EnvironmentContext,
    request: RoomRequest,
    world: World,
  ): Promise<InteractiveEnvironment> | InteractiveEnvironment
}

/** The two halves of a room. Each is its own download. */
export interface Room {
  world(): Promise<WorldModule>
  scene(): Promise<SceneModule>
  /** Looks different for each grade band, so it is built again when the band changes. */
  followsGradeBand?: boolean
}

export type Rooms = Partial<Record<EnvironmentId, Room>> & Record<'study-nook', Room>

/** Every room that is built. A kind without a room yet uses the study nook. */
export const ROOMS: Rooms = {
  classroom: {
    world: () => import('./rooms/classroom.world'),
    scene: () => import('./rooms/classroom'),
    followsGradeBand: true,
  },
  'study-nook': {
    world: () => import('./rooms/study-nook.world'),
    scene: () => import('./rooms/study-nook'),
  },
}

/** The part of a course and its lesson, lab or assessment that says where it happens. */
export interface Setting {
  course: Pick<Course, 'environment'> & Partial<Pick<Course, 'gradeBand'>>
  /** Set by a lesson or lab that happens somewhere else in the room than the course does. */
  place?: Lesson['place']
}

/** Works out where an activity happens, from course data and the learner's choice of space. */
export function placeFor({ course, place }: Setting, preference: LearnerSpacePreference): Place {
  const { kind, variant, bay } = { ...course.environment, ...place }
  return {
    environment: pickEnvironment(kind as CourseKind, preference),
    variant,
    bay,
    gradeBand: course.gradeBand,
  }
}

/** The room that is used for a kind of environment. */
export function roomFor(
  environment: EnvironmentId,
  rooms: Rooms = ROOMS,
): { id: EnvironmentId; room: Room } {
  const room = rooms[environment]
  return room ? { id: environment, room } : { id: 'study-nook', room: rooms['study-nook'] }
}

/** Moves the learner between rooms as activities start. It must be the only caller of `stage.goTo`. */
export class EnvironmentGuide {
  readonly #stage: Stage
  readonly #host: InteractionHost
  readonly #preference: () => LearnerSpacePreference
  readonly #rooms: Rooms
  /** The room on screen. */
  #here: string | null = null
  #moving: { to: string; entered: Promise<boolean> } | null = null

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
   * Takes the learner to the place for an activity, and leaves the room untouched when they are already there.
   * Resolves to false when a later call replaced this one. When loading fails it rejects, the learner stays
   * where they are, and the same call can be made again. Some browsers
   * never retry a file that failed once, so after a second failure offer to reload the page.
   */
  enter(setting: Setting): Promise<boolean> {
    const { environment, ...request } = placeFor(setting, this.#preference())
    const { id, room } = roomFor(environment, this.#rooms)
    const to = JSON.stringify([
      id,
      request.variant,
      request.bay,
      room.followsGradeBand && request.gradeBand,
    ])
    if (this.#moving?.to === to) return this.#moving.entered
    if (this.#here === to) {
      this.#stage.cancelLoading()
      this.#moving = null
      return Promise.resolve(true)
    }

    const entered = this.#stage
      .goTo(async (context) => {
        const [{ interactive }, { createWorld }, { create }] = await Promise.all([
          import('./interaction/interactive'),
          room.world(),
          room.scene(),
        ])
        return interactive((inner) => create(inner, request, createWorld(request)), this.#host)(context)
      })
      .then(
        (arrived) => {
          if (arrived) this.#here = to
          if (this.#moving === moving) this.#moving = null
          return arrived
        },
        (error: unknown) => {
          if (!this.#stage.occupied) this.#here = null
          if (this.#moving === moving) this.#moving = null
          throw error
        },
      )
    const moving = { to, entered }
    this.#moving = moving
    return entered
  }

  /** Downloads the code of the next activity's room ahead of time. A failure waits until `enter` needs it. */
  prepare(setting: Setting): void {
    if (!navigator.onLine) return
    const { room } = roomFor(placeFor(setting, this.#preference()).environment, this.#rooms)
    Promise.all([room.world(), room.scene()]).catch(() => {})
  }
}
