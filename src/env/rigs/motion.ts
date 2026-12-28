import type { Equipment, Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { choice, number, runModels } from '../lab/model-table'
import { pick } from './chemistry'
import { asText, logRigs, nothing, rounding, TO_LOG, within } from './logger'

// Carts that float on air, and a scope that draws a voltage. No three.js here.
// docs/environments/research-lab.md says what each model leaves out.

// --- The air track ---

/** What is left of the speed between a light gate and the middle */
const GLIDE = 0.985
/** How much of the speed at which the carts meet is there again when they part */
const BOUNCE: Record<string, number> = { springs: 0.96, clay: 0 }
/** Speeds in m/s, more than 0 to the right */
export function meet(mass1: number, speed1: number, mass2: number, speed2: number, bumpers: string) {
  const [in1, in2] = [speed1 * GLIDE, speed2 * GLIDE]
  const together = (mass1 * in1 + mass2 * in2) / (mass1 + mass2)
  const apart = (BOUNCE[bumpers] ?? 0) * (in1 - in2)
  const [out1, out2] = [
    together - (apart * mass2) / (mass1 + mass2),
    together + (apart * mass1) / (mass1 + mass2),
  ]
  return in1 > in2 ? [out1 * GLIDE, out2 * GLIDE] : [speed1, speed2]
}
/** A spring gives the same energy at the same push, so a heavier cart leaves more slowly. A push of 5 gives 0.5 m/s to 0.2 kg. */
export const launch = (push: number, mass: number) => (push / 10) * Math.sqrt(0.2 / mass)
/** The flag on each cart, in m */
const FLAG = 0.1
const gate = (cart: string, when: string) => ({
  name: `${cart} cart ${when} they meet`,
  unit: 'ms',
  digits: 1,
})
const TIMED = {
  'before-1': gate('red', 'before'),
  'before-2': gate('blue', 'before'),
  'after-1': gate('red', 'after'),
  'after-2': gate('blue', 'after'),
}

// --- The oscilloscope ---

/** Volts and milliseconds for each square */
export const VOLTS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5] as const
export const TIMES = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000] as const
export const SQUARES = { across: 10, up: 8 }
type Shape = 'wave' | 'square' | 'decay' | 'pulses'
const SHAPES: readonly { shape: Shape; about: string }[] = [
  { shape: 'wave', about: 'A small microphone on a stand, with a tone beside it that does not change.' },
  { shape: 'square', about: 'A small box with a chip in it that switches a voltage on and off.' },
  {
    shape: 'decay',
    about: 'A capacitor that empties through a resistor. The scope starts to draw as it begins to empty.',
  },
  {
    shape: 'pulses',
    about:
      'A light gate with something that swings through it. It gives a short pulse each time it passes.',
  },
]
export function signalOf(values: Values = {}) {
  const { shape, about } = pick(SHAPES, values.signal)
  return {
    shape,
    about,
    /** From the lowest to the highest point, in V */
    height: within(values.millivolts, 500, 1, 40000) / 1000,
    /** In ms. For a capacitor, the time in which it falls to 37 %. */
    time:
      shape === 'decay' ? within(values.fall, 20, 0.1, 5000) : 1000 / within(values.hertz, 440, 0.1, 5000),
  }
}
/** The height of the signal, from 0 to 1, at a time in ms */
export function heightAt({ shape, time }: Pick<ReturnType<typeof signalOf>, 'shape' | 'time'>, ms: number) {
  const turn = (ms / time) % 1
  if (shape === 'wave') return (1 + Math.sin(2 * Math.PI * turn)) / 2
  if (shape === 'square') return turn < 0.5 ? 1 : 0
  if (shape === 'pulses') return turn < 0.06 ? 1 : 0
  return Math.exp(-ms / time)
}
/** People read a scope to a tenth of a square. */
const toTenth = (value: number, square: number) => (Math.round((value / square) * 10) * square) / 10
/** What can be read off the screen. A thing that does not fit, or is too small, is left out. */
export function readScope(signal: ReturnType<typeof signalOf>, volts: number, ms: number) {
  const [up, across] = [signal.height / volts, signal.time / ms]
  return {
    isTooHigh: up > SQUARES.up,
    isFlat: up < 0.1,
    isTooLong: across > SQUARES.across,
    isTooClose: across < 0.3,
    height: toTenth(signal.height, volts),
    time: toTenth(signal.time, ms),
  }
}
const DRAWN = {
  height: { name: 'from the lowest to the highest point', unit: 'V', digits: 3 },
  period: { name: 'time from one repeat to the next', unit: 'ms', digits: 2 },
  'fall-time': { name: 'time to fall to 37 %', unit: 'ms', digits: 2 },
}
/** Without zeros at the end, which would look more exact than the reading is */
const short = (value: number, unit: string) => `${value} ${unit}`

