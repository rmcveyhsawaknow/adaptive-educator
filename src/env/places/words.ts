import { el } from '../../ui'
import { WORK_TABLE } from '../equipment/tabletop'
import type { World } from '../interaction/world'
import type { RoomRequest } from '../registry'
import { mountTour, storyWords } from '../tour'
import { coordinates, EMPTY_JOURNEY, globeIn, siteId } from './journey'
import { LAND, MAP } from './land'
import './words.css'

const SVG = 'http://www.w3.org/2000/svg'

function svg(name: string, attributes: Record<string, string | number>): SVGElement {
  const element = document.createElementNS(SVG, name)
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value))
  return element
}

/** The labels of the places, a tour through them, and a map that shows the place of the site, or the middle of the globe. */
export function mountWords(
  root: HTMLElement,
  world: World,
  { bay, journey = EMPTY_JOURNEY, media }: RoomRequest,
): () => void {
  const at = (latitude: number, longitude: number) => ({
    cx: ((longitude + 180) / 360) * MAP.width,
    cy: ((90 - latitude) / 180) * MAP.height,
  })
  // The list of actions and the label say the same in words, so the map is for the eyes only.
  const here = svg('circle', { r: 38, class: 'map-here' })
  const map = svg('svg', { viewBox: `0 0 ${MAP.width} ${MAP.height}`, 'aria-hidden': 'true' })
  map.append(
    svg('path', { d: LAND, class: 'map-land' }),
    svg('path', {
      d: `M0 ${MAP.height / 2}H${MAP.width}M${MAP.width / 2} 0V${MAP.height}`,
      class: 'map-lines',
    }),
    ...journey.locations.map(({ latitude, longitude }) =>
      svg('circle', { r: 16, ...at(latitude, longitude), class: 'map-place' }),
    ),
    here,
  )
  const box = el('div', { class: 'world-map' }, map)
  const globe = globeIn(world)
  const render = () => {
    // At a site, the map shows where that is. A table for a lab stands at the site where the visit began.
    const station = world.station === WORK_TABLE ? siteId(bay ?? '') : world.station
    const visited = journey.locations.find(({ id, site }) => site && siteId(id) === station)
    const place = visited
      ? at(visited.latitude, visited.longitude)
      : at(world.value(globe, 'latitude') as number, world.value(globe, 'longitude') as number)
    for (const [key, value] of Object.entries(place)) here.setAttribute(key, String(value))
  }
  render()
  const unsubscribe = world.subscribe(render)
  root.append(box)

  const stops = journey.locations.flatMap((location) => [
    {
      // Going to a site opens the label of its place.
      ids: [location.id, siteId(location.id)],
      title: location.name,
      build: () =>
        storyWords(
          { ...location, origin: coordinates(location.latitude, location.longitude) },
          journey.sources,
          media,
        ),
    },
    ...(location.site?.points ?? []).map((point) => ({
      ids: [point.id],
      title: point.name,
      build: () =>
        storyWords(
          { ...point, origin: location.name, date: point.date ?? location.site?.period },
          journey.sources,
          media,
        ),
    })),
  ])
  const removeTour = mountTour(root, world, {
    label: 'Tour of the places',
    title: journey.title,
    summary: journey.summary,
    stops,
  })
  return () => {
    unsubscribe()
    box.remove()
    removeTour()
  }
}
