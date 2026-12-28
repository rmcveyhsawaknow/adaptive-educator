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

describe('equipment in a lab', () => {
  it.each(Object.entries(LABS))('%s can be done from start to end', async (_, { environment, lab }) => {
    const { problems } = await play({ id: 'sample', environment }, lab, undefined, 'shared')
    expect(problems).toEqual([])
  })
})
