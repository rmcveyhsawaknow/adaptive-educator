import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { COLOR } from './look'

const LONG_SIDE_PX = 1024

/**
 * A flat place in a room that shows a picture from the lesson, such as a board or the page of a book. What it
 * shows is decoration: anything the learner must read is also in the page, where it can be resized and read out.
 */
export class Surface {
  /** Add this to the scene. It faces +z, and its middle is at the origin. */
  readonly object: Mesh<PlaneGeometry, MeshBasicMaterial>
  readonly #canvas = document.createElement('canvas')
  readonly #texture: CanvasTexture

  /** `width` and `height` are in meters. */
  constructor(width: number, height: number, paper: number = COLOR.paper) {
    const scale = LONG_SIDE_PX / Math.max(width, height)
    this.#canvas.width = Math.round(width * scale)
    this.#canvas.height = Math.round(height * scale)
    this.#texture = new CanvasTexture(this.#canvas)
    this.#texture.colorSpace = SRGBColorSpace
    this.object = new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({ color: paper, map: this.#texture }),
    )
    this.show(null)
  }

  /**
   * Shows a picture, as large as fits, or an empty page. Wait for an image to load first, with `decode()`.
   * An SVG file needs a width and height, because some browsers give it no size otherwise.
   */
  show(picture: HTMLImageElement | HTMLCanvasElement | ImageBitmap | null): void {
    const { width, height } = this.#canvas
    const [w, h] =
      picture instanceof HTMLImageElement
        ? [picture.naturalWidth, picture.naturalHeight]
        : [picture?.width, picture?.height]
    if (picture && !(w && h)) throw new Error('The picture has not loaded, or has no size')
    const context = this.#canvas.getContext('2d')!
    context.fillStyle = '#fff'
    context.fillRect(0, 0, width, height)
    if (picture && w && h) {
      const scale = Math.min(width / w, height / h)
      context.drawImage(picture, (width - w * scale) / 2, (height - h * scale) / 2, w * scale, h * scale)
    }
    this.#texture.needsUpdate = true
  }
}
