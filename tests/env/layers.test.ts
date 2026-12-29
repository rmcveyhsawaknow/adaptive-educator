import { describe, expect, it } from 'vitest'
import { JOURNEY } from '../../browser/fixtures/journey'
import { LANDS_AND_ROUTES } from '../../browser/fixtures/materials'
import { angleBetween, GLOBE_ROOM } from '../../src/env/places/journey'
import {
  citiesNear,
  climateAt,
  heading,
  isNearEdge,
  layerShapes,
  lengthOfRoute,
  mapShapes,
  pinsIn,
  plateAt,
  routeLine,
} from '../../src/env/places/layers'
import { PLATE_OUTLINES } from '../../src/env/places/layer-data'
import { createWorld } from '../../src/env/rooms/world-location.world'

const at = (latitude: number, longitude: number) => ({ latitude, longitude })
const CAIRO = at(30, 31)
const LONDON = at(51.5, 0)
const NEW_YORK = at(40.7, -74)

describe('the layers', () => {
  it('know the climate of places', () => {
    const places = {
      tropical: [at(-3, -60), at(1, 104), at(-4, 16)],
      dry: [CAIRO, at(24, 15), at(-25, 133)],
      // Rome, Tokyo, Dublin and Singapore, in whole degrees as the globe turns to them
      mild: [LONDON, at(-34, 150.5), at(42, 13), at(36, 140), at(53, -6)],
      'cold-winters': [at(55.7, 37.6), at(62, 130), at(50, -97)],
      polar: [at(72, -40), at(-85, 0)],
      sea: [at(0, -150), at(-50, 20), at(90, 0)],
    }
    for (const [climate, points] of Object.entries(places))
      for (const point of points) expect(climateAt(point), JSON.stringify(point)).toBe(climate)
  })

  it('know the plate of places, and where its edges are', () => {
    const places: [string, { latitude: number; longitude: number }][] = [
      ['Eurasian', LONDON],
      ['Eurasian', at(60, 100)],
      ['North American', at(40, -100)],
      ['South American', at(-10, -55)],
      ['African', at(5, 20)],
      ['Pacific', at(19.6, -155.5)],
      ['Pacific', at(0, 179)],
      ['Pacific', at(0, -179)],
      ['Australian', at(-25, 134)],
      ['Indian', at(20, 78)],
      ['Arabian', at(24, 45)],
      ['Nazca', at(-15, -85)],
      ['Philippine Sea', at(18, 133)],
      ['Antarctic', at(-85, 0)],
    ]
    for (const [name, point] of places) expect(plateAt(point)).toBe(name)
    // Iceland and San Francisco are near an edge. Chicago and Moscow are not.
    expect([at(64, -19), at(37.8, -122.4), at(42, -88), at(55.7, 37.6)].map(isNearEdge)).toEqual([
      true,
      true,
      false,
      false,
    ])
  })

  it('cover the whole map with plates', () => {
    for (let latitude = -90; latitude <= 90; latitude += 5)
      for (let longitude = -180; longitude <= 180; longitude += 5)
        expect(plateAt(at(latitude, longitude)), `${latitude}, ${longitude}`).not.toBe('unknown')
    expect(Object.keys(PLATE_OUTLINES)).toHaveLength(15)
  })

  it('count large cities within 1,000 kilometers', () => {
    expect(citiesNear(at(30, 78))).toBeGreaterThan(15)
    expect(citiesNear(at(-25, 133))).toBe(0)
    expect(layerShapes('map')).toEqual([])
    for (const layer of ['climate', 'population', 'plates'] as const)
      for (const { d } of layerShapes(layer)) expect(d).toMatch(/^M[-\d.MLlhvaz ]+$/)
  })
})

