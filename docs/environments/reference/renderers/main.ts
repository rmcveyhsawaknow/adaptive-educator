// Draws one study model with one renderer and measures it (issue #494, docs/environments/webgpu.md). Open
// /docs/environments/reference/renderers/ with the development server running. Add ?with=webgl, webgpu or fallback (the
// WebGPU renderer drawing with WebGL 2), ?model=, ?detail= and ?view=. Read the numbers on the page.
import type { Material, Scene as SceneType } from 'three'
import {
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
} from 'three'
import { AssetCache } from '../../../../src/env/core/assets'
import { loadShapes } from '../../../../src/env/study/asset'
import { Finishes, RECIPES } from '../../../../src/env/study/finish'
import { StudyModelView } from '../../../../src/env/study/view'
import type { StudyModel } from '../../../../src/schema/content'

const query = new URLSearchParams(location.search)
const kind = query.get('with') ?? 'webgl'
const id = query.get('model') ?? 'human-heart'
const detail = (query.get('detail') ?? 'high') as 'low' | 'medium' | 'high'
const chosen = query.get('view') ?? 'complete'
const SIZE = 640
const ROUNDS = 20

const model = (await (await fetch(`/content/models/${id}.json`)).json()) as StudyModel
const shapes = await loadShapes(new AssetCache().scope(), `/content/models/media/${id}/${detail}.glbz`)

const scene = new Scene()
scene.background = new Color(0xf4ead8)
const lamp = new DirectionalLight(0xffffff, 2.2)
lamp.position.set(1, 2, 2.5)
scene.add(lamp, new HemisphereLight(0xffffff, 0x998877, 1.3))
const camera = new PerspectiveCamera(20, 1, 0.01, 20)
const view = new StudyModelView(model)
scene.add(view.object)

interface Drawer {
  canvas: HTMLCanvasElement
  /** Draws, and is done when the scripts are. */
  draw(): void
  /** Waits until the picture is there. */
  finished(): Promise<void>
  finishes: Finishes
  /** What really draws. */
  backend: string
}

async function classic(): Promise<Drawer> {
  const { WebGLRenderer } = await import('three')
  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: false })
  renderer.setSize(SIZE, SIZE)
  renderer.localClippingEnabled = true
  const gl = renderer.getContext()
  const pixel = new Uint8Array(4)
  return {
    canvas: renderer.domElement,
    draw: () => renderer.render(scene, camera),
    finished: async () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel),
    finishes: new Finishes(detail, renderer),
    backend: 'WebGLRenderer',
  }
}

async function modern(forceWebGL: boolean): Promise<Drawer> {
  const { PMREMGenerator, WebGPURenderer } = await import('three/webgpu')
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js')
  const renderer = new WebGPURenderer({ antialias: true, forceWebGL })
  await renderer.init()
  renderer.setSize(SIZE, SIZE)
  const generator = new PMREMGenerator(renderer)
  const room = generator.fromScene(new RoomEnvironment() as unknown as SceneType, 0.04)
  // `Finishes` only knows the other renderer, so this makes the same materials from the same recipes, without the grain.
  const finishes = new Finishes('low')
  const plain = finishes.make.bind(finishes)
  finishes.make = (surface): Material => {
    const recipe = RECIPES[surface]
    if (detail === 'low' || recipe.glow) return plain(surface)
    const soft = detail === 'high' && recipe.soft !== undefined
    return new MeshPhysicalMaterial({
      name: surface,
      vertexColors: true,
      transparent: recipe.opacity !== undefined,
      opacity: recipe.opacity ?? 1,
      roughness: recipe.roughness,
      metalness: recipe.metalness,
      clearcoat: detail === 'high' ? (recipe.clearcoat ?? 0) : 0,
      clearcoatRoughness: 0.15,
      sheen: soft ? 0.3 : 0,
      sheenColor: recipe.soft ?? 0,
      sheenRoughness: 0.45,
      envMap: room.texture,
      envMapIntensity: recipe.metalness > 0.5 ? 0.9 : 0.32,
    })
  }
  const backend = renderer.backend as unknown as {
    device?: { queue: { onSubmittedWorkDone(): Promise<void> } }
    gl?: WebGL2RenderingContext
  }
  const pixel = new Uint8Array(4)
  return {
    canvas: renderer.domElement,
    draw: () => renderer.render(scene, camera),
    finished: async () => {
      if (backend.device) await backend.device.queue.onSubmittedWorkDone()
      else backend.gl!.readPixels(0, 0, 1, 1, backend.gl!.RGBA, backend.gl!.UNSIGNED_BYTE, pixel)
    },
    finishes,
    backend: backend.device ? 'WebGPURenderer on WebGPU' : 'WebGPURenderer on WebGL 2',
  }
}

const drawer = kind === 'webgl' ? await classic() : await modern(kind === 'fallback')
document.querySelector('#stage')!.append(drawer.canvas)
view.dress(shapes, drawer.finishes)
view.set(chosen)
for (let i = 0; i < 3; i++) view.update(3, true)
const middle = view.bounds.getCenter(new Vector3())
const reach = view.bounds.min.distanceTo(view.bounds.max) / 2
camera.position.copy(middle).add(new Vector3(1.5, 0.6, 5.4).multiplyScalar(reach))
camera.lookAt(middle)

/** The middle one of several times, in milliseconds. */
const median = (list: number[]) => list.sort((a, b) => a - b)[Math.floor(list.length / 2)]!

let from = performance.now()
drawer.draw()
await drawer.finished()
const first = performance.now() - from
const [scripts, frames]: [number[], number[]] = [[], []]
for (let round = 0; round < ROUNDS; round++) {
  view.object.rotation.y = round * 0.01
  from = performance.now()
  drawer.draw()
  await drawer.finished()
  frames.push(performance.now() - from)
}
// Scripts alone: every draw call is made, but with one triangle, so that they never wait for the drawing.
const meshes: Mesh[] = []
view.object.traverse((node) => {
  if (node instanceof Mesh) meshes.push(node)
})
for (const { geometry } of meshes) geometry.setDrawRange(0, 3)
for (let round = 0; round < ROUNDS; round++) {
  view.object.rotation.y = round * 0.01
  from = performance.now()
  drawer.draw()
  scripts.push(performance.now() - from)
  await drawer.finished()
}
for (const { geometry } of meshes) geometry.setDrawRange(0, Infinity)
view.object.rotation.y = 0
drawer.draw()
await drawer.finished()
let triangles = 0
scene.traverse((node) => {
  if (node instanceof Mesh && node.visible) triangles += (node.geometry.index?.count ?? 0) / 3
})
const result = {
  backend: drawer.backend,
  model: id,
  detail,
  view: chosen,
  first: Math.round(first),
  scripts: Number(median(scripts).toFixed(1)),
  frame: Number(median(frames).toFixed(1)),
  triangles,
}
document.querySelector('#result')!.textContent =
  `${result.backend}, ${id}, ${detail}, ${chosen}. First picture ${result.first} ms. Then ${result.scripts} ms of scripts and ${result.frame} ms in all for each picture.`
Object.assign(window, { measured: result })
