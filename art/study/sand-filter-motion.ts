// A slow sand filter for clean water. No three.js. Lengths in meters. The parts, steps and texts are in
// content/models/sand-filter.json. One cycle stands for some months: the filter works, its top gets clogged, workers
// scrape the top off, and the filter starts again.
const { min, max } = Math

const smooth = (value: number, from: number, to: number) => {
  const t = min(max((value - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** The inside of the tank, and how high each layer is. */
export const TANK = { left: -0.12, right: 0.08, deep: 0.07, top: 0.226 } as const
export const [FLOOR, GRAVEL, SAND] = [0.02, 0.058, 0.132] as const
/** The clean water leaves over this height, so the sand stays under water. */
export const OUTLET = 0.144
export const [CLOGGED, DRAINED, CLEAN] = [0.58, 0.68, 0.9]
export const SCRAPE = { from: 0.71, to: 0.83 } as const

/** How thick the living layer is, with the dirt in it. */
export const [THIN, THICK] = [0.0022, 0.0075]
export const layerAt = (phase: number) =>
  phase < SCRAPE.to
    ? THIN + (THICK - THIN) * smooth(phase, 0.1, CLOGGED)
    : THIN * smooth(phase, 0.92, 0.995)
/** Where the scraper is, and whether it is there at all. */
export const scraperAt = (phase: number) => ({
  x: TANK.left + 0.006 + (TANK.right - TANK.left - 0.012) * smooth(phase, SCRAPE.from, SCRAPE.to),
  shown: smooth(phase, 0.675, 0.69) - smooth(phase, 0.845, 0.86),
})
/** The share of the layer that is still there. The scraper takes it away from the left to the right. */
export const leftAt = (phase: number) =>
  phase <= SCRAPE.from || phase >= SCRAPE.to
    ? 1
    : (TANK.right - scraperAt(phase).x) / (TANK.right - TANK.left)

/** How much water goes through, from 0 to 1. */
export const flowAt = (phase: number) =>
  (1 - 0.78 * smooth(phase, 0.26, CLOGGED - 0.02)) * (1 - smooth(phase, 0.6, 0.62)) +
  smooth(phase, 0.95, 0.985)
/** How much water comes in. */
export const inflowAt = (phase: number) => 1 - smooth(phase, 0.595, 0.615) + smooth(phase, 0.87, 0.89)
/** How high the water stands above the sand. It rises when the top is clogged. */
export const [LOW, HIGH] = [0.042, 0.074]
export const waterAt = (phase: number) =>
  (LOW + (HIGH - LOW) * smooth(phase, 0.28, CLOGGED - 0.01)) * (1 - smooth(phase, 0.61, DRAINED)) +
  LOW * smooth(phase, 0.87, 0.97)

/** Clean water in the basin. People use it up while the filter is cleaned. */
export const basinAt = (phase: number) =>
  0.012 + 0.036 * (smooth(phase, 0, CLOGGED) - smooth(phase, 0.62, 0.99))

/** Specks of dirt that sink from the water to the top of the sand, in columns from left to right. */
export const SPECKS = 10
const ORDER = [3, 7, 1, 5, 9, 0, 6, 2, 8, 4]
export const speckAt = (i: number, phase: number) => {
  const x = TANK.left + ((ORDER[i]! + 0.5) / SPECKS) * (TANK.right - TANK.left)
  const from = 0.01 + i * 0.045
  const down = min(max((phase - from) / 0.11, 0), 1)
  const top = SAND + waterAt(phase) - 0.004
  const rest = SAND + layerAt(phase) + 0.0006
  const gone = phase > SCRAPE.from && scraperAt(phase).x > x - 0.004
  return {
    x,
    y: top + (rest - top) * down,
    down,
    shown: phase >= from && !gone ? smooth(down, 0, 0.12) : 0,
  }
}

/** Rows of water drops that sink through the sand to the pipe. They go as fast as the water does. */
export const ROWS = 5
const MANY = 1000
const LAPS = 3
const RUN = Array.from({ length: MANY + 1 }, () => 0)
for (let i = 1; i <= MANY; i++) RUN[i] = RUN[i - 1]! + flowAt((i - 0.5) / MANY)
export const sunkAt = (phase: number) => {
  const at = min(max(phase, 0), 1) * MANY
  const i = min(Math.floor(at), MANY - 1)
  return (LAPS * (RUN[i]! + (RUN[i + 1]! - RUN[i]!) * (at - i))) / RUN[MANY]!
}
export const rowAt = (i: number, phase: number) => {
  const way = (i / ROWS + sunkAt(phase)) % 1
  const [top, low] = [SAND - 0.004, FLOOR + 0.02]
  const wet = 1 - smooth(phase, 0.6, 0.66) + smooth(phase, 0.94, 0.98)
  return { y: top + (low - top) * way, shown: wet * smooth(way, 0, 0.08) * (1 - smooth(way, 0.92, 1)) }
}