describe('a route', () => {
  it('is as long as the way over the ground, and sets off in the right direction', () => {
    expect(lengthOfRoute([LONDON, NEW_YORK])).toBeGreaterThan(5540)
    expect(lengthOfRoute([LONDON, NEW_YORK])).toBeLessThan(5600)
    expect(lengthOfRoute([LONDON, CAIRO, LONDON])).toBeCloseTo(2 * lengthOfRoute([LONDON, CAIRO]), -2)
    expect([heading(NEW_YORK, LONDON), heading(LONDON, CAIRO), heading(CAIRO, at(-30, 31))]).toEqual([
      'northeast',
      'southeast',
      'south',
    ])
    expect([heading(at(90, 0), NEW_YORK), heading(at(-90, 0), LONDON)]).toEqual(['south', 'north'])
    // Past the side of the map
    expect(heading(at(0, 170), at(0, -170))).toBe('east')
  })

  it('has a gap where it crosses the side of the map, and none elsewhere', () => {
    expect(routeLine([LONDON, NEW_YORK]).match(/M/g)).toHaveLength(1)
    expect(routeLine([at(36, 140), at(37, -122)]).match(/M/g)).toHaveLength(2)
    expect(routeLine([LONDON, LONDON])).toBe('')
    // The other side of the Earth, over the pole
    const over = routeLine([at(40, -4), at(-40, 176)])
    expect(over).not.toContain('NaN')
    expect(over.match(/M/g)!.length).toBeLessThan(4)
  })
})

describe('a lab with layers, pins and routes', () => {
  const lab = () => createWorld({ materials: LANDS_AND_ROUTES })

  it('says what the layer shows in the middle of the globe', () => {
    const world = lab()
    expect(world.station).toBe(GLOBE_ROOM)
    world.set('my-globe', 'latitude', 25)
    expect(world.set('my-globe', 'longitude', 15).message).not.toContain('climate')
    expect(world.value('my-globe', 'climate')).toBe('dry')
    expect(world.perform('choose.layer.climate:my-globe').message).toContain(
      'light green for mild, purple for cold winters, white for polar. The climate there is dry',
    )
    expect(world.set('my-globe', 'longitude', -30).message).toContain('That is the sea.')
    world.perform('choose.layer.plates:my-globe')
    expect(world.perform('inspect:rome').message).toContain('It is on the Eurasian plate, near an edge.')
    expect(world.value('my-globe', 'plate')).toBe('eurasian')
    world.perform('choose.layer.population:my-globe')
    expect(world.set('my-globe', 'latitude', -45).message).toContain('large cit')
  })

  it('reads the place that a lesson points at', () => {
    const world = lab()
    world.pointAt('rome')
    expect(['latitude', 'climate', 'plate'].map((property) => world.value('my-globe', property))).toEqual([
      42,
      'mild',
      'eurasian',
    ])
  })

  it('draws a route between its pins', () => {
    const world = lab()
    const [far, way] = ['kilometers', 'direction'].map((property) => () => world.value('road', property))
    expect([far!(), way!()]).toEqual([0, 'none'])
    expect(world.perform('choose.from.rome:road').message).toContain('It needs a start and an end')
    world.perform('choose.to.xian:road')
    const straight = far!() as number
    expect(straight).toBeGreaterThan(7900)
    expect(straight).toBeLessThan(8300)
    expect(world.perform('choose.via.samarkand:road').message).toMatch(
      /It goes from Rome by way of Samarkand to Xi'an, about 8,\d+ kilometers\. The shortest way sets off to the \w+\./,
    )
    expect(far!()).toBeGreaterThanOrEqual(straight)
    // A stop where it starts anyway changes nothing.
    expect(world.perform('choose.via.rome:road').message).toContain("It goes from Rome to Xi'an")
    expect(far!()).toBe(straight)
    world.perform('choose.from.none:road')
    expect(mapShapes(world, 'my-globe', pinsIn(LANDS_AND_ROUTES))).toEqual([])
    world.perform('choose.from.rome:road')
    world.perform('choose.to.rome:road')
    world.perform('choose.via.none:road')
    expect(far!()).toBe(0)
  })

  it('goes to the places of the journey when it has no pins', () => {
    const world = createWorld({
      journey: JOURNEY,
      materials: [{ id: 'way', name: 'Way', equipment: 'route', quantity: 1 }],
    })
    const [a, b] = JOURNEY.locations
    world.perform(`choose.from.${a!.id}:way`)
    world.perform(`choose.to.${b!.id}:way`)
    expect(world.value('way', 'kilometers')).toBeCloseTo(angleBetween(a!, b!) * 111.19, -2)
  })

  it('leaves the globe as it was without them', () => {
    const world = createWorld({ journey: JOURNEY })
    expect(world.thing('globe').controls).toHaveLength(2)
    expect(world.value('globe', 'climate')).toBeUndefined()
  })
})
