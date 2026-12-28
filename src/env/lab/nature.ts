import type { Catalog, Values } from '../equipment/outfit'
import type { Control, NumberControl, Thing, World } from '../interaction/world'

// Living things, weather, rocks and space at the discovery table. Each one is a small model: a few settings, and
// results that follow from them. docs/environments/science-lab.md says what each model leaves out.
// No three.js here. `nature-models.ts` draws them.

const number = (
  property: string,
  name: string,
  range: Omit<NumberControl, 'type' | 'property' | 'name'>,
): Control => ({ type: 'number', property, name, ...range })
const choice = (property: string, name: string, options: string[]): Control => ({
  type: 'choice',
  property,
  name,
  options: options.map((option) => ({ value: option.replaceAll(' ', '-'), label: option })),
  value: options[0]!.replaceAll(' ', '-'),
})

const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const tidy = (value: number, digits = 1) => Number(value.toFixed(digits))

// --- Microscope ---

/** Sizes in millimeters. The view at low power is 4.5 mm wide. */
export interface Specimen {
  size: number
  /** What it looks like when each cell is only a speck. */
  seen?: string
  close: string
}
export const SPECIMENS: Record<number, Specimen> = {
  1: {
    size: 0.25,
    close: 'long boxes with straight walls, side by side, each with one small dark dot inside',
  },
  2: {
    size: 0.06,
    seen: 'small pale specks',
    close: 'flat, uneven, rounded shapes with a thin, soft edge, each with one dark dot in the middle',
  },
  3: {
    size: 0.2,
    close: 'slipper shapes with a fringe of fine hairs and one dark spot inside',
  },
  4: {
    size: 0.0075,
    seen: 'an even pale red',
    close: 'many small red disks, paler in the middle',
  },
  5: {
    size: 0.04,
    seen: 'an even green with tiny dots',
    close: 'pairs of bean-shaped cells with a small opening between them',
  },
}
export const specimenOf = ({ specimen = 1 }: Values = {}) =>
  Object.hasOwn(SPECIMENS, specimen) ? specimen : 1
const POWERS = ['40', '100', '400']
/** Where the focus wheel has to be, and how far off it can be. High power is more delicate. */
const SHARP: Record<string, [at: number, off: number]> = { 40: [30, 20], 100: [50, 10], 400: [70, 0] }
/** With more cells than this across the view, each one is only a speck. */
export const MOST_ACROSS = 65
export const fieldOf = (power: number) => 180 / power

// --- Plant ---

/** A bean plant in a pot. Light is in hours a day and water in milliliters a day. */
export function grow(light: number, water: number, days: number) {
  const lit = between(light / 12, 0, 1)
  const wet = water <= 40 ? water / 40 : between(1 - (water - 60) / 60, 0.3, 1)
  // In the dark a bean stretches for two weeks on what is stored in the seed, and stays pale.
  const stretched = 0.6 * Math.min(days, 14) * wet
  const height = tidy(3 + Math.max(0.9 * days * lit * wet, lit < 0.3 ? stretched : 0))
  const leaves = 2 + 2 * Math.floor((days / 7) * lit * wet)
  const color =
    water === 0 && days >= 14 ? 'brown' : days >= 7 && (lit < 0.3 || water > 80) ? 'yellow' : 'green'
  return { height, leaves, color }
}

// --- Weather ---

/** The most water vapor that air can hold, in grams per cubic meter (Magnus formula). */
export const mostVapor = (celsius: number) =>
  (216.7 * 6.112 * Math.exp((17.62 * celsius) / (243.12 + celsius))) / (273.15 + celsius)

