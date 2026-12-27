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

/** The most expensive station of a room, and the median time its scripts need for one frame. */
async function measure(id: EnvironmentId, variant?: string) {
  const room = ROOMS[id]!
  const [{ createWorld }, { create }] = await Promise.all([room.world(), room.scene()])
  // These two are empty without content. The samples fill them to their limits.
  const request = {
    variant,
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
  const cost = { drawCalls: 0, triangles: 0, textureMegabytes: textureMegabytes(scene), scriptMs: 0 }
  for (const station of world.stations) {
    if (station.id !== world.station) world.perform(`travel:${station.id}`)
    for (let i = 0; i < 12; i++) stage.step(100) // arrive
    const times: number[] = []
    for (let i = 0; i < 40; i++) {
      const start = performance.now()
      stage.step(16)
      times.push(performance.now() - start)
      if (i % 5 === 4) await new Promise(requestAnimationFrame) // let the graphics process catch up
    }
    const { drawCalls, triangles } = stage.stats
    cost.drawCalls = Math.max(cost.drawCalls, drawCalls)
    cost.triangles = Math.max(cost.triangles, triangles)
    cost.scriptMs = Math.max(cost.scriptMs, times.sort((a, b) => a - b)[times.length >> 1])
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
