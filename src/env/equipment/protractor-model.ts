import { Group } from 'three'
import { COLOR, Kit } from '../look'
import { arrow } from './graph-models'
import type { Read } from './graph'
import { hex, plate, type MathModel } from './plate'
import type { Values } from './outfit'
import { isLeft, scalesAt } from './protractor'

// The sheet with the protractor, on a sloping board like the graphs.

const { PI } = Math
/** In meters. The corner is at the middle of the lower edge. */
const [WIDTH, DEPTH] = [0.98, 0.5]
const CORNER = 0.2
const RADIUS = 0.36
/** The round picture in an upper corner, which shows the marks beside the red ray larger. */
const LENS = { radius: 0.1, times: 1.9 }

function drawSheet(context: CanvasRenderingContext2D, scale: number, read: Read, left: boolean) {
  const at = (degrees: number, radius: number): [number, number] => [
    Math.cos((degrees * PI) / 180) * radius * scale,
    (CORNER - Math.sin((degrees * PI) / 180) * radius) * scale,
  ]
  const line = (from: [number, number], to: [number, number]) => {
    context.beginPath()
    context.moveTo(...from)
    context.lineTo(...to)
    context.stroke()
  }
  // Clear plastic, with a straight edge below the corner.
  context.beginPath()
  context.arc(0, CORNER * scale, (RADIUS + 0.004) * scale, PI, 0)
  context.lineTo((RADIUS + 0.004) * scale, (CORNER + 0.022) * scale)
  context.lineTo(-(RADIUS + 0.004) * scale, (CORNER + 0.022) * scale)
  context.closePath()
  context.fillStyle = '#dcebf0'
  context.fill()
  context.strokeStyle = '#7d959e'
  context.lineWidth = 0.002 * scale
  context.stroke()

  context.strokeStyle = hex(COLOR.iron)
  for (let degrees = 0; degrees <= 180; degrees++) {
    context.lineWidth = (degrees % 10 ? 0.0008 : 0.0018) * scale
    line(at(degrees, RADIUS), at(degrees, RADIUS - (degrees % 10 ? (degrees % 5 ? 0.012 : 0.019) : 0.024)))
  }

  const { inner } = scalesAt(read('angle'), left)
  for (const [degrees, color] of [
    [left ? 180 : 0, COLOR.teal],
    [inner, COLOR.coral],
  ] as const) {
    context.strokeStyle = context.fillStyle = hex(color)
    context.lineWidth = 0.0028 * scale
    const end = at(degrees, RADIUS + 0.045)
    line(at(0, 0), end)
    arrow(context, scale, at(0, 0), end)
  }
  context.fillStyle = hex(COLOR.iron)
  context.beginPath()
  context.arc(...at(0, 0), 0.007 * scale, 0, 2 * PI)
  context.fill()

  // The numbers come last, so that a ray never hides one.
  for (let ten = 0; ten <= 180; ten += 10)
    for (const [text, radius, size] of [
      [180 - ten, RADIUS - 0.038, 0.021],
      [ten, RADIUS - 0.07, 0.021],
    ] as const) {
      const [x, y] = at(ten, radius)
      context.font = `600 ${size * scale}px sans-serif`
      context.save()
      context.translate(x, y - (ten % 180 ? 0 : 0.011 * scale))
      context.rotate((((90 - ten) * PI) / 180) * (ten % 180 ? 1 : 0))
      context.fillText(String(text), 0, 0)
      context.restore()
    }
}

function draw(context: CanvasRenderingContext2D, scale: number, read: Read, left: boolean) {
  drawSheet(context, scale, read, left)
  const { inner } = scalesAt(read('angle'), left)
  // Away from the red ray
  const side = inner > 90 ? 1 : -1
  const { radius, times } = LENS
  const [x, y] = [side * (WIDTH / 2 - radius - 0.01) * scale, (-DEPTH / 2 + radius + 0.01) * scale]
  const seen = (inner * PI) / 180
  const [lookX, lookY] = [Math.cos(seen), -Math.sin(seen)].map((way) => way * (RADIUS - 0.042) * scale)
  const circle = () => {
    context.beginPath()
    context.arc(x, y, radius * scale, 0, 2 * PI)
  }
  context.save()
  circle()
  context.clip()
  context.fillStyle = hex(COLOR.paper)
  context.fill()
  context.translate(x, y)
  context.scale(times, times)
  context.translate(-lookX!, -(lookY! + CORNER * scale))
  drawSheet(context, scale, read, left)
  context.restore()
  circle()
  context.strokeStyle = hex(COLOR.brass)
  context.lineWidth = 0.006 * scale
  context.stroke()
}

export function buildProtractor(values?: Values): MathModel {
  const left = isLeft(values)
  let read: Read = () => 0
  const paper = plate(WIDTH, DEPTH, 2048, (context, scale) => draw(context, scale, read, left))
  paper.position.y = 0.0085
  const board = new Group().add(
    new Kit().box([WIDTH + 0.03, 0.016, DEPTH + 0.03], COLOR.walnut, { at: [0, 0, 0] }).build(),
    paper,
  )
  const slope = 0.3
  board.rotation.x = slope
  board.position.y = (Math.sin(slope) * (DEPTH + 0.03)) / 2 + 0.01
  return {
    object: new Group().add(board),
    follow(now) {
      read = now
      paper.write()
    },
  }
}
