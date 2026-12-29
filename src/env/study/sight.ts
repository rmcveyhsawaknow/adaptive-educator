import { Box3, Triangle, Vector3, type Mesh } from 'three'

// Finds a place on each part that the learner can see, for the labels. Testing with rays would take a detailed model
// seconds, because each ray looks at every triangle. So each part has points spread over its surface, and the picture is
// divided into a grid: in each square, the part of the nearest point is the one that is seen.

/** How many points the whole model has, and how many a part has at least. */
const POINTS = 6000
const LEAST = 60
/** How many squares the picture has across the model. */
const SQUARES = 44
/** How many of the eight squares around a place have to show the part too, or it could be a gap between points. */
const AROUND = 2
/** With less than this share of a part in sight, it has to show in one piece, or it only shines through such gaps. */
const LITTLE = 0.15
const ONE_PIECE = 5
/** How much better another place has to be before a label moves to it. */
const LOYALTY = 2
/** How long one frame may look, in ms, and how many points it takes between two looks at the clock. */
const SEARCH_MS = 2
const CHUNK = 64

interface Point {
  part: string
  mesh: Mesh
  /** Three corners of a triangle, and how much each counts. */
  corners: [number, number, number]
  shares: Vector3
}

const corner = new Vector3()
const ahead = new Vector3()
const right = new Vector3()
const up = new Vector3()
const place = new Vector3()

/** Where a point of the surface is now, in the room, also while its part changes shape. */
export function placeOf({ mesh, corners, shares }: Point, target: Vector3): Vector3 {
  target.set(0, 0, 0)
  for (let i = 0; i < 3; i++)
    target.addScaledVector(mesh.getVertexPosition(corners[i], corner), shares.getComponent(i))
  return target.applyMatrix4(mesh.matrixWorld)
}

/** Points spread evenly over the meshes of each part, in a fixed order. */
function spread(parts: ReadonlyMap<string, readonly Mesh[]>): Point[] {
  const triangle = new Triangle()
  const all = [...parts].map(([part, meshes]) => {
    let area = 0
    const box = new Box3()
    const triangles = meshes.flatMap((mesh) => {
      const { index, attributes } = mesh.geometry
      const count = (index?.count ?? attributes.position.count) / 3
      return Array.from({ length: count }, (_, i) => {
        const corners = [0, 1, 2].map((n) => index?.getX(i * 3 + n) ?? i * 3 + n) as Point['corners']
        triangle.setFromAttributeAndIndices(attributes.position, ...corners)
        for (const at of [triangle.a, triangle.b, triangle.c])
          box.expandByPoint(at.applyMatrix4(mesh.matrixWorld))
        area += triangle.getArea()
        return { mesh, corners, upTo: area }
      })
    })
    // A part with many folds, such as a honeycomb, shows no more of itself than a box around it.
    const { x, y, z } = box.getSize(corner)
    return { part, triangles, area, seen: Math.min(area, 2 * (x * y + y * z + z * x)) }
  })
  const whole = all.reduce((sum, { seen }) => sum + seen, 0)
  return all.flatMap(({ part, triangles, area, seen }) => {
    if (!area) return []
    const count = Math.max(LEAST, Math.round((seen / whole) * POINTS))
    let at = 0
    return Array.from({ length: count }, (_, i): Point => {
      while (triangles[at].upTo < ((i + 0.5) / count) * area && at < triangles.length - 1) at++
      const { mesh, corners } = triangles[at]
      // Two numbers that never repeat together, folded into the triangle
      let [a, b] = [(i * 0.7548776662) % 1, (i * 0.5698402909) % 1]
      if (a + b > 1) [a, b] = [1 - a, 1 - b]
      return { part, mesh, corners, shares: new Vector3(1 - a - b, a, b) }
    })
  })
}

export class Sight {
  readonly #points: Point[]
  readonly #isThere: (mesh: Mesh, place: Vector3) => boolean
  readonly #middle: Vector3
  readonly #radius: number
  readonly #nearest = new Float32Array(SQUARES * SQUARES)
  readonly #owner = new Int32Array(SQUARES * SQUARES)
  /** The squares in which each part would be seen if nothing stood in front of it. */
  readonly #covered = new Map<string, Set<number>>()
  #found = new Map<string, Point>()
  readonly #eye = new Vector3()
  #pose = ''
  /** The next point to look at. At the end the search is over. */
  #next: number

