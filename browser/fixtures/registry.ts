// Test page for the environment registry. The real study nook, with stand-ins for a classroom and a workshop.
import type { LearnerSpacePreference } from '../../src/engine/environment'
import { Stage } from '../../src/env/core/stage'
import { EnvironmentGuide, ROOMS, type RoomModule, type RoomRequest } from '../../src/env/registry'

const visits: { room: string; request: RoomRequest }[] = []
const downloads: string[] = []

/** The study nook under another name, recording each visit. */
function room(name: string) {
  return async (): Promise<RoomModule> => {
    downloads.push(name)
    const nook = await ROOMS['study-nook']()
    return {
      create(context, { variant, bay }) {
        visits.push({ room: name, request: { variant, bay } })
        return nook.create(context, {})
      },
    }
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
  { 'study-nook': room('study-nook'), classroom: room('classroom'), workshop: room('workshop') },
)

const registry = { guide, stage, preference, visits, downloads }
declare global {
  interface Window {
    registry: typeof registry
  }
}
window.registry = registry
