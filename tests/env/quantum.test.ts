import { describe, expect, it } from 'vitest'
import { buildBoard, loadBoards } from '../../src/env/equipment/board-models'
import {
  areEntangled,
  arrowOf,
  chancesOf,
  matchOf,
  QUANTUM,
  runCircuit,
  sample,
  type Gate,
  type Noise,
} from '../../src/env/equipment/quantum'
import type { World } from '../../src/env/interaction/world'
import { createWorld } from '../../src/env/rooms/study-nook.world'

/** "ry@90:1" is an RY gate by 90 degrees on qubit 1. Controls come before the target. */
const circuit = (words: string): Gate[] =>
  words
    .split(' ')
    .filter(Boolean)
    .map((word) => {
      const [, kind, setting = '0', wires = ''] = /^([a-z]+)(?:@(-?\d+))?(?::([\d,]+))?$/.exec(word)!
      const used = wires.split(',').filter(Boolean).map(Number)
      return {
        kind: `gate-${kind}` as Gate['kind'],
        qubit: used.at(-1) ?? 0,
        controls: used.slice(0, -1),
        angle: Number(setting),
        result: Number(setting),
      }
    })
const run = (qubits: number, words: string, noise?: Partial<Noise>) =>
  runCircuit(qubits, circuit(words), { flip: 0, phase: 0, quietGates: false, ...noise })
const chances = (qubits: number, words: string, bases = 'z'.repeat(qubits), noise?: Partial<Noise>) =>
  chancesOf(run(qubits, words, noise), [...bases] as ('z' | 'x' | 'y')[]).map((one) =>
    Number(one.toFixed(6)),
  )

