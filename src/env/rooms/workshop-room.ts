import { pick } from '../equipment/building'
import { inches } from '../equipment/inches'
import { outfit, type Catalog } from '../equipment/outfit'
import { simulateWork } from '../equipment/shop-work'
import { simulateTrades, TRADES } from '../equipment/trades'
import { simulateWiring } from '../equipment/wiring'
import type { Control, World } from '../interaction/world'
import type { WorldModule } from '../registry'
import { SERVICE, simulateService } from '../rigs/service'

// The safety rules follow the US workplace rules for eyes and face (29 CFR 1910.133), hands (1910.138), hearing
// (1910.95), welding (1910.252), woodworking machines (1910.213) and work on circuits (1910.333).

const EYES = 'Chips and dust can fly into your eyes.'
const ARC = 'The arc burns bare eyes and skin within seconds.'

/** The screw of an outlet that a wire goes under. Every wire starts loose, so the wiring is the learner's own work. */
const screwFor = (property: string, name: string): Control => ({
  type: 'choice',
  property,
  name,
  options: [
    { value: 'none', label: 'no screw' },
    { value: 'brass', label: 'the brass screw' },
    { value: 'silver', label: 'the silver screw' },
    { value: 'green', label: 'the green screw' },
  ],
  value: 'none',
})

