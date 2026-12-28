import { Box3, Mesh, Vector3, type Object3D } from 'three'

/**
 * The box around an object in all shapes that its meshes can take. `Box3.setFromObject` adds the largest changes to the
 * largest shape, which is far too much for a part that moves a long way, such as a petal that opens.
 * It takes the shapes of a mesh one by one, so shapes that add up may reach a little further.
 */
export function boundsOf(object: Object3D): Box3 {
  const bounds = new Box3()
  const [point, change] = [new Vector3(), new Vector3()]
  object.updateWorldMatrix(false, true)
  object.traverse((child) => {
    if (!(child instanceof Mesh)) return
    const { position } = child.geometry.attributes
    const morphs = child.geometry.morphAttributes.position ?? []
    if (!morphs.length || !child.geometry.morphTargetsRelative) {
      child.geometry.boundingBox ?? child.geometry.computeBoundingBox()
      bounds.union(new Box3().copy(child.geometry.boundingBox!).applyMatrix4(child.matrixWorld))
      return
    }
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i)
      for (const morph of morphs)
        bounds.expandByPoint(
          change.fromBufferAttribute(morph, i).add(point).applyMatrix4(child.matrixWorld),
        )
      bounds.expandByPoint(point.applyMatrix4(child.matrixWorld))
    }
  })
  return bounds
}
