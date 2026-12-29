// The Great Pyramid, 700 times smaller than the real one. North is at the right (+x) and east in front (+z).
// The cut runs along the passages. What is behind it has a face of blocks with hollow places in it, and what is in front goes.
import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import {
  casedAt,
  clipped,
  gatesAt,
  GRANITE,
  halfAt,
  HOLLOWS,
  levelAt,
  PLANE,
  plugsAt,
  PYRAMID,
  STAGES,
  TALL,
  upAt,
  WAY,
  within,
  type Point,
} from './khufu-pyramid-motion.ts'

const { PI } = Math

const COLORS = {
  stone: [0xc9a873, 0xbe9c67, 0xd2b482, 0xc4a26c],
  rock: [0xa9865a, 0xa28055, 0xb08e62, 0xa5835a],
  granite: [0xa8675a, 0x9c5e52, 0xb37265, 0xa26357],
  casing: [0xd9d0bb, 0xd1c7b0, 0xe0d8c5, 0xd5cbb6],
  ground: 0xd8bd8a,
  wall: 0x4d3a25,
  redWall: 0x57302a,
  /** Pale, so that the red names on it stand out. */
  nameWall: 0xe8d6bb,
  coffer: 0x5d3a35,
  red: 0xc81c10,
  stand: 0x4a3426,
}

/** The real size divided by the size of the model. */
const SCALE = 700
const [DEEP_ROCK, WIDE] = [-38, 124]
const LIFT = 0.006

