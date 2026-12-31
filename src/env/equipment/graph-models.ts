import { Group } from 'three'
import { COLOR, Kit } from '../look'
import {
  axesOf,
  barsOf,
  curveOf,
  dotsOf,
  endOf,
  givenOf,
  heightsOf,
  linesOf,
  pairsOf,
  partsOf,
  pointsOf,
  steepness,
  type Drawn,
  type Read,
} from './graph'
import { labelsOf, tidy, written } from './numbers'
import type { Values } from './outfit'
import { hex, plate, type MathModel } from './plate'

// Graphs are drawn on paper on a sloping board.

/** In meters, with the margin around the grid where the numbers are. */
const [WIDTH, DEPTH, EDGE] = [0.68, 0.62, 0.05]
const PIXELS = 1024
const LINES = [COLOR.coral, COLOR.teal]
const POINTS = [COLOR.coral, COLOR.denim, COLOR.leaf, COLOR.plum]

type Context = CanvasRenderingContext2D

interface Frame {
  x: (value: number) => number
  y: (value: number) => number
}

/** Runs something that only draws inside the grid. */
function inside(context: Context, scale: number, draw: () => void) {
  context.save()
  context.beginPath()
  const [w, d] = [WIDTH - 2 * EDGE, DEPTH - 2 * EDGE]
  context.rect((-w / 2) * scale, (-d / 2) * scale, w * scale, d * scale)
  context.clip()
  draw()
  context.restore()
}

function stroke(context: Context, points: [number, number][], closed = false) {
  context.beginPath()
  for (const [i, [x, y]] of points.entries()) context[i ? 'lineTo' : 'moveTo'](x, y)
  if (closed) context.closePath()
  context.stroke()
}

/** The head of an arrow that ends at a place. */
export function arrow(
  context: Context,
  scale: number,
  [fromX, fromY]: [number, number],
  [toX, toY]: [number, number],
) {
  const way = Math.atan2(toY - fromY, toX - fromX)
  context.beginPath()
  context.moveTo(toX, toY)
  for (const side of [-1, 1]) {
    const back = way + Math.PI + side * 0.42
    context.lineTo(toX + Math.cos(back) * 0.026 * scale, toY + Math.sin(back) * 0.026 * scale)
  }
  context.closePath()
  context.fill()
}

