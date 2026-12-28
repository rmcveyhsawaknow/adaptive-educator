// Water that flows through a venturi meter: first at rest, then slowly, then twice as fast. The pipe is 50 mm wide and
// the throat 25 mm. No three.js here, so that the tests can read it.

/** From 0 to 1 between two moments, soft at both ends. */
const smooth = (x: number, from: number, to: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

export const FRAMES = 100
/** Sizes in millimeters. The middle of the throat is at 0, and the water runs toward larger numbers. */
export const SHAPE = {
  pipe: 25,
  throat: 12.5,
  start: -156,
  narrow: -88,
  neck: -20,
  wide: 20,
  full: 115,
  end: 181,
}
/** Where the pressure is taken. */
export const TAPS = { inlet: -113, throat: 0, outlet: 146 }
/** Speed in the pipe in meters each second. */
export const SLOW = 0.25
export const FAST = 0.5
/** How high the water would stand in each tube with no flow, in millimeters above the middle of the pipe. */
export const STILL = 262
/** The part of the pressure difference that does not come back. */
export const LOST = 0.1

/** The inside radius at a place along the pipe. */
export function radiusAt(x: number): number {
  const { pipe, throat, narrow, neck, wide, full } = SHAPE
  if (x <= narrow || x >= full) return pipe
  if (x < neck) return pipe + ((throat - pipe) * (x - narrow)) / (neck - narrow)
  if (x <= wide) return throat
  return throat + ((pipe - throat) * (x - wide)) / (full - wide)
}

/** Speed in the pipe at a moment. */
export const speedAt = (phase: number) => {
  const now = phase - Math.floor(phase)
  return (
    SLOW * smooth(now, 0.12, 0.22) + (FAST - SLOW) * smooth(now, 0.62, 0.72) - FAST * smooth(now, 0.9, 0.99)
  )
}
/** Speed at another place, because the same water passes everywhere. */
export const speedIn = (x: number, speed: number) => speed * (SHAPE.pipe / radiusAt(x)) ** 2

/** How high the water stands in the tubes, by Bernoulli's equation and with a small loss behind the throat. */
export function levels(speed: number) {
  const drop = (v: number) => (1000 * v ** 2) / (2 * 9.81)
  const inlet = STILL - drop(speed)
  const throat = STILL - drop(speedIn(0, speed))
  return { inlet, throat, outlet: inlet - LOST * (inlet - throat) }
}

// --- Slices of water. Each has the same volume ---

export const SLICES = 9
const STEPS = 600
const long = SHAPE.end - SHAPE.start
/** The volume from the start to each place, as a share of all. */
const volume = [0]
for (let i = 1; i <= STEPS; i++)
  volume.push(volume[i - 1]! + radiusAt(SHAPE.start + (long * (i - 0.5)) / STEPS) ** 2)
const whole = volume[STEPS]!
/** The place that a share of the volume reaches. */
export function placeOf(share: number): number {
  const wanted = Math.min(Math.max(share, 0), 1) * whole
  let i = volume.findIndex((one) => one >= wanted)
  if (i < 1) i = 1
  const part = (wanted - volume[i - 1]!) / (volume[i]! - volume[i - 1]!)
  return SHAPE.start + (long * (i - 1 + part)) / STEPS
}
/** How far the water has come at a moment, as a share of the volume. In one cycle it goes through once. */
const way = [0]
for (let i = 1; i <= 1000; i++) way.push(way[i - 1]! + speedAt((i - 0.5) / 1000))
export const progress = (phase: number) => {
  const at = (phase - Math.floor(phase)) * 1000
  const i = Math.min(Math.floor(at), 999)
  return (way[i]! + (way[i + 1]! - way[i]!) * (at - i)) / way[1000]!
}
/** The share of the volume that one slice holds. */
const THICK = 0.03
/** Where a slice begins and ends, or null while it goes from the end back to the start. */
export function sliceAt(index: number, phase: number): { from: number; to: number } | null {
  const share = ((index + 0.5) / SLICES + progress(phase)) % 1
  // Two frames of the fastest flow must lie in the hidden part
  if (share < 0.03 || share > 0.97 - THICK) return null
  return { from: placeOf(share), to: placeOf(share + THICK) }
}
