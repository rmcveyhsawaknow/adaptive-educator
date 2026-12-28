import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import { judge, rawOf, runTank, type Line } from '../../src/env/rigs/control'
import { loopHead, pumpHead, runLoop, wingAt, type Loop } from '../../src/env/rigs/fluids'
import { alternate, amplify, opAmpStage, transistorStage } from '../../src/env/rigs/electronics'
import { run, settle, table, type Chip } from '../../src/env/rigs/logic'
import { exchange, runMotor, shake, transform } from '../../src/env/rigs/machines'
import { bend, columnLimit, pull, SAMPLES, section, STRAINS, stuffOf } from '../../src/env/rigs/materials'
import { backfillOf, solve, trussForces, wallCheck } from '../../src/env/rigs/structures'
import { createWorld } from '../../src/env/rooms/test-hall.world'

const material = (equipment: string, values?: Record<string, number>, id = equipment) => ({
  id,
  name: id,
  equipment,
  values,
})
const setTo = (world: World, id: string, values: Record<string, number | string | boolean>) => {
  for (const [property, value] of Object.entries(values)) world.preset(id, property, value)
  world.changed()
}
const put = (world: World, id: string, on: string) => {
  world.pointAt(id)
  world.perform(`pick-up:${id}`)
  world.pointAt(on)
  return world.perform(`receive:${on}`)
}
const wear = (world: World) => {
  world.pointAt('safety-goggles')
  world.perform('wear:safety-goggles')
}
const log = (world: World, rig: string) => {
  if (world.held !== 'data-logger') {
    if (world.held) world.perform(`put-back:${world.held}`)
    world.pointAt('data-logger')
    world.perform('pick-up:data-logger')
  }
  world.pointAt(rig)
  return world.perform(world.actionsFor(rig).find(({ deed }) => deed.with === 'data-logger')!.id)
}

describe('materials', () => {
  it('follows Hooke, then yields and breaks', () => {
    const [steel, , iron] = SAMPLES
    expect(pull(steel!, 0.1)).toMatchObject({ stress: 200, broken: false, permanent: 0 })
    expect(pull(steel!, 0.1).force).toBeCloseTo(15.71, 2)
    expect(pull(steel!, 2).permanent).toBeCloseTo(1.875, 3)
    expect(pull(steel!, 28)).toMatchObject({ stress: 0, broken: true, strength: 400 })
    // Brittle: it breaks with hardly any strain, most of the way as a spring. Then the pieces stretch no further.
    expect(pull(iron!, 0.5)).toMatchObject({ broken: true, stress: 0, strain: 0.5 })
    expect(pull(iron!, 0.5).permanent).toBeCloseTo(0.286, 3)
    expect(pull(iron!, 30)).toEqual(pull(iron!, 0.5))
    for (const sample of SAMPLES)
      for (const strain of STRAINS.filter((one) => one < sample.breaks))
        expect(sample.stress(strain), `${sample.name} at ${strain}`).toBeGreaterThanOrEqual(0)
  })

  it('bends a beam as the textbook says', () => {
    // 50 by 100 mm of steel on 2 m with 10 kN: M = 5 kN·m, W = 83,333 mm³, I = 4,166,667 mm⁴
    const found = bend(stuffOf({ material: 1 }), section('bar', 100, 50), 100, 2, 10)
    expect(found.moment).toBe(5)
    expect(found.stress).toBeCloseTo(60, 6)
    expect(found.deflection).toBeCloseTo(2, 6)
    expect(found.mass).toBeCloseTo(78.5, 6)
    // An I-beam does more with less.
    const [bar, beam] = [section('bar', 200, 100), section('i-beam', 200, 100)]
    expect(beam.inertia / beam.area).toBeGreaterThan(1.5 * (bar.inertia / bar.area))
  })

  it('buckles a long rod at Euler’s load, and four times later with clamped ends', () => {
    const steel = stuffOf({ material: 1 })
    expect(columnLimit(steel, 10, 1000, 'both-ends-turn').load).toBeCloseTo(968.9, 1)
    expect(columnLimit(steel, 10, 1000, 'both-ends-clamped').load).toBeCloseTo(4 * 968.9, 0)
    // A short one is crushed first.
    const short = columnLimit(steel, 10, 100, 'both-ends-turn')
    expect(short.load).toBeCloseTo(250 * 25 * Math.PI, 6)
    expect(short.isCrushed).toBe(true)
  })

  it('wants goggles, and says when a beam has given way', () => {
    const world = createWorld({ bay: 'materials' })
    world.pointAt('test-beam')
    expect(world.perform('pick-up:test-beam')).toMatchObject({ done: false, unsafe: true })
    wear(world)
    expect(log(world, 'beam-rig').message).toContain('Put a beam')
    world.perform('put-back:data-logger')
    put(world, 'test-beam', 'beam-rig')
    // They can come off again, and then no rig pushes harder.
    world.pointAt('safety-goggles')
    world.perform(world.actionsFor('safety-goggles').find(({ deed }) => deed.action !== 'inspect')!.id)
    for (const [rig, property] of [
      ['load-frame', 'stretch'],
      ['beam-rig', 'load'],
      ['column-rig', 'load'],
    ] as const) {
      world.pointAt(rig)
      expect(world.set(rig, property, 500)).toMatchObject({ done: false, unsafe: true })
    }
    setTo(world, 'beam-rig', { load: 100 })
    expect(world.value('beam-rig', 'holds')).toBe(false)
    expect(world.value('beam-rig', 'deflection')).toBe('none')
    expect(world.noteOf('beam-rig')).toContain('given way')
  })
})

