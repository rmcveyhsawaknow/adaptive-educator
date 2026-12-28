import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildBoard } from '../../src/env/equipment/board-models'
import { LINKS, NETWORK, route } from '../../src/env/equipment/network'
import { boardOf, layout, PROGRAM, run, squaresOf, type Block } from '../../src/env/equipment/program'
import { stateOf } from '../../src/env/interaction/describe'
import type { World } from '../../src/env/interaction/world'
import { createWorld } from '../../src/env/rooms/study-nook.world'

const blocks = (...list: (string | [string, number])[]): Block[] =>
  list.map((one) => {
    const [kind, amount] = typeof one === 'string' ? [one, 0] : one
    return { kind: `block-${kind}` as Block['kind'], amount }
  })
const material = (equipment: string, values?: Record<string, number>, quantity = 1, id = equipment) => ({
  id,
  name: id,
  equipment,
  quantity,
  values,
})

describe('a program', () => {
  const grid = boardOf({ 'goal-column': 3, 'goal-row': 3, 'gem-1-column': 1, 'gem-1-row': 3 })
  const end = (...list: Parameters<typeof blocks>) => {
    const { trace, ...rest } = run(grid, blocks(...list))
    return { ...rest, ...trace.at(-1)! }
  }

  it('moves and turns the robot', () => {
    expect(end('forward', 'right', 'forward', 'forward')).toMatchObject({
      square: [3, 2],
      way: 1,
      end: 'done',
    })
    expect(end('left', 'forward')).toMatchObject({ square: [1, 1], way: 3, end: 'crashed' })
  })

  it('repeats, also inside a repeat', () => {
    // Around a square and back to the start
    const around = ['repeat', 'forward', 'end', 'right'].map((kind) =>
      kind === 'repeat' ? (['repeat', 3] as [string, number]) : kind,
    )
    const { trace } = run(grid, blocks(['repeat', 4], ...around, 'end'))
    expect(trace.at(-1)).toMatchObject({ square: [1, 1], way: 0 })
    expect(squaresOf({ trace, number: 0, end: 'done', taken: [] })).toHaveLength(13)
  })

  it('chooses by what is there', () => {
    const choice = ['if-gem', 'pick-up', 'else', 'forward', 'end']
    expect(end(...choice)).toMatchObject({ square: [1, 2], gems: 0 })
    expect(end(['repeat', 3], ...choice, 'end')).toMatchObject({ square: [1, 3], gems: 1 })
    expect(end('left', 'if-wall', 'right', 'end', 'forward')).toMatchObject({ square: [1, 2], end: 'done' })
  })

  it('remembers a number', () => {
    // 1, 2 and 3 squares: a path that grows
    const grow = blocks(
      ['set-number', 1],
      ['repeat', 2],
      'repeat-number',
      'forward',
      'end',
      'right',
      ['add-number', 1],
      'end',
    )
    expect(run(grid, grow)).toMatchObject({ number: 3, end: 'done' })
    expect(run(grid, grow).trace.at(-1)!.square).toEqual([3, 2])
    expect(end('repeat-number', 'forward', 'end')).toMatchObject({ square: [1, 1] })
  })

  it('stops a program that never ends', () => {
    expect(end('repeat-until-goal', 'end').end).toBe('too-long')
    expect(end('repeat-until-goal', 'right', 'end').end).toBe('too-long')
    // Many steps are fine.
    const long = [['repeat', 9], ['repeat', 9], ['repeat', 4], 'right', 'end', 'end', 'end'] as const
    expect(
      end(...long.map((one) => (typeof one === 'string' ? one : ([...one] as [string, number])))).end,
    ).toBe('done')
    const steps = blocks('repeat-until-goal', 'forward', 'right', 'forward', 'left', 'end')
    expect(run(grid, steps)).toMatchObject({ end: 'done' })
  })

  it('says what is missing', () => {
    expect(layout(blocks(['repeat', 2], 'forward')).problem).toContain('Block 1 opens a part')
    expect(layout(blocks('forward', 'end')).problem).toContain('Block 2 is an end')
    expect(layout(blocks(['repeat', 2], 'else', 'end')).problem).toContain('needs an open if block')
    expect(layout(blocks('if-gem', ['repeat', 2], 'else', 'end')).problem).toContain(
      'block 2 needs its end',
    )
    expect(layout(blocks('if-gem', 'else', 'else', 'end')).problem).toContain(
      'a second or else for block 1',
    )
    expect(layout(blocks('if-wall', 'right', 'else', 'forward', 'end'))).toMatchObject({
      depth: [0, 1, 0, 1, 0],
      problem: undefined,
    })
  })

  it('keeps walls, gems and the goal inside the grid', () => {
    const odd = boardOf({
      columns: 20,
      'wall-1-column': 1,
      'wall-1-row': 1,
      'gem-1-column': 9,
      'gem-1-row': 1,
    })
    expect(odd).toMatchObject({ columns: 8, walls: [], gems: [], goal: undefined })
    // A gem can lie on the start, and a wall never covers the goal.
    const tight = { 'gem-1-column': 1, 'gem-1-row': 1, 'goal-column': 2, 'goal-row': 2 }
    expect(boardOf({ ...tight, 'wall-1-column': 2, 'wall-1-row': 2 })).toMatchObject({
      walls: [],
      gems: [[1, 1]],
    })
  })
})

