// A small oil painting on canvas in its frame. It is built facing +z, and the layers end at different places toward +x.
// At the end it is mirrored and turned by 45 degrees. So the cut goes through it at a slant and takes away the left of
// the shell, and a learner in front of the cut still sees the picture. The layers are much thicker than real ones. How the layers come one after another is in framed-painting-motion.ts.
import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  PlaneGeometry,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import { LAYERS, layerAt, pathOf } from './framed-painting-motion.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'

const { PI, max, min, sin } = Math

const COLORS = {
  wood: 0xc79a62,
  key: 0x9a6b3a,
  canvas: 0xcdbb95,
  thread: 0xb19e76,
  tack: 0x5b6066,
  size: 0xe3bd6a,
  ground: 0xf4efe2,
  sketch: 0x3a3430,
  frame: 0x6a3f22,
  gold: 0xc99b3c,
  board: 0x9b8a70,
  screw: 0xaab0b5,
  wire: 0x9aa1a6,
  varnish: 0xc8c0a8,
}
/** The same picture twice: quiet colors below, strong ones on top, because the film of varnish dulls them. */
const FIRST = { sky: 0xb9c3c4, far: 0x8f9c94, hill: 0x8b8a5c, field: 0xa8905a }
const TOP = {
  sky: 0x58abee,
  light: 0xffdf7a,
  sun: 0xffa700,
  far: 0x3c68a8,
  hill: 0x1a6f24,
  field: 0xedaa06,
  row: 0xb16100,
  wall: 0xfff8e4,
  roof: 0xa90a06,
  door: 0x2a0a04,
  trunk: 0x2b0c04,
  leaves: 0x0a4212,
  bright: 0x3f9b1f,
}

const TURN = PI / 4
const UP = new Vector3(0, 1, 0)

