import { describe, expect, it } from 'vitest'
import type { Lab } from '../../src/schema/content'
import { labSchema } from '../../src/schema/content'
import { play } from './play'

// Small labs for equipment that no course uses yet, played as the labs of courses are.

type Step = Lab['stages'][number]['steps'][number]
const step = (id: string, action: Step['action'], target: string, rest: Partial<Step> = {}): Step => ({
  id,
  instruction: 'Do it.',
  action,
  target,
  check: { type: 'done' },
  ...rest,
})
const range = (property: string, min: number, max: number) => ({
  type: 'range' as const,
  property,
  min,
  max,
})
const equals = (property: string, value: string | number | boolean) => ({
  type: 'equals' as const,
  property,
  value,
})
const material = (id: string, equipment = id, rest: Partial<Lab['materials'][number]> = {}) => ({
  id,
  name: id.replaceAll('-', ' '),
  equipment,
  ...rest,
})

function lab(materials: Lab['materials'], steps: Step[]): Lab {
  return labSchema.parse({
    id: 'sample',
    title: 'Sample',
    summary: 'A lab for the tests.',
    minutes: 10,
    guidance: ['guided'],
    skills: ['computing.algorithms.repeat-decide'],
    difficulty: 0,
    goal: 'Try the equipment.',
    materials,
    stages: [{ id: 'work', title: 'Work', ordered: true, steps }],
    hazards: [],
    rubric: { weights: { accuracy: 1, order: 0, safety: 0, time: 0 }, targetMinutes: 10, passScore: 0.7 },
  })
}

const LABS: Record<string, { environment: Parameters<typeof play>[0]['environment']; lab: Lab }> = {
  'a Bell pair on the quantum board': {
    environment: { kind: 'science' },
    lab: lab(
      [
        material('board', 'quantum-board', {
          values: { qubits: 2, seed: 3, 'target-00': 1, 'target-11': 1, 'read-controls': 1 },
        }),
        material('h', 'gate-h'),
        material('cnot', 'gate-cnot'),
      ],
      [
        step('run-bell', 'switch-on', 'board', { check: range('match', 0.999, 1) }),
        step('see-counts', 'inspect', 'board', { check: range('count-00', 450, 550) }),
        step('see-none', 'inspect', 'board', { check: equals('count-01', 0) }),
        step('see-pair', 'inspect', 'board', { check: equals('entangled-1-2', true) }),
        step('read-other-way', 'set', 'board', { check: equals('read-1', 'x') }),
      ],
    ),
  },
}

Object.assign(LABS, {
  'a plan for foxes on the simulation board': {
    environment: { kind: 'classroom' },
    lab: lab(
      [
        material('valley', 'simulation-board', {
          values: {
            start: 40,
            steps: 30,
            spread: 1,
            grow: 30,
            room: 120,
            lose: 28,
            'open-lose': 1,
            'cost-lose': 2,
            limit: 10,
            runs: 100,
          },
          names: { amount: 'foxes', step: 'year', lose: 'foxes that die on the road' },
        }),
      ],
      [
        step('run-first', 'switch-on', 'valley', { check: range('failed', 40, 100) }),
        step('fewer-die', 'set', 'valley', { check: equals('lose', 12) }),
        step('run-second', 'switch-on', 'valley', { check: range('failed', 0, 5) }),
        step('see-price', 'inspect', 'valley', { check: equals('cost', 32) }),
      ],
    ),
  },
})

const outdoors = (bay: string) => ({
  environment: { kind: 'science' as const, room: 'field-station' as const, bay },
})
Object.assign(LABS, {
  'counting plants in a meadow': {
    ...outdoors('meadow'),
    lab: lab(
      [
        material('plot', 'meadow-plot', { values: { meadow: 2 } }),
        material('frame', 'quadrat'),
        material('numbers', 'random-numbers'),
        material('book', 'field-notebook'),
        material('traps', 'beetle-traps', { values: { beetles: 200 } }),
      ],
      [
        step('lay-frame', 'place', 'frame', { to: 'plot' }),
        step('first-place', 'use', 'frame', { with: 'numbers' }),
        step('first-count', 'measure', 'frame', {
          with: 'book',
          given: [{ target: 'plot', feedback: 'Not yet.', check: range('random-samples', 0, 200) }],
        }),
        step('set-place', 'set', 'frame', { check: equals('along', 12) }),
        step('second-count', 'measure', 'frame', {
          with: 'book',
          given: [{ target: 'plot', feedback: 'Not yet.', check: equals('samples', 2) }],
        }),
        step('two-nights', 'set', 'traps', { check: equals('night', 2) }),
        step('see-marks', 'inspect', 'traps', { check: range('marked-again', 5, 60) }),
      ],
    ),
  },
  'finding what makes a stream unhealthy': {
    ...outdoors('stream-bank'),
    lab: lab(
      [
        material('stream', 'stream', { values: { cause: 1 } }),
        material('bottle', 'sample-bottle'),
        material('kit', 'water-test-kit'),
        material('net', 'kick-net'),
        material('boots', 'rubber-boots'),
      ],
      [
        step('put-on-boots', 'wear', 'boots'),
        step('go-below', 'set', 'stream', { check: equals('place', 'below-the-drain') }),
        step('fill', 'use', 'stream', { with: 'bottle' }),
        step('choose-test', 'set', 'kit', { check: equals('test', 'oxygen') }),
        step('test-oxygen', 'measure', 'bottle', { with: 'kit', check: range('oxygen', 3, 4) }),
        step('catch', 'use', 'stream', { with: 'net', check: equals('mayflies', 0) }),
      ],
    ),
  },
  'reading soil and corners at the field edge': {
    ...outdoors('field-edge'),
    lab: lab(
      [
        material('plot', 'soil-plot', { values: { soil: 3 } }),
        material('auger', 'soil-auger'),
        material('corner', 'survey-peg', { values: { east: 30, north: 40, up: -1.2 } }),
        material('pole', 'prism-pole'),
      ],
      [
        step('set-depth', 'set', 'auger', { check: equals('depth', 50) }),
        step('drill', 'measure', 'plot', {
          with: 'auger',
          check: equals('clay', 55),
          given: [{ target: 'plot', feedback: 'Too high.', check: equals('horizon', 'b') }],
        }),
        step('sight', 'measure', 'corner', { with: 'pole', check: equals('distance', 50) }),
      ],
    ),
  },
  'reading a rock face': {
    ...outdoors('outcrop'),
    lab: lab(
      [
        material('face', 'rock-face'),
        ...[
          'hand-lens',
          'compass-clinometer',
          'long-tape',
          'acid-dropper',
          'hard-hat',
          'safety-goggles',
        ].map((id) => material(id)),
      ],
      [
        step('hat', 'wear', 'hard-hat'),
        step('goggles', 'wear', 'safety-goggles'),
        step('go-up', 'set', 'face', { check: equals('layer', 4) }),
        step('look', 'measure', 'face', { with: 'hand-lens', check: equals('grain', 1) }),
        step('acid', 'use', 'face', { with: 'acid-dropper', check: equals('fizzes', true) }),
        step('dip', 'measure', 'face', { with: 'compass-clinometer', check: range('dip', 17, 19) }),
        step('thick', 'measure', 'face', { with: 'long-tape', check: range('thickness', 1, 1.2) }),
      ],
    ),
  },
} satisfies typeof LABS)

const hall = (bay: string) => ({
  environment: { kind: 'science' as const, room: 'test-hall' as const, bay },
})
const logger = material('logger', 'data-logger')
const goggles = material('goggles', 'safety-goggles')
const read = (id: string, target: string, check: Parameters<typeof step>[3]) =>
  step(id, 'measure', target, { with: 'logger', ...check })
