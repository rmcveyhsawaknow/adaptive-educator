import { el } from '../../ui'
import { WORK_TABLE } from '../equipment/order'
import type { World } from '../interaction/world'
import type { RoomRequest } from '../registry'
import { mountTour, storyWords } from '../tour'
import { coordinates, EMPTY_JOURNEY, globeIn, siteId } from './journey'
import { LAND, MAP } from './land'
import { fanOut } from './pins'
import { layerKey, mapShapes, mapState, pinsIn, routePlaces, type Layer } from './layers'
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
  { bay, journey = EMPTY_JOURNEY, materials, media, listen }: RoomRequest,
): () => void {
  const at = (latitude: number, longitude: number) => ({
    cx: ((longitude + 180) / 360) * MAP.width,
    cy: ((90 - latitude) / 180) * MAP.height,
  })
  const places = [...journey.locations, ...pinsIn(materials)].map(({ latitude, longitude }) =>
    at(latitude, longitude),
  )
  const heads = fanOut(
    places.map(({ cx, cy }) => ({ x: cx, y: cy })),
    58,
  ).map(({ x, y }) => ({ x: Math.min(Math.max(x, 20), MAP.width - 20), y }))
  // The list of actions and the label say the same in words, so the map is for the eyes only.
  const here = svg('circle', { r: 38, class: 'map-here' })
  const map = svg('svg', { viewBox: `0 0 ${MAP.width} ${MAP.height}`, 'aria-hidden': 'true' })
  const overlay = svg('g', {})
  const land = svg('clipPath', { id: 'map-land' })
  land.append(svg('path', { d: LAND }))
  map.append(
    land,
    svg('path', { d: LAND, class: 'map-land' }),
    overlay,
    svg('path', { d: LAND, class: 'map-coast' }),
    svg('path', {
      d: `M0 ${MAP.height / 2}H${MAP.width}M${MAP.width / 2} 0V${MAP.height}`,
      class: 'map-lines',
    }),
    ...places.flatMap(({ cx, cy }, i) => {
      const { x, y } = heads[i]!
      const place = svg('circle', { r: 16, cx: x, cy: y, class: 'map-place' })
      return x === cx && y === cy
        ? [place]
        : [svg('path', { d: `M${cx} ${cy}L${x} ${y}`, class: 'map-needle' }), place]
    }),
    here,
  )
  const key = el('ul', { class: 'map-key', role: 'list' })
  const box = el('div', { class: 'world-map' }, map, key)
  const globe = globeIn(world)
  const goals = routePlaces(journey, materials)
  let drawn: string | undefined
  const renderMap = () => {
    const now = mapState(world, globe)
    if (now === drawn) return
    drawn = now
    const shapes = mapShapes(world, globe, goals)
    map.classList.toggle('has-layer', shapes.length > 0)
    overlay.replaceChildren(
      ...shapes.map(({ d, fill = 'none', line = 'none', width = 0, onLand }) =>
        svg('path', {
          d,
          fill,
          stroke: line,
          'stroke-width': width,
          ...(onLand && { 'clip-path': 'url(#map-land)' }),
        }),
      ),
    )
    const colors = layerKey((world.value(globe, 'layer') as Layer | undefined) ?? 'map')
    key.hidden = !colors.length
    key.replaceChildren(
      ...colors.map(({ color, label }) => {
        const swatch = el('span', { class: 'map-swatch', 'aria-hidden': 'true' })
        swatch.style.background = color
        return el('li', {}, swatch, label)
      }),
    )
  }
  const render = () => {
    renderMap()
    // At a site, the map shows where that is. A table for a lab stands at the site where the visit began.
    const station = world.station === WORK_TABLE ? siteId(bay ?? '') : world.station
    const visited = journey.locations.find(({ id, site }) => site && siteId(id) === station)
    const [latitude, longitude] = ['latitude', 'longitude'].map((key) => world.value(globe, key) as number)
    // Looking closely at a marker turns the globe to it. The ring is then around its pin, which may stand aside.
    const shown =
      visited ??
      journey.locations.find(
        (location) =>
          Math.round(location.latitude) === latitude && Math.round(location.longitude) === longitude,
      )
    const pin = shown && heads[journey.locations.indexOf(shown)]!
    const place = pin ? { cx: pin.x, cy: pin.y } : at(latitude!, longitude!)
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
      say: location.story,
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
      say: point.story,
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
    listen,
  })
  return () => {
    unsubscribe()
    box.remove()
    removeTour()
  }
}
