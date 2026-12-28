import type { Control, World } from '../interaction/world'
import type { Lab } from '../../schema/content'
import { angleBetween, GLOBE, type Journey } from './journey'
import { LAND, MAP } from './land'
import { CITIES, CLIMATE_CELLS, PLATE_OUTLINES } from './layer-data'

// What a lab can show on the globe besides land and sea: layers, pins of its own and routes. No three.js here.
// The globe and both flat maps draw the same shapes.

export interface Point {
  latitude: number
  longitude: number
}
type Materials = Lab['materials']

/** An SVG path on the map of `land.ts`. */
export interface Shape {
  d: string
  fill?: string
  line?: string
  width?: number
  /** It belongs to land, so it ends at the coast. */
  onLand?: boolean
}

export const LAYERS = [
  { value: 'map', label: 'the plain map' },
  { value: 'climate', label: 'climates' },
  { value: 'population', label: 'large cities' },
  { value: 'plates', label: 'plates of the crust' },
] as const
export type Layer = (typeof LAYERS)[number]['value']

export const layerControl: Control = {
  type: 'choice',
  property: 'layer',
  name: 'map on the globe',
  options: [...LAYERS],
  value: 'map',
}
/** Whether the lab gave its globe the layers. */
export const hasLayers = (materials: Materials = []) =>
  materials.some(({ equipment, values }) => equipment === GLOBE && !!values?.layers)

type Ring = [number, number][]

/** The points of an SVG path like that of `LAND`: each ring starts at a place and goes on from there. */
const ringsOf = (path: string): Ring[] =>
  path
    .split('M')
    .slice(1)
    .map((ring) => {
      const numbers = (ring.match(/-?\d+/g) ?? []).map(Number)
      let [x, y] = [0, 0]
      return Array.from({ length: numbers.length / 2 }, (_, i): [number, number] => [
        (x += numbers[2 * i]!),
        (y += numbers[2 * i + 1]!),
      ])
    })
const isIn = (ring: Ring, x: number, y: number): boolean =>
  ring.reduce((inside, [x1, y1], i) => {
    const [x2, y2] = ring[(i + 1) % ring.length]!
    const crosses = y1 > y !== y2 > y && x < x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)
    return crosses ? !inside : inside
  }, false)

let coasts: Ring[] | undefined
/** On land, or less than a degree from it, as the globe is turned in whole degrees. */
function isLand(point: Point): boolean {
  coasts ??= ringsOf(LAND)
  const [x, y] = onMap(point)
  // Not exactly on a corner of an outline
  const around = [-3.5, 0.003, 3.5]
  return around.some((dx) =>
    around.some((dy) => coasts!.filter((ring) => isIn(ring, x + dx, y + dy)).length % 2 === 1),
  )
}

// --- Climates ---

const CLIMATES = {
  t: { value: 'tropical', color: '#2f7d5b', key: 'dark green', words: 'tropical, warm all year' },
  d: { value: 'dry', color: '#e3b04f', key: 'yellow', words: 'dry, with little rain or snow' },
  m: {
    value: 'mild',
    color: '#b4d47c',
    key: 'light green',
    words: 'mild, with winters that are not very cold',
  },
  c: {
    value: 'cold-winters',
    color: '#8f7fbf',
    key: 'purple',
    words: 'one with cold winters and warmer summers',
  },
  p: { value: 'polar', color: '#f4f8fa', key: 'white', words: 'polar, cold even in summer' },
} as const
type Climate = keyof typeof CLIMATES
/** In degrees. */
const CELL = 2

let cells: string[] | undefined
/**
 * One string for each row, with a letter for each cell. Cells along the coast take the climate beside them, so that
 * the land is filled up to its edge.
 */