Object.assign(LABS, {
  'pulling a sample and loading a beam': {
    ...hall('materials'),
    lab: lab(
      [
        goggles,
        logger,
        material('frame', 'load-frame'),
        material('bar', 'test-sample', { values: { sample: 1 } }),
        material('supports', 'beam-rig'),
        material('beam', 'test-beam', { values: { material: 1 } }),
        material('press', 'column-rig'),
      ],
      [
        step('eyes', 'wear', 'goggles'),
        step('grip', 'place', 'bar', { to: 'frame' }),
        step('stretch', 'set', 'frame', { check: equals('stretch', 5) }),
        read('elastic', 'frame', { check: range('stress', 199, 201) }),
        step('to-the-end', 'set', 'frame', { check: equals('stretch', 22) }),
        step('look', 'inspect', 'frame', { check: equals('broken', true) }),
        step('lay', 'place', 'beam', { to: 'supports' }),
        step('size', 'set', 'beam', { check: equals('depth', 200) }),
        step('load', 'set', 'supports', { check: equals('load', 40) }),
        read('sag', 'supports', { check: range('factor', 1.5, 10) }),
        step('push', 'set', 'press', { check: equals('load', 1000) }),
        step('buckles', 'inspect', 'press', { check: equals('buckled', true) }),
      ],
    ),
  },
  'reading a truss and mending a wall': {
    ...hall('structures'),
    lab: lab(
      [
        logger,
        material('truss', 'truss-rig'),
        material('box', 'soil-box', { values: { 'blocked-drain': 1 } }),
        material('rod', 'drain-rod'),
      ],
      [
        step('kind', 'set', 'truss', { check: equals('truss', 'bridge-truss') }),
        step('middle', 'set', 'truss', { check: equals('joint', 'd') }),
        read('forces', 'truss', { check: range('ce', -75.1, -74.9) }),
        step('why', 'inspect', 'box', { check: equals('stands', false) }),
        step('clear', 'use', 'box', { with: 'rod' }),
        read('safe', 'box', { check: range('sliding', 1.5, 5) }),
      ],
    ),
  },
  'measuring a flow and finding where it turns rough': {
    ...hall('fluids'),
    lab: lab(
      [logger, material('bench', 'flow-bench'), material('tube', 'dye-tube')],
      [
        step('start', 'switch-on', 'bench', {}),
        step('pump', 'set', 'bench', { check: equals('pump', 'medium') }),
        read('flow', 'bench', { check: range('fill-time', 19, 20) }),
        step('faster', 'set', 'tube', { check: equals('speed', 25) }),
        step('see', 'inspect', 'tube', { check: equals('pattern', 'rough') }),
      ],
    ),
  },
  'finding where a wing stalls': {
    ...hall('wind'),
    lab: lab(
      [logger, material('tunnel', 'wind-tunnel'), material('wing', 'wing-section')],
      [
        step('mount', 'place', 'wing', { to: 'tunnel' }),
        step('blow', 'set', 'tunnel', { check: equals('speed', 20) }),
        step('angle', 'set', 'wing', { check: equals('angle', 15) }),
        read('lift', 'tunnel', {
          check: range('lift', 17, 18),
          given: [{ target: 'tunnel', feedback: 'It still flies.', check: equals('stalled', true) }],
        }),
      ],
    ),
  },
  'balancing a rotor and sizing a heat exchanger': {
    ...hall('machines'),
    lab: lab(
      [goggles, logger, material('rotor', 'rotor-rig'), material('exchanger', 'heat-exchanger')],
      [
        step('eyes', 'wear', 'goggles'),
        step('weight', 'set', 'rotor', { check: equals('mass', 12) }),
        step('across', 'set', 'rotor', { check: equals('angle', 300) }),
        step('spin', 'switch-on', 'rotor', {}),
        read('still', 'rotor', { check: range('vibration', 0, 0.5) }),
        step('bigger', 'set', 'exchanger', { check: equals('tubes', 60) }),
        read('heat', 'exchanger', { check: range('cold-out', 25, 45) }),
      ],
    ),
  },
  'loading a motor and feeding a transformer': {
    ...hall('drives'),
    lab: lab(
      [goggles, logger, material('motor', 'motor-brake'), material('windings', 'transformer')],
      [
        step('eyes', 'wear', 'goggles'),
        step('start', 'switch-on', 'motor', {}),
        step('brake', 'set', 'motor', { check: equals('torque', 8) }),
        read('curve', 'motor', { check: range('speed', 1700, 1760) }),
        step('turns', 'set', 'windings', { check: equals('turns', 400) }),
        step('volts', 'set', 'windings', { check: equals('voltage', 120) }),
        read('double', 'windings', { check: range('output-voltage', 225, 240) }),
      ],
    ),
  },
  'holding a level with settings and with rules': {
    ...hall('control'),
    lab: lab(
      [logger, material('tank', 'tank-rig'), material('fill', 'rule-card'), material('stop', 'rule-card')],
      [
        step('gain', 'set', 'tank', { check: equals('gain', 5) }),
        step('integral', 'set', 'tank', { check: equals('integral', 0.1) }),
        step('run', 'switch-on', 'tank', {}),
        read('settled', 'tank', { check: range('settling-time', 1, 100) }),
        step('fill-below', 'set', 'fill', { check: equals('pump', 100) }),
        step('fill-card', 'place', 'fill', { to: 'tank' }),
        step('stop-above', 'set', 'stop', { check: equals('when', 'above') }),
        step('stop-level', 'set', 'stop', { check: equals('level', 65) }),
        step('stop-card', 'place', 'stop', { to: 'tank' }),
        step('by-rules', 'set', 'tank', { check: equals('controlled-by', 'rules') }),
        read('starts', 'tank', { check: range('starts', 3, 30) }),
      ],
    ),
  },
} satisfies typeof LABS)

Object.assign(LABS, {
  'a half adder, a resonance and an amplifier': {
    ...hall('electronics'),
    lab: lab(
      [
        logger,
        material('board', 'logic-board'),
        material('xor', 'chip-xor'),
        material('and', 'chip-and'),
        material('ring', 'ac-bench'),
        material('amplifier', 'amplifier-board'),
        material('transistor'),
      ],
      [
        step('sum-chip', 'connect', 'xor', { to: 'board' }),
        step('sum-a', 'set', 'xor', { check: equals('in-1', 1) }),
        step('sum-b', 'set', 'xor', { check: equals('in-2', 2) }),
        step('carry-chip', 'connect', 'and', { to: 'board' }),
        step('carry-a', 'set', 'and', { check: equals('in-1', 1) }),
        step('carry-b', 'set', 'and', { check: equals('in-2', 2) }),
        step('sum-lamp', 'set', 'board', { check: equals('x', 1) }),
        step('carry-lamp', 'set', 'board', { check: equals('y', 2) }),
        step('sum', 'inspect', 'board', { check: equals('x-table', '0110') }),
        step('carry', 'inspect', 'board', { check: equals('y-table', '0001') }),
        step('volts', 'set', 'ring', { check: equals('volts', 12) }),
        step('coil', 'set', 'ring', { check: equals('coil', 100) }),
        step('capacitor', 'set', 'ring', { check: equals('capacitor', 10) }),
        step('tune', 'set', 'ring', { check: equals('hertz', 160) }),
        read('in-step', 'ring', { check: range('phase', -2, 2) }),
        step('plug', 'connect', 'transistor', { to: 'amplifier' }),
        step('bias', 'set', 'transistor', { check: equals('bias', 20) }),
        step('load', 'set', 'transistor', { check: equals('load', 2) }),
        read('gain', 'amplifier', {
          check: range('gain', 220, 240),
          given: [
            { target: 'amplifier', feedback: 'Its tips are cut off.', check: equals('clips', false) },
          ],
        }),
      ],
    ),
  },
  'a program that stops the pump when a wire breaks': {
    ...hall('control'),
    lab: lab(
      [
        logger,
        material('tank', 'tank-rig', { values: { 'wire-breaks-at': 300 } }),
        material('brain', 'microcontroller'),
        ...['fill', 'full', 'broken', 'alarm'].map((id) => material(id, 'program-line')),
      ],
      [
        step('fill-at', 'set', 'fill', { check: equals('reading', 650) }),
        step('fill-power', 'set', 'fill', { check: equals('value', 255) }),
        step('fill-line', 'place', 'fill', { to: 'brain' }),
        step('full-side', 'set', 'full', { check: equals('when', 'above') }),
        step('full-at', 'set', 'full', { check: equals('reading', 750) }),
        step('full-line', 'place', 'full', { to: 'brain' }),
        step('broken-at', 'set', 'broken', { check: equals('reading', 100) }),
        step('broken-line', 'place', 'broken', { to: 'brain' }),
        step('alarm-at', 'set', 'alarm', { check: equals('reading', 100) }),
        step('alarm-pin', 'set', 'alarm', { check: equals('output', 'lamp') }),
        step('alarm-on', 'set', 'alarm', { check: equals('value', 255) }),
        step('alarm-line', 'place', 'alarm', { to: 'brain' }),
        step('hand-over', 'set', 'tank', { check: equals('controlled-by', 'microcontroller') }),
        step('run', 'switch-on', 'tank'),
        read('note', 'tank', { check: range('starts', 1, 30) }),
        step('safe', 'inspect', 'tank', { check: equals('pump-at-end', 0) }),
        step('lit', 'inspect', 'tank', { check: equals('lamp-at-end', true) }),
        step('dry', 'inspect', 'tank', { check: equals('overflows', false) }),
      ],
    ),
  },
} satisfies typeof LABS)

