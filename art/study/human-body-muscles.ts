// Muscles that BodyParts3D does not have, shaped here over the bones and muscles beside them: the broad muscle of the
// back, the straight muscle of the belly and two muscles for chewing. All are for the left side, where x is above zero.
// Lengths are in real meters, as in human-body-source.ts. Where they start and end: docs/environments/human-body.md.
import { CatmullRomCurve3, Vector3 } from 'three'

const { abs, atan2, cos, exp, hypot, max, min, PI, round, sin } = Math

export interface Mesh {
  places: Float32Array
  index: Uint32Array
}
/** The outermost depth at a place, looking along one axis. Undefined beside the body. */
export type Depth = (a: number, b: number) => number | undefined

const between = (a: number, b: number, t: number) => a + (b - a) * t
export const eased = (t: number) => {
  const s = max(0, min(1, t))
  return s * s * (3 - 2 * s)
}

/**
 * A closed sheet. `at` gives a point on its outer side for two shares from 0 to 1, and `thick` how thick it is there,
 * toward the side away from `out`. Its rim is thin, so it ends softly.
 */
function sheet(
  [nu, nv]: readonly [number, number],
  at: (u: number, v: number) => Vector3,
  thick: (u: number, v: number) => number,
  out: (place: Vector3) => Vector3,
): Mesh {
  const outer: Vector3[] = []
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) outer.push(at(i / nu, j / nv))
  const spot = (i: number, j: number) => max(0, min(nu, i)) * (nv + 1) + max(0, min(nv, j))
  const places: number[] = outer.flatMap((place) => place.toArray())
  let turned = 0
  const inner: number[] = []
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      const along = outer[spot(i + 1, j)].clone().sub(outer[spot(i - 1, j)])
      const across = outer[spot(i, j + 1)].clone().sub(outer[spot(i, j - 1)])
      const normal = along.cross(across).normalize()
      const place = outer[spot(i, j)]
      const side = normal.dot(out(place)) < 0 ? -1 : 1
      turned += side
      const [u, v] = [i / nu, j / nv]
      const rim = min(1, 6 * min(u, 1 - u, v, 1 - v) + 0.15) ** 0.5
      inner.push(
        ...place
          .clone()
          .addScaledVector(normal, -side * thick(u, v) * rim)
          .toArray(),
      )
    }
  const index: number[] = []
  const low = outer.length
  const quad = (a: number, b: number, c: number, d: number) => index.push(a, b, c, a, c, d)
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const [a, b, c, d] = [spot(i, j), spot(i + 1, j), spot(i + 1, j + 1), spot(i, j + 1)]
      quad(a, b, c, d)
      quad(low + a, low + d, low + c, low + b)
    }
  const edge = (a: number, b: number) => quad(b, a, low + a, low + b)
  for (let i = 0; i < nu; i++) {
    edge(spot(i, 0), spot(i + 1, 0))
    edge(spot(i + 1, nv), spot(i, nv))
  }
  for (let j = 0; j < nv; j++) {
    edge(spot(nu, j), spot(nu, j + 1))
    edge(spot(0, j + 1), spot(0, j))
  }
  if (turned < 0) index.reverse()
  return { places: Float32Array.from([...places, ...inner]), index: Uint32Array.from(index) }
}

/** The same on the other side. */
export function mirrored({ places, index }: Mesh): Mesh {
  return { places: places.map((place, i) => (i % 3 ? place : -place)), index: index.slice().reverse() }
}