describe('the quantum simulator', () => {
  it('starts at 0 and does what each gate says', () => {
    expect(chances(1, '')).toEqual([1, 0])
    expect(chances(1, 'x:1')).toEqual([0, 1])
    expect(chances(1, 'h:1')).toEqual([0.5, 0.5])
    expect(chances(1, 'h:1 h:1')).toEqual([1, 0])
    // A phase changes nothing until a second H turns it into a chance.
    expect(chances(1, 'h:1 z:1')).toEqual([0.5, 0.5])
    expect(chances(1, 'h:1 z:1 h:1')).toEqual([0, 1])
    expect(chances(1, 'h:1 s:1 s:1 h:1')).toEqual([0, 1])
    expect(chances(1, 'h:1 t:1 t:1 t:1 t:1 h:1')).toEqual([0, 1])
    expect(chances(1, 'ry@60:1')).toEqual([0.75, 0.25])
    // cos² of half the phase
    expect(chances(1, 'h:1 phase@60:1 h:1')).toEqual([0.75, 0.25])
    expect(chances(1, 'ry@180:1')).toEqual([0, 1])
  })

  it('has qubit 1 as the first digit', () => {
    expect(chances(2, 'x:1')).toEqual([0, 0, 1, 0])
    expect(chances(2, 'x:1 cnot:1,2')).toEqual([0, 0, 0, 1])
    expect(chances(2, 'x:1 cnot:2,1')).toEqual([0, 0, 1, 0])
    expect(chances(3, 'x:1 x:2 toffoli:1,2,3').indexOf(1)).toBe(7)
    expect(chances(3, 'x:1 toffoli:1,2,3').indexOf(1)).toBe(4)
    expect(chances(3, 'x:3 x:1 toffoli:1,3,2').indexOf(1)).toBe(7)
  })

  it('points the arrow on the sphere the right way', () => {
    const arrow = (words: string) => arrowOf(run(1, words), 1).map((one) => Math.round(one * 1e6) / 1e6 + 0)
    expect(arrow('')).toEqual([0, 0, 1])
    expect(arrow('h:1')).toEqual([1, 0, 0])
    expect(arrow('h:1 s:1')).toEqual([0, 1, 0])
    expect(arrow('ry@90:1')).toEqual([1, 0, 0])
    expect(arrow('x:1')).toEqual([0, 0, -1])
    // Each direction is sure when it is measured along itself.
    expect(chances(1, 'h:1', 'x')).toEqual([1, 0])
    expect(chances(1, 'h:1 s:1', 'y')).toEqual([1, 0])
    expect(chances(1, 'h:1 s:1 z:1', 'y')).toEqual([0, 1])
    expect(chances(1, 'h:1 s:1', 'x')).toEqual([0.5, 0.5])
  })

  it('links two qubits', () => {
    const bell = run(2, 'h:1 cnot:1,2')
    expect(chances(2, 'h:1 cnot:1,2')).toEqual([0.5, 0, 0, 0.5])
    expect(chances(2, 'h:1 cnot:1,2', 'xx')).toEqual([0.5, 0, 0, 0.5])
    expect(areEntangled(bell, 1, 2)).toBe(true)
    // Neither half has a direction of its own.
    expect(Math.hypot(...arrowOf(bell, 1))).toBeCloseTo(0)
    expect(areEntangled(run(2, 'h:1 h:2'), 1, 2)).toBe(false)
    expect(areEntangled(run(2, 'h:1 h:2 cz:1,2'), 1, 2)).toBe(true)
    expect(areEntangled(run(2, 'ry@10:1 cnot:1,2'), 1, 2)).toBe(true)
    // Only a little
    expect(areEntangled(run(2, 'ry@5:1 ry@5:2 cz:1,2'), 1, 2)).toBe(true)
    expect(areEntangled(run(2, 'ry@5:1 ry@35:2 t:1'), 1, 2)).toBe(false)
    expect(areEntangled(run(3, 'h:3 cnot:3,1'), 1, 3)).toBe(true)
    // Three linked qubits: any two of them alone are not.
    const three = run(3, 'h:1 cnot:1,2 cnot:2,3')
    expect(areEntangled(three, 1, 2)).toBe(false)
    expect(matchOf(three, { 'target-000': 1, 'target-111': 1 })).toBeCloseTo(1)
  })

  it('compares with the state that a lab asks for, with its phases', () => {
    const minus = { 'target-0': 1, 'target-1': 1, 'target-1-phase': 180 }
    expect(matchOf(run(1, 'h:1'), minus)).toBeCloseTo(0)
    expect(matchOf(run(1, 'x:1 h:1'), minus)).toBeCloseTo(1)
    expect(matchOf(run(1, ''), minus)).toBeCloseTo(0.5)
    const up = { 'target-0': 1, 'target-1': 1, 'target-1-phase': 90 }
    expect(matchOf(run(1, 'h:1 s:1'), up)).toBeCloseTo(1)
    expect(matchOf(run(1, 'h:1'), {})).toBeUndefined()
  })

  it('moves a state from one qubit to another, and searches', () => {
    // Teleporting, with the measurements left to the end
    expect(
      chances(3, 'ry@60:1 h:2 cnot:2,3 cnot:1,2 h:1 cnot:2,3 cz:1,3 ry@-60:3').filter((_, i) => i % 2),
    ).toEqual([0, 0, 0, 0])
    const start = 'h:1 h:2 h:3'
    const after = (rounds: number) => chances(3, `${start}${' mark@5 spread'.repeat(rounds)}`)[5]
    // sin²((2k + 1)θ) with sin²θ = 1/8
    expect([0, 1, 2, 3].map(after)).toEqual([0.125, 0.78125, 0.945313, 0.330078])
    // The same as from single gates
    expect(chances(2, 'h:1 h:2 cz:1,2 h:1 h:2 z:1 z:2 cz:1,2 h:1 h:2')).toEqual([0, 0, 0, 1])
    expect(chances(2, 'h:1 h:2 mark@3 spread')).toEqual([0, 0, 0, 1])
  })

  it('is disturbed by noise', () => {
    expect(chances(1, 'wait:1', 'z', { flip: 0.1 })).toEqual([0.9, 0.1])
    expect(chances(1, 'wait:1 wait:1', 'z', { flip: 0.1 })).toEqual([0.82, 0.18])
    expect(chances(1, 'wait:1', 'z', { phase: 0.1 })).toEqual([1, 0])
    expect(chances(1, 'h:1 wait:1', 'x', { phase: 0.1, quietGates: true })).toEqual([0.9, 0.1])
    expect(chances(1, 'h:1', 'x', { phase: 0.1 })).toEqual([0.9, 0.1])
    // Three copies and a vote: 3p² − 2p³ in place of p
    const vote = 'cnot:1,2 cnot:1,3 wait:1 wait:2 wait:3 cnot:1,2 cnot:1,3 toffoli:2,3,1'
    const wrong = chances(3, vote, 'zzz', { flip: 0.1, quietGates: true }).slice(4)
    expect(wrong.reduce((a, b) => a + b)).toBeCloseTo(0.028)
    // Enough noise unlinks a pair.
    const pair = 'h:1 cnot:1,2 wait:1'
    expect(areEntangled(run(2, pair, { flip: 0.2, quietGates: true }), 1, 2)).toBe(true)
    expect(areEntangled(run(2, pair, { flip: 0.5, quietGates: true }), 1, 2)).toBe(false)
  })

  it('keeps the chances together on five qubits', () => {
    const words = 'h:1 cnot:1,2 ry@40:3 toffoli:2,3,5 t:5 h:5 cz:4,5 mark@9 spread phase@35:2 cnot:5,4'
    const all = chances(5, words, 'zxyzx', { flip: 0.03, phase: 0.07 })
    expect(all).toHaveLength(32)
    expect(all.reduce((a, b) => a + b)).toBeCloseTo(1, 4)
  })

  it('draws the same results for the same seed', () => {
    const counts = sample([0.5, 0, 0, 0.5], 4000, 7)
    expect(counts).toEqual(sample([0.5, 0, 0, 0.5], 4000, 7))
    expect(counts).not.toEqual(sample([0.5, 0, 0, 0.5], 4000, 8))
    expect(counts[1]! + counts[2]!).toBe(0)
    expect(counts[0]! + counts[3]!).toBe(4000)
    // Four standard deviations
    expect(Math.abs(counts[0]! - 2000)).toBeLessThan(127)
  })
})

