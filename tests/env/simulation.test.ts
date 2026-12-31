import { describe, expect, it } from 'vitest'
import { buildBoard, loadBoards } from '../../src/env/equipment/board-models'
import { runOnce, shownOn, told, type Rules } from '../../src/env/equipment/simulation'
import { heightFor } from '../../src/env/equipment/simulation-models'
import { problemsOf } from '../../src/env/equipment/simulation-names'
import { chanceOf } from '../../src/env/equipment/numbers'
import { ProcedureSession, type Step } from '../../src/env/procedure/session'
import { TaskSession } from '../../src/env/procedure/task'
import { createWorld } from '../../src/env/rooms/study-nook.world'

const RULES: Rules = {
  start: 100,
  add: 0,
  take: 0,
  grow: 0,
  lose: 0,
  rest: 0,
  room: 100,
  harm: 0,
  'harm-chance': 0,
  hasRoom: false,
  spread: false,
  steps: 10,
}
const run = (rules: Partial<Rules>, seed = 1) => runOnce({ ...RULES, ...rules }, chanceOf(seed))

const board = (values: Record<string, number> = {}, names?: Record<string, string>) => [
  { id: 'valley', name: 'Valley', equipment: 'simulation-board', values, names },
]
const open = (values?: Record<string, number>, names?: Record<string, string>) =>
  createWorld({ materials: board(values, names) })
const go = (world: ReturnType<typeof open>) => {
  if (world.value('valley', 'on') === true) world.perform('switch.on:valley')
  return world.perform('switch.on:valley').message
}
const read = (world: ReturnType<typeof open>, property: string) => world.value('valley', property)

describe('the model of the simulation board', () => {
  it('grows and shrinks by a part of the amount', () => {
    expect(run({ grow: 10 }).amounts[10]).toBeCloseTo(100 * 1.1 ** 10)
    expect(run({ lose: 10 }).amounts[10]).toBeCloseTo(100 * 0.9 ** 10)
  })

  it('comes to rest at the room there is, from below and from above', () => {
    for (const start of [10, 150])
      expect(run({ start, grow: 50, room: 100, hasRoom: true, steps: 60 }).amounts[60]).toBeCloseTo(100, 3)
  })

  it('cools a house to the level outside, and heats it to where both are equal', () => {
    expect(run({ start: 20, lose: 20, rest: -5, steps: 100 }).amounts[100]).toBeCloseTo(-5)
    // 3 degrees come in each hour, and 20 percent of 15 degrees go.
    expect(run({ start: 20, lose: 20, rest: 5, add: 3, steps: 100 }).amounts[100]).toBeCloseTo(20)
  })

  it('takes no more than there is, and never goes below 0', () => {
    const { amounts, totals } = run({ start: 25, take: 10 })
    expect(amounts.slice(0, 5)).toEqual([25, 15, 5, 0, 0])
    expect(totals.take).toBe(25)
    for (const seed of [1, 2, 3])
      expect(Math.min(...run({ start: 9, lose: 80, grow: 60, take: 2, spread: true }, seed).amounts)).toBe(
        0,
      )
  })

  it('keeps its books: what is there at the end is the start, what came and what went', () => {
    for (const spread of [false, true])
      for (let seed = 0; seed < 40; seed++) {
        const rules = {
          start: 30 + seed * 5,
          add: seed % 4,
          take: seed % 7,
          grow: (seed * 13) % 90,
          lose: (seed * 29) % 101,
          room: 20 + seed * 3,
          hasRoom: seed % 2 === 0,
          harm: 40,
          'harm-chance': 30,
          rest: spread ? 0 : seed % 3 ? -20 : 15,
          steps: 40,
          spread,
        }
        const { amounts, totals } = run(rules, seed)
        const { add, take, grow, lose, harm } = totals
        expect(rules.start + add + grow - lose - take - harm, `seed ${seed}`).toBeCloseTo(amounts.at(-1)!)
        if (spread) expect(amounts.every((one) => Number.isInteger(one) && one >= 0)).toBe(true)
      }
  })

  it('has the right mean when births and deaths are drawn, for few and for many', () => {
    for (const start of [20, 2000]) {
      const ends = Array.from(
        { length: 600 },
        (_, seed) => run({ start, grow: 20, lose: 10, spread: true, steps: 5 }, seed * 977).amounts[5]!,
      )
      const mean = ends.reduce((a, b) => a + b) / ends.length
      expect(mean / (start * 1.1 ** 5)).toBeGreaterThan(0.95)
      expect(mean / (start * 1.1 ** 5)).toBeLessThan(1.05)
    }
  })

  it('draws rare losses out of many right', () => {
    for (const [start, lose] of [
      [120, 0.2],
      [120, 1],
      [3000, 0.1],
      [500, 97],
    ] as const) {
      const lost = Array.from(
        { length: 4000 },
        (_, seed) => run({ start, lose, spread: true, steps: 1 }, seed * 7919).totals.lose,
      )
      const mean = lost.reduce((a, b) => a + b) / lost.length
      const wanted = (start * lose) / 100
      expect(Math.abs(mean - wanted), `${lose} % of ${start}`).toBeLessThan(5 * Math.sqrt(wanted / 4000))
    }
  })

  it('stops counting somewhere, with books that still balance', () => {
    const { amounts, totals } = run({ grow: 100, steps: 200 })
    expect(amounts[200]).toBe(1e9)
    expect(totals.grow).toBeCloseTo(1e9 - 100)
  })
})

