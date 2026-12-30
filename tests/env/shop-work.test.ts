import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { judge, type Weld } from '../../src/env/equipment/shop-work'
import { describePlace } from '../../src/env/interaction/describe'
import type { World } from '../../src/env/interaction/world'
import { ProcedureSession, type Step } from '../../src/env/procedure/session'
import { createWorld } from '../../src/env/rooms/workshop.world'

const GOOD: Weld = { thickness: 0.125, amperage: 125, speed: 12, angle: 15, stickOut: 0.375, clean: true }

describe('the score of a bead', () => {
  it('is full for a good weld, and the same every time', () => {
    expect(judge(GOOD)).toEqual({
      score: 1,
      width: 0.25,
      message: 'The bead is even, and melted into both plates.',
    })
    expect(judge({ ...GOOD, speed: 20 })).toEqual(judge({ ...GOOD, speed: 20 }))
  })

  it.each([
    [{ amperage: 80 }, /current is too low/],
    [{ amperage: 170 }, /current is too high/],
    [{ speed: 22 }, /too fast/],
    [{ speed: 6 }, /too slowly/],
    [{ angle: 40 }, /leaned too far/],
    [{ angle: 0 }, /Lean the gun slightly/],
    [{ stickOut: 0.875 }, /stuck out too far/],
    [{ stickOut: 0.125 }, /wire was so short/],
    [{ clean: false }, /brush the plates first/],
  ])('names what is wrong with %o', (change, fault) => {
    const bead = judge({ ...GOOD, ...change })
    expect(bead.message).toMatch(fault)
    expect(bead.score).toBeLessThan(0.7)
    expect(bead.score).toBeGreaterThanOrEqual(0)
  })

  it.each([10, 12, 15, 16])(
    'gives the full score at %i inches a minute, as in published procedures',
    (speed) => {
      expect(judge({ ...GOOD, speed })).toMatchObject({
        score: 1,
        message: expect.stringContaining('even'),
      })
    },
  )

  it.each([
    [9, /more speed/],
    [17, /less speed/],
  ])('takes a little off at %i inches a minute', (speed, message) => {
    const bead = judge({ ...GOOD, speed })
    expect(bead.score).toBeLessThan(1)
    expect(bead.message).toMatch(message)
  })

  it('goes by the weakest part, and thicker steel needs more current', () => {
    expect(judge({ ...GOOD, speed: 19, clean: false }).score).toBe(0.5)
    expect(judge({ ...GOOD, thickness: 0.1875 }).message).toMatch(/too low/)
    expect(judge({ ...GOOD, thickness: 0.1875, amperage: 190 }).score).toBe(1)
  })

  it('gets wider with more heat', () => {
    const widths = [20, 12, 6].map((speed) => judge({ ...GOOD, speed }).width)
    expect(widths).toEqual([...widths].sort((a, b) => a - b))
  })
})

const pickUse = (world: World, tool: string, action: string) => {
  if (world.held !== tool) world.perform(`pick-up:${tool}`)
  return world.perform(action)
}

describe('welding', () => {
  it('shows the settings of the gun and the welder in the bead', () => {
    const world = createWorld({ bay: 'gear-wall' })
    for (const gear of ['safety-glasses', 'welding-helmet', 'welding-jacket', 'welding-gloves'])
      world.perform(`wear:${gear}`)
    world.perform('travel:welding-booth')
    world.perform('switch.on:welder')
    expect(pickUse(world, 'welding-gun', 'use:steel-plate').message).toMatch(/Look at the bead/)
    expect(world.value('steel-plate', 'bead-score')).toBeLessThan(0.5)

    pickUse(world, 'wire-brush', 'use:steel-plate')
    world.perform('pick-up:welding-gun')
    world.set('welder', 'amperage', 125)
    world.set('welding-gun', 'travel-speed', 12)
    world.set('welding-gun', 'travel-angle', 15)
    expect(world.set('welding-gun', 'stick-out', 0.375).message).toBe('Wire stick-out: 3/8 in.')
    expect(world.perform('use:steel-plate').message).toMatch(/scores 100 out of 100/)
    expect(world.value('steel-plate', 'bead-score')).toBe(1)
  })
})

