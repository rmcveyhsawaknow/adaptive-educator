import { describe, expect, it } from 'vitest'
import { LOST, plumbingText } from '../../src/env/equipment/fixtures'
import type { World } from '../../src/env/interaction/world'
import { createWorld } from '../../src/env/rooms/workshop.world'

const material = (id: string, values?: Record<string, number>, equipment = id) => ({
  id,
  name: id.replaceAll('-', ' '),
  equipment,
  values,
})
const at = (bay: string, ...materials: ReturnType<typeof material>[]) => {
  const world = createWorld({ bay, materials })
  world.perform('travel:gear-wall')
  world.perform('wear:safety-glasses')
  world.perform(`travel:${bay}`)
  return world
}
const choose = (world: World, thing: string, ...settings: string[]) =>
  settings.map((setting) => world.perform(`choose.${setting}:${thing}`)).at(-1)!
const use = (world: World, tool: string, on: string) => {
  world.perform(`pick-up:${tool}`)
  const outcome = world.perform(`use:${on}`)
  world.perform(`put-back:${tool}`)
  return outcome
}

describe('the bathroom', () => {
  it('has a drawing with the sizes of the course', () => {
    expect(plumbingText('sink-detail', { 'drain-height': 16 })).toMatch(
      /16 in above the floor.* 21 in above/,
    )
    const world = at('bath-corner', material('plumbing-drawing', { slope: 0.125 }))
    expect(choose(world, 'plumbing-drawing', 'sheet.riser').message).toContain('falls 1/8 in on each foot')
  })

  it('joins plastic pipe only when nothing was left out', () => {
    const pipe = () =>
      at('bath-corner', material('plastic-pipe'), material('pipe-primer'), material('pipe-cement'))
    const joint = (world: World) => world.value('plastic-pipe', 'joint')
    for (const left of ['none', 'primer', 'smooth', 'turn', 'held']) {
      const world = pipe()
      expect(choose(world, 'plastic-pipe', 'turn.quarter-turn')).toMatchObject({ done: false })
      if (left !== 'smooth') choose(world, 'plastic-pipe', 'cut-end.smooth')
      if (left !== 'primer') use(world, 'pipe-primer', 'plastic-pipe')
      expect(joint(world)).toBe('none')
      use(world, 'pipe-cement', 'plastic-pipe')
      expect(joint(world)).toBe('weak')
      if (left !== 'turn') choose(world, 'plastic-pipe', 'turn.quarter-turn')
      if (left !== 'held') choose(world, 'plastic-pipe', 'held.yes')
      expect(joint(world), left).toBe(left === 'none' ? 'sound' : 'weak')
      expect(use(world, 'pipe-primer', 'plastic-pipe')).toMatchObject({ done: false })
      expect(choose(world, 'plastic-pipe', 'piece.new-one').message).toContain('new elbow')
      expect([joint(world), world.value('plastic-pipe', 'held')]).toEqual(['none', 'no'])
    }
  })

  it('asks for the right order with cement', () => {
    const world = at(
      'bath-corner',
      material('plastic-pipe'),
      material('pipe-primer'),
      material('pipe-cement'),
    )
    use(world, 'pipe-primer', 'plastic-pipe')
    expect(choose(world, 'plastic-pipe', 'cut-end.smooth').message).toContain('no primer')
    use(world, 'pipe-primer', 'plastic-pipe')
    use(world, 'pipe-cement', 'plastic-pipe')
    expect(choose(world, 'plastic-pipe', 'held.yes').message).toContain('in stripes')
    expect(choose(world, 'plastic-pipe', 'turn.quarter-turn').message).toContain('has set')
    expect(world.value('plastic-pipe', 'joint')).toBe('weak')
  })

  it('shows a leak under the sink only when a full sink runs out', () => {
    const world = at('bath-corner')
    const of = (property: string) => world.value('wash-basin', property)
    const test = () => {
      choose(world, 'wash-basin', 'stopper.closed', 'supply.on', 'stopper.open')
      const seen = [of('leak'), of('drains')]
      choose(world, 'wash-basin', 'supply.off')
      return seen
    }
    // An open drain shows at once.
    expect(of('leak')).toBe('untested')
    expect(choose(world, 'wash-basin', 'supply.on').message).toContain('straight onto the floor')
    expect(of('leak')).toBe('pours')
    expect(choose(world, 'wash-basin', 'trap.right')).toMatchObject({ done: false })
    choose(world, 'wash-basin', 'supply.off')
    expect(choose(world, 'wash-basin', 'slip-nuts.hand-tight').message).toContain('no trap yet')
    expect(test()).toEqual(['pours', 'onto-the-floor'])
    choose(world, 'wash-basin', 'trap.flat')
    expect(of('leak')).toBe('untested')
    expect(choose(world, 'wash-basin', 'supply.on').message).toContain('too little to show a leak')
    expect(of('leak')).toBe('untested')
    choose(world, 'wash-basin', 'supply.off')
    expect(test()).toEqual(['drips', 'smells'])
    choose(world, 'wash-basin', 'slip-nuts.hand-tight', 'trap.right')
    expect(of('slip-nuts')).toBe('loose')
    choose(world, 'wash-basin', 'slip-nuts.hand-tight')
    expect(test()).toEqual(['none', 'well'])
  })

  it('has a toilet that needs a new ring and even bolts', () => {
    const world = at('bath-corner')
    const state = () => [world.value('toilet', 'rocks'), world.value('toilet', 'leak')]
    expect(state()).toEqual([true, true])
    choose(world, 'toilet', 'bolts.evenly')
    expect(state()).toEqual([false, true])
    // A new ring means lifting the toilet.
    choose(world, 'toilet', 'ring.new')
    expect(state()).toEqual([true, true])
    choose(world, 'toilet', 'bolts.evenly')
    expect(state()).toEqual([false, false])
  })
})

