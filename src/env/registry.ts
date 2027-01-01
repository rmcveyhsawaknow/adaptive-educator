import {
  pickEnvironment,
  type CourseKind,
  type EnvironmentId,
  type LearnerSpacePreference,
} from '../engine/environment'
import type { Course, GradeBand, Lab, Lesson } from '../schema/content'
import type { EnvironmentContext } from './core/stage'
import type { Site } from './equipment/site'
import type { InteractiveEnvironment, InteractiveLoader } from './interaction/interactive'
import type { World } from './interaction/world'
import type { Wing } from './museum/wing'
import type { Journey } from './places/journey'
import type { StudyRequest } from './study/world'
import type { PlaceToShow, PlaceView } from './place-view'

// No three.js here, not even through another file. The flat view uses the rooms' worlds without it.

/** What a course can ask of a room. The ids come from course data, so a room must accept ones it does not know. */
export interface RoomRequest {
  /** A theme, such as a museum wing or a historic site. */
  variant?: string
  /** The station to start at, such as "welding-booth". */
  bay?: string
  /** Rooms that seat other people match their age to it. */
  gradeBand?: GradeBand
  /** What a lab works with. Rooms with equipment set these out instead of their usual tools. */
  materials?: Lab['materials']
  /** What the museum shows. */
  wing?: Wing
  /** The places on the globe, and the sites that can be visited. */
  journey?: Journey
  /** The study model that stands in the room. */
  study?: StudyRequest
  /** Opens at the study model, also when there are other things to work with. */
  modelFirst?: boolean
  /** Turns the `src` of a picture in the wing or the journey into an address. */
  media?: (src: string) => string
  /** Makes a button that reads words aloud, when the device has a voice. The room never waits for it. */
  listen?: Listen
}

export interface Voice {
  element: HTMLElement
  stop(): void
  release(): void
}
export type Listen = (words: () => string) => Promise<Voice | undefined>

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
  /** What the scene downloads only for a lab: the table with its materials. */
  table?(materials: Lab['materials']): Promise<unknown>
  /** What else the room is built from, apart from the variant and bay. It is built again when one changes. */
  follows?: ('gradeBand' | 'materials' | 'wing' | 'journey')[]
  /** Words that stand beside the room in 3D and in 2D. */
  words?(): Promise<{
    mountWords(root: HTMLElement, world: World, request: RoomRequest): () => void
  }>
  /** What the learner can set up to their own liking, and where: `name: [thing, property]`. */
  choices?: Record<string, readonly [thing: string, property: string]>
}

/** How a learner set up the rooms that are theirs, by the names in `Room.choices`. */
export type RoomChoices = Readonly<Record<string, string | boolean>>

export interface GuidePreference extends LearnerSpacePreference {
  /** Someone else's room is built anew, with their own choices. */
  learner?: string
  room?: RoomChoices
}

export type Rooms = Partial<Record<EnvironmentId, Room>> & Record<'study-nook', Room>

const table = () => import('./equipment/work-table')

/** A room with rigs and instruments, whose measurements go into a notebook */
const rigs = (world: () => Promise<Site>, scene: Room['scene']): Room => ({
  world,
  scene,
  // Most labs here need none.
  table: async (materials) => (await world()).needsTable(materials) && table(),
  words: () => import('./lab/notebook'),
  follows: ['materials'],
})

/** Every room that is built. A kind without a room yet uses the study nook. */
export const ROOMS: Rooms = {
  classroom: {
    world: () => import('./rooms/classroom.world'),
    scene: () => import('./rooms/classroom'),
    table,
    follows: ['gradeBand'],
    choices: { company: ['seating', 'company'] },
  },
  'study-nook': {
    world: () => import('./rooms/study-nook.world'),
    scene: () => import('./rooms/study-nook'),
    table,
    choices: { theme: ['paint', 'theme'], time: ['window', 'time'], lamp: ['lamp', 'on'] },
  },
  workshop: {
    // Two halves, because one download may not be larger than 60 KB.
    world: async () => {
      const [{ workshopWith }, { MORE }] = await Promise.all([
        import('./rooms/workshop-room'),
        import('./rooms/workshop-more'),
      ])
      return { createWorld: workshopWith(MORE) }
    },
    scene: () => import('./rooms/workshop'),
    follows: ['materials'],
  },
  'science-lab': {
    world: () => import('./rooms/science-lab.world'),
    scene: () => import('./rooms/science-lab'),
    // Most labs here need none.
    table: async (materials) =>
      (await import('./rooms/science-lab.world')).needsTable(materials) && table(),
    words: () => import('./lab/notebook'),
    follows: ['materials'],
  },
  'field-station': rigs(
    () => import('./rooms/field-station.world'),
    () => import('./rooms/field-station'),
  ),
  'test-hall': rigs(
    () => import('./rooms/test-hall.world'),
    () => import('./rooms/test-hall'),
  ),
  'research-lab': rigs(
    () => import('./rooms/research-lab.world'),
    () => import('./rooms/research-lab'),
  ),
  'grid-control': rigs(
    () => import('./rooms/grid-control.world'),
    () => import('./rooms/grid-control'),
  ),
  clinic: rigs(
    () => import('./rooms/clinic.world'),
    () => import('./rooms/clinic'),
  ),
  cleanroom: rigs(
    () => import('./rooms/cleanroom.world'),
    () => import('./rooms/cleanroom'),
  ),
  'hydro-station': rigs(
    () => import('./rooms/hydro-station.world'),
    () => import('./rooms/hydro-station'),
  ),
  museum: {
    world: () => import('./rooms/museum.world'),
    scene: () => import('./rooms/museum'),
    table,
    words: () => import('./museum/label'),
    follows: ['wing'],
  },
  'world-location': {
    world: () => import('./rooms/world-location.world'),
    scene: () => import('./rooms/world-location'),
    table,
    words: () => import('./places/words'),
    follows: ['journey'],
  },
}