function drawGraph(context: Context, scale: number, values: Values | undefined, read: Read) {
  const axes = axesOf(values)
  const place =
    ({ from, to }: { from: number; to: number }, size: number) =>
    (value: number) =>
      ((value - from) / (to - from) - 0.5) * (size - 2 * EDGE) * scale
  const x = place(axes.x, WIDTH)
  const up = place(axes.y, DEPTH)
  const frame: Frame = { x, y: (value) => -up(value) }
  const { y } = frame
  const labels = {
    x: labelsOf({ ...axes.x, start: 0 }),
    y: labelsOf({ ...axes.y, start: 0 }),
  }

  // The grid, with a line for each step unless they would run together.
  const steps = ({ from, step, count }: typeof axes.x, few: number[]) =>
    count <= 40 ? Array.from({ length: count + 1 }, (_, i) => tidy(from + i * step)) : few
  context.lineWidth = 0.001 * scale
  context.strokeStyle = '#b9c4c9'
  for (const value of steps(axes.x, labels.x))
    stroke(context, [
      [x(value), y(axes.y.from)],
      [x(value), y(axes.y.to)],
    ])
  for (const value of steps(axes.y, labels.y))
    stroke(context, [
      [x(axes.x.from), y(value)],
      [x(axes.x.to), y(value)],
    ])
  const zero = ({ from, to }: { from: number; to: number }) => Math.min(to, Math.max(from, 0))
  const [originX, originY] = [zero(axes.x), zero(axes.y)]
  context.lineWidth = 0.003 * scale
  context.strokeStyle = hex(COLOR.iron)
  stroke(context, [
    [x(axes.x.from), y(originY)],
    [x(axes.x.to), y(originY)],
  ])
  stroke(context, [
    [x(originX), y(axes.y.from)],
    [x(originX), y(axes.y.to)],
  ])

  // The numbers stand around the grid, so no line runs through them.
  context.font = `600 ${0.021 * scale}px sans-serif`
  for (const value of labels.x) context.fillText(written(value), x(value), y(axes.y.from) + 0.022 * scale)
  context.textAlign = 'right'
  for (const value of labels.y) context.fillText(written(value), x(axes.x.from) - 0.008 * scale, y(value))
  context.textAlign = 'center'

  // Enough places for every wave to be round.
  const waves = partsOf(values).curve === 'wave' ? (axes.x.to - axes.x.from) / (read('period') || 1) : 1
  const samples = Math.min(4000, Math.max(240, Math.ceil(waves * 24)))
  const draw = (line: Drawn, color: number, dashed = false) => {
    context.strokeStyle = hex(color)
    context.lineWidth = 0.005 * scale
    context.setLineDash(dashed ? [0.014 * scale, 0.01 * scale] : [])
    const height = axes.y.to - axes.y.from
    const points = Array.from({ length: samples + 1 }, (_, i): [number, number] => {
      const at = axes.x.from + (i / samples) * (axes.x.to - axes.x.from)
      // A steep curve goes far beyond the paper.
      return [x(at), y(Math.min(axes.y.to + 40 * height, Math.max(axes.y.from - 40 * height, line(at))))]
    })
    stroke(context, points)
    context.setLineDash([])
  }
  const dot = (at: number, high: number, radius: number, color: number) => {
    context.fillStyle = hex(color)
    context.beginPath()
    context.arc(x(at), y(high), radius * scale, 0, 2 * Math.PI)
    context.fill()
  }

  const points = pointsOf(values, read)
  const curve = curveOf(values, read)
  const { joined, tangent } = partsOf(values)
  inside(context, scale, () => {
    const given = givenOf(values)
    if (given) draw(given, COLOR.iron, true)
    for (const [i, line] of linesOf(values, read).entries()) draw(line, LINES[i]!)
    if (curve) draw(curve, COLOR.coral)
    if (curve && tangent) {
      const at = read('at')
      const [high, slope] = [curve(at), steepness(values, read, at)]
      draw((across) => high + slope * (across - at), COLOR.denim)
    }
    for (const { how, first, ends } of pairsOf(values, read)) {
      const [[ax, ay], [bx, by]] = ends
      if (ax === bx && ay === by) continue
      context.strokeStyle = context.fillStyle = hex(LINES[first ? 0 : 1]!)
      context.lineWidth = 0.005 * scale
      // A line goes on over both points, a ray over the second one only.
      const from = how === 'line' ? endOf([ends[1], ends[0]], values) : ends[0]
      const to = how === 'segment' ? ends[1] : endOf(ends, values)
      stroke(context, [
        [x(from[0]), y(from[1])],
        [x(to[0]), y(to[1])],
      ])
      if (how === 'ray') arrow(context, scale, [x(from[0]), y(from[1])], [x(to[0]), y(to[1])])
    }
    if (joined === 'shape') {
      context.strokeStyle = hex(COLOR.teal)
      context.lineWidth = 0.005 * scale
      stroke(
        context,
        points.map(([at, high]) => [x(at), y(high)]),
        true,
      )
    }
  })
  for (const [at, high] of dotsOf(values)) dot(at, high, 0.006, COLOR.iron)
  if (curve && tangent) {
    const high = curve(read('at'))
    if (high >= axes.y.from && high <= axes.y.to) dot(read('at'), high, 0.009, COLOR.denim)
  }
  for (const [i, [at, high]] of points.entries()) {
    dot(at, high, 0.011, POINTS[i]!)
    if (points.length < 2) continue
    context.font = `700 ${0.026 * scale}px sans-serif`
    // The letter stays on the paper at the upper right corner too.
    const [left, below] = [
      at > axes.x.to - (axes.x.to - axes.x.from) / 12,
      high > axes.y.to - (axes.y.to - axes.y.from) / 12,
    ]
    context.fillText(
      'ABCD'[i]!,
      x(at) + (left ? -0.022 : 0.022) * scale,
      y(high) + (below ? 0.022 : -0.022) * scale,
    )
  }
}

function drawBars(context: Context, scale: number, values: Values | undefined, read: Read) {
  const { to } = heightsOf(values)
  const bars = barsOf(values)
  const [wide, high] = [(WIDTH - 2 * EDGE) * scale, (DEPTH - 2 * EDGE) * scale]
  const y = (value: number) => high / 2 - (value / to) * high
  context.font = `600 ${0.021 * scale}px sans-serif`
  context.lineWidth = 0.001 * scale
  for (const value of labelsOf(heightsOf(values))) {
    context.strokeStyle = '#b9c4c9'
    stroke(context, [
      [-wide / 2, y(value)],
      [wide / 2, y(value)],
    ])
    context.textAlign = 'right'
    context.fillText(written(value), -wide / 2 - 0.008 * scale, y(value))
  }
  context.textAlign = 'center'
  const each = wide / bars
  for (let i = 0; i < bars; i++) {
    const [left, height] = [-wide / 2 + (i + 0.2) * each, read(`bar-${i + 1}`)]
    context.fillStyle = hex(i % 2 ? COLOR.teal : COLOR.coral)
    context.fillRect(left, y(height), each * 0.6, high / 2 - y(height))
    context.fillStyle = hex(COLOR.iron)
    context.fillText(String(i + 1), left + each * 0.3, high / 2 + 0.022 * scale)
  }
  context.strokeStyle = hex(COLOR.iron)
  context.lineWidth = 0.003 * scale
  stroke(context, [
    [-wide / 2, high / 2],
    [wide / 2, high / 2],
  ])
}

export function buildGraph(equipment: string, values?: Values): MathModel {
  let read: Read = () => 0
  const paper = plate(WIDTH, DEPTH, PIXELS, (context, scale) => {
    if (equipment === 'bar-chart') drawBars(context, scale, values, read)
    // Before the learner starts there is nothing to read yet, and a wave of length 0 cannot be drawn.
    else drawGraph(context, scale, values, read)
  })
  paper.position.y = 0.0085
  const board = new Group().add(
    new Kit().box([WIDTH + 0.03, 0.016, DEPTH + 0.03], COLOR.walnut, { at: [0, 0, 0] }).build(),
    paper,
  )
  // It slopes toward the learner, so the far numbers are easier to read.
  const slope = 0.2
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