describe('the program board', () => {
  const lab = () =>
    createWorld({
      materials: [
        material('program-board', { 'goal-column': 2, 'goal-row': 3 }),
        material('block-forward', undefined, 3, 'go'),
        material('block-right', undefined, 1, 'right'),
        material('block-repeat', undefined, 1, 'repeat'),
        material('block-end', undefined, 1, 'end'),
      ],
    })
  const place = (world: World, ...ids: string[]) => {
    for (const id of ids) {
      world.perform(`pick-up:${id}`)
      world.perform('receive:program-board')
    }
  }
  const start = (world: World) => world.perform('switch.on:program-board')
  const read = (world: World, ...properties: string[]) =>
    properties.map((property) => world.value('program-board', property))

  it('runs what is on it, and says where the robot went', () => {
    const world = lab()
    expect(start(world).message).toContain('no blocks in the program yet')
    expect(read(world, 'on')).toEqual([false])
    place(world, 'go', 'go-2', 'right', 'go-3')
    expect(read(world, 'program')).toEqual(['forward-forward-right-forward'])
    expect(read(world, 'blocks', 'square', 'at-goal')).toEqual([4, 'a1', false])
    expect(start(world).message).toContain(
      'through A1, A2, A3, B3, and it ends on B3, facing right. That is the goal.',
    )
    expect(read(world, 'square', 'path', 'at-goal', 'goal-blocks')).toEqual(['b3', 'a1-a2-a3-b3', true, 4])
  })

  it('goes back to the start when the program changes', () => {
    const world = lab()
    place(world, 'go', 'go-2', 'right', 'go-3')
    start(world)
    // The turn comes first now.
    const { message } = world.set('right', 'position', 1)
    expect(message).toContain(
      'The robot is back at the start. The program is now: turn right, forward, forward, forward.',
    )
    expect(read(world, 'on', 'square')).toEqual([false, 'a1'])
    start(world)
    expect(read(world, 'square', 'at-goal')).toEqual(['d1', false])
  })

  it('keeps the order when a block is taken out, and puts a new one at the end', () => {
    const world = lab()
    place(world, 'go', 'right', 'go-2')
    world.perform('pick-up:right')
    expect(['go', 'go-2'].map((id) => world.value(id, 'position'))).toEqual([1, 2])
    world.perform('receive:program-board')
    expect(world.value('right', 'position')).toBe(3)
    expect(world.set('right', 'position', 4).message).toContain('forward, forward, turn right')
    // Further than the end is the end.
    expect(world.set('go', 'position', 16).done).toBe(true)
    expect(read(world, 'program')).toEqual(['forward-right-forward'])
    expect(stateOf(world, world.thing('program-board')).join()).toContain(
      'holding the go 2, right and go 1',
    )
    // A block beside the board has no place in the program.
    expect(() => world.set('repeat', 'position', 2)).toThrow()
    expect(stateOf(world, world.thing('repeat')).join()).toBe('number of times 2')
  })

  it('does not start a program with an open part', () => {
    const world = lab()
    place(world, 'repeat', 'go')
    expect(start(world).message).toContain('The robot does not start. Block 1 opens a part')
    expect(read(world, 'on')).toEqual([false])
    place(world, 'end')
    expect(start(world).done).toBe(true)
    expect(read(world, 'square', 'blocks')).toEqual(['a3', 3])
    world.set('repeat', 'amount', 4)
    expect(read(world, 'on')).toEqual([false])
  })

  it('is drawn without a browser, and shows each block where it is done', () => {
    const world = lab()
    const model = buildBoard(world, 'program-board', 'program-board')
    place(world, 'go', 'right')
    world.set('right', 'position', 1)
    const still = { delta: 0.1, reducedMotion: true }
    model.update(still)
    const height = (id: string) => {
      const at = world.placeOf(id)
      return at.at === 'on' ? model.slots![at.slot]!.position.z : NaN
    }
    expect(height('right')).toBeLessThan(height('go'))
    start(world)
    model.update(still)
    for (const equipment of [...Object.keys(PROGRAM), ...Object.keys(NETWORK)]) {
      const one = createWorld({ materials: [material(equipment)] })
      expect(() => buildBoard(one, equipment, equipment).update(still), equipment).not.toThrow()
    }
  })
})

