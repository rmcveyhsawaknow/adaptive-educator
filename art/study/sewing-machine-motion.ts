// A sewing machine that makes a lockstitch, with a hook that turns below the cloth. No three.js. Lengths in meters.
// The parts, steps and texts are in content/models/sewing-machine.json. The needle goes up and down along y at x = 0,
// z = 0. The arm runs back along -z. The cloth moves along -x. One cycle makes one stitch.

const { PI, cos, sin, sqrt } = Math

/** The top of the cloth plate. */
export const TOP = 0.078
/** The upper shaft, its crank, and the link down to the needle bar. */
export const SHAFT = { y: TOP + 0.148, crank: 0.017, link: 0.036 } as const
/** From the upper end of the needle bar to the eye, and from the eye to the tip. */
export const NEEDLE = { bar: 0.1145, tip: 0.003 } as const
/** The hook below the plate, and the bobbin that stands still inside it. */
export const HOOK = { y: TOP - 0.035, r: 0.0185, inner: 0.0152, bobbin: 0.0132 } as const
/** Along z: the ring of the hook turns behind the needle, and the loop runs before and behind the bobbin. */
export const RING = { front: -0.0016, back: -0.0056 } as const
export const [BEFORE, BEHIND] = [0.0016, -0.0067]
export const NEEDLE_R = 0.0011
export const STITCH = 0.005

/** The upper shaft stands at the top of its way at 0. A cycle begins just after the cloth has moved. */
const START = 0.12
export const shaftAt = (phase: number) => 2 * PI * (phase + START)
/** The hook turns twice for each stitch. Its point is at the top, behind the needle, when it catches the loop. */
export const CATCH = 0.56 - START
export const hookAt = (phase: number) => 4 * PI * (phase - CATCH)

/** The pin of the crank, and the upper end of the needle bar. */
export const pinAt = (phase: number) =>
  [SHAFT.crank * sin(shaftAt(phase)), SHAFT.y + SHAFT.crank * cos(shaftAt(phase))] as const
export const barAt = (phase: number) => {
  const [x, y] = pinAt(phase)
  return y - sqrt(SHAFT.link ** 2 - x ** 2)
}
export const eyeAt = (phase: number) => barAt(phase) - NEEDLE.bar

const ease = (t: number) => {
  const s = Math.min(Math.max(t, 0), 1)
  return s * s * (3 - 2 * s)
}
const span = (phase: number, from: number, to: number) => ease((phase - from) / (to - from))

/** The loop is drawn around the bobbin by the hook, and then pulled up by the take-up lever. */
export const [ROUND, TIGHT] = [CATCH + 0.25, 0.79]
export const loopAt = (phase: number): readonly [number, number] | null => {
  if (phase < CATCH || phase > TIGHT) return null
  const wide = HOOK.r + 0.0006
  const round = (turn: number) => [wide * sin(turn), HOOK.y + wide * cos(turn)] as const
  if (phase <= ROUND) return round(hookAt(phase))
  // It slips off the hook at the bottom, and goes up on the other side
  const t = (phase - ROUND) / (TIGHT - ROUND)
  const [x, y] = round(PI + 1.9 * Math.min(t * 1.6, 1))
  const up = ease((t - 0.45) / 0.55)
  return [x * (1 - up), y + (TOP - y) * up]
}

/** The eye of the take-up lever: down while the loop needs thread, then quickly up. */
export const LEVER = { low: TOP + 0.098, high: TOP + 0.168 } as const
export const leverAt = (phase: number) => {
  const down = span(phase, 0.02, ROUND - 0.03) - span(phase, ROUND, TIGHT + 0.03)
  return LEVER.high - (LEVER.high - LEVER.low) * down
}

/** How far the tips of the teeth stand above the top of the plate before anything moves them. */
export const TOOTH = 0.0017
/** The feed dog pushes while the needle is out of the cloth, then sinks and goes back below the plate. */
export const [PUSH, STAY] = [0.81, 0.96]
export const clothAt = (phase: number) => -STITCH * span(phase, PUSH, STAY)
export const dogAt = (phase: number) => {
  const up = span(phase, PUSH - 0.03, PUSH - 0.005) - span(phase, STAY + 0.005, STAY + 0.03)
  const back = span(phase, 0.1, 0.4)
  const x = phase < PUSH ? -STITCH / 2 + STITCH * back : STITCH / 2 + clothAt(phase)
  return [x, -0.0041 + 0.0028 * up] as const
}
