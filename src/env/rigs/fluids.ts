import type { Equipment, Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { choice, number, runModels } from '../lab/model-table'
import { asText, logRigs, rounding, TO_LOG, within } from './logger'

// Water that a pump sends round a loop, dye in a glass tube, and models in a wind tunnel. No three.js here.

const { PI } = Math
const GRAVITY = 9.81

// --- The flow bench ---

/** At 3000 turns a minute: the head in m with the valve shut, and the flow in L/s with nothing in the way */
export const PUMPS = {
  small: { head: 12, flow: 1.5, best: 0.5 },
  medium: { head: 22, flow: 4, best: 0.62 },
  large: { head: 40, flow: 10, best: 0.72 },
} as const
export type PumpKind = keyof typeof PUMPS
const FULL_SPEED = 3000
/** Water at 20 °C, in m²/s */
const THIN = 1.0e-6

export interface Loop {
  pump: PumpKind
  speed: number
  /** In percent */
  valve: number
  /** Inside diameter in mm */
  pipe: number
  /** How far up the water goes, how long the pipe is, and how high the pump stands above the water. In m. */
  lift: number
  length: number
  suction: number
}
export const reynolds = (speed: number, width: number, viscosity = THIN) => (speed * width) / viscosity
/** Darcy's friction factor of a smooth plastic pipe */
export function friction(re: number, width: number): number {
  if (re < 2300) return 64 / Math.max(re, 1)
  return 0.25 / Math.log10(1.5e-6 / width / 3.7 + 5.74 / re ** 0.9) ** 2
}
const speedOf = (flow: number, pipe: number) => flow / 1000 / ((PI * (pipe / 1000) ** 2) / 4)
/** What the pump adds, in m, at a flow in L/s */
export const pumpHead = ({ pump, speed }: Pick<Loop, 'pump' | 'speed'>, flow: number) =>
  PUMPS[pump].head * ((speed / FULL_SPEED) ** 2 - (flow / PUMPS[pump].flow) ** 2)
/** What the loop asks for, in m: the lift and all losses */
export function loopHead({ valve, pipe, lift, length }: Loop, flow: number): number {
  const v = speedOf(flow, pipe)
  const width = pipe / 1000
  const losses = 8 + 0.3 / (valve / 100) ** 2.5 + (friction(reynolds(v, width), width) * length) / width
  return lift + (losses * v ** 2) / (2 * GRAVITY)
}
/** The suction head that the pump needs, in m */
const needed = ({ pump }: Loop, flow: number) => 1.5 + 5 * (flow / PUMPS[pump].flow) ** 2
/** What is there: air pressure less vapor, height and friction on the way in */
const available = ({ suction, pipe }: Loop, flow: number) =>
  10.1 - suction - (2.5 * speedOf(flow, pipe) ** 2) / (2 * GRAVITY)

/** The largest flow for which something still holds */
function largest(holds: (flow: number) => boolean, most: number): number {
  if (!holds(1e-6)) return 0
  let [low, high] = [1e-6, most]
  for (let i = 0; i < 50; i++) {
    const middle = (low + high) / 2
    if (holds(middle)) low = middle
    else high = middle
  }
  return low
}

export function runLoop(loop: Loop) {
  const { pump, speed, valve, pipe } = loop
  const most = PUMPS[pump].flow
  const free = valve ? largest((flow) => pumpHead(loop, flow) >= loopHead(loop, flow), most) : 0
  // Bubbles choke the pump at the flow where the suction head runs out.
  const choked = largest((flow) => available(loop, flow) >= needed(loop, flow), most)
  const cavitates = free > choked
  const flow = Math.min(free, choked)
  const share = speed / FULL_SPEED
  // Then it makes only the head that the loop asks for.
  const head = cavitates ? loopHead(loop, flow) : pumpHead(loop, flow)
  const v = speedOf(flow, pipe)
  const best = 0.6 * most
  const bestPower = (GRAVITY * best * pumpHead({ pump, speed: FULL_SPEED }, best)) / PUMPS[pump].best
  const power = bestPower * share ** 3 * (0.45 + (0.55 * flow) / (best * share))
  // The throat is half as wide as the pipe.
  const throat = 4 * v
  return {
    flow,
    head,
    velocity: v,
    reynolds: reynolds(v, pipe / 1000),
    venturi: (((throat / 0.98) ** 2 * (1 - 1 / 16)) / 2) * 0.998,
    power,
    efficiency: (100 * GRAVITY * flow * head) / power,
    'suction-head': available(loop, flow),
    'suction-needed': needed(loop, flow),
    cavitates,
  }
}
/** The tank at the end is timed until this much is in it, in L. */
const TANK = 50
const FLOWS = {
  flow: { name: 'flow meter', unit: 'L/s', digits: 3 },
  'fill-time': { name: `time to fill ${TANK} L`, unit: 's', digits: 1 },
  venturi: { name: 'pressure difference at the venturi', unit: 'kPa', digits: 2 },
  head: { name: 'head of the pump', unit: 'm', digits: 1 },
  power: { name: 'power into the pump', unit: 'W', digits: 0 },
  'suction-head': { name: 'suction head', unit: 'm', digits: 1 },
  'suction-needed': { name: 'suction head that the pump needs', unit: 'm', digits: 1 },
}

// --- Dye in a tube ---

const TUBE = 0.02
/** In m²/s, by the temperature in °C */
export const viscosityAt = (temperature: number) =>
  1.78e-6 / (1 + 0.0337 * temperature + 0.000221 * temperature ** 2)
export const patternAt = (re: number) => (re < 2300 ? 'smooth' : re < 4000 ? 'changing' : 'rough')
const PATTERNS = {
  smooth: 'the dye runs as one thin straight line',
  changing: 'the dye line waves and breaks up for a moment, and then comes back',
  rough: 'the dye mixes with all the water at once',
}
const DYED = {
  temperature: { name: 'water', unit: '°C', digits: 0 },
  speed: { name: 'speed', unit: 'cm/s', digits: 0 },
}

// --- The wind tunnel ---

/** In kg/m³ and m²/s */
const AIR = { density: 1.2, thickness: 1.5e-5 }
/** 15 cm from front to back and 40 cm from wall to wall */
export const WING = { chord: 0.15, area: 0.06, stall: 14 }
/** Of a cambered wing between two walls */
export function wingAt(angle: number): { lift: number; drag: number; stalled: boolean } {
  const { stall } = WING
  const peak = 0.1 * (stall + 2)
  const stalled = angle > stall
  // Lift bends off just before the stall, and then falls.
  const lift = stalled
    ? 0.75 + (peak - 0.12 - 0.75) * Math.exp(-(angle - stall) / 2.2)
    : 0.1 * (angle + 2) - (angle > 10 ? 0.12 * ((angle - 10) / (stall - 10)) ** 2 : 0)
  const drag = 0.009 + 0.0055 * lift ** 2 + (stalled ? 0.05 + 0.017 * (angle - stall) : 0)
  return { lift, drag, stalled }
}
/** All are 10 cm across. Drag coefficients for their front area at the speeds of this tunnel. */
export const BODIES = {
  ball: { drag: 0.47, area: 0.00785 },
  disc: { drag: 1.17, area: 0.00785 },
  cube: { drag: 1.05, area: 0.01 },
  teardrop: { drag: 0.05, area: 0.00785 },
} as const
const BLOWN = {
  lift: { name: 'lift', unit: 'N', digits: 2 },
  drag: { name: 'drag', unit: 'N', digits: 3 },
  pressure: { name: 'pressure of the moving air', unit: 'Pa', digits: 1 },
}

/** What a course says about the loop */
const loopOf = (values: Values = {}) => ({
  lift: within(values.lift, 3, 0, 50),
  length: within(values.length, 20, 1, 500),
  suction: within(values.suction, 1, -5, 10),
  error: within(values['meter-error'], 0, -50, 50),
})
const PIPES = [25, 32, 40, 50]
export const FLUIDS = {
  'flow-bench': {
    name: 'flow bench',
    about(values) {
      const { lift, length, suction } = loopOf(values)
      return `Water goes round a loop: from a tank through a pump, a valve, a venturi and ${length} meters of pipe, up ${lift} meters and into a second tank that is timed. The pump stands ${Math.abs(suction)} meters ${suction < 0 ? 'below' : 'above'} the level of the water. The throat of the venturi is half as wide as the pipe.`
    },
    controls: [
      { type: 'switch', property: 'on', name: 'pump', on: false },
      choice('pump', 'pump', ['small', 'medium', 'large']),
      number('speed', 'speed of the pump', { min: 1000, max: 3000, step: 100, value: 3000, unit: 'rpm' }),
      number('valve', 'valve', {
        min: 0,
        max: 100,
        step: 5,
        value: 100,
        show: (value) => (value ? `${value} % open` : 'shut'),
      }),
      {
        type: 'choice',
        property: 'pipe',
        name: 'inside width of the pipe',
        options: PIPES.map((wide) => ({ value: `${wide}-mm`, label: `${wide} mm` })),
        value: '32-mm',
      },
    ],
    accepts: [TO_LOG],
  },
  'dye-tube': {
    name: 'dye tube',
    about:
      'A long glass tube, 2 centimeters wide, with water running through it. A needle lets a thread of blue dye into the middle.',
    controls: [
      number('speed', 'speed of the water', { min: 2, max: 50, step: 1, value: 5, unit: 'cm/s' }),
      number('temperature', 'temperature of the water', {
        min: 10,
        max: 60,
        step: 5,
        value: 20,
        unit: '°C',
      }),
    ],
    accepts: [TO_LOG],
  },
  'wind-tunnel': {
    name: 'wind tunnel',
    about:
      'A long box with a glass side. A fan at the end pulls air through it, and threads of smoke show the way of the air. A balance below the floor measures lift and drag. Air in the hall has a density of 1.2 kilograms in a cubic meter.',
    holds: { action: 'place', only: ['wing-section', 'test-body'], capacity: 1 },
    controls: [number('speed', 'speed of the air', { min: 0, max: 40, step: 1, value: 0, unit: 'm/s' })],
    accepts: [TO_LOG],
  },
  'wing-section': {
    name: 'wing section',
    about:
      'A piece of a wing that reaches from wall to wall. It is 15 centimeters from front to back and 40 centimeters wide, which is 0.06 square meters. Its top is more curved than its underside.',
    movable: true,
    controls: [number('angle', 'angle to the air', { min: -4, max: 20, step: 1, value: 0, unit: '°' })],
  },
  'test-body': {
    name: 'test body',
    about: 'A stand for bodies of different shapes. Each is 10 centimeters across at its widest.',
    movable: true,
    controls: [choice('shape', 'shape', ['ball', 'disc', 'cube', 'teardrop'])],
  },
} satisfies Record<string, Equipment>

export function simulateFluids(world: World): void {
  const isOn = (id: string) => world.value(id, 'on') === true
  logRigs(world, {
    'flow-bench': {
      channels: FLOWS,
      setup: ({ id, read }) =>
        `${world.value(id, 'pump')} pump at ${read('speed')} rpm, valve ${read('valve')} %, pipe ${String(world.value(id, 'pipe')).replace('-', ' ')}`,
      refuse: ({ id }) => (isOn(id) ? undefined : 'Switch on the pump first.'),
    },
    'dye-tube': {
      channels: DYED,
      setup: ({ id }) => PATTERNS[String(world.value(id, 'pattern')) as keyof typeof PATTERNS],
    },
    'wind-tunnel': {
      channels: BLOWN,
      setup({ read, on }) {
        const model = on()!
        const [angle, shape] = ['angle', 'shape'].map((property) => world.value(model.id, property))
        return `${read('speed')} m/s, ${shape ?? `${angle}°`}`
      },
      refuse: ({ on, read }) =>
        !on()
          ? 'Put a model in the wind tunnel first.'
          : read('speed')
            ? undefined
            : 'The air stands still. Set a speed first.',
    },
  })
  const [flows, blown] = [rounding(FLOWS), rounding(BLOWN)]
  runModels(world, FLUIDS, ({ id, equipment, read, show, say, on }) => {
    if (equipment === 'flow-bench') {
      if (!isOn(id)) {
        for (const property of Object.keys(FLOWS)) show({ [property]: 'none' })
        show({ velocity: 0, reynolds: 0, efficiency: 0, cavitates: false })
        return say('the pump is off')
      }
      const { lift, length, suction, error } = loopOf(world.thing(id).values)
      const found = runLoop({
        pump: String(world.value(id, 'pump')) as PumpKind,
        speed: read('speed'),
        valve: read('valve'),
        pipe: parseInt(String(world.value(id, 'pipe'))),
        lift,
        length,
        suction,
      })
      const runs = found.flow > 0.001
      const shown = flows({
        flow: runs ? found.flow * (1 + error / 100) : 0,
        'fill-time': runs ? TANK / found.flow : 0,
        venturi: found.venturi,
        head: found.head,
        power: found.power,
        'suction-head': found['suction-head'],
        'suction-needed': found['suction-needed'],
      })
      show({
        ...shown,
        ...(!runs && { 'fill-time': 'none' }),
        ...(!runs && found.cavitates && { head: 0 }),
        velocity: Number(found.velocity.toFixed(2)),
        reynolds: Math.round(found.reynolds),
        efficiency: Number(found.efficiency.toFixed(1)),
        cavitates: found.cavitates,
      })
      say(
        !runs
          ? found.cavitates
            ? `the pump runs dry. It stands so high above the water that only ${asText(FLOWS['suction-head'], shown['suction-head'])} of suction head are left, and it needs ${asText(FLOWS['suction-needed'], shown['suction-needed'])}`
            : read('valve')
              ? `the pump runs, but it cannot lift the water that high. It makes ${asText(FLOWS.head, shown.head)} of head`
              : 'the valve is shut, and the pump only stirs the water'
          : `the flow meter shows ${asText(FLOWS.flow, shown.flow)}, the pump makes ${asText(FLOWS.head, shown.head)} of head and takes ${asText(FLOWS.power, shown.power)}, the venturi shows ${asText(FLOWS.venturi, shown.venturi)}, and the tank fills ${TANK} L in ${asText(FLOWS['fill-time'], shown['fill-time'])}. The suction head is ${asText(FLOWS['suction-head'], shown['suction-head'])}, and the pump needs ${asText(FLOWS['suction-needed'], shown['suction-needed'])}${found.cavitates ? '. The pump rattles as if gravel ran through it' : ''}`,
      )
    }
    if (equipment === 'dye-tube') {
      const re = reynolds(read('speed') / 100, TUBE, viscosityAt(read('temperature')))
      show({ reynolds: Math.round(re), pattern: patternAt(re) })
      say(PATTERNS[patternAt(re)])
    }
    if (equipment === 'wind-tunnel') {
      const model = on()
      const speed = read('speed')
      const pressure = (AIR.density * speed ** 2) / 2
      if (!model) {
        show({ lift: 'none', drag: 'none', pressure: 'none', stalled: false })
        return say(speed ? 'air blows through the empty tunnel' : 'the tunnel is empty, and the fan is off')
      }
      const isWing = model.equipment === 'wing-section'
      const wing = isWing ? wingAt(Number(world.value(model.id, 'angle'))) : undefined
      const body = BODIES[String(world.value(model.id, 'shape')) as keyof typeof BODIES]
      const shown = blown({
        lift: wing ? pressure * WING.area * wing.lift : 0,
        drag: wing ? pressure * WING.area * wing.drag : pressure * body.area * body.drag,
        pressure,
      })
      show({ ...shown, stalled: Boolean(speed && wing?.stalled) })
      const smoke = wing
        ? wing.stalled
          ? 'the smoke breaks away from the top of the wing and swirls'
          : 'the smoke follows the wing closely'
        : body.drag > 0.4
          ? 'the smoke swirls behind the body'
          : 'the smoke closes smoothly behind the body'
      say(
        speed
          ? `the lift is ${asText(BLOWN.lift, shown.lift)} and the drag is ${asText(BLOWN.drag, shown.drag)}. The moving air has a pressure of ${asText(BLOWN.pressure, shown.pressure)}. At ${speed} m/s ${smoke}`
          : 'the fan is off',
      )
    }
  })
}