describe('the utility room', () => {
  it('has a water heater that is safe only when cool enough and with an open pipe', () => {
    const world = at('utility-room')
    expect(choose(world, 'water-heater', 'relief-pipe.open-end').message).toContain('Switch the power')
    expect(world.set('water-heater', 'temperature', 120)).toMatchObject({ done: false })
    choose(world, 'water-heater', 'power.off', 'relief-pipe.open-end')
    world.set('water-heater', 'temperature', 125)
    expect(world.value('water-heater', 'safe')).toBe(false)
    expect(world.set('water-heater', 'temperature', 120).message).not.toContain('safe')
    expect(world.value('water-heater', 'safe')).toBe(true)
  })

  it.each([
    [0, 0, 'warm air'],
    [1, 2, 'the draft'],
    [2, 5, 'clicks shut'],
    [3, 6, 'too hot inside'],
  ])('stops the furnace for fault %i at step %i', (fault, stops, seen) => {
    const world = at('utility-room', material('furnace', { fault }))
    const of = (property: string) => world.value('furnace', property)
    expect([of('stops-at'), of('runs')]).toEqual([0, false])
    choose(world, 'furnace', 'call-for-heat.on')
    expect([of('stops-at'), of('runs')]).toEqual([stops, !fault])
    expect(world.set('furnace', 'watch', stops || 6).message).toContain(seen)
    if (stops && stops < 6)
      expect(world.set('furnace', 'watch', stops + 1).message).toContain('does not get that far')
    expect(world.perform('inspect:furnace-filter').message).toContain('behind the closed door')
    // Only a new filter can be put in by the learner.
    expect(choose(world, 'furnace-filter', 'state.new')).toMatchObject({ done: false })
    expect(choose(world, 'furnace', 'door.open')).toMatchObject({ done: false })
    choose(world, 'furnace', 'power.off', 'door.open')
    choose(world, 'furnace-filter', 'state.new')
    expect(choose(world, 'furnace', 'power.on')).toMatchObject({ done: false })
    choose(world, 'furnace', 'door.closed', 'power.on')
    expect(of('runs')).toBe(fault === 0 || fault === 3)
  })

  it('lets nobody work on while the alarm sounds', () => {
    const world = at('utility-room', material('co-alarm', { level: 70 }))
    const of = (property: string) => world.value('co-alarm', property)
    expect([of('alarm'), of('level')]).toEqual(['sounding', 70])
    expect(choose(world, 'furnace', 'power.off').message).toContain('front door')
    expect(world.perform('inspect:co-alarm').message).toContain('70 ppm')
    expect(choose(world, 'front-door', 'place.outside').message).toContain('call 911')
    expect(world.value('front-door', 'outside')).toBe(true)
    expect([of('alarm'), of('level')]).toEqual(['silent', 0])
    expect(world.value('furnace', 'power')).toBe('off')
    expect(choose(world, 'furnace', 'power.on').message).toContain('You are outside')
    choose(world, 'front-door', 'place.inside')
    expect(choose(world, 'furnace', 'power.on')).toMatchObject({ done: true })
  })

  it('stays calm below the level of the alarm', () => {
    const world = at('utility-room', material('co-alarm', { level: 69 }))
    expect(choose(world, 'co-alarm', 'test.pressed').message).toContain('when you pressed')
    expect(world.value('co-alarm', 'alarm')).toBe('silent')
  })

  it('loses less air when the seam is closed for good', () => {
    const world = at('utility-room')
    for (const [seam, lost] of Object.entries(LOST).slice(1)) {
      choose(world, 'duct', `seam.${seam}`)
      expect(world.value('duct', 'air-lost')).toBe(lost)
    }
  })
})