  /** `isThere` tells whether a mesh is drawn at a place, and not clear or cut away. */
  constructor(
    parts: ReadonlyMap<string, readonly Mesh[]>,
    middle: Vector3,
    radius: number,
    isThere: (mesh: Mesh, place: Vector3) => boolean,
  ) {
    this.#points = spread(parts)
    this.#next = this.#points.length
    this.#middle = middle
    this.#radius = radius
    this.#isThere = isThere
  }

  /** Whether the search for this `pose` is over. */
  isDone(pose: string): boolean {
    return pose === this.#pose && this.#next === this.#points.length
  }

  /**
   * Looks again after `pose` has changed, for a short time in each frame. A search that has begun goes on to its end,
   * so the labels follow while the model is turned. Until then each part has its last place.
   */
  look(eye: Vector3, pose: string, budget = SEARCH_MS): void {
    const { length } = this.#points
    if (this.#next === length) {
      if (pose === this.#pose) return
      this.#pose = pose
      this.#next = 0
      this.#eye.copy(eye)
      this.#nearest.fill(Infinity)
      this.#owner.fill(-1)
      this.#covered.clear()
    }
    const end = performance.now() + budget
    ahead.copy(this.#middle).sub(this.#eye)
    const wide = (this.#radius / ahead.length()) * 1.15
    right.set(0, 1, 0).cross(ahead.normalize()).normalize()
    up.crossVectors(ahead, right)
    while (this.#next < length && performance.now() < end)
      for (const last = Math.min(length, this.#next + CHUNK); this.#next < last; this.#next++) {
        const point = this.#points[this.#next]
        if (!this.#isThere(point.mesh, placeOf(point, place))) continue
        const depth = place.sub(this.#eye).dot(ahead)
        if (depth <= 0) continue
        const [x, y] = [right, up].map((way) =>
          Math.floor((place.dot(way) / depth / wide / 2 + 0.5) * SQUARES),
        )
        if (Math.min(x, y) < 0 || Math.max(x, y) >= SQUARES) continue
        const square = y * SQUARES + x
        if (!this.#covered.has(point.part)) this.#covered.set(point.part, new Set())
        this.#covered.get(point.part)!.add(square)
        if (depth >= this.#nearest[square]) continue
        this.#nearest[square] = depth
        this.#owner[square] = this.#next
      }
    if (this.#next === length) this.#choose()
  }

  /** A place on the part that can be seen, or none when it is hidden. */
  of(part: string): Vector3 | undefined {
    const point = this.#found.get(part)
    if (!point) return undefined
    const at = placeOf(point, new Vector3())
    return this.#isThere(point.mesh, at) ? at : undefined
  }

  /** For each part, a square well inside what is seen of it and near the middle of that. */
  #choose(): void {
    const owners = this.#owner
    const seen = new Map<string, number[]>()
    owners.forEach((owner, square) => {
      if (owner < 0) return
      const { part } = this.#points[owner]
      if (!seen.has(part)) seen.set(part, [])
      seen.get(part)!.push(square)
    })
    const before = new Set(this.#found.values())
    this.#found = new Map()
    for (const [part, squares] of seen) {
      const mean = (of: (square: number) => number) =>
        squares.reduce((sum, square) => sum + of(square), 0) / squares.length
      const [mx, my] = [mean((square) => square % SQUARES), mean((square) => Math.floor(square / SQUARES))]
      const own = new Set(squares)
      const least = squares.length < LITTLE * this.#covered.get(part)!.size ? ONE_PIECE : AROUND
      let best = -Infinity
      for (const square of squares) {
        const [x, y] = [square % SQUARES, Math.floor(square / SQUARES)]
        let around = 0
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++)
            if ((dx || dy) && x + dx >= 0 && x + dx < SQUARES && own.has((y + dy) * SQUARES + x + dx))
              around++
        if (around < least) continue
        const point = this.#points[owners[square]]
        const score = around - Math.hypot(x - mx, y - my) * 0.4 + (before.has(point) ? LOYALTY : 0)
        if (score <= best) continue
        best = score
        this.#found.set(part, point)
      }
    }
  }
}