/** Swaps left and right. The corners of each triangle change places, so that it still faces outward. */
function mirrored(geometry: BufferGeometry): BufferGeometry {
  const { position, normal } = geometry.attributes
  for (let i = 0; i < position!.count; i++) {
    position!.setX(i, -position!.getX(i))
    normal!.setX(i, -normal!.getX(i))
  }
  const order = geometry.index
    ? Array.from(geometry.index.array)
    : Array.from({ length: position!.count }, (_, i) => i)
  for (let i = 0; i < order.length; i += 3) [order[i], order[i + 1]] = [order[i + 1]!, order[i]!]
  geometry.setIndex(order)
  return geometry
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name: string) => {
    const made: Body = { part, name, pieces: [] }
    bodies.push(made)
    // The low tier shows flat colors, so there one surface is enough
    return (geometry: BufferGeometry, surface: Surface, color: number) =>
      void made.pieces.push({
        geometry,
        surface: tier === 'low' && surface !== 'glass' ? 'paint' : surface,
        color,
      })
  }
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  const extruded = (shape: Shape, z0: number, z1: number, curveSegments = by(8, 16, 28)) =>
    new ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false, curveSegments }).translate(0, 0, z0)

  // Half the width and height of the canvas, and where each layer ends on the right
  const [WIDE, HIGH] = [0.15, 0.11]
  const ENDS = { canvas: 0.108, size: 0.088, ground: 0.068, first: 0.04 }
  const Z = { canvas: 0.002, size: 0.0032, ground: 0.0052, first: 0.0072, paint: 0.0092, varnish: 0.0112 }

  // --- Stretcher: four bars with slanted ends, and two wedges in each corner ---
  const wood = body('stretcher', 'stretcher')
  const BAR = 0.026
  const bar = (length: number) => {
    const half = length / 2
    const shape = new Shape()
    shape.moveTo(-half, 0)
    shape.lineTo(half, 0)
    shape.lineTo(half - BAR + 0.0004, BAR)
    shape.lineTo(-half + BAR - 0.0004, BAR)
    shape.closePath()
    return extruded(shape, -0.017, 0)
  }
  wood(bar(2 * WIDE - 0.0008).translate(0, -HIGH, 0), 'wood', COLORS.wood)
  wood(
    bar(2 * WIDE - 0.0008)
      .rotateZ(PI)
      .translate(0, HIGH, 0),
    'wood',
    COLORS.wood,
  )
  wood(
    bar(2 * HIGH - 0.0008)
      .rotateZ(-PI / 2)
      .translate(-WIDE, 0, 0),
    'wood',
    COLORS.wood,
  )
  wood(
    bar(2 * HIGH - 0.0008)
      .rotateZ(PI / 2)
      .translate(WIDE, 0, 0),
    'wood',
    COLORS.wood,
  )
  const keys = body('keys', 'keys')
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const turned of [false, true]) {
        // A thin wedge lies against each bar, with its point in the corner
        const wedge = new Shape()
        const [cx, cy] = [sx * (WIDE - BAR), sy * (HIGH - BAR)]
        const at = (a: number, b: number): [number, number] =>
          turned ? [cx - sx * b, cy - sy * a] : [cx - sx * a, cy - sy * b]
        wedge.moveTo(...at(0.0006, 0.0004))
        wedge.lineTo(...at(0.026, 0.0004))
        wedge.lineTo(...at(0.026, 0.0085))
        wedge.closePath()
        keys(extruded(wedge, turned ? -0.0085 : -0.0145, turned ? -0.004 : -0.01), 'wood', COLORS.key)
      }

  // --- Canvas: a sheet in front, folded around three edges, with tacks ---
  const canvas = body('canvas', 'canvas')
  const T = 0.0014
  canvas(box(-WIDE - T, ENDS.canvas, -HIGH - T, HIGH + T, 0.0002, Z.canvas), 'skin', COLORS.canvas)
  canvas(box(-WIDE - T, -WIDE - 0.0002, -HIGH - T, HIGH + T, -0.0155, 0.0002), 'skin', COLORS.canvas)
  for (const s of [-1, 1]) {
    const [a, b] = [s * (HIGH + 0.0002), s * (HIGH + T)]
    canvas(box(-WIDE - 0.0002, ENDS.canvas, min(a, b), max(a, b), -0.0155, 0.0002), 'skin', COLORS.canvas)
    for (let x = -0.13; x < ENDS.canvas; x += 0.04)
      canvas(
        new CylinderGeometry(0.0022, 0.0022, 0.0008, by(6, 12, 18)).translate(
          x,
          s * (HIGH + T + 0.0004),
          -0.009,
        ),
        'dark-steel',
        COLORS.tack,
      )
  }
  for (let y = -0.08; y < 0.09; y += 0.04)
    canvas(
      new CylinderGeometry(0.0022, 0.0022, 0.0008, by(6, 12, 18))
        .rotateZ(PI / 2)
        .translate(-WIDE - T - 0.0004, y, -0.009),
      'dark-steel',
      COLORS.tack,
    )
  // The weave: flat strips, because the sides of such thin threads would shine through the glue
  const across = by(56, 116, 170)
  for (let i = 0; i < across; i++) {
    const x = -WIDE + ((ENDS.canvas + WIDE - 0.001) * (i + 0.5)) / across
    canvas(new PlaneGeometry(0.0008, 2 * HIGH).translate(x, 0, Z.canvas + 0.0004), 'skin', COLORS.thread)
  }
  const up = by(24, 60, 100)
  for (let i = 0; i < up; i++) {
    const y = -HIGH + (2 * HIGH * (i + 0.5)) / up
    canvas(
      new PlaneGeometry(WIDE + ENDS.canvas, 0.0008).translate(
        (ENDS.canvas - WIDE) / 2,
        y,
        Z.canvas + 0.0003,
      ),
      'skin',
      COLORS.thread,
    )
  }

  // --- Glue and ground ---
  body('size', 'size')(
    box(-WIDE, ENDS.size, -HIGH, HIGH, Z.canvas + 0.0001, Z.size),
    'ceramic',
    COLORS.size,
  )
  body('ground', 'ground')(
    box(-WIDE, ENDS.ground, -HIGH, HIGH, Z.size + 0.0001, Z.ground),
    'bone',
    COLORS.ground,
  )

  // --- The picture: hills, a field, a tree and a house. Heights of the hills at a place x ---
  const farAt = (x: number) => 0.018 + 0.016 * sin((x + 0.05) * 28) + 0.006 * sin(x * 61)
  const hillAt = (x: number) => -0.012 + 0.016 * sin((x - 0.02) * 21 + 1.2)
  const fieldAt = (x: number) => -0.05 - 0.012 * sin((x + 0.03) * 17)
  const count = by(14, 40, 80)
  const land = (edge: (x: number) => number, x0: number, x1: number) => {
    const shape = new Shape()
    shape.moveTo(x0, -HIGH)
    for (let i = 0; i <= count; i++) {
      const x = x0 + ((x1 - x0) * i) / count
      shape.lineTo(x, edge(x))
    }
    shape.lineTo(x1, -HIGH)
    shape.closePath()
    return shape
  }
  const HOUSE = { x: -0.075, y: -0.034, w: 0.036, h: 0.024 }
  const TREE = { x: -0.02, y: -0.044 }

  // --- Sketch: dark lines along the same shapes ---
  const sketch = body('sketch', 'sketch')
  const [Z0, Z1] = [Z.ground + 0.0001, Z.ground + 0.0006]
  const line = (points: [number, number][], thick = 0.0011) => {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1]!, points[i]!]
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
      const length = Math.hypot(dx, dy)
      sketch(
        new BoxGeometry(length + thick * 0.6, thick, Z1 - Z0)
          .rotateZ(Math.atan2(dy, dx))
          .translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (Z0 + Z1) / 2),
        'plastic',
        COLORS.sketch,
      )
    }
  }
  const END = ENDS.ground - 0.002
  const curve = (edge: (x: number) => number) => {
    const parts = by(10, 24, 44)
    line(
      Array.from({ length: parts + 1 }, (_, i): [number, number] => {
        const x = -WIDE + 0.002 + ((END + WIDE - 0.002) * i) / parts
        return [x, edge(x)]
      }),
    )
  }
  for (const edge of [farAt, hillAt, fieldAt]) curve(edge)
  const { x: hx, y: hy, w, h } = HOUSE
  line([
    [hx, hy],
    [hx + w, hy],
    [hx + w, hy + h],
    [hx, hy + h],
    [hx, hy],
  ])
  line([
    [hx - 0.004, hy + h],
    [hx + w / 2, hy + h + 0.02],
    [hx + w + 0.004, hy + h],
  ])
  line([
    [TREE.x, TREE.y],
    [TREE.x, TREE.y + 0.03],
  ])
  const ring = (x: number, y: number, r: number) =>
    line(
      Array.from({ length: by(9, 17, 29) }, (_, i, all = by(8, 16, 28)): [number, number] => [
        x + r * Math.cos((2 * PI * i) / all),
        y + r * sin((2 * PI * i) / all),
      ]),
    )
  ring(TREE.x, TREE.y + 0.05, 0.022)
  // The rows of the field go on to the right, where the paint ends
  for (const x of [0.03, 0.05])
    line([
      [x, -HIGH + 0.004],
      [x - 0.012, fieldAt(x) - 0.004],
    ])

  // --- First colors: three quiet areas ---
  const first = body('first-paint', 'first-paint')
  const F0 = Z1 + 0.0001
  first(box(-WIDE, ENDS.first, -HIGH, HIGH, F0, Z.first - 0.0009), 'plastic', FIRST.sky)
  first(extruded(land(farAt, -WIDE, ENDS.first), Z.first - 0.0009, Z.first - 0.0006), 'plastic', FIRST.far)
  first(
    extruded(land(hillAt, -WIDE, ENDS.first), Z.first - 0.0006, Z.first - 0.0003),
    'plastic',
    FIRST.hill,
  )
  first(extruded(land(fieldAt, -WIDE, ENDS.first), Z.first - 0.0003, Z.first), 'plastic', FIRST.field)

  // --- Top paint: the whole picture. Each thing lies a little above the one behind it ---
  const paint = body('paint', 'paint')
  const P0 = Z.first + 0.0001
  const lift = (level: number) => P0 + 0.0005 + 0.00022 * level
  paint(box(-WIDE, WIDE, -HIGH, HIGH, P0, lift(0)), 'paint', TOP.sky)
  const patch = (shape: Shape, level: number, color: number) =>
    paint(extruded(shape, lift(level) - 0.0002, lift(level + 1)), 'paint', color)
  const blob = (x: number, y: number, rx: number, ry: number) => {
    const shape = new Shape()
    shape.absellipse(x, y, rx, ry, 0, 2 * PI, false, 0)
    return shape
  }
  const poly = (...points: [number, number][]) => {
    const shape = new Shape()
    points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)))
    shape.closePath()
    return shape
  }
  patch(blob(0.07, 0.062, 0.034, 0.028), 0, TOP.light)
  patch(blob(0.07, 0.062, 0.017, 0.017), 1, TOP.sun)
  for (const [x, y, r] of [
    [-0.09, 0.082, 0.024],
    [-0.066, 0.076, 0.02],
    [-0.006, 0.09, 0.018],
  ] as const)
    patch(blob(x, y, r, r * 0.32), 0, TOP.wall)
  patch(land(farAt, -WIDE, WIDE), 1, TOP.far)
  patch(land(hillAt, -WIDE, WIDE), 2, TOP.hill)
  patch(land(fieldAt, -WIDE, WIDE), 3, TOP.field)
  for (let i = 0; i < 7; i++) {
    const x = -0.13 + i * 0.043
    const top = fieldAt(x) - 0.003
    patch(
      poly([x, -HIGH + 0.001], [x + 0.005, -HIGH + 0.001], [x - 0.008, top], [x - 0.0095, top]),
      4,
      TOP.row,
    )
  }
  patch(poly([hx, hy], [hx + w, hy], [hx + w, hy + h], [hx, hy + h]), 4, TOP.wall)
  patch(poly([hx - 0.004, hy + h], [hx + w + 0.004, hy + h], [hx + w / 2, hy + h + 0.02]), 5, TOP.roof)
  patch(
    poly([hx + 0.014, hy], [hx + 0.023, hy], [hx + 0.023, hy + 0.015], [hx + 0.014, hy + 0.015]),
    5,
    TOP.door,
  )
  patch(
    poly(
      [TREE.x - 0.003, TREE.y],
      [TREE.x + 0.003, TREE.y],
      [TREE.x + 0.002, TREE.y + 0.035],
      [TREE.x - 0.002, TREE.y + 0.035],
    ),
    4,
    TOP.trunk,
  )
  patch(blob(TREE.x, TREE.y + 0.05, 0.021, 0.024), 5, TOP.leaves)
  patch(blob(TREE.x + 0.006, TREE.y + 0.057, 0.009, 0.01), 6, TOP.bright)

  // --- Varnish: a clear film. It has no back, because the cut would color it red ---
  const V0 = lift(7) + 0.0002
  body('varnish', 'varnish')(
    new PlaneGeometry(2 * WIDE, 2 * HIGH).translate(0, 0, V0),
    'glass',
    COLORS.varnish,
  )

  // --- Frame: rings that lie on each other. The front one holds the edge of the picture ---
  const frame = body('frame', 'frame')
  const ringOf = (out: number, into: number, z0: number, z1: number, bevel = 0) => {
    const at = (inset: number) => [WIDE + inset, HIGH + inset] as const
    const [ox, oy] = at(out - bevel)
    const [ix, iy] = at(into + bevel)
    const shape = poly([-ox, -oy], [ox, -oy], [ox, oy], [-ox, oy])
    const hole = new Path()
    hole.moveTo(-ix, -iy)
    hole.lineTo(-ix, iy)
    hole.lineTo(ix, iy)
    hole.lineTo(ix, -iy)
    hole.closePath()
    shape.holes.push(hole)
    return new ExtrudeGeometry(shape, {
      depth: z1 - z0 - 2 * bevel,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: by(1, 3, 6),
    }).translate(0, 0, z0 + bevel)
  }
  const FRONT = V0 + 0.0013
  frame(ringOf(0.034, 0.0032, -0.021, FRONT), 'wood', COLORS.frame)
  frame(ringOf(0.034, 0.006, FRONT + 0.0001, FRONT + 0.0085, 0.003), 'wood', COLORS.frame)
  frame(ringOf(0.0055, -0.005, FRONT + 0.0001, FRONT + 0.0045, 0.0015), 'brass', COLORS.gold)

  // --- Board on the back, with screws ---
  const board = body('board', 'board')
  board(
    box(-WIDE - 0.018, WIDE + 0.018, -HIGH - 0.018, HIGH + 0.018, -0.0236, -0.0212),
    'bone',
    COLORS.board,
  )
  for (const x of [-0.155, -0.075, 0.075, 0.155])
    for (const s of [-1, 1])
      board(
        new CylinderGeometry(0.0034, 0.0034, 0.0012, by(8, 16, 24))
          .rotateX(PI / 2)
          .translate(x, s * (HIGH + 0.012), -0.0243),
        'machined',
        COLORS.screw,
      )

  // --- Two rings and the wire between them ---
  const wire = body('wire', 'wire')
  const RING = { x: WIDE + 0.026, y: 0.045 }
  for (const s of [-1, 1]) {
    wire(
      box(s * RING.x - 0.005, s * RING.x + 0.005, RING.y - 0.02, RING.y - 0.006, -0.0228, -0.0212),
      'machined',
      COLORS.screw,
    )
    wire(
      new TorusGeometry(0.0058, 0.0011, by(5, 8, 12), by(12, 24, 36)).translate(
        s * RING.x,
        RING.y,
        -0.0236,
      ),
      'machined',
      COLORS.screw,
    )
  }
  wire(
    new TubeGeometry(
      new CatmullRomCurve3([
        new Vector3(-RING.x, RING.y - 0.003, -0.0245),
        new Vector3(-0.09, RING.y - 0.011, -0.0268),
        new Vector3(0, RING.y - 0.015, -0.0272),
        new Vector3(0.09, RING.y - 0.011, -0.0268),
        new Vector3(RING.x, RING.y - 0.003, -0.0245),
      ]),
      by(16, 36, 60),
      0.0009,
      by(5, 8, 12),
    ),
    'machined',
    COLORS.wire,
  )

  for (const { pieces } of bodies) for (const { geometry } of pieces) mirrored(geometry).rotateY(TURN)

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {}
    for (const layer of LAYERS) {
      const { away, seen } = layerAt(layer, phase)
      const [up, front] = pathOf(layer, phase)
      made[layer] = {
        position: new Vector3(0, up * away, front * away).applyAxisAngle(UP, TURN),
        scale: seen > 0.03 ? new Vector3(seen, seen, seen) : none,
      }
    }
    return made
  }
  return { bodies, pose, frames: by(60, 120, 160) }
}
