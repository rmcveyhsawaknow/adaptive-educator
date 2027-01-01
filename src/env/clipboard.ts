import { keepWithoutRoom } from './interaction/backdrop'
import type { PerspectiveCamera, Scene } from 'three'
import { COLOR, Kit } from './look'
import { Surface } from './surface'

const SIZE = { width: 0.3, height: 0.205 }
/** Meters in front of the eyes. */
const DEPTH = 0.75

/** A clipboard in the learner's left hand, for rooms without a board of their own. Tools are held on the right. */
export class Clipboard {
  readonly #surface = new Surface(SIZE.width, SIZE.height)
  readonly #object = new Kit()
    .box([SIZE.width + 0.03, SIZE.height + 0.03, 0.008], COLOR.oak, { at: [0, 0, -0.006] })
    .box([0.07, 0.022, 0.014], COLOR.steel, { at: [0, SIZE.height / 2 + 0.008, 0], finish: 'metal' })
    .build()

  constructor(scene: Scene) {
    this.#object.add(this.#surface.object)
    this.#object.name = 'clipboard'
    this.#object.visible = false
    // It is only read. The room behind it can still be tapped.
    this.#object.traverse((part) => {
      part.raycast = () => {}
      part.castShadow = false
    })
    scene.add(keepWithoutRoom(this.#object))
  }

  show(card: HTMLCanvasElement | null): void {
    this.#object.visible = card !== null
    this.#surface.show(card)
  }

  /** Keeps it in the lower left of the view. */
  update(camera: PerspectiveCamera): void {
    if (!this.#object.visible) return
    const halfHeight = Math.tan((camera.fov * Math.PI) / 360) * DEPTH
    const halfWidth = halfHeight * camera.aspect
    const scale = Math.min(1, (halfWidth * 0.9) / SIZE.width)
    const x = -halfWidth + (SIZE.width * scale) / 2 + 0.03
    const y = -halfHeight + (SIZE.height * scale) / 2 + 0.03
    this.#object.scale.setScalar(scale)
    camera.localToWorld(this.#object.position.set(x, y, -DEPTH))
    this.#object.quaternion.copy(camera.quaternion)
  }
}