describe('the simulation board', () => {
  const FOXES = {
    start: 40,
    steps: 30,
    grow: 30,
    lose: 26,
    'open-lose': 1,
    'cost-lose': 2,
    spread: 1,
    limit: 10,
    runs: 100,
    room: 120,
  }

  it('offers only what the course leaves open, by its own name', () => {
    const world = open(FOXES, { lose: 'foxes that die on the road' })
    expect(world.thing('valley').controls!.map(({ property, name }) => [property, name])).toEqual([
      ['on', 'simulation'],
      ['lose', 'foxes that die on the road'],
    ])
    expect(world.set('valley', 'lose', 20).message).toContain('Foxes that die on the road: 20 %.')
    const { about } = world.thing('valley')
    expect(about).toContain('growth in each step 30 %')
    expect(about).toContain('A run fails when it goes below it.')
    expect(about).not.toContain('26')
  })

  it('has nothing to read before it runs, but the price of the plan', () => {
    const world = open(FOXES)
    expect(['end', 'lowest', 'failed', 'taken', 'cost'].map((one) => read(world, one))).toEqual([
      'none',
      'none',
      'none',
      0,
      0,
    ])
    world.set('valley', 'lose', 16)
    expect(read(world, 'cost')).toBe(20)
  })

  it('clears the line when a number is changed, and keeps the last run to compare with', () => {
    const world = open(FOXES, { amount: 'foxes', step: 'year' })
    const first = go(world)
    expect(first).toMatch(/The mean of 100 runs for foxes is at 40 in year 0, .* in year 30\./)
    expect(first).toMatch(/% of the runs went below the limit/)
    const end = read(world, 'end') as number
    const { message } = world.set('valley', 'lose', 10)
    expect(message).toContain('The line is a pale one now')
    expect(read(world, 'on')).toBe(false)
    expect(read(world, 'end')).toBe('none')
    expect(world.noteOf('valley')).toContain(`the run before ended at ${told(end)}`)
    go(world)
    expect(read(world, 'end')).toBeGreaterThan(end)
    expect(shownOn(world, 'valley').before!.end).toBeCloseTo(end)
    // Other numbers later, the compared run is the newest one.
    world.set('valley', 'lose', 12)
    world.set('valley', 'lose', 13)
    expect(shownOn(world, 'valley').before!.end).toBeGreaterThan(end)
  })

  it('gives every learner the same runs, and draws new ones each time', () => {
    const ends = [open(FOXES), open(FOXES)].map((world) =>
      [1, 2].map(() => {
        go(world)
        return read(world, 'end')
      }),
    )
    expect(ends[0]).toEqual(ends[1])
    expect(ends[0]![0]).not.toBe(ends[0]![1])
    const other = open({ ...FOXES, seed: 5 })
    go(other)
    expect(read(other, 'end')).not.toBe(ends[0]![0])
  })

  it('keeps the results when it is switched off, and tells more at a close look', () => {
    const world = open(
      { start: 20, steps: 24, rest: 5, lose: 10, add: 1.5 },
      { unit: '°C', add: 'heat from the stove', lose: 'heat that goes out' },
    )
    go(world)
    world.perform('switch.on:valley')
    expect(read(world, 'on')).toBe(false)
    expect(read(world, 'end')).toBeCloseTo(20)
    expect(world.perform('inspect:valley').message).toContain(
      'added up over the whole run: heat from the stove 36 °C and heat that goes out 36 °C',
    )
  })

  it('writes small numbers with their digits', () => {
    expect([0.042, 1, 12.34, 1234.5, -3.14159, 1e-9].map((one) => told(one))).toEqual([
      '0.042',
      '1',
      '12.3',
      '1,235',
      '−3.14',
      '0',
    ])
  })

  it('keeps two boards apart', () => {
    const world = createWorld({ materials: [...board(FOXES), { ...board(FOXES)[0]!, id: 'other' }] })
    go(world)
    expect([read(world, 'taken'), world.value('other', 'taken')]).toEqual([100, 0])
  })

  it('fails above a limit that lies above the start', () => {
    const world = open({ start: 20, steps: 5, add: 2, limit: 28, 'open-add': 1 }, { unit: '°C' })
    expect(go(world)).toContain('It went above the limit.')
    expect(read(world, 'failed')).toBe(100)
    expect(world.noteOf('valley')).toContain('30 °C in step 5')
    world.set('valley', 'add', 1)
    go(world)
    expect(read(world, 'failed')).toBe(0)
  })

  it('lets a learner try plans, and check the one that keeps every rule', () => {
    const plan: Step = {
      id: 'plan',
      instruction: 'Find a plan for at most 40 dollars that saves the foxes, and press Check.',
      action: 'set',
      target: 'valley',
      check: { type: 'range', property: 'failed', min: 0, max: 5 },
      feedback: 'Too many runs fail.',
      given: [
        {
          target: 'valley',
          check: { type: 'range', property: 'cost', min: 0, max: 40 },
          feedback: 'It costs too much.',
        },
      ],
    }
    const lab = {
      goal: 'Save the foxes.',
      materials: board(FOXES),
      stages: [{ id: 'plan', title: 'Plan', ordered: true, steps: [plan] }],
      hazards: [],
    }
    const session = new ProcedureSession({
      procedure: lab,
      place: { course: 'c', type: 'lab', activity: 'l' },
      skills: [],
      difficulty: 0,
      guidance: 'guided',
      now: () => 0,
    })
    const world = open(FOXES)
    session.attach(world)
    session.begin()
    go(world)
    world.set('valley', 'lose', 10)
    // Nothing has run with these numbers yet, and looking at other plans is free.
    world.set('valley', 'lose', 0)
    go(world)
    expect(session.feedback?.kind).not.toBe('miss')
    session.check()
    expect(session.feedback).toEqual({ kind: 'miss', text: 'It costs too much.' })
    world.set('valley', 'lose', 10)
    session.check()
    expect(session.result).toBeUndefined()
    go(world)
    session.check()
    expect(session.result!.passed).toBeDefined()
    expect(session.isDone('plan')).toBe(true)
  })

  it('judges a plan by several rules at once in a test', () => {
    const plan: Step = {
      id: 'plan',
      instruction: 'Find a plan for at most 40 dollars that saves the foxes.',
      action: 'switch-on',
      target: 'valley',
      check: { type: 'range', property: 'failed', min: 0, max: 5 },
      given: [
        {
          target: 'valley',
          check: { type: 'range', property: 'cost', min: 0, max: 40 },
          feedback: 'It costs too much.',
        },
      ],
    }
    const procedure = {
      goal: 'Save the foxes.',
      materials: board(FOXES),
      stages: [{ id: 'plan', title: 'Plan', ordered: true, steps: [plan] }],
      hazards: [],
    }
    const passedWith = (...tries: number[]) => {
      const world = open(FOXES)
      const task = new TaskSession(world, { procedure })
      for (const lose of tries) {
        world.set('valley', 'lose', lose)
        go(world)
      }
      return task.passed
    }
    expect(passedWith(10)).toEqual(['plan'])
    // Too dear, and too little.
    expect(passedWith(0)).toEqual([])
    expect(passedWith(25)).toEqual([])
    // The last try counts.
    expect(passedWith(25, 0, 10)).toEqual(['plan'])
    expect(passedWith(10, 25)).toEqual([])
  })

  it('draws the run step by step, or at once for someone who wants less motion', async () => {
    const world = open(FOXES)
    await loadBoards(world)
    const model = buildBoard(world, 'valley', 'simulation-board')
    expect(model.object.children.length).toBeGreaterThan(0)
    go(world)
    for (const reducedMotion of [false, true])
      model.update({ delta: 0.1, reducedMotion } as Parameters<typeof model.update>[0])
  })

  it('has an axis with round numbers', () => {
    expect(heightFor(118)).toEqual({ from: 0, to: 150, step: 50 })
    expect(heightFor(0.7)).toEqual({ from: 0, to: 0.8, step: 0.2 })
    expect(heightFor(20, -5)).toEqual({ from: -5, to: 20, step: 5 })
    expect(heightFor(0)).toMatchObject({ from: 0 })
  })
})

