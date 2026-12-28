// Shapes for living things. A solid is a function that says how far a point is from its surface, below zero inside.
// Solids melt into each other, are hollowed out and grow, which would be hard with meshes. `surfaceOf` turns the result
// into triangles. Guide: docs/environments/study-models.md.
import { MeshoptSimplifier } from 'meshoptimizer'
import { Box3, BufferAttribute, BufferGeometry, CatmullRomCurve3, Vector3 } from 'three'

await MeshoptSimplifier.ready

/** How far a point is from the surface, in meters. Below zero inside. */
export type Solid = (x: number, y: number, z: number) => number
export type At = readonly [number, number, number]

const { abs, max, min, sqrt } = Math
/** Much faster than Math.hypot, and this file asks millions of times. */
const hypot = (x: number, y: number, z: number) => sqrt(x * x + y * y + z * z)

export const ball =
  ([cx, cy, cz]: At, radius: number): Solid =>
  (x, y, z) =>
    hypot(x - cx, y - cy, z - cz) - radius

export const egg =
  ([cx, cy, cz]: At, [rx, ry, rz]: At): Solid =>
  (x, y, z) => {
    const [dx, dy, dz] = [x - cx, y - cy, z - cz]
    const near = hypot(dx / rx, dy / ry, dz / rz)
    const slope = hypot(dx / (rx * rx), dy / (ry * ry), dz / (rz * rz))
    return slope < 1e-9 ? -min(rx, ry, rz) : (near * (near - 1)) / slope
  }