describe('woodworking', () => {
  const boards = (lengths: number[]) =>
    lengths.map((length, i) => ({
      id: `b${i}`,
      name: `Board ${i}`,
      equipment: 'pine-board',
      values: { length },
    }))
  const tools = [
    'tape-measure',
    'pencil',
    'hand-saw',
    'hammer',
    'combination-square',
    'box-base',
    'safety-glasses',
  ]
  const shop = (lengths: number[]) => {
    const world = createWorld({
      bay: 'woodworking-bench',
      materials: [...boards(lengths), ...tools.map((id) => ({ id, name: id, equipment: id }))],
    })
    world.perform('travel:gear-wall')
    world.perform('wear:safety-glasses')
    world.perform('travel:woodworking-bench')
    return world
  }

  it('measures a board, and cuts it at the line and only in the vise', () => {
    const world = shop([10.25])
    expect(pickUse(world, 'tape-measure', 'measure:b0').readings).toMatchObject([
      { property: 'length', value: 10.25, text: '10 1/4 in' },
    ])
    world.set('b0', 'mark-at', 12)
    expect(pickUse(world, 'pencil', 'mark:b0').message).toMatch(/only 10 1\/4 in long/)
    world.set('b0', 'mark-at', 7.4375)
    expect(world.perform('mark:b0').message).toMatch(/7 7\/16 in from the left end/)
    expect(pickUse(world, 'hand-saw', 'use:b0')).toMatchObject({ done: false, unsafe: true })
    world.perform('pick-up:b0')
    world.perform('receive:vise')
    expect(pickUse(world, 'hand-saw', 'use:b0').message).toMatch(/now 7 7\/16 in long/)
    expect(world.value('b0', 'length')).toBe(7.4375)
    // The line is gone, so there is nothing to follow.
    expect(world.perform('use:b0')).toMatchObject({ done: false })
  })

  it('gives a new board after a wrong cut', () => {
    const world = shop([10.25])
    world.perform('pick-up:b0')
    world.perform('receive:vise')
    world.set('b0', 'mark-at', 5)
    pickUse(world, 'pencil', 'mark:b0')
    expect(pickUse(world, 'hand-saw', 'use:b0').message).toContain('now 5 in long')
    expect(world.perform('choose.piece.new-one:b0').message).toContain('new board')
    const of = (property: string) => world.value('b0', property)
    expect([of('length'), of('marked'), of('piece')]).toEqual([10.25, false, 'this-one'])
  })

  it('keeps the boards of a box', () => {
    const world = shop([20, 10, 20, 10])
    for (let i = 0; i < 4; i++) {
      world.perform(`pick-up:b${i}`)
      world.perform('receive:box-base')
      expect(world.perform(`choose.piece.new-one:b${i}`).message).toContain('Take it off')
    }
    pickUse(world, 'hammer', 'use:box-base')
    expect(world.perform('choose.piece.new-one:b0')).toMatchObject({ done: false })
    expect(world.value('b0', 'length')).toBe(20)
  })

  it('joins two boards only when one is held, and lets a crooked joint be put right', () => {
    const materials = [
      { id: 'end', name: 'End', equipment: 'pine-board' },
      { id: 'side', name: 'Side', equipment: 'pine-board', values: { 'joint-angle': 87 } },
      { id: 'square', name: 'Square', equipment: 'combination-square' },
      { id: 'hammer', name: 'Hammer', equipment: 'hammer' },
    ]
    const world = createWorld({ bay: 'woodworking-bench', materials })
    world.perform('travel:gear-wall')
    world.perform('wear:safety-glasses')
    world.perform('travel:woodworking-bench')
    const corner = () => pickUse(world, 'square', 'measure:side')
    expect(corner().message).toContain('The end of this board is square')
    expect(pickUse(world, 'hammer', 'use:side')).toMatchObject({ done: false })
    world.perform('put-back:hammer')
    world.perform('pick-up:end')
    world.perform('receive:vise')
    expect(pickUse(world, 'hammer', 'use:side').message).toContain('nails are in the side')
    expect(world.value('end', 'nailed')).toBe(true)
    expect(corner().message).toContain('The corner is 87°')
    pickUse(world, 'hammer', 'use:side')
    expect(corner().message).toContain('The corner is square')
    expect(pickUse(world, 'hammer', 'use:side').message).toContain('in already')
    for (const board of ['side', 'end'])
      expect(world.perform(`choose.piece.new-one:${board}`)).toMatchObject({ done: false })
  })

  it('has boards whose corner is off', () => {
    const materials = [
      { id: 'good', name: 'Good', equipment: 'pine-board' },
      { id: 'off', name: 'Off', equipment: 'pine-board', values: { angle: 88 } },
      { id: 'square', name: 'Square', equipment: 'combination-square' },
    ]
    const world = createWorld({ bay: 'woodworking-bench', materials })
    expect(pickUse(world, 'square', 'measure:good').readings).toMatchObject([{ value: 90 }])
    const { message, readings } = world.perform('measure:off')
    expect(message).toContain('The end of this board is 88°, not 90°. It is not square.')
    expect(readings).toMatchObject([{ property: 'angle', value: 88 }])
  })

  it('builds a box whose corners show if the sides match', () => {
    const build = (lengths: number[]) => {
      const world = shop(lengths)
      lengths.forEach((_, i) => {
        if (i === 3) expect(pickUse(world, 'hammer', 'use:box-base').message).toMatch(/Put 4 boards/)
        world.perform(`pick-up:b${i}`)
        world.perform('receive:box-base')
      })
      const angle = pickUse(world, 'combination-square', 'measure:box-base').readings?.[0].value
      return { world, angle }
    }
    expect(build([6, 12, 12, 6]).angle).toBe(90)
    const crooked = build([6, 12, 11.5, 6])
    expect(crooked.angle).toBeCloseTo(85.2, 1)
    expect(crooked.world.perform('measure:b0')).toMatchObject({
      done: false,
      message: expect.stringMatching(/side of the box now/),
    })

    const { world } = build([6, 6, 6, 6])
    pickUse(world, 'hammer', 'use:box-base')
    expect(world.value('box-base', 'nailed')).toBe(true)
    world.perform('pick-up:b0')
    expect(world.value('box-base', 'nailed')).toBe(false)
  })
})

