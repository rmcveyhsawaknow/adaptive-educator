// A dynamic microphone and a digital oscilloscope. No three.js. Lengths in meters.
// The parts, steps and texts are in content/models/sound-scope.json. In one cycle, the sound makes the diaphragm swing
// a few times, and the screen fills with measured points and then with a line.

const { cos, floor, PI, sin } = Math

/** How often the diaphragm swings there and back in one cycle of the model */
export const SWINGS = 12
/** How far it moves to each side. In a real microphone, this is far too small to see. */
export const REACH = 0.0012
/** Sound comes from the left, which is -x. Its pressure pushes the diaphragm to the right. */
export const diaphragmAt = (phase: number) => REACH * sin(2 * PI * SWINGS * phase)
/** The voltage goes with the speed of the coil, as a share of the highest one. */
export const voltageAt = (phase: number) => cos(2 * PI * SWINGS * phase)

/** From one crest of the sound to the next, and how far the crests have come */
export const CREST = 0.024
export const crestsAt = (phase: number) => CREST * ((SWINGS * phase) % 1)

/** The points on the screen, in groups that appear one after another */
export const [GROUPS, EACH] = [4, 8]
const [FIRST, LAST] = [0.52, 0.82]
export const groupsAt = (phase: number) =>
  phase < FIRST ? 0 : Math.min(GROUPS, 1 + floor(((phase - FIRST) / (LAST - FIRST)) * GROUPS))
export const isDrawn = (phase: number) => phase >= 0.88
/** Height of the trace at a place from 0 to 1 across the screen, as a share of the largest */
export const traceAt = (across: number) => sin(2 * PI * 2.5 * across)

/** The highest frequency that still shows right is half the number of measurements in a second. Both in kHz */
export const highest = (rate: number) => rate / 2

/** The microphone: its axis, and places along it */
export const AXIS = 0.11
export const DIAPHRAGM = -0.16
export const COIL = { from: -0.1599, to: -0.1475, inner: 0.0082, outer: 0.0092 }
export const MAGNET = { pole: 0.0072, inner: 0.0102, outer: 0.0162, front: -0.1555, back: -0.135 }
