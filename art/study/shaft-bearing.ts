// A steel shaft in a bronze bushing in a cast housing, with an oil cup. A press pushes the bushing in, the shaft slides
// in, and oil fills the gap. The shaft lies along x, and the cut takes away the front half. When what happens is in
// shaft-bearing-motion.ts.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  LatheGeometry,
  Path,
  Quaternion,
  Shape,
  ShapeGeometry,
  Vector2,
  Vector3,
} from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { assembly, FRAMES, JUMPS, SIZE } from './shaft-bearing-motion.ts'

const { PI, asin, cos, hypot, sin } = Math
/** One millimeter of the bearing, in meters of the model. */
const S = 0.002
const COLORS = {
  cast: 0x3f6f8f,
  bored: 0xb9c0c6,
  bronze: 0xad6a35,
  steel: 0xc3c7cc,
  key: 0x4a525c,
  tool: 0x59636e,
  brass: 0xd8b25a,
  oil: 0xf2cb3a,
}
/** Half the width of the oil hole. */
const H = 2.5
/** The flat place on top of the housing, where the oil cup stands. */
const TOP = 27

/** A closed line around the x axis, as pairs of z and y. It starts at the top and turns to the front. */
type Loop = [z: number, y: number][]

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const around = by(24, 64, 112)
  const bodies: Body[] = []
  const body = (part: string, name: string, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    // The edges are found in millimeters, because in meters the points lie too close together to be told apart
    return (geometry: BufferGeometry, surface: Surface, color: number) =>
      void made.pieces.push({
        geometry: toCreasedNormals(geometry, PI / 6).scale(S, S, S),
        surface,
        color,
        smooth: true,
      })
  }

  /** Flat faces with four corners. Each is turned so that it looks along its `out`. */
  const faces = () => {
    const points: number[] = []
    const [p, q, n] = [new Vector3(), new Vector3(), new Vector3()]
    const add = (corners: [number, number, number][], out: [number, number, number]) => {
      const [a, b, c, d] = corners as unknown as [number[], number[], number[], number[]]
      p.set(c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!)
      q.set(d[0]! - b[0]!, d[1]! - b[1]!, d[2]! - b[2]!)
      const right = n.crossVectors(p, q).dot(new Vector3(...out)) > 0
      points.push(...(right ? [a, b, c, a, c, d] : [a, c, b, a, d, c]).flat())
    }
    const done = () => {
      const made = new BufferGeometry()
      made.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
      return made
    }
    return { add, done }
  }
  /** A circle with corners exactly at the edges of the oil hole. */
  const circle = (radius: number): Loop => {
    const edge = asin(H / radius)
    const even = Array.from({ length: around }, (_, i) => (2 * PI * i) / around)
    const angles = [
      0,
      edge,
      ...even.filter((a) => a > edge * 1.2 && a < 2 * PI - edge * 1.2),
      2 * PI - edge,
    ]
    return angles.map((a) => [radius * sin(a), radius * cos(a)])
  }
  const onTop = ([z, y]: Loop[number]) => y > 0 && Math.abs(z) < H + 1e-6
  const SPANS = [
    [-SIZE.half, -H],
    [-H, H],
    [H, SIZE.half],
  ] as const
  /** The side of a tube along x, with the oil hole left out. `way` is 1 when it looks outward. */
  const side = (into: ReturnType<typeof faces>, loop: Loop, way: 1 | -1, end: number = SIZE.half) =>
    loop.forEach((from, i) => {
      const to = loop[(i + 1) % loop.length]!
      // The line turns from the top to the front, so what lies outside is on its left
      const out: [number, number, number] = [0, way * (to[0] - from[0]), way * -(to[1] - from[1])]
      SPANS.forEach(([a, b], k) => {
        if (k === 1 && onTop(from) && onTop(to)) return
        const far = k === 2 ? end : b
        into.add(
          [
            [a, from[1], from[0]],
            [far, from[1], from[0]],
            [far, to[1], to[0]],
            [a, to[1], to[0]],
          ],
          out,
        )
      })
    })
  /** A solid between two lines around x, with its ends closed and the oil hole in its top. */
  const pierced = (outer: Loop, inner: Loop, end: number = SIZE.half) => {
    const made = faces()
    side(made, outer, 1, end)
    side(made, inner, -1, end)
    const [o, n] = [outer, inner].map((loop) => [loop.at(-1)!, loop[0]!, loop[1]!]) as [Loop, Loop]
    for (const k of [0, 1])
      for (const x of [-H, H])
        made.add(
          [
            [x, n[k]![1], n[k]![0]],
            [x, n[k + 1]![1], n[k + 1]![0]],
            [x, o[k + 1]![1], o[k + 1]![0]],
            [x, o[k]![1], o[k]![0]],
          ],
          [-x, 0, 0],
        )
    for (const k of [0, 2])
      made.add(
        [
          [-H, n[k]![1], n[k]![0]],
          [H, n[k]![1], n[k]![0]],
          [H, o[k]![1], o[k]![0]],
          [-H, o[k]![1], o[k]![0]],
        ],
        [0, 0, -n[k]![0]],
      )
    return [made.done(), cap(outer, inner, -SIZE.half, -1), cap(outer, inner, end, 1)]
  }
  /** The flat end of a tube at `x`. */
  const cap = (outer: Loop, inner: Loop, x: number, way: 1 | -1) => {
    // The shape is drawn with -z to the right, so that it looks along +x after it is turned
    const at = (loop: Loop) => loop.map(([z, y]) => new Vector2(-z, y))
    const shape = new Shape(at(outer))
    shape.holes.push(new Path(at(inner)))
    const flat = new ShapeGeometry(shape)
    if (way < 0) {
      const index = Array.from(flat.index!.array)
      flat.setIndex(index.map((_, i) => index[i - (i % 3) + [0, 2, 1][i % 3]!]!))
    }
    return flat.rotateY(PI / 2).translate(x, 0, 0)
  }
  /** A round solid along x from pairs of x and radius, given from left to right. */
  const turned = (line: readonly [x: number, radius: number][], sides = around) =>
    new LatheGeometry(
      line.map(([x, r]) => new Vector2(r, x)),
      sides,
    ).rotateZ(-PI / 2)

  // --- Housing ---
  const arc = (z: number, y: number, r: number, from: number, to: number, steps: number): Loop =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const a = from + ((to - from) * i) / steps
      return [z + r * sin(a), y + r * cos(a)]
    })
  const [BODY, FOOT, LOW] = [26, -22, -30]
  const half: Loop = [
    [H, TOP],
    [7, TOP],
    ...arc(0, 0, BODY, asin(7 / BODY), PI / 2, by(8, 18, 32)),
    ...arc(BODY + 6, FOOT + 6, 6, 1.5 * PI, PI, by(3, 6, 10)),
    ...arc(48 - 2, FOOT - 2, 2, 0, PI / 2, by(1, 4, 6)),
    [48, LOW],
  ]
  const outline: Loop = [
    [0, TOP],
    ...half,
    ...[...half].reverse().map(([z, y]): [number, number] => [-z, y]),
  ]
  const housing = body('housing', 'housing')
  for (const one of pierced(outline, circle(SIZE.hole))) housing(one, 'cast', COLORS.cast)

  const wall = faces()
  side(wall, circle(SIZE.hole - 0.03), -1)
  body('housing-bore', 'housing-bore', { unshaded: true })(wall.done(), 'machined', COLORS.bored)

  const bolts = body('bolts', 'bolts')
  for (const z of [-39, 39]) {
    bolts(
      new CylinderGeometry(5.6, 5.6, 1, around / 2).translate(0, FOOT + 0.6, z),
      'machined',
      COLORS.steel,
    )
    bolts(new CylinderGeometry(4.3, 4.3, 3.4, 6).translate(0, FOOT + 2.9, z), 'machined', COLORS.steel)
  }

  // --- Bushing ---
  const SLOPE = 2.5
  const sleeve = body('bushing', 'bushing', { unshaded: true })
  for (const one of pierced(circle(SIZE.bushing), circle(SIZE.bore), SIZE.half - SLOPE))
    sleeve(one, 'machined', COLORS.bronze)
  const front = SIZE.half - SLOPE + 0.03
  body('lead-in', 'lead-in', { unshaded: true })(
    turned([
      [front, SIZE.bore],
      [front, SIZE.bushing],
      [SIZE.half, SIZE.bushing - 1.2],
      [SIZE.half, SIZE.bore],
      [front, SIZE.bore],
    ]),
    'machined',
    COLORS.bronze,
  )

  // --- Press tool, pushing from the left ---
  body('press-tool', 'press-tool', { unshaded: true })(
    turned([
      [-44, 0],
      [-44, 9],
      [-43, 10],
      [-29, 10],
      [-28, SIZE.bushing - 0.4],
      [-20.1, SIZE.bushing - 0.4],
      [-20.1, SIZE.bore - 0.3],
      [-10, SIZE.bore - 0.3],
      [-8, SIZE.bore - 2],
      [-8, 0],
    ]),
    'machined',
    COLORS.tool,
  )

  // --- Shaft. Its right end carries a wheel or a coupling, which is left out ---
  const R = SIZE.shaft
  body('shaft', 'shaft', { unshaded: true })(
    turned([
      [-26, 0],
      [-26, R - 1.5],
      [-24.5, R],
      [20.7, R],
    ]),
    'machined',
    COLORS.steel,
  )
  body('shoulder', 'shoulder', { unshaded: true })(
    turned([
      [20.7, 0],
      [20.7, 17],
      [21.2, 17.5],
      [26.5, 17.5],
      [27, 17],
      [27, 0],
    ]),
    'machined',
    COLORS.steel,
  )
  body('drive-end', 'drive-end', { unshaded: true })(
    turned([
      [27.05, 14],
      [49, 14],
      [50, 13],
      [50, 0],
    ]),
    'machined',
    COLORS.steel,
  )
  body('key', 'key', { unshaded: true })(
    new BoxGeometry(16, 6, 5).translate(39, 13.5, 0),
    'dark-steel',
    COLORS.key,
  )

  // --- Oil ---
  const rim = TOP + 13
  body('oil-cup', 'oil-cup')(
    new LatheGeometry(
      [
        [H + 0.3, TOP + 0.05],
        [5, TOP + 0.05],
        [5, TOP + 2.5],
        [7.5, TOP + 4.5],
        [7.5, rim],
        [6.6, rim],
        [6.6, TOP + 5],
        [H + 0.3, TOP + 3],
        [H + 0.3, TOP + 0.05],
      ].map(([r, y]) => new Vector2(r, y)),
      by(14, 32, 48),
    ),
    'brass',
    COLORS.brass,
  )
  // Between the shaft, which lies low, and the hole of the bushing
  const film = faces()
  const [wide, slim] = [SIZE.bore - 0.04, R + 0.04]
  const ring = (radius: number, low: number, i: number): [number, number] => {
    const a = (2 * PI * i) / around
    return [radius * cos(a) - low, radius * sin(a)]
  }
  for (let i = 0; i < around; i++) {
    const [a, b] = [ring(wide, 0, i), ring(wide, 0, i + 1)]
    const [c, d] = [ring(slim, SIZE.runs, i), ring(slim, SIZE.runs, i + 1)]
    const long = SIZE.half - 0.3
    const middle: [number, number] = [a[0] + b[0], a[1] + b[1]]
    film.add(
      [
        [-long, ...a],
        [long, ...a],
        [long, ...b],
        [-long, ...b],
      ],
      [0, ...middle],
    )
    film.add(
      [
        [-long, ...c],
        [long, ...c],
        [long, ...d],
        [-long, ...d],
      ],
      [0, -middle[0], -middle[1]],
    )
    for (const x of [-long, long])
      film.add(
        [
          [x, ...a],
          [x, ...b],
          [x, ...d],
          [x, ...c],
        ],
        [x, 0, 0],
      )
  }
  body('oil', 'oil-film', {
    unshaded: true,
    // At rest the shaft lies on the bushing, so its side of the film moves down
    morphs: [
      (point) =>
        hypot(point.y / S + SIZE.runs, point.z / S) < slim + 0.1
          ? point.clone().add(new Vector3(0, (SIZE.runs - SIZE.rest) * S, 0))
          : point,
    ],
  })(film.done(), 'oil', COLORS.oil)
  const supply = body('oil', 'oil-supply', { unshaded: true })
  supply(new CylinderGeometry(6.5, 6.5, 6, by(12, 28, 40)).translate(0, TOP + 8.1, 0), 'oil', COLORS.oil)
  const deep = TOP + 5 - SIZE.bore
  supply(
    new CylinderGeometry(H - 0.1, H - 0.1, deep, by(10, 20, 28)).translate(0, SIZE.bore + deep / 2, 0),
    'oil',
    COLORS.oil,
  )

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const whole = new Vector3(1, 1, 1)
  const pose = (phase: number): Record<string, Pose> => {
    const now = assembly(phase)
    const bushing = { position: new Vector3(-now.bushing * S, 0, 0) }
    const { there, out, low, turns } = now.shaft
    const shaft = {
      position: new Vector3(out * S, -low * S, 0),
      rotation: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 2 * PI * turns),
      scale: there ? whole : none,
    }
    return {
      bushing,
      'lead-in': bushing,
      'press-tool': {
        position: new Vector3(-now.tool.out * S, 0, 0),
        scale: now.tool.there ? whole : none,
      },
      shaft,
      shoulder: shaft,
      'drive-end': shaft,
      key: shaft,
      'oil-film': {
        scale: now.oil > 0 ? new Vector3(now.oil, 1, 1) : none,
        morphs: [(low - SIZE.runs) / (SIZE.rest - SIZE.runs)],
      },
      'oil-supply': { scale: now.oil > 0 ? whole : none },
    }
  }
  return { bodies, pose, frames: FRAMES, jumps: JUMPS }
}