export function weather(temperature: number, vapor: number) {
  const humidity = Math.min(100, (vapor / mostVapor(temperature)) * 100)
  // The temperature at which this air is full, found by halving.
  let [low, high] = [-60, 60]
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2
    if (mostVapor(middle) < vapor) low = middle
    else high = middle
  }
  const full = vapor > mostVapor(temperature)
  const fallen = Math.max(0, vapor - mostVapor(temperature))
  // Drops form only when the air is full. A few of them float as cloud, and more of them fall.
  const wet = fallen < 1 ? 'cloudy' : temperature > 0 ? 'rain' : 'snow'
  const sky = full ? wet : humidity >= 70 ? 'hazy' : 'clear'
  return {
    humidity: Math.round(humidity),
    // Once the drops have formed, the air that is left is just full.
    'dew-point': vapor > 0 ? Math.min(temperature, Math.round(low)) : 'none',
    fallen: tidy(fallen),
    sky,
  }
}

// --- Rocks ---

/** From the top down. Depths are in meters and ages in millions of years. */
export const LAYERS = [
  { to: 5, rock: 'soil', fossil: 'none', age: 0, about: 'dark soil with roots' },
  {
    to: 15,
    rock: 'sandstone',
    fossil: 'leaf',
    age: 60,
    about: 'yellow sandstone with the print of a leaf',
  },
  { to: 25, rock: 'limestone', fossil: 'ammonite', age: 100, about: 'pale limestone with a curled shell' },
  { to: 35, rock: 'shale', fossil: 'fish', age: 380, about: 'gray shale in thin sheets with a flat fish' },
  {
    to: 45,
    rock: 'mudstone',
    fossil: 'trilobite',
    age: 500,
    about: 'dark mudstone with a small animal that has many ribs',
  },
  {
    to: Infinity,
    rock: 'granite',
    fossil: 'none',
    age: 1000,
    about: 'speckled pink granite with crystals',
  },
]
export const layerAt = (depth: number) => LAYERS.find(({ to }) => depth < to)!

// --- Sun, Earth and Moon ---

const PHASES: [until: number, phase: string][] = [
  [0, 'new moon'],
  [6, 'waxing crescent'],
  [7, 'first quarter'],
  [13, 'waxing gibbous'],
  [15, 'full moon'],
  [21, 'waning gibbous'],
  [22, 'last quarter'],
  [28, 'waning crescent'],
  [29, 'new moon'],
]
const LUNAR_MONTH = 29.53
/** `day` counts from the December solstice and `moonDay` from the new moon. Daylight is for 40 degrees north. */
export function sky(day: number, moonDay: number) {
  const lit = (1 - Math.cos((2 * Math.PI * moonDay) / LUNAR_MONTH)) / 2
  const lean = -23.44 * Math.cos((2 * Math.PI * day) / 365.25)
  const rad = Math.PI / 180
  // The days on which the seasons start, counted from December 21
  const season = [89, 182, 275, 365].findIndex((start) => day < start)
  const half = Math.acos(between(-Math.tan(40 * rad) * Math.tan(lean * rad), -1, 1))
  return {
    phase: PHASES.find(([until]) => moonDay <= until)![1],
    lit: Math.round(lit * 100),
    season: ['winter', 'spring', 'summer', 'fall'][season] ?? 'winter',
    daylight: tidy((2 * half) / rad / 15),
  }
}

// --- Food web ---

/** Who eats whom. Grass is always there. */
export const FOOD: Record<string, string[]> = {
  grasshoppers: ['grass'],
  mice: ['grass'],
  frogs: ['grasshoppers'],
  snakes: ['mice', 'frogs'],
  hawks: ['mice', 'snakes'],
}
const SPECIES = Object.keys(FOOD)

/**
 * How many of each there are in the end, where 50 is the usual number. Less food means fewer, and fewer hunters
 * mean more. A change goes on from one to the next until nothing changes any more.
 */
