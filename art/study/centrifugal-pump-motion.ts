// How water moves through a centrifugal pump. No three.js. Lengths in millimeters, angles in radians. The shaft lies
// along z, and the water comes from the front, along the shaft. Seen from the front, the impeller turns to the left
// (counterclockwise). The texts are in content/models/centrifugal-pump.json.

const { PI, min, max, cos, sin, hypot, log } = Math
export const FRAMES = 240
/** Turns of the impeller in one cycle */
export const TURNS = 12
export const VANES = 5
/** Radius of the eye, of the rim, and where the vanes begin */
export const WHEEL = { eye: 42, vane: 36, rim: 90 }
/** The spiral room around the wheel: it starts at the tongue, and gets wider on the way round to the outlet */
export const ROOM = { from: (35 * PI) / 180, start: 97, end: 135 }
export const OUTLET = { left: 85, right: 135, top: 190 }
export const INLET = 112

const TURN = 2 * PI
export const roomAt = (angle: number) =>
  ROOM.start + ((ROOM.end - ROOM.start) * (angle - ROOM.from)) / (TURN - ROOM.from)
export const wheelAt = (phase: number) => TURNS * TURN * phase

/** How far a vane bends back between its inner end and a radius. It leans away from the turning. */
const BEND = 1.9
export const bendAt = (radius: number) => (-BEND * log(radius / WHEEL.vane)) / log(WHEEL.rim / WHEEL.vane)

// --- The way of one drop ---
export const DROPS = 12
/** Each drop comes by this many times in a cycle. */
const ROUNDS = 2
/** How long the drop is in the inlet and in the wheel, as parts of a cycle */
const TIME = { inlet: 0.06, wheel: 0.045 }
/** Speed in the spiral room and in the outlet, in mm for one cycle */
const SPEED = { room: 2300, outlet: 1900 }
const mix = (a: number, b: number, t: number) => a + (b - a) * t

export interface Drop {
  at: [x: number, y: number, z: number]
  /** Distance from the shaft */
  radius: number
  where: 'inlet' | 'wheel' | 'room' | 'outlet'
}
export function dropAt(i: number, phase: number): Drop | undefined {
  const start = i / DROPS / ROUNDS
  const time = (((((phase - start) * ROUNDS) % 1) + 1) % 1) / ROUNDS
  const entered = (((phase - time + TIME.inlet) % 1) + 1) % 1
  // It leaves the wheel somewhere on the far side of the tongue, in the middle between two vanes.
  const gap = TURN / VANES
  const out = TIME.wheel * TURNS * TURN - BEND
  const wish = PI * (0.62 + (0.75 * ((i * 5) % DROPS)) / DROPS) - out
  const channel = wheelAt(entered) + gap / 2
  const angle0 = channel + Math.round((wish - channel) / gap) * gap
  if (time < TIME.inlet) {
    const t = time / TIME.inlet
    const radius = mix(26, WHEEL.vane, max(0, t * 2 - 1))
    return {
      at: [radius * cos(angle0), radius * sin(angle0), mix(INLET, 0, min(1, t * 1.15))],
      radius,
      where: 'inlet',
    }
  }
  const inWheel = time - TIME.inlet
  if (inWheel < TIME.wheel) {
    const radius = mix(WHEEL.vane, WHEEL.rim, inWheel / TIME.wheel)
    const angle = angle0 + TURNS * TURN * inWheel + bendAt(radius)
    return { at: [radius * cos(angle), radius * sin(angle), 0], radius, where: 'wheel' }
  }
  const left = angle0 + out
  let way = (inWheel - TIME.wheel) * SPEED.room
  const all = (TURN - left) * 110
  if (way < all) {
    const angle = left + way / 110
    const radius = mix(WHEEL.rim, (WHEEL.rim + roomAt(angle)) / 2 + 2, min(1, way / 60))
    return { at: [radius * cos(angle), radius * sin(angle), 0], radius, where: 'room' }
  }
  way = ((way - all) / SPEED.room) * SPEED.outlet
  if (way > OUTLET.top + 24) return undefined
  const x = mix((WHEEL.rim + ROOM.end) / 2 + 2, (OUTLET.left + OUTLET.right) / 2 + 3, min(1, way / 60))
  return { at: [x, way, 0], radius: hypot(x, way), where: 'outlet' }
}

/** When the arrows of the leak are shown, and when the bubbles are */
export const LEAK = [0.65, 0.765] as const
export const BUBBLES = [0.8, 0.95] as const
export const leaksAt = (phase: number) => phase >= LEAK[0] && phase < LEAK[1]
/** The bubbles come at the inner ends of the vanes, move outward and are gone. From 0 to 1, or undefined. */
export function bubblesAt(phase: number): number | undefined {
  if (phase < BUBBLES[0] || phase >= BUBBLES[1]) return undefined
  return (((phase - BUBBLES[0]) / (BUBBLES[1] - BUBBLES[0])) * 4) % 1
}
