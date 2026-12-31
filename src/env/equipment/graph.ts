import type { Control, Thing, World } from '../interaction/world'
import { lineOf, number, tidy, written } from './numbers'
import type { Catalog, Values } from './outfit'

// Graphs and bar charts for the work table: what the learner sets, and what checks can read. No three.js here.

export type Read = (property: string) => number
type Point = [x: number, y: number]

const NAMES = ['A', 'B', 'C', 'D']
const MOST_DOTS = 20
const MOST_BARS = 8

const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const count = (value: number | undefined, most: number) => between(Math.round(value ?? 0), 0, most)

/** The two axes. Everything the learner moves goes by their steps. */
export function axesOf(values: Values = {}) {
  const axis = (name: 'x' | 'y') =>
    lineOf({
      from: values[`${name}-from`] ?? -10,
      to: values[`${name}-to`] ?? 10,
      step: values[`${name}-step`] ?? 1,
    })
  return { x: axis('x'), y: axis('y') }
}

/** What there is to move on a graph. A graph that names nothing has one point. */
export function partsOf(values: Values = {}) {
  const lines = count(values.lines, 2)
  const curve = (['none', 'parabola', 'growth', 'wave'] as const)[count(values.curve, 3)]!
  const points = values.points === undefined && !lines && curve === 'none' ? 1 : count(values.points, 4)
  const join = count(values.join, 4)
  const pair = (value: number, last: number) =>
    points < last ? undefined : ([undefined, 'line', undefined, 'ray', 'segment'] as const)[value]
  return {
    lines,
    curve,
    points,
    /** What goes through or between the first two points, or around all of them. */
    joined: join === 2 && points > 2 ? 'shape' : pair(join, 2),
    /** The same for points C and D, when the first two have something of their own. */
    joined2: join === 2 ? undefined : pair(count(values['join-2'], 4), 4),
    tangent: values.tangent === 1 && curve !== 'none',
  } as const
}

/** Dots the lab has drawn already. */
export function dotsOf(values: Values = {}): Point[] {
  const { x, y } = axesOf(values)
  // A dot beside the paper is left out everywhere, so the picture and the words agree.
  return Array.from({ length: MOST_DOTS }, (_, i): Point => [
    values[`dot-${i + 1}-x`] ?? NaN,
    values[`dot-${i + 1}-y`] ?? NaN,
  ]).filter(([at, up]) => at >= x.from && at <= x.to && up >= y.from && up <= y.to)
}

export type Drawn = (x: number) => number

/** The dashed line or parabola the lab has drawn already. */
export function givenOf(values: Values = {}): Drawn | undefined {
  const { 'given-start': start, 'given-stretch': stretch } = values
  // A height alone is a level line.
  const slope = values['given-slope'] ?? (start === undefined ? undefined : 0)
  if (stretch !== undefined) {
    const [across, up] = [values['given-vertex-x'] ?? 0, values['given-vertex-y'] ?? 0]
    return (x) => stretch * (x - across) ** 2 + up
  }
  return slope === undefined ? undefined : (x) => slope * x + (start ?? 0)
}

/** The lines the learner sets, and the curve. */
export function linesOf(values: Values | undefined, read: Read): Drawn[] {
  return Array.from({ length: partsOf(values).lines }, (_, i) => {
    const which = i ? '-2' : ''
    const [slope, start] = [read(`slope${which}`), read(`start${which}`)]
    return (x) => slope * x + start
  })
}

export function curveOf(values: Values | undefined, read: Read): Drawn | undefined {
  switch (partsOf(values).curve) {
    case 'parabola':
      return (x) => read('stretch') * (x - read('vertex-x')) ** 2 + read('vertex-y')
    case 'growth':
      return (x) => read('first') * read('factor') ** x
    case 'wave':
      return (x) => read('middle') + read('height') * Math.sin((2 * Math.PI * x) / read('period'))
  }
}

