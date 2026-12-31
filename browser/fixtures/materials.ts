// More than any lab needs, so tests see a full table.
import type { Lab } from '../../src/schema/content'

const material = (equipment: string, quantity = 1, values = {}, id = equipment) => ({
  id: `my-${id}`,
  name: `Lab ${id.replace('-', ' ')}`,
  equipment,
  quantity,
  values,
})

export const MATERIALS: Lab['materials'] = [
  material('fraction-strip'),
  material('fraction-strip', 2, { share: 1 / 2 }, 'half-strip'),
  material('fraction-strip', 4, { share: 1 / 4 }, 'fourth-strip'),
  material('paper-card', 1, { length: 5 }),
  material('paper-strip', 2, { length: 2.375 }),
  material('ruler'),
  material('card', 3),
  material('chart'),
  material('tray'),
  material('counter', 6),
  material('pencil'),
  material('highlighter'),
  material('mystery'),
]

/** For a small box: two long and two short sides, one of them still to be cut. */
export const WOODWORK: Lab['materials'] = [
  material('pine-board', 2, { length: 12 }, 'long-board'),
  material('pine-board', 1, { length: 7 }, 'short-board'),
  material('pine-board', 1, { length: 24 }, 'uncut-board'),
  ...['box-base', 'tape-measure', 'pencil', 'combination-square', 'hand-saw', 'hammer'].map((id) =>
    material(id),
  ),
]

/** A lab that only turns the globe. */
export const GLOBE = [{ id: 'sphere', name: 'Classroom globe', equipment: 'globe', quantity: 1 }]

/** Things to count, measure and weigh with. */
export const MATH: Lab['materials'] = [
  material('mat'),
  material('base-ten', 2, { cubes: 100 }, 'flat'),
  material('base-ten', 3, { cubes: 10 }, 'rod'),
  material('base-ten', 4, { cubes: 1 }, 'cube-of-one'),
  material('coin', 2, { cents: 25 }, 'quarter'),
  material('bill', 1, { cents: 100 }),
  material('clock'),
  material('number-line', 1, { from: -10, to: 10, 'label-every': 2 }),
  material('pan-balance', 1, { bag: 3, 'start-left-bags': 2, 'start-left-ones': 3, 'start-right-ones': 9 }),
  material('tile-grid', 1, { layers: 4 }),
  material('shape-piece', 1, { sides: 6 }),
  ...['cube', 'square-pyramid', 'triangular-prism', 'cylinder', 'cone', 'sphere'].map((id) => material(id)),
]

/** Three kinds of graph at once. */
export const GRAPHS: Lab['materials'] = [
  material('graph-board', 1, { points: 3, join: 2 }, 'shape-graph'),
  material('graph-board', 1, { lines: 2, 'dot-1-x': 1, 'dot-1-y': 4 }, 'line-graph'),
  material('bar-chart'),
]

/** A simulation with chance and many runs, and one without. */
export const MODELS: Lab['materials'] = [
  {
    ...material('simulation-board', 1, {
      start: 40,
      steps: 30,
      grow: 30,
      room: 120,
      lose: 28,
      'open-lose': 1,
      spread: 1,
      runs: 100,
      limit: 10,
      'cost-lose': 2,
    }),
    names: { amount: 'foxes', step: 'year', lose: 'foxes that die on the road' },
  },
  {
    ...material(
      'simulation-board',
      1,
      { start: 20, steps: 24, rest: -5, lose: 10, add: 0, 'open-add': 1, 'add-step': 0.5 },
      'house',
    ),
    names: { amount: 'warmth in the house', step: 'hour', unit: '°C', add: 'heat from the stove' },
  },
]

/** A quantum board with a tile of each kind. */
export const QUBITS: Lab['materials'] = [
  material('quantum-board', 1, { qubits: 3, seed: 7 }),
  material('gate-h', 3),
  material('gate-x', 2),
  ...['z', 's', 't', 'ry', 'phase', 'cz', 'toffoli', 'mark', 'spread'].map((id) => material(`gate-${id}`)),
  material('gate-cnot', 2),
  material('gate-wait', 2),
]

/** A robot with a program, and a network. */
export const BOARDS: Lab['materials'] = [
  material('program-board', 1, { 'goal-column': 2, 'goal-row': 3, 'wall-1-column': 3, 'wall-1-row': 3 }),
  material('block-forward', 3),
  material('block-right', 2),
  material('block-repeat'),
  material('block-end'),
]
/** For a learner who cannot read yet. */
export const PICTURES: Lab['materials'] = [
  material('row'),
  material('picture-seed'),
  material('picture-sprout'),
  material('picture-flower'),
  material('letter-tile', 1, { letter: 2 }),
  material('number-card', 1, { number: 3 }),
  material('counter', 4),
  material('tray'),
]
export const NETWORK: Lab['materials'] = [material('network-board')]

/** For a history lab. */
export const HISTORY: Lab['materials'] = [
  material('timeline', 1, { dates: 1 }),
  material('museum-tablet', 1, { year: -3100 }),
  material('museum-globe', 1, { year: 1492 }),
  material('event-card', 1, { year: 1450 }),
  material('gallery-wall'),
  material('art-city'),
  material('art-waves', 1, { warm: 1 }),
]

/** A globe with layers, and a route between three pins. */
export const LANDS_AND_ROUTES: Lab['materials'] = [
  material('globe', 1, { layers: 1 }),
  { ...material('map-pin', 1, { latitude: 41.9, longitude: 12.5 }), id: 'rome', name: 'Rome' },
  { ...material('map-pin', 1, { latitude: 39.7, longitude: 67 }), id: 'samarkand', name: 'Samarkand' },
  { ...material('map-pin', 1, { latitude: 34.3, longitude: 108.9 }), id: 'xian', name: "Xi'an" },
  { ...material('route'), id: 'road', name: 'Silk road' },
]

/** A town to lay out. */
export const TOWN: Lab['materials'] = [
  material('town-map', 1, { river: 3 }),
  material('town-house', 3),
  ...[
    'apartments',
    'school',
    'shop',
    'park',
    'forest',
    'farm',
    'factory',
    'hospital',
    'library',
    'fire-station',
    'station',
  ].map((kind) => material(`town-${kind}`)),
]

/** Three unknown powders, and all that keeps a beaker warm. */
export const WARMTH: Lab['materials'] = [
  material('beaker', 2),
  material('water'),
  material('timer'),
  material('thermometer'),
  ...[1, 2, 3].map((powder) => material('white-powder', 1, { powder }, `powder-${powder}`)),
  ...['beaker-lid', 'foam-wrap', 'wool-wrap', 'foil-wrap'].map((id) => material(id)),
]

/** For the science lab: something to look at, and cards to say what it shows. */
export const FINDINGS: Lab['materials'] = [
  material('microscope'),
  material('slide'),
  { id: 'gives-food', name: 'Makes food', equipment: 'card' },
  { id: 'lets-air-in', name: 'Lets air in', equipment: 'card' },
  { id: 'jobs', name: 'Jobs of the leaf', equipment: 'chart', only: true },
  { id: 'parts', name: 'Tray for parts', equipment: 'tray' },
  { id: 'plant-row', name: 'Row', equipment: 'row' },
  ...['seed', 'sprout', 'flower'].map((name) => material(`picture-${name}`)),
]

/** A bench with many settings and choices. */
export const PHOTONS: Lab['materials'] = [
  material('laser-goggles'),
  material('data-logger'),
  material('photon-bench', 1, { drift: 100 }, 'bench'),
]
