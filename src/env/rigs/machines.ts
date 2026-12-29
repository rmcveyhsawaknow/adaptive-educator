import type { Equipment, Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { choice, number, runModels } from '../lab/model-table'
import { asText, logRigs, rounding, TO_LOG, within } from './logger'

// A rotor to balance, a heat exchanger to size, a motor on a brake and a transformer. No three.js here.

const { PI } = Math

// --- The rotor ---

/** Its mass in kg, the radius of the weights in m, and its damping */
const ROTOR = { mass: 20, radius: 0.1, damping: 0.1 }
export const rotorOf = (values: Values = {}) => ({
  /** The hidden heavy spot, in grams at the radius of the weights and in degrees */
  heavy: within(values.heavy, 12, 0, 30),
  at: values['heavy-at'] ?? 120,
  /** The speed in rpm at which the stand swings most */
  critical: within(values.critical, 1500, 300, 10000),
})
/** How fast the bearings shake in mm/s (root mean square), and where on the rotor the high spot is, in degrees */
export function shake(values: Values | undefined, speed: number, mass: number, angle: number) {
  const { heavy, at, critical } = rotorOf(values)
  const rad = PI / 180
  const x = heavy * Math.cos(at * rad) + mass * Math.cos(angle * rad)
  const y = heavy * Math.sin(at * rad) + mass * Math.sin(angle * rad)
  const ratio = speed / critical
  const [stiff, damped] = [1 - ratio ** 2, 2 * ROTOR.damping * ratio]
  const swing = ((Math.hypot(x, y) * ROTOR.radius) / ROTOR.mass) * (ratio ** 2 / Math.hypot(stiff, damped))
  // The high spot lags behind the heavy spot, by a quarter turn at the critical speed and by half a turn far above it.
  const lag = Math.atan2(damped, stiff) / rad
  return {
    vibration: (swing * ((speed * 2 * PI) / 60)) / Math.SQRT2,
    'high-spot': (((Math.atan2(y, x) / rad - lag) % 360) + 360) % 360,
  }
}
const SHAKEN = {
  vibration: { name: 'vibration', unit: 'mm/s', digits: 1 },
  'high-spot': { name: 'high spot', unit: '°', digits: 0 },
}

// --- The heat exchanger ---

/** Of water, in kJ for each kg and K */
const HEAT = 4.186
/** Inside width of a tube in m */
const TUBE = 0.02
export interface Exchanger {
  tubes: number
  length: number
  hotFlow: number
  coldFlow: number
  isCounter: boolean
  hotIn: number
  coldIn: number
}
export function exchange({ tubes, length, hotFlow, coldFlow, isCounter, hotIn, coldIn }: Exchanger) {
  const area = tubes * PI * TUBE * length
  // How well each side passes on its heat, in W for each m² and K. Faster water does it better.
  const speed = hotFlow / (1000 * tubes * (PI / 4) * TUBE ** 2)
  const [inside, outside] = [4200 * speed ** 0.8, 1300 * coldFlow ** 0.6]
  const passes = 1 / (1 / inside + 1 / outside)
  const [small, large] = [Math.min(hotFlow, coldFlow) * HEAT, Math.max(hotFlow, coldFlow) * HEAT]
  const [units, ratio] = [(passes * area) / 1000 / small, small / large]
  const share = isCounter
    ? ratio > 0.999
      ? units / (1 + units)
      : (1 - Math.exp(-units * (1 - ratio))) / (1 - ratio * Math.exp(-units * (1 - ratio)))
    : (1 - Math.exp(-units * (1 + ratio))) / (1 + ratio)
  const heat = share * small * (hotIn - coldIn)
  return {
    area,
    heat,
    'hot-out': hotIn - heat / (hotFlow * HEAT),
    'cold-out': coldIn + heat / (coldFlow * HEAT),
  }
}
const HEATED = {
  'hot-out': { name: 'hot water out', unit: '°C', digits: 1 },
  'cold-out': { name: 'cold water out', unit: '°C', digits: 1 },
  heat: { name: 'heat passed on', unit: 'kW', digits: 1 },
  area: { name: 'area of the tubes', unit: 'm²', digits: 2 },
}
const tempsOf = (values: Values = {}) => ({
  hotIn: within(values['hot-in'], 80, 30, 95),
  coldIn: within(values['cold-in'], 15, 1, 29),
})

// --- The motor ---

/** One phase of a 1.5 kW motor with 4 poles, for 230 V between lines at 60 Hz. In ohms, with W lost to friction. */
const MOTOR = { volts: 230 / Math.sqrt(3), r1: 1.3, x1: 1.9, r2: 1.0, x2: 1.9, xm: 55, drag: 40 }
/** Its state at one slip */
function motorAt(frequency: number, slip: number) {
  const share = frequency / 60
  const { r1, r2 } = MOTOR
  const [x1, x2, xm] = [MOTOR.x1 * share, MOTOR.x2 * share, MOTOR.xm * share]
  // The drive lowers the voltage with the frequency.
  const volts = MOTOR.volts * share
  // The rotor beside the magnetizing branch, and then the stator
  const [a, b] = [r2 / slip, x2 + xm]
  const size = a * a + b * b
  const [re, im] = [(a * xm * xm) / size, (xm * (a * a + x2 * b)) / size]
  const [r, x] = [r1 + re, x1 + im]
  const current = volts / Math.hypot(r, x)
  const gap = 3 * current ** 2 * re
  const synchronous = (2 * PI * frequency) / 2
  return {
    current,
    input: 3 * current ** 2 * r,
    factor: r / Math.hypot(r, x),
    torque: gap / synchronous,
    synchronous,
  }
}
export function runMotor(frequency: number, brake: number) {
  const friction = (MOTOR.drag * (frequency / 60) ** 2) / ((2 * PI * frequency) / 2)
  let peak = 0.001
  for (let slip = 0.001; slip <= 1; slip += 0.001)
    if (motorAt(frequency, slip).torque > motorAt(frequency, peak).torque) peak = slip
  if (motorAt(frequency, peak).torque < brake + friction) return undefined
  let [low, high] = [1e-6, peak]
  for (let i = 0; i < 50; i++) {
    const middle = (low + high) / 2
    if (motorAt(frequency, middle).torque < brake + friction) low = middle
    else high = middle
  }
  const { current, input, factor, synchronous } = motorAt(frequency, high)
  const turning = synchronous * (1 - high)
  return {
    speed: (turning * 60) / (2 * PI),
    current,
    'power-in': input,
    'power-out': brake * turning,
    'power-factor': factor,
  }
}
const MOTORED = {
  speed: { name: 'speed', unit: 'rpm', digits: 0 },
  current: { name: 'current', unit: 'A', digits: 2 },
  'power-in': { name: 'electric power in', unit: 'W', digits: 0 },
  'power-factor': { name: 'power factor', unit: '', digits: 2 },
}

// --- The transformer ---

export const PRIMARY = 200
/** The windings waste a little, and the core takes a small current of its own. */
export function transform(volts: number, turns: number, load: number) {
  const ratio = turns / PRIMARY
  const output = (volts * ratio) / (1 + (0.6 * ratio ** 2) / load)
  const current = output / load
  return {
    'output-voltage': output,
    'output-current': current,
    'input-current': current * ratio + (0.08 * volts) / 120,
  }
}
const TRANSFORMED = {
  'output-voltage': { name: 'voltage out', unit: 'V', digits: 1 },
  'output-current': { name: 'current out', unit: 'A', digits: 2 },
  'input-current': { name: 'current in', unit: 'A', digits: 2 },
}

const turning = (what: string) => ({
  gear: ['safety-goggles'],
  why: `${what} turns fast, and a loose part can fly off.`,
})
export const MACHINES = {
  'rotor-rig': {
    name: 'rotor rig',
    about:
      'A steel rotor on two bearings, driven by a belt. It has a heavy spot that you cannot see. A ring of holes, 10 centimeters from the middle, takes one small weight. Sensors show how much the bearings shake, and the angle on the rotor where it swings out most.',
    needs: turning('The rotor'),
    controls: [
      { type: 'switch', property: 'on', name: 'rotor', on: false },
      number('speed', 'speed', { min: 600, max: 3000, step: 100, value: 900, unit: 'rpm' }),
      number('mass', 'weight', { min: 0, max: 30, step: 1, value: 0, unit: 'g' }),
      number('angle', 'angle of the weight', { min: 0, max: 345, step: 15, value: 0, unit: '°' }),
    ],
    accepts: [TO_LOG],
  },
  'heat-exchanger': {
    name: 'heat exchanger',
    about: (values) => {
      const { hotIn, coldIn } = tempsOf(values)
      return `A steel shell with a bundle of thin tubes inside, each 2 centimeters wide. Hot water comes in at ${hotIn} °C and runs through the tubes. Cold water comes in at ${coldIn} °C and runs around them.`
    },
    controls: [
      number('tubes', 'number of tubes', { min: 10, max: 60, step: 5, value: 20 }),
      number('length', 'length of the tubes', { min: 0.5, max: 3, step: 0.25, value: 1, unit: 'm' }),
      number('hot-flow', 'flow of the hot water', { min: 0.2, max: 2, step: 0.1, value: 1, unit: 'kg/s' }),
      number('cold-flow', 'flow of the cold water', {
        min: 0.2,
        max: 2,
        step: 0.1,
        value: 1,
        unit: 'kg/s',
      }),
      choice('direction', 'direction of the cold water', [
        'against the hot water',
        'along with the hot water',
      ]),
    ],
    accepts: [TO_LOG],
  },
  'motor-brake': {
    name: 'motor on a brake',
    about:
      'A three-phase motor with 4 poles, for 230 volts and 1.5 kilowatts. A drive sets its frequency, and a brake holds its shaft back with the torque you choose. A scope shows the voltage and the current of one phase.',
    needs: turning('The shaft'),
    controls: [
      { type: 'switch', property: 'on', name: 'motor', on: false },
      number('frequency', 'frequency', { min: 20, max: 60, step: 5, value: 60, unit: 'Hz' }),
      number('torque', 'torque of the brake', { min: 0, max: 30, step: 0.5, value: 0, unit: 'N·m' }),
    ],
    accepts: [TO_LOG],
  },
  transformer: {
    name: 'transformer',
    about: `Two windings on one iron core, below a clear cover. The first one has ${PRIMARY} turns. You choose how many the second one has, and what it feeds.`,
    controls: [
      number('voltage', 'voltage in', { min: 0, max: 120, step: 10, value: 0, unit: 'V' }),
      number('turns', 'turns of the second winding', { min: 50, max: 600, step: 50, value: 200 }),
      number('load', 'resistance of the load', { min: 50, max: 500, step: 10, value: 100, unit: 'Ω' }),
    ],
    accepts: [TO_LOG],
  },
} satisfies Record<string, Equipment>

export function simulateMachines(world: World): void {
  const isOn = (id: string) => world.value(id, 'on') === true
  const running = (what: string) => ({
    refuse: ({ id }: { id: string }) => (isOn(id) ? undefined : `Switch on the ${what} first.`),
  })
  world.addGuard(({ action, target, property }) =>
    action === 'set' &&
    (property === 'mass' || property === 'angle') &&
    world.thing(target).equipment === 'rotor-rig' &&
    isOn(target)
      ? { message: 'Switch off the rotor first. Never reach for a part that turns.', unsafe: true }
      : null,
  )
  world.addGuard(({ action, target, property }) =>
    action === 'set' &&
    property === 'turns' &&
    world.thing(target).equipment === 'transformer' &&
    Number(world.value(target, 'voltage')) > 0
      ? { message: 'Set the voltage to 0 first. Never touch a winding that is live.', unsafe: true }
      : null,
  )
  /** Motors whose overload switch has opened */
  const tripped = new Set<string>()
  logRigs(world, {
    'rotor-rig': {
      channels: SHAKEN,
      setup: ({ read }) =>
        `${read('speed')} rpm, ${read('mass') ? `${read('mass')} g at ${read('angle')}°` : 'no weight'}`,
      ...running('rotor'),
    },
    'heat-exchanger': {
      channels: HEATED,
      setup: ({ id, read }) =>
        `${read('tubes')} tubes of ${read('length')} m, hot ${read('hot-flow')} and cold ${read('cold-flow')} kg/s, cold ${String(world.value(id, 'direction')).startsWith('against') ? 'against' : 'along with'} hot`,
    },
    'motor-brake': {
      channels: MOTORED,
      setup: ({ read }) => `${read('torque')} N·m at ${read('frequency')} Hz`,
      refuse: ({ id }) =>
        !isOn(id)
          ? 'Switch on the motor first.'
          : world.value(id, 'stalled')
            ? 'The motor stands still, and its overload switch is open. Switch it off, set less torque, and switch it on again.'
            : undefined,
    },
    transformer: {
      channels: TRANSFORMED,
      setup: ({ read }) => `${read('voltage')} V in, ${read('turns')} turns, ${read('load')} Ω`,
    },
  })
  const [shaken, heated, motored, transformed] = [
    rounding(SHAKEN),
    rounding(HEATED),
    rounding(MOTORED),
    rounding(TRANSFORMED),
  ]
  runModels(world, MACHINES, ({ id, equipment, read, show, say }) => {
    const { values } = world.thing(id)
    if (equipment === 'rotor-rig') {
      if (!isOn(id)) {
        show({ vibration: 'none', 'high-spot': 'none' })
        return say(
          read('mass')
            ? `it stands still, with a weight of ${read('mass')} g at ${read('angle')}°`
            : 'it stands still, without a weight',
        )
      }
      const shown = shaken(shake(values, read('speed'), read('mass'), read('angle')))
      const [turn, isBalanced] = [shown['high-spot'] % 360, shown.vibration < 0.1]
      show({ ...shown, 'high-spot': isBalanced ? 'none' : turn })
      say(
        isBalanced
          ? 'it turns, and the sensors feel nothing'
          : `the bearings shake with ${asText(SHAKEN.vibration, shown.vibration)}, and the high spot is at ${turn}°`,
      )
    }
    if (equipment === 'heat-exchanger') {
      const { hotIn, coldIn } = tempsOf(values)
      const shown = heated(
        exchange({
          tubes: read('tubes'),
          length: read('length'),
          hotFlow: read('hot-flow'),
          coldFlow: read('cold-flow'),
          isCounter: world.value(id, 'direction') === 'against-the-hot-water',
          hotIn,
          coldIn,
        }),
      )
      show(shown)
      say(
        `the hot water leaves at ${asText(HEATED['hot-out'], shown['hot-out'])} and the cold water at ${asText(HEATED['cold-out'], shown['cold-out'])}. The tubes have ${asText(HEATED.area, shown.area)} and pass on ${asText(HEATED.heat, shown.heat)}`,
      )
    }
    if (equipment === 'motor-brake') {
      if (!isOn(id)) tripped.delete(id)
      const found = isOn(id) && !tripped.has(id) ? runMotor(read('frequency'), read('torque')) : undefined
      if (isOn(id) && !found) tripped.add(id)
      show({ stalled: isOn(id) && !found })
      if (!found) {
        for (const property of Object.keys(MOTORED)) show({ [property]: 'none' })
        show({ 'power-out': 0, efficiency: 0 })
        return say(
          isOn(id)
            ? 'the brake was stronger than the motor. The shaft stands still, and the overload switch has opened. It closes again when you switch the motor off'
            : 'the motor is off',
        )
      }
      const { 'power-out': out, ...rest } = found
      const shown = motored(rest)
      show({
        ...shown,
        'power-out': Math.round(out),
        efficiency: Number(((100 * out) / found['power-in']).toFixed(1)),
      })
      say(
        `it turns at ${asText(MOTORED.speed, shown.speed)}, draws ${asText(MOTORED.current, shown.current)} and takes ${asText(MOTORED['power-in'], shown['power-in'])}, with a power factor of ${shown['power-factor']}`,
      )
    }
    if (equipment === 'transformer') {
      const shown = transformed(transform(read('voltage'), read('turns'), read('load')))
      show(shown)
      say(
        `the second winding gives ${asText(TRANSFORMED['output-voltage'], shown['output-voltage'])} and ${asText(TRANSFORMED['output-current'], shown['output-current'])}, and the first one draws ${asText(TRANSFORMED['input-current'], shown['input-current'])}`,
      )
    }
  })
}
