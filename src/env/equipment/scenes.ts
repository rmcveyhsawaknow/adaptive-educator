import { PROP_THINGS } from './props'
import { TOYS } from './toys'
import type { Catalog, Equipment } from './outfit'

// Small scenes on the work table that things are brought to, and the things for them. They do what a chart and its
// cards do, with something to see and to build. No three.js here. `scene-models.ts` draws them.

const PLANTS = {
  'plant-moss': 'moss and low shrubs',
  'plant-cactus': 'cactus',
  'plant-tall-grass': 'tall grass',
  'plant-tall-tree': 'tall tree',
} as const
export type Plant = keyof typeof PLANTS

const PLACES = {
  'scene-nursery': 'nursery',
  'scene-parade': 'parade',
  'scene-town-hall': 'town hall',
  'scene-state-house': 'state house',
  'scene-capitol': 'Capitol',
  'scene-stair': 'stair',
  'land-rainforest': 'land',
  'land-desert': 'land',
  'land-grassland': 'land',
  'land-tundra': 'land',
} as const
export type Scene = keyof typeof PLACES

const ON_MAPS = {
  'map-marker': 'marker',
  'map-ship': 'ship',
} as const
const MAPS = {
  'world-quarter': 'quarter of the world',
} as const

const OBJECTS = {
  'thing-boots': 'boots',
  'thing-mud-house': 'mud house',
  'thing-pole-house': 'house on poles',
  'thing-sun-clothes': 'sun hat and light clothes',
  'thing-rowboat': 'boat',
  'thing-family': 'family',
  'thing-traveler': 'traveler',
  'thing-banana-ship': 'ship with bananas',
  'thing-shoe-truck': 'truck with shoes',
  'thing-roman-house': 'old Roman house',
  'thing-tag': 'game of tag',
  'thing-jump-rope': 'jump rope',
  'thing-cell-phone': 'game on a cell phone',
  'thing-first-phone': 'first telephone',
  'thing-walk-phone': 'phone on a walk',
  'thing-photo': 'photo',
  'thing-recorder': 'recording',
  'thing-poster': 'bar chart',
} as const
export type Thing = keyof typeof OBJECTS

const MORE_PLACES = {
  'land-snow': 'land',
  'land-lake': 'land',
  'scene-station': 'station',
  'scene-market': 'market',
  'scene-post-box': 'mailbox',
  'scene-old-town': 'old town',
  'scene-new-town': 'town of today',
  'scene-old-and-new': 'bridge between old and new',
  'scene-crab-coast': 'crab coast',
  'scene-crab-danger': 'crabs and a warning sign',
  'scene-crab-help': 'people with crabs',
  'scene-writer': 'writer at work',
  'scene-dominoes': 'row of dominoes',
  'scene-magnifier': 'magnifying glass',
  'scene-old-chest': 'old chest',
  'scene-weak-wall': 'wall with a weak spot',
  'scene-nurse': 'nurse',
  'scene-social-worker': 'social worker',
  'scene-therapist': 'therapist',
  'scene-open-door': 'open door',
  'scene-closed-door': 'closed door',
  'scene-bedside': 'bedside',
  'scene-microphone': 'radio studio',
} as const
export type Place = keyof typeof MORE_PLACES

/** Cards and letters on a scene. More would cover each other. */
const ON_SCENE = 6

/**
 * What a person would see. `scenes-words.ts` fills this in, as `props-words.ts` does for the small models: each room has
 * the catalog, and all of the words in it would be too much.
 */
export const SCENE_ABOUT: Record<string, Equipment['about']> = {}
type Words = Record<string, string>
const aboutOf =
  (id: string, name: string): Equipment['about'] =>
  (values) => {
    const about = SCENE_ABOUT[id] ?? `${name}.`
    return typeof about === 'function' ? about(values) : about
  }
const things = (words: Words): Catalog =>
  Object.fromEntries(
    Object.entries(words).map(([id, name]) => [id, { name, about: aboutOf(id, name), movable: true }]),
  )
