import type { Lab } from '../../schema/content'
import { WORK_TABLE } from '../equipment/order'
import { outfit, type Catalog } from '../equipment/outfit'
import { simulateTable, TABLETOP } from '../equipment/tabletop'
import { simulate } from '../lab/experiments'
import { FORCES, simulateForces } from '../lab/forces'
import { NATURE, simulateNature } from '../lab/nature'
import { COVERS } from '../lab/physics'
import type { WorldModule } from '../registry'

// The safety rules follow the US rules for eyes and face (29 CFR 1910.133), hands (1910.138) and eyewash
// stations (1910.151).

const SPLASH = 'Drops can splash into your eyes.'

const pours = (liquid: string) => ({
  with: liquid,
  action: 'use' as const,
  label: 'Pour 50 mL of {tool} into the {thing}',
})
const rod = (name: string, about: string) => ({
  name,
  about,
  movable: true,
  accepts: [{ with: 'ruler', action: 'measure' as const, label: 'Measure the {thing} with the {tool}' }],
})
const part = (name: string, about: string) => ({
  name,
  about,
  movable: true,
  accepts: [
    {
      with: 'voltmeter',
      action: 'measure' as const,
      label: 'Measure the voltage across the {thing}',
    },
    {
      with: 'ammeter',
      action: 'measure' as const,
      label: 'Measure the current through the {thing}',
    },
  ],
})

