import type { Catalog, Equipment } from './outfit'

// Small scenes on the work table that things are brought to, and the things for them. They do what a chart and its
// cards do, with something to see and to build. No three.js here. `scene-models.ts` draws them.

const PLANTS = {
  'plant-moss': [
    'moss and low shrubs',
    'Flat cushions of moss with two small shrubs, all lower than a hand. A little way down, the ground under them is frozen all year.',
  ],
  'plant-cactus': [
    'cactus',
    'A thick green stem with two arms. It stores water in the stem. Some seeds around it wait years for rain.',
  ],
  'plant-tall-grass': [
    'tall grass',
    'Many long stems, close together. In nature they grow taller than a person, and the roots go almost as deep.',
  ],
  'plant-tall-tree': [
    'tall tree',
    'A long bare trunk with a wide crown. In nature it is as tall as a 20-story building. Vines and orchids grow on it.',
  ],
} as const
export type Plant = keyof typeof PLANTS

const PLACES = {
  'scene-nursery': ['nursery', 'A small bedroom with a cradle. A baby lies in it, and a moon hangs above.'],
  'scene-parade': ['parade', 'A street with a large drum and a row of small flags.'],
  'scene-town-hall': ['town hall', 'A small brick house with a clock tower and a park bench beside it.'],
  'scene-state-house': ['state house', 'A wide building with columns and a low golden dome.'],
  'scene-capitol': ['Capitol', 'A very large white building with a high dome and a flag.'],
  'scene-stair': ['stair', 'One step of a stone stair. Each is higher than the one before it.'],
  'land-rainforest': ['land', 'Dark wet soil with a brown river and a few fallen leaves.'],
  'land-desert': ['land', 'Yellow sand in low dunes with a few dry stones.'],
  'land-grassland': ['land', 'Wide flat brown soil under a large sky.'],
  'land-tundra': ['land', 'Flat ground with patches of snow and a frozen pond.'],
} as const
export type Scene = keyof typeof PLACES

const ON_MAPS = {
  'map-marker': [
    'marker',
    'A pin with a small label. It stands where its numbers say, on the quarter where you put it.',
  ],
  'map-ship': [
    'ship',
    'A small ship with a label. It stands where its numbers say, on the quarter where you put it.',
  ],
} as const
const MAPS = {
  'world-quarter': [
    'quarter of the world',
    'A map of one quarter of the world. A red line is the equator, and a blue line is the prime meridian.',
  ],
} as const

const OBJECTS = {
  'thing-boots': ['boots', 'Two thick boots with fur at the top.'],
  'thing-mud-house': [
    'mud house',
    'A round house with thick mud walls, one small door and a roof of straw.',
  ],
  'thing-pole-house': ['house on poles', 'A small house. It stands high up on four long poles.'],
  'thing-sun-clothes': [
    'sun hat and light clothes',
    'A straw hat with a wide brim, and a thin white shirt.',
  ],
  'thing-rowboat': ['boat', 'A small boat with two children and their school bags in it.'],
  'thing-family': ['family', 'A mother, a father and a child with two suitcases.'],
  'thing-traveler': ['traveler', 'A girl with a backpack.'],
  'thing-banana-ship': ['ship with bananas', 'A ship. Boxes full of bananas are on it.'],
  'thing-shoe-truck': ['truck with shoes', 'A truck. Its back is full of shoe boxes.'],
  'thing-roman-house': [
    'old Roman house',
    'A white house with columns and a red roof of clay tiles. A small oil lamp burns in front of it.',
  ],
  'thing-tag': ['game of tag', 'Three children run on the grass. One of them reaches for the others.'],
  'thing-jump-rope': ['jump rope', 'A child jumps over a rope.'],
  'thing-cell-phone': ['game on a cell phone', 'A flat phone with a bright screen. A game is on it.'],
  'thing-first-phone': ['first telephone', 'A wooden box with a horn to speak into. A wire goes to it.'],
  'thing-walk-phone': [
    'phone on a walk',
    'A woman walks and holds a small phone to her ear. No wire goes to it.',
  ],
  'thing-photo': ['photo', 'A photo in a frame. It shows a large room with tables.'],
  'thing-recorder': ['recording', 'A small recorder with two wheels and a button to play it.'],
  'thing-poster': ['bar chart', 'A poster with four bars in different colors.'],
} as const
export type Thing = keyof typeof OBJECTS