/** How steep the curve is at one place. */
export function steepness(values: Values | undefined, read: Read, x: number): number {
  switch (partsOf(values).curve) {
    case 'parabola':
      return 2 * read('stretch') * (x - read('vertex-x'))
    case 'growth':
      return read('first') * read('factor') ** x * Math.log(read('factor'))
    case 'wave': {
      const turn = (2 * Math.PI) / read('period')
      return read('height') * turn * Math.cos(turn * x)
    }
    default:
      return 0
  }
}

export type Pair = [from: Point, to: Point]

/** What joins points A and B, and points C and D. */
export function pairsOf(values: Values | undefined, read: Read) {
  const { joined, joined2 } = partsOf(values)
  const points = pointsOf(values, read)
  return ([joined, joined2] as const).flatMap((how, i) =>
    how && how !== 'shape' ? [{ how, first: 2 * i, ends: points.slice(2 * i, 2 * i + 2) as Pair }] : [],
  )
}

/** The slope and the height at 0 of what goes through two points, unless it is upright. */
function throughOf([[ax, ay], [bx, by]]: Pair) {
  if (ax === bx) return
  const slope = (by - ay) / (bx - ax)
  return { slope, start: ay - slope * ax }
}

/** Where a ray from the first point leaves the grid. */
export function endOf([[ax, ay], [bx, by]]: Pair, values?: Values): Point {
  const { x, y } = axesOf(values)
  const [across, up] = [bx - ax, by - ay]
  const room = (from: number, step: number, axis: typeof x) =>
    step > 0 ? (axis.to - from) / step : step < 0 ? (axis.from - from) / step : Infinity
  const far = Math.min(room(ax, across, x), room(ay, up, y))
  return Number.isFinite(far) ? [ax + across * far, ay + up * far] : [ax, ay]
}

export const pointsOf = (values: Values | undefined, read: Read): Point[] =>
  Array.from({ length: partsOf(values).points }, (_, i) => [read(`x${i + 1}`), read(`y${i + 1}`)])

export const barsOf = ({ bars = 4 }: Values = {}) => Math.max(1, count(bars, MOST_BARS))
/** How high the bars can get. */
export const heightsOf = ({ most = 10, step = 1 }: Values = {}) => lineOf({ from: 0, to: most, step })

const spot = ([x, y]: Point) => `(${written(tidy(x))}, ${written(tidy(y))})`

function graphControls(values: Values = {}): Control[] {
  const { x, y } = axesOf(values)
  const { points, lines, curve, tangent } = partsOf(values)
  const show = (value: number) => written(value)
  const along = (axis: typeof x, property: string, name: string, usual: number) => {
    const { from, to, step } = axis
    const { start } = lineOf({ from, to, step, start: values[`start-${property}`] ?? usual })
    return number(property, name, { min: from, max: to, step, value: start, show })
  }
  const free = (property: string, name: string, min: number, max: number, step: number, usual: number) =>
    number(property, name, {
      min,
      max,
      step,
      value: lineOf({ from: min, to: max, step, start: values[`start-${property}`] ?? usual }).start,
      show,
    })
  const controls: Control[] = []
  // The points start next to each other, going inward where 0 is at the end of the grid.
  const zero = Math.round((between(0, x.from, x.to) - x.from) / x.step)
  const inward = zero + points - 1 > x.count ? -1 : 1
  for (let i = 0; i < points; i++) {
    const name = points > 1 ? `point ${NAMES[i]}` : 'the point'
    controls.push(
      along(x, `x${i + 1}`, `${name} across`, tidy(x.from + (zero + inward * i) * x.step)),
      along(y, `y${i + 1}`, `${name} up`, 0),
    )
  }
  const stepOf = (property: string, usual: number) => {
    const asked = values[`${property}-step`] ?? 0
    return asked > 0 ? asked : usual
  }
  const slopeStep = stepOf('slope', 0.5)
  // Steep enough for the axes: a graph of miles over hours needs slopes of 60.
  const needed = Math.max(10, (5 * (y.to - y.from)) / (x.to - x.from))
  const steepest = tidy(Math.ceil(needed / slopeStep) * slopeStep)
  const stretchStep = stepOf('stretch', 0.25)
  const mostStretch = tidy(Math.ceil(5 / stretchStep) * stretchStep)
  const factorStep = stepOf('factor', 0.1)
  for (let i = 0; i < lines; i++) {
    const [which, name] = [i ? '-2' : '', lines > 1 ? `${i ? 'second' : 'first'} line` : 'line']
    controls.push(
      free(`slope${which}`, `slope of the ${name}`, -steepest, steepest, slopeStep, i ? 0 : 1),
      along(y, `start${which}`, `height of the ${name} at 0`, 0),
    )
  }
  if (curve === 'parabola')
    controls.push(
      along(x, 'vertex-x', 'turning point across', 0),
      along(y, 'vertex-y', 'turning point up', 0),
      free('stretch', 'stretch', -mostStretch, mostStretch, stretchStep, 1),
    )
  if (curve === 'growth')
    controls.push(
      along(y, 'first', 'height at 0', 1),
      free('factor', 'growth factor', factorStep, 4, factorStep, 2),
    )
  if (curve === 'wave')
    controls.push(
      along({ ...y, from: 0, to: Math.max(y.step, y.to) }, 'height', 'height of the wave', y.step),
      free('period', 'length of one wave', x.step, x.to - x.from, x.step, (x.to - x.from) / 2),
      along(y, 'middle', 'middle of the wave', 0),
    )
  if (tangent) controls.push(along(x, 'at', 'touching line across', 0))
  return controls
}