describe('what a course writes about it', () => {
  const said = (values: Record<string, number>, names?: Record<string, string>) =>
    problemsOf(values, names).map(({ at }) => at[1])
  it('is checked', () => {
    expect(said({ start: 40, lose: 26, 'open-lose': 1, 'lose-max': 60, 'cost-lose': 2 })).toEqual([])
    expect(said({ births: 3 })).toEqual(['births'])
    expect(said({ 'cost-lose': 3 })).toEqual(['cost-lose'])
    expect(said({ 'open-lose': 1 })).toEqual(['open-lose'])
    expect(said({ lose: 26, 'open-lose': 1, 'lose-step': 5 })).toEqual(['lose'])
    expect(said({ harm: 26 })).toEqual(['harm'])
    expect(said({ take: -3 })).toEqual(['take'])
    expect(said({ runs: 100 })).toEqual(['runs'])
    expect(said({ runs: 50, spread: 1, start: 5 })).toEqual(['runs'])
    expect(said({ steps: 365 })).toEqual(['steps'])
    expect(said({ lose: 150 })).toEqual(['lose'])
    expect(said({ lose: 30, 'open-lose': 1, 'lose-step': 15 })).toEqual(['lose-step'])
    expect(said({ room: 0 })).toEqual(['room'])
    expect(said({ limit: 0 })).toEqual(['limit'])
    expect(said({ spread: 1, add: 0.5 })).toEqual(['add'])
    expect(said({ spread: 1, rest: 5 })).toEqual(['spread'])
    expect(said({ start: 4 }, { amount: 'foxes', 'the-foxes': 'x' })).toEqual(['the-foxes'])
  })
})
