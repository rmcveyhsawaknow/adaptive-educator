// Test page for the environment registry. The real study nook, with stand-ins for a classroom and a workshop.
import { PlaceView } from '../../src/env/place-view'
import {
  EnvironmentGuide,
  ROOMS,
  type GuidePreference,
  type Room,
  type RoomChoices,
  type RoomRequest,
} from '../../src/env/registry'

const visits: { room: string; request: RoomRequest }[] = []
const downloads: string[] = []
/** Rooms whose next download of the scene, or of the world, fails. */
const offline = new Set<string>()
const noWorld = new Set<string>()

/** The study nook under another name, recording each visit. */
function room(name: string): Room {
  const nook = ROOMS['study-nook']
  return {
    choices: nook.choices,
    async world() {
      if (noWorld.delete(name)) throw new Error('offline')
      return nook.world()
    },
    async scene() {
      downloads.push(name)
      if (offline.delete(name)) throw new Error('offline')
      const { create } = await nook.scene()
      return {
        create(context, request, world) {
          visits.push({ room: name, request })
          return create(context, request, world)
        },
      }
    },
  }
}

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const saved: [RoomChoices, string?][] = []
const preference: GuidePreference = { space: 'private' }
const canvas = element<HTMLCanvasElement>('stage')
const view = new PlaceView({
  view: element('view'),
  canvas,
  overlay: element('overlay'),
  panel: element('panel'),
})
const guide = new EnvironmentGuide(
  view,
  () => preference,
  (...choice) => saved.push(choice),
  {
    'study-nook': room('study-nook'),
    classroom: { ...room('classroom'), follows: ['gradeBand'] },
    workshop: room('workshop'),
    // The real museum, under a name that leaves the tests free to ask for a room that is not built.
    'world-location': ROOMS.museum,
  },
)

const registry = { guide, view, canvas, preference, visits, downloads, offline, noWorld, saved }
declare global {
  interface Window {
    registry: typeof registry
  }
}
window.registry = registry