describe('the quantum board', () => {
  const material = (equipment: string, values?: Record<string, number>, quantity = 1, id = equipment) => ({
    id,
    name: id,
    equipment,
    quantity,
    values,
  })
  const lab = (values: Record<string, number> = {}) =>
    createWorld({
      materials: [
        material('quantum-board', { seed: 2, ...values }),
        ...Object.keys(QUANTUM)
          .filter((id) => id !== 'quantum-board')
          .map((id) => material(id)),
      ],
    })
  const place = (world: World, ...ids: string[]) =>
    ids.map((id) => {
      world.perform(`pick-up:${id}`)
      return world.perform('receive:quantum-board')
    })
  const read = (world: World, ...properties: string[]) =>
    properties.map((property) => world.value('quantum-board', property))

  it('works out the circuit at once, and counts when it runs', () => {
    const world = lab({ 'target-00': 1, 'target-11': 1 })
    expect(read(world, 'chance-00', 'gates', 'taken', 'match')).toEqual([1, 0, 0, 0.5])
    place(world, 'gate-h', 'gate-cnot')
    expect(read(world, 'circuit', 'chance-11', 'match', 'entangled-1-2')).toEqual([
      'h-1-cnot-1-2',
      0.5,
      1,
      true,
    ])
    expect(read(world, 'length-1', 'theta-1', 'gates', 'depth')).toEqual([0, 'none', 2, 2])
    const { message } = world.perform('switch.on:quantum-board')
    expect(message).toContain('1000 shots gave')
    const [zeros, ones] = read(world, 'count-00', 'count-11').map(Number)
    expect(zeros! + ones!).toBe(1000)
    // A second run gives other counts.
    world.perform('switch.on:quantum-board')
    expect(read(world, 'taken', 'count-00')).toEqual([0, 0])
    world.perform('switch.on:quantum-board')
    expect(read(world, 'count-00')).not.toEqual([zeros])
  })

  it('clears the counts when the circuit changes, and follows the order', () => {
    const world = lab()
    place(world, 'gate-h', 'gate-cnot')
    world.perform('switch.on:quantum-board')
    expect(world.set('gate-cnot', 'position', 1).message).toContain(
      'The counts are cleared, because the board changed. The circuit is CNOT from 1 to 2, then H on 1.',
    )
    expect(read(world, 'on', 'taken', 'chance-10', 'chance-11')).toEqual([false, 0, 0.5, 0])
    world.perform('pick-up:gate-h')
    expect(read(world, 'circuit', 'chance-00')).toEqual(['cnot-1-2', 1])
  })

  it('refuses gates that do not fit, and says why', () => {
    // A second, larger board lets the tiles be set to its qubits.
    const world = createWorld({
      materials: [
        material('quantum-board', { qubits: 2 }),
        { id: 'large', name: 'Large board', equipment: 'quantum-board', values: { qubits: 4 } },
        ...['gate-toffoli', 'gate-x', 'gate-cnot'].map((id) => material(id)),
      ],
    })
    expect(place(world, 'gate-toffoli')[0]).toMatchObject({ done: false })
    world.perform('put-back:gate-toffoli')
    world.set('gate-x', 'qubit', 4)
    expect(place(world, 'gate-x')[0]!.message).toContain('only 2')
    world.set('gate-x', 'qubit', 2)
    expect(world.perform('receive:quantum-board').done).toBe(true)
    expect(world.set('gate-x', 'qubit', 3).done).toBe(false)
    place(world, 'gate-cnot')
    // On the way from "1 to 2" to "2 to 1", both are the same for a moment.
    world.set('gate-cnot', 'control', 2)
    expect(world.noteOf('quantum-board')).toContain('needs 2 different qubits')
    world.set('gate-x', 'position', 2)
    expect(world.set('gate-x', 'position', 1).message).toContain('It is left out until that is put right.')
    expect(world.perform('switch.on:quantum-board')).toMatchObject({ done: false })
    world.set('gate-cnot', 'qubit', 1)
    expect(world.perform('switch.on:quantum-board')).toMatchObject({ done: true })
    expect(read(world, 'chance-11')).toEqual([1])
  })

  it('offers only the qubits that a board has', () => {
    const control = (qubits: number, id: string, property: string) =>
      lab({ qubits })
        .thing(id)
        .controls!.find((one) => one.property === property)
    expect(control(1, 'gate-h', 'qubit')).toBeUndefined()
    expect(control(1, 'gate-h', 'position')).toBeDefined()
    expect(control(3, 'gate-h', 'qubit')).toMatchObject({ max: 3 })
    expect(control(3, 'gate-cnot', 'control')).toMatchObject({ max: 3 })
    expect(control(3, 'gate-mark', 'result')).toMatchObject({ max: 7 })
    const world = lab({ qubits: 1 })
    place(world, 'gate-x')
    expect(read(world, 'circuit')).toEqual(['x-1'])
  })

  it('shows how close the circuit is to the target, but not in a test or while covered', () => {
    const bell = { 'target-00': 1, 'target-11': 1, 'target-11-phase': 180 }
    const world = lab(bell)
    place(world, 'gate-h', 'gate-cnot')
    expect(world.noteOf('quantum-board')).toContain('the match with the target is 0 %')
    world.startTest()
    expect(world.noteOf('quantum-board')).not.toContain('match')
    expect(read(world, 'match')).toEqual([0])
    expect(lab().noteOf('quantum-board')).not.toContain('match')
    const covered = lab({ ...bell, 'hide-chances': 1 })
    expect(covered.noteOf('quantum-board')).not.toContain('match')
    covered.perform('switch.on:quantum-board')
    expect(covered.noteOf('quantum-board')).toContain('the match with the target is 50 %')
  })

  it('can keep the chances covered after the run, so that only the counts tell them', () => {
    const world = lab({ qubits: 1, 'hide-chances': 2 })
    place(world, 'gate-h')
    world.perform('switch.on:quantum-board')
    const note = world.noteOf('quantum-board')
    expect(note).toContain('1000 shots gave')
    expect(note).toMatch(/the chances are covered$/)
    expect(note).not.toContain('%')
  })

  it('does not call equal chances less', () => {
    const world = createWorld({
      materials: [material('quantum-board', { qubits: 4 }), material('gate-h', undefined, 4)],
    })
    for (const n of [2, 3, 4]) world.set(`gate-h-${n}`, 'qubit', n)
    place(world, 'gate-h', 'gate-h-2', 'gate-h-3')
    expect(world.noteOf('quantum-board')).toContain('12.5 % for 1110')
    place(world, 'gate-h-4')
    expect(world.noteOf('quantum-board')).toContain('and the same for 8 others')
  })

  it('can keep the chances and a marked result from the learner', () => {
    const world = createWorld({
      materials: [
        material('quantum-board', { 'hide-chances': 1, qubits: 2 }),
        material('gate-h', undefined, 2),
        material('gate-mark', { result: 2, hidden: 1 }),
        material('gate-spread'),
      ],
    })
    world.set('gate-h-2', 'qubit', 2)
    place(world, 'gate-h', 'gate-h-2', 'gate-mark', 'gate-spread')
    expect(world.noteOf('quantum-board')).toContain('mark on a secret result')
    expect(world.noteOf('quantum-board')).not.toMatch(/%|10/)
    expect(read(world, 'circuit')).toEqual(['h-1-h-2-mark-spread'])
    expect(world.perform('switch.on:quantum-board').message).toContain('1000 for 10')
  })

  it('shows settings only when the lab asks for them', () => {
    const settings = (values?: Record<string, number>) =>
      lab(values)
        .thing('quantum-board')
        .controls!.map(({ property }) => property)
    expect(settings()).toEqual(['on', 'shots'])
    expect(settings({ qubits: 1, 'read-controls': 1, 'noise-controls': 1, 'flip-noise': 5 })).toEqual([
      'on',
      'shots',
      'read-1',
      'flip-noise',
      'phase-noise',
    ])
    const quiet = lab({ qubits: 1, 'flip-noise': 5 })
    place(quiet, 'gate-wait')
    expect(read(quiet, 'chance-1', 'gates')).toEqual([0.05, 0])
  })

  it('is drawn without a browser, with each tile on the line of its qubit', async () => {
    const still = { delta: 0.1, reducedMotion: true }
    const world = lab({ qubits: 5 })
    await loadBoards(world)
    const model = buildBoard(world, 'quantum-board', 'quantum-board')
    place(world, 'gate-h', 'gate-x')
    world.set('gate-x', 'qubit', 4)
    model.update(still)
    const at = (id: string) => {
      const place = world.placeOf(id)
      return model.slots![place.at === 'on' ? place.slot : NaN]!.position
    }
    expect(at('gate-x').z).toBeGreaterThan(at('gate-h').z)
    expect(at('gate-x').x).toBeGreaterThan(at('gate-h').x)
    for (const id of Object.keys(QUANTUM))
      expect(() => buildBoard(world, id, id).update(still), id).not.toThrow()
  })
})
