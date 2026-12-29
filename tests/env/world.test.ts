import { describe, expect, it, vi } from 'vitest'
import { World, type Outcome } from '../../src/env/interaction/world'

function bench() {
  return new World({
    stations: [
      { id: 'bench', name: 'workbench' },
      { id: 'panel', name: 'panel' },
    ],
    things: [
      { id: 'screwdriver', name: 'screwdriver', station: 'bench', about: 'A flat tip.', movable: true },
      { id: 'pliers', name: 'pliers', station: 'bench', about: 'Grips wire.', movable: true },
      { id: 'glasses', name: 'safety glasses', station: 'bench', about: 'Eye protection.', wearable: true },
      {
        id: 'tray',
        name: 'tray',
        station: 'bench',
        about: 'Holds one tool.',
        movable: true,
        holds: { action: 'place' },
      },
      {
        id: 'outlet',
        name: 'outlet',
        station: 'panel',
        about: 'A wall outlet.',
        accepts: [{ with: 'screwdriver', action: 'use', label: 'Tighten the outlet screw' }],
      },
      { id: 'wire', name: 'wire', station: 'panel', about: 'Copper.', movable: true },
      {
        id: 'terminal',
        name: 'terminal',
        station: 'panel',
        about: 'Brass.',
        holds: { action: 'connect', only: ['wire'] },
      },
      {
        id: 'supply',
        name: 'power supply',
        station: 'panel',
        about: 'Bench supply.',
        controls: [
          { type: 'switch', property: 'power', on: false },
          {
            type: 'number',
            property: 'voltage',
            name: 'voltage',
            min: 0,
            max: 12,
            step: 0.1,
            value: 0,
            unit: 'V',
          },
        ],
      },
    ],
  })
}

const ids = (world: World) => world.actions.map(({ id }) => id)

