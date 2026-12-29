import type { Object3D } from 'three'
import type { Model } from '../equipment/models'
import type { Values } from '../equipment/outfit'
import { hex, plate } from '../equipment/plate'
import type { Vec3 } from '../look'

// What the models of the science lab are drawn with.

const { PI } = Math
export type Read = (property: string) => string | number | boolean | undefined
export type Draw = (context: CanvasRenderingContext2D, scale: number) => void
export type Bring = (
  object: Object3D,
  look: {
    read: Read
    on: () => Values | undefined
    values?: Values
    /** For what moves by itself. `still` is set when the learner wants less motion. */
    everyFrame(move: (delta: number, still: boolean) => void): void
  },
) => () => void

export const standing = (draw: Model['draw']): Model => ({ pose: 'standing', draw })

/** Always the same scatter, so a picture does not jump when it is drawn again. */
export function scatter(seed: number) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

/** A picture that faces the learner. */
export function screen(
  object: Object3D,
  size: [number, number],
  at: Vec3,
  draw: Draw,
  round = false,
  turn = PI / 2,
) {
  const picture = plate(...size, 512, draw, round)
  picture.position.set(...at)
  picture.rotation.x = turn
  picture.userData.resizes = true
  object.add(picture)
  return picture
}

export const line = (
  context: CanvasRenderingContext2D,
  points: number[][],
  color: number | string,
  width: number,
) => {
  context.strokeStyle = typeof color === 'number' ? hex(color) : color
  context.lineWidth = width
  context.lineCap = context.lineJoin = 'round'
  context.beginPath()
  for (const [i, [x, y]] of points.entries()) context[i ? 'lineTo' : 'moveTo'](x!, y!)
  context.stroke()
}
export const blob = (
  context: CanvasRenderingContext2D,
  [x, y, wide, high, turn = 0]: number[],
  color: number | string,
) => {
  context.fillStyle = typeof color === 'number' ? hex(color) : color
  context.beginPath()
  context.ellipse(x!, y!, wide!, high!, turn, 0, 2 * PI)
  context.fill()
}

/** An arrow from one place to another. */
export function arrow(
  context: CanvasRenderingContext2D,
  [fromX, fromY]: [number, number],
  [toX, toY]: [number, number],
  color: number | string,
  width: number,
): void {
  const far = Math.hypot(toX - fromX, toY - fromY)
  if (far < 1) return
  const [dx, dy] = [(toX - fromX) / far, (toY - fromY) / far]
  const head = Math.min(far, width * 3.5)
  line(
    context,
    [
      [fromX, fromY],
      [toX, toY],
    ],
    color,
    width,
  )
  for (const s of [-1, 1])
    line(
      context,
      [
        [toX, toY],
        [toX - dx * head + s * dy * head * 0.6, toY - dy * head - s * dx * head * 0.6],
      ],
      color,
      width,
    )
}

/** Words around a point. */
export const text = (
  context: CanvasRenderingContext2D,
  words: string,
  x: number,
  y: number,
  size: number,
  color: number | string,
) => {
  context.fillStyle = typeof color === 'number' ? hex(color) : color
  context.font = `600 ${size}px sans-serif`
  context.fillText(words, x, y)
}
