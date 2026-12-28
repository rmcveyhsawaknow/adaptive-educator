// A small clubhouse that turns into its own floor plan. The cut takes away all that is higher than 4 feet above the floor,
// as in a plan. The rooms and how they change are in clubhouse-motion.ts. One foot here is 5 centimeters.
import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Shape,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  CUT,
  DOOR,
  DOORS,
  HOUSE,
  linesAt,
  roofAt,
  signsAt,
  SINK,
  sizesAt,
  solids,
  TOP,
  upperAt,
  WALLS,
  type Shown,
} from './clubhouse-motion.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { crisp } from './shapes.ts'

const { PI, atan2, hypot } = Math
/** Meters for one foot. */
const S = 0.05

const COLORS = {
  floor: 0xd9b382,
  base: 0x9a9a94,
  outer: 0xe9dfc8,
  inner: 0xf3efe4,
  roof: 0xa8513c,
  gable: 0xe0d3b6,
  door: 0x2f7f78,
  glass: 0x9fd0e6,
  frame: 0xffffff,
  sink: 0xf4f6f7,
  bowl: 0xa9b4bb,
  counter: 0xb98852,
  shelf: 0xcf9550,
  swing: 0x2f6fb5,
  paper: 0xe6e2d6,
  line: 0x1a2433,
  size: 0x2f6fb5,
}

