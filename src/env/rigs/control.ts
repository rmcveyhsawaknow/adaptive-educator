import type { Equipment, Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { choice, number, runModels } from '../lab/model-table'
import { asText, logRigs, rounding, TO_LOG, within } from './logger'

// A tank whose level is held by a controller, or by rules that the learner writes. No three.js here.

/** The tank is 100 cm high. Areas in cm², flows in cm³/s and times in s. */
const TANK = { height: 100, area: 500, pump: 800, start: 20 }
/** The outlet lets out 300 cm³/s at 50 cm. Half way through, someone opens a second tap. */
const OUTLET = 300 / Math.sqrt(50)
export const TRIAL = { seconds: 400, tap: 200, more: 0.25 }
/** How slowly the pump and the level sensor follow */
const LAG = { pump: 3, sensor: 3 }
const STEP = 0.1

export interface Rule {
  when: 'below' | 'above'
  level: number
  pump: number
}
export interface Controller {
  setpoint: number
  gain: number
  integral: number
  derivative: number
  /** Instead of the controller. All are read from top to bottom, again and again. */
  rules?: readonly Rule[]
  /** The lines of a microcontroller, instead of the controller. They run from top to bottom, again and again. */
  program?: readonly Line[]
  /** When someone presses the stop button, and when the wire of the level sensor breaks, in s */
  stopAt?: number
  breaksAt?: number
}
/** One line of a program: if a pin reads below or above a number, set an output. */
export interface Line {
  pin: 'level' | 'float-switch' | 'stop-button'
  when: 'below' | 'above'
  reading: number
  output: 'pump' | 'lamp'
  value: number
}
/** The float switch closes at this level, in cm. */
const FLOAT = 95
/** With a broken wire no current comes, which would stand for a level of -25 cm. */
const BROKEN = -25
/** The level comes as 4 to 20 mA through 250 Ω, so as 1 to 5 V, and the pin turns 0 to 5 V into 0 to 1023. */
export const rawOf = (level: number) => Math.round(((1 + level / 25) / 5) * 1023)
export interface Trial {
  /** Once a second: the level in cm and the pump in percent */
  levels: number[]
  pumps: number[]
  /** Whether the alarm lamp is lit at the end */
  lamp: boolean
}

export function runTank({
  setpoint,
  gain,
  integral,
  derivative,
  rules,
  program,
  stopAt = Infinity,
  breaksAt = Infinity,
}: Controller): Trial {
  let [level, seen, flow, sum, order] = [TANK.start, TANK.start, 0, 0, 0]
  let [before, lamp] = [seen, 0]
  const [levels, pumps]: [number[], number[]] = [[level], [0]]
  for (let n = 1; n <= TRIAL.seconds / STEP; n++) {
    const now = n * STEP
    if (now >= breaksAt) seen = BROKEN
    if (program) {
      const pins = {
        level: rawOf(seen),
        'float-switch': level >= FLOAT ? 1 : 0,
        'stop-button': now >= stopAt ? 1 : 0,
      }
      // An output keeps its value until another line sets it.
      for (const { pin, when, reading, output, value } of program)
        if (when === 'below' ? pins[pin] < reading : pins[pin] > reading) {
          if (output === 'pump') order = (value / 255) * 100
          else lamp = value
        }
    } else if (rules) {
      // The pump keeps its last setting when no rule fits. When several fit, the last one counts.
      for (const { when, level: limit, pump } of rules)
        if (when === 'below' ? seen < limit : seen > limit) order = pump
    } else {
      const error = setpoint - seen
      const wish = gain * error + sum - derivative * ((seen - before) / STEP)
      order = Math.min(100, Math.max(0, wish))
      // It stops adding up while the pump can do no more.
      if (wish === order || Math.sign(error) !== Math.sign(wish - order)) sum += integral * error * STEP
    }
    before = seen
    flow += (((order / 100) * TANK.pump - flow) * STEP) / LAG.pump
    const isMore = now > TRIAL.tap
    const out = OUTLET * (isMore ? 1 + TRIAL.more : 1) * Math.sqrt(level)
    level = Math.min(TANK.height, Math.max(0, level + ((flow - out) / TANK.area) * STEP))
    seen += ((level - seen) * STEP) / LAG.sensor
    if (n % Math.round(1 / STEP) === 0) {
      levels.push(level)
      pumps.push(order)
    }
  }
  return { levels, pumps, lamp: lamp > 0 }
}

const NEAR = 2
/** What a trial tells about the settings. Everything but the last two is from before the second tap opens. */
export function judge({ levels, pumps }: Pick<Trial, 'levels' | 'pumps'>, setpoint: number) {
  const first = levels.slice(0, TRIAL.tap + 1)
  const late = first.slice(-40)
  const lastOff = first.findLastIndex((level) => Math.abs(level - setpoint) > NEAR)
  return {
    overshoot: Math.max(0, Math.max(...first) - setpoint),
    /** How far the level stays off, on average, at the end */
    offset: late.reduce((sum, level) => sum + level, 0) / late.length - setpoint,
    /** From the lowest to the highest level at the end */
    swing: Math.max(...late) - Math.min(...late),
    'settling-time': lastOff + 1 > TRIAL.tap - late.length ? undefined : lastOff + 1,
    dip: setpoint - Math.min(...levels.slice(TRIAL.tap)),
    starts: pumps.filter((pump, i) => pump > 0 && i > 0 && pumps[i - 1] === 0).length,
  }
}
const HELD = {
  overshoot: { name: 'overshoot', unit: 'cm', digits: 1 },
  offset: { name: 'off the target at the end', unit: 'cm', digits: 1 },
  swing: { name: 'swing at the end', unit: 'cm', digits: 1 },
  'settling-time': { name: 'time to settle', unit: 's', digits: 0 },
  dip: { name: 'below the target after the second tap opens', unit: 'cm', digits: 1 },
  starts: { name: 'starts of the pump', unit: '', digits: 0 },
}
const MOST_RULES = 6

const MOST_LINES = 8
const PINS = {
  level: 'A0, the level sensor',
  'float-switch': 'D2, the float switch',
  'stop-button': 'D4, the stop button',
}
const OUTPUTS = { pump: 'D9, the pump', lamp: 'D10, the alarm lamp' }
const pinChoice = (property: string, name: string, options: Record<string, string>) => ({
  type: 'choice' as const,
  property,
  name,
  options: Object.entries(options).map(([value, label]) => ({ value, label })),
  value: Object.keys(options)[0]!,
})
/** When things go wrong in a trial, in s. 0 is never. */
const faultsOf = (values: Values = {}) => {
  const at = (name: string) => within(values[name], 0, 0, TRIAL.seconds) || undefined
  return { stopAt: at('stop-at'), breaksAt: at('wire-breaks-at') }
}

export const CONTROL = {
  microcontroller: {
    name: 'microcontroller',
    about: `A small computer on a green board. Pin A0 reads the level sensor of the tank as a number: 205 stands for an empty tank and 1023 for a full one. Pin D2 reads 1 when a float switch near the top of the tank closes, and D4 reads 1 once the stop button has been pressed. Pin D9 sets the pump from 0 to 255, and D10 the alarm lamp. It runs the lines of its program from top to bottom, again and again, and an output keeps its value until a line sets it.`,
    holds: { action: 'place', only: ['program-line'], capacity: MOST_LINES },
  },
  'program-line': {
    name: 'program line',
    about:
      'One line of a program, such as: if A0 reads below 400, set D9 to 255. You choose the pin, the number, the output and its value.',
    movable: true,
    controls: [
      pinChoice('pin', 'pin to read', PINS),
      choice('when', 'side', ['below', 'above']),
      number('reading', 'number', { min: 0, max: 1023, step: 1, value: 512 }),
      pinChoice('output', 'output to set', OUTPUTS),
      number('value', 'value of the output', { min: 0, max: 255, step: 5, value: 0 }),
    ],
  },
  'tank-rig': {
    name: 'tank with a controller',
    about:
      'A tank, 100 centimeters high, with a pump that fills it and an outlet that is always open. A sensor tells the controller the level, and the controller sets the pump. A trial takes 400 seconds: it starts at 20 centimeters, and at 200 seconds a second tap opens. A screen draws the level and the pump.',
    holds: { action: 'place', only: ['rule-card'], capacity: MOST_RULES },
    controls: [
      { type: 'switch', property: 'on', name: 'trial', on: false },
      choice('controlled-by', 'control', ['settings', 'rules', 'microcontroller']),
      number('setpoint', 'target level', { min: 30, max: 80, step: 5, value: 60, unit: 'cm' }),
      number('gain', 'gain', { min: 0, max: 30, step: 0.5, value: 1, unit: '% for each cm' }),
      number('integral', 'integral setting', { min: 0, max: 2, step: 0.05, value: 0 }),
      number('derivative', 'derivative setting', { min: 0, max: 60, step: 5, value: 0 }),
    ],
    accepts: [TO_LOG],
  },
  'rule-card': {
    name: 'rule card',
    about:
      'A card for the controller, such as: if the level is below 40 centimeters, set the pump to 100 percent. The controller reads its cards from top to bottom, again and again. When no card fits, the pump stays as it is.',
    movable: true,
    controls: [
      choice('when', 'side', ['below', 'above']),
      number('level', 'level', { min: 0, max: 100, step: 5, value: 50, unit: 'cm' }),
      number('pump', 'pump', { min: 0, max: 100, step: 10, value: 0, unit: '%' }),
    ],
  },
} satisfies Record<string, Equipment>

/** The cards on a tank, from top to bottom */
export const rulesOn = (world: World, tank: string): Rule[] =>
  world.things
    .flatMap(({ id }) => {
      const place = world.placeOf(id)
      return place.at === 'on' && place.id === tank ? [{ id, slot: place.slot }] : []
    })
    .sort((a, b) => a.slot - b.slot)
    .map(({ id }) => ({
      when: world.value(id, 'when') as Rule['when'],
      level: Number(world.value(id, 'level')),
      pump: Number(world.value(id, 'pump')),
    }))
const linesOn = (world: World): Line[] => {
  const board = world.things.find(({ equipment }) => equipment === 'microcontroller')
  return world.things
    .flatMap(({ id }) => {
      const place = world.placeOf(id)
      return board && place.at === 'on' && place.id === board.id ? [{ id, slot: place.slot }] : []
    })
    .sort((a, b) => a.slot - b.slot)
    .map(({ id }) => lineOf(world, id))
}
const lineOf = (world: World, id: string): Line => ({
  pin: world.value(id, 'pin') as Line['pin'],
  when: world.value(id, 'when') as Line['when'],
  reading: Number(world.value(id, 'reading')),
  output: world.value(id, 'output') as Line['output'],
  value: Number(world.value(id, 'value')),
})
const NAMES = { level: 'A0', 'float-switch': 'D2', 'stop-button': 'D4', pump: 'D9', lamp: 'D10' }
const wordsOf = ({ pin, when, reading, output, value }: Line) =>
  `if ${NAMES[pin]} reads ${when} ${reading}, set ${NAMES[output]} to ${value}`
export const lineWords = (world: World, id: string) => wordsOf(lineOf(world, id))
export function trialOf(world: World, tank: string): Trial {
  const read = (property: string) => Number(world.value(tank, property))
  return runTank({
    setpoint: read('setpoint'),
    gain: read('gain'),
    integral: read('integral'),
    derivative: read('derivative'),
    ...faultsOf(world.thing(tank).values),
    ...(world.value(tank, 'controlled-by') === 'rules' && { rules: rulesOn(world, tank) }),
    ...(world.value(tank, 'controlled-by') === 'microcontroller' && { program: linesOn(world) }),
  })
}

export function simulateControl(world: World): void {
  logRigs(world, {
    'tank-rig': {
      channels: HELD,
      setup: ({ id, read }) =>
        world.value(id, 'controlled-by') === 'rules'
          ? `${
              rulesOn(world, id)
                .map(({ when, level, pump }) => `${when} ${level} cm: ${pump} %`)
                .join(', ') || 'no rules'
            }, target ${read('setpoint')} cm`
          : world.value(id, 'controlled-by') === 'microcontroller'
            ? `microcontroller with ${linesOn(world).length} lines, target ${read('setpoint')} cm`
            : `gain ${read('gain')}, integral ${read('integral')}, derivative ${read('derivative')}, target ${read('setpoint')} cm`,
      refuse: ({ id }) => (world.value(id, 'on') ? undefined : 'Switch on the trial first.'),
    },
  })
  const held = rounding(HELD)
  runModels(world, CONTROL, ({ id, equipment, read, show, say }) => {
    if (equipment === 'rule-card') {
      const [when, level, pump] = ['when', 'level', 'pump'].map((property) => world.value(id, property))
      say(`it says: if the level is ${when} ${level} cm, set the pump to ${pump} %`)
    }
    if (equipment === 'program-line') {
      const place = world.placeOf(id)
      say(
        `${place.at === 'on' ? `it is line ${place.slot + 1}, and says` : 'it says'}: ${lineWords(world, id)}`,
      )
    }
    if (equipment === 'microcontroller') {
      const lines = linesOn(world).map((line) => wordsOf(line))
      const isRunning = world.things.some(
        (thing) =>
          thing.equipment === 'tank-rig' &&
          world.value(thing.id, 'on') === true &&
          world.value(thing.id, 'controlled-by') === 'microcontroller',
      )
      say(
        `${lines.length ? `its program says, from top to bottom: ${lines.join('; ')}` : 'it has no program yet'}${isRunning ? '. The trial ran again with it, so look at the tank' : ''}`,
      )
    }
    if (equipment !== 'tank-rig') return
    if (world.value(id, 'on') !== true) {
      for (const property of Object.keys(HELD)) show({ [property]: 'none' })
      show({ overflows: false, highest: 'none', 'pump-at-end': 'none', 'lamp-at-end': 'none' })
      return say('the trial has not started. The level is 20 cm')
    }
    const trial = trialOf(world, id)
    const { 'settling-time': settled, ...rest } = judge(trial, read('setpoint'))
    const shown = held({ ...rest, 'settling-time': settled ?? 0 })
    const highest = Math.max(...trial.levels)
    const overflows = highest >= TANK.height
    const [pumpAtEnd, level] = [Math.round(trial.pumps.at(-1)!), Math.round(trial.levels.at(-1)!)]
    show({ highest: Math.round(highest), 'pump-at-end': pumpAtEnd, 'lamp-at-end': trial.lamp })
    show({ ...shown, ...(settled === undefined && { 'settling-time': 'none' }), overflows })
    say(
      [
        settled === undefined
          ? shown.swing > 2 * NEAR
            ? `the level has not come to rest when the second tap opens, and still swings by ${asText(HELD.swing, shown.swing)}`
            : `the level comes to rest ${asText(HELD.offset, Math.abs(shown.offset))} ${shown.offset < 0 ? 'below' : 'above'} the target`
          : `the level settles after ${asText(HELD['settling-time'], shown['settling-time'])}`,
        `it goes ${asText(HELD.overshoot, shown.overshoot)} past the target`,
        `when the second tap opens it falls to ${asText(HELD.dip, Math.abs(shown.dip))} ${shown.dip < 0 ? 'above' : 'below'} the target`,
        ...(overflows ? ['the tank runs over'] : []),
        `the pump starts ${shown.starts} ${shown.starts === 1 ? 'time' : 'times'}`,
        `at the end the pump is at ${pumpAtEnd} % and the level at ${level} cm${trial.lamp ? ', and the alarm lamp is lit' : ''}`,
      ].join(', '),
    )
  })
}
