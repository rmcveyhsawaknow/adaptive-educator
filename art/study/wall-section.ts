// A piece of a wood-framed wall with a doorway, in its real size: studs, plates, a header, panels on the front and
// drywall on the back. The cut takes the front panels away. How it goes together is in wall-section-motion.ts.
import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Path,
  Quaternion,
  Shape,
  TubeGeometry,
  Vector3,
  type Color,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import {
  arrow,
  coming,
  CRIPPLES,
  FRAMES,
  hasCable,
  HEADER,
  HIGH,
  isSawn,
  JUMPS,
  KINGS,
  LEVEL,
  OPENING,
  PATHS,
  PER_PATH,
  plateDown,
  STUDS,
  TRIMMERS,
  WALL,
} from './wall-section-motion.ts'

const { PI, sin, floor } = Math
/** Meters in an inch. */
const S = 0.0254
const { thick, deep, long } = WALL
const FACE = deep / 2
const MIDDLE = long / 2

const COLORS = {
  stud: 0xe2bd86,
  king: 0xd7a765,
  trimmer: 0xcf9550,
  header: 0xc58a4a,
  cripple: 0xe0b377,
  plate: 0xdcb37a,
  tie: 0xd2a468,
  plywood: 0xb98f5c,
  panel: 0xc79a5e,
  drywall: 0xe9e7e1,
  floor: 0xb99a70,
  pencil: 0x2b2f36,
  nail: 0x9aa1a8,
  cable: 0xe8c33a,
  box: 0x2f6fb5,
  load: 0xd23b2a,
}

/** A fixed number from 0 to 1 for a place on a grid. */
const chance = (a: number, b: number, c = 0) => {
  const n = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453
  return n - floor(n)
}