/** Everything the workshop has. Course authors find the ids in docs/environments/workshop.md. */
/** What the first trades use. */
export const FIRST_EQUIPMENT = {
  // Safety gear
  'safety-glasses': {
    name: 'safety glasses',
    about: 'Clear glasses with side shields. They stop chips and dust from every direction.',
    wearable: true,
  },
  'ear-defenders': {
    name: 'ear defenders',
    about: 'Padded cups for your ears. Loud machines can damage hearing for good.',
    wearable: true,
  },
  'work-gloves': {
    name: 'work gloves',
    about: 'Blue gloves for carrying rough or sharp parts. Take them off near anything that spins.',
    wearable: true,
  },
  'welding-helmet': {
    name: 'welding helmet',
    about:
      'A black shell with a dark window that blocks the bright light and the invisible rays of the arc.',
    wearable: true,
  },
  'welding-gloves': {
    name: 'welding gloves',
    about: 'Thick yellow leather with long pale cuffs. They keep off heat and hot metal drops.',
    wearable: true,
  },
  'welding-jacket': {
    name: 'welding jacket',
    about:
      'Brown leather with a high collar. It covers your arms and neck, and does not melt or catch fire easily.',
    wearable: true,
  },
  'first-aid-kit': {
    name: 'first aid kit',
    about: 'A green box with a white cross. Know where it is before you start work.',
  },
  'fire-extinguisher': {
    name: 'fire extinguisher',
    about:
      'A red cylinder with a black handle, under a red sign. It hangs near hot work, with a clear path to it.',
  },

  // Welding
  welder: {
    name: 'MIG welder',
    about:
      'A machine on wheels with two dials. It feeds a thin wire and pushes current through it, and the arc melts wire and steel together.',
    needs: { gear: ['welding-helmet', 'welding-gloves', 'welding-jacket'], why: ARC },
    controls: [
      { type: 'switch', property: 'on', on: false },
      {
        type: 'number',
        property: 'amperage',
        name: 'current',
        min: 30,
        max: 200,
        step: 5,
        value: 90,
        unit: 'A',
      },
    ],
  },
  'fume-hood': {
    name: 'fume extractor',
    about:
      'A wide steel funnel beside the table that pulls smoke away from your face. Keep your head out of the smoke as well.',
    controls: [{ type: 'switch', property: 'on', on: false }],
  },
  'welding-gun': {
    name: 'welding gun',
    about:
      'A bent steel neck on a black handle. The wire comes out of the copper tip. The trigger starts the wire, the gas and the arc.',
    movable: true,
    runsOn: 'welder',
    needs: { gear: ['welding-helmet', 'welding-gloves', 'welding-jacket'], why: ARC },
    // They start wrong on purpose, so a good bead is the learner's own work.
    controls: [
      {
        type: 'number',
        property: 'travel-speed',
        name: 'travel speed',
        min: 4,
        max: 30,
        step: 1,
        value: 22,
        unit: 'in/min',
      },
      {
        type: 'number',
        property: 'travel-angle',
        name: 'travel angle',
        min: 0,
        max: 45,
        step: 5,
        value: 35,
        unit: '°',
        show: (angle) => `${angle}°`,
      },
      {
        type: 'number',
        property: 'stick-out',
        name: 'wire stick-out',
        min: 0.125,
        max: 1,
        step: 0.125,
        value: 0.875,
        unit: 'in',
        show: inches,
      },
    ],
  },
  'steel-plate': {
    name: 'steel plates',
    about: 'Two flat gray plates set edge to edge for a butt joint.',
    movable: true,
    accepts: [
      { with: 'wire-brush', action: 'use', label: 'Brush the {thing} clean' },
      { with: 'welding-gun', action: 'use', label: 'Weld the {thing} along the joint' },
      { with: 'tape-measure', action: 'measure' },
    ],
  },
  'wire-brush': {
    name: 'wire brush',
    about: 'Stiff steel bristles that take off rust and scale. Clean metal makes a stronger weld.',
    movable: true,
    needs: { gear: ['safety-glasses'], why: 'Bristles and rust can fly into your eyes.' },
  },

  // Electrical
  breaker: {
    name: 'breaker',
    about: 'A gray steel box with rows of black switches. It feeds the practice board.',
    holds: { action: 'place', only: ['breaker-lock'] },
    controls: [{ type: 'switch', property: 'on', on: false }],
  },
  'practice-board': {
    name: 'practice board',
    about: 'A piece of wall with a box for a switch, a box for an outlet and a lamp holder.',
    holds: { action: 'connect', only: ['electrical-cable', 'light-switch', 'outlet'], capacity: 4 },
    accepts: [
      { with: 'screwdriver', action: 'use', label: 'Tighten the terminals of the {thing} with the {tool}' },
      {
        with: 'multimeter',
        action: 'measure',
        label: 'Measure the voltage on the {thing} with the {tool}',
      },
    ],
    isolatedBy: { source: 'breaker', why: 'Live wires can kill, even at home voltage.' },
  },
  'breaker-lock': {
    name: 'safety lock',
    about:
      'A red clip that fits over a breaker, with a padlock and a tag for your name. While it is on, nobody can switch the power back on.',
    movable: true,
  },
  'test-point': {
    name: 'test outlet',
    about: 'An outlet with a yellow frame. It always has power, whatever the breaker does.',
    accepts: [{ with: 'multimeter', action: 'measure', label: 'Measure the voltage at the {thing}' }],
  },
  'electrical-cable': {
    name: 'cable',
    about: 'A black hot wire, a white neutral wire and a bare copper ground wire in one jacket.',
    movable: true,
    accepts: [{ with: 'wire-strippers', action: 'use', label: 'Strip the ends of the {thing}' }],
  },
  'light-switch': {
    name: 'light switch',
    about:
      'A white switch with a small lever, two brass screws and a green one. When it is on, it joins the wires under the brass screws.',
    movable: true,
    controls: [
      { type: 'switch', property: 'on', on: false },
      {
        type: 'choice',
        property: 'wire',
        name: 'wires under its two screws',
        options: [
          { value: 'none', label: 'no wires' },
          { value: 'hot', label: 'both ends of the black hot wire' },
          { value: 'neutral', label: 'both ends of the white neutral wire' },
          { value: 'across', label: 'one black wire and one white wire' },
        ],
        value: 'none',
      },
    ],
  },
  outlet: {
    name: 'outlet',
    about:
      'Two sockets in a cream cover. Its brass screw leads to the short slots, its silver screw to the long slots and its green screw to the round holes.',
    movable: true,
    accepts: [{ with: 'multimeter', action: 'measure', label: 'Measure the voltage at the {thing}' }],
    controls: [
      screwFor('hot-to', 'black hot wire'),
      screwFor('neutral-to', 'white neutral wire'),
      screwFor('ground-to', 'bare ground wire'),
    ],
  },
  'wire-strippers': {
    name: 'wire strippers',
    about:
      'Pliers with red handles and a row of notches. Each notch fits one wire size, so it cuts the plastic and not the copper.',
    movable: true,
  },
  multimeter: {
    name: 'multimeter',
    about:
      'A yellow meter with a screen, a dial, and a red and a black probe. Test it on a known live source before you trust it.',
    movable: true,
  },
  screwdriver: {
    name: 'screwdriver',
    about: 'A flat steel tip on a red handle. Pick a tip that fills the screw slot.',
    movable: true,
  },

  // Woodworking
  'hand-saw': {
    name: 'hand saw',
    about:
      'A long toothed blade with a wooden handle. Start with a few short pulls, then use its whole length.',
    movable: true,
    needs: { gear: ['safety-glasses'], why: EYES },
  },
  hammer: {
    name: 'hammer',
    about:
      'An iron head with a claw on a wooden handle. Hold it near the end and let its weight do the work.',
    movable: true,
    needs: { gear: ['safety-glasses'], why: EYES },
  },
  'combination-square': {
    name: 'combination square',
    about: 'A ruler with a sliding head that marks lines at 90 and 45 degrees.',
    movable: true,
  },
  'tape-measure': {
    name: 'tape measure',
    about:
      'A red case with a steel hook at the end of the tape. The hook moves a little on purpose, to make up for its own thickness.',
    movable: true,
  },
  pencil: {
    name: 'carpenter’s pencil',
    about: 'Flat, so it does not roll away. A thin line gives a more exact cut.',
    movable: true,
  },
  clamp: {
    name: 'clamp',
    about:
      'An iron bar with two jaws and a screw. It holds work still, so your hands stay away from the blade.',
    movable: true,
  },
  'pine-board': {
    name: 'pine board',
    about: 'A straight softwood board. The lines along it are the grain.',
    movable: true,
    controls: (values = {}) =>
      values['read-it']
        ? [
            {
              type: 'number',
              property: 'reading',
              name: 'length that you read',
              min: 0,
              // The end of the slider tells nothing about the board.
              max: 12 * Math.ceil((values.length ?? 24) / 12 + 0.01),
              step: 0.0625,
              value: 0,
              unit: 'in',
              show: inches,
            },
          ]
        : [
            {
              type: 'number',
              property: 'mark-at',
              name: 'place for the pencil line',
              min: 0.0625,
              max: 48,
              step: 0.0625,
              value: 12,
              unit: 'in',
              show: inches,
            },
            // It goes back to the first by itself, so a learner can start again after a wrong cut.
            pick('piece', 'wood', { 'this-one': 'the same board', 'new-one': 'a new board' }),
          ],
    accepts: [
      { with: 'tape-measure', action: 'measure' },
      { with: 'combination-square', action: 'measure', label: 'Check the {thing} for square' },
      { with: 'pencil', action: 'mark', label: 'Mark a cut line on the {thing}' },
      { with: 'hand-saw', action: 'use', label: 'Saw the {thing} along the line' },
      { with: 'hammer', action: 'use', label: 'Drive a nail into the {thing}' },
    ],
  },
  'box-base': {
    name: 'box base',
    about: 'A flat piece of plywood, the bottom of a small box. Four boards stand on it as the sides.',
    holds: { action: 'place', only: ['pine-board'], capacity: 4 },
    accepts: [
      { with: 'combination-square', action: 'measure', label: 'Check the corners on the {thing}' },
      { with: 'hammer', action: 'use', label: 'Nail the sides to the {thing}' },
    ],
  },
  vise: {
    name: 'vise',
    about: 'Two iron jaws at the front of the bench that grip a board while you work on it.',
    holds: { action: 'place', only: ['pine-board'] },
  },
  'band-saw': {
    name: 'band saw',
    about:
      'A machine taller than you. A thin toothed belt runs down through its table, under a yellow guard. Keep fingers well out of its path.',
    needs: { gear: ['safety-glasses', 'ear-defenders'], why: 'It throws dust and it is loud.' },
    bars: {
      gear: ['work-gloves', 'welding-gloves'],
      why: 'A moving blade can catch a glove and pull your hand in.',
    },
    controls: [{ type: 'switch', property: 'on', on: false }],
  },

  // Automotive
  'car-wheel': {
    name: 'front wheel',
    about:
      'A black tire on a steel wheel with five brass lug nuts. Whoever tightens them goes in a star pattern, so that the wheel sits flat. A look alone does not tell whether they are tight.',
    accepts: [
      { with: 'lug-wrench', action: 'use', label: 'Loosen the nuts of the {thing} with the {tool}' },
      { with: 'torque-wrench', action: 'use', label: 'Tighten the nuts of the {thing} with the {tool}' },
      {
        with: 'tire-gauge',
        action: 'measure',
        label: 'Measure the pressure of the {thing} with the {tool}',
      },
    ],
  },
  car: {
    name: 'car',
    about:
      'A small red car, raised to waist height on a lift with two blue posts. Nobody works under a car that only a jack holds up.',
    accepts: [{ with: 'code-reader', action: 'use', label: 'Plug the {tool} into the {thing}' }],
  },
  'lug-wrench': {
    name: 'lug wrench',
    about: 'A long handle with a socket. The length turns a small push into a strong turn.',
    movable: true,
    needs: { gear: ['safety-glasses'], why: 'Rust and grit fall from a car.' },
  },
  'torque-wrench': {
    name: 'torque wrench',
    about: 'Set the number from the car’s manual. The wrench clicks when the nut is tight enough.',
    movable: true,
    needs: { gear: ['safety-glasses'], why: 'Rust and grit fall from a car.' },
    controls: [
      {
        type: 'number',
        property: 'torque',
        name: 'torque',
        min: 20,
        max: 200,
        step: 5,
        value: 80,
        unit: 'N·m',
      },
    ],
  },
  'tire-gauge': {
    name: 'tire gauge',
    about:
      'A round dial on a brass stem. Press it on the valve and read the pressure. The right number is on a label in the door frame.',
    movable: true,
  },
  'oil-filter': {
    name: 'oil filter',
    about:
      'A blue can as big as a mug. It catches metal dust and dirt, and is changed together with the oil.',
    movable: true,
  },
  'drain-pan': {
    name: 'drain pan',
    about: 'A wide black pan. It catches old oil, which goes to a recycling point and never down a drain.',
    movable: true,
    holds: { action: 'place', only: ['oil-filter'] },
  },
  ...TRADES,
  ...SERVICE,
} satisfies Catalog

