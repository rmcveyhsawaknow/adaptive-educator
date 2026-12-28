import type { Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { AssetScope } from '../core/assets'

/**
 * The shapes of a study model at one level of detail, made by `npm run assets`. A clone that may be changed. The file is
 * packed with gzip, which every browser that runs the app can undo.
 */
export async function loadShapes(assets: AssetScope, url: string): Promise<Object3D> {
  const shared = await assets.load(url, async () => {
    const response = await fetch(url)
    if (!response.ok || !response.body) throw new Error(`${url} answered ${response.status}`)
    const file = await new Response(
      response.body.pipeThrough(new DecompressionStream('gzip')),
    ).arrayBuffer()
    const { scene, animations } = await new GLTFLoader().parseAsync(file, '')
    // Moving parts leave the box that three.js measures at the start, so nothing is left out by it.
    scene.traverse((node) => (node.frustumCulled = false))
    scene.animations = animations
    return scene
  })
  const own = shared.clone()
  own.animations = shared.animations
  return own
}
