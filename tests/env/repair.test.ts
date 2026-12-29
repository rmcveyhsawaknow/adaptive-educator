import { describe, expect, it } from 'vitest'
import { bent, codeName, FILL, PAGES } from '../../src/env/equipment/repair'
import type { World } from '../../src/env/interaction/world'
import { createWorld } from '../../src/env/rooms/workshop.world'

const material = (id: string, values?: Record<string, number>, equipment = id) => ({
  id,
  name: id.replaceAll('-', ' '),
  equipment,
  values,
})
const at = (bay: string, ...materials: ReturnType<typeof material>[]) => createWorld({ bay, materials })
const choose = (world: World, thing: string, setting: string) => world.perform(`choose.${setting}:${thing}`)
const take = (world: World, tool: string, deed: string) => {
  world.perform(`pick-up:${tool}`)
  const outcome = world.perform(deed)
  world.perform(`put-back:${tool}`)
  return outcome
}

describe('under the car', () => {
  it('reads a code that says what was noticed, and not which part is bad', () => {
    expect([codeName(301), codeName(128)]).toEqual(['P0301', 'P0128'])
    const world = at('axle-bay', material('code-reader'), material('car', { code: 420 }))
    world.perform('pick-up:code-reader')
    world.perform('travel:automotive-bay')
    const { message, readings } = world.perform('use:car')
    expect(message).toMatch(/P0420: the catalytic converter .* takes a test/)
    expect(readings).toMatchObject([{ property: 'code', value: 420, text: 'P0420' }])
  })

  it('gets rid of a code only when its cause is put right', () => {
    const world = at(
      'automotive-bay',
      material('code-reader'),
      material('car', { code: 118 }),
      material('sensor-plug'),
    )
    const code = () => world.value('car', 'code')
    choose(world, 'code-reader', 'clear.yes')
    expect(take(world, 'code-reader', 'use:car').message).toContain(
      'P0118: the signal of the coolant sensor',
    )
    choose(world, 'sensor-plug', 'state.plugged-in')
    expect(take(world, 'code-reader', 'use:car').readings).toMatchObject([{ value: 118 }])
    choose(world, 'code-reader', 'clear.yes')
    expect(take(world, 'code-reader', 'use:car').message).toContain('no code')
    expect(code()).toBe(0)
    // The plug has nothing to do with other codes.
    const other = at('automotive-bay', material('code-reader'), material('sensor-plug'))
    choose(other, 'sensor-plug', 'state.plugged-in')
    choose(other, 'code-reader', 'clear.yes')
    expect(take(other, 'code-reader', 'use:car').message).toContain('P0301')
  })

  it('shows a pressure only when the lab has one', () => {
    const dial = (values?: Record<string, number>) => {
      const world = at('automotive-bay', material('car-wheel', values), material('tire-gauge'))
      return take(world, 'tire-gauge', 'measure:car-wheel')
    }
    expect(dial({ pressure: 28 }).message).toContain('28 psi')
    expect(dial()).toMatchObject({ done: true })
    expect(dial().message).not.toContain('psi')
  })

  it('finds play only where the worn part is', () => {
    const world = at('axle-bay', material('front-axle', { worn: 2 }))
    const play = () => world.value('front-axle', 'play')
    expect(play()).toBe('untested')
    expect(choose(world, 'front-axle', 'rock.top-and-bottom').message).toContain('does not move')
    expect(play()).toBe('none')
    expect(choose(world, 'front-axle', 'rock.side-to-side').message).toContain('tie rod slide')
    expect(play()).toBe('some')
    expect(world.perform('inspect:front-axle').message).toContain('is dry')
    const other = at('axle-bay', material('front-axle', { worn: 3 }))
    choose(other, 'front-axle', 'rock.side-to-side')
    expect(other.value('front-axle', 'play')).toBe('none')
    expect(other.perform('inspect:front-axle').message).toContain('wet with oil')
  })

  it('counts what the micrometer shows, and leaves the learner to compare it', () => {
    const world = at(
      'axle-bay',
      material('front-axle'),
      material('disc', { thickness: 22.996, limit: 23.004 }, 'brake-disc'),
      material('micrometer'),
    )
    expect(world.perform('inspect:disc').message).toContain('MIN TH 23.00 mm')
    expect(take(world, 'micrometer', 'measure:disc').readings).toMatchObject([{ value: 23 }])
    world.perform('pick-up:disc')
    expect(world.perform('receive:front-axle').message).not.toContain('thin')
    expect(world.value('front-axle', 'disc')).toBe('good')
    choose(world, 'disc', 'verdict.keep')
    expect(world.value('disc', 'verdict')).toBe('keep')
  })
})

