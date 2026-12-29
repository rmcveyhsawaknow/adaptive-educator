import { Group } from 'three'
import { describe, expect, it } from 'vitest'
import {
  fieldOf,
  grow,
  layerAt,
  MOST_ACROSS,
  mostVapor,
  NATURE,
  populations,
  sky,
  SPECIMENS,
  weather,
} from '../../src/env/lab/nature'
import { BRING, NATURE_MODELS } from '../../src/env/lab/nature-models'
import { createWorld } from '../../src/env/rooms/science-lab.world'

const material = (equipment: string, values?: Record<string, number>, id = equipment) => ({
  id,
  name: id,
  equipment,
  quantity: 1,
  values,
})
const table = (...materials: ReturnType<typeof material>[]) =>
  createWorld({ bay: 'discovery-table', materials })

describe('the discovery table', () => {
  it('is a place to go only where something is on it', () => {
    const places = (world: ReturnType<typeof createWorld>) => world.stations.map(({ id }) => id)
    expect(places(createWorld({}))).toContain('discovery-table')
    expect(places(table(material('pebble')))).toContain('discovery-table')
    const elsewhere = createWorld({ bay: 'circuit-bench', materials: [material('bulb')] })
    expect(places(elsewhere)).not.toContain('discovery-table')
  })
})

describe('the models of nature', () => {
  it('holds as much water vapor as the tables for saturated air say', () => {
    // Grams per cubic meter, from published tables.
    for (const [celsius, grams] of [
      [-10, 2.4],
      [0, 4.85],
      [10, 9.4],
      [20, 17.3],
      [30, 30.4],
      [40, 51.1],
    ])
      expect(Math.abs(mostVapor(celsius!) / grams! - 1)).toBeLessThan(0.03)
    expect(weather(20, 8)).toMatchObject({ sky: 'clear', humidity: 46, 'dew-point': 8, fallen: 0 })
    expect(weather(20, 15).sky).toBe('hazy')
    // Cloud forms where the air is full, and not before.
    expect(weather(20, 18)).toMatchObject({ sky: 'cloudy', humidity: 100 })
    expect(weather(20, 0)['dew-point']).toBe('none')
    expect(weather(5, 14)).toMatchObject({ sky: 'rain', humidity: 100, 'dew-point': 5 })
    expect(weather(-5, 14).sky).toBe('snow')
  })

  it('has the phases and the daylight of a real year', () => {
    expect([0, 3, 7, 10, 15, 18, 22, 26].map((day) => sky(0, day).phase)).toEqual([
      'new moon',
      'waxing crescent',
      'first quarter',
      'waxing gibbous',
      'full moon',
      'waning gibbous',
      'last quarter',
      'waning crescent',
    ])
    expect(sky(0, 0).lit).toBe(0)
    expect(sky(0, 15).lit).toBeGreaterThan(98)
    // The sun itself is up a little longer, as air bends its light.
    expect(sky(0, 0)).toMatchObject({ season: 'winter', daylight: 9.2 })
    expect(sky(180, 0)).toMatchObject({ daylight: 14.8 })
    expect([0, 88, 90, 180, 185, 270, 280, 364, 365].map((day) => sky(day, 0).season)).toEqual([
      'winter',
      'winter',
      'spring',
      'spring',
      'summer',
      'summer',
      'fall',
      'fall',
      'winter',
    ])
  })

  it('grows a plant with light and water, and stretches it in the dark', () => {
    const good = grow(14, 60, 28)
    expect(good.color).toBe('green')
    expect(good.height).toBeGreaterThan(grow(4, 60, 28).height)
    expect(good.leaves).toBeGreaterThan(grow(14, 20, 28).leaves)
    const dark = grow(0, 40, 14)
    expect(dark).toMatchObject({ color: 'yellow', leaves: 2 })
    expect(dark.height).toBeGreaterThan(grow(0, 0, 14).height)
    // On food from its seed it is taller than one in the light, until that food runs out.
    for (const days of [7, 14]) expect(grow(0, 60, days).height).toBeGreaterThan(grow(12, 60, days).height)
    expect(grow(0, 60, 21).height).toBeLessThan(grow(12, 60, 21).height)
    expect(grow(14, 0, 14).color).toBe('brown')
    expect(grow(8, 100, 28).height).toBeLessThan(grow(8, 60, 28).height)
  })

  it('passes a change on through the food web', () => {
    expect(new Set(Object.values(populations(new Set())))).toEqual(new Set([50]))
    const noSnakes = populations(new Set(['snakes']))
    expect(noSnakes.snakes).toBe(0)
    // It goes on to those two steps away.
    expect(noSnakes.grasshoppers).toBeLessThan(50)
    expect(populations(new Set(['hawks'])).frogs).toBeLessThan(50)
    expect(noSnakes.mice).toBeGreaterThan(50)
    expect(noSnakes.frogs).toBeGreaterThan(50)
    expect(noSnakes.hawks).toBeLessThan(50)
    // Without grasshoppers the frogs have no food.
    expect(populations(new Set(['grasshoppers'])).frogs).toBe(0)
    expect(populations(new Set(['grasshoppers', 'mice']))).toMatchObject({
      snakes: 0,
      hawks: 0,
      grass: 71,
    })
  })

  it('has older rock further down', () => {
    const ages = [0, 5, 15, 25, 35, 45, 50].map((depth) => layerAt(depth).age)
    expect(ages).toEqual([...ages].sort((a, b) => a - b))
    expect(layerAt(5).rock).toBe('sandstone')
  })
})