function climateRows(): string[] {
  if (cells) return cells
  let rows = CLIMATE_CELLS.split('/').map((row) =>
    row.replace(/(\d+)(\D)/g, (_, times: string, letter: string) => letter.repeat(Number(times))),
  )
  for (let i = 0; i < 2; i++)
    rows = rows.map((row, r) =>
      [...row]
        .map((letter, c) => {
          if (letter !== '.') return letter
          const around = [row[c - 1], row[c + 1], rows[r - 1]?.[c], rows[r + 1]?.[c]]
          return around.find((other) => other && other !== '.') ?? '.'
        })
        .join(''),
    )
  return (cells = rows)
}

/** "sea" away from land, and "unknown" on an island that is too small for the map. */
export function climateAt(point: Point): string {
  if (!isLand(point)) return 'sea'
  const rows = climateRows()
  const row = rows[Math.min(rows.length - 1, Math.floor((90 - point.latitude) / CELL))]!
  const letter = row[Math.floor((point.longitude + 180) / CELL) % row.length] as Climate | '.'
  return letter === '.' ? 'unknown' : CLIMATES[letter].value
}

function climateShapes(): Shape[] {
  const rows = climateRows()
  const size = CELL * 5
  return Object.entries(CLIMATES).map(([letter, { color }]) => ({
    fill: color,
    onLand: true,
    // A little overlap hides the seams between rows.
    d: rows
      .flatMap((row, r) =>
        [...row.matchAll(new RegExp(`${letter}+`, 'g'))].map(
          ({ index, 0: run }) =>
            `M${index * size} ${r * size}h${run.length * size + 1}v${size + 1}h${-run.length * size - 1}z`,
        ),
      )
      .join(''),
  }))
}

// --- Large cities ---

/** How far away a city counts as near: 9 degrees, or 1,000 kilometers. */
const NEAR = 9
let cities: (Point & { millions: number })[] | undefined
const largeCities = () =>
  (cities ??= CITIES.split(' ').map((city) => {
    const [latitude, longitude, millions] = city.split(',').map(Number) as [number, number, number]
    return { latitude, longitude, millions }
  }))
export const citiesNear = (point: Point): number =>
  largeCities().filter((city) => angleBetween(point, city) <= NEAR).length

const onMap = ({ latitude, longitude }: Point) =>
  [(longitude + 180) * (MAP.width / 360), (90 - latitude) * (MAP.height / 180)] as const

// --- Plates ---

const PLATE_COLORS = ['#d98f6c', '#7fa7c9', '#c9b45e', '#8fb98a', '#b58bb5']
/** Neighbors never share a color. */
const PLATE_LOOKS: Record<string, number> = {
  Eurasian: 0,
  Australian: 3,
  African: 2,
  Pacific: 1,
  'North American': 3,
  'South American': 4,
  'Philippine Sea': 2,
  Antarctic: 0,
  Nazca: 2,
  Cocos: 4,
  Caribbean: 0,
  Scotia: 1,
  Indian: 1,
  Arabian: 4,
  'Juan de Fuca': 0,
}
let outlines: { name: string; rings: Ring[] }[] | undefined
const plates = () =>
  (outlines ??= Object.entries(PLATE_OUTLINES).map(([name, path]) => ({ name, rings: ringsOf(path) })))

export function plateAt(point: Point): string {
  // Just inside the map, as its edges belong to the outlines.
  const [x, y] = onMap(point)
  const [px, py] = [
    Math.min(MAP.width - 0.51, Math.max(0.51, x)) + 0.003,
    Math.min(MAP.height - 0.51, Math.max(0.51, y)) + 0.007,
  ]
  return plates().find(({ rings }) => rings.some((ring) => isIn(ring, px, py)))?.name ?? 'unknown'
}

/** Whether another plate begins within about 500 kilometers. */
export function isNearEdge(point: Point): boolean {
  const own = plateAt(point)
  return Array.from({ length: 16 }, (_, i) => (i / 8) * Math.PI).some((turn) =>
    [2.5, 5].some((away) => plateAt(beside(point, turn, away)) !== own),
  )
}