describe('the conduit', () => {
  const bend = (world: World) => take(world, 'conduit-bender', 'use:conduit')
  const bench = (values?: Record<string, number>) =>
    at('conduit-bench', material('conduit', values), material('conduit-bender'), material('tape-measure'))

  it('has an offset that follows from the marks and the angle', () => {
    expect(bent(8, 30, 30, 'half')).toEqual({ offset: 4, parallel: true, flat: true })
    expect(bent(12, 45, 45, 'half').offset).toBeCloseTo(8.485, 3)
    expect(bent(8, 30, 45, 'half')).toMatchObject({ offset: 0, parallel: false })
    expect(bent(8, 30, 30, 'nearly-half')).toMatchObject({ offset: 0, flat: false })
  })

  it('is bent at one mark after the other, and starts again only as a new one', () => {
    const world = bench({ 'needed-offset': 7 })
    expect(bend(world).message).toContain('Set the first mark')
    world.set('conduit', 'mark-1', 36)
    const of = (property: string) => world.value('conduit', property)
    world.set('conduit', 'mark-2', 38)
    expect(bend(world).message).toContain('does not fit between')
    world.set('conduit', 'mark-2', 46)
    choose(world, 'conduit-bender', 'angle.forty-five')
    expect(bend(world).message).toBe(
      'You used the conduit bender on the conduit. You make the bend. It has one bend.',
    )
    expect(world.set('conduit', 'mark-1', 30)).toMatchObject({ done: false })
    expect(take(world, 'tape-measure', 'measure:conduit')).toMatchObject({ done: false })
    expect(bend(world).message).toContain('same way, so the conduit turns away')
    expect([of('bends'), of('offset'), of('flat')]).toEqual([2, 0, true])
    expect(bend(world)).toMatchObject({ done: false })
    expect(choose(world, 'conduit', 'roll.half')).toMatchObject({ done: false })
    expect(choose(world, 'conduit', 'piece.new-one').message).toContain('scrap box')
    expect([of('bends'), of('piece'), of('mark-2')]).toEqual([0, 'this-one', 46])
    expect(choose(world, 'conduit', 'piece.new-one').message).toContain('still good')
    bend(world)
    choose(world, 'conduit', 'roll.half')
    expect(bend(world).message).toContain('lies flat')
    expect(of('matches')).toBe(true)
    expect(take(world, 'tape-measure', 'measure:conduit').message).toContain('7 1/16 in apart')
  })

  it('has room for as many wires as the page says', () => {
    const world = bench({ gauge: 10 })
    const fits = () => world.value('conduit', 'wires-fit')
    expect(fits()).toBe(false)
    expect(world.set('conduit', 'wires', 1).message).toContain('1 wire of gauge 10 is planned')
    expect(world.set('conduit', 'wires', 0).message).toContain('No wires')
    expect(world.set('conduit', 'wires', 5).message).not.toContain('fit')
    expect(fits()).toBe(true)
    world.set('conduit', 'wires', 10)
    expect(fits()).toBe(false)
    choose(world, 'conduit', 'size.three-quarter-inch')
    expect(fits()).toBe(true)
    // The page and the rule have the same numbers.
    const numbers = PAGES[2]![1]
    expect(numbers).toContain(
      `${FILL['half-inch']![14]} of gauge 14, or ${FILL['half-inch']![12]} of gauge 12`,
    )
    for (const size of ['three-quarter-inch', 'one-inch'])
      expect(numbers).toContain(`${FILL[size]![14]}, ${FILL[size]![12]} or ${FILL[size]![10]}`)
  })
})
