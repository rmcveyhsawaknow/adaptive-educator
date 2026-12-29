// The shapes of a flow: a thin line that stays, and arrowheads that move along it. See flow.ts.
import { ConeGeometry, Vector3 } from 'three'
import { headAt, STAGES, type Way } from './flow.ts'
import { smoothPath, type workshop } from './parts.ts'

const { PI } = Math

/** Adds the two bodies `<part>-line` and `<part>-heads`. The heads take their place from `weightsAt` as morphs. */
export function flow(
  shop: ReturnType<typeof workshop>,
  part: string,
  ways: readonly Way[],
  color: number,
  size: number,
) {
  const { by, body, tube } = shop
  const line = body(part, `${part}-line`, true)
  for (const { line: spots, closed, z } of ways)
    line(
      tube(
        smoothPath(
          (closed ? spots.slice(0, -1) : spots).map(([x, y]) => [x, y, z] as const),
          closed,
        ),
        size * 0.1,
        spots.length < 3 ? 1 : by(14, 48, 90),
        by(3, 6, 10),
      ),
      'rubber',
      color,
    )
  const heads = ways.flatMap((way) => Array.from({ length: way.heads }, (_, index) => ({ way, index })))
  const add = body(part, `${part}-heads`, true)
  const starts = heads.map(({ way, index }) => headAt(way, index, 0))
  heads.forEach(({ way }, i) => {
    const at = starts[i]!
    add(
      new ConeGeometry(size * 0.36, size, by(5, 12, 20))
        .rotateZ(-PI / 2)
        .scale(at.size, at.size, at.size)
        .rotateZ(at.turn)
        .translate(at.x, at.y, way.z),
      'rubber',
      color,
    )
  })
  /** Which arrowhead a point belongs to. */
  const nearest = (p: Vector3) => {
    let best = 0
    let least = Infinity
    starts.forEach((at, i) => {
      // A small head has a small reach
      const far = Math.hypot(p.x - at.x, p.y - at.y, p.z - heads[i]!.way.z) / at.size
      if (far < least) [best, least] = [i, far]
    })
    return best
  }
  shop.bodies.at(-1)!.morphs = Array.from({ length: STAGES }, (_, k) => (p: Vector3) => {
    const i = nearest(p)
    const { way, index } = heads[i]!
    const [from, to] = [starts[i]!, headAt(way, index, (k + 1) / STAGES)]
    return p
      .clone()
      .sub(new Vector3(from.x, from.y, way.z))
      .applyAxisAngle(new Vector3(0, 0, 1), to.turn - from.turn)
      .multiplyScalar(to.size / from.size)
      .add(new Vector3(to.x, to.y, way.z))
  })
}