describe('in a lab', () => {
  const material = (id: string, equipment = id, quantity = 1) => ({ id, name: id, equipment, quantity })
  const follow = (world: World, materials: ReturnType<typeof material>[], steps: Step[]) => {
    const session = new ProcedureSession({
      procedure: {
        goal: 'G',
        materials,
        hazards: [],
        stages: [{ id: 's', title: 'S', ordered: true, steps }],
      },
      place: { type: 'lab', course: 'c', activity: 'l' },
      skills: [],
      difficulty: 0,
      rubric: { weights: { accuracy: 1, order: 0, safety: 0, time: 0 }, passScore: 0.7 },
      guidance: 'guided',
    })
    session.attach(world)
    session.begin()
    return session
  }
  const range = (property: string, min: number, max = min) =>
    ({ type: 'range', property, min, max, unit: 'in' }) as const

  it('cuts two boards to the same length, without pressing Check', () => {
    const materials = [material('board', 'pine-board', 2), material('pencil'), material('hand-saw')]
    const world = createWorld({ bay: 'woodworking-bench', materials })
    world.perform('travel:gear-wall')
    world.perform('wear:safety-glasses')
    world.perform('travel:woodworking-bench')
    const cut = (n: number): Step[] => [
      { id: `set-${n}`, instruction: 'Set.', action: 'set', target: 'board', check: range('mark-at', 7) },
      {
        id: `mark-${n}`,
        instruction: 'Mark.',
        action: 'mark',
        target: 'board',
        with: 'pencil',
        check: range('mark-at', 7),
      },
      {
        id: `cut-${n}`,
        instruction: 'Cut.',
        action: 'use',
        target: 'board',
        with: 'hand-saw',
        check: range('length', 7),
      },
    ]
    const session = follow(world, materials, [...cut(1), ...cut(2)])
    for (const [i, id] of ['board', 'board-2'].entries()) {
      world.perform(`pick-up:${id}`)
      world.perform('receive:vise')
      world.set(id, 'mark-at', 7)
      expect(pickUse(world, 'pencil', `mark:${id}`).done).toBe(true)
      expect(session.step?.id).toBe(`cut-${i + 1}`)
      pickUse(world, 'hand-saw', `use:${id}`)
      world.perform(`pick-up:${id}`)
      world.perform(`put-back:${id}`)
    }
    expect(session.result).toMatchObject({ accuracy: 1, passed: true })
  })

  it('tells the learner when a first bead is not right', () => {
    const world = createWorld({ bay: 'gear-wall' })
    for (const gear of ['welding-helmet', 'welding-jacket', 'welding-gloves']) world.perform(`wear:${gear}`)
    world.perform('travel:welding-booth')
    world.perform('switch.on:welder')
    world.perform('pick-up:welding-gun')
    const materials = [material('steel-plate'), material('welding-gun')]
    const weld = (check: Step['check']): Step => ({
      id: 'weld',
      instruction: 'Weld.',
      action: 'use',
      target: 'steel-plate',
      with: 'welding-gun',
      check,
    })
    for (const check of [range('bead-width', 0.24, 0.3), range('bead-score', 0.7, 1)]) {
      const session = follow(world, materials, [weld(check)])
      world.perform('use:steel-plate')
      expect(session.feedback?.kind).toBe('miss')
      session.leave()
    }
  })
})