/** As close as a person can read it: to a tenth of a step. */
const rounded = (value: number, step: number) => tidy(Math.round((value / step) * 10) * (step / 10))

/** Up to five places a dashed line goes through, for someone who cannot see it. */
function placesOn(given: Drawn, values?: Values): string {
  const { x, y } = axesOf(values)
  const every = Math.max(1, Math.ceil(x.count / 400))
  const seen = Array.from({ length: Math.floor(x.count / every) + 1 }, (_, i): Point => {
    const at = tidy(x.from + i * every * x.step)
    return [at, tidy(given(at))]
  }).filter(([, up]) => up >= y.from && up <= y.to)
  const exact = seen.filter(([, up]) => {
    const steps = (up - y.from) / y.step
    return Math.abs(steps - Math.round(steps)) < 1e-6
  })
  const from = exact.length > 1 ? exact : seen
  // The height at 0 and the turning point are what people read first, then the ends.
  const turn = values?.['given-stretch'] === undefined ? undefined : (values['given-vertex-x'] ?? 0)
  const wanted = [
    ...from.filter(([at]) => at === 0 || at === turn),
    from[0],
    from.at(-1),
    from[Math.floor(from.length / 2)],
    from[Math.floor(from.length / 4)],
  ].filter((place) => place !== undefined)
  const places = [...new Set(wanted)].slice(0, 5).sort(([a], [b]) => a - b)
  if (!places.length) return ''
  const list = places.map(([at, up]) => spot([at, rounded(up, y.step)])).join(', ')
  return ` ${from === exact ? 'through' : 'near'} ${list}`
}

const CURVES = { parabola: 'a curve with one turning point', growth: 'a growth curve', wave: 'a wave' }

function aboutGraph(values?: Values): string {
  const { x, y } = axesOf(values)
  const [dots, given] = [dotsOf(values), givenOf(values)]
  const parts = [
    `A grid that goes across from ${written(x.from)} to ${written(x.to)} and up from ${written(y.from)} to ${written(y.to)}.`,
  ]
  if (dots.length) parts.push(`Dots are drawn at ${dots.map(spot).join(', ')}.`)
  if (given) {
    const shape = values?.['given-stretch'] === undefined ? 'straight line' : 'curve'
    parts.push(`A dashed ${shape} is drawn${placesOn(given, values)}.`)
  }
  const { lines, curve, joined, joined2, tangent } = partsOf(values)
  for (const [how, from, to] of [
    [joined, 'A', 'B'],
    [joined2, 'C', 'D'],
  ] as const) {
    if (how === 'line') parts.push(`A line goes through points ${from} and ${to}.`)
    if (how === 'ray') parts.push(`A ray starts at point ${from} and goes on through point ${to}.`)
    if (how === 'segment') parts.push(`A line segment goes from point ${from} to point ${to}.`)
  }
  if (joined === 'shape') parts.push('Lines join the points to a shape.')
  if (lines)
    parts.push(lines > 1 ? 'There are two straight lines to set.' : 'There is a straight line to set.')
  if (curve !== 'none') {
    const touching = tangent ? ', and a straight line that touches it at one place' : ''
    parts.push(`There is ${CURVES[curve]} to set${touching}.`)
  }
  return parts.join(' ')
}