const MORE_PLACES = {
  'land-snow': ['land', 'White snow and gray ice, with a few small dark trees.'],
  'land-lake': ['land', 'A lake with blue water. Green plants grow at its edge.'],
  'scene-station': ['station', 'A train platform with a bench and a clock, where people get on and off.'],
  'scene-market': ['market', 'A market stand with a striped roof and boxes full of things to buy.'],
  'scene-post-box': ['mailbox', 'A blue mailbox beside a stand with newspapers.'],
  'scene-old-town': ['old town', 'A street with stones, a well, and a cart with wooden wheels.'],
  'scene-new-town': ['town of today', 'Tall glass houses, a car and a street light.'],
  'scene-old-and-new': [
    'bridge between old and new',
    'A bridge. An old well stands at one end, and a tall glass house at the other.',
  ],
  'scene-crab-coast': ['crab coast', 'A beach with many red crabs between the forest and the sea.'],
  'scene-crab-danger': ['crabs and a warning sign', 'Red crabs in front of a yellow warning sign.'],
  'scene-crab-help': [
    'people with crabs',
    'Two people stand beside a group of red crabs and look after them.',
  ],
  'scene-writer': ['writer at work', 'A person sits at a desk with paper and a pen.'],
  'scene-dominoes': [
    'row of dominoes',
    'A row of dominoes. The first one was pushed, and it makes the next ones fall.',
  ],
  'scene-magnifier': ['magnifying glass', 'A large magnifying glass on a sheet of notes.'],
  'scene-old-chest': ['old chest', 'An open wooden chest with metal bands. Old rolls of paper lie in it.'],
  'scene-weak-wall': ['wall with a weak spot', 'A brick wall. One brick in it is loose and sticks out.'],
  'scene-nurse': ['nurse', 'A nurse with a stethoscope beside a bed.'],
  'scene-social-worker': ['social worker', 'A social worker at a desk with a telephone and forms.'],
  'scene-therapist': ['therapist', 'A therapist beside a mat and two balls for exercises.'],
  'scene-open-door': ['open door', 'A door that stands open.'],
  'scene-closed-door': ['closed door', 'A door that is closed, with a lock on it.'],
  'scene-bedside': ['bedside', 'A patient in a bed. The upper part of the bed can be raised.'],
  'scene-microphone': [
    'radio studio',
    'A desk with a large microphone and headphones. A sign above it lights up when a show is on the air.',
  ],
} as const
export type Place = keyof typeof MORE_PLACES

/** Cards and letters on a scene. More would cover each other. */
const ON_SCENE = 6

type Words = Record<string, readonly [name: string, about: Equipment['about']]>
const things = (words: Words): Catalog =>
  Object.fromEntries(
    Object.entries(words).map(([id, [name, about]]) => [id, { name, about, movable: true }]),
  )
/** What a scene takes. */
const FOR_SCENES = ['card', 'letter', 'word-card', ...Object.keys({ ...PLANTS, ...ON_MAPS, ...OBJECTS })]
/** On these, things stand. At the others, or with the person who is there. */
const FLAT = ['world-quarter', 'scene-stair', 'scene-stage']
const PEOPLE = [
  'scene-chapel',
  'scene-crab-help',
  'scene-geese',
  'scene-helper',
  'scene-nurse',
  'scene-social-worker',
  'scene-therapist',
  'scene-tortoise',
  'scene-writer',
]
const whereIn = (id: string) =>
  FLAT.includes(id) || id.startsWith('land-') ? undefined : PEOPLE.includes(id) ? 'with' : 'at'
const places = (words: Words): Catalog =>
  Object.fromEntries(
    Object.entries(words).map(([id, [name, about]]) => [
      id,
      { name, about, holds: { action: 'place', only: FOR_SCENES, capacity: ON_SCENE, where: whereIn(id) } },
    ]),
  )

export const SCENES: Catalog = {
  ...things(PLANTS),
  ...places(PLACES),
  letter: {
    name: 'letter',
    about: 'An envelope with a stamp. What the writer wants stands on it.',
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
  'scene-stage': [
    'stage',
    ({ dagger = 0, actor = 0 } = {}) =>
      `A theater stage with a red curtain.${actor ? ' An actor stands on it.' : ''}${dagger ? ' A dagger of glass hangs in the air in front of him.' : ''}`,
  ],
  'scene-hourglass': ['hourglass', 'A large hourglass with sand in it.'],
  'scene-bell-tower': ['bell tower', 'An old tower with a bell, between the houses of a town.'],
  'scene-open-book': ['open book', 'A thick open book.'],
  'scene-gorge': ['rope bridge', 'A narrow rope bridge. It hangs high over a river between two cliffs.'],
  'scene-film-camera': ['film camera', 'A film camera on three legs, and a clapperboard.'],
  'scene-checklist': ['checklist', 'A clipboard with three boxes to tick.'],
  'scene-helper': ['helper', 'Somebody who carries a present to a smaller child.'],
  'scene-masks': ['mask', 'A mask with a smile, and behind it a sad one.'],
  'scene-shadow': ['vase and its shadow', 'A lamp shines on a vase in front of a white wall.'],
  'scene-greece': [
    'Greek temple',
    'A white temple with columns and an olive tree. A tortoise walks past it.',
  ],
  'scene-india': [
    'Indian pond',
    'A pond with lotus flowers beside a house with round roofs. A turtle walks to the water.',
  ],
  'scene-tortoise': ['tortoise with a stick', 'A tortoise that bites on a long stick.'],
  'scene-crown': ['crown', 'A golden crown on a cushion.'],
  'scene-geese': ['two geese and a turtle', 'A turtle by the water, with a goose on each side.'],
  'scene-chapel': [
    'minister at a chapel',
    'A minister in black, with a black veil in front of his face, walks to a white chapel.',
  ],
  'scene-window': ['room with a window', 'An armchair in front of an open window with light curtains.'],
  'scene-two-books': [
    'two books',
    ({ open = 0 } = {}) =>
      open
        ? `Two books. Only the ${open === 1 ? 'left' : 'right'} one is open.`
        : 'Two books. Both are open.',
  ],
  'scene-scales': ['scales', 'Brass scales with two pans.'],
} as const
export type StoryPlace = keyof typeof STORY_PLACES

/** For stories, plays and films, drawn in `story-models.ts`. */
export const STORY_SCENES: Catalog = places(STORY_PLACES)
