import { readFileSync } from 'node:fs'
import { Box3 } from 'three'
import { describe, expect, it } from 'vitest'
import { JOURNEY } from '../../browser/fixtures/journey'
import { buildSiteForm, clearOf, SITE_FORM_IDS, usualHeight } from '../../src/env/places/forms'
import { describePlace } from '../../src/env/interaction/describe'
import { angleBetween, coordinates, GLOBE, GLOBE_ROOM, siteId } from '../../src/env/places/journey'
import { LAND, MAP } from '../../src/env/places/land'
import { placeFor } from '../../src/env/registry'
import { createWorld } from '../../src/env/rooms/world-location.world'

const degrees = (world: ReturnType<typeof createWorld>) => [
  world.value(GLOBE, 'latitude'),
  world.value(GLOBE, 'longitude'),
]

describe('the globe', () => {
  it('works without a journey', () => {
    const world = createWorld({})
    expect(world.station).toBe(GLOBE_ROOM)
    expect(world.set(GLOBE, 'longitude', 30).message).toBe(
      'Longitude: 30 degrees. The middle of the globe is at 0°, 30° E.',
    )
  })

  it('names the place that a learner finds by its coordinates', () => {
    const world = createWorld({ journey: JOURNEY })
    world.set(GLOBE, 'latitude', 30)
    expect(world.set(GLOBE, 'longitude', 30).message).toBe(
      'Longitude: 30 degrees. The middle of the globe is at 30° N, 30° E. Giza is near it.',
    )
  })

  it('turns to a place that is looked at or pointed at, in whole degrees', () => {
    const world = createWorld({ journey: JOURNEY })
    expect(world.perform('inspect:sydney').message).toContain('It is at 33.9° S, 151.2° E.')
    expect(degrees(world)).toEqual([-34, 151])
    world.pointAt('ilulissat')
    expect(degrees(world)).toEqual([69, -51])
  })

  it('leads to a site and back, and only where there is one', () => {
    const world = createWorld({ journey: JOURNEY })
    const ids = () => world.actions.map(({ id }) => id)
    expect(ids()).toContain('enter:giza')
    expect(ids()).not.toContain('enter:sydney')
    world.perform('enter:giza')
    expect(world.station).toBe(siteId('giza'))
    expect(ids()).toContain('inspect:sample-pyramid')
    world.perform(`travel:${GLOBE_ROOM}`)
    expect(world.station).toBe(GLOBE_ROOM)
  })

  it('starts at the site that a course names, or else at the globe', () => {
    expect(createWorld({ journey: JOURNEY, bay: 'kyoto' }).station).toBe(siteId('kyoto'))
    expect(createWorld({ journey: JOURNEY, bay: 'sydney' }).station).toBe(GLOBE_ROOM)
    expect(createWorld({ journey: JOURNEY, bay: 'atlantis' }).station).toBe(GLOBE_ROOM)
  })
})

it('lets a history course visit a site', () => {
  const course = { environment: { kind: 'history', variant: 'ancient-egypt' } } as const
  const preference = { space: 'own' } as unknown as Parameters<typeof placeFor>[1]
  expect(placeFor({ course }, preference).environment).toBe('museum')
  expect(placeFor({ course, journey: JOURNEY, place: { bay: 'giza' } }, preference)).toMatchObject({
    environment: 'world-location',
    bay: 'giza',
  })
})

it('measures angles over the pole and the date line', () => {
  const at = (latitude: number, longitude: number) => ({ latitude, longitude })
  expect(angleBetween(at(80, 0), at(80, 180))).toBeCloseTo(20)
  expect(angleBetween(at(0, 175), at(0, -175))).toBeCloseTo(10)
  expect(coordinates(0, -78.47)).toBe('0°, 78.5° W')
})

it('has land where there is land', () => {
  // Every shape starts with an absolute point and goes on with relative ones.
  const shapes = LAND.split('M')
    .slice(1)
    .map((shape) => {
      const numbers = shape.match(/-?\d+(\.\d+)?/g)!.map(Number)
      let [x, y] = numbers
      const points = [[x, y]]
      for (let i = 2; i < numbers.length; i += 2) points.push([(x += numbers[i]), (y += numbers[i + 1])])
      return points
    })
  const isLand = (latitude: number, longitude: number) => {
    const [px, py] = [((longitude + 180) / 360) * MAP.width, ((90 - latitude) / 180) * MAP.height]
    let winding = 0
    for (const points of shapes)
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [[xi, yi], [xj, yj]] = [points[i], points[j]]
        // The rule that canvas and SVG use counts the direction in which each line passes.
        if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)
          winding += yj > yi ? 1 : -1
      }
    return winding !== 0
  }
  const land = {
    Cairo: [30, 31],
    Denver: [39.7, -105],
    Brasília: [-15.8, -47.9],
    'Alice Springs': [-23.7, 133.9],
    Moscow: [55.8, 37.6],
    Kiruna: [67.9, 20],
    Yakutia: [67, 130],
    'eastern Siberia': [66, -173],
    'the South Pole': [-89, 0],
    'Antarctica at 180°': [-85, 179],
  }
  const sea = {
    Atlantic: [30, -45],
    Pacific: [0, -150],
    'Indian Ocean': [-30, 80],
    'Norwegian Sea': [67, 0],
    'Davis Strait': [67, -58],
    'South Atlantic': [-16.5, -20],
    'the North Pole': [89, 0],
  }
  for (const [name, [lat, lon]] of Object.entries(land)) expect(isLand(lat, lon), name).toBe(true)
  for (const [name, [lat, lon]] of Object.entries(sea)) expect(isLand(lat, lon), name).toBe(false)
})

describe('the sites', () => {
  it('are described in words, with everything around', () => {
    const world = createWorld({ journey: JOURNEY })
    expect(world.perform('enter:giza').message).toContain(
      'It is day, and the sky is light blue. Sand stretches to low hills, and a river crosses in front of you. Also in view: palm, pine, rock.',
    )
    expect(describePlace(world)).toContain('a river crosses in front of you')
  })

  it.each([...SITE_FORM_IDS, 'not-built-yet'])('%s stands on the ground at its height', (form) => {
    const { min, max } = new Box3().setFromObject(buildSiteForm(form))
    const height = usualHeight(form)
    expect(min.y / height).toBeGreaterThan(-0.2)
    expect(min.y / height).toBeLessThan(0.03)
    expect(max.y / height).toBeGreaterThan(0.8)
    expect(max.y / height).toBeLessThan(1.1)
  })

  it.each(SITE_FORM_IDS)('%s never stands on top of the learner', (form) => {
    const { max } = new Box3().setFromObject(buildSiteForm(form))
    // The learner is at -8.
    expect(clearOf(-4, usualHeight(form)) - max.z).toBeGreaterThan(-7)
  })

  it('have all their shapes in the guide for authors', () => {
    const guide = readFileSync('docs/environments/places.md', 'utf8')
    for (const id of SITE_FORM_IDS) expect(guide).toContain(`\`${id}\``)
  })
})
