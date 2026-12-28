import type { Equipment } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { choice, number, runModels } from '../lab/model-table'
import { asText, logRigs, rounding, TO_LOG } from './logger'

// A pendulum that is timed by hand, and a magnet that moves through a coil. No three.js here.
// docs/environments/research-lab.md says what each model leaves out.

// --- The pendulum ---

const GRAVITY = 9.81
/** Seconds for one swing there and back, for small swings. Length in cm. */
export const swing = (length: number) => 2 * Math.PI * Math.sqrt(length / 100 / GRAVITY)
/** How far a hand on a stopwatch is off, in s: about 0.1 on average, and always the same for the same try */
export function handError(length: number, swings: number, attempt: number): number {
  const part = (seed: number) => {
    const wild = Math.sin(length * 12.9898 + swings * 78.233 + attempt * 37.719 + seed) * 43758.5453
    return wild - Math.floor(wild)
  }
  // Three throws added up come close to the bell curve of real errors.
  return (part(1) + part(2) + part(3) - 1.5) * 0.2
}
const SWUNG = { time: { name: 'time', unit: 's', digits: 2 } }

// --- The coil ---

/** The field of the magnet through one turn, in Wb, and how wide the coil is, in m */
const [FLUX, WIDE] = [1e-4, 0.015]
/** Volts from the coil when the middle of the magnet is so many m past it. Speed in m/s. */
export function induced(turns: number, speed: number, at: number): number {
  const u = at / WIDE
  return ((turns * speed * FLUX * 3 * u) / WIDE) * (1 + u ** 2) ** -2.5
}
/** The voltage is highest half a radius of the coil before and after its middle. */
export const PEAK_AT = WIDE / 2
const MOVED = {
  'peak-voltage': { name: 'highest voltage', unit: 'V', digits: 3 },
  'peak-gap': { name: 'time between the two peaks', unit: 'ms', digits: 1 },
}

export const FIELDS = {
  'pendulum-timer': {
    name: 'pendulum with a stopwatch',
    about:
      'A small steel ball on a thin thread, and a stopwatch that is pressed by hand. The length is measured from the hook to the middle of the ball. Each try comes out a little different.',
    controls: [
      number('length', 'length', { min: 20, max: 180, step: 5, value: 100, unit: 'cm' }),
      number('swings', 'swings to time', { min: 1, max: 20, step: 1, value: 1 }),
      number('attempt', 'try', {
        min: 1,
        max: 20,
        step: 1,
        value: 1,
        moves: ['Time it once more', 'Look at the try before'],
      }),
    ],
    accepts: [TO_LOG],
  },
  'magnet-coil': {
    name: 'magnet and coil',
    about:
      'A bar magnet on a sled that runs through a coil of copper wire at an even speed. A screen draws the voltage at the ends of the wire.',
    controls: [
      number('turns', 'turns of wire', { min: 50, max: 500, step: 50, value: 100 }),
      number('speed', 'speed of the magnet', { min: 0, max: 2, step: 0.1, value: 0, unit: 'm/s' }),
      choice('first', 'end that goes in first', ['north', 'south']),
    ],
    accepts: [TO_LOG],
  },
} satisfies Record<string, Equipment>

export function simulateFields(world: World): void {
  logRigs(world, {
    'pendulum-timer': {
      channels: SWUNG,
      setup: ({ read }) =>
        `${read('swings')} ${read('swings') === 1 ? 'swing' : 'swings'} at ${read('length')} cm, try ${read('attempt')}`,
    },
    'magnet-coil': {
      channels: MOVED,
      setup: ({ id, read }) =>
        `${read('turns')} turns, ${read('speed')} m/s, ${String(world.value(id, 'first'))} end first`,
      refuse: ({ read }) => (read('speed') ? undefined : 'The magnet stands still. Give it a speed first.'),
    },
  })
  const [swung, moved] = [rounding(SWUNG), rounding(MOVED)]
  runModels(world, FIELDS, ({ id, equipment, read, show, say }) => {
    if (equipment === 'pendulum-timer') {
      const [length, swings, attempt] = [read('length'), read('swings'), read('attempt')]
      const shown = swung({ time: swings * swing(length) + handError(length, swings, attempt) })
      show(shown)
      return say(
        `on try ${attempt} the stopwatch shows ${asText(SWUNG.time, shown.time)} for ${swings} ${swings === 1 ? 'swing' : 'swings'} there and back`,
      )
    }
    const [turns, speed] = [read('turns'), read('speed')]
    if (!speed) {
      show({ 'peak-voltage': 0, 'peak-gap': 'none', 'first-peak': 'none' })
      return say('the magnet stands still, and the voltage is 0')
    }
    const shown = moved({
      'peak-voltage': Math.abs(induced(turns, speed, PEAK_AT)),
      'peak-gap': ((2 * PEAK_AT) / speed) * 1000,
    })
    const first = world.value(id, 'first') === 'north' ? 'up' : 'down'
    show({ ...shown, 'first-peak': first })
    say(
      `the line goes ${first} as the magnet comes near and ${first === 'up' ? 'down' : 'up'} as it leaves, by ${asText(MOVED['peak-voltage'], shown['peak-voltage'])} each time, ${asText(MOVED['peak-gap'], shown['peak-gap'])} apart. In between, with the magnet in the middle, it crosses 0`,
    )
  })
}
