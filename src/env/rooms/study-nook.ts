import { Vector3 } from 'three'
import type { SceneModule } from '../registry'
import { loadSampleNook } from '../sample'

/** A first version made from the sample scene, so the registry has a room to fall back on. #35 builds it out. */
export const create: SceneModule['create'] = async (context, _request, world) => {
  const { scene, camera } = await loadSampleNook(context)
  return {
    scene,
    camera,
    interaction: {
      world,
      objects: {},
      views: { desk: { eye: new Vector3(1.6, 1.7, 2.6), target: new Vector3(-0.3, 0.9, -1.5) } },
    },
  }
}
