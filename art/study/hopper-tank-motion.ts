// A water tank with a cone at the bottom. No three.js. Lengths in meters. The parts, steps and texts are in
// content/models/hopper-tank.json. The same amount of water runs in each second, so the level climbs fast where the tank
// is narrow and slowly where it is wide.

const { PI, min, max, cbrt } = Math

/** Meters in the model for each meter of the real tank. */
export const SCALE = 0.06
/** The real tank: its radius, and the heights of the cone and of the straight wall. The dome is half a ball. */
export const TANK = { r: 1, cone: 1.5, wall: 2 } as const
/** The water when it stands at the top of the straight wall, in cubic meters. */
export const CONE = (PI * TANK.r ** 2 * TANK.cone) / 3
export const FULL = CONE + PI * TANK.r ** 2 * TANK.wall

export const FILL = { from: 0.05, to: 0.85 } as const
export const DRAIN = { from: 0.91, to: 0.985 } as const

/** The water in the tank, in cubic meters. */
export const waterAt = (phase: number) => {
  if (phase <= FILL.to) return FULL * min(max((phase - FILL.from) / (FILL.to - FILL.from), 0), 1)
  return FULL * (1 - min(max((phase - DRAIN.from) / (DRAIN.to - DRAIN.from), 0), 1))
}

/** How high some water stands, in meters above the tip of the cone. */
export const levelOf = (water: number) =>
  water <= CONE ? TANK.cone * cbrt(water / CONE) : TANK.cone + (water - CONE) / (PI * TANK.r ** 2)
export const levelAt = (phase: number) => levelOf(waterAt(phase))

/** The radius of the surface of the water. */
export const radiusAt = (level: number) => TANK.r * min(level / TANK.cone, 1)

/** Water falls in while the tank fills. The tap at the bottom is open while it runs out. */
export const runsIn = (phase: number) => phase > FILL.from + 0.0005 && phase < FILL.to + 0.004
export const openAt = (phase: number) =>
  min(max((phase - 0.885) / 0.02, 0), 1) * (1 - min(max((phase - 0.985) / 0.01, 0), 1))
