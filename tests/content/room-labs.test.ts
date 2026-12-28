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

describe('equipment in a lab', () => {
  it.each(Object.entries(LABS))('%s can be done from start to end', async (_, { environment, lab }) => {
    const { problems } = await play({ id: 'sample', environment }, lab, undefined, 'shared')
    expect(problems).toEqual([])
  })
})