export function populations(gone: ReadonlySet<string>): Record<string, number> {
  const kinds = ['grass', ...SPECIES]
  const alive = new Set(['grass'])
  // From the bottom up: nobody lives without food.
  for (const animal of SPECIES)
    if (!gone.has(animal) && FOOD[animal]!.some((food) => alive.has(food))) alive.add(animal)
  let level = new Map(kinds.map((kind) => [kind, alive.has(kind) ? 1 : 0]))
  const usual = (all: string[]) =>
    all.length ? all.reduce((sum, kind) => sum + level.get(kind)!, 0) / all.length : 1
  for (let round = 0; round < 200; round++)
    level = new Map(
      kinds.map((kind) => {
        if (!alive.has(kind)) return [kind, 0]
        const hunters = SPECIES.filter((animal) => FOOD[animal]!.includes(kind))
        const next = Math.sqrt(usual(FOOD[kind] ?? []) * 2 ** (1 - usual(hunters)))
        return [kind, (level.get(kind)! + next) / 2]
      }),
    )
  return Object.fromEntries(kinds.map((kind) => [kind, Math.round(50 * level.get(kind)!)]))
}

// --- Body ---

export const SYSTEMS: Record<string, string> = {
  bones: 'a skull, a spine, ribs around the chest, and long bones in the arms and legs',
  'heart-and-blood':
    'a heart, a little to the left side of the person, and vessels to every part. Some are drawn blue to tell them apart, but all blood is red. At this effort',
  breathing: 'a windpipe that splits into two lungs, with a flat muscle below them',
  digestion:
    'a tube from the mouth to the stomach, the long coiled small intestine, and the wide large one',
  nerves: 'a brain, a cord down the back, and nerves that branch to the hands and feet',
}

// --- Equipment ---

export const NATURE = {
  microscope: {
    name: 'microscope',
    about:
      'A white microscope with a stage for one slide, a focus wheel, and a round screen that shows what it sees.',
    holds: { action: 'place', only: ['slide'], capacity: 1 },
    controls: [
      choice('magnification', 'magnification', POWERS),
      number('focus', 'focus wheel', { min: 0, max: 100, step: 10, value: 0 }),
    ],
  },
  slide: {
    name: 'slide',
    about: 'A strip of glass with a thin sample under a small cover.',
    movable: true,
  },
  plant: {
    name: 'bean plant',
    about: 'A young bean plant in a pot, under a lamp. A model lets the days pass at once.',
    controls: [
      number('light', 'light each day', { min: 0, max: 16, step: 2, value: 8, unit: 'hours' }),
      number('water', 'water each day', { min: 0, max: 100, step: 20, value: 40, unit: 'mL' }),
      number('days', 'days that pass', { min: 0, max: 28, step: 7, value: 0 }),
    ],
  },
  'body-model': {
    name: 'body model',
    about:
      'A clear figure of a person. It shows one system of the body at a time, and how hard the body works.',
    controls: [
      choice(
        'system',
        'system',
        Object.keys(SYSTEMS).map((id) => id.replaceAll('-', ' ')),
      ),
      number('effort', 'effort', {
        min: 0,
        max: 10,
        step: 1,
        value: 0,
        show: (value) => (value === 0 ? 'at rest' : `${value} of 10`),
      }),
    ],
  },
  'weather-model': {
    name: 'weather model',
    about: 'A glass box of air. You set how warm the air is and how much water vapor is in it.',
    controls: [
      number('temperature', 'temperature', { min: -10, max: 40, step: 1, value: 20, unit: '°C' }),
      number('vapor', 'water vapor', { min: 0, max: 40, step: 1, value: 8, unit: 'g in each cubic meter' }),
    ],
  },
  'stream-table': {
    name: 'stream table',
    about: 'A long tray of sand with a tap at the high end and a pool at the low end.',
    controls: [
      number('slope', 'slope', { min: 2, max: 10, step: 2, value: 4, unit: 'degrees' }),
      number('flow', 'water from the tap', { min: 1, max: 5, step: 1, value: 2, unit: 'L a minute' }),
      choice('cover', 'ground', ['bare sand', 'plants']),
      number('minutes', 'time', { min: 0, max: 10, step: 1, value: 0, unit: 'minutes' }),
    ],
  },
  'rock-layers': {
    name: 'rock layers',
    about: 'A model of a cliff that is cut open, with layers of rock. A drill shows what is at each depth.',
    controls: [number('depth', 'depth of the drill', { min: 0, max: 50, step: 5, value: 0, unit: 'm' })],
  },
  'orbit-model': {
    name: 'model of Sun, Earth and Moon',
    about:
      'A lamp for the Sun, with a globe that goes around it and a small Moon that goes around the globe. Seen from the north, both go around counterclockwise. The axis of the globe leans, and points the same way in space all year. Sizes and distances are not to scale.',
    controls: [
      number('day', 'days since December 21', { min: 0, max: 365, step: 5, value: 0 }),
      number('moon-day', 'days since the new moon', { min: 0, max: 29, step: 1, value: 0 }),
    ],
  },
  'food-web': {
    name: 'food web',
    about:
      'A board with a meadow. Grasshoppers and mice eat grass, frogs eat grasshoppers, snakes eat mice and frogs, and hawks eat mice and snakes. You can take an animal out and see what happens to the others in time. 50 stands for the usual number of each.',
    controls: SPECIES.map((animal) => choice(animal, animal, ['there', 'gone'])),
  },
} satisfies Catalog