type Corner = readonly [number, number, number]

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  /** Turns a place in the real pyramid into one in the model. */
  const put = ([x, y, z]: Corner): Corner => [x / SCALE, (y - DEEP_ROCK) / SCALE + LIFT, z / SCALE]

  /** A body whose lowest point is at `from`, so that it can grow from there. */
  const body = (part: string, name: string, from = 0) => {
    const made: Body = { part, name, pieces: [] }
    bodies.push(made)
    const [, down] = put([0, from, 0])
    const quads = new Map<string, { surface: Surface; color: number; corners: number[] }>()
    return {
      /** Four corners, seen from outside against the clock. */
      quad(surface: Surface, color: number, corners: readonly Corner[]) {
        const key = `${surface}${color}`
        const list = quads.get(key) ?? { surface, color, corners: [] }
        quads.set(key, list)
        const [a, b, c, d] = corners.map((corner) => {
          const [x, y, z] = put(corner)
          return [x, y - down, z]
        })
        list.corners.push(...a!, ...b!, ...c!, ...(d ? [...a!, ...c!, ...d] : []))
      },
      box(surface: Surface, color: number, [x, y, z]: Corner, [w, h, d]: Corner, turn = 0) {
        const [px, py, pz] = put([x, y, z])
        made.pieces.push({
          geometry: new BoxGeometry(w / SCALE, h / SCALE, d / SCALE)
            .rotateZ(turn)
            .translate(px, py - down, pz),
          surface,
          color,
        })
      },
      done() {
        for (const { surface, color, corners } of quads.values()) {
          const geometry = new BufferGeometry()
          geometry.setAttribute('position', new Float32BufferAttribute(corners, 3))
          geometry.computeVertexNormals()
          made.pieces.push({ geometry, surface, color, crease: 10 })
        }
      },
    }
  }
  type Made = ReturnType<typeof body>

  const share = (n: number) => n - Math.floor(n)
  /** The face at the cut: blocks between two outlines, without the hollow places. */
  const CUT = PLANE - 0.05
  /** Rows overlap a little, so that no light shows between them. */
  const LAP = 0.04
  const face = (
    into: Made,
    surface: Surface,
    colors: readonly number[],
    layers: readonly number[],
    ends: (y: number, layer: number) => Point,
    holes: readonly (readonly Point[])[],
    long: number,
  ) => {
    for (let i = 0; i + 1 < layers.length; i++) {
      const [low, high] = [layers[i]!, layers[i + 1]!]
      const stops = [low, high]
      for (const hole of holes)
        for (let k = 0; k < hole.length; k++) {
          const [[, a], [, b]] = [hole[k]!, hole[(k + 1) % hole.length]!]
          if (a > low && a < high) stops.push(a)
          // Slanted edges cross each other here and there. Short steps keep the error small.
          if (a !== b) for (let y = Math.ceil(low); y < high; y++) stops.push(y)
        }
      const levels = [...new Set(stops)]
        .sort((a, b) => a - b)
        .filter((y, k, all) => !k || y - all[k - 1]! > 1e-4)
      for (let k = 0; k + 1 < levels.length; k++) {
        const [y0, y1] = [levels[k]! + 1e-6, levels[k + 1]! - 1e-6]
        const middle = (y0 + y1) / 2
        const span = (hole: readonly Point[], y: number): Point | undefined => {
          const found: number[] = []
          for (let n = 0; n < hole.length; n++) {
            const [[ax, ay], [bx, by_]] = [hole[n]!, hole[(n + 1) % hole.length]!]
            if (ay !== by_ && y >= Math.min(ay, by_) && y <= Math.max(ay, by_))
              found.push(ax + ((bx - ax) * (y - ay)) / (by_ - ay))
          }
          return found.length > 1 ? [Math.min(...found), Math.max(...found)] : undefined
        }
        /** Left and right end, each below, in the middle and above. */
        type Gap = { left: number[]; right: number[] }
        const gaps: Gap[] = []
        for (const hole of holes) {
          const [a, b, c] = [span(hole, y0), span(hole, middle), span(hole, y1)]
          if (a && b && c) gaps.push({ left: [a[0], b[0], c[0]], right: [a[1], b[1], c[1]] })
        }
        gaps.sort((a, b) => a.left[1]! - b.left[1]!)
        const [e0, e1, e2] = [ends(y0, i), ends(middle, i), ends(y1, i)]
        let from = [e0[0], e1[0], e2[0]]
        const last = [e0[1], e1[1], e2[1]]
        const lay = (to: number[]) => {
          if (to[1]! - from[1]! < 0.01) return
          // The joints between the blocks of this layer
          const first = Math.floor(from[1]! / long - share(i * 0.38)) + 1
          let start = from
          for (let n = first; ; n++) {
            const x = (n + share(i * 0.38) + 0.3 * (share(n * 0.618 + i * 0.27) - 0.5)) * long
            const stop = x < Math.min(...to) - 0.4 ? [x, x, x] : to
            if (stop !== to && x < Math.max(...start) + 0.4) continue
            into.quad(surface, colors[Math.floor(share(n * 0.618 + i * 0.755) * colors.length)]!, [
              [start[0]!, y0 - LAP, CUT],
              [stop[0]!, y0 - LAP, CUT],
              [stop[2]!, y1 + LAP, CUT],
              [start[2]!, y1 + LAP, CUT],
            ])
            if (stop === to) return
            start = stop
          }
        }
        for (const { left, right } of gaps) {
          if (right[1]! <= from[1]!) continue
          if (left[1]! >= last[1]!) break
          if (left[1]! > from[1]!) lay(left)
          from = right
        }
        if (from[1]! < last[1]!) lay(last)
      }
    }
  }

  const holes = HOLLOWS.map(({ outline }) => outline)
  const granite: Point[] = [
    [GRANITE.x0, GRANITE.y0],
    [GRANITE.x0, GRANITE.y1],
    [GRANITE.x1, GRANITE.y1],
    [GRANITE.x1, GRANITE.y0],
  ]

  /** Solid stone behind the hollow places, which shows when their walls are pale. */
  const backing = (into: Made, color: number, low: number, high: number) => {
    for (const { outline, deep } of HOLLOWS) {
      const shape = clipped(outline, low, high)
      if (shape.length < 3) continue
      const area = shape.reduce((sum, [x, y], n) => {
        const [nx, ny] = shape[(n + 1) % shape.length]!
        return sum + x * ny - nx * y
      }, 0)
      if (area < 0) shape.reverse()
      const corners = shape.map(([x, y]): Corner => [x, y, PLANE - deep - 0.3])
      for (let n = 1; n + 1 < corners.length; n++)
        into.quad('cast', color, [corners[0]!, corners[n]!, corners[n + 1]!])
    }
  }

  // --- Stand and rock ---
  const stand = body('rock', 'stand', DEEP_ROCK)
  for (const [z0, z1] of [
    [-WIDE - 2, CUT],
    [PLANE + 0.05, WIDE + 2],
  ] as const)
    stand.box('rubber', COLORS.stand, [0, DEEP_ROCK - 2.1, (z0 + z1) / 2], [2 * WIDE + 4, 4, z1 - z0])
  const rock = body('rock', 'rock', DEEP_ROCK)
  const side = (x: number, z0: number, z1: number, y0: number, y1: number): Corner[] =>
    x > 0
      ? [
          [x, y0, z1],
          [x, y0, z0],
          [x, y1, z0],
          [x, y1, z1],
        ]
      : [
          [x, y0, z0],
          [x, y0, z1],
          [x, y1, z1],
          [x, y1, z0],
        ]
  const front = (z: number, x: number, y0: number, y1: number): Corner[] => {
    const s = z > 0 ? 1 : -1
    return [
      [-s * x, y0, z],
      [s * x, y0, z],
      [s * x, y1, z],
      [-s * x, y1, z],
    ]
  }
  /** A level surface. The hollow places behind the cut go through it. */
  const floor = (into: Made, color: number, w: number, y: number, z0: number, z1: number) => {
    const open = HOLLOWS.flatMap(({ outline, deep }) => {
      const xs = outline.flatMap(([ax, ay], n) => {
        const [bx, by_] = outline[(n + 1) % outline.length]!
        return ay !== by_ && y > Math.min(ay, by_) && y < Math.max(ay, by_)
          ? [ax + ((bx - ax) * (y - ay)) / (by_ - ay)]
          : []
      })
      return z1 === CUT && xs.length > 1 ? [{ deep, x0: Math.min(...xs), x1: Math.max(...xs) }] : []
    })
    const bands = [z0, ...new Set(open.map(({ deep }) => PLANE - deep)), z1]
      .filter((z) => z >= z0)
      .sort((a, b) => a - b)
    for (let i = 0; i + 1 < bands.length; i++) {
      const [far, near] = [bands[i]!, bands[i + 1]!]
      let x = -w
      const lay = (to: number) => {
        if (to > x)
          into.quad('cast', color, [
            [x, y, near],
            [to, y, near],
            [to, y, far],
            [x, y, far],
          ])
      }
      for (const { x0, x1 } of open
        .filter(({ deep }) => PLANE - deep <= far + 1e-6)
        .sort((a, b) => a.x0 - b.x0)) {
        lay(Math.min(x0, w))
        x = Math.max(x, x1)
      }
      lay(w)
    }
  }
  for (const [z0, z1] of [
    [-WIDE, CUT],
    [PLANE + 0.05, WIDE],
  ] as const) {
    for (const s of [-1, 1]) rock.quad('cast', COLORS.rock[0]!, side(s * WIDE, z0, z1, DEEP_ROCK, 0))
    floor(rock, COLORS.ground, WIDE, 0, z0, z1)
  }
  for (const z of [-WIDE, WIDE]) rock.quad('cast', COLORS.rock[0]!, front(z, WIDE, DEEP_ROCK, 0))
  const beds = by(4, 6, 8)
  face(
    rock,
    'cast',
    COLORS.rock,
    Array.from({ length: beds + 1 }, (_, i) => DEEP_ROCK * (1 - i / beds)),
    () => [-WIDE, WIDE],
    holes,
    60,
  )
  backing(rock, COLORS.rock[1]!, DEEP_ROCK, 0.3)
  rock.done()

  // --- The stones, stage by stage. Each layer stands for many real ones ---
  const perStage = by(3, 5, 7)
  const COVER = 1.2
  STAGES.slice(0, -1).forEach((bottom, stage) => {
    const top = STAGES[stage + 1]!
    const layers = Array.from({ length: perStage + 1 }, (_, i) => bottom + ((top - bottom) * i) / perStage)
    /** Half the width of a layer: its upper edge touches the casing from inside. */
    const wide = (i: number) => Math.max(halfAt(layers[i + 1]!) - COVER, 0)
    const stones = body('stones', `stones-${stage}`, bottom)
    const casing = body('casing', `casing-${stage}`, top)
    for (let i = 0; i < perStage; i++) {
      const [y0, y1, w] = [layers[i]!, layers[i + 1]!, wide(i)]
      if (w <= 0) continue
      const color = COLORS.stone[i % 4]!

      const halves: Point[] =
        w > PLANE + 0.05
          ? [
              [-w, CUT],
              [PLANE + 0.05, w],
            ]
          : [[-w, w]]
      for (const [z0, z1] of halves) {
        for (const s of [-1, 1]) stones.quad('cast', color, side(s * w, z0, z1, y0, y1))
        // The whole top, because it is the ground on which the crews stand while the pyramid grows
        floor(stones, COLORS.stone[(i + 2) % 4]!, w, y1 - 0.05, z0, z1)
      }

      stones.quad('cast', color, front(-w, w, y0, y1))
      stones.quad('cast', color, front(w, w, y0, y1))
    }
    const faced = layers.filter((_, i) => !i || wide(i - 1) > PLANE + 0.05)
    face(
      stones,
      'cast',
      COLORS.stone,
      faced,
      (_, i) => [-wide(i), wide(i)],
      [...holes, granite],
      by(16, 11, 8),
    )
    backing(stones, COLORS.stone[1]!, bottom, top)
    stones.done()

    // The casing: four smooth sides of large blocks, and a thin edge at the cut
    const rows = by(3, 5, 7)
    for (let i = 0; i < rows; i++) {
      const [y0, y1] = [bottom + ((top - bottom) * i) / rows, bottom + ((top - bottom) * (i + 1)) / rows]
      const [low, high] = [halfAt(y0), halfAt(y1)]
      const long = by(60, 26, 17)
      for (let turn = 0; turn < 4; turn++) {
        // The cut crosses the sides in the north and the south, so a joint lies there
        const crossed = turn === 1 ? -PLANE : turn === 3 ? PLANE : undefined
        const joint = share(i * 0.38 + stage * 0.17 + turn * 0.31)
        const stops: Point[] = [
          [-low, -high],
          [low, high],
        ]
        for (let n = Math.ceil(-high / long - joint); (n + joint) * long < high - 1; n++) {
          const t = (n + joint) * long
          if (t > -high + 1 && (crossed === undefined || Math.abs(t - crossed) > 2)) stops.push([t, t])
        }
        if (crossed !== undefined && high > PLANE + 0.1) stops.push([crossed, crossed])
        stops.sort((a, b) => a[0] + a[1] - b[0] - b[1])
        const at = (t: number, y: number, w: number): Corner =>
          turn === 0 ? [t, y, w] : turn === 1 ? [w, y, -t] : turn === 2 ? [-t, y, -w] : [-w, y, t]
        for (let n = 0; n + 1 < stops.length; n++) {
          const [[a0, a1], [b0, b1]] = [stops[n]!, stops[n + 1]!]
          casing.quad('cast', COLORS.casing[Math.floor(share(n * 0.618 + i * 0.37 + stage * 0.21) * 4)]!, [
            at(a0, y0, low),
            at(b0, y0, low),
            at(b1, y1, high),
            at(a1, y1, high),
          ])
        }
      }
    }
    const way = holes[0]!
    layers.slice(0, -1).forEach((y0, i) => {
      const w = wide(i)
      const y1 = layers[i + 1]!
      if (halfAt(y1) < PLANE) {
        // Near the top, the cut only takes off some of the casing
        const end = Math.min(y1, PYRAMID.high * (1 - PLANE / PYRAMID.half))
        if (end > y0)
          face(casing, 'cast', [COLORS.casing[1]!], [y0, end], (y) => [-halfAt(y), halfAt(y)], [], 1000)
        return
      }
      face(casing, 'cast', [COLORS.casing[1]!], [y0, layers[i + 1]!], (y) => [w, halfAt(y)], [way], 1000)
      face(casing, 'cast', [COLORS.casing[1]!], [y0, layers[i + 1]!], (y) => [-halfAt(y), -w], [], 1000)
    })
    casing.done()
  })

  // --- The hollow places: their walls behind the cut ---
  // Cut at the heights of the stages, so that each piece grows with the stones around it
  const hollow = new Map<string, Made>()
  const bands: Point[] = [[DEEP_ROCK, 0], ...STAGES.slice(1).map((top, i): Point => [STAGES[i]!, top])]
  /** The stage in which a part of the hollow places is built. Stage -1 is the rock. */
  const stageOf = new Map<string, number>()
  const inStage = (part: string, stage: number) => {
    const name = `${part}@${stage}`
    const made = hollow.get(name) ?? body(part, name, bands[stage + 1]![0])
    hollow.set(name, made)
    stageOf.set(name, stage)
    return made
  }
  for (const { part, outline: whole, deep } of HOLLOWS)
    for (const [n0, [low, high]] of bands.entries()) {
      const outline = clipped(whole, low, high)
      if (!outline.length) continue
      const walls = inStage(part, n0 - 1)
      const color =
        part === 'kings-chamber' ? COLORS.redWall : part === 'spaces-above' ? COLORS.nameWall : COLORS.wall
      const back = PLANE - deep
      const centerX = outline.reduce((sum, [x]) => sum + x, 0) / outline.length
      const centerY = outline.reduce((sum, [, y]) => sum + y, 0) / outline.length
      outline.forEach(([ax, ay], n) => {
        const [bx, by_] = outline[(n + 1) % outline.length]!
        // Here the piece goes on in the next stage
        if (ay === by_ && (ay === low || ay === high)) return
        const count = Math.ceil(Math.hypot(bx - ax, by_ - ay) / 1.2)
        const at = (t: number): Point => [ax + (bx - ax) * t, ay + (by_ - ay) * t]
        const inward = (bx - ax) * (centerY - ay) - (by_ - ay) * (centerX - ax) > 0
        let start = -1
        for (let i = 0; i <= count; i++) {
          const [mx, my] = at((i + 0.5) / count)
          // Where two hollow places meet, no wall stands between them. The way out is open, too.
          const open =
            i === count ||
            my < -36 ||
            (my >= 0 && Math.abs(mx) > halfAt(my) - 0.4) ||
            HOLLOWS.some((other) => other.outline !== whole && within(other.outline, mx, my))
          if (!open && start < 0) start = i
          if (open && start >= 0) {
            const [[x0, y0], [x1, y1]] = [at(start / count), at(i / count)]
            const corners: Corner[] = [
              [x0, y0 - LAP, CUT],
              [x1, y1 + LAP, CUT],
              [x1, y1, back],
              [x0, y0, back],
            ]
            walls.quad('cast', color, inward ? corners : corners.reverse())
            start = -1
          }
        }
      })
      // The wall at the far end
      const shape = outline.map(([x, y]): Corner => [x, y, back])
      const turn =
        (outline[1]![0] - outline[0]![0]) * (centerY - outline[0]![1]) -
        (outline[1]![1] - outline[0]![1]) * (centerX - outline[0]![0])
      if (turn < 0) shape.reverse()
      for (let n = 1; n + 1 < shape.length; n++)
        walls.quad('cast', color, [shape[0]!, shape[n]!, shape[n + 1]!])
    }

  // Granite around the room of the king and between the spaces above it
  const upper = STAGES.indexOf(GRANITE.y0)
  const king = inStage('kings-chamber', upper)
  const spaces = inStage('spaces-above', upper)
  const across = (): Point => [GRANITE.x0, GRANITE.x1]
  face(king, 'cast', COLORS.granite, [GRANITE.y0, 43, 47, 51, 55], across, holes, 5)
  face(spaces, 'cast', COLORS.granite, [55, 61, 66, 71, 76, GRANITE.y1], across, holes, 40)
  const behind = PLANE - 14.6
  king.quad('cast', COLORS.granite[1]!, [
    [GRANITE.x0, GRANITE.y0, behind],
    [GRANITE.x1, GRANITE.y0, behind],
    [GRANITE.x1, GRANITE.y1, behind],
    [GRANITE.x0, GRANITE.y1, behind],
  ])
  for (const made of hollow.values()) made.done()

  // --- The stone coffin of the king ---
  const coffer = body('coffer', 'coffer', GRANITE.y0)
  const [cw, cd, ch, thick] = [3.4, 6, 3, 0.6]
  const [cx, cz] = [-15, -1]
  coffer.box('machined', COLORS.coffer, [cx, 43.4, cz], [cw, 0.7, cd])
  for (const s of [-1, 1]) {
    coffer.box('machined', COLORS.coffer, [cx + (s * (cw - thick)) / 2, 43 + ch / 2, cz], [thick, ch, cd])
    coffer.box('machined', COLORS.coffer, [cx, 43 + ch / 2, cz + (s * (cd - thick)) / 2], [cw, ch, thick])
  }

  // --- Red marks of the crews, on the walls at the far end of the spaces ---
  const names = body('crew-names', 'crew-names', GRANITE.y0)
  const wall = PLANE - 3 + 0.15
  for (const [row, y] of [58.65, 63.65, 68.65].entries())
    for (let i = 0; i < 3; i++) {
      const x = -17.6 + i * 3.4
      const mark = (dx: number, w: number, h: number, turn = 0) =>
        names.box('paint', COLORS.red, [x + dx, y, wall], [w, h, 0.15], turn)
      const kind = (i + row) % 3
      // A sun, two strokes or a wave. They only stand for signs
      if (kind === 0) for (const turn of [0, PI / 4]) mark(0, 2.2, 2.2, turn)
      if (kind === 1) for (const d of [-0.75, 0.75]) mark(d, 0.75, 3.3)
      if (kind === 2) for (const d of [0, 1, 2]) mark((d - 1) * 0.85, 0.7, 3, d % 2 ? 0.45 : -0.45)
    }

  // --- Stones that close the way in ---
  const lean = -Math.atan((21.9 - upAt(WAY.fork)) / (WAY.fork - WAY.gallery))
  const plugs = body('closing-stones', 'plugs', 0)
  const [PLUG, STEP] = [4.4, 5]
  for (let i = 0; i < 3; i++) {
    const x = -Math.cos(lean) * i * STEP
    plugs.box(
      'machined',
      COLORS.granite[i]!,
      [x, -x * Math.tan(-lean), PLANE - 1.2],
      [PLUG, TALL - 0.7, 2],
      lean,
    )
  }
  const gates = body('closing-stones', 'gates', 0)
  for (const s of [-1, 1])
    gates.box('machined', COLORS.granite[1 + s]!, [s * 1.05, 0, PLANE - 1.4], [1.3, TALL + 0.1, 2.1])

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const whole = new Vector3(1, 1, 1)
  const at = (y: number) => new Vector3(0, put([0, y, 0])[1], 0)
  /** The stones of a stage, and all that is between them, rise together. */
  const growing = (stage: number, level: number): Pose => {
    const [from, to] = [STAGES[stage]!, STAGES[stage + 1]!]
    const t = Math.min(Math.max((level - from) / (to - from), 0), 1)
    return { position: at(from), scale: t > 0.002 ? new Vector3(1, t, 1) : none }
  }
  const pose = (phase: number): Record<string, Pose> => {
    const level = levelAt(phase)
    const poses: Record<string, Pose> = {
      stand: { position: at(DEEP_ROCK) },
      rock: { position: at(DEEP_ROCK) },
      coffer: growing(upper, level),
      'crew-names': growing(upper, level),
    }
    for (const [name, stage] of stageOf)
      poses[name] = stage < 0 ? { position: at(DEEP_ROCK) } : growing(stage, level)
    STAGES.slice(0, -1).forEach((_, i) => {
      poses[`stones-${i}`] = growing(i, level)
      poses[`casing-${i}`] = { position: at(STAGES[i + 1]!), scale: casedAt(phase, i) ? whole : none }
    })
    // The closing stones wait in the gallery until all is done
    const x = 26 + (WAY.fork - 4 - 26) * plugsAt(phase)
    const inWay = Math.min(Math.max((x - 26) / (WAY.gallery - 26), 0), 1)
    poses.plugs = {
      position: new Vector3(x / SCALE, put([0, upAt(x) + TALL / 2 + 0.1 * inWay, 0])[1], 0),
      scale: level > 60 ? whole : none,
    }
    poses.gates = {
      position: new Vector3(
        -4.5 / SCALE,
        put([0, 48.7 - (48.7 - 43 - TALL / 2) * gatesAt(phase), 0])[1],
        0,
      ),
      scale: level > 60 ? whole : none,
    }
    return poses
  }
  return { bodies, pose, frames: by(100, 160, 200) }
}
