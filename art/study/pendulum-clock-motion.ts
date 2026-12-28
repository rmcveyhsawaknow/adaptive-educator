// The works of a pendulum clock for one minute. No three.js. Angles in radians, clockwise is negative. The parts,
// steps and texts are in content/models/pendulum-clock.json. The cycle is one minute long.

const { PI, cos, floor, min } = Math

export const SECONDS = 60
/** How far the pendulum goes to each side. */
export const SWING = (5 * PI) / 180
/** Teeth of the wheels. Each pinion has 8. */
export const TEETH = { escape: 30, middle: 60, minute: 64, great: 96, pinion: 8 } as const

/** The pendulum goes from one side to the other in one second. */
export const swingAt = (phase: number) => SWING * cos(PI * phase * SECONDS)
/** How often the clock has ticked. It ticks each time when the pendulum is in the middle. */
export const ticksAt = (phase: number) => {
  const time = phase * SECONDS + 0.5
  const whole = floor(time + 1e-9)
  // It takes an eighth of a second to go on
  return whole === 0 ? 0 : whole - 1 + min((time - whole) * 8 + 1e-9, 1)
}
/** At the end of the minute, the slow wheels go back for a new start. */
const back = (phase: number) => (phase > 0.9999 ? 0 : 1)

/** The wheel at the anchor goes on by half a tooth with each tick, so it turns once in a minute. */
export const escapeAt = (phase: number) => (-2 * PI * ticksAt(phase)) / SECONDS
export const middleAt = (phase: number) => (-escapeAt(phase) * back(phase) * TEETH.pinion) / TEETH.middle
export const minuteAt = (phase: number) => (-middleAt(phase) * TEETH.pinion) / TEETH.minute
export const hourAt = (phase: number) => minuteAt(phase) / 12
export const greatAt = (phase: number) => (-minuteAt(phase) * TEETH.pinion) / TEETH.great
