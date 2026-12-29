// No three.js here, because the small map uses it in the flat view too.

interface Point {
  x: number
  y: number
}

/** Puts points on a ring around their middle, in the order in which they lie, with the shortest needles. */
export function ring(points: readonly Point[], gap: number): Point[] {
  const count = points.length
  const middle = {
    x: points.reduce((sum, { x }) => sum + x, 0) / count,
    y: points.reduce((sum, { y }) => sum + y, 0) / count,
  }
  const angles = points.map(({ x, y }) => Math.atan2(y - middle.y, x - middle.x))
  const order = points.map((_, i) => i).sort((a, b) => angles[a]! - angles[b]!)
  const radius = gap / 2 / Math.sin(Math.PI / count)
  const start = angles[order[0]!]!
  const places = order.map((_, k) => {
    const turn = start + (k / count) * 2 * Math.PI
    return { x: middle.x + radius * Math.cos(turn), y: middle.y + radius * Math.sin(turn) }
  })
  let best = { length: Infinity, shift: 0 }
  for (let shift = 0; shift < count; shift++) {
    const length = order.reduce((sum, i, k) => {
      const place = places[(k + shift) % count]!
      return sum + Math.hypot(place.x - points[i]!.x, place.y - points[i]!.y)
    }, 0)
    if (length < best.length - 1e-9) best = { length, shift }
  }
  const heads: Point[] = []
  for (const [k, i] of order.entries()) heads[i] = places[(k + best.shift) % count]!
  return heads
}

/** Joins what is too close, and moves each group apart. That can bring it close to others, which then join it. */
export function spread<T>(
  points: readonly T[],
  isNear: (a: T, b: T) => boolean,
  moveApart: (group: T[]) => T[],
): T[] {
  const heads = [...points]
  let groups = points.map((_, i) => [i])
  for (;;) {
    const near = (a: number[], b: number[]) => a.some((i) => b.some((j) => isNear(heads[i]!, heads[j]!)))
    const first = groups.find((a, i) => groups.some((b, j) => j > i && near(a, b)))
    if (!first) return heads
    const joined = groups.filter((group) => group === first || near(first, group))
    groups = [...groups.filter((group) => !joined.includes(group)), joined.flat()]
    const group = groups.at(-1)!
    for (const [k, head] of moveApart(group.map((i) => points[i]!)).entries()) heads[group[k]!] = head
  }
}

/**
 * Where to draw the heads of pins on a flat map, so that no two are closer than `gap`. A pin with room around it
 * keeps its place. Pins that crowd each other fan out around their middle, and a needle leads to the right place.
 */
export const fanOut = (points: readonly Point[], gap: number): Point[] =>
  spread(
    points,
    (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < gap - 1e-9,
    (group) => ring(group, gap),
  )
