// The forces in a roof truss as they come on one after the other. Forces are in kilonewtons, and the truss is 8 meters
// wide and 3 meters high, so half of it is a triangle with sides of 3, 4 and 5. No three.js here, so that the tests can
// read it.

/** From 0 to 1 between two moments, soft at both ends. */
const smooth = (x: number, from: number, to: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** The roof on the peak, and the crate in the middle of the tie beam. */
export const ROOF = 12
export const CRATE = 6
export const FRAMES = 100
/** The crate is there at once, and at the end the truss is empty again. */
export const JUMPS = [0.68, 0.98] as const

/** The forces in balance, for a load on the peak and one that hangs from the middle. */
export function balance(peak: number, middle: number) {
  const all = peak + middle
  return { rafter: (all / 2) * (5 / 3), tie: (all / 2) * (4 / 3), post: middle, wall: all / 2 }
}

export function forcesAt(phase: number) {
  const cycle = phase - Math.floor(phase)
  const now = cycle >= JUMPS[1] ? 0 : cycle
  const crate = now >= JUMPS[0]
  const before = balance(ROOF, 0)
  const after = balance(ROOF, CRATE)
  const more = smooth(now, 0.74, 0.8)
  const grow = (key: 'rafter' | 'tie' | 'wall', from: number) =>
    smooth(now, from, from + 0.08) * before[key] + more * (after[key] - before[key])
  return {
    crate,
    roof: ROOF * smooth(now, 0.08, 0.15),
    rafter: grow('rafter', 0.22),
    tie: grow('tie', 0.38),
    wall: grow('wall', 0.52),
    post: smooth(now, 0.7, 0.76) * after.post,
  }
}
