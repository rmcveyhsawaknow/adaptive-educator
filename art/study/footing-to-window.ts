// A house wall, cut from the footing up to the window, with the slab beside it. It is
// built with the outside toward x and the inside toward -x, and then turned, so that the outside faces the learner. The
// floor of the slab is at 0. One inch of the real house is 0.0022 m here. The order in which the
// layers come off is in footing-to-window-motion.ts.
import { BoxGeometry, CylinderGeometry, SphereGeometry, Vector3, type BufferGeometry } from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, workshop } from './parts.ts'
import {
  flapAt,
  rainAt,
  sidesAt,
  sidingAt,
  sillAt,
  topAt,
  windowAt,
  type Shown,
} from './footing-to-window-motion.ts'

/** Meters for one inch. */
const S = 0.0022
/** Half of what is shown of the wall, along z. */
const END = 42
/** Half of the gap between the two halves of what crosses the cut. */
const GAP = 0.012
/** The opening for the window: half of its width, and its lower and upper edge. */
const OPEN = { half: 25, low: 36, high: 80 }

const COLORS = {
  soil: 0x86694c,
  frost: 0x9fb4c4,
  gravel: 0x8d949a,
  sheet: 0x2f3a45,
  concrete: 0xbfc3c4,
  footing: 0xa3a8ab,
  steel: 0xa8502f,
  chair: 0x4b6a86,
  treated: 0x9c8f5a,
  wood: 0xdcb27a,
  inside: 0xeeeae2,
  panel: 0xc79a5e,
  wrap: 0xa9cfe0,
  flap: 0x7fb4cc,
  siding: 0x4f7f93,
  frame: 0xf7f7f5,
  glass: 0x9ccbe0,
  sill: 0x3f8f4f,
  sides: 0xe5b52e,
  top: 0xd9642c,
  shim: 0xb0703a,
  rain: 0x2f6fd0,
}

type Range = readonly [number, number]

