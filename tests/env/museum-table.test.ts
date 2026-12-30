import { describe, expect, it } from 'vitest'
import { buildBoard, isBoard, loadBoards } from '../../src/env/equipment/board-models'
import { artOf, formOf, MUSEUM_TABLE } from '../../src/env/equipment/museum-table'
import { spotName } from '../../src/env/equipment/order'
import { stateOf } from '../../src/env/interaction/describe'
import type { World } from '../../src/env/interaction/world'
import { FORM_IDS } from '../../src/env/museum/forms'
import { yearName } from '../../src/env/museum/wing'
import { createWorld } from '../../src/env/rooms/museum.world'

const one = (id: string, equipment: string, values?: Record<string, number>, name = id) => ({
  id,
  name,
  equipment,
  quantity: 1,
  values,
})
const put = (world: World, holder: string, ...ids: string[]) =>
  ids.map((id) => {
    world.perform(`pick-up:${id}`)
    return world.perform(`receive:${holder}`)
  })
const read = (world: World, id: string, ...properties: string[]) =>
  properties.map((property) => world.value(id, property))
const still = { delta: 0, reducedMotion: true }

describe('a timeline', () => {
  const lab = (values?: Record<string, number>) =>
    createWorld({
      materials: [
        one('line', 'timeline', values),
        one('tablet', 'museum-tablet', { year: -3100 }),
        one('press', 'event-card', { year: 1450 }, 'The “printing press”'),
        one('globe', 'museum-globe', { year: 1492 }),
        one('someday', 'event-card'),
      ],
    })

  it('knows whether things are in the order of their years, and does not tell', () => {
    const world = lab()
    const [first] = put(world, 'line', 'globe')
    expect(read(world, 'line', 'in-order', 'order')).toEqual([false, 'globe'])
    expect(first!.message).not.toMatch(/1492|wrong|right order/)
    put(world, 'line', 'tablet', 'press')
    expect(read(world, 'line', 'in-order')).toEqual([false])
    expect(world.set('globe', 'position', 3).message).toContain(
      'from left to right: the tablet, “printing press” and the globe',
    )
    expect(read(world, 'line', 'in-order', 'order', 'pieces')).toEqual([true, 'tablet-press-globe', 3])
    world.perform('pick-up:globe')
    expect(read(world, 'line', 'in-order')).toEqual([false]) // not all are there
    world.perform('receive:line')
    // Nobody can say where a thing without a year belongs.
    put(world, 'line', 'someday')
    world.set('someday', 'position', 1)
    expect(read(world, 'line', 'in-order')).toEqual([true])
  })

  it('reads what is on a card in quotation marks, with its capital letter', () => {
    const world = createWorld({
      materials: [
        one('line', 'timeline'),
        one('meet', 'event-card', { year: 1861 }, 'Lincoln meets Grace'),
        one('print', 'event-card', { year: 1450 }, 'Card “The first printed Bibles are ready”'),
      ],
    })
    const [meet, print] = put(world, 'line', 'meet', 'print')
    expect(meet!.message).toContain('The card “Lincoln meets Grace” is on the line.')
    expect(print!.message).toContain('The card “The first printed Bibles are ready” is on the line.')
    expect(print!.message).toContain('“Lincoln meets Grace” and “The first printed Bibles are ready”.')
  })

  it('shows dates only when a lab allows it and the learner asks', () => {
    expect(lab().thing('line').controls).toEqual([])
    const world = lab({ dates: 1 })
    put(world, 'line', 'tablet', 'press')
    expect(stateOf(world, world.thing('line')).join()).not.toContain('3100')
    expect(world.perform('choose.dates.shown:line').message).toContain(
      'the tablet, 3100 BCE; “printing press”, 1450.',
    )
    expect([yearName(-1), yearName(1066)]).toEqual(['1 BCE', '1066'])
  })
})