describe('World', () => {
  it('uses a held tool on a target at another station', () => {
    const world = bench()
    const outcomes: (Outcome | null)[] = []
    world.subscribe((outcome) => outcomes.push(outcome))
    world.perform('pick-up:screwdriver')
    expect(world.held).toBe('screwdriver')
    world.perform('travel:panel')
    expect(world.actionsFor('outlet')[0].label).toBe('Tighten the outlet screw')
    world.perform('use:outlet')
    expect(outcomes.map((outcome) => outcome?.deed)).toEqual([
      { action: 'pick-up', target: 'screwdriver' },
      { action: 'travel', target: 'panel' },
      { action: 'use', target: 'outlet', with: 'screwdriver' },
    ])
  })

  it('offers only what is possible from here', () => {
    const world = bench()
    expect(ids(world)).not.toContain('inspect:outlet')
    expect(ids(world)).toContain('travel:panel')
    expect(() => world.perform('use:outlet')).toThrow('not possible now')
    world.perform('travel:panel')
    expect(ids(world)).not.toContain('use:outlet') // nothing in hand
  })

  it('puts the held thing back when another is picked up', () => {
    const world = bench()
    const deeds: unknown[] = []
    world.subscribe((outcome) => deeds.push(outcome?.deed))
    world.perform('pick-up:screwdriver')
    const { message } = world.perform('pick-up:pliers')
    expect(message).toBe('You are holding the pliers. The screwdriver is back in its place.')
    expect([world.held, world.stationOf('screwdriver')]).toEqual(['pliers', 'bench'])
    expect(deeds).toEqual([
      { action: 'pick-up', target: 'screwdriver' },
      { action: 'place', target: 'screwdriver' },
      { action: 'pick-up', target: 'pliers' },
    ])
  })

  it('places things, limits how many fit, and moves them with their holder', () => {
    const world = bench()
    world.perform('pick-up:pliers')
    world.perform('receive:tray')
    world.perform('pick-up:screwdriver')
    expect(ids(world)).not.toContain('receive:tray')
    world.perform('pick-up:tray')
    expect(world.stationOf('pliers')).toBeNull()
    expect(ids(world)).not.toContain('receive:pliers')
    world.perform('put-back:tray')
    expect(world.stationOf('pliers')).toBe('bench')
  })

  it('puts a thing back home and not onto what it was taken from, so that is free again', () => {
    const world = bench()
    world.perform('pick-up:pliers')
    world.perform('receive:tray')
    world.perform('pick-up:pliers')
    world.perform('put-back:pliers')
    expect(world.placeOf('pliers')).toEqual({ at: 'home' })
  })

  it('never connects a wire again without saying so', () => {
    const world = bench()
    world.perform('travel:panel')
    world.perform('pick-up:wire')
    const { deed } = world.perform('receive:terminal')
    expect(deed).toEqual({ action: 'connect', target: 'wire', to: 'terminal' })
    expect(ids(world)).not.toContain('pick-up:wire')
    world.perform('disconnect:wire')
    world.perform('put-back:wire')
    expect(world.placeOf('wire')).toEqual({ at: 'home' })
  })

  it('keeps each placed thing in its slot when a neighbor comes or goes', () => {
    const thing = { station: 'a', about: '', movable: true }
    const world = new World({
      stations: [{ id: 'a', name: 'a' }],
      things: [
        { ...thing, id: 'x', name: 'x' },
        { ...thing, id: 'y', name: 'y' },
        { ...thing, id: 'rack', name: 'rack', movable: false, holds: { action: 'place', capacity: 2 } },
      ],
    })
    for (const id of ['y', 'x']) {
      world.perform(`pick-up:${id}`)
      world.perform('receive:rack')
    }
    expect(world.placeOf('y')).toMatchObject({ slot: 0 })
    expect(world.placeOf('x')).toMatchObject({ slot: 1 })
    world.perform('pick-up:y')
    expect(world.placeOf('x')).toMatchObject({ slot: 1 })
  })

  it('empties the hand when the held thing is used up', () => {
    const world = bench()
    world.perform('pick-up:screwdriver')
    world.setHidden('screwdriver', true)
    expect(world.held).toBeNull()
    world.perform('travel:panel')
    expect(ids(world)).not.toContain('use:outlet')
  })

  it('operates switches and number controls within their range', () => {
    const world = bench()
    world.perform('travel:panel')
    expect(world.perform('switch.power:supply').message).toBe('The power supply is on.')
    expect(world.value('supply', 'power')).toBe(true)
    expect(ids(world)).not.toContain('lower.voltage:supply')
    for (let i = 0; i < 3; i++) world.perform('raise.voltage:supply')
    expect(world.value('supply', 'voltage')).toBe(0.3)
    expect(world.set('supply', 'voltage', 99).message).toBe('Voltage: 12 V.')
    expect(ids(world)).not.toContain('raise.voltage:supply')
  })

  it('lets a guard refuse without changing anything, and explains why', () => {
    const world = bench()
    const listener = vi.fn()
    world.subscribe(listener)
    const remove = world.addGuard(({ action, target }) =>
      action === 'pick-up' && target === 'pliers' && world.placeOf('glasses').at !== 'worn'
        ? 'Put on the safety glasses first. Cut wire can fly.'
        : null,
    )
    expect(world.perform('pick-up:pliers')).toMatchObject({
      done: false,
      message: expect.stringContaining('fly'),
    })
    expect(world.held).toBeNull()
    expect(listener).toHaveBeenCalledOnce()
    world.perform('wear:glasses')
    expect(world.perform('pick-up:pliers').done).toBe(true)
    world.perform('take-off:glasses')
    remove()
    expect(world.perform('put-back:pliers').done).toBe(true)
  })

  it('drops the focus from things that go out of reach or are hidden', () => {
    const world = bench()
    world.setFocus('pliers')
    world.perform('travel:panel')
    expect(world.focus).toBeNull()
    world.setFocus('outlet')
    world.setHidden('outlet', true)
    expect(world.focus).toBeNull()
    expect(ids(world)).not.toContain('inspect:outlet')
  })

  it('names each switch of a thing that has several', () => {
    const station = { id: 'a', name: 'a' }
    const thing = { id: 'x', name: 'supply', station: 'a', about: '' }
    const control = (property: string, name?: string) => ({
      type: 'switch' as const,
      property,
      name,
      on: false,
    })
    const twoOf = (controls: ReturnType<typeof control>[]) =>
      new World({ stations: [station], things: [{ ...thing, controls }] })
    expect(() => twoOf([control('power'), control('output')])).toThrow('without a name')
    const world = twoOf([control('power'), control('output', 'supply output')])
    expect(world.perform('switch.output:x').message).toBe('The supply output is on.')
  })

  it('offers the other positions of a choice', () => {
    const options = ['day', 'evening', 'night'].map((value) => ({ value, label: value }))
    const world = new World({
      stations: [{ id: 'a', name: 'a' }],
      things: [
        {
          id: 'window',
          name: 'window',
          station: 'a',
          about: '',
          controls: [{ type: 'choice', property: 'time', name: 'time of day', options, value: 'day' }],
        },
      ],
    })
    expect(ids(world)).toEqual(['choose.time.evening:window', 'choose.time.night:window', 'inspect:window'])
    const visited = options.map(() => world.perform(ids(world)[0]).deed.value)
    expect(visited).toEqual(['evening', 'night', 'day'])
    const { message, deed } = world.perform('choose.time.night:window')
    expect(message).toBe('Time of day: night.')
    expect(deed).toEqual({ action: 'set', target: 'window', property: 'time', value: 'night' })
    expect(world.value('window', 'time')).toBe('night')
  })

  it('starts at the station asked for, or at the first', () => {
    const stations = ['a', 'b'].map((id) => ({ id, name: id }))
    expect(new World({ stations, things: [], start: 'b' }).station).toBe('b')
    expect(new World({ stations, things: [], start: 'x' }).station).toBe('a')
  })

  it('rejects a broken definition', () => {
    const station = { id: 'a', name: 'a' }
    const thing = { id: 'x', name: 'x', station: 'b', about: '' }
    expect(() => new World({ stations: [station], things: [thing] })).toThrow('unknown station')
    expect(() => new World({ stations: [station], things: [{ ...thing, id: 'a', station: 'a' }] })).toThrow(
      'twice',
    )
    expect(() => new World({ stations: [{ ...station, id: 'a:b' }], things: [] })).toThrow('hyphens')
  })
})
