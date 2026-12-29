// A grating spectrometer with a hydrogen lamp. No three.js. Lengths in meters, angles in degrees.
// The parts, steps and texts are in content/models/line-spectrometer.json. In one cycle, the telescope swings from the
// light that goes straight on to the blue-green line, then to the red one, and back.

const { asin, PI, sin } = Math

/** From one line of the grating to the next: 1,200 lines in each millimeter, in nm */
export const GAP = 1e6 / 1200
/** The four lines of hydrogen that can be seen, in nm in air */
export const LINES = [410.2, 434, 486.1, 656.3] as const
/** The angle of the first set of lines */
export const angleOf = (nm: number) => (asin(nm / GAP) * 180) / PI

/** Slow at both ends */
const ease = (phase: number, from: number, to: number) => {
  const t = Math.min(1, Math.max(0, (phase - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
const [TEAL, RED] = [angleOf(486.1), angleOf(656.3)]
export const telescopeAt = (phase: number) =>
  TEAL * ease(phase, 0.25, 0.42) + (RED - TEAL) * ease(phase, 0.55, 0.68) - RED * ease(phase, 0.84, 0.99)

/** How far a line may be from the middle of the telescope and still be seen in it here */
export const FIELD = 0.8
/** The light in the telescope: a wavelength, `all` straight on, or nothing */
export const seenAt = (phase: number) => {
  const angle = telescopeAt(phase)
  if (angle < FIELD) return 'all'
  return LINES.find((nm) => Math.abs(angleOf(nm) - angle) < FIELD)
}

/** Wavelength in nm from the sine of the angle in thousandths */
export const wavelength = (sine: number) => (GAP * sine) / 1000
export const sineOf = (angle: number) => sin((angle * PI) / 180)

/** Height of the light, and distances from the grating along the way */
export const HIGH = 0.13
export const LAMP = -0.2
export const SLIT = -0.168
export const COLLIMATOR = -0.05
export const OBJECTIVE = 0.084
export const CROSS = 0.17
export const EYEPIECE = 0.196
