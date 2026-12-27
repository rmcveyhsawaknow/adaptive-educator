import { describe, expect, it } from 'vitest'
import { describePlace, stateOf } from '../../src/env/interaction/describe'
import { World } from '../../src/env/interaction/world'

const createWorld = () =>
  new World({
    stations: [{ id: 'bench', name: 'workbench' }],
    things: [
      { id: 'saw', name: 'saw', station: 'bench', about: 'Cuts wood.', movable: true },
      { id: 'tray', name: 'tray', station: 'bench', about: 'Holds tools.', holds: { action: 'place' } },
      {
        id: 'welder',
        name: 'welder',
        station: 'bench',
        about: 'Joins metal.',
        controls: [
          { type: 'switch', property: 'power', on: false },
          { type: 'switch', property: 'gas', name: 'gas valve', on: true },
          {
            type: 'number',
            property: 'amps',
            name: 'current',
            min: 0,
            max: 200,
            step: 5,
            value: 90,
            unit: 'A',
          },
        ],
      },
    ],
  })

describe('describePlace', () => {
  it('names the place, what is here and how it is set', () => {
    expect(describePlace(createWorld())).toBe(
      'You are at the workbench. Here: saw, tray, welder (off, gas valve on, current 90 A).',
    )
  })

  it('follows the learner as things move', () => {
    const world = createWorld()
    world.perform('pick-up:saw')
    expect(describePlace(world)).toContain('You are holding the saw. Here: tray, welder')
    world.perform('receive:tray')
    expect(stateOf(world, world.thing('tray'))).toEqual(['holding the saw'])
  })

  it('leaves out what is hidden', () => {
    const world = createWorld()
    world.perform('pick-up:saw')
    world.perform('receive:tray')
    world.setHidden('saw', true)
    expect(describePlace(world)).not.toContain('saw')
  })

  it('names the option that is chosen', () => {
    const world = new World({
      stations: [{ id: 'desk', name: 'desk' }],
      things: [
        {
          id: 'window',
          name: 'window',
          station: 'desk',
          about: 'It looks out over the garden.',
          controls: [
            {
              type: 'choice',
              property: 'time',
              name: 'time of day',
              options: [
                { value: 'day', label: 'morning' },
                { value: 'night', label: 'night' },
              ],
              value: 'day',
            },
          ],
        },
      ],
    })
    expect(describePlace(world)).toContain('window (time of day morning)')
  })
})