const grid = (bay: string) => ({
  environment: { kind: 'science' as const, room: 'grid-control' as const, bay },
})
Object.assign(LABS, {
  'a small grid through a day': {
    ...grid('control-room'),
    lab: lab(
      [logger, material('map', 'grid-board')],
      [
        step('night-steam', 'set', 'map', { check: equals('steam', 310) }),
        step('night-hydro', 'set', 'map', { check: equals('hydro', 100) }),
        read('night', 'map', { check: range('frequency', 59.95, 60.05) }),
        step('evening', 'set', 'map', { check: equals('hour', 18) }),
        step('evening-hydro', 'set', 'map', { check: equals('hydro', 240) }),
        step('evening-steam', 'set', 'map', { check: equals('steam', 300) }),
        step('evening-gas', 'set', 'map', { check: equals('gas', 400) }),
        read('peak', 'map', {
          check: range('frequency', 59.95, 60.05),
          given: [
            { target: 'map', feedback: 'A line would be too full.', check: range('if-one-fails', 0, 100) },
          ],
        }),
        step('lost', 'set', 'map', { check: equals('line-out', 'north-city') }),
        step('holds', 'inspect', 'map', { check: equals('is-overloaded', false) }),
      ],
    ),
  },
  'two policies for one region': {
    ...grid('planning-desk'),
    lab: lab(
      [logger, material('region', 'region-planner', { values: { 'harm-per-ton': 100 } })],
      [
        read('before', 'region', { check: range('emissions', 5000, 5200) }),
        step('price', 'set', 'region', { check: equals('policy', 'carbon-price') }),
        step('level', 'set', 'region', { check: equals('carbon-price', 20) }),
        read('priced', 'region', { check: range('emissions', 2400, 2600) }),
        step('limit', 'set', 'region', { check: equals('policy', 'emission-limit') }),
        step('most', 'set', 'region', { check: equals('limit', 2500) }),
        read('limited', 'region', { check: range('bill', 35, 36) }),
        step('kept', 'inspect', 'region', { check: equals('limit-met', true) }),
      ],
    ),
  },
  'relays that let the right breaker open': {
    ...grid('relay-room'),
    lab: lab(
      [logger, material('relays', 'relay-panel')],
      [
        step('b-setting', 'set', 'relays', { check: equals('setting-b', 300) }),
        step('a-dial', 'set', 'relays', { check: equals('dial-a', 0.15) }),
        step('far', 'set', 'relays', { check: equals('fault', 'far') }),
        read('times', 'relays', { check: range('margin', 0.3, 0.6) }),
        step('only-b', 'inspect', 'relays', { check: equals('is-selective', true) }),
        step('near', 'set', 'relays', { check: equals('fault', 'near') }),
        step('fast', 'inspect', 'relays', { check: range('cleared', 0, 0.7) }),
      ],
    ),
  },
  'a line made safe to work on': {
    ...grid('substation-yard'),
    lab: lab(
      [
        ...['hard-hat', 'face-shield', 'insulating-gloves'].map((id) => material(id)),
        material('detector', 'voltage-detector'),
        material('line', 'line-bay'),
      ],
      [
        ...['hard-hat', 'face-shield', 'insulating-gloves'].map((id) => step(id, 'wear', id)),
        step('live', 'measure', 'line', { with: 'detector', check: equals('line-voltage', 138) }),
        step('breaker', 'set', 'line', { check: equals('breaker', 'open') }),
        step('isolators', 'set', 'line', { check: equals('isolators', 'open') }),
        step('tags', 'set', 'line', { check: equals('tags', 'on') }),
        step('dead', 'measure', 'line', { with: 'detector', check: equals('line-voltage', 0) }),
        step('ground', 'set', 'line', { check: equals('ground', 'closed') }),
        step('safe', 'inspect', 'line', { check: equals('safe-to-work', true) }),
      ],
    ),
  },
} satisfies typeof LABS)

const GARMENTS = [
  'shoe-covers',
  'hair-net',
  'face-mask',
  'coverall',
  'clean-boots',
  'goggles',
  'clean-gloves',
]
Object.assign(LABS, {
  'a batch of tablets, from dressing to the decision': {
    environment: { kind: 'science', room: 'cleanroom', bay: 'gowning-room' },
    lab: lab(
      [
        ...GARMENTS.map((id) => material(id)),
        material('sink', 'hand-sink'),
        material('press', 'tablet-press', { values: { 'powder-density': 48 } }),
        material('tray', 'sample-tray'),
        material('scale', 'tablet-scale'),
        material('jaws', 'hardness-tester'),
        material('bath', 'dissolution-tester'),
        material('record', 'batch-record'),
      ],
      [
        ...GARMENTS.slice(0, 2).map((id) => step(id, 'wear', id)),
        step('wash', 'set', 'sink', { check: range('seconds', 20, 60) }),
        ...GARMENTS.slice(2).map((id) => step(id, 'wear', id)),
        step('depth', 'set', 'press', { check: range('fill', 10.2, 10.6) }),
        step('force', 'set', 'press', { check: range('force', 7, 12) }),
        step('speed', 'set', 'press', { check: range('speed', 20, 50) }),
        step('run', 'switch-on', 'press'),
        step('sample', 'use', 'press', { with: 'tray' }),
        step('weigh', 'measure', 'scale', {
          with: 'tray',
          check: range('average', 475, 525),
          given: [
            { target: 'scale', feedback: 'The weights differ too much.', check: range('outside', 0, 2) },
          ],
        }),
        step('break', 'measure', 'jaws', { with: 'tray', check: range('hardness', 70, 120) }),
        step('time', 'set', 'bath', { check: equals('minutes', 30) }),
        step('dissolve', 'measure', 'bath', { with: 'tray', check: range('dissolved', 80, 100) }),
        step('sign', 'set', 'record', { check: equals('decision', 'release') }),
      ],
    ),
  },
} satisfies typeof LABS)