describe('structures', () => {
  it('solves equations', () => {
    expect(
      solve([
        [0, 2, 4],
        [3, 1, 5],
      ]),
    ).toEqual([1, 2])
  })

  it('finds the force in each rod', () => {
    // 45 degrees on both sides
    const { members, supports } = trussForces('triangle', 60, 'c', 100)
    expect(members.ac).toBeCloseTo(-70.71, 2)
    expect(members.ab).toBeCloseTo(50, 9)
    expect(supports.a).toBeCloseTo(50, 9)
    expect(trussForces('roof-truss', 60, 'd', 100).members.cd).toBeCloseTo(100, 9)
    expect(trussForces('roof-truss', 60, 'c', 100).members.cd).toBeCloseTo(0, 9)
    // A load at a quarter of the way: three quarters go to the near support.
    expect(trussForces('bridge-truss', 30, 'c', 100).supports.a).toBeCloseTo(75, 9)
  })

  it('keeps the forces back until they are read, and forgets them after a change', () => {
    const world = createWorld({ bay: 'structures' })
    world.pointAt('truss-rig')
    expect(
      world.perform(
        world.actionsFor('truss-rig').find(({ deed }) => deed.property === 'joint' && deed.value === 'd')!
          .id,
      ),
    ).toMatchObject({ done: false })
    expect(world.value('truss-rig', 'ac')).toBe('none')
    log(world, 'truss-rig')
    expect(world.value('truss-rig', 'ac')).toBeLessThan(0)
    world.set('truss-rig', 'height', 60)
    expect(world.value('truss-rig', 'ac')).toBe('none')
  })

  it('pushes a wall by Rankine’s rule, and harder with water', () => {
    const sand = backfillOf({ soil: 1 })
    const dry = wallCheck(sand, 3, 1.5, 0, 0)
    expect(dry.push).toBeCloseTo((0.2827 * 18 * 9) / 2, 1)
    const wet = wallCheck(sand, 3, 1.5, 2.4, 0)
    expect(wet.push).toBeGreaterThan(1.8 * dry.push)
    expect(dry.sliding).toBeGreaterThan(1.5)
    expect(wet.sliding).toBeLessThan(1)
    expect(wallCheck(sand, 3, 2.5, 0, 0).bearing).toBeLessThan(dry.bearing)
  })

  it('lets the wall stand again once the drain is clear', () => {
    const world = createWorld({
      bay: 'structures',
      materials: [material('soil-box', { 'blocked-drain': 1 }), material('drain-rod')],
    })
    expect(world.value('soil-box', 'stands')).toBe(false)
    world.perform('pick-up:drain-rod')
    world.pointAt('soil-box')
    const use = () =>
      world.perform(world.actionsFor('soil-box').find(({ deed }) => deed.action === 'use')!.id)
    expect(use().done).toBe(true)
    expect(world.value('soil-box', 'stands')).toBe(true)
    expect(use().done).toBe(false)
  })
})

