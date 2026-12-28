// Two pine boards and a wood screw. Three bits drill a narrow hole, a wide hole and a place for the head. Then the
// screw goes in and pulls the boards together. When what happens is in screw-joint-motion.ts.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  LatheGeometry,
  Quaternion,
  Vector2,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { FRAMES, joint, JUMPS, SIZE } from './screw-joint-motion.ts'

const { PI, cos, sin, max, min } = Math
/** The joint is drawn this large: one millimeter of it in meters. */
const S = 0.0035
const COLORS = {
  wood: 0xd9ad72,
  hole: 0x8f5f33,
  steel: 0xc3c7cc,
  screw: 0xd8b25a,
  recess: 0x2b2f35,
  black: 0x3a4048,
}
/** Half the width and depth of the boards. */
const HALF = { x: 20, z: 16 }
/** Around a hole, up to here, the face of a board moves along when the hole gets wider. */
const NEAR = 12

/** One ring of points around a hole: its radius and its height. */
type Ring = readonly [radius: number, height: number]

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const around = by(16, 32, 48)
  const bodies: Body[] = []
  const body = (part: string, name: string, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, crease = 35, smooth = false) =>
      void made.pieces.push({ geometry: geometry.scale(S, S, S), surface, color, crease, smooth })
  }

  // --- Boards ---
  /** Triangles between two rows of points. The first row lies to the left when looked at from outside. */
  const strip = (rows: [number, number, number][][], normal: (row: number, i: number) => number[]) => {
    const [points, normals, faces]: [number[], number[], number[]] = [[], [], []]
    rows.forEach((row, r) =>
      row.forEach((point, i) => {
        points.push(...point)
        normals.push(...normal(r, i))
      }),
    )
    const wide = rows[0]!.length
    for (let r = 0; r + 1 < rows.length; r++)
      for (let i = 0; i + 1 < wide; i++) {
        const a = r * wide + i
        faces.push(a, a + wide, a + 1, a + 1, a + wide, a + wide + 1)
      }
    const made = new BufferGeometry()
    made.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
    made.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3))
    made.setIndex(faces)
    return made
  }
  const angles = Array.from({ length: around + 1 }, (_, i) => (2 * PI * i) / around)
  const ring = ([radius, height]: Ring) =>
    angles.map((a): [number, number, number] => [radius * cos(a), height, radius * sin(a)])
  /** The outline of a board, seen from the hole in its middle. */
  const edge = (height: number) =>
    angles.map((a): [number, number, number] => {
      const reach = min(HALF.x / max(Math.abs(cos(a)), 1e-9), HALF.z / max(Math.abs(sin(a)), 1e-9))
      return [reach * cos(a), height, reach * sin(a)]
    })
  /** The corners would be cut off, so each gets a triangle of its own. */
  const corners = (height: number, up: boolean) => {
    const made: number[] = []
    for (const [sx, sz] of [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ] as const) {
      const corner = Math.atan2(sz * HALF.z, sx * HALF.x)
      const at = ((corner + 2 * PI) % (2 * PI)) / ((2 * PI) / around)
      const outline = edge(height)
      const [a, b] = [outline[Math.floor(at)]!, outline[Math.floor(at) + 1]!]
      const c = [sx * HALF.x, height, sz * HALF.z]
      made.push(...(up ? [...a, ...c, ...b].flat() : [...a, ...b, ...c]))
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(made), 3))
    const up1 = up ? 1 : -1
    geometry.setAttribute(
      'normal',
      new BufferAttribute(new Float32Array(Array.from({ length: 12 }, () => [0, up1, 0]).flat()), 3),
    )
    geometry.setIndex(Array.from({ length: 12 }, (_, i) => i))
    // Counterclockwise from outside
    const [p, q, r] = [0, 1, 2].map((i) => new Vector3(...made.slice(3 * i, 3 * i + 3)))
    if (q!.sub(p!).cross(r!.sub(p!)).y * up1 < 0)
      geometry.setIndex(Array.from({ length: 12 }, (_, i) => 3 * Math.floor(i / 3) + [0, 2, 1][i % 3]!))
    return geometry
  }
  /** A board from `low` to `high` with a hole in its middle. A hole that ends inside has a last ring of radius 0. */
  const board = (add: ReturnType<typeof body>, low: number, high: number, rings: readonly Ring[]) => {
    const through = rings.at(-1)![0] > 0
    const [first, last] = [rings[0]!, rings.at(-1)!]
    add(
      strip([edge(high), ring(first)], () => [0, 1, 0]),
      'wood',
      COLORS.wood,
      35,
      true,
    )
    add(corners(high, true), 'wood', COLORS.wood, 35, true)
    const flat: Ring = through ? last : [0.01, low]
    add(
      strip([ring(flat), edge(low)], () => [0, -1, 0]),
      'wood',
      COLORS.wood,
      35,
      true,
    )
    add(corners(low, false), 'wood', COLORS.wood, 35, true)
    const wall = strip(rings.map(ring), (_, i) => [-cos(angles[i]!), 0, -sin(angles[i]!)])
    add(wall, 'wood', COLORS.hole, 35, true)
    const [x, z, tall, middle] = [2 * HALF.x, 2 * HALF.z, high - low, (high + low) / 2]
    const sides = new BoxGeometry(x, tall, z).translate(0, middle, 0)
    // Without its top and bottom, which have the hole
    const index = Array.from(sides.index!.array).filter((_, i) => i < 12 || i >= 24)
    add(sides.setIndex(index), 'wood', COLORS.wood, 35, true)
  }
  /**
   * Moves the rings of a hole to other places. Between two rings it moves in proportion, and the faces of the board
   * around the hole give way.
   */
  const reshape =
    (from: readonly Ring[], to: readonly Ring[]) =>
    (point: Vector3): Vector3 => {
      const [x, y, z] = [point.x / S, point.y / S, point.z / S]
      const radius = Math.hypot(x, z)
      const [end, last] = from.at(-1)!
      // Far from the hole, or below one that ends inside
      if (radius > NEAR || (end === 0 && y < last - 0.02)) return point
      let i = 0
      while (i + 2 < from.length && y < from[i + 1]![1]) i++
      const [a, b] = [from[i]!, from[i + 1]!]
      const [c, d] = [to[i]!, to[i + 1]!]
      const t = min(max((y - a[1]) / (b[1] - a[1]), 0), 1)
      const [was, is] = [a[0] + (b[0] - a[0]) * t, c[0] + (d[0] - c[0]) * t]
      const height = y + (c[1] + (d[1] - c[1]) * t - (a[1] + (b[1] - a[1]) * t))
      const wide = max(radius + (is - was) * min(1, max(0, (NEAR - radius) / (NEAR - was))), 0)
      const k = radius < 1e-6 ? 0 : wide / radius
      return new Vector3(x * k, height, z * k).multiplyScalar(S)
    }

  const { upper, lower, pilot, clearance, sink, sinkDeep, pilotDeep } = SIZE
  /** A hole that ends in a point, as the bit leaves it. */
  const blind = (top: number, deep: number): Ring[] => [
    [pilot, top],
    [pilot, top - deep + 0.7],
    [0, top - deep],
  ]
  const shut = (top: number): Ring[] => [
    [pilot, top],
    [pilot, top - 1e-3],
    [0, top - 2e-3],
  ]
  /** Closes a shut hole, so that nothing shows on the wood before the bit is there. */
  const seal = (top: number) => {
    const [flat, closed] = [
      reshape(shut(top), shut(top)),
      reshape(shut(top), [
        [0.01, top],
        [0.01, top - 1e-3],
        [0, top - 2e-3],
      ]),
    ]
    return (from: readonly Ring[]) => {
      const toShut = reshape(from, shut(top))
      return (point: Vector3) => {
        const there = toShut(point.clone())
        return point.clone().add(closed(there.clone())).sub(flat(there))
      }
    }
  }
  // The lower board. Its hole is stored at full depth, and the morph closes it
  const lowerHole = blind(0, pilotDeep)
  board(
    body('lower-board', 'lower-board', { morphs: [reshape(lowerHole, shut(0)), seal(0)(lowerHole)] }),
    -lower,
    0,
    lowerHole,
  )
  // The upper board, twice: until the first bit comes out below, and after that
  const upperHole = blind(upper, upper - 0.05)
  board(
    body('upper-board', 'upper-closed', {
      morphs: [reshape(upperHole, shut(upper)), seal(upper)(upperHole)],
    }),
    0,
    upper,
    upperHole,
  )
  const open: Ring[] = [
    [pilot, upper],
    [pilot, upper - 0.2],
    [pilot, upper - 0.4],
    [pilot, upper - 0.6],
    [pilot, 0],
  ]
  const change = (rings: Partial<Record<number, Ring>>) =>
    reshape(
      open,
      open.map((one, i) => rings[i] ?? one),
    )
  board(
    body('upper-board', 'upper-open', {
      morphs: [
        // The wide bit begins, goes down, and comes out below
        change({ 0: [clearance, upper], 1: [clearance, upper - 0.2], 2: [clearance, upper - 0.4] }),
        change({ 2: [pilot, 0.4], 3: [pilot, 0.2] }),
        change({ 3: [clearance, upper - 0.6], 4: [clearance, 0] }),
        // The place for the head
        change({ 0: [pilot + sink - clearance, upper], 1: [pilot, upper - sinkDeep] }),
      ],
    }),
    0,
    upper,
    open,
  )

  // --- Walls of the holes, so that each can be picked. They lie a little inside ---
  const tube = (top: number, bottom: number, high: number) =>
    // Mirrored, so that its faces point to the middle
    new CylinderGeometry(top - 0.12, bottom - 0.12, high, around, 1, true)
      .scale(-1, 1, 1)
      .translate(0, -high / 2, 0)
  const sleeve = { unshaded: true }
  body('pilot-hole', 'pilot-hole', sleeve)(tube(pilot, pilot, pilotDeep - 0.7), 'wood', COLORS.hole)
  body('clearance-hole', 'clearance-hole', sleeve)(
    tube(clearance, clearance, upper - sinkDeep),
    'wood',
    COLORS.hole,
  )
  body('countersink', 'countersink', sleeve)(tube(sink, clearance, sinkDeep), 'wood', COLORS.hole)

  // --- Bits ---
  /** A bit with two grooves that wind around it, its tip at 0. */
  const twist = (radius: number, grooved: number, long: number, turns: number) => {
    const [n, m] = [by(12, 20, 32), by(18, 40, 72)]
    const [points, faces]: [number[], number[]] = [[], []]
    const cone = radius * 0.6
    for (let j = 0; j <= m; j++) {
      const y = j === 0 ? 0 : cone + ((grooved - cone) * (j - 1)) / (m - 1)
      const fade = min(1, (grooved - y) / 4)
      for (let i = 0; i <= n; i++) {
        const a = (2 * PI * i) / n
        const cut = max(0, cos(2 * a)) ** 1.5 * 0.42 * fade
        const r = j === 0 ? 0 : radius * (1 - cut)
        const turn = a + (y / grooved) * turns * 2 * PI
        points.push(r * sin(turn), y, r * cos(turn))
      }
    }
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i
        faces.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1)
      }
    const made = new BufferGeometry()
    made.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
    made.setIndex(faces)
    made.computeVertexNormals()
    return [
      made,
      new CylinderGeometry(radius, radius, long - grooved, n).translate(0, (long + grooved) / 2, 0),
    ]
  }
  const LONG = 50
  const pilotBit = body('narrow-bit', 'pilot-bit', { unshaded: true })
  for (const one of twist(pilot, 43, LONG, 5)) pilotBit(one, 'machined', COLORS.steel)
  const clearanceBit = body('wide-bit', 'clearance-bit', { unshaded: true })
  for (const one of twist(clearance, 34, LONG, 2.5)) clearanceBit(one, 'machined', COLORS.steel)
  const sinkBit = body('cone-bit', 'sink-bit', { unshaded: true })
  const slope = (sink - clearance) / sinkDeep
  sinkBit(
    new LatheGeometry(
      [
        new Vector2(0, -(clearance - 0.3) / slope),
        new Vector2(sink, sinkDeep),
        new Vector2(sink, sinkDeep + 5),
        new Vector2(3, sinkDeep + 6),
        new Vector2(3, LONG),
        new Vector2(0, LONG),
      ],
      by(14, 24, 36),
    ),
    'machined',
    COLORS.steel,
  )
  // Its cutting edges
  for (let i = 0; i < 5; i++)
    sinkBit(
      new BoxGeometry(0.5, 4.2, 0.5)
        .rotateX(Math.atan(slope))
        .translate(0, 0.45, 2.75)
        .rotateY((2 * PI * i) / 5),
      'dark-steel',
      COLORS.recess,
    )

  // --- Screw, its tip at 0 ---
  const { core, thread, shank, head, screw: long, smooth, pitch } = SIZE
  const cone = 5
  const under = long - sinkDeep
  const round = by(14, 24, 36)
  body('screw-head', 'screw-head', { unshaded: true })(
    new LatheGeometry(
      [
        new Vector2(shank, under),
        new Vector2(head, long - 0.15),
        new Vector2(head, long),
        new Vector2(0, long),
      ],
      round,
    ),
    'brass',
    COLORS.screw,
  )
  const recess = bodies.at(-1)!
  for (const turn of [0, PI / 2])
    recess.pieces.push({
      geometry: new BoxGeometry(4.4, 0.1, 0.9)
        .rotateY(turn)
        .translate(0, long + 0.02 + turn * 0.01, 0)
        .scale(S, S, S),
      surface: 'dark-steel',
      color: COLORS.recess,
    })
  body('shank', 'shank', { unshaded: true })(
    new CylinderGeometry(shank, shank, under - (long - smooth), round, 1, true).translate(
      0,
      (under + long - smooth) / 2,
      0,
    ),
    'brass',
    COLORS.screw,
  )
  const threaded = body('threads', 'threads', { unshaded: true })
  const end = long - smooth
  threaded(
    new LatheGeometry(
      [new Vector2(0, 0), new Vector2(core, cone), new Vector2(core, end - 1), new Vector2(shank, end)],
      round,
    ),
    'brass',
    COLORS.screw,
  )
  {
    // A ridge that winds up around the core
    const per = by(12, 20, 32)
    const steps = Math.ceil(((end - 0.8) / pitch) * per)
    const [points, faces]: [number[], number[]] = [[], []]
    for (let i = 0; i <= steps; i++) {
      const y = 0.6 + ((end - 0.8) * i) / steps
      const a = (2 * PI * i) / per
      const inner = core * min(1, y / cone) * 0.96
      const crest = inner + (thread - core * 0.96) * min(1, y / 2.5, (end - y) / 2 + 0.05)
      for (const [r, up] of [
        [inner, -0.75],
        [crest, 0],
        [inner, 0.75],
      ] as const)
        points.push(r * sin(a), y + up, r * cos(a))
    }
    for (let i = 0; i < steps; i++)
      for (const k of [0, 1]) {
        const a = 3 * i + k
        faces.push(a, a + 3, a + 1, a + 1, a + 3, a + 4)
      }
    const ridge = new BufferGeometry()
    ridge.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
    ridge.setIndex(faces)
    ridge.computeVertexNormals()
    threaded(ridge, 'brass', COLORS.screw, 30)
  }
  const driver = body('driver', 'driver', { unshaded: true })
  driver(new CylinderGeometry(2.6, 2.6, 11, 6).translate(0, 9.5, 0), 'dark-steel', COLORS.black)
  driver(new CylinderGeometry(2.6, 1.9, 3, 6).translate(0, 2.5, 0), 'dark-steel', COLORS.black)
  // Its cross goes into the head
  for (const turn of [0, PI / 2])
    driver(new BoxGeometry(3.6, 3, 0.8).rotateY(turn).translate(0, 0.2, 0), 'dark-steel', COLORS.black)

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const whole = new Vector3(1, 1, 1)
  const up = (height: number) => new Vector3(0, height * S, 0)
  /** Turns clockwise when seen from above. */
  const spin = (turns: number) => new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -2 * PI * turns)
  const pose = (phase: number): Record<string, Pose> => {
    const now = joint(phase)
    const isOpen = now.pilotUpper >= upper - 0.05
    const raised = up(now.gap)
    const bit = (
      { there, tip, turned }: { there: boolean; tip: number; turned: number },
      turns: number,
    ) => ({
      position: up(tip),
      rotation: spin(turned * turns),
      scale: there ? whole : none,
    })
    const wide = now.clearance
    const deep = (now.pilotLower - 0.7) / (pilotDeep - 0.7)
    const long = (wide - sinkDeep) / (upper - sinkDeep)
    const tall = (part: number) => (part > 0.02 ? new Vector3(1, part, 1) : none)
    const turned = { rotation: spin(now.screw.turns), scale: now.screw.there ? whole : none }
    const screw = { position: up(now.screw.tip), ...turned }
    return {
      'lower-board': { morphs: [1 - now.pilotLower / pilotDeep, now.pilotLower > 0 ? 0 : 1] },
      'upper-closed': {
        position: raised,
        scale: isOpen ? none : whole,
        morphs: [1 - min(1, now.pilotUpper / (upper - 0.05)), now.pilotUpper > 0 ? 0 : 1],
      },
      'upper-open': {
        position: raised,
        scale: isOpen ? whole : none,
        morphs: [
          min(1, wide / 0.8),
          min(1, max(0, wide - 0.4) / (upper - 0.8)),
          min(1, max(0, wide - upper + 0.8) / 0.8),
          now.sink,
        ],
      },
      'pilot-hole': { scale: tall(deep) },
      'clearance-hole': { position: up(now.gap + upper - sinkDeep), scale: tall(long) },
      countersink: { position: up(now.gap + upper), scale: now.sink > 0.999 ? whole : none },
      'pilot-bit': bit(now.pilotBit, 6),
      'clearance-bit': bit(now.clearanceBit, 4),
      'sink-bit': bit(now.sinkBit, 2),
      'screw-head': screw,
      shank: screw,
      threads: screw,
      driver: {
        position: up(now.driver.tip),
        rotation: spin(now.screw.turns),
        scale: now.driver.there ? whole : none,
      },
    }
  }
  return { bodies, pose, frames: FRAMES, jumps: JUMPS }
}