export function build(tier: Tier): StudySource {
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  type Tint = (point: Vector3, target: Color) => Color
  const body = (part: string, name = part, unshaded = false) => {
    const made: Body = { part, name, pieces: [], unshaded }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, tint?: Tint) =>
      void made.pieces.push({ geometry: geometry.scale(S, S, S), surface, color, tint })
  }

  /** Lines of grain along a board: slow along it, quick across it. */
  const grain =
    (along: 'x' | 'y', seed: number): Tint =>
    (point, target) => {
      const [length, across] = along === 'x' ? [point.x, point.y] : [point.y, point.x]
      const wave = sin((length / S) * 0.11 + seed) * 0.5
      const line = sin(((point.z + across * 0.7) / S) * 4.4 + wave * 3 + seed * 5)
      return target.multiplyScalar(0.93 + 0.08 * line + 0.05 * (chance(seed, 3) - 0.5))
    }
  /** The end of a board: a rectangle with slightly round edges. More points on it carry the grain. */
  const profile = (wide: number, high: number) => {
    const shape = new Shape()
    const round = 0.12
    const parts = by(1, 6, 10)
    const [a, b] = [wide / 2, high / 2]
    const side = (x0: number, y0: number, x1: number, y1: number) => {
      for (let i = 0; i <= parts; i++) {
        const t = i / parts
        const [x, y] = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]
        if (shape.curves.length === 0 && i === 0 && x0 === -a + round && y0 === -b) shape.moveTo(x, y)
        else shape.lineTo(x, y)
      }
    }
    side(-a + round, -b, a - round, -b)
    side(a, -b + round, a, b - round)
    side(a - round, b, -a + round, b)
    side(-a, b - round, -a, -b + round)
    shape.closePath()
    return shape
  }
  const bar = (wide: number, high: number, length: number) =>
    new ExtrudeGeometry(profile(wide, high), {
      depth: length,
      bevelEnabled: false,
      steps: Math.max(1, Math.round((length / 96) * by(1, 14, 26))),
    })
  /** A board that stands, `x` in its middle. */
  const upright = (x: number, y0: number, y1: number) =>
    bar(thick, deep, y1 - y0).rotateX(-PI / 2).translate(x - MIDDLE, y0, 0) // prettier-ignore
  /** A board that lies flat, or on edge when `high` is more than its depth. */
  const lying = (x0: number, x1: number, y0: number, high: number = thick, depth: number = deep, z = 0) =>
    bar(depth, high, x1 - x0).rotateY(PI / 2).translate(x0 - MIDDLE, y0 + high / 2, z) // prettier-ignore

  // --- Floor and plates ---
  const ground = body('floor')
  ground(
    new BoxGeometry(long + 10, 0.72, 20, by(1, 40, 70), 1, by(1, 10, 18)).translate(0, -0.37, 0),
    'wood',
    COLORS.floor,
    (point, target) => target.multiplyScalar(0.94 + 0.09 * sin((point.z / S) * 2.1 + sin((point.x / S) * 0.13) * 2)), // prettier-ignore
  )

  const { left, right, high } = OPENING
  const sole = body('sole-plate')
  sole(lying(0, left, LEVEL.sole), 'wood', COLORS.plate, grain('x', 1))
  sole(lying(right, long, LEVEL.sole), 'wood', COLORS.plate, grain('x', 1))
  const piece = body('sole-plate', 'sole-piece')
  piece(lying(left, right, LEVEL.sole), 'wood', COLORS.plate, grain('x', 1))
  const top = body('top-plate')
  top(lying(0, long, LEVEL.top), 'wood', COLORS.plate, grain('x', 2))

  /** Pencil lines on the front edge of a plate: two for each stud, and a cross between them. */
  const marks = (add: ReturnType<typeof body>, y: number, places: readonly number[]) => {
    for (const x of places) {
      for (const side of [-1, 1])
        add(new BoxGeometry(0.1, thick - 0.2, 0.03).translate(x - MIDDLE + side * 0.72, y + thick / 2, FACE + 0.012), 'paint', COLORS.pencil) // prettier-ignore
      for (const lean of [-1, 1])
        add(new BoxGeometry(0.1, 1.15, 0.03).rotateZ(lean * 0.75).translate(x - MIDDLE, y + thick / 2, FACE + 0.012), 'paint', COLORS.pencil) // prettier-ignore
    }
  }
  const standing = [...STUDS, ...KINGS, ...TRIMMERS]
  marks(sole, LEVEL.sole, standing)
  marks(top, LEVEL.top, [...standing, ...CRIPPLES])

  // --- Studs. Two of them have a hole for the cable ---
  const CABLE = { y: 44, z: 0, hole: 0.375 }
  const studs = body('studs')
  const bored = (x: number, seed: number) => {
    const [low, up] = [CABLE.y - 2, CABLE.y + 2]
    studs(upright(x, LEVEL.studs, low), 'wood', COLORS.stud, grain('y', seed))
    studs(upright(x, up, LEVEL.top), 'wood', COLORS.stud, grain('y', seed))
    const shape = new Shape()
    shape.moveTo(-FACE, -2)
    shape.lineTo(FACE, -2)
    shape.lineTo(FACE, 2)
    shape.lineTo(-FACE, 2)
    shape.closePath()
    shape.holes.push(new Path().absarc(CABLE.z, 0, CABLE.hole, 0, 2 * PI, true))
    studs(
      new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: by(5, 12, 20) })
        .rotateY(PI / 2)
        .translate(x - MIDDLE - thick / 2, CABLE.y, 0),
      'wood',
      COLORS.stud,
      grain('y', seed),
    )
  }
  STUDS.forEach((x, i) =>
    x < 20
      ? bored(x, 10 + i)
      : studs(upright(x, LEVEL.studs, LEVEL.top), 'wood', COLORS.stud, grain('y', 10 + i)),
  )

  // --- The doorway ---
  const kings = body('king-studs')
  KINGS.forEach((x, i) =>
    kings(upright(x, LEVEL.studs, LEVEL.top), 'wood', COLORS.king, grain('y', 20 + i)),
  )
  const trimmers = body('trimmers')
  TRIMMERS.forEach((x, i) =>
    trimmers(upright(x, LEVEL.studs, high), 'wood', COLORS.trimmer, grain('y', 30 + i)),
  )
  const header = body('header')
  const [from, to] = [left - thick, right + thick]
  for (const side of [-1, 1])
    header(lying(from, to, high, HEADER.high, thick, side), 'wood', COLORS.header, grain('x', 40 + side))
  header(new BoxGeometry(to - from, HEADER.high - 0.1, 0.48).translate((from + to) / 2 - MIDDLE, high + HEADER.high / 2, 0), 'wood', COLORS.plywood) // prettier-ignore
  const cripples = body('cripples')
  CRIPPLES.forEach((x, i) =>
    cripples(upright(x, high + HEADER.high, LEVEL.top), 'wood', COLORS.cripple, grain('y', 50 + i)),
  )
  const tie = body('second-plate')
  // Two boards. Their joint lies over a stud
  tie(lying(0, 16, LEVEL.tie), 'wood', COLORS.tie, grain('x', 60))
  tie(lying(16.06, long, LEVEL.tie), 'wood', COLORS.tie, grain('x', 61))

  // --- Cable and box ---
  const box = body('cable', 'cable-box')
  const wall = 0.12
  const [bx, by0] = [30, CABLE.y - 1.9]
  for (const [w, h, d, x, y, z] of [
    [2.3, 3.75, wall, bx, CABLE.y, -FACE + 2.04],
    [wall, 3.75, 2.6, bx - 1.1, CABLE.y, -FACE + 0.8],
    [wall, 3.75, 2.6, bx + 1.1, CABLE.y, -FACE + 0.8],
    [2.3, wall, 2.6, bx, by0 + wall / 2, -FACE + 0.8],
    [2.3, wall, 2.6, bx, CABLE.y + 1.84, -FACE + 0.8],
  ] as const)
    box(new BoxGeometry(w, h, d).translate(x - MIDDLE, y, z), 'plastic', COLORS.box)
  const cable = body('cable', 'cable-run')
  const way = [
    [-4, 43.2],
    [0.75, 44],
    [8, 43],
    [16, 44],
    [23, 43.4],
    [28.95, 44],
  ].map(([x, y]) => new Vector3(x! - MIDDLE, y, CABLE.z))
  cable(
    new TubeGeometry(new CatmullRomCurve3(way), by(16, 60, 100), 0.21, by(5, 10, 14)),
    'plastic',
    COLORS.cable,
  )

  // --- Panels in front: strands of wood, pressed and glued. The doorway is left open ---
  const strands: Tint = (point, target) => {
    const [x, y] = [point.x / S, point.y / S]
    const turned = chance(floor(x / 3.1), floor(y / 2.3)) > 0.5
    const flake = turned
      ? chance(floor(x / 2.6), floor(y / 0.9), 1)
      : chance(floor(x / 0.9), floor(y / 2.6), 2)
    return target.multiplyScalar(0.8 + 0.32 * flake)
  }
  const PANEL = { thick: 0.44, y0: 0.1, y1: 96.1 }
  /** The numbers from the first to the last, with steps of about `every` between them. */
  const lines = (corners: readonly number[], every: number) =>
    corners.flatMap((to, i) => {
      if (i === 0) return [to]
      const from = corners[i - 1]!
      const parts = Math.max(1, Math.round((to - from) / every))
      return Array.from({ length: parts }, (_, n) => from + ((to - from) * (n + 1)) / parts)
    })
  /** A sheet in one piece, with holes that start and end at its lines. `z` is its middle. */
  const sheet = (
    xs: number[],
    ys: number[],
    z: number,
    t: number,
    solid: (x: number, y: number) => boolean,
  ) => {
    const points: number[] = []
    const quad = (...corners: [number, number, number][]) => {
      const [a, b, c, d] = corners
      points.push(...a!, ...b!, ...c!, ...a!, ...c!, ...d!)
    }
    const is = (i: number, n: number) =>
      i >= 0 && n >= 0 && i < xs.length - 1 && n < ys.length - 1 && solid((xs[i]! + xs[i + 1]!) / 2, (ys[n]! + ys[n + 1]!) / 2) // prettier-ignore
    const [f, k] = [z + t / 2, z - t / 2]
    for (let i = 0; i < xs.length - 1; i++)
      for (let n = 0; n < ys.length - 1; n++) {
        if (!is(i, n)) continue
        const [x0, x1, y0, y1] = [xs[i]! - MIDDLE, xs[i + 1]! - MIDDLE, ys[n]!, ys[n + 1]!]
        quad([x0, y0, f], [x1, y0, f], [x1, y1, f], [x0, y1, f])
        quad([x1, y0, k], [x0, y0, k], [x0, y1, k], [x1, y1, k])
        if (!is(i - 1, n)) quad([x0, y0, k], [x0, y0, f], [x0, y1, f], [x0, y1, k])
        if (!is(i + 1, n)) quad([x1, y0, f], [x1, y0, k], [x1, y1, k], [x1, y1, f])
        if (!is(i, n - 1)) quad([x0, y0, k], [x1, y0, k], [x1, y0, f], [x0, y0, f])
        if (!is(i, n + 1)) quad([x0, y1, f], [x1, y1, f], [x1, y1, k], [x0, y1, k])
      }
    const made = new BufferGeometry()
    made.setAttribute('position', new Float32BufferAttribute(points, 3))
    made.computeVertexNormals()
    return made
  }
  const beside = (x: number, y: number) => x < left || x > right || y > high
  const seam = 48
  const fronts = [
    { name: 'panel-left', corners: [0.06, left, seam - 0.06] },
    { name: 'panel-right', corners: [seam + 0.06, right, long - 0.06] },
  ] as const
  const FRONT = FACE + 0.02 + PANEL.thick / 2
  for (const { name, corners } of fronts) {
    const add = body('panels', name)
    const every = by(40, 1.15, 0.75)
    add(
      sheet(lines(corners, every), lines([PANEL.y0, high, PANEL.y1], every), FRONT, PANEL.thick, beside),
      'wood',
      COLORS.panel,
      strands,
    )
    const nail = (x: number, y: number) =>
      add(new CylinderGeometry(0.17, 0.17, 0.05, by(4, 8, 12)).rotateX(PI / 2).translate(x - MIDDLE, y, FRONT + PANEL.thick / 2 + 0.02), 'machined', COLORS.nail) // prettier-ignore
    const [first, last] = [corners[0], corners[2]]
    const spacing = by(24, 6, 6)
    for (let y = 1; y < PANEL.y1; y += spacing)
      for (const x of [first + 0.45, last - 0.45]) if (x < left || x > right || y > high + 0.5) nail(x, y)
    for (const x of [16, 32, 64, 80])
      if (x > first && x < last)
        for (let y = 1; y < PANEL.y1; y += 2 * spacing)
          if (x < left || x > right || y > high + 0.5) nail(x, y)
  }

  // --- Drywall behind ---
  const drywall = body('drywall')
  const BACK = -FACE - 0.02 - 0.25
  // One piece, with the doorway and an opening for the box
  const [hatch, sill] = [
    [bx - 1.2, bx + 1.2],
    [CABLE.y - 1.95, CABLE.y + 1.95],
  ] as const
  drywall(
    sheet(
      lines([0, ...hatch, left, right, long], by(40, 12, 6)),
      lines([0.5, ...sill, high, HIGH], by(60, 12, 6)),
      BACK,
      0.5,
      (x, y) => beside(x, y) && !(x > hatch[0] && x < hatch[1] && y > sill[0] && y < sill[1]),
    ),
    'paint',
    COLORS.drywall,
  )

  // --- The load ---
  PATHS.forEach((_, path) => {
    for (let i = 0; i < PER_PATH; i++) {
      const add = body('load', `load-${path}-${i}`, true)
      const sides = by(8, 16, 24)
      add(new CylinderGeometry(0.75, 0.75, 6, sides).translate(0, 2, 0), 'paint', COLORS.load)
      add(new ConeGeometry(1.9, 4, sides).rotateX(PI).translate(0, -3, 0), 'paint', COLORS.load)
    }
  })

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const whole = new Vector3(1, 1, 1)
  const at = (x: number, y: number, z: number) => new Vector3(x, y, z).multiplyScalar(S)
  const pose = (phase: number): Record<string, Pose> => {
    /** Slides in from the front or the back, or down from above. */
    const come = (part: Parameters<typeof coming>[0], dir: readonly [number, number, number]): Pose => {
      const { there, ahead } = coming(part, phase)
      return { position: at(dir[0] * ahead, dir[1] * ahead, dir[2] * ahead), scale: there ? whole : none }
    }
    const wired = { scale: hasCable(phase) ? whole : none }
    const loads: Record<string, Pose> = {}
    PATHS.forEach((_, path) => {
      for (let i = 0; i < PER_PATH; i++) {
        const now = arrow(path, i, phase)
        loads[`load-${path}-${i}`] = now
          ? {
              position: at(now.x - MIDDLE, now.y, FACE + 3.2),
              rotation: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), now.turn),
              scale: whole,
            }
          : { scale: none }
      }
    })
    return {
      'top-plate': { position: at(0, -plateDown(phase), 0) },
      'sole-piece': { scale: isSawn(phase) ? none : whole },
      studs: come('studs', [0, 0, 26]),
      'king-studs': come('kings', [0, 0, 26]),
      trimmers: come('trimmers', [0, 0, 26]),
      header: come('header', [0, 0, 26]),
      cripples: come('cripples', [0, 0, 26]),
      'second-plate': come('tie', [0, 14, 0]),
      'cable-box': wired,
      'cable-run': wired,
      'panel-left': come('front', [0, 0, 26]),
      'panel-right': come('front', [0, 0, 26]),
      drywall: come('back', [0, 0, -26]),
      ...loads,
    }
  }
  return { bodies, pose, frames: FRAMES, jumps: JUMPS }
}
