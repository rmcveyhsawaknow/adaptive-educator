// How a wall switch opens and closes the loop of a lamp. Lengths in meters, a little larger than real. No three.js. The
// parts, steps and texts are in content/models/light-switch.json. The room is at the left, the wall at the right. The cut
// runs through the middle of the switch at z = 0.
import type { Place } from './bean-plant-motion.ts'

const { PI, cos, sin, max, min } = Math

export const ease = (from: number, to: number, at: number) => {
  const t = max(0, min(1, (at - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

export const TIMES = { up: 0.15, on: 0.27, down: 0.64, off: 0.76 }
/** The handle swings this far to each side. */
export const SWING = (28 * PI) / 180
export const PIVOT: Place = [0.004, 0, 0]
/** From the pivot to the tip inside the switch, and how thick the tip is. */
export const TAIL = 0.0128
export const TIP = 0.0011

/** From -1, down and off, to 1, up and on. */
export const handleAt = (phase: number) =>
  2 * (ease(TIMES.up, TIMES.on, phase) - ease(TIMES.down, TIMES.off, phase)) - 1
/** The angle of the handle around z. In the room its end goes up, and its tip inside goes down. */
export const turnAt = (phase: number) => -SWING * handleAt(phase)
export function tipAt(phase: number): Place {
  const turn = turnAt(phase)
  return [PIVOT[0] + TAIL * cos(turn), PIVOT[1] + TAIL * sin(turn), 0]
}

/** The contact arm, a springy strip, as it is when it touches: from its anchor at the bottom up to its contact. The bend in
 * the middle is what the tip of the handle pushes on. */
const LINE: readonly (readonly [x: number, y: number])[] = [
  [0.03, -0.031],
  [0.0285, -0.0275],
  [0.0235, -0.022],
  [0.0222, -0.014],
  [0.0205, -0.005],
  [0.016, 0.001],
  [0.0137, 0.0062],
  [0.0185, 0.0115],
  [0.0212, 0.0165],
  [0.0212, 0.0255],
]
export const ANCHOR: Place = [0.03, -0.029, 0]
export const THICK = 0.0008
/** A smooth curve through the points above (Catmull-Rom). */
export function armLine(each: number) {
  const line: [x: number, y: number][] = []
  const at = (i: number) => LINE[max(0, min(LINE.length - 1, i))]!
  for (let i = 0; i < LINE.length - 1; i++)
    for (let k = 0; k < each; k++) {
      const t = k / each
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
      const mix = (n: 0 | 1) =>
        (2 * b[n] +
          (c[n] - a[n]) * t +
          (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
          (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t) /
        2
      line.push([mix(0), mix(1)])
    }
  return [...line, [...at(LINE.length)] as [number, number]]
}
const FINE = armLine(16)

/** A place on the arm, given as it is when it touches, after the arm has turned away from the room. */
export function onArm([x, y]: readonly [number, number], turn: number): [number, number] {
  const [dx, dy] = [x - ANCHOR[0], y - ANCHOR[1]]
  return [ANCHOR[0] + dx * cos(turn) + dy * sin(turn), ANCHOR[1] - dx * sin(turn) + dy * cos(turn)]
}
/** How far the middle of the strip is from the middle of the tip. */
export const between = (turn: number, [x, y]: Place) =>
  min(...FINE.map((p) => onArm(p, turn)).map(([ax, ay]) => Math.hypot(ax - x, ay - y)))
/** How far the tip pushes the arm away from the fixed contact. The arm springs back as far as the tip lets it. */
export function armAt(phase: number) {
  const tip = tipAt(phase)
  let steps = 250
  while (steps > 0 && between((steps - 1) / 1000, tip) >= TIP + THICK / 2) steps--
  return steps / 1000
}
/** Where the faces of the two contacts meet. */
export const MEET: Place = [0.019, 0.021, 0]

/** The lamp shines, and current goes round, only while the contacts touch. */
export const lightAt = (phase: number) => (armAt(phase) === 0 ? 1 : 0)
