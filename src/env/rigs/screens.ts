import { hex } from '../equipment/plate'
import { line, text } from '../lab/drawing'
import { COLOR } from '../look'

// What the rigs of the test hall draw on their screens.

export interface Graph {
  /** The lowest and the highest value on each axis */
  x: readonly [from: number, to: number]
  y: readonly [from: number, to: number]
  across: string
  up: string
  lines: { points: readonly (readonly [number, number])[]; color: number; width?: number }[]
  /** Level lines, such as a target */
  marks?: { y: number; color: number }[]
}

/** A dark screen with lines of numbers from top to bottom. Sizes in meters. */
export function readout(
  context: CanvasRenderingContext2D,
  scale: number,
  [width, height]: readonly [number, number],
  lines: readonly string[],
): void {
  const [w, h] = [width * scale, height * scale]
  context.fillStyle = hex(COLOR.rubber)
  context.fillRect(-w / 2, -h / 2, w, h)
  const row = h / (lines.length + 0.4)
  lines.forEach((words, i) =>
    text(
      context,
      words,
      0,
      -h / 2 + (i + 0.7) * row,
      Math.min(row * 0.62, (w * 1.75) / Math.max(words.length, 1)),
      COLOR.daylight,
    ),
  )
}

/** A graph on a dark screen */
export function graph(
  context: CanvasRenderingContext2D,
  scale: number,
  [width, height]: readonly [number, number],
  { x, y, across, up, lines, marks = [] }: Graph,
): void {
  const [w, h] = [width * scale, height * scale]
  context.fillStyle = hex(COLOR.rubber)
  context.fillRect(-w / 2, -h / 2, w, h)
  const [left, right, top, bottom] = [-w * 0.42, w * 0.46, -h * 0.36, h * 0.36]
  const at = ([a, b]: readonly [number, number]) => [
    left + ((a - x[0]) / (x[1] - x[0])) * (right - left),
    bottom - ((b - y[0]) / (y[1] - y[0])) * (bottom - top),
  ]
  line(
    context,
    [
      [left, top],
      [left, bottom],
      [right, bottom],
    ],
    COLOR.steel,
    2,
  )
  for (const { y: level, color } of marks) {
    context.setLineDash([8, 8])
    line(context, [at([x[0], level]), at([x[1], level])], color, 2)
    context.setLineDash([])
  }
  for (const { points, color, width: thick = 4 } of lines)
    if (points.length > 1) line(context, points.map(at), color, thick)
  const size = h * 0.085
  text(context, across, (left + right) / 2, h * 0.44, size, COLOR.daylight)
  text(context, up, 0, -h * 0.43, size, COLOR.daylight)
}