/** From one ball to another, and everything between them. */
export function cone([ax, ay, az]: At, ra: number, [bx, by, bz]: At, rb: number): Solid {
  const [ux, uy, uz] = [bx - ax, by - ay, bz - az]
  const long = ux * ux + uy * uy + uz * uz
  return (x, y, z) => {
    const t = max(0, min(1, ((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / long))
    return hypot(x - ax - ux * t, y - ay - uy * t, z - az - uz * t) - (ra + (rb - ra) * t)
  }
}

/** Everything on one side of a plane: the side that `out` points away from. */
export function half([px, py, pz]: At, [nx, ny, nz]: At): Solid {
  const n = hypot(nx, ny, nz)
  return (x, y, z) => ((x - px) * nx + (y - py) * ny + (z - pz) * nz) / n
}

/** A tube along a smooth line through these points. Its ends are flat. */
export function tube(points: readonly At[], radius: number | ((t: number) => number), flat = true): Solid {
  const curve = new CatmullRomCurve3(points.map((at) => new Vector3(...at)))
  const count = 40
  const radiusAt = typeof radius === 'number' ? () => radius : radius
  const places = curve.getSpacedPoints(count).map((p): At => [p.x, p.y, p.z])
  const parts = places
    .slice(1)
    .map((to, i) => cone(places[i], radiusAt(i / count), to, radiusAt((i + 1) / count)))
  const beside = (curve.getLength() / count) * 1.5
  const middles = parts.map((_, i) => places[i].map((n, axis) => (n + places[i + 1][axis]) / 2))
  const offs = new Float64Array(count)
  const reach = max(...Array.from({ length: count + 1 }, (_, i) => radiusAt(i / count)))
  const box = new Box3().setFromPoints(places.map((at) => new Vector3(...at))).expandByScalar(reach)
  const away = (from: number, to: number): At =>
    [0, 1, 2].map((axis) => places[from][axis] - places[to][axis]) as unknown as At
  const ends = [half(places[0], away(0, 1)), half(places[count], away(count, count - 1))]
  return (x, y, z) => {
    // Far away the box is near enough.
    const far = hypot(
      max(box.min.x - x, 0, x - box.max.x),
      max(box.min.y - y, 0, y - box.max.y),
      max(box.min.z - z, 0, z - box.max.z),
    )
    if (far > 0.004) return far
    let near = Infinity
    let closest = Infinity
    for (let i = 0; i < count; i++) {
      offs[i] = hypot(x - middles[i][0], y - middles[i][1], z - middles[i][2])
      closest = min(closest, offs[i])
    }
    // Only the pieces beside the closest one can be nearer.
    for (let i = 0; i < count; i++) if (offs[i] < closest + beside) near = min(near, parts[i](x, y, z))
    return flat ? endAt(near, ends, x, y, z, places, reach) : near
  }
}

/** Cuts a tube off at its ends, but not where it bends back past them. */
function endAt(
  near: number,
  ends: readonly Solid[],
  x: number,
  y: number,
  z: number,
  places: readonly At[],
  reach: number,
): number {
  for (const [i, end] of ends.entries()) {
    const [px, py, pz] = places[i ? places.length - 1 : 0]
    if (hypot(x - px, y - py, z - pz) < reach * 2) near = max(near, end(x, y, z))
  }
  return near
}

export const both =
  (...solids: readonly Solid[]): Solid =>
  (x, y, z) => {
    let far = -Infinity
    for (const solid of solids) far = max(far, solid(x, y, z))
    return far
  }

export const any =
  (...solids: readonly Solid[]): Solid =>
  (x, y, z) => {
    let near = Infinity
    for (const solid of solids) near = min(near, solid(x, y, z))
    return near
  }

/** Melts solids together, over about `soft` meters. */
export const melt =
  (soft: number, ...solids: readonly Solid[]): Solid =>
  (x, y, z) => {
    let near = solids[0](x, y, z)
    for (let i = 1; i < solids.length; i++) {
      const other = solids[i](x, y, z)
      const h = max(soft - abs(near - other), 0) / soft
      near = min(near, other) - (h * h * soft) / 4
    }
    return near
  }

/** Takes others away, and `gap` meters around them. */
export const without =
  (solid: Solid, gap: number, ...others: readonly Solid[]): Solid =>
  (x, y, z) => {
    let far = solid(x, y, z)
    for (const other of others) far = max(far, gap - other(x, y, z))
    return far
  }

/** Takes others away like `without`, and rounds the edges that this leaves, over about `soft` meters. */
export const carved =
  (soft: number, solid: Solid, gap: number, ...others: readonly Solid[]): Solid =>
  (x, y, z) => {
    let far = solid(x, y, z)
    for (const other of others) {
      const hole = gap - other(x, y, z)
      const h = max(soft - abs(far - hole), 0) / soft
      far = max(far, hole) + (h * h * soft) / 4
    }
    return far
  }

export const grown =
  (solid: Solid, by: number): Solid =>
  (x, y, z) =>
    solid(x, y, z) - by

/** Which way is out, at a point. */
export function outward(solid: Solid, { x, y, z }: Vector3, target = new Vector3()): Vector3 {
  const e = 2e-4
  target.set(
    solid(x + e, y, z) - solid(x - e, y, z),
    solid(x, y + e, z) - solid(x, y - e, z),
    solid(x, y, z + e) - solid(x, y, z - e),
  )
  return target.lengthSq() ? target.normalize() : target.set(0, 1, 0)
}

/** Moves a point to the surface. */
export function settle(solid: Solid, point: Vector3, above = 0): Vector3 {
  const way = new Vector3()
  for (let i = 0; i < 12; i++) {
    const off = solid(point.x, point.y, point.z) - above
    if (abs(off) < 1e-6) break
    point.addScaledVector(outward(solid, point, way), -off * 0.9)
  }
  return point
}

/**
 * The surface of a solid, from a grid of `step` meters inside `box`, with about `triangles` triangles. A point
 * stands in each cell that the surface passes through, and is moved onto the surface.
 */
export function surfaceOf(solid: Solid, box: Box3, step: number, triangles: number): BufferGeometry {
  const [nx, ny, nz] = box
    .getSize(new Vector3())
    .toArray()
    .map((size) => Math.ceil(size / step) + 1)
  const { x: x0, y: y0, z: z0 } = box.min
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  const field = new Float32Array(nx * ny * nz).fill(1)
  // Blocks that are far from the surface keep their sign and are not looked at point by point.
  const block = 6
  const reach = block * step * sqrt(3)
  for (let k = 0; k < nz; k += block)
    for (let j = 0; j < ny; j += block)
      for (let i = 0; i < nx; i += block) {
        const middle = block / 2
        const d = solid(x0 + (i + middle) * step, y0 + (j + middle) * step, z0 + (k + middle) * step)
        const isFar = abs(d) > reach
        for (let c = k; c < min(k + block, nz); c++)
          for (let b = j; b < min(j + block, ny); b++)
            for (let a = i; a < min(i + block, nx); a++)
              field[at(a, b, c)] = isFar ? d : solid(x0 + a * step, y0 + b * step, z0 + c * step)
      }
  const points: number[] = []
  /** For each cell that the surface passes through: which corners belong together, and the points by those groups. */
  const cells = new Map<number, { group: Uint8Array; points: Map<number, number> }>()
  const [spot, cell] = [new Vector3(), new Box3()]
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let mask = 0
        for (let c = 0; c < 8; c++)
          if (field[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))] < 0) mask |= 1 << c
        if (mask === 0 || mask === 255) continue
        // Both sides of a thin wall can pass through one cell. Each gets a point of its own, or the wall would have holes.
        const group = Uint8Array.from({ length: 8 }, (_, c) => c)
        for (let round = 0; round < 4; round++)
          for (let c = 0; c < 8; c++)
            for (const bit of [1, 2, 4])
              if (((mask >> c) & 1) === ((mask >> (c ^ bit)) & 1)) group[c] = min(group[c], group[c ^ bit])
        const sums = new Map<number, number[]>()
        for (let c = 0; c < 8; c++)
          for (const bit of [1, 2, 4]) {
            const o = c | bit
            if (o === c || ((mask >> c) & 1) === ((mask >> o) & 1)) continue
            const from = field[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]
            const to = field[at(i + (o & 1), j + ((o >> 1) & 1), k + (o >> 2))]
            const t = from / (from - to)
            const patch = (mask >> c) & 1 ? group[c] * 8 + group[o] : group[o] * 8 + group[c]
            if (!sums.has(patch)) sums.set(patch, [0, 0, 0, 0])
            const sum = sums.get(patch)!
            sum[0] += (c & 1) + (bit === 1 ? t : 0)
            sum[1] += ((c >> 1) & 1) + (bit === 2 ? t : 0)
            sum[2] += (c >> 2) + (bit === 4 ? t : 0)
            sum[3]++
          }
        cell.min.set(x0 + i * step, y0 + j * step, z0 + k * step)
        cell.max.copy(cell.min).addScalar(step)
        const own = new Map<number, number>()
        for (const [patch, [sx, sy, sz, count]] of sums) {
          spot
            .set(sx, sy, sz)
            .multiplyScalar(step / count)
            .add(cell.min)
          settle(solid, spot)
          // Outside its own cell a point could pass its neighbors, and turn a triangle over.
          cell.clampPoint(spot, spot)
          own.set(patch, points.length / 3)
          points.push(spot.x, spot.y, spot.z)
        }
        cells.set(at(i, j, k), { group, points: own })
      }
  const faces: number[] = []
  /** The four cells around an edge of the grid that starts at a corner, in order. */
  const around = [
    {
      bit: 1,
      cells: [
        [0, 1, 1],
        [0, 0, 1],
        [0, 0, 0],
        [0, 1, 0],
      ],
    },
    {
      bit: 2,
      cells: [
        [1, 0, 1],
        [1, 0, 0],
        [0, 0, 0],
        [0, 0, 1],
      ],
    },
    {
      bit: 4,
      cells: [
        [1, 1, 0],
        [0, 1, 0],
        [0, 0, 0],
        [1, 0, 0],
      ],
    },
  ]
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const isIn = field[at(i, j, k)] < 0
        for (const { bit, cells: four } of around) {
          if (isIn === field[at(i + (bit & 1), j + ((bit >> 1) & 1), k + (bit >> 2))] < 0) continue
          const [a, b, c, d] = four.map(([p, q, r]) => {
            const { group, points } = cells.get(at(i - p, j - q, k - r))!
            const corner = p + q * 2 + r * 4
            const [here, there] = [group[corner], group[corner | bit]]
            return points.get(isIn ? here * 8 + there : there * 8 + here)!
          })
          if (isIn) faces.push(a, b, c, a, c, d)
          else faces.push(a, c, b, a, d, c)
        }
      }
  const positions = Float32Array.from(points)
  const normals = new Float32Array(positions.length)
  const way = new Vector3()
  for (let i = 0; i < positions.length; i += 3)
    outward(solid, spot.fromArray(positions, i), way).toArray(normals, i)
  // Taking the normals into account keeps round shapes round, and triangles from turning over.
  const [kept] = MeshoptSimplifier.simplifyWithAttributes(
    Uint32Array.from(faces),
    positions,
    3,
    normals,
    3,
    [0.5, 0.5, 0.5],
    null,
    Math.min(faces.length, triangles * 3),
    1,
    ['Prune'],
  )
  const place = new Map<number, number>()
  const index = Array.from(kept, (i) => {
    if (!place.has(i)) place.set(i, place.size)
    return place.get(i)!
  })
  const pick = (from: Float32Array) => {
    const used = new Float32Array(place.size * 3)
    for (const [old, now] of place) used.set(from.subarray(old * 3, old * 3 + 3), now * 3)
    return new BufferAttribute(used, 3)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', pick(positions))
  geometry.setAttribute('normal', pick(normals))
  geometry.setIndex(index)
  return geometry
}