/** For an activity that happens in the room itself, such as a lab. It always gets a room as it was at first. */
export interface VisitPlan {
  /** Another one for each sitting. */
  id: string
  /** Hears of the room once it is set out, in 3D or in flat view. */
  arrived(world: World): void
  /** The room could not be opened. */
  failed?(): void
}

/** The part of a course and its lesson, lab or assessment that says where it happens. */
export interface Setting {
  course: Pick<Course, 'environment'> & Partial<Pick<Course, 'gradeBand'>>
  /** Set by a lesson or lab that happens somewhere else in the room than the course does. */
  place?: Lesson['place']
  /** The materials of a lab. */
  materials?: Lab['materials']
  /** The wing a course names as its `variant`, and where its pictures are. */
  wing?: Wing
  /** Takes the learner to the globe and its sites, also in a history course that otherwise uses the museum. */
  journey?: Journey
  media?: (src: string) => string
  study?: StudyRequest
  /** Opens at the study model, as a lab does. Otherwise the learner starts at the other materials. */
  modelFirst?: boolean
  visit?: VisitPlan
  /** Nothing moves by itself, for example during an assessment. */
  calm?: boolean
}

/** Works out where an activity happens, from course data and the learner's choice of space. */
export function placeFor(
  { course, place, materials, wing, journey, media, study, modelFirst }: Setting,
  preference: LearnerSpacePreference,
): Place {
  const { kind, room: usual } = course.environment
  const room = place?.room ?? usual
  // Another room has bays of its own.
  const { variant, bay } = room === usual ? { ...course.environment, ...place } : place!
  return {
    environment: journey ? 'world-location' : (room ?? pickEnvironment(kind as CourseKind, preference)),
    variant,
    bay,
    gradeBand: course.gradeBand,
    materials,
    wing,
    journey,
    media,
    study,
    modelFirst,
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

/** Nobody opens a lab at an empty bench. With nothing to work with there, it opens where most of the materials are. */
function startAtMaterials(world: World, { materials = [] }: RoomRequest): void {
  const isHere = world.things.some(
    ({ id, material }) =>
      materials.some((entry) => entry.id === (material ?? id)) && world.stationOf(id) === world.station,
  )
  const most = isHere ? null : world.stationWithMost(materials)
  if (most) world.startAt(most)
}

/** The descriptions of the small models and scenes that this lab uses. Most labs use none. */
const words = (materials: Lab['materials'] = []) => {
  const uses = (kind: RegExp) => materials.some(({ equipment = '' }) => kind.test(equipment))
  return Promise.all([
    uses(/^(?:thing|place)-/) && import('./equipment/props-words'),
    uses(/^(?:scene|land|plant|map|world|thing)-/) && import('./equipment/scenes-words'),
    uses(/^simulation-/) && import('./equipment/simulation'),
  ])
}

/**
 * What is in a room and what can be done there. With a study model, that has a stand of its own. Everything that opens
 * a room comes through here, so no room needs code for study models.
 */
export async function openWorld(room: Room, request: RoomRequest): Promise<World> {
  await words(request.materials)
  if (!request.study) {
    const world = (await room.world()).createWorld(request)
    startAtMaterials(world, request)
    return world
  }
  const [{ createWorld }, { standIn, withoutModel }] = await Promise.all([
    room.world(),
    import('./study/world'),
  ])
  const others = withoutModel(request)
  const world = createWorld(others)
  startAtMaterials(world, others)
  // With other things to work with, a task starts where those are.
  standIn(world, request.study, !!request.modelFirst || !others.materials?.length)
  return world
}

/** Downloads what draws a room and its study model. Returns the function that does it. */
export async function loadScene(
  room: Room,
  request: RoomRequest,
  world: World,
): Promise<InteractiveLoader> {
  const { study } = request
  const [{ create }, model] = await Promise.all([
    room.scene(),
    study && Promise.all([import('./study/place'), import('./study/world')]),
  ])
  if (!study || !model) return (context) => create(context, request, world)
  const [{ addStudyModel }, { withoutModel }] = model
  return async (context) =>
    addStudyModel(await create(context, withoutModel(request), world), context, study, world)
}

/** One call of `enter` that goes to another room. */
interface Visit {
  to: string
  /** Null until the room's world has loaded. */
  place: PlaceToShow | null
  calm?: boolean
  entered: Promise<boolean>
}

/** Moves the learner between rooms as activities start, in 3D or 2D. It must be the only caller of `view.show`. */
export class EnvironmentGuide {
  readonly #view: PlaceView
  readonly #preference: () => GuidePreference
  readonly #rooms: Rooms
  readonly #onChoice: (change: RoomChoices, learner?: string) => void
  readonly #listen: Listen | undefined
  /** The one on screen, then the one still loading. */
  #visits: Visit[] = []

  /** `preference` is read each time an activity starts, so a change applies from the next one. */
  constructor(
    view: PlaceView,
    preference: () => GuidePreference,
    /** The learner changed something in their room. Gets only the change, and who made it. */
    onChoice: (change: RoomChoices, learner?: string) => void = () => {},
    rooms: Rooms = ROOMS,
    listen?: Listen,
  ) {
    this.#view = view
    this.#preference = preference
    this.#rooms = rooms
    this.#onChoice = onChoice
    this.#listen = listen
  }

  /**
   * Takes the learner to the place for an activity. Call it once for each activity. When they are in that room
   * already, it stays as they set it up, and only what the last activity had open or hidden is put right.
   * Resolves to false when a later call replaced this one. When only the 3D scene fails to load, the learner
   * arrives in 2D. When the room itself fails to load it rejects, the learner stays where they are, and the
   * same call can be made again. Some browsers never retry a file that failed once, so after a second failure
   * offer to reload the page.
   */
  enter(setting: Setting): Promise<boolean> {
    const preference = this.#preference()
    const { environment, ...request } = placeFor(setting, preference)
    const { id, room } = roomFor(environment, this.#rooms)
    const to = JSON.stringify([
      id,
      request.variant,
      request.bay,
      preference.learner,
      setting.visit?.id,
      request.study && [
        request.study.id,
        request.study.model.id,
        // The next activity can want the same model without the names of its steps.
        request.study.model.steps?.every(({ name }) => name),
      ],
      ...(room.follows ?? []).map((part) => request[part]),
    ])
    const here = this.#visits.find(({ place }) => place && place === this.#view.shown)
    if (here?.place && here.to === to) {
      const alone = this.#visits.at(-1) === here
      this.#visits = [here]
      if (!setting.visit) here.place.world.tidy()
      this.#view.setCalm(here.place, setting.calm)
      // Showing it again would also give up on a switch to 3D that is still loading.
      return alone ? here.entered : this.#view.show(here.place)
    }
    const latest = this.#visits.at(-1)
    if (latest?.to === to) {
      latest.calm = setting.calm
      if (latest.place) {
        latest.place.calm = setting.calm
        if (!setting.visit) latest.place.world.tidy()
      }
      return latest.entered
    }
    const visit: Visit = { to, place: null, calm: setting.calm, entered: Promise.resolve(false) }
    this.#visits = here ? [here, visit] : [visit]
    return (visit.entered = this.#go(visit, id, room, request, setting.visit))
  }

  async #go(
    visit: Visit,
    environment: EnvironmentId,
    room: Room,
    request: RoomRequest,
    plan?: VisitPlan,
  ): Promise<boolean> {
    try {
      const [world, words] = await Promise.all([openWorld(room, request), room.words?.()])
      if (this.#visits.at(-1) !== visit) return false
      this.#furnish(world, room)
      plan?.arrived(world)
      visit.place = {
        environment,
        world,
        calm: visit.calm,
        words: words && ((root) => words.mountWords(root, world, { ...request, listen: this.#listen })),
        study: request.study,
        // Downloaded before the old room makes way.
        load: () => loadScene(room, request, world),
      }
      return await this.#view.show(visit.place)
    } catch (error) {
      this.#visits = this.#visits.filter((other) => other !== visit)
      throw error
    }
  }

  /** Sets the room up the way the learner left it, and passes on what they change from now on. */
  #furnish(world: World, { choices = {} }: Room) {
    const { learner, room: saved = {} } = this.#preference()
    const entries = Object.entries(choices)
    for (const [name, [thing, property]] of entries) {
      if (Object.hasOwn(saved, name)) world.preset(thing, property, saved[name])
    }
    world.subscribe((outcome) => {
      if (!outcome?.done) return
      const { target, property, value } = outcome.deed
      const entry = entries.find(([, [thing, setting]]) => thing === target && setting === property)
      if (entry) this.#onChoice({ [entry[0]]: value as string | boolean }, learner)
    })
  }

  /** Downloads the code of the next activity's room ahead of time. A failure waits until `enter` needs it. */
  prepare(setting: Setting): void {
    if (!navigator.onLine) return
    const { room } = roomFor(placeFor(setting, this.#preference()).environment, this.#rooms)
    // The scene is not needed in 2D, and it brings three.js with it.
    const flat = this.#view.state.flat
    const parts: unknown[] = [room.world(), words(setting.materials)]
    if (setting.study) parts.push(import('./study/world'), flat ? undefined : import('./study/place'))
    if (!flat) parts.push(room.scene(), setting.materials && room.table?.(setting.materials))
    Promise.all(parts).catch(() => {})
  }
}