export function build(tier: Tier): StudySource {
  const { by, bodies, body } = workshop(tier)
  const layer = (part: string) => {
    const add = body(part, part)
    return (geometry: BufferGeometry, color: number, surface: Surface = 'wood') =>
      add(geometry.scale(S, S, S).rotateY(-Math.PI / 2), surface, color)
  }
  const box = (x: Range, y: Range, z: Range) =>
    new BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]).translate(
      (x[0] + x[1]) / 2,
      (y[0] + y[1]) / 2,
      (z[0] + z[1]) / 2,
    )
  /** What crosses the cut comes in two halves, so that the cut face keeps its color. */
  const halves = (x: Range, y: Range, z: Range = [-END, END]) => [
    box(x, y, [z[0], -GAP]),
    box(x, y, [GAP, z[1]]),
  ]
  const rod = (from: Vector3, to: Vector3, radius: number) => {
    const way = to.clone().sub(from)
    const bar = new CylinderGeometry(radius, radius, way.length(), by(6, 8, 12))
    if (way.x) bar.rotateZ(Math.PI / 2)
    if (way.z) bar.rotateX(Math.PI / 2)
    return bar.translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2)
  }
  const all = (add: ReturnType<typeof layer>, shapes: BufferGeometry[], color: number, s?: Surface) =>
    shapes.forEach((shape) => add(shape, color, s))

  // --- The ground. What freezes in winter is lighter ---
  const LEFT = -66
  const RIGHT = 62
  const ground = layer('ground')
  for (const [x, y] of [
    [
      [LEFT, RIGHT],
      [-62, -56.1],
    ],
    [
      [LEFT, -4.1],
      [-56, -8.3],
    ],
    [
      [-4, -0.1],
      [-47.8, -8.3],
    ],
    [
      [14.1, RIGHT],
      [-56, -40.1],
    ],
    [
      [8.1, 14],
      [-47.8, -40.1],
    ],
  ] as const)
    all(ground, halves(x, y), COLORS.soil, 'cast')
  all(layer('frost-ground'), halves([8.1, RIGHT], [-40, -8]), COLORS.frost, 'cast')

  // --- Gravel, a plastic sheet, and the slab with its steel ---
  all(layer('gravel'), halves([LEFT, -0.1], [-8.2, -4.5]), COLORS.gravel, 'cast')
  all(layer('sheet'), halves([LEFT, -0.1], [-4.45, -4.05]), COLORS.sheet, 'paint')
  all(layer('slab'), halves([LEFT, -1.1], [-4, 0]), COLORS.concrete, 'cast')
  const steel = layer('slab-steel')
  const chairs = layer('chairs')
  for (const z of [-36, -22, -8, 8, 22, 36])
    steel(rod(new Vector3(LEFT + 2, -1.75, z), new Vector3(-3, -1.75, z), 0.4), COLORS.steel, 'cast')
  for (const x of [-58, -44, -30, -16]) {
    for (const [a, b] of [[-END + 2, -0.1], [0.1, END - 2]] as const)
      steel(rod(new Vector3(x, -2.55, a), new Vector3(x, -2.55, b), 0.4), COLORS.steel, 'cast') // prettier-ignore
    for (const z of [-36, -8, 8, 36]) chairs(box([x - 0.7, x + 0.7], [-3.95, -3], [z - 0.7, z + 0.7]), COLORS.chair, 'paint') // prettier-ignore
  }

  // --- The footing and the wall on it ---
  all(layer('footing'), halves([-4, 14], [-56, -48]), COLORS.footing, 'cast')
  all(layer('foundation-wall'), halves([0, 8], [-47.9, 2]), COLORS.concrete, 'cast')
  const wallSteel = layer('wall-steel')
  for (const z of [-36, -22, -8, 8, 22, 36])
    wallSteel(rod(new Vector3(5, -52.6, z), new Vector3(5, -1, z), 0.4), COLORS.steel, 'cast')
  for (const [x, y] of [[4, -2.5], [4, -26], [0.5, -53], [9.5, -53]] as const)
    for (const [a, b] of [[-END + 2, -0.1], [0.1, END - 2]] as const)
      wallSteel(rod(new Vector3(x, y, a), new Vector3(x, y, b), 0.4), COLORS.steel, 'cast') // prettier-ignore

  // --- The wooden wall with its opening ---
  const across: Range = [2.5, 8]
  const { half, low, high } = OPEN
  const frame = layer('frame')
  all(frame, halves(across, [2.1, 3.6]), COLORS.treated)
  all(frame, halves(across, [low - 1.5, low], [-half, half]), COLORS.wood)
  all(frame, halves(across, [high, high + 9], [-half - 1.6, half + 1.6]), COLORS.wood)
  all(frame, halves(across, [94.1, 95.6]), COLORS.wood)
  for (const side of [-1, 1]) {
    const at = (a: number, b: number): Range => (side < 0 ? [-b, -a] : [a, b])
    frame(box(across, [3.7, high - 0.1], at(half + 0.1, half + 1.5)), COLORS.wood)
    frame(box(across, [3.7, 94], at(half + 1.7, half + 3.2)), COLORS.wood)
    frame(box(across, [3.7, 94], at(END - 1.5, END)), COLORS.wood)
    frame(box(across, [3.7, low - 1.6], at(11.25, 12.75)), COLORS.wood)
    frame(box(across, [high + 9.1, 94], at(11.25, 12.75)), COLORS.wood)
  }
  /** A flat layer on the wall, with the opening left free. */
  const around = (
    add: ReturnType<typeof layer>,
    x: Range,
    y: Range,
    color: number,
    s?: Surface,
    gap = 0,
  ) => {
    all(add, halves(x, [y[0], low - gap]), color, s)
    all(add, halves(x, [high + gap, y[1]]), color, s)
    for (const side of [-1, 1])
      add(box(x, [low - gap, high + gap], side < 0 ? [-END, -half - gap] : [half + gap, END]), color, s)
  }
  around(layer('drywall'), [1.9, 2.4], [2.6, 95.6], COLORS.inside, 'paint')
  around(layer('sheathing'), [8.1, 8.6], [2.1, 95.6], COLORS.panel)
  around(layer('wrap'), [8.7, 8.95], [1, 95.6], COLORS.wrap, 'paint')

  // --- The window and what keeps rain out, in the order of the work ---
  const sill = layer('sill-tape')
  all(sill, halves([4.4, 9.1], [low + 0.1, low + 0.4], [-half + 0.1, half - 0.1]), COLORS.sill, 'paint')
  all(sill, halves([9, 9.2], [low - 5, low + 0.4], [-half - 5, half + 5]), COLORS.sill, 'paint')
  for (const side of [-1, 1])
    sill(box([4.4, 9.1], [low + 0.5, low + 6], side < 0 ? [-half + 0.1, -half + 0.35] : [half - 0.35, half - 0.1]), COLORS.sill, 'paint') // prettier-ignore

  const shims = layer('shims')
  for (const z of [-19, 19])
    for (const [k, y] of [low + 0.45, low + 0.8].entries())
      shims(box([4.6, 8.4], [y, y + 0.3], [z - 1.2 + k * 0.8, z + 1 + k * 0.8]), COLORS.shim)

  const glazing = layer('window')
  const inner = { half: half - 0.6, low: low + 1.15, high: high - 0.6 }
  const bar = 2.4
  const deep: Range = [4.8, 9.9]
  all(glazing, halves(deep, [inner.low, inner.low + bar], [-inner.half, inner.half]), COLORS.frame, 'paint')
  all(
    glazing,
    halves(deep, [inner.high - bar, inner.high], [-inner.half, inner.half]),
    COLORS.frame,
    'paint',
  )
  for (const side of [-1, 1]) {
    const at = (a: number, b: number): Range => (side < 0 ? [-b, -a] : [a, b])
    glazing(box(deep, [inner.low + bar, inner.high - bar], at(inner.half - bar, inner.half)), COLORS.frame, 'paint') // prettier-ignore
    // The flange lies flat on the wall
    glazing(box([9.25, 9.4], [low - 1, high + 1], at(inner.half, half + 1.5)), COLORS.frame, 'paint')
  }
  all(
    glazing,
    halves([9.25, 9.4], [low - 1.2, inner.low], [-half - 1.5, half + 1.5]),
    COLORS.frame,
    'paint',
  )
  all(
    glazing,
    halves([9.25, 9.4], [inner.high, high + 1.2], [-half - 1.5, half + 1.5]),
    COLORS.frame,
    'paint',
  )
  const pane = { y: [inner.low + bar + 0.1, inner.high - bar - 0.1], z: inner.half - bar - 0.1 } as const
  for (const x of [6.6, 7.6])
    all(glazing, halves([x, x + 0.25], pane.y, [-pane.z, pane.z]), COLORS.glass, 'glass')

  const sides = layer('side-tapes')
  for (const side of [-1, 1])
    sides(box([9.5, 9.65], [low - 4.5, high + 3.5], side < 0 ? [-half - 5, -half + 0.2] : [half - 0.2, half + 5]), COLORS.sides, 'paint') // prettier-ignore
  all(layer('top-tape'), halves([9.75, 9.9], [high - 0.3, high + 4.5], [-half - 7, half + 7]), COLORS.top, 'paint') // prettier-ignore
  all(layer('wrap-flap'), halves([10, 10.2], [high + 2, high + 12], [-half - 9, half + 9]), COLORS.flap, 'paint') // prettier-ignore

  const siding = layer('siding')
  for (let y = 3; y < 95; y += 6.6) {
    const top = Math.min(y + 6.45, 95.6)
    const x: Range = [10.5, 11.6]
    const free = y < high + 1.5 && top > low - 2
    if (free) {
      siding(box(x, [y, top], [-END, -half - 2.2]), COLORS.siding)
      siding(box(x, [y, top], [half + 2.2, END]), COLORS.siding)
    } else all(siding, halves(x, [y, top]), COLORS.siding)
  }

  // --- Drops of rain on the way down, over each layer and not behind it ---
  const rain = layer('rain')
  for (const [y, z, x] of [
    [92, 8, 10.8], [80, 20, 10.8], [86, 31, 10.8],
    [60, 28, 10.2], [44, 29, 10.2], [70, 29, 10.2],
  ] as const) // prettier-ignore
    rain(new SphereGeometry(1.1, by(8, 12, 16), by(6, 8, 12)).scale(0.7, 1.5, 1).translate(x, y, z), COLORS.rain, 'paint') // prettier-ignore

  const moved = ({ out, size }: Shown): Pose =>
    size < 0.002
      ? { position: new Vector3(0, 58 * S, out * S), ...HIDDEN }
      : {
          position: new Vector3(0, 58 * (1 - size) * S, out * S),
          scale: new Vector3(size, size, size),
        }
  const pose = (phase: number): Record<string, Pose> => {
    const drops = rainAt(phase)
    return {
      siding: moved(sidingAt(phase)),
      'wrap-flap': moved(flapAt(phase)),
      'top-tape': moved(topAt(phase)),
      'side-tapes': moved(sidesAt(phase)),
      window: moved(windowAt(phase)),
      shims: moved(windowAt(phase)),
      'sill-tape': moved(sillAt(phase)),
      rain:
        drops.size < 0.5
          ? { position: new Vector3(0, 58 * S, 0), ...HIDDEN }
          : { position: new Vector3(0, -drops.down * S, 0), scale: new Vector3(1, 1, 1) },
    }
  }
  return { bodies, pose, frames: by(100, 160, 200) }
}