describe('water and air', () => {
  const loop: Loop = { pump: 'medium', speed: 3000, valve: 100, pipe: 32, lift: 3, length: 20, suction: 1 }

  it('runs where the pump and the loop agree', () => {
    const { flow, head } = runLoop(loop)
    expect(pumpHead(loop, flow)).toBeCloseTo(loopHead(loop, flow), 6)
    expect(head).toBeCloseTo(pumpHead(loop, flow), 6)
    expect(runLoop({ ...loop, valve: 20 }).flow).toBeLessThan(flow)
    expect(runLoop({ ...loop, valve: 0 }).flow).toBe(0)
    expect(runLoop({ ...loop, lift: 30 }).flow).toBe(0)
    for (const pump of ['small', 'medium', 'large'] as const)
      for (const pipe of [25, 32, 40, 50]) {
        const { efficiency } = runLoop({ ...loop, pump, pipe })
        expect(efficiency).toBeGreaterThan(0)
        expect(efficiency).toBeLessThan(85)
      }
  })

  it('gives the same flow at the venturi as on the meter', () => {
    const { flow, venturi, velocity } = runLoop(loop)
    const pipe = (Math.PI * 0.032 ** 2) / 4
    expect(velocity * pipe * 1000).toBeCloseTo(flow, 6)
    const throat = 0.98 * Math.sqrt((2 * venturi * 1000) / 998 / (1 - 1 / 16))
    expect((throat * pipe * 1000) / 4).toBeCloseTo(flow, 3)
  })

  it('cavitates when the pump stands too high above the water', () => {
    const wide = { ...loop, pipe: 50 }
    expect(runLoop(wide).cavitates).toBe(false)
    const high = runLoop({ ...wide, suction: 6 })
    expect(high.cavitates).toBe(true)
    expect(high.flow).toBeLessThan(runLoop(wide).flow)
    expect(high['suction-head']).toBeCloseTo(high['suction-needed'], 4)
  })

  it('stalls a wing above 14 degrees', () => {
    const angles = Array.from({ length: 25 }, (_, i) => i - 4)
    const best = angles.reduce((top, angle) => (wingAt(angle).lift > wingAt(top).lift ? angle : top))
    expect(best).toBe(14)
    expect(wingAt(-2).lift).toBeCloseTo(0, 9)
    expect(wingAt(16).drag).toBeGreaterThan(3 * wingAt(14).drag)
  })
})

