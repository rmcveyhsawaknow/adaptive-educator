// The forces in a truss bridge of the Pratt type, with one truck in the middle. Lengths in meters, forces in
// kilonewtons. Half a panel is a triangle with sides of 6, 8 and 10. No three.js here, so that the tests can read it.
// The texts are in content/models/truss-bridge.json.

/** Six panels of 6 m, 8 m high, and two trusses 7 m apart */
export const PANEL = 6
export const PANELS = 6
export const HEIGHT = 8
export const BETWEEN = 7
export const TRUCK = 400
export const FRAMES = 200
/** At the end, the truck is back where it started. */
export const JUMPS = [0.985] as const

/** Where the bottom and the top joints are, along the bridge */
export const LOW = Array.from({ length: PANELS + 1 }, (_, i) => (i - PANELS / 2) * PANEL)
export const HIGH = LOW.slice(1, -1)
export type Joint = `${'l' | 'u'}${number}`
export const placeOf = (joint: string): [number, number] => {
  const i = Number(joint[1])
  return joint[0] === 'l' ? [LOW[i]!, 0] : [LOW[i]!, HEIGHT]
}
/** Every member of one truss, by the two joints at its ends */
export const MEMBERS = {
  'bottom-chords': ['l0l1', 'l1l2', 'l2l3', 'l3l4', 'l4l5', 'l5l6'],
  'top-chords': ['u1u2', 'u2u3', 'u3u4', 'u4u5'],
  'end-posts': ['l0u1', 'l6u5'],
  diagonals: ['u1l2', 'u2l3', 'u4l3', 'u5l4'],
  verticals: ['u1l1', 'u2l2', 'u3l3', 'u4l4', 'u5l5'],
} as const

/**
 * The force in each member of one truss, pulled ones positive, for a truck of this weight on the middle floor beam. Each
 * truss gets half of it, and each support half of that.
 */
export function forcesIn(truck: number): Record<string, number> {
  const up = truck / 4
  const slanted = (up * Math.hypot(PANEL, HEIGHT)) / HEIGHT
  const chord = (panels: number) => (up * panels * PANEL) / HEIGHT
  const half = {
    l0u1: -slanted,
    l0l1: chord(1),
    l1l2: chord(1),
    u1l1: 0,
    u1l2: slanted,
    u1u2: -chord(2),
    u2l2: -up,
    l2l3: chord(2),
    u2l3: slanted,
    u2u3: -chord(3),
  }
  const other = (name: string) => {
    const [a, b] = [name.slice(0, 2), name.slice(2)].map((j) => `${j[0]}${PANELS - Number(j[1])}`)
    const names = Object.values(MEMBERS).flat() as string[]
    return names.includes(a! + b!) ? a! + b! : b! + a!
  }
  const all: Record<string, number> = { ...half, u3l3: 0 }
  for (const [name, force] of Object.entries(half)) all[other(name)] = force
  return all
}

/** From 0 to 1 between two moments, soft at both ends */
const smooth = (x: number, from: number, to: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}
/** When each kind of arrow comes. They all leave before the wind blows. */
export const COMES = { load: 0.1, shared: 0.24, web: 0.38, chords: 0.54, ground: 0.7, wind: 0.87 } as const
export type Kind = keyof typeof COMES
export const isShown = (kind: Kind, phase: number) =>
  phase >= COMES[kind] && phase < (kind === 'wind' ? JUMPS[0] : 0.85)
/** Where the truck waits, between the left end and the middle */
export const START = 11
/** The place of the middle of the truck along the bridge */
export const truckAt = (phase: number) =>
  phase >= JUMPS[0] ? -START : -START * (1 - smooth(phase, 0, 0.09))
