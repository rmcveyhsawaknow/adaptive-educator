// What happens in the Sun, slowed down and drawn far too large. Lengths in meters. No three.js. The parts, steps and
// texts are in content/models/the-sun.json. The middle of the Sun is at 0, and the cut is at z = 0.

const { PI, cos, sin, hypot } = Math

/** The radius of the model, and where its zones end, as shares of it. */
export const SUN = 0.11
export const CORE = 0.25
export const RADIATIVE = 0.7
export const SKIN = 0.975

/** Moments of the cycle: two pairs join, two helium-3 are made, one helium-4 is made. Then the energy sets out. */
export const PAIR = 0.08
export const THREE = 0.21
export const FOUR = 0.34
export const OUT = 0.44
export const BOIL = 0.74
export const FREE = 0.9

export type Kind = 'proton' | 'neutron' | 'positron' | 'neutrino' | 'gamma'
export interface Particle {
  id: string
  kind: Kind
  x: number
  y: number
}

const mix = (a: number, b: number, share: number) => a + (b - a) * Math.min(Math.max(share, 0), 1)
const smooth = (share: number) => {
  const t = Math.min(Math.max(share, 0), 1)
  return t * t * (3 - 2 * t)
}
const between = (phase: number, from: number, to: number) => (phase - from) / (to - from)

/** How far apart the middles of two particles are that hold together. */
export const TOUCHING = 0.0152
const HALF = TOUCHING / 2

/** The six protons and what becomes of them, on the left (-1) and on the right (1) in the same way. */
export function particlesAt(phase: number): Particle[] {
  const list: Particle[] = []
  if (phase >= OUT) return list
  for (const [side, name] of [
    [-1, 'left'],
    [1, 'right'],
  ] as const) {
    const add = (id: string, kind: Kind, x: number, y: number) =>
      void list.push({ id: `${name}-${id}`, kind, x: side * x, y: side * y })
    // Where the middle of this group is, on its way to the other one
    const x = mix(0.034, 0.0152, smooth(between(phase, THREE + 0.03, FOUR)))
    const near = smooth(between(phase, 0, PAIR))
    const joined = phase >= PAIR
    if (phase < FOUR) {
      const gap = mix(0.02, HALF, near)
      add('one', 'proton', x, gap)
      add('two', joined ? 'neutron' : 'proton', x, -gap)
      const come = smooth(between(phase, PAIR + 0.03, THREE))
      add('three', 'proton', mix(0.07, x + HALF * 1.732, come), mix(-0.03, 0, come))
    } else {
      // Two protons and two neutrons stay, and one proton of each side flies off
      const gone = between(phase, FOUR, OUT)
      add('one', 'proton', HALF, HALF)
      add('two', 'neutron', HALF, -HALF)
      add('three', 'proton', mix(0.028, 0.088, gone), mix(0, 0.03, gone))
    }
    const flight = between(phase, PAIR, PAIR + 0.1)
    if (flight >= 0 && flight < 1) {
      add('positron', 'positron', mix(x + 0.004, x + 0.03, flight), mix(-0.012, -0.05, flight))
      add('neutrino', 'neutrino', mix(x - 0.004, x - 0.012, flight), mix(-0.012, -0.075, flight))
    }
    const flash = between(phase, THREE, THREE + 0.1)
    if (flash >= 0 && flash < 1)
      add('gamma', 'gamma', mix(x + 0.012, x + 0.05, flash), mix(0.014, 0.05, flash))
  }
  return list
}

/** The way of the energy through the radiative zone: a long zigzag, always the same one. */
export const ZIGZAG: readonly (readonly [number, number])[] = (() => {
  const [from, to, aim] = [SUN * (CORE + 0.03), SUN * RADIATIVE, 0.62]
  const steps = 24
  let seed = 11
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  return Array.from({ length: steps + 1 }, (_, i) => {
    const share = i / steps
    const end = Math.min(1, 4 * share, 4 * (1 - share))
    const radius = mix(from, to, share) + end * (random() - 0.5) * 0.026
    const angle = aim + end * (random() - 0.5) * 0.9
    const held = Math.min(Math.max(radius, from), to)
    return [held * cos(angle), held * sin(angle)] as const
  })
})()

/** Where the energy is on its way out. Before that, it is still in the core. */
export function energyAt(phase: number): { x: number; y: number } | null {
  if (phase < OUT) return null
  if (phase < BOIL) {
    const at = between(phase, OUT, BOIL) * (ZIGZAG.length - 1)
    const i = Math.min(Math.floor(at), ZIGZAG.length - 2)
    const [a, b] = [ZIGZAG[i]!, ZIGZAG[i + 1]!]
    return { x: mix(a[0], b[0], at - i), y: mix(a[1], b[1], at - i) }
  }
  const [x, y] = ZIGZAG[ZIGZAG.length - 1]!
  const angle = Math.atan2(y, x)
  const radius =
    phase < FREE
      ? mix(hypot(x, y), SUN, between(phase, BOIL, FREE))
      : mix(SUN, SUN * 1.5, between(phase, FREE, 1))
  return { x: radius * cos(angle), y: radius * sin(angle) }
}

/** The rolls of gas in the convective zone: how many, how large, and how far each has turned. */
export const ROLLS = 12
export const ROLL = { at: SUN * (RADIATIVE + SKIN) * 0.5, radius: SUN * (SKIN - RADIATIVE) * 0.4 }
/** Neighbors turn in opposite directions, so that the gas between two rolls goes the same way. */
export const rollAt = (phase: number, index: number) => (index % 2 ? 1 : -1) * 2 * PI * 2 * phase