const research = (bay: string) => ({
  environment: { kind: 'science' as const, room: 'research-lab' as const, bay },
})
const gloves = material('gloves', 'lab-gloves')
Object.assign(LABS, {
  'a titration, a heat of solution and a cell': {
    ...research('chemistry'),
    lab: lab(
      [
        goggles,
        gloves,
        logger,
        material('burette', 'titrator', { values: { acid: 1, concentration: 80 } }),
        material('cup', 'calorimeter'),
        material('salt', 'salt-jar', { values: { salt: 2 } }),
        material('cells', 'half-cells'),
      ],
      [
        step('eyes', 'wear', 'goggles'),
        step('hands', 'wear', 'gloves'),
        step('drops', 'set', 'burette', { check: equals('indicator', 'phenolphthalein') }),
        step('end', 'set', 'burette', { check: range('added', 20, 20.1) }),
        read('note-end', 'burette', { check: range('added', 20, 20.1) }),
        step('weigh', 'set', 'salt', { check: equals('grams', 10) }),
        step('hang', 'place', 'salt', { to: 'cup' }),
        step('wait', 'set', 'cup', { check: equals('minutes', 3) }),
        read('warm', 'cup', { check: range('temperature', 34, 37) }),
        step('zinc', 'set', 'cells', { check: equals('left', 2) }),
        step('join', 'set', 'cells', { check: equals('bridge', 'over-the-beakers') }),
        read('volts', 'cells', { check: range('voltage', 1.09, 1.11) }),
      ],
    ),
  },
  'an unknown strength and an unknown lamp': {
    ...research('light'),
    lab: lab(
      [
        logger,
        material('box', 'spectrophotometer'),
        material('water', 'cuvette'),
        material('unknown', 'cuvette', { values: { dye: 1, concentration: 200 } }),
        material('bench', 'optical-bench'),
        material('lamp', 'light-source', { values: { source: 1 } }),
      ],
      [
        step('color', 'set', 'box', { check: equals('wavelength', 525) }),
        step('blank', 'place', 'water', { to: 'box' }),
        step('zero', 'set', 'box', { check: equals('zero', 'set') }),
        step('out', 'pick-up', 'water'),
        step('in', 'place', 'unknown', { to: 'box' }),
        read('dark', 'box', { check: range('absorbance', 0.46, 0.48) }),
        step('light', 'place', 'lamp', { to: 'bench' }),
        read('red', 'bench', { check: range('line-4', 20, 20.2) }),
      ],
    ),
  },
  'a narrow pipe that costs power, and a lost grid': {
    environment: { kind: 'science' as const, room: 'hydro-station' as const },
    lab: lab(
      [
        logger,
        material('board', 'station-board'),
        material('dam', 'earth-dam'),
        material('pipe', 'pressure-pipe', { values: { 'pipe-width': 2.2 } }),
        material('wheel', 'pump-turbine'),
        material('machine', 'motor-generator'),
        material('desk', 'station-controller', { values: { 'slow-trip': 1 } }),
      ],
      [
        read('before', 'board', { check: range('grid-power', 45, 49) }),
        step('wider', 'set', 'pipe', { check: range('pipe-width', 2.9, 3.1) }),
        read('shaft', 'wheel', { check: range('shaft-power', 52, 52.5) }),
        read('electric', 'machine', { check: range('power', 51, 51.5) }),
        read('town', 'board', {
          check: range('grid-power', 50.8, 51),
          given: [
            {
              target: 'board',
              check: equals('meets-the-town', true),
              feedback: 'The town needs more.',
            },
          ],
        }),
        step('signal', 'set', 'desk', { check: equals('trip', 'grid-or-overspeed') }),
        step('test', 'set', 'desk', { check: equals('test', 'lost-grid') }),
        read('held', 'desk', {
          check: range('overspeed', 1.6, 1.7),
          given: [{ target: 'desk', check: equals('test-result', 'held'), feedback: 'It did not hold.' }],
        }),
      ],
    ),
  },
  'finding and correcting a drift': {
    ...research('entrance'),
    lab: lab(
      [
        material('filter', 'laser-goggles'),
        logger,
        material('bench', 'photon-bench', { values: { drift: 100 } }),
      ],
      [
        step('eyes', 'wear', 'filter'),
        step('source', 'switch-on', 'bench'),
        read('zero', 'bench', { check: range('detector-2', 100, 200) }),
        step('quarter', 'set', 'bench', { check: equals('phase', 90) }),
        read('side', 'bench', { check: range('detector-2', 800, 900) }),
        step('screw', 'set', 'bench', { check: range('trim', -120, -80) }),
        step('back', 'set', 'bench', { check: equals('phase', 0) }),
        step('many', 'set', 'bench', { check: equals('rate', 'ten-thousand') }),
        read('dark', 'bench', {
          check: range('detector-2', 0, 100),
          given: [{ target: 'bench', check: range('path-error', -20, 20), feedback: 'Turn the screw.' }],
        }),
      ],
    ),
  },
  'a key and a listener': {
    ...research('photons'),
    lab: lab(
      [logger, material('link', 'key-bench', { values: { listener: 1 } })],
      [
        step('link', 'switch-on', 'link'),
        read('errors', 'link', { check: range('error-rate', 18, 32) }),
        step('decide', 'set', 'link', { check: equals('decision', 'throw-it-away') }),
      ],
    ),
  },
  'a crash on the air track and a tone on the scope': {
    ...research('motion'),
    lab: lab(
      [
        logger,
        material('track', 'air-track'),
        material('scope', 'oscilloscope'),
        material('microphone', 'sensor', { values: { signal: 1, hertz: 440, millivolts: 500 } }),
      ],
      [
        step('air', 'switch-on', 'track'),
        step('clay', 'set', 'track', { check: equals('bumpers', 'clay') }),
        step('push', 'set', 'track', { check: equals('push-1', 6) }),
        read('times', 'track', { check: range('after-2', 330, 350) }),
        step('plug', 'connect', 'microphone', { to: 'scope' }),
        step('up', 'set', 'scope', { check: equals('volts', 3) }),
        step('across', 'set', 'scope', { check: equals('time', 2) }),
        read('tone', 'scope', { check: range('period', 2.2, 2.3) }),
      ],
    ),
  },
  'timing a pendulum and moving a magnet': {
    ...research('fields'),
    lab: lab(
      [logger, material('swing', 'pendulum-timer'), material('coil', 'magnet-coil')],
      [
        step('many', 'set', 'swing', { check: equals('swings', 10) }),
        read('first', 'swing', { check: range('time', 19.7, 20.4) }),
        step('again', 'set', 'swing', { check: equals('attempt', 2) }),
        read('second', 'swing', { check: range('time', 19.7, 20.4) }),
        step('fast', 'set', 'coil', { check: equals('speed', 1) }),
        read('volts', 'coil', { check: range('peak-voltage', 0.55, 0.6) }),
        step('sign', 'inspect', 'coil', { check: equals('first-peak', 'up') }),
      ],
    ),
  },
  'copying DNA and reading a gel': {
    ...research('dna'),
    lab: lab(
      [
        gloves,
        logger,
        material('cycler', 'thermal-cycler'),
        material('gel', 'gel-box'),
        material('tube', 'sample-tube', { values: { size: 500 } }),
        material('ladder', 'dna-ladder'),
      ],
      [
        step('hands', 'wear', 'gloves'),
        step('load', 'place', 'tube', { to: 'cycler' }),
        step('hot', 'set', 'cycler', { check: equals('hot', 95) }),
        step('cool', 'set', 'cycler', { check: equals('anneal', 56) }),
        step('build', 'set', 'cycler', { check: equals('extend', 30) }),
        step('count', 'set', 'cycler', { check: equals('cycles', 30) }),
        step('run', 'switch-on', 'cycler'),
        step('open', 'switch-off', 'cycler'),
        read('much', 'tube', { check: range('nanograms', 100, 5000) }),
        step('known', 'place', 'ladder', { to: 'gel' }),
        step('sample', 'place', 'tube', { to: 'gel' }),
        step('pull', 'set', 'gel', { check: equals('minutes', 60) }),
        read('bands', 'gel', { check: range('lane-2', 50, 54) }),
      ],
    ),
  },
  'streaking and counting plates': {
    ...research('microbes'),
    lab: lab(
      [
        goggles,
        logger,
        material('burner', 'gas-burner'),
        material('warm', 'incubator'),
        material('loop', 'wire-loop'),
        material('dropper', 'pipette'),
        material('culture', 'culture-bottle'),
        material('streaks', 'culture-plate'),
        material('count', 'culture-plate'),
      ],
      [
        step('eyes', 'wear', 'goggles'),
        step('flame', 'switch-on', 'burner'),
        step('burn', 'use', 'burner', { with: 'loop' }),
        step('dip', 'use', 'culture', { with: 'loop' }),
        step('streak', 'use', 'streaks', { with: 'loop' }),
        step('thin', 'set', 'dropper', { check: equals('dilution', 3) }),
        step('take', 'use', 'culture', { with: 'dropper' }),
        step('spread', 'use', 'count', { with: 'dropper' }),
        step('first', 'place', 'streaks', { to: 'warm' }),
        step('second', 'place', 'count', { to: 'warm' }),
        step('degrees', 'set', 'warm', { check: equals('temperature', 37) }),
        step('day', 'set', 'warm', { check: equals('hours', 24) }),
        read('colonies', 'count', { check: range('colonies', 180, 220) }),
        step('look', 'inspect', 'streaks', { check: equals('other-colonies', 0) }),
      ],
    ),
  },
  'locking out a motor and changing a fuse': {
    environment: { kind: 'trade', bay: 'motor-bay' },
    lab: lab(
      [
        material('glasses', 'safety-glasses'),
        material('motor', 'conveyor-motor', { values: { 'blown-fuse': 1 } }),
        material('lock', 'personal-lock'),
        material('meter', 'multimeter'),
        material('prover', 'proving-unit'),
        material('clamp', 'clamp-meter'),
        material('fuse', 'motor-fuse'),
      ],
      [
        step('eyes', 'wear', 'glasses'),
        step('hums', 'switch-on', 'motor'),
        step('live', 'measure', 'motor', { with: 'meter', check: equals('voltage-ab', 0) }),
        step('off', 'set', 'motor', { check: equals('disconnect', 'off') }),
        step('lock-it', 'place', 'lock', { to: 'motor' }),
        step('ready', 'set', 'motor', { check: equals('relay', 'ready') }),
        step('try-it', 'switch-on', 'motor', { check: equals('tried', true) }),
        step('meter-works', 'measure', 'prover', { with: 'meter', check: equals('voltage', 240) }),
        step('dead', 'measure', 'motor', { with: 'meter', check: equals('voltage-ca', 0) }),
        step('still-works', 'measure', 'prover', { with: 'meter', check: equals('voltage', 240) }),
        step('open', 'set', 'motor', { check: equals('cover', 'open') }),
        step('change', 'place', 'fuse', { to: 'motor' }),
        step('close', 'set', 'motor', { check: equals('cover', 'closed') }),
        step('unlock', 'pick-up', 'lock'),
        step('on-again', 'set', 'motor', { check: equals('disconnect', 'on') }),
        step('runs', 'switch-on', 'motor', { check: equals('on', true) }),
        step('draws', 'measure', 'motor', { with: 'clamp', check: range('current', 6, 6.7) }),
      ],
    ),
  },
  'changing the seal of a pump': {
    environment: { kind: 'trade', bay: 'pump-bay' },
    lab: lab(
      [
        material('glasses', 'safety-glasses'),
        material('pump', 'water-pump', { values: { 'worn-seal': 1, running: 1 } }),
        material('lock', 'personal-lock'),
        material('meter', 'multimeter'),
        material('seal', 'pump-seal'),
      ],
      [
        step('eyes', 'wear', 'glasses'),
        step('stop', 'switch-off', 'pump'),
        step('off', 'set', 'pump', { check: equals('disconnect', 'off') }),
        step('lock-it', 'place', 'lock', { to: 'pump' }),
        step('dead', 'measure', 'pump', { with: 'meter', check: equals('voltage-ab', 0) }),
        step('before', 'set', 'pump', { check: equals('suction-valve', 'closed') }),
        step('behind', 'set', 'pump', { check: equals('discharge-valve', 0) }),
        step('empty', 'set', 'pump', { check: equals('drain', 'open') }),
        step('sure', 'inspect', 'pump', { check: equals('safe-to-work', true) }),
        step('open', 'set', 'pump', { check: equals('cover', 'open') }),
        step('change', 'place', 'seal', { to: 'pump' }),
        step('close', 'set', 'pump', { check: equals('cover', 'closed') }),
        step('shut', 'set', 'pump', { check: equals('drain', 'closed') }),
        step('fill', 'set', 'pump', { check: equals('suction-valve', 'open') }),
        step('let-out', 'set', 'pump', { check: equals('discharge-valve', 100) }),
        step('unlock', 'pick-up', 'lock'),
        step('on-again', 'set', 'pump', { check: equals('disconnect', 'on') }),
        step('dry', 'switch-on', 'pump', { check: equals('leak', 0) }),
      ],
    ),
  },
  'finding a weak capacitor in a heat pump': {
    environment: { kind: 'trade', bay: 'heat-pump-bay' },
    lab: lab(
      [
        material('glasses', 'safety-glasses'),
        material('gloves', 'work-gloves'),
        material('machine', 'heat-pump', { values: { 'weak-capacitor': 1, running: 1, outdoor: 95 } }),
        material('gauges', 'gauge-set'),
        material('probe', 'air-thermometer'),
        material('lock', 'personal-lock'),
        material('meter', 'multimeter'),
        material('tool', 'bleed-resistor'),
        material('new-one', 'run-capacitor'),
      ],
      [
        step('eyes', 'wear', 'glasses'),
        step('hands', 'wear', 'gloves'),
        step('high', 'measure', 'machine', { with: 'gauges', check: range('high-side', 480, 530) }),
        step('air', 'measure', 'machine', { with: 'probe', check: range('air-out', 55, 60) }),
        step('stop', 'switch-off', 'machine'),
        step('off', 'set', 'machine', { check: equals('disconnect', 'off') }),
        step('lock-it', 'place', 'lock', { to: 'machine' }),
        step('dead', 'measure', 'machine', { with: 'meter', check: equals('voltage', 0) }),
        step('open', 'set', 'machine', { check: equals('cover', 'open') }),
        step('charge', 'measure', 'machine', { with: 'meter', check: equals('capacitor-voltage', 340) }),
        step('empty', 'use', 'machine', { with: 'tool' }),
        step('weak', 'measure', 'machine', { with: 'meter', check: equals('capacitance', 2) }),
        step('change', 'place', 'new-one', { to: 'machine' }),
        step('close', 'set', 'machine', { check: equals('cover', 'closed') }),
        step('unlock', 'pick-up', 'lock'),
        step('on-again', 'set', 'machine', { check: equals('disconnect', 'on') }),
        step('runs', 'switch-on', 'machine', { check: equals('on', true) }),
        step('better', 'measure', 'machine', { with: 'gauges', check: range('high-side', 350, 380) }),
      ],
    ),
  },
  'a safe start on a building site': {
    environment: { kind: 'trade', bay: 'site-corner' },
    lab: lab(
      [
        material('hat', 'hard-hat'),
        material('ladder', 'extension-ladder', { values: { 'working-length': 18 } }),
        material('old-ladder', 'extension-ladder', { values: { 'bent-rung': 1 } }),
        material('tag', 'do-not-use-tag'),
        material('scaffold'),
        material('sheet', 'data-sheet'),
        material('bottle', 'spray-bottle'),
        material('crate', 'crate', { values: { weight: 85 } }),
        material('scale', 'floor-scale'),
        material('truck', 'hand-truck'),
        material('path', 'site-path'),
      ],
      [
        step('look', 'inspect', 'old-ladder'),
        step('put-on', 'wear', 'hat'),
        step('tag-it', 'place', 'tag', {
          to: 'old-ladder',
          given: [{ target: 'old-ladder', feedback: 'Not yet.', check: equals('tagged', true) }],
        }),
        step('angle', 'set', 'ladder', { check: equals('foot-out', 4.5) }),
        step('rails', 'set', 'ladder', { check: range('above-edge', 3, 5) }),
        step('locks', 'set', 'ladder', { check: equals('locks', 'locked') }),
        step('tie', 'set', 'ladder', { check: equals('tied', 'yes') }),
        step('stands', 'inspect', 'ladder', { check: equals('steady', true) }),
        step('rail', 'set', 'scaffold', { check: range('top-rail', 38, 45) }),
        step('planks', 'set', 'scaffold', { check: equals('planks', 'full') }),
        step('wheels', 'set', 'scaffold', { check: equals('wheels', 'locked') }),
        step('is-ready', 'inspect', 'scaffold', { check: equals('ready', true) }),
        step('read', 'set', 'sheet', { check: equals('section', 8) }),
        step('write', 'set', 'bottle', { check: equals('label', 'name-and-dangers') }),
        step('weigh', 'measure', 'crate', { with: 'scale', check: equals('weight', 85) }),
        step('load', 'place', 'crate', { to: 'truck' }),
        step('strap', 'set', 'truck', { check: equals('strapped', 'yes') }),
        step('clear', 'set', 'path', { check: equals('cleared', 'yes') }),
        step('bring', 'place', 'truck', {
          to: 'path',
          given: [{ target: 'path', feedback: 'Not yet.', check: equals('arrived', 'safe') }],
        }),
      ],
    ),
  },
  'a plate with a threaded hole, thinner than before': {
    environment: { kind: 'trade', bay: 'metal-shop' },
    lab: lab(
      [
        material('glasses', 'safety-glasses'),
        material('plate', 'metal-plate'),
        material('scriber'),
        material('punch', 'center-punch'),
        material('press', 'drill-press'),
        material('tap', 'hand-tap'),
        material('file', 'metal-file'),
        material('grinder', 'bench-grinder'),
        material('mill'),
        material('caliper'),
      ],
      [
        step('eyes', 'wear', 'glasses'),
        step('where-x', 'set', 'plate', { check: equals('mark-x', 0.75) }),
        step('where-y', 'set', 'plate', { check: equals('mark-y', 1) }),
        step('lines', 'use', 'plate', { with: 'scriber', check: equals('marked', true) }),
        step('dent', 'use', 'plate', { with: 'punch', check: equals('punched', true) }),
        step('on-press', 'place', 'plate', { to: 'press' }),
        step('vise', 'set', 'press', { check: equals('held', 'in-vise') }),
        step('guard', 'set', 'press', { check: equals('guard', 'down') }),
        step('bit', 'set', 'press', { check: equals('bit', 'for-thread') }),
        step('turns', 'set', 'press', { check: range('speed', 1400, 2400) }),
        step('press-on', 'switch-on', 'press'),
        step('drill', 'set', 'press', { check: equals('lever', 'down') }),
        step('lift', 'set', 'press', { check: equals('lever', 'up') }),
        step('press-off', 'switch-off', 'press'),
        step('hole', 'inspect', 'plate', { check: equals('hole-1-x', 0.75) }),
        step('back', 'set', 'tap', { check: equals('turn-back', 'yes') }),
        step('thread', 'use', 'plate', { with: 'tap', check: equals('tapped', 1) }),
        step('on-mill', 'place', 'plate', { to: 'mill' }),
        step('clamp', 'set', 'mill', { check: equals('clamped', 'yes') }),
        step('mill-turns', 'set', 'mill', { check: range('speed', 600, 900) }),
        step('feed', 'set', 'mill', { check: range('feed', 5, 7) }),
        step('depth', 'set', 'mill', { check: equals('depth', 0.05) }),
        step('mill-on', 'switch-on', 'mill'),
        step('pass', 'set', 'mill', { check: equals('table', 'past-the-cutter') }),
        step('mill-off', 'switch-off', 'mill'),
        step('thin', 'measure', 'plate', { with: 'caliper', check: equals('thickness', 0.2) }),
        step('bright', 'inspect', 'plate', { check: equals('finish', 'smooth') }),
        step('rest', 'set', 'grinder', { check: range('rest-gap', 0.0625, 0.125) }),
        step('tongue', 'set', 'grinder', { check: range('tongue-gap', 0.0625, 0.25) }),
        step('grinder-on', 'switch-on', 'grinder'),
        step('edges', 'use', 'grinder', { with: 'plate' }),
        step('grinder-off', 'switch-off', 'grinder'),
        step('burrs', 'use', 'plate', { with: 'file', check: equals('burrs', false) }),
      ],
    ),
  },
  'a cut with gas and one with plasma': {
    environment: { kind: 'trade', bay: 'cutting-bay' },
    lab: lab(
      [
        material('goggles', 'cutting-goggles'),
        material('helmet', 'welding-helmet'),
        material('gloves', 'welding-gloves'),
        material('jacket', 'welding-jacket'),
        material('torch', 'gas-cutting-set', { values: { 'loose-joint': 1 } }),
        material('spray', 'leak-spray'),
        material('lighter', 'spark-lighter'),
        material('plasma', 'plasma-cutter', { values: { stainless: 1 } }),
      ],
      [
        step('chain', 'set', 'torch', { check: equals('cylinders', 'chained') }),
        step('oxygen', 'set', 'torch', { check: equals('oxygen-valve', 'open') }),
        step('fuel', 'set', 'torch', { check: equals('fuel-valve', 'open') }),
        step('push', 'set', 'torch', { check: range('oxygen-pressure', 25, 40) }),
        step('fuel-push', 'set', 'torch', { check: range('fuel-pressure', 3, 5) }),
        step('bubbles', 'use', 'torch', { with: 'spray', check: equals('leak', 'found') }),
        step('fuel-off', 'set', 'torch', { check: equals('fuel-valve', 'closed') }),
        step('oxygen-off', 'set', 'torch', { check: equals('oxygen-valve', 'closed') }),
        step('tighten', 'set', 'torch', { check: equals('joints', 'tightened') }),
        step('oxygen-again', 'set', 'torch', { check: equals('oxygen-valve', 'open') }),
        step('fuel-again', 'set', 'torch', { check: equals('fuel-valve', 'open') }),
        step('no-bubbles', 'use', 'torch', { with: 'spray', check: equals('leak', 'none') }),
        step('hands', 'wear', 'gloves'),
        step('arms', 'wear', 'jacket'),
        step('eyes', 'wear', 'goggles'),
        step('light', 'use', 'torch', { with: 'lighter', check: equals('flame', 'sooty') }),
        step('flame', 'set', 'torch', { check: equals('flame', 'neutral') }),
        step('cut', 'set', 'torch', { check: equals('cutting-lever', 'pressed') }),
        step('look', 'inspect', 'torch', { check: equals('cut-quality', 'clean') }),
        step('out', 'set', 'torch', { check: equals('flame', 'off') }),
        step('close-fuel', 'set', 'torch', { check: equals('fuel-valve', 'closed') }),
        step('close-oxygen', 'set', 'torch', { check: equals('oxygen-valve', 'closed') }),
        step('face', 'wear', 'helmet'),
        step('amps', 'set', 'plasma', { check: equals('amperage', 45) }),
        step('travel', 'set', 'plasma', { check: range('travel-speed', 45, 60) }),
        step('air', 'set', 'plasma', { check: range('air-pressure', 80, 100) }),
        step('plasma-on', 'switch-on', 'plasma'),
        step('trigger', 'set', 'plasma', { check: equals('trigger', 'pressed') }),
        step('see', 'inspect', 'plasma', { check: equals('cut-quality', 'clean') }),
      ],
    ),
  },
  'stairs, a roof and a floor from the drawings': {
    environment: { kind: 'trade', bay: 'house-frame' },
    lab: lab(
      [
        material('drawings', 'drawing-set', { values: { 'total-rise': 112, span: 16, pitch: 9 } }),
        material('stairs', 'stair-frame', { values: { 'total-rise': 112 } }),
        material('roof', 'roof-frame', { values: { span: 16 } }),
        material('floor', 'floor-frame'),
        material('joist'),
        material('tape', 'tape-measure'),
      ],
      [
        step('sheet', 'set', 'drawings', { check: equals('sheet', 'stair-detail') }),
        step('height', 'measure', 'stairs', { with: 'tape', check: equals('total-rise', 112) }),
        step('count', 'set', 'stairs', { check: equals('risers', 16) }),
        step('rise', 'set', 'stairs', { check: equals('rise', 7) }),
        step('run', 'set', 'stairs', { check: range('run', 10, 11) }),
        step('alike', 'inspect', 'stairs', { check: equals('even', true) }),
        step('allowed', 'inspect', 'stairs', { check: equals('within-limits', true) }),
        step('roof-sheet', 'set', 'drawings', { check: equals('sheet', 'roof-detail') }),
        step('span', 'measure', 'roof', { with: 'tape', check: equals('span', 16) }),
        step('slope', 'set', 'roof', { check: equals('pitch', 9) }),
        step('rafter', 'set', 'roof', { check: range('rafter', 119.875, 120.125) }),
        step('roof-fits', 'inspect', 'roof', { check: equals('fits', true) }),
        step('apart', 'set', 'floor', { check: equals('spacing', 16) }),
        step('cover', 'set', 'floor', { check: equals('opening', 'marked-cover') }),
        step('crown', 'set', 'joist', { check: equals('crown', 'up') }),
        step('lay', 'place', 'joist', {
          to: 'floor',
          given: [
            { target: 'floor', feedback: 'Not yet.', check: equals('panel-fits', true) },
            { target: 'floor', feedback: 'It sags.', check: equals('flat', true) },
          ],
        }),
      ],
    ),
  },
  'concrete for a slab, and a window that is level and dry': {
    environment: { kind: 'trade', bay: 'slab-and-window' },
    lab: lab(
      [
        material('form', 'slab-form', { values: { length: 10, width: 9 } }),
        material('window', 'window-unit', { values: { 'low-left': 3, skew: 2 } }),
        material('trench', 'trench', { values: { depth: 6 } }),
        material('gloves', 'waterproof-gloves'),
        material('glasses', 'safety-glasses'),
        material('level', 'spirit-level'),
        material('tape', 'tape-measure'),
      ],
      [
        step('length', 'measure', 'form', { with: 'tape', check: equals('length', 10) }),
        step('ground', 'set', 'form', { check: equals('ground', 'packed') }),
        step('thick', 'set', 'form', { check: equals('depth', 4) }),
        step('bars', 'set', 'form', { check: range('bars-up', 2, 2.5) }),
        step('is-ready', 'inspect', 'form', { check: equals('ready', true) }),
        step('order', 'set', 'form', { check: equals('order', 1.25) }),
        step('hands', 'wear', 'gloves'),
        step('eyes', 'wear', 'glasses'),
        step('pour', 'set', 'form', { check: equals('pour', 'poured') }),
        step('enough', 'inspect', 'form', { check: equals('filled', 'right') }),
        step('cover', 'set', 'form', { check: equals('curing', 'damp-sheet') }),
        step('bubble', 'measure', 'window', { with: 'level' }),
        step('shim', 'set', 'window', { check: equals('shim-left', 3) }),
        step('is-level', 'measure', 'window', { with: 'level', check: equals('out-of-level', 0) }),
        step('push', 'set', 'window', { check: equals('lean', 2) }),
        step('corners', 'measure', 'window', { with: 'tape', check: equals('difference', 0) }),
        step('caulk', 'set', 'window', { check: equals('caulk', 'sides-and-top') }),
        step('seal', 'set', 'window', { check: equals('tape', 'bottom-up') }),
        step('rain', 'inspect', 'window', { check: equals('dry', true) }),
        step('trench', 'inspect', 'trench'),
        step('close', 'set', 'trench', { check: equals('barrier', 'closed') }),
      ],
    ),
  },
  'a code, a loose joint and a brake disc': {
    environment: { kind: 'trade', bay: 'axle-bay' },
    lab: lab(
      [
        material('reader', 'code-reader'),
        material('car', 'car', { values: { code: 171 } }),
        material('axle', 'front-axle', { values: { worn: 1 } }),
        material('old-disc', 'brake-disc', { values: { thickness: 22.6 } }),
        material('new-disc', 'brake-disc', { values: { thickness: 25 } }),
        material('micrometer'),
      ],
      [
        step('read', 'use', 'car', { with: 'reader', check: equals('code', 171) }),
        step('sides', 'set', 'axle', { check: equals('rock', 'side-to-side') }),
        step('top', 'set', 'axle', { check: equals('rock', 'top-and-bottom') }),
        step('loose', 'inspect', 'axle', { check: equals('play', 'some') }),
        step('verdict', 'set', 'axle', { check: equals('verdict', 'ball-joint') }),
        step('old', 'measure', 'old-disc', { with: 'micrometer', check: range('thickness', 20, 23) }),
        step('new', 'measure', 'new-disc', { with: 'micrometer', check: range('thickness', 23, 26) }),
        step('put-on', 'place', 'new-disc', {
          to: 'axle',
          given: [{ target: 'axle', feedback: 'Not that one.', check: equals('disc', 'good') }],
        }),
      ],
    ),
  },
  'an offset in a conduit, and wires that fit': {
    environment: { kind: 'trade', bay: 'conduit-bench' },
    lab: lab(
      [
        material('conduit'),
        material('bender', 'conduit-bender'),
        material('pages', 'code-pages'),
        material('tape', 'tape-measure'),
      ],
      [
        step('first', 'set', 'conduit', { check: equals('mark-1', 40) }),
        step('second', 'set', 'conduit', { check: equals('mark-2', 48) }),
        step('angle', 'set', 'bender', { check: equals('angle', 'thirty') }),
        step('bend', 'use', 'conduit', { with: 'bender', check: equals('bends', 1) }),
        step('turn', 'set', 'conduit', { check: equals('roll', 'half') }),
        step('bend-again', 'use', 'conduit', { with: 'bender', check: equals('bends', 2) }),
        step('offset', 'measure', 'conduit', { with: 'tape', check: equals('offset', 4) }),
        step('look', 'inspect', 'conduit', { check: equals('flat', true) }),
        step('page', 'set', 'pages', { check: equals('page', 3) }),
        step('count', 'set', 'conduit', { check: equals('wires', 9) }),
        step('fits', 'inspect', 'conduit', { check: equals('wires-fit', true) }),
      ],
    ),
  },
  'a sink with its trap, and a pipe that holds': {
    environment: { kind: 'trade', bay: 'bath-corner' },
    lab: lab(
      [
        material('drawing', 'plumbing-drawing'),
        material('glasses', 'safety-glasses'),
        material('pipe', 'plastic-pipe'),
        material('primer', 'pipe-primer'),
        material('cement', 'pipe-cement'),
        material('sink', 'wash-basin'),
        material('toilet'),
      ],
      [
        step('sheet', 'set', 'drawing', { check: equals('sheet', 'sink-detail') }),
        step('protect', 'wear', 'glasses'),
        step('smooth', 'set', 'pipe', { check: equals('cut-end', 'smooth') }),
        step('prime', 'use', 'pipe', { with: 'primer' }),
        step('glue', 'use', 'pipe', { with: 'cement' }),
        step('turn', 'set', 'pipe', { check: equals('turn', 'quarter-turn') }),
        step('hold', 'set', 'pipe', { check: equals('held', 'yes') }),
        step('joint', 'inspect', 'pipe', { check: equals('joint', 'sound') }),
        step('trap', 'set', 'sink', { check: equals('trap', 'right') }),
        step('nuts', 'set', 'sink', { check: equals('slip-nuts', 'hand-tight') }),
        step('close', 'set', 'sink', { check: equals('stopper', 'closed') }),
        step('fill', 'set', 'sink', { check: equals('supply', 'on') }),
        step('let-out', 'set', 'sink', { check: equals('stopper', 'open') }),
        step('dry', 'inspect', 'sink', { check: equals('leak', 'none') }),
        step('ring', 'set', 'toilet', { check: equals('ring', 'new') }),
        step('bolts', 'set', 'toilet', { check: equals('bolts', 'evenly') }),
        step('firm', 'inspect', 'toilet', { check: equals('leak', false) }),
      ],
    ),
  },
  'a furnace that stops, and an alarm': {
    environment: { kind: 'trade', bay: 'utility-room' },
    lab: lab(
      [
        material('alarm', 'co-alarm', { values: { level: 80 } }),
        material('door', 'front-door'),
        material('furnace', 'furnace', { values: { fault: 2 } }),
        material('card', 'service-card'),
        material('heater', 'water-heater'),
        material('duct'),
      ],
      [
        step('look', 'inspect', 'alarm', { check: equals('alarm', 'sounding') }),
        step('out', 'set', 'door', { check: equals('place', 'outside') }),
        step('in-again', 'set', 'door', { check: equals('place', 'inside') }),
        step('power', 'set', 'furnace', { check: equals('power', 'on') }),
        step('call', 'set', 'furnace', { check: equals('call-for-heat', 'on') }),
        step('watch', 'set', 'furnace', { check: equals('watch', 5) }),
        step('see', 'inspect', 'furnace', { check: equals('stops-at', 5) }),
        step('who', 'set', 'card', { check: equals('who', 'licensed-person') }),
        step('off', 'set', 'heater', { check: equals('power', 'off') }),
        step('cooler', 'set', 'heater', { check: equals('temperature', 120) }),
        step('pipe', 'set', 'heater', { check: equals('relief-pipe', 'open-end') }),
        step('safe', 'inspect', 'heater', { check: equals('safe', true) }),
        step('seal', 'set', 'duct', { check: equals('seam', 'foil-tape') }),
        step('tight', 'inspect', 'duct', { check: range('air-lost', 0, 5) }),
      ],
    ),
  },
  'a pallet for the rack and one for the trailer': {
    environment: { kind: 'trade', bay: 'warehouse-corner' },
    lab: lab(
      [
        material('rack', 'pallet-rack'),
        material('low', 'rack-bottom'),
        material('mid', 'rack-middle', { values: { limit: 100 } }),
        material('high', 'rack-top'),
        material('pallet'),
        material('jack', 'pallet-jack'),
        material('way', 'walkway'),
        material('fence', 'barrier'),
        material('dock', 'loading-dock'),
        material('plate', 'dock-plate'),
        material('pumps', 'carton', { values: { weight: 60 } }),
        material('filters', 'carton', { values: { weight: 9 } }),
        material('foam', 'carton', { values: { weight: 4 } }),
      ],
      [
        step('stack', 'place', 'pumps', { to: 'pallet' }),
        step('wrap', 'set', 'pallet', { check: equals('wrapped', 'yes') }),
        step('under', 'use', 'pallet', { with: 'jack' }),
        step('up', 'set', 'jack', { check: equals('forks', 'up') }),
        step('in', 'place', 'jack', { to: 'low' }),
        step('down', 'set', 'jack', { check: equals('forks', 'down') }),
        step('stands', 'inspect', 'low', { check: equals('arrived', 'safe') }),
        step('out', 'pick-up', 'jack'),
        step('middle', 'place', 'filters', { to: 'mid' }),
        step('top', 'place', 'foam', { to: 'high' }),
        step('look', 'inspect', 'rack', { check: equals('most-weight', 'bottom') }),
        step('clear', 'set', 'way', { check: equals('cleared', 'yes') }),
        step('blocks', 'set', 'dock', { check: equals('blocks', 'set') }),
        step('bridge', 'place', 'plate', {
          to: 'dock',
          given: [{ target: 'dock', feedback: 'Not yet.', check: equals('ready', true) }],
        }),
        step('away', 'pick-up', 'plate'),
        step('shut', 'set', 'dock', { check: equals('door', 'closed') }),
        step('last', 'set', 'dock', { check: equals('blocks', 'away') }),
        step('drive', 'inspect', 'dock', { check: equals('can-leave', true) }),
        step('close', 'place', 'fence', { to: 'rack' }),
        step('closed', 'inspect', 'rack', { check: equals('closed-off', true) }),
      ],
    ),
  },
  'washing, gloves and taking them off': {
    environment: { kind: 'science', room: 'clinic', bay: 'wash-station' },
    lab: lab(
      [
        material('sink', 'hand-sink'),
        material('rub', 'hand-rub'),
        material('gloves', 'exam-gloves'),
        material('bin', 'waste-bin'),
        material('lamp', 'glow-lamp'),
        material('patient', 'training-manikin'),
      ],
      [
        step('wash', 'set', 'sink', { check: range('seconds', 15, 60) }),
        step('put-on', 'wear', 'gloves'),
        step('lay-arm', 'set', 'patient', { check: equals('arm', 'on-a-pillow') }),
        step('look', 'switch-on', 'lamp', { check: equals('marks', 'on-gloves') }),
        step('first', 'set', 'bin', { check: equals('first-glove', 'outside-at-wrist') }),
        step('second', 'set', 'bin', { check: equals('second-glove', 'inside-the-cuff') }),
        step('take-off', 'place', 'gloves'),
        step('clean', 'inspect', 'bin', { check: equals('removed', 'cleanly') }),
        step('wash-again', 'set', 'rub', { check: range('seconds', 20, 60) }),
        step('nothing-left', 'inspect', 'lamp', { check: equals('marks', 'none') }),
      ],
    ),
  },
  'four vital signs, and the one to repeat': {
    environment: { kind: 'science', room: 'clinic', bay: 'bed-one' },
    lab: lab(
      [
        material('rub', 'hand-rub'),
        material('patient', 'training-manikin', { values: { pulse: 76, 'odd-oxygen': 84 } }),
        material('thermometer', 'digital-thermometer'),
        material('watch', 'pulse-watch'),
        material('cuff', 'pressure-cuff'),
        material('clip', 'finger-sensor'),
        material('record', 'bedside-record'),
      ],
      [
        step('clean', 'set', 'rub', { check: range('seconds', 20, 60) }),
        step('arm-up', 'set', 'patient', { check: equals('arm', 'on-a-pillow') }),
        step('warmth', 'measure', 'patient', {
          with: 'thermometer',
          check: range('temperature', 98, 98.8),
        }),
        step('beats', 'measure', 'patient', { with: 'watch', check: range('pulse', 73, 79) }),
        step('pressure', 'measure', 'patient', { with: 'cuff', check: range('systolic', 112, 120) }),
        step('first-oxygen', 'measure', 'patient', { with: 'clip', check: range('oxygen', 84, 84) }),
        step('mark', 'set', 'record', { check: equals('repeat', 'oxygen') }),
        step('again', 'measure', 'patient', { with: 'clip', check: range('oxygen', 95, 100) }),
      ],
    ),
  },
} satisfies typeof LABS)

describe('equipment in a lab', () => {
  it.each(Object.entries(LABS))('%s can be done from start to end', async (_, { environment, lab }) => {
    const { problems } = await play({ id: 'sample', environment }, lab, undefined, 'shared')
    expect(problems).toEqual([])
  })
})
