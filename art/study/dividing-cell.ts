// A cell in the anther of a flower that becomes four sex cells. The cut takes away the front of each cell.
// What moves is in dividing-cell-motion.ts.
import { Quaternion, SphereGeometry, Vector3, type BufferGeometry } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { between, HIDDEN, smoothPath, turned, workshop, type Point } from './parts.ts'
import {
  ALL,
  APART,
  LEAN,
  MIDDLE,
  place,
  RADIUS,
  STRANDS,
  tip,
  type Parent,
  type Size,
} from './dividing-cell-motion.ts'
import { insideOut } from './shapes.ts'

const { cos, max, PI, sin, sqrt } = Math
const COLORS = {
  skin: 0xe6c7a6,
  nucleus: 0xb9a3d8,
  mother: 0xe0701c,
  father: 0x2464b4,
  waist: 0x2f3338,
  thread: 0x6f9a86,
}
const SWAPS = { bean: 0.5, two: 0.54, beans: 0.75, four: 0.79 }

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
  bean('bean', RADIUS.two, 0.062, false)
  for (const side of ['left', 'right']) {
    ball(`two-${side}`, RADIUS.two)
    bean(`bean-${side}`, RADIUS.four, 0.044, true)
    for (const end of ['top', 'bottom']) ball(`four-${side}-${end}`, RADIUS.four)
  }
  ball('nucleus', 0.079, 'nucleus', COLORS.nucleus)

  // --- Threads that pull the chromosomes, behind them
  const threads = (name: string, long: number, wide: number, upright: boolean) => {
    const put = body('threads', name, true)
    const count = by(5, 7, 9)
    for (let i = 0; i < count; i++) {
      const off = (i / (count - 1)) * 2 - 1
      const points: Point[] = [-1, -0.5, 0, 0.5, 1].map((t) => {
        const [along, out] = [t * long, off * wide * cos((PI / 2) * t)]
        return upright ? [out, along, -0.009] : [along, out, -0.009]
      })
      put(tube(smoothPath(points), 0.0006, by(8, 18, 30), by(3, 5, 8)), 'plastic', COLORS.thread)
    }
  }
  threads('threads-one', 0.086, 0.062, false)
  for (const side of ['left', 'right']) threads(`threads-${side}`, 0.062, 0.05, true)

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
  const pose = (phase: number) => {
    const all: Record<string, Pose> = {}
    const { bean: b, two, beans, four } = SWAPS
    const pull = between(phase, 0.45, b)
    all.one = phase < b ? shown(0, 0, [1 + 0.32 * pull, 1 - 0.22 * pull, 1 - 0.2 * pull]) : HIDDEN
    const narrow = between(phase, b, two)
    all.bean = phase >= b && phase < two ? shown(0, 0, [0.95 + 0.13 * narrow, 1, 1]) : HIDDEN
    const second = between(phase, 0.7, beans)
    const out = between(phase, beans, 0.82)
    for (const [side, half] of [
      ['left', -1],
      ['right', 1],
    ] as const) {
      const x = half * (0.074 + (APART.two - 0.074) * between(phase, two, 0.57))
      all[`two-${side}`] =
        phase >= two && phase < beans
          ? shown(x, 0, [1 - 0.2 * second, 1 + 0.28 * second, 1 - 0.18 * second])
          : HIDDEN
      const across = half * (APART.two + (APART.across - APART.two) * out)
      all[`bean-${side}`] = phase >= beans && phase < four ? shown(across, 0) : HIDDEN
      for (const [end, up] of [
        ['top', 1],
        ['bottom', -1],
      ] as const)
        all[`four-${side}-${end}`] =
          phase >= four
            ? shown(across, up * (0.047 + (APART.up - 0.047) * between(phase, four, 0.82)))
            : HIDDEN
      const seen = between(phase, 0.67, 0.7) * (1 - between(phase, 0.74, 0.77))
      all[`threads-${side}`] = seen > 0.02 ? shown(half * APART.two, 0, [seen, seen, 1]) : HIDDEN
    }
    const core = 1 - between(phase, 0.19, 0.24)
    all.nucleus = core > 0.02 ? shown(0, 0, [core, core, core]) : HIDDEN
    const seen = between(phase, 0.4, 0.44) * (1 - between(phase, 0.535, 0.56))
    // The bundle gets as narrow as the waist of the cell.
    const slim = 1 - 0.55 * between(phase, 0.48, 0.53)
    all['threads-one'] = seen > 0.02 ? shown(0, 0, [seen, seen * slim, 1]) : HIDDEN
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