const push = (name: string) => ({
  min: 0,
  max: 10,
  step: 1,
  value: 0,
  show: (value: number) => (value ? `${value} of 10` : `${name} stands still`),
})
export const MOTION = {
  'air-track': {
    name: 'air track',
    about:
      'A long track with small holes. Air comes out of them, so two carts float almost without friction. A spring at each end pushes its cart toward the other one. Each cart has a flag 10 centimeters long, and light gates measure how long the flag takes to pass, before and after the carts meet.',
    controls: [
      { type: 'switch', property: 'on', name: 'air', on: false },
      number('mass-1', 'mass of the red cart', { min: 0.1, max: 0.6, step: 0.05, value: 0.2, unit: 'kg' }),
      number('push-1', 'push on the red cart', push('it')),
      number('mass-2', 'mass of the blue cart', { min: 0.1, max: 0.6, step: 0.05, value: 0.2, unit: 'kg' }),
      number('push-2', 'push on the blue cart', push('it')),
      choice('bumpers', 'bumpers', ['springs', 'clay']),
    ],
    accepts: [TO_LOG],
  },
  oscilloscope: {
    name: 'oscilloscope',
    about: `A box with a screen that draws a voltage over time. The screen has ${SQUARES.across} squares across and ${SQUARES.up} squares up. You choose what one square stands for, and you can read it to a tenth of a square.`,
    holds: { action: 'connect', only: ['sensor'], capacity: 1 },
    controls: [
      number('volts', 'one square up', {
        min: 0,
        max: VOLTS.length - 1,
        step: 1,
        value: VOLTS.length - 1,
        show: (value) => `${VOLTS[value]} V`,
      }),
      number('time', 'one square across', {
        min: 0,
        max: TIMES.length - 1,
        step: 1,
        value: TIMES.length - 1,
        show: (value) => `${TIMES[value]} ms`,
      }),
    ],
    accepts: [TO_LOG],
  },
  sensor: {
    name: 'sensor',
    about: (values) => signalOf(values).about,
    movable: true,
  },
} satisfies Record<string, Equipment>

export function simulateMotion(world: World): void {
  const isOn = (id: string) => world.value(id, 'on') === true
  logRigs(world, {
    'air-track': {
      channels: TIMED,
      setup: ({ id, read }) =>
        `red ${read('mass-1')} kg, blue ${read('mass-2')} kg, ${String(world.value(id, 'bumpers'))}`,
      refuse: ({ id, read }) =>
        !isOn(id)
          ? 'Switch on the air first.'
          : read('push-1') + read('push-2') === 0
            ? 'Give one of the carts a push first.'
            : undefined,
    },
    oscilloscope: {
      channels: DRAWN,
      setup: ({ read }) =>
        `one square is ${VOLTS[read('volts')]} V up and ${TIMES[read('time')]} ms across`,
      refuse(rig) {
        if (!rig.on()) return 'Connect a sensor first.'
        const isEmpty = Object.keys(DRAWN).every((property) => world.value(rig.id, property) === 'none')
        return isEmpty ? 'Nothing on the screen can be read. Change what one square stands for.' : undefined
      },
    },
  })
  const timed = rounding(TIMED)
  runModels(world, MOTION, ({ id, equipment, read, show, say, on }) => {
    if (equipment === 'air-track') {
      const [speed1, speed2] = [
        launch(read('push-1'), read('mass-1')),
        -launch(read('push-2'), read('mass-2')),
      ]
      show({ ...nothing(TIMED), 'way-1': 'none', 'way-2': 'none' })
      if (!isOn(id)) return say('the air is off, and the carts sit on the track')
      if (!speed1 && !speed2) return say('the carts float and stand still')
      const after = meet(read('mass-1'), speed1, read('mass-2'), speed2, String(world.value(id, 'bumpers')))
      const pass = (property: keyof typeof TIMED, speed: number) => {
        // Slower than this, a cart does not reach its gate.
        if (Math.abs(speed) < 0.01) return undefined
        const ms = timed({ [property]: (FLAG / Math.abs(speed)) * 1000 } as never)[property]
        show({ [property]: ms })
        return { ms: asText(TIMED[property], ms), way: speed > 0 ? 'right' : 'left' }
      }
      const told = (['red', 'blue'] as const).map((cart, i) => {
        const before = pass(i ? 'before-2' : 'before-1', i ? speed2 : speed1)
        const later = pass(i ? 'after-2' : 'after-1', after[i]!)
        show({ [`way-${i + 1}`]: later?.way ?? 'still' })
        return `the ${cart} cart ${before ? `passes its gate in ${before.ms}` : 'stands still'} before they meet, and afterwards ${later ? `goes to the ${later.way} and takes ${later.ms}` : 'stands still'}`
      })
      say(told.join('. ').replace('. t', '. T'))
    }
    if (equipment === 'oscilloscope') {
      const [volts, ms] = [VOLTS[read('volts')]!, TIMES[read('time')]!]
      show({ ...nothing(DRAWN), 'volts-per-square': volts, 'ms-per-square': ms })
      const sensor = on()
      if (!sensor) return say('nothing is connected, and the line is flat')
      const signal = signalOf(sensor.values)
      const seen = readScope(signal, volts, ms)
      if (seen.isFlat) return say('the line looks flat')
      const tidy = (value: number) => Number(value.toFixed(3))
      const isDecay = signal.shape === 'decay'
      if (!seen.isTooHigh) show({ height: tidy(seen.height) })
      if (!seen.isTooLong && !seen.isTooClose) show({ [isDecay ? 'fall-time' : 'period']: tidy(seen.time) })
      const looks = {
        wave: 'a smooth wave',
        square: 'a line that jumps up and down',
        decay: 'a line that falls fast at first and then ever more slowly',
        pulses: 'a row of short pulses',
      }[signal.shape]
      say(
        [
          `the screen shows ${looks}`,
          seen.isTooHigh
            ? 'it goes past the edge of the screen'
            : `it is ${short(tidy(seen.height), 'V')} high`,
          seen.isTooClose
            ? isDecay
              ? 'it falls too fast to read'
              : 'the repeats are too close together to read'
            : seen.isTooLong
              ? isDecay
                ? 'it has not fallen to 37 % at the end of the screen'
                : 'the screen is too short for one repeat'
              : isDecay
                ? `it falls to 37 % in ${short(tidy(seen.time), 'ms')}`
                : `it repeats after ${short(tidy(seen.time), 'ms')}`,
        ].join(', and '),
      )
    }
  })
}
