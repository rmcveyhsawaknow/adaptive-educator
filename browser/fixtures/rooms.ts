// Test page that measures what each room in the registry costs to draw, from every station in it.
import { Mesh, Texture, type Scene } from 'three'
import { NAMED_ROOMS, type EnvironmentId } from '../../src/engine/environment'
import { STUDY_STAND } from '../../src/env/equipment/order'
import { Stage } from '../../src/env/core/stage'
import { interactive } from '../../src/env/interaction/interactive'
import type { QualityTier } from '../../src/env/core/quality'
import { loadScene, openWorld, ROOMS } from '../../src/env/registry'
import type { StudyModel } from '../../src/schema/content'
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

/** Waits until the detailed copy of a model has taken the place of the light one. */
async function detailed(scene: Scene): Promise<void> {
  const points = () => {
    let count = 0
    scene.traverse((node) => {
      if (node instanceof Mesh && node.userData.part) count += node.geometry.attributes.position.count
    })
    return count
  }
  const before = points()
  while (points() === before) await new Promise((done) => setTimeout(done, 50))
}

/** Script time counts four times, because a slow phone needs about that much longer than a build machine. */
const SLOWDOWN = 4
/** Frames in one round. The clock of the browser is too coarse to time a single one. */
const FRAMES = 5

/** Rounds. Enough to have a quiet one also on a busy machine. */
const ROUNDS = 24

/** Waits until the graphics process has drawn everything. Reading a pixel does that. */
function drawn(gl: WebGL2RenderingContext) {
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
}

/** Makes every draw call one of no triangles, or takes that back. */
function emptyDraws(gl: WebGL2RenderingContext, empty: boolean) {
  const { drawElements, drawArrays, drawElementsInstanced, drawArraysInstanced } =
    WebGL2RenderingContext.prototype
  Object.assign(
    gl,
    empty
      ? {
          drawElements: (mode: number, _: number, type: number, offset: number) =>
            drawElements.call(gl, mode, 0, type, offset),
          drawArrays: (mode: number, first: number) => drawArrays.call(gl, mode, first, 0),
          drawElementsInstanced: (
            mode: number,
            _: number,
            type: number,
            offset: number,
            instances: number,
          ) => drawElementsInstanced.call(gl, mode, 0, type, offset, instances),
          drawArraysInstanced: (mode: number, first: number, _: number, instances: number) =>
            drawArraysInstanced.call(gl, mode, first, 0, instances),
        }
      : { drawElements, drawArrays, drawElementsInstanced, drawArraysInstanced },
  )
}

/**
 * The most expensive station of a room, and the time its scripts need for one frame. That is the fastest of several
 * rounds: other work on the machine can only make a round slower, and says nothing about the room. `burden` adds that
 * many milliseconds of work to each frame, to show that a slow room is noticed. `study` puts a model in the room, at a
 * level of detail, and then only its stand is measured.
 */
async function measure(id: EnvironmentId, burden = 0, study?: { model: string; tier: QualityTier }) {
  const room = ROOMS[id]!
  // These two are empty without content. The samples fill them to their limits.
  const request = {
    // A full work table, in the rooms that have one only for labs. The others show all of their own equipment.
    ...(!['workshop', 'science-lab', ...NAMED_ROOMS].includes(id) && { materials: MATERIALS }),
    ...(id === 'museum' && { wing: WING, media }),
    ...(id === 'world-location' && { journey: JOURNEY }),
    ...(study && {
      materials: [],
      study: {
        id: 'thing',
        model: (await (await fetch(`/content/models/${study.model}.json`)).json()) as StudyModel,
        media: (file: string) => `/content/models/media/${study.model}/${file}`,
      },
    }),
  }
  const world = await openWorld(room, request)
  const load = await loadScene(room, request, world)
  stage.setQuality(study?.tier ?? 'high')
  let scene!: Scene
  await stage.goTo(
    interactive(async (context) => {
      const environment = await load(context)
      scene = environment.scene
      return environment
    }, host),
  )
  stage.pause()
  if (study && study.tier !== 'low') await detailed(scene)
  if (burden > 0) {
    scene.onBeforeRender = () => {
      for (const end = performance.now() + burden; performance.now() < end;);
    }
  }
  const gl = canvas.getContext('webgl2')!
  const cost = { drawCalls: 0, triangles: 0, textureMegabytes: textureMegabytes(scene), scriptMs: 0 }
  if (study) {
    // Every view, with a close-up. The time is taken in the last, which has the faces of the cut too.
    world.preset('thing', 'step', 1)
    if (world.station !== STUDY_STAND) world.perform(`travel:${STUDY_STAND}`)
    for (const view of ['complete', 'transparent', 'cutaway']) {
      world.preset('thing', 'view', view)
      for (let i = 0; i < 12; i++) {
        stage.step(100)
        cost.drawCalls = Math.max(cost.drawCalls, stage.stats.drawCalls)
        cost.triangles = Math.max(cost.triangles, stage.stats.triangles)
      }
    }
  }
  for (const station of world.stations.filter(({ id }) => !study || id === STUDY_STAND)) {
    if (station.id !== world.station) world.perform(`travel:${station.id}`)
    for (let i = 0; i < 12; i++) stage.step(100) // arrive
    let best = Infinity
    // Build machines draw on the processor, so the scripts wait for the drawing, and that would count as their time.
    // For these rounds the draw calls are empty. The scripts still do all their work and make every call.
    emptyDraws(gl, true)
    for (let i = 0; i < ROUNDS; i++) {
      drawn(gl)
      const start = performance.now()
      for (let frame = 0; frame < FRAMES; frame++) stage.step(16)
      best = Math.min(best, (performance.now() - start) / FRAMES)
      await new Promise(requestAnimationFrame)
    }
    emptyDraws(gl, false)
    const { drawCalls, triangles } = stage.stats
    cost.drawCalls = Math.max(cost.drawCalls, drawCalls)
    cost.triangles = Math.max(cost.triangles, triangles)
    cost.scriptMs = Math.max(cost.scriptMs, best * SLOWDOWN)
  }
  // What is left over would hold up the next test on a slow machine.
  drawn(gl)
  return cost
}

const rooms = { measure }
declare global {
  interface Window {
    rooms: typeof rooms
  }
}
window.rooms = rooms
