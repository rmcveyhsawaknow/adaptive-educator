// A made-up journey for tests, with every shape that can stand at a site and the most places there can be.
import { SITE_FORM_IDS, usualHeight } from '../../src/env/places/forms'
import type { Journey, Location, Point } from '../../src/env/places/journey'

/** In two rows, with the large ones farther out. */
const point = (form: string, i: number): Point => ({
  id: `sample-${form}`,
  name: `sample ${form}`,
  about: `A sample ${form}.`,
  story: `This **${form}** is only a sample.`,
  form,
  sources: ['atlas'],
  x: ((i % 4) - 1.5) * (4 + usualHeight(form) * 1.4),
  z: 2 + usualHeight(form) * 2 + Math.floor(i / 4) * 8,
})
const location = (id: string, latitude: number, longitude: number, site?: Location['site']): Location => ({
  id,
  name: id[0].toUpperCase() + id.slice(1),
  about: `A marker at ${id}.`,
  story: `Something about **${id}**.`,
  sources: ['atlas'],
  latitude,
  longitude,
  site,
})
/** These stand in the water of a lake. */
const AFLOAT = ['boat', 'canoe', 'iceberg', 'stilt-house']
const forms = [...SITE_FORM_IDS.filter((form) => !AFLOAT.includes(form)), 'not-built-yet']
const lands = ['desert', 'forest', 'snow'] as const
const trees = Array.from({ length: 30 }, (_, i) => ({
  form: ['palm', 'pine', 'rock'][i % 3],
  x: ((i * 37) % 90) - 45,
  z: 30 + ((i * 17) % 40),
}))
const site = (i: number): Location['site'] => ({
  land: lands[i],
  water: i === 0 ? 'river' : 'sea',
  time: i === 1 ? 'evening' : 'day',
  period: 'About 2500 BCE',
  scenery: trees,
  points: forms.slice(i * 8, i * 8 + 8).map(point),
})

const lake: Location['site'] = {
  land: 'grass',
  water: 'lake',
  scenery: trees,
  points: AFLOAT.map((form, i) => ({ ...point(form, i), z: 44 })),
}

export const JOURNEY: Journey = {
  id: 'sample-journey',
  title: 'Sample journey',
  summary: 'A journey for tests.',
  sources: [
    {
      id: 'atlas',
      title: 'Sample atlas',
      publisher: 'Sample press',
      url: 'https://example.org/atlas',
      accessed: '2026-12-27',
      use: 'reference',
    },
  ],
  locations: [
    location('giza', 29.98, 31.13, site(0)),
    location('kyoto', 35.01, 135.77, site(1)),
    location('ilulissat', 69.22, -51.1, site(2)),
    location('quito', -0.18, -78.47),
    location('ganvie', 6.47, 2.42, lake),
    location('sydney', -33.87, 151.21),
  ],
}
