import type { Catalog, Equipment } from './outfit'

// Small scenes on the work table that things are brought to, and the things for them. They do what a chart and its
// cards do, with something to see and to build. No three.js here. `scene-models.ts` draws them.

const PLANTS = {
  'plant-moss': [
    'moss and low shrubs',
    'Flat cushions of moss with two small shrubs, all lower than a hand. A little way down, the ground under them is frozen all year.',
  ],
  'plant-cactus': ['cactus', 'A thick green stem with two arms. It stores water in the stem.'],
  'plant-tall-grass': [
    'tall grass',
    'Many long stems, close together. In nature they grow taller than a person, and the roots go almost as deep.',
  ],
  'plant-tall-tree': [
    'tall tree',
    'A long bare trunk with a wide crown. In nature it is as tall as a 20-story building. Vines hang from it.',
  ],
} as const
export type Plant = keyof typeof PLANTS
export const isPlant = (equipment = ''): equipment is Plant => Object.hasOwn(PLANTS, equipment)

const PLACES = {
  'scene-nursery': ['nursery', 'A small bedroom with a cradle. A baby lies in it, and a moon hangs above.'],
  'scene-parade': ['parade', 'A street with a large drum and a row of small flags.'],
  'scene-town-hall': ['town hall', 'A small brick house with a clock tower and a park bench beside it.'],
  'scene-state-house': ['state house', 'A wide building with columns and a low golden dome.'],
  'scene-capitol': ['Capitol', 'A very large white building with a high dome and a flag.'],
  'scene-stair': ['stair', 'One step of a stone stair. Each is higher than the one before it.'],
  'land-rainforest': [
    'land',
    'Dark wet soil with a brown river and a few fallen leaves. Nothing grows on it yet.',
  ],
  'land-desert': ['land', 'Yellow sand in low dunes with a few dry stones. Nothing grows on it yet.'],
  'land-grassland': ['land', 'Wide flat brown soil under a large sky. Nothing grows on it yet.'],
  'land-tundra': ['land', 'Flat ground with patches of snow and a frozen pond. Nothing grows on it yet.'],
} as const
export type Scene = keyof typeof PLACES
export const isScene = (equipment = ''): equipment is Scene => Object.hasOwn(PLACES, equipment)

/** Cards and letters on a scene. More would cover each other. */
export const ON_SCENE = 6

export const SCENES: Catalog = {
  ...Object.fromEntries(
    Object.entries(PLANTS).map(([id, [name, about]]): [string, Equipment] => [
      id,
      { name, about, movable: true },
    ]),
  ),
  ...Object.fromEntries(
    Object.entries(PLACES).map(([id, [name, about]]): [string, Equipment] => [
      id,
      {
        name,
        about,
        holds: { action: 'place', only: ['card', 'letter', ...Object.keys(PLANTS)], capacity: ON_SCENE },
      },
    ]),
  ),
  letter: {
    name: 'letter',
    about: 'An envelope with a stamp. What the writer wants stands on it.',
    movable: true,
  },
}
