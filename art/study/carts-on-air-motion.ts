// Two carts of the same mass that meet on an air track. No three.js. Lengths in meters, in the model.
// The parts, steps and texts are in content/models/carts-on-air.json.

const { cos, max, min, PI, sin } = Math
const smooth = (t: number) => t * t * (3 - 2 * t)
const between = (phase: number, from: number, to: number) => min(max((phase - from) / (to - from), 0), 1)

/** The middles of the red cart at the start and of the blue cart before they meet */
export const START = { red: -0.128, blue: 0.03 }
/** The blue cart is caught here. */
export const END = 0.122
/** Half of a cart, and how far a loose spring stands out from it */
export const CART = { half: 0.025, spring: 0.008 }
export const FLAG = 0.02
export const GATES = { red: -0.078, blue: 0.092 }
/** The springs give in by this much altogether when the carts meet. */
export const SQUEEZE = 0.01
/** The spring at the back of the red cart is pressed by this much before it leaves. */
export const LAUNCH = 0.005
/** How far the red cart goes in a whole cycle at its full speed */
export const SPEED = 0.34

const leaves = 0.16
/** The end of the push, when the spring is loose */
const loose = leaves + (LAUNCH * PI) / 2 / SPEED
/** The middles of the carts are this far apart when their springs touch. */
export const TOUCH = 2 * (CART.half + CART.spring)
const meets = loose + (START.blue - TOUCH - (START.red + LAUNCH)) / SPEED
/** For two equal masses and a spring, the time of the contact */
const parts = meets + (SQUEEZE * PI) / SPEED
const BRAKE = 0.012
const brakes = parts + (END - BRAKE - (START.blue + (SPEED * (parts - meets)) / 2)) / SPEED
const stands = brakes + (2 * BRAKE) / SPEED
export const TIMES = { leaves, loose, meets, parts, brakes, stands, back: 0.92, home: 0.99 }

/** How far the springs between the carts are pressed together */
export const squeezeAt = (phase: number) =>
  phase > meets && phase < parts ? SQUEEZE * sin((PI * (phase - meets)) / (parts - meets)) : 0

export function redAt(phase: number) {
  if (phase < leaves) return START.red
  if (phase < loose) return START.red + LAUNCH * (1 - cos((phase - leaves) * (SPEED / LAUNCH)))
  const touch = START.blue - TOUCH
  if (phase < meets) return touch - SPEED * (meets - phase)
  const rests = touch + (SPEED * (parts - meets)) / 2
  if (phase < parts) return touch + (SPEED * (phase - meets)) / 2 + squeezeAt(phase) / 2
  return rests + (START.red - rests) * smooth(between(phase, TIMES.back, TIMES.home))
}
export function blueAt(phase: number) {
  if (phase < meets) return START.blue
  if (phase < parts) return START.blue + (SPEED * (phase - meets)) / 2 - squeezeAt(phase) / 2
  const free = START.blue + (SPEED * (parts - meets)) / 2
  if (phase < brakes) return free + SPEED * (phase - parts)
  const t = between(phase, brakes, stands)
  const caught = END - BRAKE + BRAKE * (2 * t - t * t)
  return caught + (START.blue - END) * smooth(between(phase, TIMES.back, TIMES.home))
}
/** How far the spring at the back of the red cart is pressed */
export const backSpringAt = (phase: number) => max(0, LAUNCH - (redAt(phase) - START.red))
/** The light of a gate is broken while a flag is in it. */
export const isBroken = (phase: number, gate: number) =>
  [redAt(phase), blueAt(phase)].some((x) => Math.abs(x - gate) < FLAG / 2)

/** The red cart has 200 g. Speed in cm/s, momentum in g·m/s */
export const momentum = (speed: number) => (200 * speed) / 100
