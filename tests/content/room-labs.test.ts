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

describe('equipment in a lab', () => {
  it.each(Object.entries(LABS))('%s can be done from start to end', async (_, { environment, lab }) => {
    const { problems } = await play({ id: 'sample', environment }, lab, undefined, 'shared')
    expect(problems).toEqual([])
  })
})
