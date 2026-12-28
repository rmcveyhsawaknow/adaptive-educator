// A steel sample in a tensile test: what stretches, how thin it gets, and when it breaks. The numbers of the curve are
// the same as in the load frame of the test hall. No three.js here, so that the tests can read it.

/** From 0 to 1 between two moments, soft at both ends. */
const smooth = (x: number, from: number, to: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

export const FRAMES = 100
/** When the sample breaks, and when a new one is there. */
export const JUMPS = [0.86, 0.98] as const
/** The gauges come off before the sample breaks. */
export const OFF = 0.62

/** Strain in percent: where the neck begins, and where the steel breaks. */
export const NECKS_AT = 20
export const BREAKS_AT = 28

/** Stress in megapascals at a strain in percent, by the first area. */
export function stressAt(strain: number): number {
  const elastic = 2000 * strain
  if (elastic <= 250) return elastic
  if (strain <= 2) return 250
  if (strain <= NECKS_AT) return 400 - 150 * ((NECKS_AT - strain) / 18) ** 2
  return 400 - 80 * ((strain - NECKS_AT) / 8) ** 2
}

export function test(phase: number) {
  const cycle = phase - Math.floor(phase)
  const now = cycle >= JUMPS[1] ? 0 : cycle
  const broken = now >= JUMPS[0]
  // Slowly while it is springy, then faster
  const strain =
    0.12 * smooth(now, 0.1, 0.24) +
    1.88 * smooth(now, 0.27, 0.4) +
    (NECKS_AT - 2) * smooth(now, 0.42, 0.6) +
    (BREAKS_AT - NECKS_AT) * smooth(now, 0.64, 0.84)
  return {
    strain,
    broken,
    stress: broken ? 0 : stressAt(strain),
    /** How much of the even stretching is done, from 0 to 1. */
    even: Math.min(strain, NECKS_AT) / NECKS_AT,
    /** How far the neck has come, from 0 to 1. */
    neck: Math.max(strain - NECKS_AT, 0) / (BREAKS_AT - NECKS_AT),
    gauges: now < OFF,
    /** After the break, the upper piece goes up with the crosshead. In percent of the gauge length. */
    apart: broken ? 3 + 9 * smooth(now, JUMPS[0], 0.93) : 0,
  }
}
