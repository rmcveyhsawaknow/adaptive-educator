import type { Catalog, Equipment } from './outfit'

// Small models with a plate in front that the words of a lab stand on, and the places they are brought to. They do
// what a card and a chart do, with something to see. No three.js here. `prop-models.ts` puts them together, and one
// file for each group draws them, such as `props-work.ts`.

interface Group {
  things: readonly string[]
  places: readonly string[]
}

export const PROPS = {
  work: {
    things: [
      'pumps',
      'filters',
      'foam',
      'bent-post',
      'dock-door',
      'trailer',
      'raised-forks',
      'forklift',
      'full-rack',
      'bells',
      'spokes',
      'brake-pads',
      'locks',
      'bike-frame',
      'glue',
      'gauge',
      'hand-wheel',
      'pill-bottle',
      'liquid-bottle',
      'drop-bottle',
      'label',
    ],
    places: [
      'shelf',
      'stop',
      'go',
      'cart',
      'door',
      'corner',
      'cable',
      'shaft',
      'pipe',
      'basket',
      'counter',
      'pharmacist',
    ],
  },
  nature: {
    things: [
      'thermometer',
      'drain',
      'vine',
      'willow',
      'net',
      'tower',
      'lawn',
      'moose',
      'wolf',
      'fir',
      'owls',
      'weeds',
      'pine-roots',
      'bee',
      'fallen-trees',
      'crust',
      'moss',
      'alder',
      'spruce',
      'hemlock',
      'sailboat',
      'fish',
    ],
    places: [
      'ice-cave',
      'ice-hut',
      'hurt-woods',
      'new-woods',
      'crate',
      'den',
      'tug',
      'arch',
      'burnt',
      'valley',
      'dock',
      'buoy',
      'lighthouse',
      'reef',
      'pail',
    ],
  },
  town: {
    things: [
      'swing',
      'pond',
      'garden',
      'bus',
      'street-sign',
      'building',
      'rider',
      'hands',
      'paper-birds',
      'speaker',
      'picture',
    ],
    places: [
      'playground',
      'meadow',
      'fence',
      'field',
      'open-gate',
      'shut-gate',
      'notice',
      'measure',
      'armchair',
      'round-table',
      'easel',
      'wall',
      'telephone',
      'tool-wall',
      'plaza',
      'beds',
      'bus-stop',
      'press',
    ],
  },
  desk: {
    things: [
      'phone',
      'price-tag',
      'calendar',
      'key',
      'hammer',
      'server',
      'disk',
      'clipboard',
      'id-card',
      'coins',
      'portrait',
      'clip',
    ],
    places: [
      'desk',
      'trash',
      'cabinet',
      'magnifier',
      'logbook',
      'safe',
      'shredder',
      'sieve',
      'mail-tray',
      'review-desk',
      'start',
      'loop',
      'finish',
      'podium',
    ],
  },
  build: {
    things: [
      'stud-wall',
      'open-wall',
      'wire',
      'heating',
      'paint',
      'carpet',
      'cabinet',
      'drywall',
      'sofa',
      'food-trays',
      'beam-bridge',
      'rope-bridge',
      'arch-bridge',
      'truss-bridge',
    ],
    places: [
      'inspector',
      'permit',
      'saw',
      'computer',
      'sensors',
      'canal-gate',
      'food-truck',
      'gas-tank',
      'stream',
      'clock',
      'road',
      'coins',
    ],
  },
  civic: {
    things: [
      'councillor',
      'old-woman',
      'baker',
      'water-glass',
      'old-pipe',
      'river',
      'opening-hours',
      'crossing-guard',
      'raised-crossing',
      'high-bridge',
    ],
    places: ['mirror', 'ballot-box', 'bus-bench', 'lots', 'two-cups', 'form', 'factory', 'bank'],
  },
  study: {
    things: [
      'slug',
      'lettuce',
      'straw-bed',
      'grow-lamp',
      'measured-plants',
      'seed-tray',
      'seedling',
      'snacks',
      'records',
      'walker',
      'coin',
      'adelie',
      'gentoo',
      'cold-fridge',
      'lasers',
      'circuit-board',
      'lab-computer',
      'blackboard',
      'chip',
      'cooling-worker',
      'phone-repairer',
      'web-writer',
    ],
    places: ['dial', 'ruler', 'cliff', 'robot', 'folder', 'flasks', 'vacuum', 'waves'],
  },
  trade: {
    things: [
      'old-phones',
      'coats',
      'foreign-money',
      'bananas',
      'potatoes',
      'plumber',
      'truck',
      'cargo-ship',
      'customs',
      'crane',
      'storm-ship',
      'boxes',
      'lamps',
      'floor-scale',
      'origin-box',
      'invoice',
      'nurse',
      'electrician',
      'solar-installer',
      'small-town',
      'trainees',
      'hot-roof',
    ],
    places: ['price', 'tower', 'heart', 'six-seats'],
  },
  lab: {
    things: [
      'laptop',
      'film',
      'padlock',
      'plug',
      'bead',
      'photos',
      'tank',
      'bowl',
      'panes',
      'snowman',
      'high-swing',
      'ladder',
    ],
    places: [
      'login',
      'chair',
      'router',
      'xray',
      'stair',
      'chain',
      'helix',
      'penguin',
      'eggs',
      'slope',
      'even-steps',
      'growing-steps',
      'belt',
      'ladder',
      'candles',
      'fog',
    ],
  },
  street: {
    things: [
      'fence',
      'door',
      'warning-sign',
      'tunnel',
      'green-bridge',
      'newspaper',
      'mill',
      'night-truck',
      'bread',
      'dike',
      'beacon',
      'ferry',
      'pipes',
    ],
    places: [
      'forest-road',
      'taxi',
      'hall',
      'chimney',
      'band',
      'fireworks',
      'big-shop',
      'bridge',
      'broken-bridge',
    ],
  },
  city: {
    things: [
      'sheet',
      'metronome',
      'microphone',
      'triangle',
      'rope',
      'bed',
      'car',
      'cup',
      'parcel',
      'map',
      'pole',
      'suitcase',
      'protest-sign',
      'gavel',
      'law-book',
      'half-bridge',
      'cloud',
      'two-chairs',
      'tractor',
      'window',
      'bucket',
    ],
    places: [
      'music-stand',
      'twin-tiles',
      'unlike-triangles',
      'two-sizes',
      'cable-tower',
      'carer',
      'dawn',
      'van',
      'flags',
      'congress',
      'white-house',
      'court',
      'courtroom',
      'locked-house',
      'vitals',
      'speech',
      'cooler',
    ],
  },
} as const satisfies Record<string, Group>