/** Keeps the results in line with the settings, and says what a person would see. */
export function simulateNature(world: World): void {
  const things = world.things.filter(({ equipment = '' }) => Object.hasOwn(NATURE, equipment))
  if (!things.length) return
  const update = ({ id, equipment }: Thing) => {
    const read = (property: string) => Number(world.value(id, property))
    const show = (values: Record<string, number | string | boolean>) => {
      for (const [property, value] of Object.entries(values)) world.setValue(id, property, value)
    }
    const say = (note: string) => world.setNote(id, note)
    switch (equipment) {
      case 'microscope': {
        const slide = world.things.find((thing) => {
          const place = world.placeOf(thing.id)
          return place.at === 'on' && place.id === id
        })
        const power = read('magnification')
        const [at, off] = SHARP[power]!
        const far = Math.abs(read('focus') - at)
        const sharp = far <= off
        show({ sharp: Boolean(slide) && sharp, power, field: tidy(fieldOf(power), 2) })
        if (!slide) return say('the screen is bright and empty')
        if (!sharp)
          return say(far - off > 20 ? 'the screen shows only a blur' : 'the screen is a little blurred')
        const { size, close, seen = close } = SPECIMENS[specimenOf(slide.values)]!
        const across = fieldOf(power) / size
        const many =
          across >= 10 ? `about ${Math.round(across / 5) * 5}` : `about ${Math.max(1, Math.round(across))}`
        const clear = across < MOST_ACROSS
        return say(
          `the view is sharp and ${tidy(fieldOf(power), 2)} mm wide, and shows ${clear ? `${close}. Side by side, ${many} would fit across it` : seen}`,
        )
      }
      case 'plant': {
        const now = grow(read('light'), read('water'), read('days'))
        show(now)
        return say(`it is ${now.height} cm high, with ${now.leaves} ${now.color} leaves`)
      }
      case 'body-model': {
        const effort = read('effort')
        const now = { 'heart-rate': 70 + 12 * effort, breaths: 14 + 3 * effort }
        show({ ...now, temperature: tidy(37 + 0.1 * effort) })
        const sweat =
          effort > 6 ? ', and the skin is wet with sweat' : effort > 3 ? ', and the skin is damp' : ''
        return say(
          `it shows ${SYSTEMS[String(world.value(id, 'system'))]}, the heart beats ${now['heart-rate']} times and the lungs fill ${now.breaths} times a minute at ${tidy(37 + 0.1 * effort)} °C${sweat}`,
        )
      }
      case 'weather-model': {
        const now = weather(read('temperature'), read('vapor'))
        show(now)
        const seen = {
          clear: 'the air is clear',
          hazy: 'the air is damp and a little hazy',
          cloudy: 'tiny drops float in the air as cloud',
          rain: 'drops form and fall as rain',
          snow: 'ice crystals form and fall as snow',
        }[now.sky]
        const more = now.fallen
          ? `${now.fallen} g of water has come out of each cubic meter`
          : now['dew-point'] === 'none'
            ? 'there is no water vapor in it'
            : `drops would form below ${now['dew-point']} °C`
        return say(`${seen}, the air holds ${now.humidity}% of the water vapor it can, and ${more}`)
      }
      case 'stream-table': {
        const planted = world.value(id, 'cover') === 'plants'
        const eroded = Math.round(2 * read('minutes') * read('flow') * read('slope') * (planted ? 0.2 : 1))
        show({ eroded })
        return say(
          eroded
            ? `the water has cut a ${eroded < 100 ? 'shallow' : eroded < 400 ? 'clear' : 'deep, winding'} channel, and ${eroded} g of sand lies in a fan at the low end`
            : 'the sand is smooth',
        )
      }
      case 'rock-layers': {
        const { rock, fossil, age, about } = layerAt(read('depth'))
        show({ rock, fossil, age })
        const old = age ? `, about ${age} million years old` : ''
        return say(`the drill brings up ${about}${old}`)
      }
      case 'orbit-model': {
        const now = sky(read('day'), read('moon-day'))
        show(now)
        const lean = Math.cos((2 * Math.PI * read('day')) / 365.25)
        const little = Math.abs(lean) < 0.9 ? 'a little ' : ''
        const how =
          Math.abs(lean) < 0.15
            ? 'neither toward the Sun nor away from it'
            : `${little}${lean > 0 ? 'away from' : 'toward'} the Sun`
        const moonDay = read('moon-day')
        // Half a month is the far side of its path, so both halves of the month mirror each other.
        const apart = Math.min(moonDay, LUNAR_MONTH - moonDay)
        const place =
          apart < 1
            ? 'between the Earth and the Sun'
            : apart < 6
              ? 'near the side of the Earth toward the Sun'
              : apart < 8.5
                ? 'beside the Earth, a quarter of the way around from the Sun'
                : apart < 13.5
                  ? 'near the side of the Earth away from the Sun'
                  : 'on the side of the Earth away from the Sun'
        const about = now.phase.includes('quarter') ? ', about half' : ''
        const side = /new|full/.test(now.phase) ? '' : `, on the ${moonDay < 15 ? 'right' : 'left'}`
        return say(
          `the north end of the Earth leans ${how}, and the day at 40 degrees north has ${now.daylight} hours of light. The Moon is ${place}, and ${now.lit}% of the side we see is lit${about}${side}`,
        )
      }
      case 'food-web': {
        const now = populations(new Set(SPECIES.filter((animal) => world.value(id, animal) === 'gone')))
        show(Object.fromEntries(Object.entries(now).map(([kind, many]) => [`${kind}-level`, many])))
        const how = (many: number) =>
          many === 0
            ? 'none'
            : `${many}, ${many < 48 ? 'fewer than usual' : many > 52 ? 'more than usual' : 'as usual'}`
        return say(
          Object.entries(now)
            .map(([kind, many]) => `${kind} ${how(many)}`)
            .join('; '),
        )
      }
    }
  }
  for (const thing of things) update(thing)
  world.subscribe((outcome) => {
    // A lesson can set things out without a deed.
    if (!outcome) for (const thing of things) update(thing)
  })
  world.addEffect(({ action, target, to }) => {
    if (action === 'travel') return
    for (const thing of things) update(thing)
    // A slide on the microscope changes what the screen shows.
    const changed = action === 'place' && to !== undefined ? to : action === 'set' ? target : undefined
    if (changed === undefined || world.stations.some(({ id }) => id === changed)) return
    const { equipment = '' } = world.thing(changed)
    if (!Object.hasOwn(NATURE, equipment)) return
    const note = world.noteOf(changed)
    return note ? { message: `${note[0]!.toUpperCase()}${note.slice(1)}.` } : undefined
  })
}
