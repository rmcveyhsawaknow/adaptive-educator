// What happens to a piece of grassland under a one-way disk plow, as phases of one cycle. No three.js. Lengths are in
// meters on a small display model. The parts, steps and texts are in content/models/disk-plow.json. The plow goes
// toward +x, over the strip behind the cut.

const smooth = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** The block of ground. The cut is at z = 0. The strip that is plowed lies behind it. */
export const GROUND = {
  left: -0.17,
  right: 0.17,
  back: -0.09,
  front: 0.055,
  bottom: -0.07,
  deep: 0.013,
} as const
export const STRIP = { from: -0.055, wide: 0.04, columns: 4, back: -0.08 } as const
export const stripEnd = STRIP.from + STRIP.wide * STRIP.columns
export const DISK = { r: 0.0135, count: 6, apart: 0.0125, turn: 0.62 } as const
/** The middle of the row of disks, at the height where they cut as deep as the loose soil is. */
export const AXLE = { z: -0.041, y: DISK.r - GROUND.deep + 0.002 } as const

const DRIVE = { from: 0.12, to: 0.44, start: -0.11, end: 0.135 } as const
export const plowAt = (phase: number) =>
  phase > 0.95 ? DRIVE.start : DRIVE.start + (DRIVE.end - DRIVE.start) * smooth(phase, DRIVE.from, DRIVE.to)
/** The plow is taken off while the grass grows back, so that the cycle can begin again. */
export const plowSize = (phase: number) => 1 - smooth(phase, 0.92, 0.945) + smooth(phase, 0.965, 0.995)
/** The disks roll on the ground: the edge moves as fast as the plow. */
export const rolledAt = (phase: number) => (plowAt(phase) - DRIVE.start) / DISK.r

export const columnAt = (i: number) => STRIP.from + STRIP.wide * (i + 0.5)
/** Whether the plow has gone over a column of the strip. The grass is back at the end of the cycle. */
export const isPlowed = (i: number, phase: number) => phase < 0.95 && plowAt(phase) > columnAt(i)

export const windAt = (phase: number) => smooth(phase, 0.5, 0.55) - smooth(phase, 0.72, 0.77)
/** How much of the loose soil is gone, from 0 to 1. */
export const lostAt = (phase: number) => smooth(phase, 0.52, 0.76)
/** Rows of plants and old stalks that hold the soil again. */
export const coverAt = (phase: number) => smooth(phase, 0.78, 0.86) - smooth(phase, 0.92, 0.945)

export const PUFFS = 6
const TURNS = 5
/** A puff of dust starts low over the loose soil and is carried away toward +x. */
export const puffAt = (i: number, phase: number) => {
  const share = (((i * 0.618) % 1) + phase * TURNS) % 1
  const from = STRIP.from + 0.01 + ((i * 0.37) % 1) * 0.11
  return {
    x: from + share * 0.12,
    y: 0.002 + 0.07 * share ** 1.3,
    z: -0.016 - ((i * 0.53) % 1) * 0.056,
    size: windAt(phase) * Math.min(1, share * 7, (1 - share) * 5) * (0.55 + 0.75 * share),
  }
}
