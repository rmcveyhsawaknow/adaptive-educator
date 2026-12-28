import { Vector3 } from 'three'
import { ring, spread } from './pins'

/** Fans out pins on a globe as `fanOut` does on a map. Takes and gives directions from its middle, and `gap` is an angle in radians. */
export const fanOutOnGlobe = (directions: readonly Vector3[], gap: number): Vector3[] =>
  spread(
    directions,
    (a, b) => a.angleTo(b) < gap - 1e-6,
    (group) => {
      // On a flat sheet that touches the globe at the middle of the group.
      const middle = group.reduce((sum, one) => sum.add(one), new Vector3()).normalize()
      const right = new Vector3(0, 1, 0).cross(middle)
      if (right.lengthSq() < 1e-6) right.set(1, 0, 0)
      right.normalize()
      const up = middle.clone().cross(right)
      // A sheet is a little wider than the globe under it.
      return ring(
        group.map((one) => ({ x: one.dot(right), y: one.dot(up) })),
        gap * 1.05,
      ).map(({ x, y }) => middle.clone().addScaledVector(right, x).addScaledVector(up, y).normalize())
    },
  )