describe('the discovery table', () => {
  it('shows cells only with a slide, in focus and large enough', () => {
    const world = table(material('microscope'), material('slide', { specimen: 4 }))
    expect(world.noteOf('microscope')).toBe('the screen is bright and empty')
    world.perform('pick-up:slide')
    expect(world.perform('receive:microscope').message).toContain('The screen is a little blurred.')
    expect(world.noteOf('microscope')).toBe('the screen is a little blurred')
    world.set('microscope', 'focus', 30)
    expect(world.value('microscope', 'sharp')).toBe(true)
    // Blood cells are too small at low power.
    expect(world.noteOf('microscope')).toContain('an even pale red')
    world.perform('choose.magnification.400:microscope')
    expect(world.value('microscope', 'sharp')).toBe(false)
    world.set('microscope', 'focus', 70)
    expect(world.value('microscope', 'field')).toBe(0.45)
    expect(world.noteOf('microscope')).toContain('Side by side, about 60 would fit across it')
  })

  it('has every specimen large enough to see at some power', () => {
    for (const { size } of Object.values(SPECIMENS)) expect(fieldOf(400) / size).toBeLessThan(MOST_ACROSS)
  })

  it('says what happens after each change', () => {
    const world = table(material('weather-model'), material('stream-table'), material('food-web'))
    world.set('weather-model', 'vapor', 12)
    expect(world.set('weather-model', 'temperature', 5).message).toContain('Drops form and fall as rain')
    world.set('stream-table', 'minutes', 10)
    const bare = world.value('stream-table', 'eroded') as number
    world.perform('choose.cover.plants:stream-table')
    expect(world.value('stream-table', 'eroded')).toBe(bare / 5)
    expect(world.perform('choose.snakes.gone:food-web').message).toMatch(/mice \d+, more than usual/)
    expect(world.value('food-web', 'snakes-level')).toBe(0)
  })

  it('never keeps a result under the name of a setting', () => {
    const world = table(...Object.keys(NATURE).map((equipment) => material(equipment)))
    for (const { id, controls = [] } of world.things.filter(({ equipment = '' }) => equipment in NATURE))
      for (const control of controls) {
        if (control.type !== 'number') continue
        world.set(id, control.property, control.max)
        expect(world.value(id, control.property), `${id} ${control.property}`).toBe(control.max)
      }
  })

  it('draws everything without a browser, from one end of each setting to the other', () => {
    const world = table(...Object.keys(NATURE).map((equipment) => material(equipment)))
    for (const [equipment, bring] of Object.entries(BRING)) {
      expect(NATURE_MODELS).toHaveProperty(equipment)
      const object = new Group()
      const draw = bring(object, {
        read: (property) => world.value(equipment, property),
        on: () => ({}),
        everyFrame: () => {},
      })
      for (const end of ['min', 'max'] as const) {
        for (const control of world.thing(equipment).controls!)
          if (control.type === 'number') world.set(equipment, control.property, control[end])
        draw()
      }
      object.updateMatrixWorld(true)
      object.traverse(({ matrixWorld }) => expect(matrixWorld.elements.every(Number.isFinite)).toBe(true))
    }
  })
})
