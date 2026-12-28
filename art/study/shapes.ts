// Shapes that several study models share: closed limbs along a line, sheets with an uneven top and bottom, and balls.
import { BufferAttribute, BufferGeometry, LatheGeometry, SphereGeometry, Vector2, Vector3 } from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Place } from './bean-plant-motion.ts'

export { along, smooth, type Place } from './bean-plant-motion.ts'

const { PI, cos, sin, max, min } = Math

export function solidOf(places: readonly number[], index: readonly number[]): BufferGeometry {
  const made = new BufferGeometry()
  made.setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
  made.setIndex([...index])
  made.computeVertexNormals()
  return made
}

/** The same numbers each time, so that the files do not change without a reason. */
export function dice(seed: number) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

/** Keeps about `count` places of a line, with both ends. */
export function thin(line: readonly Place[], count: number): Place[] {
  if (line.length <= count) return [...line]
  return Array.from({ length: count }, (_, i) => line[Math.round((i / (count - 1)) * (line.length - 1))]!)
}

/** A closed limb along a line, round or flat at its ends. It does not twist where the line bends. */
export function limb(
  line: readonly Place[],
  radius: number | ((share: number) => number),
  sides: number,
): BufferGeometry {
  const points = line.map((p) => new Vector3(...p))
  const last = points.length - 1
  const radiusAt = typeof radius === 'number' ? () => radius : radius
  const places: number[] = []
  const index: number[] = []
  const aside = new Vector3()
  points.forEach((point, i) => {
    const ahead = points[min(i + 1, last)]!.clone()
      .sub(points[max(i - 1, 0)]!)
      .normalize()
    if (i === 0) aside.set(Math.abs(ahead.z) < 0.8 ? 0 : 1, 0, Math.abs(ahead.z) < 0.8 ? 1 : 0)
    // The direction to the side is carried along the line
    aside.addScaledVector(ahead, -aside.dot(ahead)).normalize()
    const over = ahead.clone().cross(aside)
    const r = radiusAt(i / last)
    for (let k = 0; k < sides; k++) {
      const turn = (k / sides) * 2 * PI
      places.push(
        ...point
          .clone()
          .addScaledVector(aside, r * cos(turn))
          .addScaledVector(over, r * sin(turn))
          .toArray(),
      )
    }
  })
  for (let i = 0; i < last; i++)
    for (let k = 0; k < sides; k++) {
      const [a, b] = [i * sides + k, i * sides + ((k + 1) % sides)]
      index.push(a, b, a + sides, b, b + sides, a + sides)
    }
  for (let k = 1; k < sides - 1; k++) {
    index.push(0, k + 1, k)
    index.push(last * sides, last * sides + k, last * sides + k + 1)
  }
  return solidOf(places, index)
}

/** A pipe along a line: a wall between two radii, open at both ends. */
export function hose(
  line: readonly Place[],
  outer: number | ((share: number) => number),
  inner: number | ((share: number) => number),
  sides: number,
): BufferGeometry {
  const [a, b] = [limb(line, outer, sides), limb(line, inner, sides)]
  const count = line.length * sides
  const caps = (sides - 2) * 6
  const index = (g: BufferGeometry) => [...g.index!.array].slice(0, -caps)
  const inside = index(b)
    .map((n) => n + count)
    .reverse()
  const ends: number[] = []
  for (let k = 0; k < sides; k++) {
    const next = (k + 1) % sides
    ends.push(k, k + count, next, next, k + count, next + count)
    const last = count - sides
    ends.push(last + k, last + next, last + k + count, last + next, last + next + count, last + k + count)
  }
  return solidOf(
    [...a.attributes.position!.array, ...b.attributes.position!.array],
    [...index(a), ...inside, ...ends],
  )
}

/** A turned part around the y axis. The outline is a closed line of radius and height, counterclockwise. */
export const turned = (outline: readonly (readonly [number, number])[], sides: number) =>
  new LatheGeometry(
    [...outline, outline[0]!].map(([r, y]) => new Vector2(r, y)),
    sides,
  )

/**
 * Sharp edges and smooth rounds for a small part. three.js rounds places to a centimeter when it looks for neighbors, so
 * the part is made large for that moment. Use it with `smooth: true`.
 */
export function crisp(geometry: BufferGeometry, degrees = 35): BufferGeometry {
  geometry.scale(1000, 1000, 1000)
  const made = toCreasedNormals(geometry, (degrees * PI) / 180).scale(0.001, 0.001, 0.001)
  made.setIndex(Array.from({ length: made.attributes.position!.count }, (_, i) => i))
  return made
}

/** A closed sheet over a rectangle, with a height for each place at its top and its bottom. */
export function sheet(
  [x0, x1, nx]: readonly [number, number, number],
  [z0, z1, nz]: readonly [number, number, number],
  top: (x: number, z: number) => number,
  bottom: (x: number, z: number) => number,
): BufferGeometry {
  const places: number[] = []
  const index: number[] = []
  for (const height of [top, bottom])
    for (let i = 0; i <= nx; i++)
      for (let k = 0; k <= nz; k++) {
        const [x, z] = [x0 + ((x1 - x0) * i) / nx, z0 + ((z1 - z0) * k) / nz]
        places.push(x, height(x, z), z)
      }
  const row = nz + 1
  const low = (nx + 1) * row
  for (let i = 0; i < nx; i++)
    for (let k = 0; k < nz; k++) {
      const a = i * row + k
      index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row)
      index.push(low + a, low + a + row, low + a + 1, low + a + 1, low + a + row, low + a + row + 1)
    }
  const side = (a: number, b: number) => index.push(a, low + a, b, b, low + a, low + b)
  for (let i = 0; i < nx; i++) {
    side((i + 1) * row, i * row)
    side(i * row + nz, (i + 1) * row + nz)
  }
  for (let k = 0; k < nz; k++) {
    side(k, k + 1)
    side(nx * row + k + 1, nx * row + k)
  }
  return solidOf(places, index)
}

/** The same shape with its inside out: the wall of a hollow space. */
export function insideOut(geometry: BufferGeometry): BufferGeometry {
  geometry.setIndex([...geometry.index!.array].reverse())
  geometry.computeVertexNormals()
  return geometry
}

export const ballAt = (at: Place, radius: number, around: number, up: number) =>
  new SphereGeometry(radius, around, up).translate(at[0], at[1], at[2])
