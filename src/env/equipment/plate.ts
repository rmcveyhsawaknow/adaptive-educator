import {
  CanvasTexture,
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three'
import { COLOR, Kit } from '../look'

/** A model that can follow the settings of its thing. It is built as wide as it can get. */
export interface MathModel {
  object: Group
  follow?: (read: (property: string) => number) => void
}

const { PI } = Math
export const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`

/** Writing on a flat plate, with `write` to draw it again. Tests build models without a browser, which then stay blank. */
export function plate(
  width: number,
  depth: number,
  pixels: number,
  write: (context: CanvasRenderingContext2D, scale: number) => void,
  round = false,
): Mesh & { write: () => void } {
  const material = new MeshBasicMaterial({ color: COLOR.paper })
  let draw = () => {}
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    const scale = pixels / Math.max(width, depth)
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(depth * scale)
    const context = canvas.getContext('2d')!
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    material.map = texture
    material.color.set(0xffffff)
    draw = () => {
      context.save()
      context.fillStyle = hex(COLOR.paper)
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.translate(canvas.width / 2, canvas.height / 2)
      context.fillStyle = context.strokeStyle = hex(COLOR.iron)
      context.textAlign = 'center'
      context.textBaseline = 'middle'
      write(context, scale)
      context.restore()
      texture.needsUpdate = true
    }
    draw()
  }
  const shape = round ? new CircleGeometry(width / 2, 48) : new PlaneGeometry(width, depth)
  return Object.assign(new Mesh(shape.rotateX(-PI / 2), material), { write: draw })
}

/** A card or a tile, with something on its upper side. */
export function card(
  [width, depth, height]: [number, number, number],
  color: number,
  pixels: number,
  draw: (context: CanvasRenderingContext2D, scale: number) => void,
): Group {
  const face = plate(width - 0.006, depth - 0.006, pixels, draw)
  face.position.y = height + 0.0005
  return new Group().add(
    new Kit().box([width, height, depth], color, { at: [0, height / 2, 0] }).build(),
    face,
  )
}