describe('the network board', () => {
  const all = () => true
  it('takes the quickest way that is left', () => {
    expect(route('phone', 'library', all)).toEqual({
      path: ['phone', 'home', 'north', 'east', 'library'],
      time: 32,
    })
    const without = (...cut: string[]) => route('phone', 'library', (cable) => !cut.includes(cable))
    expect(without('north-east')?.path).toEqual(['phone', 'home', 'south', 'east', 'library'])
    expect(without('home-south', 'north-east')?.path).toEqual([
      'phone',
      'home',
      'north',
      'south',
      'east',
      'library',
    ])
    expect(without('home-north', 'home-south')).toBeUndefined()
    expect(route('phone', 'library', all, { 'time-home-north': 40 })?.path).toContain('south')
  })

  it('follows a message, and tells who could read it', () => {
    const world = createWorld({ materials: [material('network-board')] })
    const read = (...properties: string[]) =>
      properties.map((property) => world.value('network-board', property))
    expect(read('at', 'cables', 'time', 'arrives', 'can-read')).toEqual(['phone', 4, 32, false, 0])
    expect(world.set('network-board', 'hop', 2).message).toContain(
      'it is on the north router, and goes to the east router next, the home router and the north router could read all of it',
    )
    expect(read('can-read')).toEqual([2])
    expect(world.perform('choose.lock.locked:network-board').message).toContain('only who it is for')
    expect(read('can-read')).toEqual([0])
    world.set('network-board', 'hop', 5)
    expect(read('at', 'arrives')).toEqual(['library', true])
    expect(read('hop')).toEqual([4])
    world.perform('choose.home-north.cut:network-board')
    world.perform('choose.home-south.cut:network-board')
    expect(read('at', 'arrives', 'path')).toEqual(['phone', false, 'none'])
    world.perform('choose.home-north.whole:network-board')
    expect(read('at', 'hop')).toEqual(['phone', 0])
  })

  it('is in the guide, with every block and cable', () => {
    const guide = readFileSync('docs/environments/labs.md', 'utf8')
    const cables = LINKS.flatMap(({ cable }) => cable ?? [])
    for (const id of [...Object.keys(PROGRAM), ...Object.keys(NETWORK), ...cables])
      expect(guide).toContain(`\`${id}\``)
  })
})