export type PropGroup = keyof typeof PROPS
export type ThingOf<G extends PropGroup> = `thing-${(typeof PROPS)[G]['things'][number]}`
export type PlaceOf<G extends PropGroup> = `place-${(typeof PROPS)[G]['places'][number]}`

const idsOf = ({ things, places }: Group): string[] => [
  ...things.map((id) => `thing-${id}`),
  ...places.map((id) => `place-${id}`),
]
const ALL = Object.values(PROPS).flatMap(idsOf)
export const isPropOf = (group: PropGroup) => {
  const ids = idsOf(PROPS[group])
  return (equipment = ''): boolean => ids.includes(equipment)
}
export const isPropThing = (equipment = ''): boolean =>
  equipment.startsWith('thing-') && ALL.includes(equipment)
export const isProp = (equipment = ''): boolean => ALL.includes(equipment)

/** More would cover each other. */
export const ON_PLACE = 6

/** Things lie on these. At the others. */
const FLAT =
  'shelf go cart basket crate burnt dock meadow field notice easel wall tool-wall plaza desk round-table logbook podium mail-tray stair slope belt even-steps growing-steps forest-road form folder'.split(
    ' ',
  )
const whereIn = (id: string) => (FLAT.includes(id.slice('place-'.length)) ? undefined : 'at')
export const PROP_THINGS: readonly string[] = ALL.filter(isPropThing)
const BROUGHT = ['card', 'word-card', 'letter', ...PROP_THINGS]

/**
 * What a person would see. `props-words.ts` fills this in. It is a download of its own, which `openWorld` starts when a
 * lab uses one of these: each room has the catalog, and all of the words in it would be too much.
 */
export const PROP_ABOUT: Record<string, Equipment['about']> = {}

export const PROP_TABLE: Catalog = Object.fromEntries(
  ALL.map((id): [string, Equipment] => {
    const name = id.slice(id.indexOf('-') + 1).replaceAll('-', ' ')
    const about: Equipment['about'] = (values) => {
      const words = PROP_ABOUT[id] ?? `${name}.`
      return typeof words === 'function' ? words(values) : words
    }
    return [
      id,
      isPropThing(id)
        ? { name, about, movable: true }
        : {
            name,
            about,
            holds: { action: 'place', only: BROUGHT, capacity: ON_PLACE, where: whereIn(id) },
          },
    ]
  }),
)