describe('a board that the learner reads', () => {
  const board = (length: number) =>
    createWorld({
      bay: 'woodworking-bench',
      materials: [
        { id: 'board', name: 'Board', equipment: 'pine-board', values: { length, 'read-it': 1 } },
        { id: 'tape', name: 'Tape measure', equipment: 'tape-measure' },
        { id: 'saw', name: 'Saw', equipment: 'hand-saw' },
      ],
    })

  it.each([
    [4.9375, '7 small lines past the half-inch line after the 4.'],
    [9, 'exactly at the long line with the 9.'],
    [4.75, '4 small lines past the half-inch line after the 4.'],
    [4.5, 'exactly at the half-inch line after the 4.'],
    [2.0625, '1 small line past the long line with the 2.'],
    [0.25, '4 small lines past the start of the tape.'],
  ])('shows where a board of %d inches ends, and never its length', (length, words) => {
    const world = board(length)
    const { message, readings } = pickUse(world, 'tape', 'measure:board')
    expect(message).toContain(words)
    expect(readings).toBeUndefined()
    expect(world.noteOf('board')).not.toContain('in long')
  })

  it('takes a reading only when the tape is on, and keeps it', () => {
    const world = board(4.9375)
    expect(world.set('board', 'reading', 5)).toMatchObject({ done: false })
    pickUse(world, 'tape', 'measure:board')
    expect(world.set('board', 'reading', 4.75)).toMatchObject({ done: true })
    expect(world.value('board', 'reading')).toBe(4.75)

    const reading = (length: number) =>
      board(length)
        .thing('board')
        .controls!.find(({ property }) => property === 'reading')
    expect(reading(4.9375)).toMatchObject({ max: 12, step: 0.0625 })
    expect(reading(12)).toMatchObject({ max: 24 })
  })
})

it('says what the work has changed, for learners who cannot see it', () => {
  const world = createWorld({ bay: 'woodworking-bench' })
  expect(world.perform('inspect:pine-board').message).not.toMatch(/Now/)
  pickUse(world, 'tape-measure', 'measure:pine-board')
  world.set('pine-board', 'mark-at', 3.5)
  pickUse(world, 'pencil', 'mark:pine-board')
  expect(world.perform('inspect:pine-board').message).toMatch(
    /Now: 24 in long, a pencil line at 3 1\/2 in\.$/,
  )
  world.perform('travel:welding-booth')
  expect(describePlace(world)).toContain('steel plates (rusty along the edges)')
})

it('has every property a lab can check in the guide', () => {
  const guide = readFileSync('docs/environments/workshop.md', 'utf8')
  for (const property of [
    'length',
    'reading',
    'mark-at',
    'marked',
    'nailed',
    'angle',
    'thickness',
    'clean',
    'travel-speed',
    'travel-angle',
    'stick-out',
    'bead-score',
    'bead-width',
  ])
    expect(guide).toContain(`\`${property}\``)
})
