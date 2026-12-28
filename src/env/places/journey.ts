import type { Course, Exhibit } from '../../schema/content'
import type { World } from '../interaction/world'

// Places on the globe, as content describes them. No three.js here.

export interface Journey {
  id: string
  title: string
  summary: string
  sources: Course['sources']
  locations: Location[]
}

/** A marker on the globe. Its label works like the one of an exhibit. */
export interface Location extends Omit<Exhibit, 'form' | 'origin'> {
  /** Degrees north. South is negative. */
  latitude: number
  /** Degrees east. West is negative. */
  longitude: number
  /** Set when the learner can go there. */
  site?: Site
}

export type Land = 'desert' | 'grass' | 'forest' | 'rock' | 'snow'

/**
 * A simplified outdoor place. Positions are in meters from the middle of the view: `x` to the right and `z`
 * away from the learner, who stands at -8. A large thing moves back until it no longer blocks the view.
 */
export interface Site {
  land: Land
  water?: 'river' | 'sea' | 'lake'
  time?: 'day' | 'evening'
  /** When it is, as a label puts it, such as "About 2500 BCE". */
  period?: string
  /** What stands around, without words of its own. */
  scenery?: { form: string; x: number; z: number; height?: number }[]
  /** What the learner can look at closely. */
  points: Point[]
}

export interface Point extends Omit<Exhibit, 'origin'> {
  x: number
  z: number
  /** In meters. Each form has a usual height. */
  height?: number
}

const LAND_WORDS: Record<Land, string> = {
  desert: 'Sand stretches to low hills',
  grass: 'Light green grassland stretches to low hills',
  forest: 'Dark green ground stretches to low hills',
  rock: 'Bare gray rock stretches to low hills',
  snow: 'Snow stretches to low hills',
}
const WATER_WORDS = {
  river: ', and a river crosses in front of you',
  sea: ', and beyond the shore lies the sea',
  lake: ', and beyond the shore lies a wide lake',
}

/** Water that ends the land, which a sea and a lake do in the same way. */
export const isOpen = (water: Site['water']): boolean => water === 'sea' || water === 'lake'

/** What the site looks like besides its points, for anyone who cannot see it. */
export function siteWords({ land, water, time = 'day', scenery = [] }: Site): string {
  const around = [...new Set(scenery.map(({ form }) => form.replace('-', ' ')))]
  return [
    time === 'evening' ? 'It is evening, and the sky is orange.' : 'It is day, and the sky is light blue.',
    `${isOpen(water) ? LAND_WORDS[land].replace('stretches to low hills', 'covers the ground') : LAND_WORDS[land]}${water ? WATER_WORDS[water] : ''}.`,
    around.length > 0 && `Also in view: ${around.join(', ')}.`,
  ]
    .filter(Boolean)
    .join(' ')
}

/** Shown when a course has no journey of its own yet. */
export const EMPTY_JOURNEY: Journey = {
  id: 'plain-globe',
  title: 'World',
  summary: 'Turn the globe and find your way by latitude and longitude.',
  sources: [],
  locations: [],
}

export const GLOBE_ROOM = 'globe-room'
export const GLOBE = 'globe'
/** The id of the globe in this world. A lab can give it another one. */
export const globeIn = (world: World) =>
  world.things.find(({ equipment }) => equipment === GLOBE)?.id ?? GLOBE
export const WORLD_MAP = 'world-map'

/** The station of a location's site. Lessons use the id of the location, so authors never see this one. */
export const siteId = (location: string) => `${location}-site`

const side = (value: number, positive: string, negative: string) =>
  `${Number(Math.abs(value).toFixed(1))}°${value === 0 ? '' : ` ${value > 0 ? positive : negative}`}`

/** Such as "30° N, 31.1° E". */
export const coordinates = (latitude: number, longitude: number): string =>
  `${side(latitude, 'N', 'S')}, ${side(longitude, 'E', 'W')}`

/** The angle between two places as seen from the middle of the Earth, in degrees. */
export function angleBetween(
  a: Pick<Location, 'latitude' | 'longitude'>,
  b: Pick<Location, 'latitude' | 'longitude'>,
): number {
  const rad = Math.PI / 180
  const [lat1, lat2] = [a.latitude * rad, b.latitude * rad]
  const cosine =
    Math.sin(lat1) * Math.sin(lat2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.cos((a.longitude - b.longitude) * rad)
  return Math.acos(Math.min(1, Math.max(-1, cosine))) / rad
}