export const GRAPHS = {
  'graph-board': { name: 'graph board', about: aboutGraph, controls: graphControls },
  'bar-chart': {
    name: 'bar chart',
    about: (values) =>
      `A chart with ${barsOf(values) === 1 ? 'one bar' : `${barsOf(values)} bars side by side`}. You set how high each one is, up to ${heightsOf(values).to}.`,
    controls: (values) => {
      const { to, step } = heightsOf(values)
      return Array.from({ length: barsOf(values) }, (_, i) =>
        number(`bar-${i + 1}`, `bar ${i + 1}`, {
          min: 0,
          max: to,
          step,
          value: lineOf({ to, step, start: values?.[`start-bar-${i + 1}`] ?? 0 }).start,
        }),
      )
    },
  },
} satisfies Catalog as Catalog

/** Whether two sides of a shape go through each other. */
function meet([a, b]: readonly [Point, Point], [c, d]: readonly [Point, Point]): boolean {
  const side = ([ax, ay]: Point, [bx, by]: Point, [x, y]: Point) =>
    Math.sign((bx - ax) * (y - ay) - (by - ay) * (x - ax))
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0
}

/** Keeps what checks can read about a graph, and says what a person would see on it. */
export function plot(world: World, { id, equipment, values }: Thing): void {
  const read: Read = (property) => Number(world.value(id, property) ?? 0)
  // What cannot be worked out, such as the slope of an upright line, is right for no check.
  const keep = (property: string, value: number) =>
    world.setValue(id, property, Number.isFinite(value) ? tidy(value) : 'none')
  if (equipment === 'bar-chart') {
    const heights = Array.from({ length: barsOf(values) }, (_, i) => read(`bar-${i + 1}`))
    const total = heights.reduce((sum, height) => sum + height, 0)
    keep('total', total)
    keep('mean', total / heights.length)
    return
  }
  const { joined, lines: many, tangent } = partsOf(values)
  const { x, y } = axesOf(values)
  const points = pointsOf(values, read)
  const notes: string[] = []
  const pairs = pairsOf(values, read)
  const line = pairs.find(({ how }) => how === 'line')
  const through = line && throughOf(line.ends)

  for (const { how, first, ends } of pairs) {
    const [[ax, ay], [bx, by]] = ends
    const [right, up] = [Math.sign(bx - ax), Math.sign(by - ay)]
    const which = first ? '-2' : ''
    const both = first ? 'points C and D' : 'both points'
    const passes = throughOf(ends)
    keep(`join-slope${which}`, passes?.slope ?? NaN)
    keep(`join-start${which}`, passes?.start ?? NaN)
    // A ray has no end.
    if (how !== 'ray') keep(`length${which}`, Math.hypot(bx - ax, by - ay))
    if (!right && !up) notes.push(`${both} are in the same place`)
    else if (how === 'ray') {
      const side = right > 0 ? 'to the right' : 'to the left'
      const way = !right
        ? `straight ${up > 0 ? 'up' : 'down'}`
        : up
          ? `${up > 0 ? 'up' : 'down'} and ${side}`
          : `level ${side}`
      notes.push(
        `the ray from ${NAMES[first]} through ${NAMES[first + 1]} goes ${way}, on to the edge of the grid`,
      )
    } else {
      const way = !right
        ? 'goes straight up'
        : !up
          ? 'is level'
          : up === right
            ? 'goes up to the right'
            : 'goes down to the right'
      notes.push(
        `${how === 'line' ? `a line through ${both}` : `the segment from ${NAMES[first]} to ${NAMES[first + 1]}`} ${way}`,
      )
    }
  }
  if (joined === 'shape') {
    const sides = points.map((point, i) => [point, points[(i + 1) % points.length]!] as const)
    const crossed = sides.length === 4 && (meet(sides[0]!, sides[2]!) || meet(sides[1]!, sides[3]!))
    const area = Math.abs(sides.reduce((sum, [[ax, ay], [bx, by]]) => sum + ax * by - bx * ay, 0)) / 2
    keep('area', crossed ? NaN : area)
    keep(
      'perimeter',
      sides.reduce((sum, [[ax, ay], [bx, by]]) => sum + Math.hypot(bx - ax, by - ay), 0),
    )
    notes.push(
      crossed ? 'two sides cross each other' : 'lines join the points in order, and the last to the first',
    )
  }

  const lines = linesOf(values, read)
  if (many === 2) {
    const [first, second] = [read('slope'), read('slope-2')]
    if (first === second) {
      world.setValue(id, 'cross-x', 'none')
      world.setValue(id, 'cross-y', 'none')
      notes.push(
        read('start') === read('start-2') ? 'both lines are the same line' : 'the lines never cross',
      )
    } else {
      const across = (read('start-2') - read('start')) / (first - second)
      const up = lines[0]!(across)
      keep('cross-x', across)
      keep('cross-y', up)
      const [nearX, nearY] = [rounded(across, x.step), rounded(up, y.step)]
      const seen = across >= x.from && across <= x.to && up >= y.from && up <= y.to
      notes.push(
        seen
          ? `the lines cross ${nearX === tidy(across) && nearY === tidy(up) ? 'at' : 'near'} ${spot([nearX, nearY])}`
          : 'the lines cross outside the grid',
      )
    }
  }

  const curve = curveOf(values, read)
  if (curve && tangent) {
    const at = read('at')
    const [high, slope] = [curve(at), steepness(values, read, at)]
    keep('steepness', slope)
    if (Number.isFinite(high) && Number.isFinite(slope)) {
      // Two places on the touching line are what others read off the grid.
      const far = at + 2 * x.step > x.to ? -2 * x.step : 2 * x.step
      const [here, there] = [
        spot([at, rounded(high, y.step)]),
        spot([at + far, rounded(high + slope * far, y.step)]),
      ]
      const way = Math.abs(slope) < 1e-9 ? 'is level' : slope > 0 ? 'goes up' : 'goes down'
      notes.push(`the touching line ${way} and goes near ${here} and ${there}`)
    }
  }

  const given = givenOf(values)
  if (given && points.length) {
    const far = tidy(points[0]![1] - given(points[0]![0]))
    world.setValue(id, 'on-line', far === 0)
    const name = points.length > 1 ? 'point A' : 'the point'
    notes.push(`${name} is ${far === 0 ? 'on' : far > 0 ? 'above' : 'below'} the dashed line`)
  }

  const dots = dotsOf(values)
  const fit = lines[0] ?? curve ?? (through && ((at: number) => through.slope * at + through.start))
  if (dots.length && fit) {
    const above = dots.map(([across, up]) => tidy(up - fit(across)))
    // How far the dots are above or below, on average.
    keep('miss', above.reduce((sum, far) => sum + Math.abs(far), 0) / dots.length)
    const how = (many: number, where: string) => `${many} ${many === 1 ? 'dot is' : 'dots are'} ${where}`
    const what = lines.length > 1 ? 'the first line' : curve && !lines.length ? 'the curve' : 'the line'
    notes.push(
      `${how(above.filter((far) => far > 0).length, `above ${what}`)}, ${how(above.filter((far) => far < 0).length, 'below it')} and ${how(above.filter((far) => far === 0).length, 'on it')}`,
    )
  }
  world.setNote(id, notes.join(', '))
}