/** Everything the science lab has. Course authors find the ids in docs/environments/science-lab.md. */
export const LAB_EQUIPMENT = {
  // Safety
  'safety-goggles': {
    name: 'safety goggles',
    about: 'Clear goggles with a soft edge that seals against your face, so splashes cannot get in.',
    wearable: true,
  },
  'lab-coat': {
    name: 'lab coat',
    about: 'A long white coat. It keeps spills off your clothes and skin, and comes off quickly.',
    wearable: true,
  },
  'heat-gloves': {
    name: 'heat gloves',
    about: 'Thick yellow gloves with long pale cuffs, for lifting hot glass.',
    wearable: true,
  },
  eyewash: {
    name: 'eyewash',
    about:
      'A green bowl on the wall with two small fountains. If something gets into your eyes, rinse them here for 15 minutes and call for help.',
  },
  'first-aid-kit': {
    name: 'first aid kit',
    about: 'A green box with a white cross. Know where it is before you start work.',
  },
  'fire-extinguisher': {
    name: 'fire extinguisher',
    about: 'A red cylinder with a black handle, under a red sign, with a clear path to it.',
  },

  // Chemistry
  sink: {
    name: 'sink',
    about: 'A steel basin with a curved tap. Everything used on this bench may go down this drain.',
    accepts: [{ with: 'beaker', action: 'use', label: 'Empty the {tool} into the {thing} and rinse it' }],
  },
  'hot-plate': {
    name: 'hot plate',
    about:
      'A white box with a round gray plate on top. The light shows that it is on. The plate stays hot long after the light goes out, and looks the same hot or cold, so never touch it.',
    needs: { gear: ['safety-goggles'], why: 'Hot liquid can splash.' },
    holds: { action: 'place', only: ['beaker'] },
    controls: [{ type: 'switch', property: 'on', on: false }],
  },
  beaker: {
    name: 'beaker',
    about: 'A straight glass cup with a spout. It has room for 250 mL and weighs 100 g.',
    movable: true,
    accepts: [
      pours('water'),
      pours('vinegar'),
      { with: 'baking-soda', action: 'use', label: 'Add one level spoon of {tool} to the {thing}' },
      { with: 'white-powder', action: 'use', label: 'Add one level spoon of {tool} to the {thing}' },
      { with: 'cabbage-juice', action: 'use', label: 'Add a few drops of {tool} to the {thing}' },
      { with: 'thermometer', action: 'measure', label: 'Measure the temperature in the {thing}' },
      { with: 'ph-meter', action: 'measure', label: 'Measure the pH in the {thing}' },
      { with: 'timer', action: 'use', label: 'Let one minute pass for the {thing}' },
    ],
    holds: { action: 'place', only: Object.keys(COVERS), capacity: 4 },
  },
  water: {
    name: 'water',
    about: 'A clear plastic bottle of pure water at room temperature.',
    movable: true,
  },
  vinegar: {
    name: 'vinegar',
    about:
      'A bottle with a red cap and a clear liquid. Vinegar is water with 5 % acetic acid, which makes it sour.',
    movable: true,
    needs: { gear: ['safety-goggles'], why: SPLASH },
  },
  'baking-soda': {
    name: 'baking soda',
    about: 'A blue box of white powder with a spoon. One level spoon is 4.2 g.',
    movable: true,
    needs: { gear: ['safety-goggles'], why: 'It foams with vinegar. ' + SPLASH },
  },
  'white-powder': {
    name: 'white powder',
    about: 'A glass jar of fine white powder with a spoon. It has no label.',
    movable: true,
    needs: { gear: ['safety-goggles'], why: 'Powder can get into your eyes.' },
  },
  'beaker-lid': {
    name: 'lid',
    about: 'A thick cork lid for a beaker, with a small hole for a thermometer or a probe. It weighs 15 g.',
    movable: true,
  },
  'foam-wrap': {
    name: 'foam wrap',
    about: 'A thick sleeve of soft blue foam that goes around a beaker. It weighs 4 g.',
    movable: true,
  },
  'wool-wrap': {
    name: 'wool wrap',
    about: 'A knitted red sleeve that goes around a beaker. It weighs 12 g.',
    movable: true,
  },
  'foil-wrap': {
    name: 'foil wrap',
    about: 'A thin, shiny sleeve of aluminum foil that goes around a beaker. It weighs 3 g.',
    movable: true,
  },
  'cabbage-juice': {
    name: 'red cabbage juice',
    about: 'A small bottle of purple juice. It turns red or pink in an acid, and blue or green in a base.',
    movable: true,
    needs: { gear: ['safety-goggles'], why: SPLASH },
  },
  thermometer: {
    name: 'thermometer',
    about: 'A thin steel probe with a screen on top. It reads to a tenth of a degree.',
    movable: true,
  },
  'ph-meter': {
    name: 'pH meter',
    about:
      'A teal handle with a screen and a glass tip. Below 7 is an acid, 7 is neutral and above 7 is a base.',
    movable: true,
  },
  timer: {
    name: 'lab timer',
    about: 'A square timer with one large button. A minute in this lab passes at once.',
    movable: true,
  },

  // Measuring
  balance: {
    name: 'balance',
    about: 'A flat steel pan on a white base with a screen. It shows the mass of what is on it.',
    holds: {
      action: 'place',
      only: ['beaker', 'aluminum-rod', 'brass-rod', 'oak-rod', 'pebble', ...Object.keys(COVERS)],
    },
  },
  'measuring-cylinder': {
    name: 'measuring cylinder',
    about:
      'A tall glass tube with lines for every milliliter, filled with water to 50 mL. Read it at eye level, at the bottom of the curve.',
    holds: { action: 'place', only: ['aluminum-rod', 'brass-rod', 'oak-rod', 'pebble'] },
  },
  'aluminum-rod': rod('aluminum rod', 'A short, pale gray metal rod. It feels light for its size.'),
  'brass-rod': rod('brass rod', 'A short, yellow metal rod. It feels heavy for its size.'),
  'oak-rod': rod('oak rod', 'A short, round piece of brown wood, as large as the metal rods.'),
  pebble: {
    name: 'pebble',
    about: 'A smooth gray stone with an uneven shape, so a ruler does not tell you its volume.',
    movable: true,
  },
  ruler: {
    name: 'ruler',
    about: 'A wooden ruler with a line for each millimeter.',
    movable: true,
  },

  // Circuits
  'power-supply': {
    name: 'power supply',
    about:
      'A blue box with a dial, a red and a black socket. It gives a steady, low voltage. Switch it off before you change a circuit.',
    controls: [
      { type: 'switch', property: 'on', on: false },
      {
        type: 'number',
        property: 'voltage',
        name: 'voltage',
        min: 1,
        max: 12,
        step: 1,
        value: 6,
        unit: 'V',
      },
    ],
  },
  'circuit-board': {
    name: 'circuit board',
    about:
      'A white board with room for three parts, wired to the power supply. In series, the parts share one loop. In parallel, each part has a branch of its own. In series, the board closes the gaps between the parts.',
    holds: { action: 'connect', only: ['resistor-100', 'resistor-200', 'bulb'], capacity: 3 },
    controls: [
      {
        type: 'choice',
        property: 'layout',
        name: 'wiring',
        options: [
          { value: 'series', label: 'series' },
          { value: 'parallel', label: 'parallel' },
        ],
        value: 'series',
      },
    ],
    accepts: [
      { with: 'voltmeter', action: 'measure', label: 'Measure the voltage across the whole {thing}' },
      { with: 'ammeter', action: 'measure', label: 'Measure the total current into the {thing}' },
    ],
    isolatedBy: {
      source: 'power-supply',
      why: 'Low voltage can still do harm: a wrong connection can get hot enough to burn you.',
    },
  },
  'resistor-100': part(
    '100 ohm resistor',
    'A small tan tube with brown, black and brown bands, which stand for 100 ohms.',
  ),
  'resistor-200': part(
    '200 ohm resistor',
    'A small tan tube with red, black and brown bands, which stand for 200 ohms.',
  ),
  bulb: part(
    'light bulb',
    'A small glass bulb with a resistance of 150 ohms. More power makes it brighter.',
  ),
  voltmeter: {
    name: 'voltmeter',
    about: 'A yellow meter marked V. It touches both ends of a part and shows the voltage across it.',
    movable: true,
  },
  ammeter: {
    name: 'ammeter',
    about: 'A red meter marked mA. It becomes part of the loop and shows the current through it.',
    movable: true,
  },

  // Motion
  ramp: {
    name: 'ramp',
    about: 'A smooth steel track, 1 meter long. One end can be raised.',
    holds: { action: 'place', only: ['cart'] },
    controls: [
      {
        type: 'number',
        property: 'angle',
        name: 'angle of the ramp',
        min: 5,
        max: 30,
        step: 5,
        value: 10,
        unit: 'degrees',
      },
    ],
    accepts: [
      { with: 'stopwatch', action: 'measure', label: 'Let the cart go on the {thing} and time it' },
    ],
  },
  pendulum: {
    name: 'pendulum',
    about: 'A brass ball on a thin string, hanging from an iron stand.',
    controls: [
      {
        type: 'number',
        property: 'length',
        name: 'length of the string',
        min: 20,
        max: 80,
        step: 10,
        value: 50,
        unit: 'cm',
      },
    ],
    accepts: [{ with: 'stopwatch', action: 'measure', label: 'Time ten swings of the {thing}' }],
  },
  cart: {
    name: 'cart',
    about:
      'A small red cart with nearly frictionless wheels and a flat top for a weight. Its mass is 500 g.',
    movable: true,
    holds: { action: 'place', only: ['weight'] },
  },
  weight: {
    name: 'weight',
    about: 'An iron block of 500 g that fits on the cart. With it, the cart has twice the mass.',
    movable: true,
  },
  stopwatch: {
    name: 'stopwatch',
    about: 'A round steel watch with one button. It reads to a hundredth of a second.',
    movable: true,
  },

  // Living things, weather, rocks and space
  ...NATURE,

  // Magnets, light, waves, motion and heat
  ...FORCES,
} satisfies Catalog