describe('machines', () => {
  it('shakes most at the critical speed, and not at all in balance', () => {
    const at = (speed: number, mass = 0, angle = 0) => shake({}, speed, mass, angle)
    expect(at(1500).vibration).toBeGreaterThan(at(1200).vibration)
    expect(at(1500)['high-spot']).toBeCloseTo(30, 6)
    expect(at(3000, 12, 300).vibration).toBeCloseTo(0, 9)
    // Doubling a trial run on the other side is not enough, so both runs matter.
    expect(at(900, 6, 300).vibration).toBeCloseTo(at(900).vibration / 2, 6)
  })

  it('refuses a hand on the rotor while it turns', () => {
    const world = createWorld({ bay: 'machines' })
    world.pointAt('rotor-rig')
    expect(world.perform('switch.on:rotor-rig')).toMatchObject({ done: false, unsafe: true })
    wear(world)
    world.pointAt('rotor-rig')
    expect(world.perform('switch.on:rotor-rig').done).toBe(true)
    expect(world.set('rotor-rig', 'mass', 5)).toMatchObject({ done: false, unsafe: true })
    expect(world.set('rotor-rig', 'speed', 1200).done).toBe(true)
  })

  it('passes on as much heat as the hot water loses', () => {
    const plan = {
      tubes: 40,
      length: 2,
      hotFlow: 1,
      coldFlow: 0.5,
      isCounter: true,
      hotIn: 80,
      coldIn: 15,
    }
    const found = exchange(plan)
    expect((80 - found['hot-out']) * 1 * 4.186).toBeCloseTo(found.heat, 6)
    expect((found['cold-out'] - 15) * 0.5 * 4.186).toBeCloseTo(found.heat, 6)
    expect(found.heat).toBeGreaterThan(exchange({ ...plan, isCounter: false }).heat)
    // Only water that runs against the other can leave hotter than that one does.
    const large = exchange({ ...plan, tubes: 60, length: 3 })
    expect(large['cold-out']).toBeGreaterThan(large['hot-out'])
    const along = exchange({ ...plan, tubes: 60, length: 3, isCounter: false })
    expect(along['cold-out']).toBeLessThanOrEqual(along['hot-out'])
  })

  it('slows a motor a little with load, and stalls it with too much', () => {
    const rated = runMotor(60, 8)!
    expect(rated.speed).toBeGreaterThan(1720)
    expect(rated.speed).toBeLessThan(1760)
    expect(rated['power-out']).toBeCloseTo((8 * rated.speed * 2 * Math.PI) / 60, 6)
    for (let torque = 0; torque <= 24; torque += 2) {
      const found = runMotor(60, torque)!
      expect(found['power-out']).toBeLessThan(found['power-in'])
    }
    expect(runMotor(60, 0)!['power-factor']).toBeLessThan(0.2)
    expect(runMotor(60, 28)).toBeUndefined()
    expect(runMotor(30, 8)!.speed).toBeLessThan(900)
    expect(runMotor(30, 19)).toBeUndefined()
  })

  it('keeps a stalled motor off until it is switched off and on', () => {
    const world = createWorld({ bay: 'drives' })
    setTo(world, 'motor-brake', { on: true, torque: 28 })
    expect(world.value('motor-brake', 'stalled')).toBe(true)
    setTo(world, 'motor-brake', { torque: 5 })
    expect(world.value('motor-brake', 'speed')).toBe('none')
    setTo(world, 'motor-brake', { on: false })
    setTo(world, 'motor-brake', { on: true })
    expect(world.value('motor-brake', 'speed')).toBeGreaterThan(1700)
  })

  it('changes voltage by the turns, and never makes power', () => {
    const found = transform(120, 400, 100)
    expect(found['output-voltage']).toBeGreaterThan(0.95 * 240)
    expect(found['output-voltage']).toBeLessThan(240)
    for (const turns of [50, 200, 600])
      for (const load of [50, 500]) {
        const one = transform(120, turns, load)
        const share = (one['output-voltage'] * one['output-current']) / (120 * one['input-current'])
        expect(share).toBeLessThan(1)
        if (load === 50 && turns > 100) expect(share).toBeGreaterThan(0.85)
      }
    const world = createWorld({ bay: 'drives' })
    setTo(world, 'transformer', { voltage: 100 })
    world.pointAt('transformer')
    expect(world.set('transformer', 'turns', 400)).toMatchObject({ done: false, unsafe: true })
  })
})

