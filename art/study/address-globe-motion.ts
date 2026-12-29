// A globe that shows how two angles make an address on Earth. No three.js. Lengths in meters. The parts, steps and texts
// are in content/models/address-globe.json. North is up, and east is on the right for someone
// who looks at the front.
const { PI, cos, sin, min, max } = Math

const between = (value: number, from: number, to: number) => {
  const t = min(max((value - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** The place: Baku in Azerbaijan, rounded to full degrees. */
export const PLACE = { latitude: 40, longitude: 50 } as const
/** The longitude at the right end of the cut. The slices stand in front of the cut, turned to the learner. */
export const FACE = 80
/** Each slice in the globe is this many degrees wide. */
export const SLICE = 10
export const NORTH = PLACE.latitude / SLICE
export const EAST = PLACE.longitude / SLICE

export const R = 0.09
/** The middle of the globe above the table. */
export const MIDDLE = 0.128

/** A point at a latitude and longitude, seen from the middle of the globe. */
export const point = (latitude: number, longitude: number, radius = R) => {
  const [up, turn] = [(latitude * PI) / 180, ((FACE - longitude) * PI) / 180]
  return [radius * cos(up) * cos(turn), radius * sin(up), radius * cos(up) * sin(turn)] as const
}

/** Everything that was added goes away before the cycle starts over. */
const stays = (phase: number) => 1 - between(phase, 0.94, 0.985)
const inTurn = (from: number, to: number, count: number) => (i: number, phase: number) => {
  const each = (to - from) / count
  return between(phase, from + i * each, from + (i + 1) * each) * stays(phase)
}
/** How large each slice is, from 0 to 1. They come one after the other. */
export const northAt = inTurn(0.1, 0.29, NORTH)
export const eastAt = inTurn(0.53, 0.68, EAST)
export const ringAt = (phase: number) => between(phase, 0.37, 0.44) * stays(phase)
export const lineAt = (phase: number) => between(phase, 0.66, 0.71) * stays(phase)
export const pinAt = (phase: number) => between(phase, 0.78, 0.83) * stays(phase)