function plateShapes(): Shape[] {
  // The sides of the map are no edges of plates.
  const isSide = ([x1, y1]: [number, number], [x2, y2]: [number, number]) =>
    (x1 === x2 && (x1 === 0 || x1 === MAP.width)) || (y1 === y2 && (y1 === 0 || y1 === MAP.height))
  const edges = plates()
    .flatMap(({ rings }) => rings)
    .flatMap((ring) =>
      ring.map((from, i) => {
        const to = ring[(i + 1) % ring.length]!
        return isSide(from, to) ? '' : `M${from.join(' ')}L${to.join(' ')}`
      }),
    )
  return [
    ...plates().map(({ name }) => ({
      d: PLATE_OUTLINES[name]!,
      fill: PLATE_COLORS[PLATE_LOOKS[name] ?? 0]!,
    })),
    { d: edges.join(''), line: '#7a2f22', width: 6 },
  ]
}

// --- All layers ---

export function layerShapes(layer: Layer): Shape[] {
  if (layer === 'climate') return climateShapes()
  if (layer === 'plates') return plateShapes()
  if (layer === 'map') return []
  const dots = largeCities().map((city) => {
    const [x, y] = onMap(city)
    const r = Math.round(3 + 1.6 * Math.sqrt(city.millions))
    return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
  })
  return [{ d: dots.join(''), fill: '#8a2b3a', line: '#fff', width: 1 }]
}

/** What the colors stand for. Plates have too many to list, so their names are read at the middle. */
export const layerKey = (layer: Layer): { color: string; key: string; label: string }[] =>
  layer === 'climate'
    ? Object.values(CLIMATES).map(({ color, key, value }) => ({
        color,
        key,
        label: value.replace('-', ' '),
      }))
    : layer === 'population'
      ? [{ color: '#8a2b3a', key: 'dots', label: 'cities with a million people or more' }]
      : layer === 'plates'
        ? [{ color: '#7a2f22', key: 'dark lines', label: 'edges of plates' }]
        : []

/** What a layer shows at a place, as a full sentence. */
export function layerWords(layer: Layer, point: Point): string {
  if (layer === 'climate') {
    const climate = climateAt(point)
    const { words } = Object.values(CLIMATES).find(({ value }) => value === climate) ?? {}
    if (words) return `The climate there is ${words}.`
    return climate === 'sea'
      ? 'That is the sea.'
      : 'This map does not say which climate this small island has.'
  }
  if (layer === 'population') {
    const many = citiesNear(point)
    return `${many === 1 ? 'One large city is' : `${many || 'No'} large cities are`} within 1,000 kilometers of it.`
  }
  if (layer === 'plates')
    return `It is on the ${plateAt(point)} plate, ${isNearEdge(point) ? 'near an edge' : 'far from its edges'}.`
  return ''
}

// --- Pins and routes ---

export const PIN = 'map-pin'
export const ROUTE = 'route'
export interface Place extends Point {
  id: string
  name: string
}

/** The pins of a lab. */
export const pinsIn = (materials: Materials = []): (Place & { material: string })[] =>
  materials.flatMap(({ id, name, equipment, values }) =>
    equipment === PIN
      ? [{ id, name, material: id, latitude: values?.latitude ?? 0, longitude: values?.longitude ?? 0 }]
      : [],
  )
/** Where a route can go: to the pins of the lab, or to the places of the journey when it has none. */
export function routePlaces(journey: Pick<Journey, 'locations'>, materials?: Materials): Place[] {
  const pins = pinsIn(materials)
  return pins.length ? pins : journey.locations
}

export const ROUTE_LOOKS = [
  { name: 'red', color: '#e0402f' },
  { name: 'black', color: '#20242a' },
  { name: 'violet', color: '#7b2fa0' },
] as const
export const NOWHERE = 'none'
export const STOPS = [
  { property: 'from', name: 'start', none: 'nowhere yet' },
  { property: 'via', name: 'stop on the way', none: 'no place' },
  { property: 'to', name: 'end', none: 'nowhere yet' },
] as const

