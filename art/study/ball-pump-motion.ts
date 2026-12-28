// How a hand pump fills a ball. Lengths in meters. No three.js. The parts, steps and texts are in
// content/models/ball-pump.json. The pump stands along y, and its hose goes to the ball at +x.

const smooth = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** The lower face of the piston: with the handle up, half way, and down. The space below it ends at FLOOR. */
export const FLOOR = 0.022
export const UP = 0.165
export const HALF = (UP + FLOOR) / 2
export const DOWN = 0.0275
export const PISTON = 0.008

/** Moments of the cycle: the air is squeezed, then pushed out, and then new air comes in. */
export const SQUEEZE = [0.1, 0.36] as const
export const PUSH = [0.44, 0.62] as const
export const PULL = [0.7, 0.9] as const

export const pistonAt = (phase: number) =>
  UP -
  (UP - HALF) * smooth(phase, ...SQUEEZE) -
  (HALF - DOWN) * smooth(phase, ...PUSH) +
  (UP - DOWN) * smooth(phase, ...PULL)

/** The valve to the hose, from 0 (shut) to 1 (open). Only air that is squeezed can open it. */
export const valveAt = (phase: number) => smooth(phase, 0.41, 0.44) - smooth(phase, 0.655, 0.68)
/** The flaps in the piston. They hang open only while it goes up. */
export const flapsAt = (phase: number) => smooth(phase, 0.72, 0.737) - smooth(phase, 0.9, 0.92)
/** How flat the ball is, from 1 to 0. At the end of the cycle it goes flat again, for a new start. */
export const flatAt = (phase: number) => 1 - smooth(phase, 0.48, 0.66) + smooth(phase, 0.94, 0.985)

/** How many dots show the air in the pump. The ball has just as many at the start. */
export const DOTS = 10
/** The height of a dot while the handle is up. */
export const restAt = (i: number) => FLOOR + ((i + 0.5) / DOTS) * (UP - FLOOR)

/** How high dot i of the squeezed air is. It moves down with the piston, and below FLOOR it is in the hose. */
export const heightAt = (i: number, phase: number) => {
  const piston = pistonAt(Math.min(phase, PULL[0]))
  if (piston >= HALF) return FLOOR + ((i + 0.5) / DOTS) * (piston - FLOOR)
  const [gap, top] = [(HALF - FLOOR) / DOTS, HALF - FLOOR]
  // The last bit of space below the piston holds none, so all dots get out
  const out = ((HALF - piston) / (HALF - DOWN)) * (top + gap / 2)
  return FLOOR + (i + 0.5) * gap - out
}
/**
 * How high new dot i is. It falls in from the top while the piston is low. The lowest dot waits a bit
 * higher until the piston is past it, and the highest one a bit lower until the flaps are shut.
 */
export const freshAt = (i: number, phase: number, top: number) => {
  const start = PUSH[1] - 0.05 - 0.036 * i
  const fall = smooth(phase, start, start + 0.08)
  let place = restAt(i)
  if (i === 0) place += 0.0135 * (1 - smooth(phase, PULL[0] + 0.05, PULL[0] + 0.09))
  if (i === DOTS - 1) place -= 0.004 * (1 - smooth(phase, 0.922, 0.95))
  return top - (top - place) * fall
}
/** The moment when dot i leaves the pump. */
export const leavesAt = (i: number) => {
  let [low, high] = [PUSH[0], PUSH[1]] as [number, number]
  for (let n = 0; n < 30; n++) {
    const middle = (low + high) / 2
    if (heightAt(i, middle) > FLOOR) low = middle
    else high = middle
  }
  return high
}
/** How long a dot takes through the hose, and then to its place in the ball. */
export const [TRAVEL, SPREAD] = [0.03, 0.022]
/** How many dots are in the pump below the piston. */
export const inPumpAt = (phase: number) =>
  Array.from({ length: DOTS }, (_, i) => i).filter((i) =>
    phase < PULL[0] ? phase < leavesAt(i) : restAt(i) < pistonAt(phase),
  ).length
/** How many dots are in the ball. */
export const inBallAt = (phase: number) =>
  DOTS + Array.from({ length: DOTS }, (_, i) => i).filter((i) => phase >= leavesAt(i) + TRAVEL).length
