import type { Equipment, Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { number, runModels } from '../lab/model-table'
import { asText, logRigs, nothing, rounding, TO_LOG, within } from './logger'

// Alternating current in a resistor, a coil and a capacitor, and amplifiers with a transistor or an op-amp.
// No three.js here. docs/environments/test-hall.md says what each model leaves out.

// --- Alternating current ---

export interface Loop {
  volts: number
  hertz: number
  /** In Ω, mH and µF. A coil or a capacitor of 0 is taken out, and a wire closes its gap. */
  resistor: number
  coil: number
  capacitor: number
  /** Of the wire in the coil, in Ω */
  wire: number
}
/** Voltages and currents are effective values. The phase is how far the current lags behind the voltage, in degrees. */
export function alternate({ volts, hertz, resistor, coil, capacitor, wire }: Loop) {
  const turn = 2 * Math.PI * hertz
  const [up, down] = [turn * coil * 1e-3, capacitor ? 1 / (turn * capacitor * 1e-6) : 0]
  const real = resistor + (coil ? wire : 0)
  const current = volts / Math.hypot(real, up - down)
  const phase = Math.atan2(up - down, real)
  return {
    current: current * 1000,
    phase: (phase * 180) / Math.PI,
    power: volts * current * Math.cos(phase),
    'resistor-voltage': current * resistor,
    'coil-voltage': coil ? current * Math.hypot(up, wire) : 0,
    'capacitor-voltage': current * down,
  }
}
const FLOWING = {
  current: { name: 'current', unit: 'mA', digits: 1 },
  phase: { name: 'the current lags by', unit: '°', digits: 1 },
  power: { name: 'power', unit: 'W', digits: 3 },
  'resistor-voltage': { name: 'voltage on the resistor', unit: 'V', digits: 2 },
  'coil-voltage': { name: 'voltage on the coil', unit: 'V', digits: 2 },
  'capacitor-voltage': { name: 'voltage on the capacitor', unit: 'V', digits: 2 },
}
const wireOf = (values: Values = {}) => within(values['coil-resistance'], 8, 0, 100)

// --- Amplifiers ---

export const SUPPLY = 12
export interface Stage {
  /** How much larger the output is. Below zero, it is upside down. */
  gain: number
  /** The output without a signal, in V */
  rest: number
  /** How low and how high the output can go, in V */
  low: number
  high: number
}
/** A transistor with its emitter to ground. Base current in µA, and the resistor to the supply in kΩ. */
export function transistorStage(bias: number, load: number, beta: number): Stage & { milliamps: number } {
  const low = 0.2
  const most = (SUPPLY - low) / load
  const milliamps = Math.min(most, (beta * bias) / 1000)
  // Fully open or fully shut, it no longer follows the signal.
  const isStuck = milliamps >= most || milliamps === 0
  return {
    gain: isStuck ? 0 : -(milliamps / 25.9) * load * 1000,
    rest: SUPPLY - milliamps * load,
    low,
    high: SUPPLY,
    milliamps,
  }
}
/** An op-amp with two resistors, in kΩ. It cannot be both strong and fast: gain by frequency stays below 1 MHz. */
export function opAmpStage(feedback: number, input: number, hertz: number): Stage {
  const plain = 1 + feedback / input
  return {
    gain: plain / Math.hypot(1, (hertz * plain) / 1e6),
    rest: 0,
    low: -SUPPLY + 1.5,
    high: SUPPLY - 1.5,
  }
}
/** The output at a moment, in V. The moment counts turns of the signal, and the signal is its height in mV. */
export const outputAt = ({ gain, rest, low, high }: Stage, millivolts: number, turn: number) =>
  Math.min(high, Math.max(low, rest + ((gain * millivolts) / 1000) * Math.sin(2 * Math.PI * turn)))
export function amplify(stage: Stage, millivolts: number) {
  const [top, bottom] = [outputAt(stage, millivolts, 0.25), outputAt(stage, millivolts, 0.75)]
  const swing = Math.abs((stage.gain * millivolts) / 1000)
  return {
    output: Math.abs(top - bottom),
    gain: millivolts ? Math.abs(top - bottom) / ((2 * millivolts) / 1000) : 0,
    clips: stage.rest + swing > stage.high + 1e-9 || stage.rest - swing < stage.low - 1e-9,
  }
}
const LOUDER = {
  output: { name: 'output from top to bottom', unit: 'V', digits: 2 },
  gain: { name: 'output by input', unit: '', digits: 1 },
  'resting-voltage': { name: 'output without a signal', unit: 'V', digits: 2 },
}
const hertzAt = (power: number) => 10 ** power
const hertzWords = (power: number) => (power < 3 ? `${hertzAt(power)} Hz` : `${hertzAt(power - 3)} kHz`)
const betaOf = (values: Values = {}) => within(values.beta, 150, 20, 500)

export const ELECTRONICS = {
  'ac-bench': {
    name: 'alternating current bench',
    about:
      'A source of alternating voltage feeds a resistor, a coil and a capacitor, one after the other. Set the coil or the capacitor to 0 to take it out, and a plain wire closes the gap. The wire of the coil has some resistance of its own. A screen draws the voltage in yellow and the current in blue. Voltages and currents are effective values.',
    controls: [
      number('volts', 'voltage', { min: 0, max: 24, step: 1, value: 0, unit: 'V' }),
      number('hertz', 'frequency', { min: 10, max: 2000, step: 10, value: 60, unit: 'Hz' }),
      number('resistor', 'resistor', { min: 10, max: 1000, step: 10, value: 100, unit: 'Ω' }),
      number('coil', 'coil', { min: 0, max: 200, step: 10, value: 0, unit: 'mH' }),
      number('capacitor', 'capacitor', { min: 0, max: 50, step: 1, value: 0, unit: 'µF' }),
    ],
    accepts: [TO_LOG],
  },
  'amplifier-board': {
    name: 'amplifier board',
    about: `A board with a socket for a transistor or an op-amp, a supply of ${SUPPLY} volts, and a source of small signals. A screen draws the signal and the output.`,
    holds: { action: 'connect', only: ['transistor', 'op-amp'], capacity: 1 },
    controls: [
      number('signal', 'height of the signal', { min: 0, max: 1000, step: 5, value: 10, unit: 'mV' }),
      number('frequency', 'frequency', { min: 2, max: 6, step: 1, value: 3, show: hertzWords }),
    ],
    accepts: [TO_LOG],
  },
  transistor: {
    name: 'transistor',
    about: (values) =>
      `A small black part with three legs, on a card with two resistors. The current through it is about ${betaOf(values)} times the small current into its base. A resistor joins it to the supply, and the output is taken where the two meet.`,
    movable: true,
    controls: [
      number('bias', 'current into the base', { min: 0, max: 50, step: 1, value: 0, unit: 'µA' }),
      number('load', 'resistor to the supply', { min: 0.5, max: 10, step: 0.5, value: 1, unit: 'kΩ' }),
    ],
  },
  'op-amp': {
    name: 'op-amp',
    about:
      'A chip with eight legs, on a card with two resistors. It runs on plus and minus 12 volts. The first resistor brings a part of the output back to its input, and the second one joins that input to ground.',
    movable: true,
    controls: [
      number('feedback', 'resistor from the output', { min: 0, max: 100, step: 1, value: 0, unit: 'kΩ' }),
      number('ground', 'resistor to ground', { min: 1, max: 10, step: 1, value: 1, unit: 'kΩ' }),
    ],
  },
} satisfies Record<string, Equipment>

/** What is in the socket of an amplifier board, with its settings */
export function stageOf(world: World, board: string): Stage | undefined {
  const part = world.things.find(({ id }) => {
    const place = world.placeOf(id)
    return place.at === 'on' && place.id === board
  })
  if (!part) return undefined
  const read = (property: string) => Number(world.value(part.id, property))
  return part.equipment === 'transistor'
    ? transistorStage(read('bias'), read('load'), betaOf(part.values))
    : opAmpStage(read('feedback'), read('ground'), hertzAt(Number(world.value(board, 'frequency'))))
}
export const loopOf = (world: World, id: string): Loop => {
  const read = (property: string) => Number(world.value(id, property))
  return {
    volts: read('volts'),
    hertz: read('hertz'),
    resistor: read('resistor'),
    coil: read('coil'),
    capacitor: read('capacitor'),
    wire: wireOf(world.thing(id).values),
  }
}

export function simulateElectronics(world: World): void {
  logRigs(world, {
    'ac-bench': {
      channels: FLOWING,
      setup: ({ read }) =>
        `${read('volts')} V at ${read('hertz')} Hz, ${read('resistor')} Ω, ${read('coil')} mH, ${read('capacitor')} µF`,
      refuse: ({ read }) => (read('volts') ? undefined : 'Set a voltage first.'),
    },
    'amplifier-board': {
      channels: LOUDER,
      setup(rig) {
        const part = rig.on()!
        const settings = (part.controls ?? []).map((control) => {
          const value = Number(world.value(part.id, control.property))
          return `${control.name} ${value} ${control.type === 'number' ? control.unit : ''}`
        })
        return [
          part.name,
          ...settings,
          `${rig.read('signal')} mV at ${hertzWords(rig.read('frequency'))}`,
        ].join(', ')
      },
      refuse: (rig) => (rig.on() ? undefined : 'Put a transistor or an op-amp into the socket first.'),
    },
  })
  const [flowing, louder] = [rounding(FLOWING), rounding(LOUDER)]
  runModels(world, ELECTRONICS, ({ id, equipment, read, show, say }) => {
    if (equipment === 'ac-bench') {
      if (!read('volts')) {
        show(nothing(FLOWING))
        return say('the voltage is 0, and no current flows')
      }
      const shown = flowing(alternate(loopOf(world, id)))
      show(shown)
      const { phase } = shown
      return say(
        `a current of ${asText(FLOWING.current, shown.current)} flows. It ${phase === 0 ? 'keeps step with' : phase > 0 ? `lags ${Math.abs(phase)}° behind` : `runs ${Math.abs(phase)}° ahead of`} the voltage. There are ${asText(FLOWING['resistor-voltage'], shown['resistor-voltage'])} on the resistor, ${asText(FLOWING['coil-voltage'], shown['coil-voltage'])} on the coil and ${asText(FLOWING['capacitor-voltage'], shown['capacitor-voltage'])} on the capacitor. The power is ${asText(FLOWING.power, shown.power)}`,
      )
    }
    if (equipment !== 'amplifier-board') return
    const stage = stageOf(world, id)
    if (!stage) {
      show({ ...nothing(LOUDER), clips: 'none' })
      return say('the socket is empty')
    }
    const { clips, ...found } = amplify(stage, read('signal'))
    const shown = louder({ ...found, 'resting-voltage': stage.rest })
    show({ ...shown, clips: read('signal') && (shown.output || clips) ? clips : 'none' })
    if (!read('signal')) show({ gain: 'none' })
    say(
      [
        `without a signal the output is at ${asText(LOUDER['resting-voltage'], shown['resting-voltage'])}`,
        !read('signal')
          ? 'there is no signal'
          : shown.output
            ? `with it, the output goes up and down by ${asText(LOUDER.output, shown.output)} in all${stage.gain < 0 ? ', upside down' : ''}`
            : 'the signal does not get through',
        ...(clips ? ['its tips are cut off flat'] : []),
      ]
        .join('. ')
        .replace(/\. ([a-z])/g, (_, letter: string) => `. ${letter.toUpperCase()}`),
    )
  })
}
