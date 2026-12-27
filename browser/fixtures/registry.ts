// Test page for the environment registry. The real study nook, with stand-ins for a classroom and a workshop.
import type { LearnerSpacePreference } from '../../src/engine/environment'
import { Stage } from '../../src/env/core/stage'
import { EnvironmentGuide, ROOMS, type Room, type RoomRequest } from '../../src/env/registry'

const visits: { room: string; request: RoomRequest }[] = []
const downloads: string[] = []
/** Rooms whose next download fails. */
const offline = new Set<string>()

/** The study nook under another name, recording each visit. */
function room(name: string): Room {
  const nook = ROOMS['study-nook']
  return {
    world: nook.world,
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
const preference: LearnerSpacePreference = { space: 'private' }
const canvas = element<HTMLCanvasElement>('stage')
const stage = new Stage(canvas)
const guide = new EnvironmentGuide(
  stage,
  { canvas, overlay: element('overlay'), panel: element('panel') },
  () => preference,
  {
    'study-nook': room('study-nook'),
    classroom: { ...room('classroom'), followsGradeBand: true },
    workshop: room('workshop'),
  },
)

const registry = { guide, stage, preference, visits, downloads, offline }
declare global {
  interface Window {
    registry: typeof registry
  }
}
window.registry = registry