describe('a gallery wall', () => {
  const lab = () =>
    createWorld({
      materials: [
        one('wall', 'gallery-wall'),
        one('line', 'timeline'),
        one('hills', 'art-landscape', { weight: 3 }),
        one('city', 'art-city'),
        one('cat', 'picture-cat'),
      ],
    })

  it('keeps free places, and swaps two pictures', () => {
    const world = lab()
    put(world, 'wall', 'hills', 'city')
    const at = (id: string) => ['column', 'level'].map((property) => world.value(id, property))
    expect([at('hills'), at('city')]).toEqual([
      [1, 1],
      [2, 1],
    ])
    // Down a row, it passes nobody.
    expect(world.set('hills', 'level', 2).message).toContain('It hangs first in the lower row.')
    expect(at('city')).toEqual([2, 1])
    expect(read(world, 'wall', 'order')).toEqual(['city-hills'])
    expect(stateOf(world, world.thing('wall')).join()).toContain('holding the city and hills')
    world.set('hills', 'level', 1)
    expect(world.set('hills', 'column', 2).message).toContain('It changed places with the city.')
    expect([at('hills'), at('city')]).toEqual([
      [2, 1],
      [1, 1],
    ])
    // A new one takes the first free place.
    expect(put(world, 'wall', 'cat')[0]!.message).toContain('It hangs third in the upper row.')
    // On a timeline it has a place in the row, and none on the wall.
    put(world, 'line', 'city')
    expect([...at('city'), world.value('city', 'position')]).toEqual([0, 0, 1])
    expect(spotName(6)).toBe('second in the lower row')
  })

  it('compares its two halves', () => {
    const world = lab()
    const [first] = put(world, 'wall', 'hills', 'city', 'cat')
    expect(first!.message).toContain('The left half of the wall draws the eye more.')
    expect(read(world, 'wall', 'left-weight', 'right-weight', 'balance')).toEqual([4, 1, 3])
    world.set('city', 'column', 4)
    world.set('hills', 'column', 3)
    expect(read(world, 'wall', 'order', 'balance', 'balanced')).toEqual(['cat-hills-city', -3, false])
  })

  it('is balanced only with everything on it, and without crumbs of adding tenths', () => {
    const world = createWorld({
      materials: [
        one('wall', 'gallery-wall'),
        ...[0.1, 0.2, 0.3].map((weight, i) => one(`p${i}`, 'art-city', { weight })),
      ],
    })
    expect(read(world, 'wall', 'balance', 'balanced')).toEqual([0, false])
    put(world, 'wall', 'p0', 'p1')
    expect(put(world, 'wall', 'p2')[0]!.message).toContain('Both halves of the wall draw the eye equally')
    expect(read(world, 'wall', 'balanced')).toEqual([true])
  })
})

describe('their models', () => {
  it('are there for every kind, without a browser', async () => {
    for (const equipment of Object.keys(MUSEUM_TABLE)) {
      expect(isBoard(equipment)).toBe(true)
      const world = createWorld({ materials: [one('it', equipment)] })
      await loadBoards(world)
      expect(buildBoard(world, 'it', equipment).object.name).toBe(equipment)
      const form = formOf(equipment)
      if (form) expect(FORM_IDS).toContain(form)
    }
    expect([formOf('museum-dragon'), artOf('art-toString'), formOf('jar')]).toEqual([
      undefined,
      undefined,
      undefined,
    ])
  })

  it('hang where the learner puts them', async () => {
    const world = createWorld({
      materials: [one('wall', 'gallery-wall'), one('a', 'art-city'), one('b', 'art-waves')],
    })
    await loadBoards(world)
    const model = buildBoard(world, 'wall', 'gallery-wall')
    put(world, 'wall', 'a', 'b')
    world.set('a', 'level', 2)
    world.set('a', 'column', 4)
    model.update(still)
    const at = (id: string) => {
      const place = world.placeOf(id)
      return place.at === 'on' ? model.slots![place.slot]!.position : undefined
    }
    expect(at('a')!.x).toBeGreaterThan(at('b')!.x)
    expect(at('a')!.z).toBeGreaterThan(at('b')!.z)
  })
})
