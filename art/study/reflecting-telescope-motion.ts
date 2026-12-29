// A reflecting telescope of the kind that Newton built, on a wooden mount. No three.js. Lengths in meters. The parts,
// steps and texts are in content/models/reflecting-telescope.json. In the telescope, y runs along the tube, from the
// main mirror to the open end, and x points to the eyepiece. Then all of it is tilted and set on its mount.
import { straight, type Spot, type Way } from './flow.ts'

const { PI, cos, sin, tan } = Math

/** The middle of the main mirror's face, and how far from it light from a star comes together. */
export const FACE = 0.02
export const FOCAL = 0.4
/** The radius of the main mirror, and of the tube around it. */
export const MIRROR = 0.05
export const TUBE = 0.06
export const END = 0.47
/** Where the small mirror turns the light, and where the image is then, beside the tube. */
export const SMALL = 0.34
export const IMAGE = FACE + FOCAL - SMALL
/** The first lens of the eyepiece, as far behind the image as its own focal length. */
export const EYE = 0.02
export const LENS = IMAGE + EYE

/** The telescope turns around this place on its tube. It stands this high above the ground, and looks up this much. */
export const PIVOT = 0.17
export const HIGH = 0.225
export const TILT = (50 * PI) / 180
/** The turn that takes the upright tube to its place. */
export const TURN = PI / 2 - TILT

/** From the telescope's own places to those of the room. */
export const placed = ([x, y]: Spot): Spot => [
  x * cos(TURN) - (y - PIVOT) * sin(TURN),
  x * sin(TURN) + (y - PIVOT) * cos(TURN) + HIGH,
]

/** How far the face of the main mirror rises toward its rim. A parabola sends all rays to one point. */
export const rise = (x: number) => (x * x) / (4 * FOCAL)
/** Where a ray meets the main mirror. */
export const onMirror = (x: number): Spot => [x, FACE + rise(x)]
/** Where the same ray then meets the small mirror, which leans by 45 degrees: x = y − SMALL. */
export const onSmall = (x: number): Spot => {
  const [, y0] = onMirror(x)
  const slope = -x / (FACE + FOCAL - y0)
  const y = (x - slope * y0 + SMALL) / (1 - slope)
  return [y - SMALL, y]
}
/** Where it meets the lens. It has gone through the image, so it is on the other side now. */
export const onLens = (x: number): Spot => {
  const [sx, sy] = onSmall(x)
  const slope = (SMALL - sy) / (IMAGE - sx)
  return [LENS, sy + slope * (LENS - sx)]
}

export const RAYS = [-0.044, -0.024, 0.024, 0.044] as const
const OUTER = [-0.044, 0.044] as const
const way = (from: Spot, to: Spot, heads: number): Way => straight(placed(from), placed(to), heads, 0)

export const WAYS: Record<string, readonly Way[]> = {
  starlight: RAYS.map((x) => way([x, 0.62], onMirror(x), 5)),
  'gathered-light': RAYS.map((x) => way(onMirror(x), onSmall(x), 3)),
  'turned-light': OUTER.map((x) => way(onSmall(x), onLens(x), 2)),
  'light-to-the-eye': OUTER.map((x) => way(onLens(x), [0.175, onLens(x)[1]], 2)),
}

/** How many times larger things look, for two focal lengths in millimeters. */
export const larger = (main: number, eyepiece: number) => main / eyepiece
/** The angle of the light cone at the image. */
export const cone = 2 * Math.atan(tan(MIRROR / FOCAL))