export const routeControls = (places: readonly Place[]): Control[] =>
  STOPS.map(({ property, name, none }) => ({
    type: 'choice',
    property,
    name,
    options: [
      { value: NOWHERE, label: none },
      ...places.map(({ id, name }) => ({ value: id, label: name })),
    ],
    value: NOWHERE,
  }))

/** The places of a route, in order. There are none without a start and an end, or when it goes nowhere. */
export function stopsOf(world: World, id: string, places: readonly Place[]): Place[] {
  const [from, via, to] = STOPS.map(({ property }) =>
    places.find((place) => place.id === world.value(id, property)),
  )
  if (!from || !to) return []
  // A stop at the start or at the end is no stop on the way.
  const stops = via && via !== from && via !== to ? [from, via, to] : [from, to]
  return stops.length === 2 && from === to ? [] : stops
}

const KILOMETERS = (6371 * Math.PI) / 180
export const lengthOfRoute = (stops: readonly Point[]): number =>
  Math.round(
    stops.slice(1).reduce((sum, stop, i) => sum + angleBetween(stops[i]!, stop), 0) * (KILOMETERS / 10),
  ) * 10

const rad = Math.PI / 180
const WINDS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest']
/** The direction in which the shortest way to a place begins. */
export function heading(from: Point, to: Point): string {
  // From a pole there is only one direction.
  if (Math.abs(from.latitude) > 89.9) return from.latitude > 0 ? 'south' : 'north'
  const [a, b] = [from.latitude * rad, to.latitude * rad]
  const turn = (to.longitude - from.longitude) * rad
  const angle = Math.atan2(
    Math.sin(turn) * Math.cos(b),
    Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(turn),
  )
  return WINDS[(Math.round(angle / (45 * rad)) + 8) % 8]!
}

/** The place that lies so many degrees away in a direction. */
function beside({ latitude, longitude }: Point, turn: number, away: number): Point {
  const [lat, far] = [latitude * rad, away * rad]
  const there = Math.asin(Math.sin(lat) * Math.cos(far) + Math.cos(lat) * Math.sin(far) * Math.cos(turn))
  const across = Math.atan2(
    Math.sin(turn) * Math.sin(far) * Math.cos(lat),
    Math.cos(far) - Math.sin(lat) * Math.sin(there),
  )
  return { latitude: there / rad, longitude: ((longitude + across / rad + 540) % 360) - 180 }
}