/** Tables with nothing of their own. A lab that uses another bay has no such place, because it would be empty. */
const TABLES = [
  { id: 'discovery-table', name: 'discovery table' },
  { id: 'physics-table', name: 'physics table' },
]

/** Things that are measured in inches. The lab measures in centimeters. */
const IN_INCHES = ['fraction-strip', 'paper-strip', 'paper-card']
const forTable = Object.entries(TABLETOP).filter(
  ([id]) => !Object.hasOwn(LAB_EQUIPMENT, id) && !IN_INCHES.includes(id),
)
/** Cards, charts and trays go on a table of their own, so a chart never covers an experiment. */
export const LAB_TABLE: Catalog = {
  ...Object.fromEntries(forTable),
  tray: {
    ...TABLETOP.tray!,
    holds: {
      action: 'place',
      // Long tools and bottles have no place on it.
      only: [
        ...forTable.flatMap(([id, { movable }]) => (movable && id !== 'tray' ? [id] : [])),
        ...['pebble', 'slide', 'material-sample'],
      ],
      capacity: 24,
    },
  },
}
const isForTable = (equipment = '') => Object.hasOwn(LAB_TABLE, equipment)
export const needsTable = (materials: Lab['materials'] = []) =>
  materials.some(({ equipment }) => isForTable(equipment))

export const createWorld: WorldModule['createWorld'] = ({ bay = 'safety-station', materials }) => {
  const hasTable = needsTable(materials)
  const world = outfit({
    catalog: { ...LAB_TABLE, ...LAB_EQUIPMENT },
    gearStation: 'safety station',
    stations: [
      { id: 'safety-station', name: 'safety station' },
      { id: 'chemistry-bench', name: 'chemistry bench' },
      { id: 'measuring-bench', name: 'measuring bench' },
      { id: 'circuit-bench', name: 'circuit bench' },
      { id: 'demonstration-table', name: 'demonstration table' },
      ...TABLES.filter(({ id }) => !materials || id === bay),
      ...(hasTable ? [{ id: WORK_TABLE, name: 'work table' }] : []),
    ],
    fixed: {
      'safety-station': [
        'safety-goggles',
        'lab-coat',
        'heat-gloves',
        'eyewash',
        'first-aid-kit',
        'fire-extinguisher',
      ],
      'chemistry-bench': ['sink', 'hot-plate'],
      'measuring-bench': ['balance', 'measuring-cylinder'],
      'circuit-bench': ['power-supply', 'circuit-board'],
      'demonstration-table': ['ramp', 'pendulum'],
    },
    tools: {
      'chemistry-bench': [
        'beaker',
        'water',
        'vinegar',
        'baking-soda',
        'cabbage-juice',
        'thermometer',
        'ph-meter',
        'timer',
      ],
      'measuring-bench': ['aluminum-rod', 'brass-rod', 'oak-rod', 'pebble', 'ruler'],
      'circuit-bench': ['resistor-100', 'resistor-200', 'bulb', 'voltmeter', 'ammeter'],
      'demonstration-table': ['cart', 'weight', 'stopwatch'],
      'discovery-table': Object.keys(NATURE),
      // The high boards stand at the back, so they hide nothing. A lab can also ask for the collision track.
      'physics-table': [
        'light-box',
        'lens-bench',
        'wave-spring',
        'push-box',
        'coil',
        'string-box',
        'insulated-cup',
        'sample-tester',
        'magnet-pair',
        'material-sample',
      ],
    },
    start: bay,
    materials,
    materialsAt: (equipment) => (isForTable(equipment) ? WORK_TABLE : undefined),
  })
  simulate(world)
  simulateNature(world)
  simulateForces(world)
  if (hasTable) simulateTable(world)
  return world
}
