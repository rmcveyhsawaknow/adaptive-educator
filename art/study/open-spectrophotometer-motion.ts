// The way of the light through a spectrophotometer. No three.js. Lengths in meters. The parts, steps and texts are in
// content/models/open-spectrophotometer.json. The light runs in one upright plane, seen from the front.

export type Place = readonly [number, number]
const { PI, asin, cos, sin } = Math

/** Where the light starts, meets the grating, is let through, is turned, and is counted. */
export const LAMP: Place = [-0.135, -0.055]
export const GRATING: Place = [-0.01, -0.055]
/** The grating looks this way, in radians from +x. */
export const FACING = (130 * PI) / 180
/** One line of the grating in nanometers. It sends light of 505 nanometers up at 60 degrees. */
const COMING = PI - FACING
export const LINE = 505 / (sin(FACING - PI / 3) - sin(COMING))
/** The way of one color after the grating, in radians from +x, from the grating equation in the first order. */
export const wayOf = (nanometers: number) => FACING - asin(sin(COMING) + nanometers / LINE)

/** The colors that are drawn, in nanometers. The slit lets only the chosen one through. */
export const COLORS = [410, 460, 505, 580, 650] as const
export const CHOSEN = 505
const along = (nanometers: number, far: number): Place => [
  GRATING[0] + far * cos(wayOf(nanometers)),
  GRATING[1] + far * sin(wayOf(nanometers)),
]
/** How far the plate with the second slit is from the grating, and the mirror behind it. */
export const TO_PLATE = 0.075
export const PLATE = along(CHOSEN, TO_PLATE)
/** Where a color that is not chosen ends, on the plate. */
export const stopOf = (nanometers: number) =>
  along(nanometers, (TO_PLATE - 0.0015) / cos(wayOf(nanometers) - wayOf(CHOSEN)))
export const MIRROR = along(CHOSEN, 0.11)
export const CUVETTE: Place = [0.095, MIRROR[1]]
export const DETECTOR: Place = [0.138, MIRROR[1]]

/** Dots of the chosen color, and which of them the dye takes. Two of five get through: an absorbance of 0.4. */
export const DOTS = 5
export const TAKEN: readonly number[] = [1, 3, 4]
const GAP = 0.014

interface Stop {
  at: number
  place: Place
}
/** Where something is on its way, or nothing before it starts and after it has arrived. */
const go = (phase: number, stops: readonly Stop[]): Place | undefined => {
  if (phase < stops[0]!.at || phase > stops.at(-1)!.at) return undefined
  const next = Math.max(
    stops.findIndex((stop) => stop.at >= phase),
    1,
  )
  const [a, b] = [stops[next - 1]!, stops[next]!]
  const share = (phase - a.at) / (b.at - a.at)
  return [a.place[0] + share * (b.place[0] - a.place[0]), a.place[1] + share * (b.place[1] - a.place[1])]
}

/** A dot of white light, from the lamp to the grating. */
export const whiteAt = (dot: number, phase: number) =>
  go(phase - dot * GAP, [
    { at: 0.03, place: LAMP },
    { at: 0.24, place: GRATING },
  ])

/** A dot of a color that is not chosen. It ends at the plate. */
export const colorAt = (nanometers: number, phase: number) =>
  go(phase, [
    { at: 0.24, place: GRATING },
    { at: 0.4, place: stopOf(nanometers) },
  ])

/** A dot of the chosen color. Some end inside the liquid. */
export const chosenAt = (dot: number, phase: number) => {
  const taken = TAKEN.indexOf(dot)
  return go(phase - dot * GAP, [
    { at: 0.24, place: GRATING },
    { at: 0.47, place: MIRROR },
    { at: 0.58, place: [CUVETTE[0] - 0.006, CUVETTE[1]] },
    ...(taken >= 0
      ? [{ at: 0.6 + 0.02 * taken, place: [CUVETTE[0] - 0.003 + 0.003 * taken, CUVETTE[1]] as Place }]
      : [{ at: 0.8, place: DETECTOR }]),
  ])
}
