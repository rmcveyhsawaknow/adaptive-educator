// How helium-3 and a microwave pulse move in the refrigerator of a quantum computer. Lengths in meters. No three.js.
// The parts, steps and texts are in content/models/quantum-refrigerator.json.

export interface Point {
  x: number
  y: number
  z: number
}

/** The top face, the thickness and the radius of each plate, from the warmest to the coldest. */
export const PLATES = {
  top: { y: 0.244, thick: 0.008, radius: 0.079 },
  fifty: { y: 0.204, thick: 0.004, radius: 0.067 },
  four: { y: 0.164, thick: 0.004, radius: 0.059 },
  still: { y: 0.119, thick: 0.004, radius: 0.051 },
  cold: { y: 0.086, thick: 0.004, radius: 0.044 },
  mixing: { y: 0.0495, thick: 0.004, radius: 0.044 },
} as const

/** The pot of the still and that of the mixing chamber. The two liquids meet at `border`. */
export const POT = { radius: 0.022, bottom: PLATES.still.y, top: 0.135 }
export const CHAMBER = { radius: 0.022, bottom: PLATES.mixing.y, top: 0.0645, border: 0.0572 }

/** The thin pipes of helium-3 run in front of the copper blocks: down on the left, up on the right. */
export const PIPES = { x: 0.013, z: 0.0143, radius: 0.0018 }
/** The wide pipe from the still to the pumps. */
export const PUMP = { radius: 0.0068, top: 0.262 }

const front = PIPES.z + 0.003
const window = CHAMBER.radius + 0.001

/** The way of helium-3, from the pipe at the top, through the mixing chamber and back to the pumps. */
export const HELIUM: readonly Point[] = [
  { x: -PIPES.x, y: 0.258, z: front },
  { x: -PIPES.x, y: CHAMBER.top + 0.002, z: front },
  { x: -PIPES.x, y: 0.0608, z: window },
  { x: 0, y: 0.0608, z: window },
  { x: 0, y: 0.0533, z: window },
  { x: PIPES.x, y: 0.0533, z: window },
  { x: PIPES.x, y: CHAMBER.top + 0.002, z: front },
  { x: PIPES.x, y: POT.top + 0.001, z: front },
  { x: 0, y: POT.top + 0.006, z: PUMP.radius + 0.002 },
  { x: 0, y: PUMP.top, z: PUMP.radius + 0.002 },
]

/** The wires, by where they come down. The first one carries the pulse. */
export const LINES: readonly { x: number; z: number }[] = [
  { x: 0.03, z: 0.01 },
  { x: 0.0365, z: -0.001 },
  { x: 0.035, z: -0.013 },
  { x: 0.028, z: -0.0235 },
]
export const ANSWER = { x: -0.03, z: 0.022 }
export const WIRE = { top: 0.256, radius: 0.0012 }
/** The holder of the chip hangs under the lowest plate. The chip is on its front. */
export const CHIP = { y: 0.026, half: 0.0085, z: 0.0035, holder: { x: 0.013, from: 0.012, to: 0.0455 } }
/** Attenuators sit under these plates. */
export const DAMPERS = [PLATES.four, PLATES.cold, PLATES.mixing].map(({ y, thick }) => y - thick - 0.0056)
export const AMPLIFIER = PLATES.four.y + 0.006

export const plug = (i: number) => ({ x: CHIP.holder.x, y: 0.034 - i * 0.0055, z: 0.0008 })
const bend = (x: number, z: number, i: number, side: 1 | -1): Point[] => {
  const end = plug(i)
  return [
    { x, y: 0.03 - i * 0.004, z },
    { x: side * (end.x + 0.006), y: end.y - 0.001, z: z * 0.4 },
    { x: side * end.x, y: end.y, z: end.z },
  ]
}
export const wire = (i: number): Point[] => {
  const { x, z } = LINES[i]!
  return [{ x, y: WIRE.top, z }, ...bend(x, z, i, 1)]
}
export const answerWire = (): Point[] => [{ ...ANSWER, y: WIRE.top }, ...bend(ANSWER.x, ANSWER.z, 0, -1)]

const between = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => Math.min(Math.max(t, 0), 1)

/** The place at a share of the length of a way. */
export function along(way: readonly Point[], share: number): Point {
  const lengths = way
    .slice(1)
    .map((to, i) => Math.hypot(to.x - way[i]!.x, to.y - way[i]!.y, to.z - way[i]!.z))
  let left = ease(share) * lengths.reduce((sum, one) => sum + one, 0)
  for (const [i, length] of lengths.entries()) {
    if (left <= length || i === lengths.length - 1) {
      const t = Math.min(left / length, 1)
      const [a, b] = [way[i]!, way[i + 1]!]
      return { x: between(a.x, b.x, t), y: between(a.y, b.y, t), z: between(a.z, b.z, t) }
    }
    left -= length
  }
  return way.at(-1)!
}

export const BALLS = 12
/** Ball `i` of helium-3. In one cycle, each takes the place of the one before the next, so the flow never stops. */
export function ballAt(i: number, phase: number): Point & { size: number } {
  const share = (i / BALLS + (phase * 3) / BALLS) % 1
  return { ...along(HELIUM, share), size: ease(Math.min(share, 1 - share) * 40) }
}

export const SEND = { from: 0.44, to: 0.74 }
export const STAY = 0.79
export const RETURN = { from: STAY, to: 0.99 }
/** The pulse in front of a wire, and how strong it is. It is away outside of its time. */
export function pulseAt(phase: number): (Point & { size: number }) | null {
  const shift = ({ x, y, z }: Point, size: number) => ({ x, y, z: z + 0.002, size })
  if (phase >= SEND.from && phase < SEND.to) {
    const place = along(wire(0), (phase - SEND.from) / (SEND.to - SEND.from))
    const passed = DAMPERS.filter((y) => place.y < y).length
    return shift(place, [1, 0.78, 0.6, 0.45][passed]!)
  }
  if (phase >= SEND.to && phase < STAY) {
    // From the plug to the qubit in the middle, and on to the other plug
    const [a, b] = [plug(0), { x: -plug(0).x, y: plug(0).y, z: plug(0).z }]
    const middle = { x: 0, y: CHIP.y, z: CHIP.z + 0.0012 }
    return shift(along([a, middle, b], (phase - SEND.to) / (STAY - SEND.to)), 0.45)
  }
  if (phase >= RETURN.from && phase < RETURN.to) {
    const place = along([...answerWire()].reverse(), (phase - RETURN.from) / (RETURN.to - RETURN.from))
    return shift(place, place.y > AMPLIFIER ? 0.85 : 0.35)
  }
  return null
}
