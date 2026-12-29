// A small Stirling engine that stands on a mug of hot water. No three.js. Lengths in meters.
// The parts, steps and texts are in content/models/hot-air-engine.json. One cycle is one turn of the flywheel.

const { asin, cos, PI, sin, sqrt } = Math

/** The room for the air, between the hot plate and the cool plate, and the displacer in it */
export const ROOM = { floor: 0.074, ceiling: 0.134, radius: 0.0505 }
export const DISPLACER = { radius: 0.046, half: 0.012, crank: 0.014, rod: 0.04 }
export const PISTON = { radius: 0.0093, crank: 0.01, rod: 0.034, at: 0.032 }
export const SHAFT = 0.212
/** From the lower end of the displacer's connecting rod to the middle of the displacer */
export const STEM = SHAFT + DISPLACER.crank - DISPLACER.rod - (ROOM.ceiling - 0.004 - DISPLACER.half)

export const angleAt = (phase: number) => 2 * PI * phase
/** The piston comes a quarter of a turn after the displacer. */
export const LATER = PI / 2
/** Height of the lower end of a connecting rod, and how far the rod leans */
const slide = (angle: number, { crank, rod }: { crank: number; rod: number }) =>
  SHAFT + crank * cos(angle) - sqrt(rod ** 2 - (crank * sin(angle)) ** 2)
export const lean = (angle: number, { crank, rod }: { crank: number; rod: number }) =>
  asin((crank * sin(angle)) / rod)

export const displacerPin = (phase: number) => slide(angleAt(phase), DISPLACER)
export const displacerAt = (phase: number) => displacerPin(phase) - STEM
export const pistonPin = (phase: number) => slide(angleAt(phase) - LATER, PISTON)

/** Room for hot air below the displacer, and for cool air above it, as heights */
export const hotGap = (phase: number) => displacerAt(phase) - DISPLACER.half - ROOM.floor
export const coolGap = (phase: number) => ROOM.ceiling - displacerAt(phase) - DISPLACER.half
export const GAP = { least: 0.004, most: 0.004 + 2 * DISPLACER.crank }

/** Height of the air that streams past the displacer: up while the displacer goes down, and the other way around */
export const wayAt = (phase: number) => (ROOM.floor + ROOM.ceiling) / 2 - 0.019 * cos(angleAt(phase))

/** An estimate with air at two temperatures and the same pressure everywhere. Volumes in m³, temperatures in K */
export const [HOT, COOL] = [353, 303]
const area = PI * ROOM.radius ** 2
const lowest = pistonPin(0.75)
export const volumeAt = (phase: number) =>
  area * (hotGap(phase) + coolGap(phase)) + PI * PISTON.radius ** 2 * (pistonPin(phase) - lowest)
const parts = (phase: number) => {
  const hot = area * hotGap(phase)
  return hot / HOT + (volumeAt(phase) - hot) / COOL
}
const middle = Array.from({ length: 100 }, (_, i) => 1 / parts(i / 100)).reduce((a, b) => a + b) / 100
/** Pressure in kPa. On average, it is that of the air outside. */
export const pressureAt = (phase: number) => 101.3 / parts(phase) / middle

/** In this model, each turn gives 15 mJ. Speed in turns a minute, power in mW */
export const power = (turns: number) => (15 * turns) / 60
