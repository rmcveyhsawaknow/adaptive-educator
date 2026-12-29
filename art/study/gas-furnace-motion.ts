// What a gas furnace does when a room gets cold: draft, flame, warm air, and two faults. No three.js. The parts, steps
// and texts are in content/models/gas-furnace.json. All lengths are in inches. x runs from the burner side to the back.
import { between } from './parts.ts'
import { lengthOf, pointAt, rounded, type Spot } from './breaker-panel-motion.ts'

export { lengthOf, pointAt, rounded, type Spot }

export const CABINET = { x: 28, y: 44, z: 9 } as const
/** The wall between the burners and the air of the house. */
export const WALL = 7
/** The floor over the big fan, with the opening through which the fan blows. */
export const SHELF = { y: 19, from: 17.2, to: 21.7 } as const
/** The four rows of the bent tube, and where it turns. */
export const TUBE = { rows: [23, 27.5, 32, 36.5], left: 12, right: 23.5, outer: 1.6, inner: 1.3 } as const
export const FAN = { x: 16, y: 10, r: 4.4, house: 5.7 } as const
export const VENT = { x: 3.2, y: 36.5, r: 1.6, house: 2.6, top: 60 } as const

export const FRAMES = 200
/** All moments lie on a frame. */
export const WHEN = {
  draft: [0.02, 0.2],
  flame: [0.2, 0.42],
  air: [0.42, 0.62],
  blocked: [0.66, 0.78],
  filter: [0.82, 0.96],
} as const
export type Time = keyof typeof WHEN
const during = (time: Time, phase: number) => phase >= WHEN[time][0] && phase < WHEN[time][1]

/** With a full filter, the flames go out here. */
export const TRIP = 0.88
export const isBurning = (phase: number) =>
  (phase >= 0.25 && phase < WHEN.air[1]) || (phase >= WHEN.filter[0] && phase < TRIP)
export const isGlowing = (phase: number) => phase >= 0.21 && phase < 0.28
export const isBlocked = (phase: number) => phase >= 0.64 && phase < 0.8
export const isDusty = (phase: number) => phase >= 0.8 && phase < 0.98
/** The small fan runs in every step. It draws nothing when the end of the vent is blocked. */
export const smallFan = (phase: number) => 24 * Math.PI * 2 * phase
/** The big fan stands still until the tube is warm. */
export const bigFan = (phase: number) =>
  Math.PI * 2 * (5 * between(phase, 0.42, 0.62) + 5 * between(phase, 0.8, 0.98))

/** The middle line of the bent tube. */
export const tubeLine = (steps: number): Spot[] => {
  const { rows, left, right } = TUBE
  const line: Spot[] = [[WALL + 0.3, rows[0], 0]]
  rows.slice(1).forEach((y, i) => {
    const [side, sign] = i % 2 ? [left, -1] : [right, 1]
    const r = (y - rows[i]!) / 2
    for (let k = 0; k <= steps; k++) {
      const angle = -Math.PI / 2 + (Math.PI * k) / steps
      line.push([side + sign * r * Math.cos(angle), y - r + r * Math.sin(angle), 0])
    }
  })
  line.push([WALL + 0.3, rows[3], 0])
  return line
}
const through: Spot[] = [...tubeLine(6), [VENT.x, VENT.y, 0], [VENT.x, VENT.top + 2, 0]]
/** Cool air goes through the fan and up to the first row of the tube. Above it, the air is warm. */
const BLOWN: Spot[] = [[38, FAN.y, 0], [FAN.x + 0.5, FAN.y, 0], [19.5, SHELF.y, 0], [19, TUBE.rows[0], 0]] // prettier-ignore
export const WAYS = {
  draft: [[0.9, TUBE.rows[0], 0], ...through], // prettier-ignore
  fumes: through,
  gas: [[-7, 29, 0], [2.6, 29, 0], [2.6, 24, 0]], // prettier-ignore
  cool: BLOWN,
  warm: [[19, 25, 0], [19.5, 29, 0], [21, 40, 0], [21, 57, 0]], // prettier-ignore
  'warm-too': [[17.5, 25, 0], [14, 30, 0], [13.5, 57, 0]], // prettier-ignore
  'thin-cool': BLOWN,
  thin: [[18.5, 25, 0], [17.5, 30, 0], [17.5, 57, 0]], // prettier-ignore
} satisfies Record<string, Spot[]>
export type Way = keyof typeof WAYS
export const flows = (way: Way, phase: number) => {
  if (way === 'draft') return during('draft', phase) || (phase >= 0.2 && phase < 0.25)
  if (way === 'fumes' || way === 'gas') return isBurning(phase)
  if (way === 'thin' || way === 'thin-cool') return during('filter', phase)
  return during('air', phase)
}
export const JUMPS = [...new Set([...Object.values(WHEN).flat(), 0.21, 0.25, 0.28, 0.64, 0.8, TRIP, 0.98])]