/** Equipment that is a download of its own, with its rules */
export interface More {
  catalog: Catalog
  simulate(world: World): void
}

/** The whole workshop. It has places for all equipment, so it always needs `MORE` from workshop-more.ts too. */
export const workshopWith =
  (more: More): WorldModule['createWorld'] =>
  ({ bay = 'gear-wall', materials }) => {
    const world = outfit({
      catalog: { ...FIRST_EQUIPMENT, ...more.catalog },
      gearStation: 'gear wall',
      stations: [
        { id: 'gear-wall', name: 'gear wall' },
        { id: 'plumbing-bench', name: 'plumbing bench' },
        { id: 'machining-bench', name: 'machining bench' },
        { id: 'climate-bench', name: 'heating and cooling bench' },
        { id: 'welding-booth', name: 'welding booth' },
        { id: 'electrical-bench', name: 'electrical bench' },
        { id: 'woodworking-bench', name: 'woodworking bench' },
        { id: 'automotive-bay', name: 'automotive bay' },
        { id: 'motor-bay', name: 'motor bay' },
        { id: 'pump-bay', name: 'pump bay' },
        { id: 'heat-pump-bay', name: 'heat pump bay' },
        { id: 'site-corner', name: 'building site' },
        { id: 'metal-shop', name: 'metal shop' },
        { id: 'cutting-bay', name: 'cutting bay' },
        { id: 'house-frame', name: 'house frame' },
        { id: 'slab-and-window', name: 'slab and window' },
        { id: 'trench-site', name: 'trench' },
        { id: 'axle-bay', name: 'front axle bay' },
        { id: 'conduit-bench', name: 'conduit bench' },
        { id: 'bath-corner', name: 'bathroom corner' },
        { id: 'utility-room', name: 'utility room' },
        { id: 'warehouse-corner', name: 'warehouse' },
      ],
      fixed: {
        'gear-wall': [
          'safety-glasses',
          'ear-defenders',
          'work-gloves',
          'welding-helmet',
          'welding-jacket',
          'welding-gloves',
          'first-aid-kit',
        ],
        'welding-booth': ['welder', 'fume-hood', 'fire-extinguisher'],
        'electrical-bench': ['practice-board', 'breaker', 'test-point'],
        'woodworking-bench': ['vise', 'band-saw'],
        'automotive-bay': ['car-wheel', 'car'],
        'plumbing-bench': ['test-rig', 'water-valve', 'drain-pipe'],
        'machining-bench': ['lathe'],
        'climate-bench': ['condenser', 'air-handler', 'thermostat', 'cut-off'],
        'motor-bay': ['conveyor-motor'],
        'pump-bay': ['water-pump'],
        'heat-pump-bay': ['heat-pump'],
        'site-corner': ['hard-hat', 'extension-ladder', 'scaffold', 'site-path'],
        'metal-shop': ['drill-press', 'bench-grinder', 'mill'],
        'cutting-bay': ['gas-cutting-set', 'plasma-cutter', 'cutting-goggles'],
        'house-frame': ['stair-frame', 'roof-frame', 'floor-frame'],
        'slab-and-window': ['slab-form', 'window-unit', 'waterproof-gloves'],
        'trench-site': ['trench'],
        'axle-bay': ['front-axle'],
        'bath-corner': ['wash-basin', 'toilet'],
        'utility-room': ['front-door', 'water-heater', 'furnace', 'furnace-filter', 'duct', 'co-alarm'],
        'warehouse-corner': [
          'pallet-rack',
          'rack-bottom',
          'rack-middle',
          'rack-top',
          'pallet',
          'pallet-jack',
          'walkway',
          'barrier',
          'loading-dock',
          'dock-plate',
        ],
      },
      tools: {
        'welding-booth': ['steel-plate', 'wire-brush', 'welding-gun'],
        'electrical-bench': [
          'electrical-cable',
          'wire-strippers',
          'screwdriver',
          'light-switch',
          'outlet',
          'multimeter',
          'breaker-lock',
        ],
        'woodworking-bench': [
          'pine-board',
          'tape-measure',
          'pencil',
          'combination-square',
          'hand-saw',
          'hammer',
          'clamp',
          'wall-frame',
          ...Array<string>(4).fill('stud'),
          'framing-square',
          'drill',
        ],
        'automotive-bay': [
          'lug-wrench',
          'torque-wrench',
          'tire-gauge',
          'gear-set',
          'car-battery',
          'starter',
          'battery-charger',
          'ignition-key',
          'oil-filter',
          'drain-pan',
          'sensor-plug',
          'code-reader',
        ],
        'plumbing-bench': [
          'water-pipe',
          'water-pipe',
          'pipe-fitting',
          'pipe-cutter',
          'reamer',
          'pressure-gauge',
          'spirit-level',
        ],
        'machining-bench': ['round-bar', 'gauge-part', 'turning-tool', 'caliper', 'micrometer'],
        'climate-bench': ['gauge-set', 'air-thermometer', 'coil-brush', 'air-filter'],
        'motor-bay': [
          'personal-lock',
          'proving-unit',
          'clamp-meter',
          'infrared-thermometer',
          'drive-belt',
          'motor-bearing',
          'motor-fuse',
          'contactor',
        ],
        'pump-bay': ['pump-seal', 'pump-strainer'],
        'heat-pump-bay': ['run-capacitor', 'bleed-resistor'],
        'site-corner': [
          'do-not-use-tag',
          'data-sheet',
          'spray-bottle',
          'crate',
          'floor-scale',
          'hand-truck',
        ],
        'metal-shop': ['metal-plate', 'scriber', 'center-punch', 'hand-tap', 'metal-file'],
        'cutting-bay': ['leak-spray', 'spark-lighter'],
        'house-frame': ['drawing-set', 'joist'],
        'axle-bay': ['brake-disc'],
        'bath-corner': ['plumbing-drawing', 'plastic-pipe', 'pipe-primer', 'pipe-cement'],
        'utility-room': ['service-card'],
        'warehouse-corner': ['carton', 'carton', 'carton'],
        'conduit-bench': ['conduit', 'conduit-bender', 'code-pages'],
      },
      // Another ladder leans on the same house, and another trench lies beside the first, wherever the lab starts.
      materialsAt: (equipment) =>
        equipment === 'extension-ladder'
          ? 'site-corner'
          : equipment === 'trench'
            ? 'trench-site'
            : undefined,
      start: bay,
      materials,
    })
    simulateWork(world)
    simulateWiring(world)
    simulateTrades(world)
    simulateService(world)
    more.simulate(world)
    return world
  }
