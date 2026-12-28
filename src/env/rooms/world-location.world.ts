import { tableRoom } from '../equipment/tabletop'
import { midSentence } from '../equipment/outfit'
import type { Thing } from '../interaction/world'
import {
  angleBetween,
  coordinates,
  EMPTY_JOURNEY,
  GLOBE,
  GLOBE_ROOM,
  globeIn,
  siteId,
  siteWords,
  WORLD_MAP,
} from '../places/journey'
import {
  hasLayers,
  layerControl,
  PIN,
  pinsIn,
  ROUTE,
  routeControls,
  ROUTE_LOOKS,
  routePlaces,
  simulateLayers,
} from '../places/layers'
import type { WorldModule } from '../registry'

const STEP = 5
/** A marker this close to the middle of the globe is named, in degrees. */
const NEAR = 10

/** The room with the globe, and a station for each site. Everything comes from the journey's content file. */
export const createWorld: WorldModule['createWorld'] = ({ bay, journey = EMPTY_JOURNEY, materials }) => {
  const pins = pinsIn(materials)
  const locations = journey.locations
  /** What can be found on the globe: the places of the journey and the pins of the lab. */
  const places = [...locations, ...pins]
  const goals = routePlaces(journey, materials)
  const routes = materials?.filter(({ equipment }) => equipment === ROUTE) ?? []
  const sites = locations.flatMap(({ site, ...location }) => (site ? [{ ...location, site }] : []))
  const world = tableRoom({
    // Pins and routes belong to the globe, and everything else has its own place.
    materials: materials?.filter(({ equipment }) => equipment !== PIN && equipment !== ROUTE),
    // A course names the location. Without a site, it is found on the globe.
    start: sites.some(({ id }) => id === bay) ? siteId(bay!) : GLOBE_ROOM,
    stations: [
      { id: GLOBE_ROOM, name: 'globe' },
      ...sites.map(({ id, name, site }) => ({
        id: siteId(id),
        name: `site “${name}”`,
        about: siteWords(site),
      })),
    ],
    things: [
      {
        id: GLOBE,
        equipment: GLOBE,
        name: 'globe',
        station: GLOBE_ROOM,
        about:
          'A globe as tall as a child, with blue seas and green land. Thin lines cross it every 30 degrees, and the equator is thicker. Turn it to bring a place to the middle. West and south are below zero.',
        controls: [
          {
            type: 'number',
            property: 'longitude',
            name: 'longitude',
            min: -180,
            max: 180,
            step: STEP,
            value: 0,
            unit: 'degrees',
          },
          {
            type: 'number',
            property: 'latitude',
            name: 'latitude',
            min: -90,
            max: 90,
            step: STEP,
            value: 0,
            unit: 'degrees',
          },
          ...(hasLayers(materials) ? [layerControl] : []),
        ],
      },
      {
        id: WORLD_MAP,
        name: 'world map',
        station: GLOBE_ROOM,
        about: `A flat map of the world on the wall. It shows every place at once, but it makes land near the poles look too wide.${
          places.length ? ` Marked on it: ${places.map(({ name }) => name).join(', ')}.` : ''
        }`,
      },
      ...locations.map(({ id, name, about, site }): Thing => ({
        id,
        name: `marker for ${name}`,
        about,
        station: GLOBE_ROOM,
        leadsTo: site && siteId(id),
      })),
      ...pins.map(({ id, name, material, latitude, longitude }): Thing => ({
        id,
        name: `pin for ${name}`,
        label: name,
        equipment: PIN,
        material,
        about: `A blue pin on the globe at ${coordinates(latitude, longitude)}.`,
        station: GLOBE_ROOM,
      })),
      ...routes.map(({ id, name }, i): Thing => ({
        id,
        name: midSentence(name),
        label: name,
        equipment: ROUTE,
        material: id,
        about: `A spool on the cabinet with a ${ROUTE_LOOKS[i % ROUTE_LOOKS.length]!.name} thread. The thread shows the shortest way between places, on the globe and on the map.`,
        station: GLOBE_ROOM,
        controls: routeControls(goals),
      })),
      ...sites.flatMap(({ id: location, site }) =>
        site.points.map(({ id, name, about }): Thing => ({ id, name, about, station: siteId(location) })),
      ),
    ],
  })

  const globe = globeIn(world)
  const middle = () => ({
    latitude: world.value(globe, 'latitude') as number,
    longitude: world.value(globe, 'longitude') as number,
  })
  const turnTo = (id: string | null) => {
    const location = places.find((other) => other.id === id)
    if (!location) return
    world.setValue(globe, 'latitude', Math.round(location.latitude))
    world.setValue(globe, 'longitude', Math.round(location.longitude))
    return location
  }
  world.addEffect(({ action, target, property }) => {
    if (action === 'inspect') {
      const location = turnTo(target)
      return location && { message: `It is at ${coordinates(location.latitude, location.longitude)}.` }
    }
    if (action !== 'set' || target !== globe || property === 'layer') return
    const at = middle()
    const [nearest] = places
      .map((location) => ({ name: location.name, distance: angleBetween(at, location) }))
      .sort((a, b) => a.distance - b.distance)
    const near = nearest && nearest.distance <= NEAR ? ` ${nearest.name} is near it.` : ''
    return { message: `The middle of the globe is at ${coordinates(at.latitude, at.longitude)}.${near}` }
  })
  // A lesson or a tour that points at a place turns the globe to it.
  let { pointed } = world
  world.subscribe(() => {
    if (world.pointed === pointed) return
    pointed = world.pointed
    turnTo(world.focus)
  })
  // After that, so that it reads where the globe has turned to.
  simulateLayers(world, globe, places, middle)
  return world
}