describe('electronics', () => {
  const chip = (kind: string, one: number, two = 0): Chip => ({ kind: `chip-${kind}`, inputs: [one, two] })

  it('adds with gates', () => {
    // A, B and the carry C are 1, 2 and 3. Chip 1 is 5.
    const adder = [
      chip('xor', 1, 2),
      chip('xor', 5, 3),
      chip('and', 1, 2),
      chip('and', 5, 3),
      chip('or', 7, 8),
    ]
    expect(table(adder, 3, 2)).toBe('01101001')
    expect(table(adder, 3, 5)).toBe('00010111')
    // The order on the board does not matter.
    expect(table([chip('not', 6), chip('and', 1, 2)], 2, 1)).toBe('1110')
  })

  it('counts, shifts, holds a bit and flickers', () => {
    const steps = (chips: Chip[], place: number, switches: boolean[] = []) =>
      run(chips, switches, 7)
        .map((state) => Number(state[place - 1]))
        .join('')
    const counter = [chip('flip-flop', 6), chip('not', 5), chip('flip-flop', 8), chip('xor', 5, 7)]
    expect(steps(counter, 1)).toBe('01010101')
    expect(steps(counter, 3)).toBe('00110011')
    const shift = [chip('flip-flop', 1), chip('flip-flop', 5), chip('flip-flop', 6)]
    expect(steps(shift, 3, [true])).toBe('00011111')
    const latch = [chip('nor', 1, 6), chip('nor', 2, 5)]
    const set = settle(latch, [false, true], [false, false])
    expect(set).toEqual([true, false])
    expect(table(latch, 2, 1)).toBe('?100')
    expect(settle(latch, [false, false], set)).toEqual(set)
    // A ring that never settles does not spoil the lamps that have nothing to do with it.
    const ring = [chip('not', 5), chip('and', 1, 2), chip('and', 5, 1), chip('flip-flop', 1)]
    expect(settle(ring, [false, true], [])).toEqual([undefined, false, false, undefined])
    expect(table(ring, 2, 2)).toBe('0001')
    expect(table(ring, 2, 3)).toBe('00??')
  })

  it('remembers what came before', () => {
    const world = createWorld({ bay: 'electronics' })
    put(world, 'chip-flip-flop', 'logic-board')
    setTo(world, 'chip-flip-flop', { 'in-1': 1 })
    setTo(world, 'logic-board', { x: 1, 'switch-a': 1 })
    expect(world.value('logic-board', 'x-lit')).toBe(false)
    setTo(world, 'logic-board', { pulses: 1 })
    setTo(world, 'logic-board', { 'switch-a': 0 })
    expect(world.value('logic-board', 'x-lit')).toBe(true)
    setTo(world, 'logic-board', { pulses: 2 })
    expect(world.value('logic-board', 'x-lit')).toBe(false)
    expect(world.noteOf('chip-flip-flop')).toBe('it is chip 1, and its input is joined to A')
  })

  it('says what the lamps do', () => {
    const world = createWorld({ bay: 'electronics' })
    put(world, 'chip-not', 'logic-board')
    setTo(world, 'chip-not', { 'in-1': 5 })
    setTo(world, 'logic-board', { x: 1 })
    expect(world.noteOf('logic-board')).toContain('flickers')
    setTo(world, 'chip-not', { 'in-1': 1 })
    expect(world.value('logic-board', 'x-table')).toBe('1100')
    expect(world.noteOf('logic-board')).toContain(
      'its truth table is 1 for 00, 1 for 01, 0 for 10, 0 for 11',
    )
  })

  it('finds current and phase of a ring', () => {
    const ring = { volts: 12, hertz: 60, resistor: 100, coil: 0, capacitor: 0, wire: 8 }
    expect(alternate(ring)).toMatchObject({ current: 120, phase: 0, 'coil-voltage': 0 })
    expect(alternate({ ...ring, coil: 100 }).phase).toBeCloseTo(19.24, 1)
    expect(alternate({ ...ring, capacitor: 10 }).phase).toBeCloseTo(-69.34, 1)
    // At resonance only the resistance counts, and all power is used in it.
    const tuned = alternate({ ...ring, coil: 100, capacitor: 10, hertz: 1000 / (2 * Math.PI) })
    expect(tuned.current).toBeCloseTo(12000 / 108, 6)
    expect(tuned.phase).toBeCloseTo(0, 6)
    expect(tuned.power).toBeCloseTo(144 / 108, 6)
  })

  it('amplifies until the supply sets a limit', () => {
    const stage = transistorStage(20, 2, 150)
    expect(stage.rest).toBeCloseTo(6, 9)
    expect(stage.gain).toBeCloseTo(-231.7, 1)
    expect(amplify(stage, 20).clips).toBe(false)
    expect(amplify(stage, 40)).toMatchObject({ clips: true })
    expect(transistorStage(50, 10, 150)).toMatchObject({ gain: 0 })
    expect(opAmpStage(9, 1, 100).gain).toBeCloseTo(10, 4)
    expect(opAmpStage(99, 1, 1e4).gain).toBeCloseTo(100 / Math.SQRT2, 4)
    expect(amplify(opAmpStage(100, 1, 100), 1000).output).toBeCloseTo(21, 9)
  })

  it('runs a program, and is fooled by a broken wire without a line for it', () => {
    expect([rawOf(0), rawOf(100), rawOf(-25)]).toEqual([205, 1023, 0])
    const settings = { setpoint: 60, gain: 1, integral: 0, derivative: 0, breaksAt: 300 }
    const line = (when: Line['when'], reading: number, value: number, output: Line['output'] = 'pump') => ({
      ...{ pin: 'level' as const, when, reading, output, value },
    })
    const program = [line('below', 650, 255), line('above', 750, 0)]
    const fooled = runTank({ ...settings, program })
    expect(Math.max(...fooled.levels.slice(0, 300))).toBeLessThan(75)
    expect(Math.max(...fooled.levels)).toBe(100)
    const safe = runTank({
      ...settings,
      program: [...program, line('below', 100, 0), line('below', 100, 255, 'lamp')],
    })
    expect(safe.pumps.at(-1)).toBe(0)
    expect(safe.lamp).toBe(true)
    const stopped = runTank({
      ...settings,
      breaksAt: undefined,
      stopAt: 250,
      program: [...program, { pin: 'stop-button', when: 'above', reading: 0, output: 'pump', value: 0 }],
    })
    expect(stopped.levels.at(-1)).toBeLessThan(5)
  })
})