/** The middle of the trunk, seen from above. */
const AXIS = 0.09
/** How far what lies in the trunk reaches from its middle, by the angle from the back and the height. */
function wall(meshes: readonly Mesh[]) {
  const [turns, step, low, rows] = [48, 0.012, 0.9, 48]
  let field = new Float32Array(turns * rows)
  const spot = (a: number, b: number) => max(0, min(turns - 1, a)) + turns * max(0, min(rows - 1, b))
  for (const { places } of meshes)
    for (let i = 0; i < places.length; i += 3) {
      const [x, y, z] = places.subarray(i, i + 3)
      const at = round((y - low) / step)
      if (x < -0.005 || at < 0 || at >= rows) continue
      const turn = round((atan2(max(0, x), AXIS - z) / PI) * (turns - 1))
      field[spot(turn, at)] = max(field[spot(turn, at)], hypot(x, z - AXIS))
    }
  // Over the gaps between the ribs, then smooth.
  for (let pass = 0; pass < 7; pass++)
    field = field.map((_, i) => {
      const [a, b] = [i % turns, (i / turns) | 0]
      let [most, sum] = [0, 0]
      for (let p = -1; p <= 1; p++)
        for (let q = -1; q <= 1; q++) {
          const near = field[spot(a + p, b + q)]
          most = max(most, near)
          sum += near / 9
        }
      return pass < 2 ? most : sum
    })
  return (angle: number, y: number) => {
    const [a, b] = [(angle / PI) * (turns - 1), (y - low) / step]
    const [i, j] = [Math.floor(a), Math.floor(b)]
    const row = (k: number) => between(field[spot(i, k)], field[spot(i + 1, k)], a - i)
    return between(row(j), row(j + 1), b - j)
  }
}

/** From the spine and the rim of the pelvis, around the ribs, through the armpit to the front of the upper arm bone. */
export function broadBack(below: readonly Mesh[], spine: (y: number) => number, muscles: Depth): Mesh {
  const reach = wall(below)
  const onWall = (angle: number, y: number) => {
    const r = reach(angle, y) + 0.005
    return new Vector3(max(0.001, r * sin(angle)), y, AXIS - r * cos(angle))
  }
  const lines = Array.from({ length: 41 }, (_, i) => {
    const s = i / 40
    // Down the spine, then outward along the rim of the pelvis.
    const spine = min(1, s / 0.72)
    const rim = max(0, (s - 0.72) / 0.28)
    const from = { angle: 0.03 + 1.12 * rim, y: between(between(1.262, 0.995, spine), 1.032, rim) }
    const to = { angle: 1.62 + 0.12 * s, y: 1.285 - 0.043 * s }
    // The upper edge runs over the lower tip of the shoulder blade and holds it down.
    const lifted = 0.02 * (1 - s) ** 6
    const points = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => {
      // The fibers start sideways and then turn up.
      const up = t ** 1.5
      return onWall(
        between(from.angle, to.angle, t),
        between(from.y, to.y, up) + lifted * sin(PI * t ** 0.8),
      )
    })
    points.push(new Vector3(0.15 - 0.004 * s, 1.302 - 0.012 * s, 0.05 + 0.012 * s))
    points.push(new Vector3(0.176 - 0.008 * s, 1.335 + 0.02 * s, 0.09))
    return new CatmullRomCurve3(points)
  })
  return sheet(
    [40, 40],
    (u, v) => {
      const place = lines[round(u * 40)].getPointAt(v ** 1.2)
      // In the middle it goes down to the tips of the spine, between the long muscles beside them.
      const middle = 1 - eased((place.x - 0.003) / 0.014)
      place.x -= 0.0022 * middle
      place.z = between(place.z, min(place.z + 0.03, spine(place.y) - 0.002), middle)
      if (middle > 0) place.z = min(place.z, (muscles(place.x, place.y) ?? 1) - 0.0015)
      return place
    },
    (_, v) => between(0.0035, 0.008, eased((v - 0.15) / 0.5)) * between(1, 0.55, eased((v - 0.85) / 0.15)),
    ({ x, z }) => new Vector3(x, 0, z - AXIS),
  )
}

/** How far the straight belly muscle reaches to the side, by height. The side belly muscle starts there. */
export const beltAt = (y: number) => between(0.028, 0.062, eased((y - 0.885) / 0.2))
/** Heights of the pale bands across it. */
export const BANDS = [1.195, 1.14, 1.085] as const
export const BELLY = { low: 0.888, high: 1.262 }
/** It ends higher at the side, on the fifth rib, than in the middle, at the tip of the breastbone. */
const topAt = (x: number) => between(1.224, BELLY.high, eased(abs(x) / 0.06))

