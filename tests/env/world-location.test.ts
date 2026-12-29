import { readFileSync } from 'node:fs'
import { Box3, Raycaster, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { JOURNEY } from '../../browser/fixtures/journey'
import { buildSiteForm, clearOf, SITE_FORM_IDS, usualHeight } from '../../src/env/places/forms'
import { describePlace } from '../../src/env/interaction/describe'
import { angleBetween, coordinates, GLOBE, GLOBE_ROOM, siteId } from '../../src/env/places/journey'
import { LAND, MAP } from '../../src/env/places/land'
import { ProcedureSession } from '../../src/env/procedure/session'
import { placeFor } from '../../src/env/registry'
import { createWorld } from '../../src/env/rooms/world-location.world'

const degrees = (world: ReturnType<typeof createWorld>) => [
  world.value(GLOBE, 'latitude'),
  world.value(GLOBE, 'longitude'),
]

describe('a lab with the globe', () => {
  const GLOBE_MATERIAL = { id: 'sphere', name: 'Classroom globe', equipment: 'globe', quantity: 1 }
  const setting = (id: string, property: string, min: number, max: number) => ({
    id,
    instruction: `Set the ${property}.`,
    action: 'set' as const,
    target: 'sphere',
    check: { type: 'range' as const, property, min, max },
  })

  it('is played and scored by turning the globe to a place', () => {
    const world = createWorld({ materials: [GLOBE_MATERIAL], journey: JOURNEY })
    expect(world.station).toBe(GLOBE_ROOM)
    const session = new ProcedureSession({
      procedure: {
        goal: 'The globe shows Sydney.',
        materials: [GLOBE_MATERIAL],
        stages: [
          {
            id: 'turn',
            title: 'Turn the globe',
            ordered: true,
            steps: [setting('south', 'latitude', -39, -29), setting('east', 'longitude', 146, 156)],
          },
        ],
        hazards: [],
      },
      place: { course: 'maps', type: 'lab', activity: 'find-it' },
      skills: [],
      difficulty: 0,
      guidance: 'guided',
      now: () => 0,
    })
    session.attach(world)
    session.begin()
    world.set('sphere', 'latitude', 35) // north instead of south
    session.check()
    expect(session.feedback?.kind).toBe('miss')
    expect(world.set('sphere', 'latitude', -34).message).toContain('35° S')
    session.check()
    expect(world.set('sphere', 'longitude', 151).message).toContain('35° S, 150° E')
    session.check()
    expect(session.result).toMatchObject({ accuracy: 0.75, safety: 1 })
  })

  it('has a table for its other materials, and the globe keeps the name from the lab', () => {
    const card = { id: 'coast-card', name: 'Coast', equipment: 'card', quantity: 1 }
    const world = createWorld({ materials: [card, GLOBE_MATERIAL], journey: JOURNEY })
    expect(world.station).toBe('work-table')
    expect(world.stationOf('coast-card')).toBe('work-table')
    expect(world.stationOf('sphere')).toBe(GLOBE_ROOM)
    expect(world.thing('sphere')).toMatchObject({ name: 'classroom globe', material: 'sphere' })
    expect(world.things.filter(({ equipment }) => equipment === 'globe')).toHaveLength(1)
    // Pointing at a place still turns it.
    world.pointAt(JOURNEY.locations[0]!.id)
    expect(world.value('sphere', 'latitude')).toBe(Math.round(JOURNEY.locations[0]!.latitude))
  })
})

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

  it('call a lake a lake', () => {
    const { message } = createWorld({ journey: JOURNEY }).perform('enter:ganvie')
    expect(message).toContain('beyond the shore lies a wide lake')
    expect(message).not.toContain('the sea')
  })

  it('all have a place in the sample journey, which the browser tests visit', () => {
    const shown = JOURNEY.locations.flatMap(({ site }) => site?.points.map(({ form }) => form) ?? [])
    expect([...shown].sort()).toEqual([...SITE_FORM_IDS, 'not-built-yet'].sort())
    for (const { site } of JOURNEY.locations) expect(site?.points.length ?? 0).toBeLessThanOrEqual(8)
  })

  it('show homes and boats as they are', () => {
    /** What a level ray from the front meets first, in shares of the height. */
    const hitAt = (form: string, x: number, y: number) => {
      const object = buildSiteForm(form, 1)
      object.updateMatrixWorld(true)
      return new Raycaster(new Vector3(x, y, 9), new Vector3(0, 0, -1)).intersectObject(object).length > 0
    }
    // Under the floor of a house on posts there is a gap, and a ger has a wall down to the ground.
    expect(hitAt('stilt-house', 0.3, 0.2)).toBe(false)
    expect(hitAt('stilt-house', 0.3, 0.5)).toBe(true)
    for (const y of [0.05, 0.5]) expect(hitAt('ger', 1, y)).toBe(true)
    const size = new Box3().setFromObject(buildSiteForm('canoe')).getSize(new Vector3())
    expect(size.x / size.z).toBeGreaterThan(5)
  })

  it('have all their shapes in the guide for authors', () => {
    const guide = readFileSync('docs/environments/places.md', 'utf8')
    for (const id of SITE_FORM_IDS) expect(guide).toContain(`\`${id}\``)
  })
})