it('works with whatever a course sets', () => {
  const kinds = [
    'test-sample',
    'test-beam',
    'column-rig',
    'soil-box',
    'flow-bench',
    'rotor-rig',
    'heat-exchanger',
    'tank-rig',
    'logic-board',
    'ac-bench',
    'transistor',
  ]
  const names = [
    ...['sample', 'material', 'diameter', 'soil', 'height', 'lift', 'length', 'suction', 'meter-error'],
    ...['heavy', 'heavy-at', 'critical', 'hot-in', 'cold-in'],
    ...['inputs', 'coil-resistance', 'beta', 'wire-breaks-at', 'stop-at'],
  ]
  for (const size of [0, -400, 9999]) {
    const values = Object.fromEntries(names.map((name) => [name, size]))
    const world = createWorld({ materials: kinds.map((kind) => material(kind, values)) })
    for (const { id, controls = [] } of world.things) {
      if (controls.some(({ type }) => type === 'switch')) setTo(world, id, { on: true })
      expect(`${world.thing(id).about} ${world.noteOf(id)}`, `${id} with ${size}`).not.toMatch(
        /NaN|Infinity|undefined| -\d/,
      )
    }
  }
})

it('says why a pump that stands too high gives no water', () => {
  const world = createWorld({ materials: [material('flow-bench', { suction: 9 })] })
  setTo(world, 'flow-bench', { on: true })
  expect(world.noteOf('flow-bench')).toContain('runs dry')
})

describe('the tank', () => {
  const run = (gain: number, integral = 0, derivative = 0) =>
    judge(runTank({ setpoint: 60, gain, integral, derivative }), 60)

  it('shows what each setting does', () => {
    // Gain alone stays below the target, and more of it comes closer.
    expect(run(5).offset).toBeCloseTo(-7.7, 1)
    expect(Math.abs(run(10).offset)).toBeLessThan(Math.abs(run(5).offset))
    // The integral part closes the gap, and too much of it swings.
    expect(Math.abs(run(3, 0.05).offset)).toBeLessThan(0.2)
    expect(run(3, 0.5).swing).toBeGreaterThan(8)
    expect(run(3, 0.5)['settling-time']).toBeUndefined()
    // Quiet for a moment is not at rest.
    expect(
      judge(runTank({ setpoint: 30, gain: 3, integral: 0.5, derivative: 0 }), 30)['settling-time'],
    ).toBeUndefined()
    expect(run(5, 0.1, 10)['settling-time']).toBe(63)
  })

  it('follows rules from top to bottom, and stays as it is between them', () => {
    const fill = { when: 'below', level: 55, pump: 100 } as const
    const stop = { when: 'above', level: 65, pump: 0 } as const
    const by = (...rules: (typeof fill | typeof stop)[]) =>
      runTank({ setpoint: 60, gain: 0, integral: 0, derivative: 0, rules })
    expect(judge(by(fill, stop), 60).starts).toBeGreaterThan(3)
    expect(Math.max(...by(fill).levels)).toBe(100)
    expect(Math.max(...by().levels)).toBe(20)
  })

  it('logs a trial only while it runs', () => {
    const world = createWorld({ bay: 'control' })
    expect(log(world, 'tank-rig').message).toContain('Switch on')
    setTo(world, 'tank-rig', { on: true, gain: 5, integral: 0.1, derivative: 10 })
    expect(log(world, 'tank-rig').readings).toContainEqual(
      expect.objectContaining({ property: 'settling-time', value: 63, text: 'time to settle 63 s' }),
    )
  })
})
