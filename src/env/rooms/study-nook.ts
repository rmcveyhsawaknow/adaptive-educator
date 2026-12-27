import { Vector3 } from 'three'
import type { RoomModule } from '../registry'
import { World } from '../interaction/world'
import { loadSampleNook } from '../sample'

/** A first version made from the sample scene, so the registry has a room to fall back on. #35 builds it out. */
export const create: RoomModule['create'] = async (context) => {
  const { scene, camera } = await loadSampleNook(context)
  const world = new World({ stations: [{ id: 'desk', name: 'desk' }], things: [] })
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
