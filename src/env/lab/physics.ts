// The science behind the lab's experiments, as plain formulas. Each one is a simple model, and
// docs/environments/science-lab.md says what it leaves out.

/** Standard gravity, in m/s². */
export const GRAVITY = 9.80665
export const ROOM_TEMPERATURE = 20

const radians = (degrees: number) => (degrees * Math.PI) / 180

/** Seconds a cart needs from rest down a track, with no friction. */
export function slideTime(length: number, angle: number): number {
  return Math.sqrt((2 * length) / (GRAVITY * Math.sin(radians(angle))))
}

/** Seconds for one full swing of a pendulum with a small angle. `length` is in meters. */
export function swingTime(length: number): number {
  return 2 * Math.PI * Math.sqrt(length / GRAVITY)
}

/** Milliliters of water an object pushes aside. One that floats pushes aside its own weight in water. */
export function displacement(mass: number, volume: number): number {
  return Math.min(volume, mass)
}

export type Layout = 'series' | 'parallel'

export interface Circuit {
  /** The current from the supply, in amperes. */
  current: number
  /** The voltage across each part and the current through it, in the order given. */
  parts: { voltage: number; current: number }[]
}

/** Ohm's law for resistors in one loop, or each in a branch of its own. With no parts the circuit is open. */
export function solveCircuit(voltage: number, resistances: readonly number[], layout: Layout): Circuit {
  if (!resistances.length) return { current: 0, parts: [] }
  if (layout === 'series') {
    const current = voltage / resistances.reduce((sum, ohms) => sum + ohms)
    return { current, parts: resistances.map((ohms) => ({ voltage: current * ohms, current })) }
  }
  const parts = resistances.map((ohms) => ({ voltage, current: voltage / ohms }))
  return { current: parts.reduce((sum, part) => sum + part.current, 0), parts }
}

/** What is in a beaker. Amounts are in moles, the volume is in milliliters. */
export interface Mixture {
  volume: number
  /** Acetic acid that was poured in, whether or not it has reacted since. */
  acid: number
  /** Baking soda that was added, whether or not it has reacted since. */
  soda: number
  /** Grams of salt and of cornstarch. Neither reacts with anything on the bench. */
  salt: number
  starch: number
  temperature: number
}

export const EMPTY: Mixture = {
  volume: 0,
  acid: 0,
  soda: 0,
  salt: 0,
  starch: 0,
  temperature: ROOM_TEMPERATURE,
}

/** Household vinegar is 5 % acetic acid: 50 g in a liter, at 60.05 g/mol. */
const VINEGAR_MOLARITY = 50 / 60.05
const SODA_GRAMS_PER_MOLE = 84.01
const GAS_GRAMS_PER_MOLE = 44.01
/** Joules to warm one gram of water by one degree. */
const HEAT_CAPACITY = 4.184

/** Pours a liquid at room temperature into the mixture. */
export function pour(mixture: Mixture, volume: number, { vinegar = false } = {}): Mixture {
  const total = mixture.volume + volume
  return {
    ...mixture,
    volume: total,
    acid: mixture.acid + (vinegar ? (volume / 1000) * VINEGAR_MOLARITY : 0),
    temperature: (mixture.temperature * mixture.volume + ROOM_TEMPERATURE * volume) / total,
  }
}

export function addSoda(mixture: Mixture, grams: number): Mixture {
  return { ...mixture, soda: mixture.soda + grams / SODA_GRAMS_PER_MOLE }
}

/** Grams of carbon dioxide that have bubbled away. One mole of each makes one mole of gas. */
export function gasReleased({ acid, soda }: Mixture): number {
  return Math.min(acid, soda) * GAS_GRAMS_PER_MOLE
}

/** Grams of everything still in the beaker. */
export function contentsMass(mixture: Mixture): number {
  return (
    mixture.volume +
    mixture.salt +
    mixture.starch +
    mixture.soda * SODA_GRAMS_PER_MOLE -
    gasReleased(mixture)
  )
}

const ACETIC = 10 ** -4.76
const CARBONIC = [10 ** -6.35, 10 ** -10.33] as const
const WATER = 1e-14

/** Finds the pH at which the charges in the liquid balance. */
export function ph({ volume, acid, soda }: Pick<Mixture, 'volume' | 'acid' | 'soda'>): number {
  const liters = volume / 1000
  const acetate = acid / liters
  const sodium = soda / liters
  const carbonate = Math.max(0, soda - acid) / liters // the rest has left as gas
  const [k1, k2] = CARBONIC
  const excess = (h: number) =>
    sodium +
    h -
    WATER / h -
    (acetate * ACETIC) / (ACETIC + h) -
    (carbonate * (k1 * h + 2 * k1 * k2)) / (h * h + k1 * h + k1 * k2)
  let [low, high] = [0, 14]
  for (let i = 0; i < 50; i++) {
    const middle = (low + high) / 2
    if (excess(10 ** -middle) > 0) low = middle
    else high = middle
  }
  return (low + high) / 2
}

/** Watts that reach the beaker from the hot plate, and watts it loses for each degree above the room. */
const PLATE_WATTS = 100
const LOSS = 0.5

/** What goes on a beaker to keep heat in. `mass` is in grams. */
export const COVERS = {
  'beaker-lid': { mass: 15 },
  'foam-wrap': { mass: 4 },
  'wool-wrap': { mass: 12 },
  'foil-wrap': { mass: 3 },
} as const
export type Cover = keyof typeof COVERS
/** Watts for each degree that leave an open beaker at the top, with the steam, through the bottom and by its side. */
const TOP = 0.25
const TOP_WITH_LID = 0.08
const BOTTOM = 0.05
const SIDE = 0.2
/** How much each wrap holds the heat back, in degrees for each watt. Foil keeps in only what the glass radiates. */
const HOLDS_BACK: Partial<Record<Cover, number>> = { 'foam-wrap': 11.4, 'wool-wrap': 5, 'foil-wrap': 3.3 }

/** Watts that a beaker loses for each degree above the room. Wraps over each other add up. */
export function heatLoss(covers: readonly Cover[]): number {
  const kept = [...new Set(covers)].reduce((sum, cover) => sum + (HOLDS_BACK[cover] ?? 0), 1 / SIDE)
  return (covers.includes('beaker-lid') ? TOP_WITH_LID : TOP) + BOTTOM + 1 / kept
}

/** The temperature after some time on the hot plate, or off it. Water does not get hotter than it boils. */
export function warm(
  { volume, temperature }: Pick<Mixture, 'volume' | 'temperature'>,
  seconds: number,
  heated: boolean,
  loss = LOSS,
): number {
  const end = ROOM_TEMPERATURE + (heated ? PLATE_WATTS / loss : 0)
  const change = Math.exp((-loss * seconds) / (volume * HEAT_CAPACITY))
  return Math.min(100, end + (temperature - end) * change)
}
