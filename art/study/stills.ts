// Draws a study model as the 2D mode shows it: every view, at rest and at every step. It uses the code of the app, so a
// picture and the 3D view cannot differ.
import {
  DirectionalLight,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three'
import { AssetCache } from '../../src/env/core/assets'
import { boundsOf } from '../../src/env/study/bounds'
import { loadShapes } from '../../src/env/study/asset'
import { Finishes } from '../../src/env/study/finish'
import { StudyModelView } from '../../src/env/study/view'
import type { StudyModel } from '../../src/schema/content'

/** `?size=` makes a larger one, to look at a new model closely. */
const SIZE = Number(new URLSearchParams(location.search).get('size') ?? 640)

async function open(id: string) {
  const model = (await (await fetch(`/content/models/${id}.json`)).json()) as StudyModel
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(SIZE, SIZE, false)
  renderer.localClippingEnabled = true
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const scene = new Scene()
  const sun = new DirectionalLight(0xfff1dc, 2.4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.0005
  sun.shadow.normalBias = 0.002
  scene.add(new HemisphereLight(0xffffff, 0xb9a88f, 1.6), sun)
  const view = new StudyModelView(model)
  const shapes = await loadShapes(
    new AssetCache().scope(),
    `/content/models/media/${id}/${new URLSearchParams(location.search).get('tier') ?? 'medium'}.glbz`,
  )
  view.dress(shapes, new Finishes('high', renderer))
  view.object.rotation.y = -0.3
  scene.add(view.object)
  view.update(0, true, 0)
  const box = boundsOf(view.object)
  const [center, size] = [box.getCenter(new Vector3()), box.getSize(new Vector3())]
  const camera = new PerspectiveCamera(24, 1, 0.01, 10)
  const away = (Math.max(size.x, size.y) / 2 + size.z / 6) / Math.tan((12 * Math.PI) / 180)
  camera.position.copy(center).add(new Vector3(0, 0.2, 1).normalize().multiplyScalar(away * 1.04))
  camera.lookAt(center)
  sun.position.copy(center).add(new Vector3(-0.5, 1, 0.9))
  sun.target.position.copy(center)
  scene.add(sun.target)
  const reach = Math.max(size.x, size.y, size.z)
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, far: 4 })
  return (which: string, step: number, turn = 0): string => {
    view.object.rotation.y = -0.3 + (turn * Math.PI) / 180
    view.set(which)
    view.step(step)
    view.update(1, true, step ? model.steps![step - 1].at : 0)
    renderer.render(scene, camera)
    return renderer.domElement.toDataURL('image/webp', 0.82)
  }
}

declare global {
  interface Window {
    openModel: typeof open
    /** `turn` is in degrees, to look at a model from behind. */
    drawModel?: (view: string, step: number, turn?: number) => string
  }
}
window.openModel = open
