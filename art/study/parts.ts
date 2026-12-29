// Shapes and small steps that many scripts of study models need. Lengths in meters.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Quaternion,
  Shape,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Piece, Pose, Tier } from './kit.ts'

const { PI } = Math

export type Point = readonly [number, number, number]
export const vector = ([x, y, z]: Point) => new Vector3(x, y, z)

/** From 0 to 1 between two moments, slow at both ends. */
export const between = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** As small as a thing can be drawn. A size of 0 would lose its direction. */
export const HIDDEN: Pose = { scale: new Vector3(1e-5, 1e-5, 1e-5) }

export const turned = (axis: 'x' | 'y' | 'z', angle: number) =>
  new Quaternion().setFromAxisAngle(
    new Vector3(Number(axis === 'x'), Number(axis === 'y'), Number(axis === 'z')),
    angle,
  )

/** Collects the bodies of a model and gives shapes their detail by tier. */
export function workshop(tier: Tier) {
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name = part, unshaded = false) => {
    const made: Body = { part, name, pieces: [], unshaded }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, more: Partial<Piece> = {}) =>
      void made.pieces.push({ geometry, surface, color, ...more })
  }
  /** A flat shape in x and y, made thick along z, with its middle at 0. */
  const extruded = (shape: Shape, depth: number, bevel = 0, curve = by(6, 14, 24)) =>
    new ExtrudeGeometry(shape, {
      depth: depth - 2 * bevel,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelOffset: -bevel,
      bevelSegments: by(1, 2, 3),
      curveSegments: curve,
    }).translate(0, 0, -depth / 2 + bevel)
  /** A shape turned around y. Its outline is a list of radius and height. */
  const lathe = (outline: readonly (readonly [number, number])[], sides = by(18, 48, 80)) =>
    new LatheGeometry(
      outline.map(([r, y]) => new Vector2(Math.max(r, 0), y)),
      sides,
    )
  /** A round bar from one point to another. */
  const bar = (from: Point, to: Point, radius: number, end = radius, sides = by(7, 16, 28)) => {
    const [a, b] = [vector(from), vector(to)]
    const way = b.clone().sub(a)
    return new CylinderGeometry(end, radius, way.length(), sides)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize()))
      .translate(...a.add(b).multiplyScalar(0.5).toArray())
  }
  const tube = (path: CatmullRomCurve3, radius: number, along = by(16, 48, 90), sides = by(5, 9, 14)) =>
    new TubeGeometry(path, along, radius, sides, path.closed)
  /** A box with round corners. */
  const block = (x: number, y: number, z: number, round = 0.001) => {
    const [w, h] = [x / 2, y / 2]
    const r = Math.min(round, w, h)
    const shape = new Shape()
    shape.moveTo(-w + r, -h)
    shape.absarc(w - r, -h + r, r, -PI / 2, 0)
    shape.absarc(w - r, h - r, r, 0, PI / 2)
    shape.absarc(-w + r, h - r, r, PI / 2, PI)
    shape.absarc(-w + r, -h + r, r, PI, 1.5 * PI)
    return extruded(shape, z, Math.min(round, z / 2) * 0.5, by(2, 4, 6))
  }
  /** A pipe along a flat line. With an inside radius of 0 it is a solid rod. */
  const pipe = (
    line: readonly (readonly [number, number])[],
    inner: number,
    outer: number,
    sides = by(10, 18, 28),
  ) => {
    const rings = line.map((spot, i) => {
      const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!]
      const length = Math.hypot(b[0] - a[0], b[1] - a[1])
      const across = [(b[1] - a[1]) / length, -(b[0] - a[0]) / length]
      return (radius: number, k: number) => {
        const at = (k / sides) * 2 * PI
        return [
          spot[0] + across[0]! * radius * Math.cos(at),
          spot[1] + across[1]! * radius * Math.cos(at),
          radius * Math.sin(at),
        ]
      }
    })
    const places: number[] = []
    const quad = (a: number[], b: number[], c: number[], d: number[]) =>
      places.push(...a, ...c, ...b, ...a, ...d, ...c)
    for (let k = 0; k < sides; k++) {
      for (let i = 0; i + 1 < rings.length; i++) {
        const [p, q] = [rings[i]!, rings[i + 1]!]
        quad(p(outer, k), p(outer, k + 1), q(outer, k + 1), q(outer, k))
        if (inner) quad(p(inner, k + 1), p(inner, k), q(inner, k), q(inner, k + 1))
      }
      const [first, last] = [rings[0]!, rings.at(-1)!]
      quad(first(inner, k), first(inner, k + 1), first(outer, k + 1), first(outer, k))
      quad(last(inner, k + 1), last(inner, k), last(outer, k), last(outer, k + 1))
    }
    const made = new BufferGeometry()
    made.setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
    made.computeVertexNormals()
    return made
  }
  return { by, bodies, body, extruded, lathe, bar, tube, block, pipe }
}

export const smoothPath = (points: readonly Point[], closed = false) =>
  new CatmullRomCurve3(points.map(vector), closed, 'centripetal')

const STROKES: Record<string, readonly (readonly [number, number])[]> = {
  A: [
    [-0.4, -0.5],
    [-0.2, 0],
    [0.2, 0],
    [-0.2, 0],
    [0, 0.5],
    [0.4, -0.5],
  ],
  N: [
    [-0.35, -0.5],
    [-0.35, 0.5],
    [0.35, -0.5],
    [0.35, 0.5],
  ],
  E: [
    [0.32, 0.5],
    [-0.32, 0.5],
    [-0.32, 0],
    [0.2, 0],
    [-0.32, 0],
    [-0.32, -0.5],
    [0.32, -0.5],
  ],
  S: [
    [0.32, 0.38],
    [0.16, 0.5],
    [-0.16, 0.5],
    [-0.32, 0.32],
    [-0.2, 0.08],
    [0.2, -0.08],
    [0.32, -0.32],
    [0.16, -0.5],
    [-0.16, -0.5],
    [-0.32, -0.38],
  ],
  W: [
    [-0.48, 0.5],
    [-0.24, -0.5],
    [0, 0.3],
    [0.24, -0.5],
    [0.48, 0.5],
  ],
}

/** The strokes of a letter, flat in x and y and `thick` along z, with its middle at 0. */
export const letter = (
  name: keyof typeof STROKES & string,
  size: number,
  thick: number,
): BufferGeometry[] => {
  const points = STROKES[name]!
  return points.slice(1).map(([x, y], i) => {
    const [fromX, fromY] = points[i]!
    const [across, up] = [(x - fromX) * size, (y - fromY) * size]
    return new BoxGeometry(Math.hypot(across, up) + size * 0.16, size * 0.17, thick)
      .rotateZ(Math.atan2(up, across))
      .translate(((x + fromX) / 2) * size, ((y + fromY) / 2) * size, 0)
  })
}
