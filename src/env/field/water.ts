import type { Equipment, Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { choice, runModels, useTools } from '../lab/model-table'

// A stream with a drain that brings something into it, water samples and the small animals that show how clean it is.
// No three.js here. The numbers are typical ones, made up to fit each other, and not from a real stream.

export const PLACES = ['above the drain', 'at the drain', 'below the drain'] as const
export const placeAt = (place: string) =>
  Math.max(
    0,
    PLACES.findIndex((name) => name.replaceAll(' ', '-') === place),
  )

export const TESTS = {
  ph: { name: 'pH', unit: '', digits: 1 },
  oxygen: { name: 'dissolved oxygen', unit: 'mg/L', digits: 1 },
  nitrate: { name: 'nitrate', unit: 'mg/L', digits: 1 },
  phosphate: { name: 'phosphate', unit: 'mg/L', digits: 2 },
  ammonium: { name: 'ammonium', unit: 'mg/L', digits: 2 },
  conductivity: { name: 'conductivity', unit: 'µS/cm', digits: 0 },
  turbidity: { name: 'cloudiness', unit: 'NTU', digits: 0 },
} as const
type Test = keyof typeof TESTS
const UNTESTED = Object.fromEntries(Object.keys(TESTS).map((test) => [test, 'none']))
type Water = Record<Test, number>
export const ANIMALS = {
  mayflies: 'mayfly larvae',
  shrimps: 'freshwater shrimps',
  worms: 'red sludge worms',
} as const
type Animals = Record<keyof typeof ANIMALS, number>
const UNCAUGHT = Object.fromEntries(Object.keys(ANIMALS).map((animal) => [animal, 'none']))

const CLEAN: Water = {
  ph: 7.6,
  oxygen: 9.8,
  nitrate: 1.5,
  phosphate: 0.04,
  ammonium: 0.05,
  conductivity: 320,
  turbidity: 4,
}
const LIFE: Animals = { mayflies: 34, shrimps: 21, worms: 1 }
/** By `cause`: nothing, sewage, water from fields and water from an old mine. The second place is where it takes most oxygen. */
const CAUSES: readonly { drain: Water; below: Water; life: [Animals, Animals]; looks: string }[] = [
  { drain: CLEAN, below: CLEAN, life: [LIFE, LIFE], looks: 'clear' },
  {
    drain: {
      ph: 7.3,
      oxygen: 6.1,
      nitrate: 2.1,
      phosphate: 1.4,
      ammonium: 4.2,
      conductivity: 640,
      turbidity: 38,
    },
    // Bacteria use up oxygen on the way, and turn ammonium into nitrate.
    below: {
      ph: 7.2,
      oxygen: 3.4,
      nitrate: 4.6,
      phosphate: 1.1,
      ammonium: 2.6,
      conductivity: 560,
      turbidity: 24,
    },
    life: [
      { mayflies: 0, shrimps: 2, worms: 96 },
      { mayflies: 0, shrimps: 1, worms: 140 },
    ],
    looks: 'gray and cloudy, with a bad smell',
  },
  {
    drain: {
      ph: 7.6,
      oxygen: 9.2,
      nitrate: 14.5,
      phosphate: 0.62,
      ammonium: 0.3,
      conductivity: 480,
      turbidity: 26,
    },
    below: {
      ph: 7.9,
      oxygen: 8.1,
      nitrate: 11.2,
      phosphate: 0.45,
      ammonium: 0.15,
      conductivity: 440,
      turbidity: 15,
    },
    life: [
      { mayflies: 9, shrimps: 24, worms: 6 },
      { mayflies: 7, shrimps: 30, worms: 9 },
    ],
    looks: 'a little brown, with green threads of algae on the stones',
  },
  {
    drain: {
      ph: 3.9,
      oxygen: 8.9,
      nitrate: 1.4,
      phosphate: 0.03,
      ammonium: 0.1,
      conductivity: 1650,
      turbidity: 31,
    },
    below: {
      ph: 4.8,
      oxygen: 8.4,
      nitrate: 1.4,
      phosphate: 0.03,
      ammonium: 0.08,
      conductivity: 1120,
      turbidity: 22,
    },
    life: [
      { mayflies: 0, shrimps: 0, worms: 0 },
      { mayflies: 0, shrimps: 0, worms: 2 },
    ],
    looks: 'orange and cloudy, with an orange crust on the stones',
  },
]
export const causeOf = (values: Values = {}) =>
  Math.min(CAUSES.length - 1, Math.max(0, Math.round(values.cause ?? 1)))
export const waterAt = (cause: number, place: number): Water =>
  place === 0 ? CLEAN : CAUSES[cause]![place === 1 ? 'drain' : 'below']
export const lifeAt = (cause: number, place: number): Animals =>
  place === 0 ? LIFE : CAUSES[cause]!.life[place - 1]!

export const WATER = {
  stream: {
    name: 'stream',
    about:
      'A shallow stream over stones, about 4 meters wide. It flows from left to right. In the middle a drain pipe ends in it. A flag stands at each of the three places to sample.',
    needs: { gear: ['rubber-boots'], why: 'The stones are slippery, and the water is cold.' },
    controls: [choice('place', 'place', [...PLACES])],
    accepts: [
      { with: 'sample-bottle', action: 'use', label: 'Fill the {tool} in the {thing}' },
      { with: 'kick-net', action: 'use', label: 'Catch small animals in the {thing} with the {tool}' },
    ],
  },
  'sample-bottle': {
    name: 'sample bottle',
    about: 'A clear bottle with a label for the place and the time. It is filled under water, without air.',
    movable: true,
    accepts: [{ with: 'water-test-kit', action: 'measure', label: 'Test the water in the {thing}' }],
  },
  'water-test-kit': {
    name: 'water test kit',
    about: 'A case with probes and small tubes. One test is done at a time.',
    movable: true,
    controls: [
      {
        type: 'choice',
        property: 'test',
        name: 'test',
        options: Object.entries(TESTS).map(([value, { name }]) => ({ value, label: name })),
        value: 'ph',
      },
    ],
  },
  'kick-net': {
    name: 'kick net',
    about:
      'A net on a long handle. You hold it downstream and move the stones with your boot for one minute, so small animals drift in.',
    movable: true,
  },
} satisfies Record<string, Equipment>

const written = (test: Test, value: number) =>
  `${TESTS[test].name === 'pH' ? 'pH ' : ''}${value.toFixed(TESTS[test].digits)}${TESTS[test].unit && ` ${TESTS[test].unit}`}`

export function simulateWater(world: World): void {
  const placeOf = (stream: string) => placeAt(String(world.value(stream, 'place')))
  /** Where each bottle was filled */
  const filled = new Map<string, { stream: string; place: number }>()
  useTools(world, {
    'sample-bottle > stream': {
      try(stream, bottle) {
        const place = placeOf(stream.id)
        filled.set(bottle.id, { stream: stream.id, place })
        // Fresh water has not been tested yet.
        bottle.show({ from: PLACES[place]!.replaceAll(' ', '-'), ...UNTESTED })
        bottle.say(`full of water from ${PLACES[place]}`)
        return { message: `The ${world.thing(bottle.id).name} is full of water from ${PLACES[place]}.` }
      },
    },
    'water-test-kit > sample-bottle': {
      refuse: ({ id }) =>
        filled.has(id) ? undefined : `The ${world.thing(id).name} is empty. Fill it in the stream first.`,
      try(bottle, kit) {
        const { stream, place } = filled.get(bottle.id)!
        const test = String(world.value(kit.id, 'test')) as Test
        const value = waterAt(causeOf(world.thing(stream).values), place)[test]
        bottle.show({ [test]: value })
        const text = written(test, value)
        return {
          message: `The ${TESTS[test].name} ${test === 'ph' ? `is ${value.toFixed(1)}` : `is ${text}`}.`,
          readings: [{ property: test, value, text }],
          setup: PLACES[place],
        }
      },
    },
    'kick-net > stream': {
      try(stream) {
        const place = placeOf(stream.id)
        const life = lifeAt(causeOf(world.thing(stream.id).values), place)
        stream.show({ ...life })
        const kinds = Object.entries(ANIMALS) as [keyof Animals, string][]
        return {
          message: `In one minute you catch ${kinds.map(([id, name]) => `${life[id]} ${name}`).join(', ')}. You count them in a tray and let them go.`,
          readings: kinds.map(([id, name]) => ({
            property: id,
            value: life[id],
            text: `${life[id]} ${name}`,
          })),
          setup: PLACES[place],
        }
      },
    },
  })
  const last = new Map<string, number>()
  runModels(world, WATER, ({ id, equipment, show, say }) => {
    if (equipment === 'stream') {
      const place = placeOf(id)
      // A catch belongs to the place where it was made.
      if (last.get(id) !== place) show(UNCAUGHT)
      last.set(id, place)
      const { looks } = CAUSES[causeOf(world.thing(id).values)]!
      say(`you stand ${PLACES[place]}, and the water is ${place ? looks : 'clear'}`)
    }
    if (equipment === 'sample-bottle' && !filled.has(id)) {
      show({ from: 'none', ...UNTESTED })
      say('empty')
    }
  })
}
