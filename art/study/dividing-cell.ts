// A cell of an animal that becomes four sex cells. The cut takes away the front of each cell.
// What moves is in dividing-cell-motion.ts.
import { CylinderGeometry, Quaternion, SphereGeometry, Vector3, type BufferGeometry } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { between, HIDDEN, smoothPath, turned, workshop, type Point } from './parts.ts'
import {
  ALL,
  LEAN,
  LOBE,
  MIDDLE,
  place,
  pull,
  RADIUS,
  skins,
  STRANDS,
  SWAPS,
  tip,
  type Parent,
  type Size,
} from './dividing-cell-motion.ts'
import { insideOut } from './shapes.ts'

const { atan2, cos, hypot, max, PI, sin, sqrt } = Math
const COLORS = {
  skin: 0xe6c7a6,
  nucleus: 0xb9a3d8,
  mother: 0xe0701c,
  father: 0x2464b4,
  waist: 0x2f3338,
  thread: 0x6f9a86,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, lathe, tube } = workshop(tier)
  const THICK = 0.0014

  // --- The skins: one cell, a cell with a waist, two cells, two with a waist, and four cells
  const ball = (name: string, radius: number, part = 'membrane', color = COLORS.skin) => {
    const put = body(part, name)
    const round = [by(14, 36, 64), by(8, 22, 40)] as const
    put(new SphereGeometry(radius, ...round), 'membrane', color, { smooth: true })
    put(insideOut(new SphereGeometry(radius - THICK, ...round)), 'membrane', color, { smooth: true })
  }
  /** Two balls that still hang together, one above the other or side by side */
  const bean = (name: string, radius: number, apart: number, upright: boolean) => {
    const put = body('membrane', name)
    const shape = (r: number) => {
      const count = by(14, 36, 60)
      return Array.from({ length: count + 1 }, (_, i): [number, number] => {
        const y = (apart + r) * -cos((PI * i) / count)
        const [a, b] = [y - apart, y + apart].map((d) => sqrt(max(0, r * r - d * d))) as [number, number]
        const neck = r * 0.5 * max(0, 1 - (y / apart) ** 2)
        return [max(a, b, neck), y]
      })
    }
    const made = (r: number) => {
      const geometry = lathe(shape(r), by(14, 32, 56))
      return upright ? geometry : geometry.rotateZ(PI / 2)
    }
    put(made(radius), 'membrane', COLORS.skin, { smooth: true })
    put(insideOut(made(radius - THICK)), 'membrane', COLORS.skin, { smooth: true })
  }
  ball('one', RADIUS.one)
  bean('bean', RADIUS.two, LOBE.bean, false)
  for (const side of ['left', 'right']) {
    ball(`two-${side}`, RADIUS.two)
    bean(`bean-${side}`, RADIUS.four, LOBE.beans, true)
    for (const end of ['top', 'bottom']) ball(`four-${side}-${end}`, RADIUS.four)
  }
  ball('nucleus', 0.079, 'nucleus', COLORS.nucleus)

  // --- Threads: one from its side of the cell to the waist of each strand. They are 1 m long and get scaled.
  for (const one of ALL)
    body('threads', `thread-${one.id}`, true)(
      new CylinderGeometry(0.0008, 0.0008, 1, by(5, 7, 10), 1, true).translate(0, 0.5, 0),
      'plastic',
      COLORS.thread,
    )

  // --- The strands. The tip of the lower arm is a body of its own, because some are traded.
  const arm = (length: number, thick: number, lean: number, down: boolean): BufferGeometry => {
    const way = down ? -1 : 1
    const end: Point = [sin(lean) * length, way * cos(lean) * length, 0]
    return tube(
      smoothPath([[0, 0, 0], [end[0] * 0.5, end[1] * 0.5, 0], end]),
      thick,
      by(2, 6, 10),
      by(6, 12, 20),
    )
  }
  const cap = (at: Point, thick: number) =>
    new SphereGeometry(thick, by(6, 12, 20), by(4, 8, 14)).translate(at[0], at[1], at[2])
  const partOf = (size: Size, from: Parent) => `${size}-${from}`
  for (const one of ALL) {
    const { upper, lower, tip: end, thick } = STRANDS[one.size]
    const lean = one.side * LEAN
    const color = COLORS[one.from]
    const put = body(partOf(one.size, one.from), one.id)
    put(arm(upper, thick, lean, false), 'plastic', color, { smooth: true })
    put(cap([sin(lean) * upper, cos(lean) * upper, 0], thick), 'plastic', color, { smooth: true })
    put(arm(lower, thick, lean, true), 'plastic', color, { smooth: true })
    put(cap([0, 0, 0], thick * 1.28), 'plastic', COLORS.waist, { smooth: true })
    const piece = body(partOf(one.size, one.from), `tip-${one.id}`)
    piece(arm(end, thick, 0, true), 'plastic', color, { smooth: true })
    for (const y of [0, -end]) piece(cap([0, y, 0], thick), 'plastic', color, { smooth: true })
  }

  const round = (turn: number, spin: number, lean = 0): Quaternion =>
    turned('z', turn).multiply(turned('y', spin)).multiply(turned('z', lean))
  const shown = (x: number, y: number, scale: Point = [1, 1, 1]): Pose => ({
    position: new Vector3(x, MIDDLE + y, 0),
    scale: new Vector3(...scale),
  })
  const SKINS = [
    'one',
    'bean',
    ...['left', 'right'].flatMap((side) => [
      `two-${side}`,
      `bean-${side}`,
      `four-${side}-top`,
      `four-${side}-bottom`,
    ]),
  ]
  const pose = (phase: number) => {
    const all: Record<string, Pose> = {}
    for (const name of SKINS) all[name] = HIDDEN
    for (const { name, at, stretch } of skins(phase)) all[name] = shown(at[0], at[1], stretch)
    const core = 1 - between(phase, 0.39, 0.43)
    all.nucleus = core > 0.02 ? shown(0, 0, [core, core, core]) : HIDDEN
    for (const one of ALL) {
      const { at, turn, spin, size } = place(one, phase)
      all[one.id] =
        size > 0.02
          ? {
              position: new Vector3(at[0], MIDDLE + at[1], 0),
              rotation: round(turn, spin),
              scale: new Vector3(size, size, size),
            }
          : HIDDEN
      const { from, size: there } = pull(one, phase)
      const [dx, dy] = [at[0] - from[0], at[1] - from[1]]
      all[`thread-${one.id}`] =
        there > 0.02
          ? {
              position: new Vector3(from[0], MIDDLE + from[1], -0.0055),
              rotation: turned('z', atan2(dy, dx) - PI / 2),
              scale: new Vector3(1, hypot(dx, dy) * there, 1),
            }
          : HIDDEN
      const end = tip(one, phase)
      all[`tip-${one.id}`] =
        end.size > 0.02
          ? {
              position: new Vector3(end.at[0], MIDDLE + end.at[1], end.at[2]),
              rotation: round(end.turn, end.spin, end.lean),
              scale: new Vector3(end.size, end.size, end.size),
            }
          : HIDDEN
    }
    return all
  }
  return { bodies, pose, frames: by(100, 100, 200), jumps: Object.values(SWAPS) }
}
