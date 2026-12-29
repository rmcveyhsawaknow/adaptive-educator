import { site } from '../equipment/site'
import type { Catalog } from '../equipment/outfit'
import { GROUND, simulateGround } from '../field/ground'
import { MEADOW, simulateMeadow } from '../field/meadow'
import { simulateWater, WATER } from '../field/water'

/** Everything the field station has. Course authors find the ids in docs/environments/field-station.md. */
export const FIELD_EQUIPMENT = {
  'rubber-boots': {
    name: 'rubber boots',
    about: 'Green boots that reach to your knees, with a rough sole.',
    wearable: true,
  },
  'hard-hat': {
    name: 'hard hat',
    about: 'A yellow helmet with a strap, for work below a rock face.',
    wearable: true,
  },
  'safety-goggles': {
    name: 'safety goggles',
    about: 'Clear goggles that seal against your face, for work with acid.',
    wearable: true,
  },
  'sun-hat': {
    name: 'sun hat',
    about: 'A straw hat with a wide brim. A day outdoors gives you more sun than you notice.',
    wearable: true,
  },
  'first-aid-kit': {
    name: 'first aid kit',
    about: 'A green box with a white cross. It also has a blanket and tweezers for ticks.',
  },
  'field-radio': {
    name: 'field radio',
    about: 'A radio on a hook. Before you leave, tell someone where you go and when you will be back.',
  },
  ...MEADOW,
  ...WATER,
  ...GROUND,
} satisfies Catalog

export const { equipment, own, needsTable, createWorld } = site({
  equipment: FIELD_EQUIPMENT,
  gearStation: 'shelter',
  stations: [
    { id: 'shelter', name: 'shelter' },
    { id: 'meadow', name: 'meadow' },
    { id: 'stream-bank', name: 'stream bank' },
    { id: 'field-edge', name: 'field edge' },
    { id: 'outcrop', name: 'outcrop' },
  ],
  fixed: {
    shelter: ['rubber-boots', 'hard-hat', 'safety-goggles', 'sun-hat', 'first-aid-kit', 'field-radio'],
    meadow: ['meadow-plot', 'beetle-traps'],
    'stream-bank': ['stream'],
    'field-edge': ['soil-plot', 'total-station'],
    outcrop: ['rock-face'],
  },
  tools: {
    meadow: ['quadrat', 'transect-tape', 'random-numbers', 'field-notebook'],
    'stream-bank': ['sample-bottle', 'water-test-kit', 'kick-net'],
    'field-edge': ['soil-auger', 'survey-peg', 'prism-pole'],
    outcrop: ['hand-lens', 'compass-clinometer', 'long-tape', 'acid-dropper'],
  },
  simulate(world) {
    simulateMeadow(world)
    simulateWater(world)
    simulateGround(world)
  },
})