/** From the front of the pelvis up to the cartilage of the ribs. */
export function straightBelly(front: Depth, ribs: Depth): Mesh {
  /** It lies on the front of the cartilage. */
  const onRibs = (x: number, y: number) =>
    max(
      ...[-0.01, -0.005, 0, 0.005, 0.01].flatMap((dx) =>
        [-0.012, -0.006, 0, 0.006, 0.012].map((dy) => ribs(x + dx, y + dy) ?? 0),
      ),
    ) + 0.007
  const depth = (x: number, y: number) => {
    // The navel and the folds of the skin are not in the muscle, so this looks around a little.
    let [sum, count] = [0, 0]
    for (const dx of [-0.012, 0, 0.012])
      for (const dy of [-0.03, -0.015, 0, 0.015, 0.03]) {
        const z = front(max(0.012, x + dx), max(0.98, min(1.2, y + dy)))
        if (z !== undefined) [sum, count] = [sum + z, count + 1]
      }
    const lying = sum / count - 0.0085
    return max(between(0.142, lying, eased((y - 0.885) / 0.1)), onRibs(x, y))
  }
  return sheet(
    [14, 80],
    (u, v) => {
      const y = between(BELLY.low, topAt(0.06 * u), v)
      const x = between(0.0006, beltAt(y) + 0.003, u)
      const band = max(...BANDS.map((at) => exp(-(((y - at + 0.12 * (x - 0.03)) / 0.0035) ** 2))))
      const bulge = 0.004 * (1 - (1 - 4 * u * (1 - u)) ** 2)
      return new Vector3(x, y, depth(x, y) - 0.003 + bulge - 0.0025 * band)
    },
    (_, v) => between(0.01, 0.006, eased((v - 0.8) / 0.15)),
    () => new Vector3(0, 0, 1),
  )
}

/** From the arch of the cheekbone to the corner of the jaw. */
export function cheek(): Mesh {
  return sheet(
    [14, 22],
    (u, v) => {
      // Narrower toward both ends, with round corners.
      const across = 0.5 + (u - 0.5) * (1 - 0.35 * abs(2 * v - 1) ** 3)
      const y = between(1.577, between(1.512, 1.523, across), v)
      const z = between(between(0.11, 0.147, across), between(0.097, 0.13, across), v)
      const x = between(between(0.063, 0.057, across), 0.0425, v)
      return new Vector3(x + 0.006 * sin(PI * v) * sin(PI * u) ** 0.7, y, z)
    },
    () => 0.011,
    () => new Vector3(1, 0, 0),
  )
}

/** A fan on the side of the skull that runs down inside the arch of the cheekbone to the jaw. */
export function temple(side: Depth): Mesh {
  const pivot = { y: 1.578, z: 0.124 }
  return sheet(
    [24, 18],
    (u, v) => {
      const angle = between(0.95, 2.95, u)
      const long = 0.045 + 0.028 * sin(PI * u) ** 0.6 + 0.016 * eased(u / 0.8)
      const r = between(0.006, long, v)
      const [y, z] = [pivot.y + r * sin(angle), pivot.z + r * cos(angle)]
      // The skull below, looked at from the side, but not the arch, which stands off from it.
      const bone = min(0.078, side(max(1.604, y), z) ?? 0.055)
      const x = between(0.0515, bone + 0.0045 * (1 - v ** 3) + 0.0008, eased((y - 1.584) / 0.03))
      return new Vector3(x, y, z)
    },
    (_, v) => between(0.008, 0.003, v),
    () => new Vector3(1, 0, 0),
  )
}

/** Whether a point lies where the straight belly muscle is, so that the side belly muscle has to end there. */
export const isInBelt = (x: number, y: number, z: number) =>
  z > 0.12 && y < topAt(x) - 0.004 && abs(x) < beltAt(y)