type Range = readonly [number, number]

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name = part, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number) =>
      void made.pieces.push({ geometry: crisp(geometry.scale(S, S, S)), surface, color, smooth: true })
  }
  const block = (x: Range, y: Range, z: Range) =>
    new BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]).translate(
      (x[0] + x[1]) / 2,
      (y[0] + y[1]) / 2,
      (z[0] + z[1]) / 2,
    )

  const { left, right, back, front, inner, cross, thick } = HOUSE
  const half = thick / 2

  // --- Floor and walls. The walls are in two parts, one above the other, that meet just above the cut ---
  const SEAM = CUT + 0.03
  const floor = body('floor')
  floor(block([left - half, right + half], [-0.25, 0], [back - half, front + half]), 'wood', COLORS.floor)
  floor(block([left - 0.6, right + 0.6], [-0.8, -0.26], [back - 0.6, front + 0.6]), 'cast', COLORS.base)
  const lower = { outer: body('outer-walls'), inner: body('inner-walls') }
  const upper = body('upper-walls')
  for (const wall of WALLS) {
    const kind = wall.at === inner || wall.at === cross ? 'inner' : 'outer'
    const piece = ([from, to, low, high]: [number, number, number, number]) => {
      const across: Range = [wall.at - half, wall.at + half]
      return wall.along === 'x'
        ? block([from, to], [low, high], across)
        : block(across, [low, high], [from, to])
    }
    for (const part of solids(wall, 0.01, SEAM)) lower[kind](piece(part), 'paint', COLORS[kind])
    for (const part of solids(wall, SEAM + 0.004, TOP)) upper(piece(part), 'paint', COLORS[kind])
  }

  // --- Windows and doors ---
  // Both are cut at the seam as well, and the upper piece goes with the upper walls
  const cutAt = (add: (y: Range, high: boolean) => void, [y0, y1]: Range) => {
    if (y0 < SEAM) add([y0, Math.min(y1, SEAM)], false)
    if (y1 > SEAM) add([Math.max(y0, SEAM + 0.004), y1], true)
  }
  const windows = [body('windows'), body('windows', 'windows-high')] as const
  for (const wall of WALLS)
    for (const { from, to, low, high } of wall.openings.filter((open) => open.low > 0)) {
      const pane = (a: Range, b: Range, deep: number) =>
        wall.along === 'x'
          ? block(a, b, [wall.at - deep, wall.at + deep])
          : block([wall.at - deep, wall.at + deep], b, a)
      const edge = 0.22
      const add = (a: Range, b: Range, deep: number, surface: Surface, color: number) =>
        cutAt((y, up) => windows[up ? 1 : 0](pane(a, y, deep), surface, color), b)
      add([from + edge, to - edge], [low + edge, high - edge], 0.04, 'glass', COLORS.glass)
      add([from + 0.01, to - 0.01], [low + 0.01, low + edge], 0.18, 'paint', COLORS.frame)
      add([from + 0.01, to - 0.01], [high - edge, high - 0.01], 0.18, 'paint', COLORS.frame)
      for (const side of [from + 0.01, to - edge])
        add([side, side + edge - 0.01], [low + edge, high - edge], 0.18, 'paint', COLORS.frame)
    }
  const doors = [body('doors'), body('doors', 'doors-high')] as const
  const swing = body('door-swing', 'door-swing', { unshaded: true })
  for (const { hinge, wall, open } of DOORS) {
    // The open leaf stands at a right angle to its wall, just inside the opening
    const [x, z] = [hinge[0] + wall[0] * 0.08 + open[0] * half, hinge[1] + wall[1] * 0.08 + open[1] * half]
    const long = DOOR - half
    const range = (at: number, w: number, o: number): Range => {
      const end = at + w * 0.14 + o * long
      return [Math.min(at, end), Math.max(at, end)]
    }
    cutAt(
      (y, up) =>
        doors[up ? 1 : 0](
          block(range(x, wall[0], open[0]), y, range(z, wall[1], open[1])),
          'paint',
          COLORS.door,
        ),
      [0.06, 6.7],
    )
    const [kx, kz] = [x + open[0] * (long - 0.3), z + open[1] * (long - 0.3)]
    doors[0](
      new CylinderGeometry(0.1, 0.1, 0.6, by(8, 14, 20))
        .rotateX(wall[0] ? 0 : PI / 2)
        .rotateZ(wall[0] ? PI / 2 : 0)
        .translate(kx + wall[0] * 0.07, 3.1, kz + wall[1] * 0.07),
      'machined',
      COLORS.bowl,
    )
    swing(arc(hinge, wall, open, 0.07).translate(0, 0.03, 0), 'paint', COLORS.swing)
  }

  /** A thin quarter circle, flat on the floor, from the closed door to the open one. */
  function arc(hinge: Range, wall: Range, open: Range, wide: number) {
    const ring = new TorusGeometry(DOOR, wide, by(4, 6, 8), by(8, 18, 30), PI / 2)
    // Turn the ring flat, so that it starts at the closed door
    const start = atan2(-wall[1], wall[0])
    const way = Math.sign(wall[0] * open[1] - wall[1] * open[0])
    ring.rotateX(-PI / 2)
    // Flat now, it runs from x toward -z. Where the door opens the other way, begin a quarter turn back
    ring.rotateY(way > 0 ? start - PI / 2 : start)
    return ring.scale(1, 0.4, 1).translate(hinge[0], 0, hinge[1])
  }

  // --- Kitchen: a sink below the cut, and a cupboard above it ---
  const sink = body('sink')
  const ring = (x: Range, z: Range, y: Range, a: number, b: number) => {
    const shape = new Shape()
    const [cx, cz] = [(x[0] + x[1]) / 2, (z[0] + z[1]) / 2]
    shape.moveTo(x[0] - cx, z[0] - cz).lineTo(x[1] - cx, z[0] - cz).lineTo(x[1] - cx, z[1] - cz).lineTo(x[0] - cx, z[1] - cz).closePath() // prettier-ignore
    shape.holes.push(new Path().absellipse(0, 0, a, b, 0, 2 * PI, true))
    return new ExtrudeGeometry(shape, {
      depth: y[1] - y[0],
      bevelEnabled: false,
      curveSegments: by(10, 20, 32),
    })
      .rotateX(PI / 2)
      .translate(cx, y[1], cz)
  }
  sink(block(SINK.x, [0.02, 2.4], SINK.z), 'wood', COLORS.counter)
  sink(ring(SINK.x, SINK.z, [2.42, 3], 0.85, 0.55), 'ceramic', COLORS.sink)
  sink(block([5.4, 7.5], [2.405, 2.45], [-7.3, -6.1]), 'machined', COLORS.bowl)
  sink(new CylinderGeometry(0.07, 0.07, 0.6, by(8, 14, 20)).translate(6.45, 3.3, -7.38), 'machined', COLORS.bowl) // prettier-ignore
  sink(block([6.38, 6.52], [3.5, 3.62], [-7.4, -6.8]), 'machined', COLORS.bowl)
  const shelf = body('cupboard')
  shelf(block([5, 7.98], [4.9, 6.9], [-7.74, -6.7]), 'wood', COLORS.shelf)
  for (const x of [5.08, 6.52])
    shelf(block([x, x + 1.38], [4.98, 6.82], [-6.68, -6.6]), 'wood', COLORS.gable)

  // --- Roof: two slopes and a wall in the shape of a triangle at each end ---
  const roof = body('roof')
  const RIDGE = 4.4
  const eave = front + 1
  const slope = hypot(eave, RIDGE)
  for (const side of [-1, 1])
    roof(
      new BoxGeometry(right - left + 2, 0.35, slope)
        .translate(0, 0, side * (slope / 2))
        .rotateX(side * atan2(RIDGE, eave))
        .translate(0, TOP + RIDGE - 0.12, 0),
      'ceramic',
      COLORS.roof,
    )
  for (const x of [left, right]) {
    const end = new Shape()
    end
      .moveTo(-front - half, 0)
      .lineTo(front + half, 0)
      .lineTo(0, RIDGE - 0.38)
      .closePath()
    roof(
      new ExtrudeGeometry(end, { depth: thick, bevelEnabled: false })
        .rotateY(PI / 2)
        .translate(x - half, TOP + 0.03, 0),
      'paint',
      COLORS.gable,
    )
  }

  // --- The plan on its sheet. It is drawn flat, with the front of the house at the bottom, and stands behind the house ---
  const FOOT = 4.8
  const PLACE = -9.7
  /** From the front edge of the sheet up. */
  const high = (z: number) => front + 2.6 - z
  const sheet = body('plan', 'sheet', { unshaded: true })
  const [wideSheet, tall]: [Range, number] = [[left - 3.2, right + 1.4], high(back) + 1.2]
  sheet(block(wideSheet, [0, tall], [-0.2, 0]), 'paint', COLORS.paper)
  sheet(
    block([wideSheet[0] - 0.3, wideSheet[1] + 0.3], [-0.3, tall + 0.3], [-0.5, -0.21]),
    'wood',
    COLORS.shelf,
  )
  for (const x of [-9, 9])
    sheet(block([x - 0.25, x + 0.25], [-FOOT - 0.8, tall - 1], [-1, -0.51]), 'wood', COLORS.shelf)
  const lines = body('plan', 'lines', { unshaded: true })
  const signs = body('signs', 'signs', { unshaded: true })
  const sizes = body('sizes', 'sizes', { unshaded: true })
  /** A mark on the sheet, over a rectangle of the plan. */
  const mark = (x: Range, z: Range, deep = 0.12) => block(x, [high(z[1]), high(z[0])], [0.005, deep])
  for (const wall of WALLS)
    for (const [from, to] of solids({ ...wall, openings: wall.openings }, CUT, CUT + 0.01).filter(
      ([a, b]) => b > a,
    )) {
      const across: Range = [wall.at - half, wall.at + half]
      lines(wall.along === 'x' ? mark([from, to], across) : mark(across, [from, to]), 'paint', COLORS.line)
    }
  const fine = 0.05
  for (const wall of WALLS)
    for (const { from, to } of wall.openings.filter((open) => open.low > 0))
      for (const off of [-half + fine, 0, half - fine]) {
        const across: Range = [wall.at + off - fine, wall.at + off + fine]
        signs(wall.along === 'x' ? mark([from, to], across, 0.08) : mark(across, [from, to], 0.08), 'paint', COLORS.line) // prettier-ignore
      }
  for (const { hinge, wall, open } of DOORS) {
    const end = [hinge[0] + open[0] * DOOR, hinge[1] + open[1] * DOOR]
    const span = (a: number, b: number): Range => [Math.min(a, b) - 0.09, Math.max(a, b) + 0.09]
    signs(mark(span(hinge[0], end[0]!), span(hinge[1], end[1]!), 0.09), 'paint', COLORS.line)
    signs(
      arc(hinge, wall, open, fine)
        .rotateX(PI / 2)
        .translate(0, high(0), 0.05),
      'paint',
      COLORS.line,
    )
  }
  const [sx, sz] = [SINK.x, SINK.z]
  for (const z of sz) signs(mark([sx[0], sx[1]], [z - 0.06, z + 0.06], 0.08), 'paint', COLORS.line)
  for (const x of sx) signs(mark([x - 0.06, x + 0.06], [sz[0], sz[1]], 0.08), 'paint', COLORS.line)
  signs(
    new TorusGeometry(1, 0.07, by(4, 6, 8), by(14, 26, 40))
      .scale(0.8, 0.5, 0.6)
      .translate((sx[0] + sx[1]) / 2, high((sz[0] + sz[1]) / 2), 0.05),
    'paint',
    COLORS.line,
  )
  /** A line with a small stroke at each end. */
  const stroke = (x: number, z: number) =>
    new BoxGeometry(0.16, 1.1, 0.09).rotateZ(-PI / 4).translate(x, high(z), 0.06)
  const below = front + 1.5
  sizes(mark([left, right], [below - 0.06, below + 0.06], 0.08), 'paint', COLORS.size)
  for (const x of [left, inner, right]) sizes(stroke(x, below), 'paint', COLORS.size)
  const beside = left - 1.7
  sizes(mark([beside - 0.06, beside + 0.06], [back, front], 0.08), 'paint', COLORS.size)
  for (const z of [back, front]) sizes(stroke(beside, z), 'paint', COLORS.size)

  const tiny = (n: number) => Math.max(n, 1e-3)
  const lifted = ({ up, size }: Shown, height: number): Pose => ({
    position: new Vector3(0, (up + height * (1 - size)) * S, 0),
    scale: new Vector3(tiny(size), tiny(size), tiny(size)),
  })
  const grown = (size: number): Pose => ({
    position: new Vector3(0, FOOT * S, PLACE * S),
    scale: new Vector3(size > 0 ? 1 : 1e-3, tiny(size), size > 0 ? 1 : 1e-3),
  })
  const pose = (phase: number): Record<string, Pose> => ({
    roof: lifted(roofAt(phase), TOP + 2),
    'upper-walls': lifted(upperAt(phase), CUT + 2),
    'windows-high': lifted(upperAt(phase), CUT + 2),
    'doors-high': lifted(upperAt(phase), CUT + 2),
    cupboard: lifted(upperAt(phase), CUT + 2),
    // The empty sheet stands there from the start, so the model has its full height at rest
    sheet: grown(1),
    lines: grown(linesAt(phase)),
    signs: grown(signsAt(phase)),
    sizes: grown(sizesAt(phase)),
  })
  return { bodies, pose, frames: by(100, 140, 180) }
}