/** The shortest way over the ground, as a line on the map. It has a gap where it crosses the side of the map. */
export function routeLine(places: readonly Point[]): string {
  // Between opposite sides of the Earth every way is as short, so it goes by way of a pole, or of the equator.
  const stops = places.flatMap((place, i) => {
    const before = places[i - 1]
    if (!before || angleBetween(before, place) < 179.9) return [place]
    const isPole = Math.abs(place.latitude) > 80
    return [isPole ? { latitude: 0, longitude: before.longitude } : { latitude: 90, longitude: 0 }, place]
  })
  const steps = 48
  const unit = ({ latitude, longitude }: Point) => {
    const [lat, lon] = [latitude * rad, longitude * rad]
    return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)] as const
  }
  const points = stops.slice(1).flatMap((stop, i) => {
    const [a, b] = [unit(stops[i]!), unit(stop)]
    const angle = angleBetween(stops[i]!, stop) * rad
    if (angle < 1e-6) return []
    return Array.from({ length: steps + 1 }, (_, k) => {
      const [p, q] = [Math.sin((1 - k / steps) * angle), Math.sin((k / steps) * angle)]
      const [x, y, z] = a.map((value, n) => value * p + b[n]! * q) as [number, number, number]
      return onMap({ latitude: Math.atan2(z, Math.hypot(x, y)) / rad, longitude: Math.atan2(y, x) / rad })
    })
  })
  return points
    .map(([x, y], i) => {
      const before = points[i - 1]
      const starts = !before || Math.abs(before[0] - x) > MAP.width / 2
      return `${starts ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join('')
}

/** Everything that lies on the plain map now, for the globe and the flat maps. */
export function mapShapes(world: World, globe: string, places: readonly Place[]): Shape[] {
  const routes = world.things.filter(({ equipment }) => equipment === ROUTE)
  return [
    ...layerShapes((world.value(globe, 'layer') as Layer | undefined) ?? 'map'),
    ...routes.flatMap(({ id }, i) => {
      const d = routeLine(stopsOf(world, id, places))
      if (!d || world.isHidden(id)) return []
      return [
        { d, line: '#fff', width: 14 },
        { d, line: ROUTE_LOOKS[i % ROUTE_LOOKS.length]!.color, width: 8 },
      ]
    }),
  ]
}
/** Changes when the shapes do. */
export const mapState = (world: World, globe: string): string =>
  [
    world.value(globe, 'layer'),
    ...world.things
      .filter(({ equipment }) => equipment === ROUTE)
      .flatMap(({ id }) => [world.isHidden(id), ...STOPS.map(({ property }) => world.value(id, property))]),
  ].join()

/** Works out what the layers and the routes show, and tells it. Call it after `at` gives the middle of the globe. */
export function simulateLayers(
  world: World,
  globe: string,
  places: readonly Place[],
  at: () => Point,
): void {
  const shows = world.thing(globe).controls?.some(({ property }) => property === 'layer')
  const layer = () => (world.value(globe, 'layer') ?? 'map') as Layer
  const routes = world.things.filter(({ equipment }) => equipment === ROUTE).map(({ id }) => id)
  if (!shows && !routes.length) return
  const settle = () => {
    if (shows) {
      const middle = at()
      world.setValue(globe, 'climate', climateAt(middle))
      world.setValue(globe, 'cities', citiesNear(middle))
      world.setValue(globe, 'plate', plateAt(middle).toLowerCase().replaceAll(' ', '-'))
      world.setValue(globe, 'near-edge', isNearEdge(middle))
      const key = layerKey(layer())
      world.setNote(globe, key.map(({ key, label }) => `${key}: ${label}`).join('; '))
    }
    for (const id of routes) {
      const stops = stopsOf(world, id, places)
      const far = lengthOfRoute(stops)
      world.setValue(id, 'kilometers', far)
      world.setValue(id, 'direction', stops.length ? heading(stops[0]!, stops[1]!) : NOWHERE)
      world.setNote(
        id,
        stops.length
          ? `it goes ${way(stops)}, ${far < 10 ? 'less than 10' : `about ${far.toLocaleString('en-US')}`} kilometers`
          : '',
      )
    }
  }
  settle()
  world.subscribe((outcome) => {
    if (!outcome) settle()
  })
  world.addEffect(({ action, target, property }) => {
    if (action === 'travel') return undefined
    settle()
    if (action === 'set' && routes.includes(target)) {
      const note = world.noteOf(target)
      if (!note) return { message: 'It needs a start and an end that are not the same.' }
      return {
        message: `${note[0]!.toUpperCase()}${note.slice(1)}. The shortest way sets off to the ${world.value(target, 'direction')}.`,
      }
    }
    if (!shows || layer() === 'map') return undefined
    const turned = action === 'set' && target === globe
    if (!turned && !(action === 'inspect' && places.some(({ id }) => id === target))) return undefined
    const key =
      property === 'layer'
        ? `${layerKey(layer())
            .map(({ key, label }) => `${key} for ${label}`)
            .join(', ')}. `
        : ''
    return { message: `${key[0]?.toUpperCase() ?? ''}${key.slice(1)}${layerWords(layer(), at())}` }
  })
}

const way = (stops: readonly Place[]) =>
  [`from ${stops[0]!.name}`, stops.length > 2 && `by way of ${stops[1]!.name}`, `to ${stops.at(-1)!.name}`]
    .filter(Boolean)
    .join(' ')
