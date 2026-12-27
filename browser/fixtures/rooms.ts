// Test page that measures what each room in the registry costs to draw, from every station in it.
import { Mesh, Texture, type Scene } from 'three'
import type { EnvironmentId } from '../../src/engine/environment'
import { Stage } from '../../src/env/core/stage'
import { interactive } from '../../src/env/interaction/interactive'
import { ROOMS } from '../../src/env/registry'
import { JOURNEY } from './journey'
import { MATERIALS } from './materials'
import { media, WING } from './wing'

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const canvas = element<HTMLCanvasElement>('stage')
const host = { canvas, overlay: element('overlay'), panel: element('panel') }
const stage = new Stage(canvas, { quality: 'high' })

/** Memory for textures on the graphics card, at four bytes per pixel plus a third for smaller copies. */
function textureMegabytes(scene: Scene): number {
  const textures = new Set<Texture>()
  scene.traverse((node) => {
    if (!(node instanceof Mesh)) return
    for (const material of [node.material].flat()) {
      for (const value of Object.values(material)) if (value instanceof Texture) textures.add(value)
    }
  })
  let bytes = 0
  for (const { image, generateMipmaps } of textures) {
    const { width = 0, height = 0 } = (image ?? {}) as { width?: number; height?: number }
    bytes += width * height * 4 * (generateMipmaps ? 4 / 3 : 1)
  }
  return bytes / 1024 ** 2
}

/** Script time counts four times, because a slow phone needs about that much longer than a build machine. */
const SLOWDOWN = 4
/** Frames in one round. The clock of the browser is too coarse to time a single one. */
const FRAMES = 5

/**
 * The most expensive station of a room, and the time its scripts need for one frame. That is the fastest of several
 * rounds: other work on the machine can only make a round slower, and says nothing about the room. `burden` adds that
 * many milliseconds of work to each frame, to show that a slow room is noticed.
 */
async function measure(id: EnvironmentId, burden = 0) {
  const room = ROOMS[id]!
  const [{ createWorld }, { create }] = await Promise.all([room.world(), room.scene()])
  // These two are empty without content. The samples fill them to their limits.
  const request = {
    // A full work table, in the rooms that have one only for labs. The others show all of their own equipment.
    ...(!['workshop', 'science-lab'].includes(id) && { materials: MATERIALS }),
    ...(id === 'museum' && { wing: WING, media }),
    ...(id === 'world-location' && { journey: JOURNEY }),
  }
  const world = createWorld(request)
  let scene!: Scene
  await stage.goTo(
    interactive(async (context) => {
      const environment = await create(context, request, world)
      scene = environment.scene
      return environment
    }, host),
  )
  stage.pause()
  if (burden > 0) {
    scene.onBeforeRender = () => {
      for (const end = performance.now() + burden; performance.now() < end;);
    }
  }
  const cost = { drawCalls: 0, triangles: 0, textureMegabytes: textureMegabytes(scene), scriptMs: 0 }
  for (const station of world.stations) {
    if (station.id !== world.station) world.perform(`travel:${station.id}`)
    for (let i = 0; i < 12; i++) stage.step(100) // arrive
    let best = Infinity
    for (let i = 0; i < 12; i++) {
      const start = performance.now()
      for (let frame = 0; frame < FRAMES; frame++) stage.step(16)
      best = Math.min(best, (performance.now() - start) / FRAMES)
      await new Promise(requestAnimationFrame) // let the graphics process catch up
    }
    const { drawCalls, triangles } = stage.stats
    cost.drawCalls = Math.max(cost.drawCalls, drawCalls)
    cost.triangles = Math.max(cost.triangles, triangles)
    cost.scriptMs = Math.max(cost.scriptMs, best * SLOWDOWN)
  }
  return cost
}

const rooms = { measure }
declare global {
  interface Window {
    rooms: typeof rooms
  }
}
window.rooms = rooms