/** What a scene takes. */
const FOR_SCENES = [
  'card',
  'letter',
  'word-card',
  ...Object.keys({ ...PLANTS, ...ON_MAPS, ...OBJECTS, ...TOYS }),
  ...PROP_THINGS,
]
/** On these, things stand. At the others, or with the person who is there. */
const FLAT = ['world-quarter', 'scene-stair', 'scene-stage']
const PEOPLE = [
  'scene-council',
  'scene-crab-help',
  'scene-crowd',
  'scene-geese',
  'scene-helper',
  'scene-nurse',
  'scene-other-side',
  'scene-social-worker',
  'scene-therapist',
  'scene-tortoise',
  'scene-witness',
  'scene-writer',
]
const whereIn = (id: string) =>
  FLAT.includes(id) || id.startsWith('land-') ? undefined : PEOPLE.includes(id) ? 'with' : 'at'
const places = (words: Words): Catalog =>
  Object.fromEntries(
    Object.entries(words).map(([id, name]) => [
      id,
      {
        name,
        about: aboutOf(id, name),
        holds: { action: 'place', only: FOR_SCENES, capacity: ON_SCENE, where: whereIn(id) },
      },
    ]),
  )

export const SCENES: Catalog = {
  ...things(PLANTS),
  ...places(PLACES),
  letter: {
    name: 'letter',
    about: 'An envelope with a stamp. The words of the writer stand on it.',
    movable: true,
  },
}

/** More places, drawn in `place-models.ts`. */
export const MORE_SCENES: Catalog = {
  ...things(OBJECTS),
  ...places(MORE_PLACES),
}

/** The world map in four pieces, drawn in `map-models.ts`. */
export const MAP_SCENES: Catalog = {
  ...things(ON_MAPS),
  ...places(MAPS),
}

const STORY_PLACES = {
  'scene-stage': 'stage',
  'scene-hourglass': 'hourglass',
  'scene-bell-tower': 'bell tower',
  'scene-open-book': 'open book',
  'scene-gorge': 'rope bridge',
  'scene-film-camera': 'film camera',
  'scene-checklist': 'checklist',
  'scene-helper': 'helper',
  'scene-masks': 'mask',
  'scene-shadow': 'vase and its shadow',
  'scene-greece': 'Greek temple',
  'scene-india': 'Indian pond',
  'scene-tortoise': 'tortoise with a stick',
  'scene-crown': 'crown',
  'scene-geese': 'two geese and a turtle',
  'scene-chapel': 'minister at a chapel',
  'scene-window': 'room with a window',
  'scene-two-books': 'two books',
  'scene-scales': 'scales',
} as const
export type StoryPlace = keyof typeof STORY_PLACES

/** For stories, plays and films, drawn in `story-models.ts`. */
export const STORY_SCENES: Catalog = places(STORY_PLACES)

const CASE_PLACES = {
  'scene-weight': 'balance',
  'scene-basket': 'paper basket',
  'scene-bookshelf': 'bookshelf',
  'scene-abacus': 'abacus',
  'scene-gears': 'gears',
  'scene-bubble': 'speech bubble',
  'scene-milk-stand': 'milk stand',
  'scene-target': 'target',
  'scene-footprints': 'footprints',
  'scene-megaphone': 'megaphone',
  'scene-fence': 'fence with a gate',
  'scene-council': 'council',
  'scene-shield': 'shield',
  'scene-torch': 'torch',
  'scene-puzzle': 'puzzle',
  'scene-question': 'question mark',
  'scene-kelp': 'kelp forest',
  'scene-old-ship': 'old ship',
  'scene-otter': 'sea otter',
  'scene-toolbox': 'toolbox',
  'scene-crowd': 'crowd',
  'scene-other-side': 'other side of the river',
  'scene-handshake': 'two people',
  'scene-finish': 'finish line',
  'scene-jar': 'jar',
  'scene-crossroad': 'fork in the road',
  'scene-chain': 'strong chain',
  'scene-rope': 'rope',
  'scene-balloon': 'balloon',
  'scene-witness': 'girl in a field',
  'scene-newspaper': 'newspaper',
  'scene-hailstone': 'piece of hail',
  'scene-school': 'school',
  'scene-rain-cloud': 'rain cloud',
  'scene-tap': 'tap',
  'scene-telescope': 'telescope',
  'scene-ribbon': 'ribbon',
  'scene-sun': 'sun',
  'scene-ball': 'ball',
} as const
export type CasePlace = keyof typeof CASE_PLACES

/** For evidence, arguments and reports, drawn in `case-models.ts`. */
export const CASE_SCENES: Catalog = places(CASE_PLACES)

/** Everything here that `scenes-words.ts` describes. */
export type SceneId =
  Plant | Scene | Thing | Place | StoryPlace | CasePlace | keyof typeof ON_MAPS | keyof typeof MAPS
