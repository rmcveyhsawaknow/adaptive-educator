import type { Equipment } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { choice, number, runModels } from '../lab/model-table'
import { asText, logRigs, rounding, TO_LOG } from './logger'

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
}
export interface Trial {
  /** Once a second: the level in cm and the pump in percent */
  levels: number[]
  pumps: number[]
}

export function runTank({ setpoint, gain, integral, derivative, rules }: Controller): Trial {
  let [level, seen, flow, sum, order] = [TANK.start, TANK.start, 0, 0, 0]
  let before = seen
  const [levels, pumps]: [number[], number[]] = [[level], [0]]
  for (let n = 1; n <= TRIAL.seconds / STEP; n++) {
    if (rules) {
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
    const isMore = n * STEP > TRIAL.tap
    const out = OUTLET * (isMore ? 1 + TRIAL.more : 1) * Math.sqrt(level)
    level = Math.min(TANK.height, Math.max(0, level + ((flow - out) / TANK.area) * STEP))
    seen += ((level - seen) * STEP) / LAG.sensor
    if (n % Math.round(1 / STEP) === 0) {
      levels.push(level)
      pumps.push(order)
    }
  }
  return { levels, pumps }
}

const NEAR = 2
/** What a trial tells about the settings. Everything but the last two is from before the second tap opens. */
export function judge({ levels, pumps }: Trial, setpoint: number) {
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

export const CONTROL = {
  'tank-rig': {
    name: 'tank with a controller',
    about:
      'A tank, 100 centimeters high, with a pump that fills it and an outlet that is always open. A sensor tells the controller the level, and the controller sets the pump. A trial takes 400 seconds: it starts at 20 centimeters, and at 200 seconds a second tap opens. A screen draws the level and the pump.',
    holds: { action: 'place', only: ['rule-card'], capacity: MOST_RULES },
    controls: [
      { type: 'switch', property: 'on', name: 'trial', on: false },
      choice('controlled-by', 'control', ['settings', 'rules']),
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
export function trialOf(world: World, tank: string): Trial {
  const read = (property: string) => Number(world.value(tank, property))
  return runTank({
    setpoint: read('setpoint'),
    gain: read('gain'),
    integral: read('integral'),
    derivative: read('derivative'),
    ...(world.value(tank, 'controlled-by') === 'rules' && { rules: rulesOn(world, tank) }),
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
    if (equipment !== 'tank-rig') return
    if (world.value(id, 'on') !== true) {
      for (const property of Object.keys(HELD)) show({ [property]: 'none' })
      show({ overflows: false })
      return say('the trial has not started. The level is 20 cm')
    }
    const trial = trialOf(world, id)
    const { 'settling-time': settled, ...rest } = judge(trial, read('setpoint'))
    const shown = held({ ...rest, 'settling-time': settled ?? 0 })
    const overflows = Math.max(...trial.levels) >= TANK.height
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
      ].join(', '),
    )
  })
  // A card on the tank changes the trial, so the learner hears of that as well.
  world.addEffect(({ action, target }) => {
    const place = action === 'set' && world.thing(target).equipment === 'rule-card' && world.placeOf(target)
    if (!place || place.at !== 'on' || world.value(place.id, 'on') !== true) return undefined
    const note = world.noteOf(place.id)
    return note ? { message: `In the tank, ${note}.` } : undefined
  })
}
