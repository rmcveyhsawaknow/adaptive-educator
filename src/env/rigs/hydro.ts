import type { Equipment, Values } from '../equipment/outfit'
import type { Control, World } from '../interaction/world'
import { number, runModels } from '../lab/model-table'
import { asText, logRigs, rounded, rounding, TO_LOG, within, type Channel } from './logger'

// The pumped-storage station of the engineering capstone, as one model: a choice at one station of the room changes
// the numbers at the others. No three.js here. The numbers are those of docs/content/engineering-convergence.md, and
// a test compares them. docs/environments/hydro-station.md says what the model leaves out.

const { PI } = Math
const G = 9.81
const WATER = 1000 // kg/m³
const AREA = 81_000 // m² of the upper reservoir
const LENGTH = 800 // m of pipe
/** The water never falls below this, so that the way into the pipe stays covered. In m above the foot of the dam. */
const LOWEST = 19
const FREEBOARD = 3 // m between a full reservoir and the crest
const SETTING = 30 // m, how deep the machine sits below the lower water
const EFFICIENCY = { turbine: 0.9, pump: 0.9, generator: 0.98, transformer: 0.995 }
const FACTOR = 0.9
const VOLTS = 13_800
const SPIN = 4 // s, turning energy over the rating
const YIELD = 350 // MPa, of the steel of the pipe
/** The room's own limits for the test */
export const LIMITS = { overspeed: 1.7, stress: YIELD / 2, shaft: 50, slope: 1.3, crest: 1 }
/** What the town asks for: MW, hours at full power, fewer hours to fill, and percent that comes back */
export const TOWN = { power: 50, hours: 6, refill: 8, back: 70 }
/** Twice the seepage of the planned dam, in L/s */
const ALARM = 2.2
/** From the maker's model test: 34.3 m of suction head are needed for 24 m³/s at 360 rpm. */
const SUCTION = (360 * Math.sqrt(24)) / (0.17 * 201.9) ** 0.75
const radians = (degrees: number) => (degrees * PI) / 180

export interface Design {
  damHeight: number
  slope: number
  core: number
  /** How much more the core lets through than it should */
  seepage: number
  diameter: number
  /** In mm */
  wall: number
  flow: number
  shaft: number
  /** In mm */
  gap: number
  poles: number
  rating: number
  gates: number
  trip: string
  sensors: string
}
export const DESIGN: Design = {
  damHeight: 30,
  slope: 2.5,
  core: 10,
  seepage: 1,
  diameter: 3,
  wall: 32,
  flow: 30,
  shaft: 0.6,
  gap: 1.5,
  poles: 20,
  rating: 60,
  gates: 10,
  trip: 'grid-or-overspeed',
  sensors: 'two-of-three',
}

/** Everything that follows from the design, for both ways of running it */
export function station(d: Design) {
  // The dam and the reservoir
  const depth = d.damHeight - FREEBOARD
  const drop = depth - LOWEST
  const grossHead = 200 + (d.damHeight - 30) / 2
  const volume = drop * AREA
  const base = 8 + d.damHeight * (3 + d.slope)
  const section = ((8 + base) / 2) * d.damHeight
  const push = (WATER * G * depth ** 2) / 2
  const uplift = (WATER * G * depth * base) / 2
  const friction = Math.tan(radians(32))
  const seepage = ((1e-7 * depth ** 2) / (2 * d.core)) * 300 * 1000 * d.seepage
  // 100 mm of rain in an hour on 25 hectares, over a spillway 10 m long
  const flood = (0.9 * 100 * 250_000) / 3.6e6
  const overSpillway = (flood / (1.7 * 10)) ** (2 / 3)

  // The pipe
  const area = (PI / 4) * d.diameter ** 2
  const loss = (flow: number) => (((0.01 * LENGTH) / d.diameter + 0.6) * (flow / area) ** 2) / (2 * G)
  const pumped = 0.8 * d.flow
  const speed = d.flow / area
  const netHead = grossHead - loss(d.flow)
  const pumpHead = grossHead + loss(pumped)
  const wave = Math.sqrt(2.2e6) / Math.sqrt(1 + (2.2e9 / 200e9) * (d.diameter / (d.wall / 1000)))
  // A wave that comes back only after the gates are shut makes the closing a sudden one.
  const extraHead = Math.min((2 * LENGTH * speed) / (G * d.gates), (wave * speed) / G)
  const highestHead = grossHead + SETTING + drop / 2 + extraHead
  const pressure = (WATER * G * highestHead) / 1e6
  const wallStress = (pressure * d.diameter) / (2 * (d.wall / 1000))
  const bendPush = (2 * (pressure * 1e6 * area + WATER * d.flow * speed) * Math.sin(radians(22.5))) / 1e6
  const steel = (PI * (d.diameter + d.wall / 1000) * (d.wall / 1000) * LENGTH * 7850) / 1000

  // The machine
  const rpm = 7200 / d.poles
  const omega = (rpm * 2 * PI) / 60
  const shaftOut = (WATER * G * d.flow * netHead * EFFICIENCY.turbine) / 1e6
  const shaftIn = (WATER * G * pumped * pumpHead) / EFFICIENCY.pump / 1e6
  const strongest = Math.max(shaftOut, shaftIn)
  const torque = strongest / omega
  const shaftStress = (16 * torque) / (PI * d.shaft ** 3)
  const suctionThere = 10 - 0.2 + SETTING
  const suctionNeeded = ((rpm * Math.sqrt(pumped)) / SUCTION) ** (4 / 3)
  const leak = PI * 2 * (d.gap / 1000) * 0.6 * Math.sqrt(2 * G * 0.6 * grossHead)

  // The generator, which is the motor when the station pumps
  const made = shaftOut * EFFICIENCY.generator
  const taken = shaftIn / EFFICIENCY.generator
  const amps = (megawatts: number) => (megawatts * 1e6) / (Math.sqrt(3) * VOLTS * FACTOR)
  const heat = taken - shaftIn
  const load = (megawatts: number) => (100 * megawatts) / FACTOR / d.rating
  const toGrid = made * EFFICIENCY.transformer
  const fromGrid = taken / EFFICIENCY.transformer

  // The whole station
  const hours = volume / d.flow / 3600
  const refill = volume / pumped / 3600

  // The grid is lost while the station generates
  const stored = d.rating * SPIN
  const waterStart = (LENGTH * speed) / (G * netHead)
  const machineStart = (2 * stored) / shaftOut
  // Without a signal from the grid, the gates start to close only when the machine is 20% too fast.
  const startsAt = d.trip === 'overspeed-only' ? 1.2 : 1
  const surge = shaftOut * ((netHead + extraHead) / netHead) ** 1.5
  const overspeed = Math.sqrt(startsAt ** 2 + (surge * d.gates) / 2 / stored)

  return {
    grossHead,
    drop,
    earth: (section * 300) / 1e6,
    slidingSafety: ((section * 20_000 - uplift) * friction) / push,
    slopeSafety: friction * d.slope,
    seepage,
    freeboard: FREEBOARD - overSpillway,
    speed,
    loss,
    netHead,
    pumpHead,
    extraHead,
    pressure,
    wallStress,
    wallSafety: YIELD / wallStress,
    bendPush,
    steel,
    rpm,
    shaftOut,
    shaftIn,
    torque,
    shaftStress,
    suctionThere,
    suctionNeeded,
    leak,
    made,
    taken,
    currentOut: amps(made),
    currentIn: amps(taken),
    heat,
    cooling: (heat * 1e6) / (4186 * 10),
    loadOut: load(made),
    loadIn: load(taken),
    toGrid,
    fromGrid,
    hours,
    refill,
    energyOut: toGrid * hours,
    energyIn: fromGrid * refill,
    roundTrip: (100 * toGrid * hours) / (fromGrid * refill),
    waterStart,
    machineStart,
    startRatio: machineStart / waterStart,
    startsAt,
    surge,
    stored,
    overspeed,
  }
}
export type Station = ReturnType<typeof station>
const loadOf = (s: Station) => Math.max(s.loadOut, s.loadIn)
/** Whether the town gets what it asks for. It compares what the screens show, so that nobody reads "50.0, not met". */
export const meetsTown = (s: Station) => [
  rounded(s.toGrid, 1) >= TOWN.power,
  rounded(s.hours, 1) >= TOWN.hours,
  rounded(s.refill, 1) < TOWN.refill,
  rounded(s.roundTrip, 0) >= TOWN.back,
]
const isLeaking = (s: Station) => rounded(s.seepage, 1) > ALARM
const isBoiling = (s: Station) => rounded(s.suctionNeeded, 1) > rounded(s.suctionThere, 1)

// --- The tests before the station may run ---

export type Test = 'none' | 'lost-grid' | 'stuck-sensor' | 'storm' | 'full-day'
/** Whether the station gets through a test, and what one sees */
export function runTest(d: Design, s: Station, test: string): { result: string; note: string } {
  const verdict = (problems: (string | false)[], good: string) => {
    const found = problems.filter(Boolean)
    return found.length ? { result: 'failed', note: found.join(', and ') } : { result: 'held', note: good }
  }
  if (test === 'lost-grid')
    return verdict(
      [
        rounded(s.overspeed, 2) > LIMITS.overspeed &&
          `the machine reaches ${s.overspeed.toFixed(2)} times its speed, over the limit of ${LIMITS.overspeed}`,
        rounded(s.wallStress, 0) > LIMITS.stress &&
          `the pipe wall reaches ${s.wallStress.toFixed(0)} MPa, over the limit of ${LIMITS.stress} MPa`,
      ],
      `the gates close in ${d.gates} s, the machine reaches ${s.overspeed.toFixed(2)} times its speed, and the pipe wall ${s.wallStress.toFixed(0)} MPa`,
    )
  if (test === 'stuck-sensor')
    return verdict(
      [
        d.sensors === 'one-sensor' &&
          'the only pressure sensor is stuck at its highest value, and the station shuts down although nothing is wrong',
      ],
      'one of three pressure sensors is stuck at its highest value. The two others agree, so the station keeps running and reports the broken one',
    )
  if (test === 'storm')
    return verdict(
      [s.freeboard < LIMITS.crest && `only ${s.freeboard.toFixed(1)} m are left below the crest`],
      `100 mm of rain fall in an hour. The water runs ${(FREEBOARD - s.freeboard).toFixed(2)} m deep over the spillway, and ${s.freeboard.toFixed(1)} m are left below the crest`,
    )
  if (test === 'full-day')
    return verdict(
      [
        isBoiling(s) &&
          `the pump needs ${s.suctionNeeded.toFixed(1)} m of suction head and has ${s.suctionThere.toFixed(1)} m, so it boils the water and rattles`,
        rounded(loadOf(s), 0) > 100 &&
          `the motor-generator runs at ${loadOf(s).toFixed(0)}% of its rating when ${s.loadIn > s.loadOut ? 'pumping' : 'generating'} and gets too hot`,
        rounded(s.shaftStress, 0) > LIMITS.shaft &&
          `the shaft is twisted with ${s.shaftStress.toFixed(0)} MPa, over the limit of ${LIMITS.shaft} MPa`,
        rounded(s.slopeSafety, 2) < LIMITS.slope &&
          `the valley slope of the dam has a safety of only ${s.slopeSafety.toFixed(2)}, under the limit of ${LIMITS.slope}`,
        isLeaking(s) && 'the seepage alarm of the dam goes off',
        s.hours + s.refill > 24 &&
          `pumping and generating take ${(s.hours + s.refill).toFixed(1)} h, which is more than a day`,
      ],
      `the station pumps for ${s.refill.toFixed(1)} h and generates for ${s.hours.toFixed(1)} h without an alarm`,
    )
  return { result: 'none', note: '' }
}

// --- What a learner finds in the room ---

/** A setting that a lab can start elsewhere, within its range and on one of its steps */
const setting = (
  property: string,
  name: string,
  values: Values,
  range: { min: number; max: number; step: number; value: number; unit?: string },
): Control => {
  const { min, max, step } = range
  const asked = within(values[property], range.value, min, max)
  return number(property, name, {
    ...range,
    value: rounded(min + Math.round((asked - min) / step) * step, 3),
  })
}
const choices = (
  property: string,
  name: string,
  options: [value: string, label: string][],
  first = 0,
): Control => ({
  type: 'choice',
  property,
  name,
  options: options.map(([value, label]) => ({ value, label })),
  value: options[first]![0],
})

export const HYDRO = {
  'station-board': {
    name: 'station board',
    about:
      'A wall screen with the whole station cut open from left to right: the upper reservoir behind its dam, the pipe down the hill, and the powerhouse at the lower lake with the pump-turbine and the motor-generator, and the line to the grid. Next to it stands what the town asks for: 50 MW for 6 hours, full again in under 8 hours, and at least 70% of the energy back. The station is a full-scale model that is built again after each change.',
    accepts: [TO_LOG],
  },
  'earth-dam': {
    name: 'earth dam',
    about:
      'A model of the dam, cut through from the water side to the valley side. It is made of soil with a core of clay in the middle that holds the water back. The water side has a slope of 3 to 1. The water stands 3 meters below the crest when the reservoir is full, and it is drawn down to 19 meters above the foot.',
    controls: (values: Values = {}) => [
      setting('dam-height', 'height of the dam', values, {
        min: 24,
        max: 40,
        step: 1,
        value: DESIGN.damHeight,
        unit: 'm',
      }),
      setting('valley-slope', 'slope on the valley side, how far out for each meter up', values, {
        min: 1.5,
        max: 4,
        step: 0.25,
        value: DESIGN.slope,
      }),
      setting('core-width', 'width of the clay core', values, {
        min: 2,
        max: 20,
        step: 1,
        value: DESIGN.core,
        unit: 'm',
      }),
    ],
    accepts: [TO_LOG],
  },
  'pressure-pipe': {
    name: 'pressure pipe',
    about:
      'A ring cut from the steel pipe, with the water that moves in it. The whole pipe is 800 meters long and ends in a bend of 45 degrees at the powerhouse, where a block of concrete holds it.',
    controls: (values: Values = {}) => [
      setting('pipe-width', 'width inside the pipe', values, {
        min: 2,
        max: 5,
        step: 0.1,
        value: DESIGN.diameter,
        unit: 'm',
      }),
      setting('pipe-wall', 'thickness of the pipe wall', values, {
        min: 10,
        max: 80,
        step: 2,
        value: DESIGN.wall,
        unit: 'mm',
      }),
    ],
    accepts: [TO_LOG],
  },
  'pump-turbine': {
    name: 'pump-turbine',
    about:
      'A wheel with curved blades in a housing like a snail shell. Water that falls through it turns it, and when the motor turns it the other way, it pumps the water back up. A shaft goes up through the ceiling to the motor-generator.',
    controls: (values: Values = {}) => [
      setting('flow', 'flow when the station generates', values, {
        min: 10,
        max: 50,
        step: 1,
        value: DESIGN.flow,
        unit: 'm³/s',
      }),
      setting('shaft', 'thickness of the shaft', values, {
        min: 0.3,
        max: 1,
        step: 0.05,
        value: DESIGN.shaft,
        unit: 'm',
      }),
    ],
    accepts: [TO_LOG],
  },
  'motor-generator': {
    name: 'motor-generator',
    about:
      'A round steel housing as wide as a bus is long, cut open. The rotor that turns in it weighs 110 tons as planned, and more with a larger rating. It makes electricity at 13.8 kilovolts when water turns it, and it is the motor when the station pumps. The grid runs at 60 hertz, so the number of poles sets the speed.',
    controls: (values: Values = {}) => [
      setting('poles', 'number of poles', values, {
        min: 12,
        max: 32,
        step: 2,
        value: DESIGN.poles,
      }),
      setting('rating', 'rating', values, {
        min: 30,
        max: 120,
        step: 5,
        value: DESIGN.rating,
        unit: 'MVA',
      }),
    ],
    accepts: [TO_LOG],
  },
  'station-controller': {
    name: 'station controller',
    about:
      'A desk with a large screen. It decides whether the station generates or pumps, and shuts the gates in front of the turbine when something is wrong. Here you also run the tests that come before the station may work for the town. The screen draws the speed of the machine and the stress in the pipe wall after the grid is lost.',
    controls: (values: Values = {}) => [
      choices('mode', 'way of running', [
        ['generate', 'generating'],
        ['pump', 'pumping'],
        ['stop', 'standing still'],
      ]),
      setting('gate-closing', 'time in which the gates close', values, {
        min: 1,
        max: 30,
        step: 1,
        value: DESIGN.gates,
        unit: 's',
      }),
      choices(
        'trip',
        'signal that closes the gates',
        [
          ['grid-or-overspeed', 'a lost grid, or a machine that is 20% too fast'],
          ['overspeed-only', 'only a machine that is 20% too fast'],
        ],
        values['slow-trip'] ? 1 : 0,
      ),
      choices(
        'sensors',
        'pressure sensors that decide',
        [
          ['two-of-three', 'two of three'],
          ['one-sensor', 'only one'],
        ],
        values['one-sensor'] ? 1 : 0,
      ),
      choices('test', 'test to run', [
        ['none', 'none'],
        ['lost-grid', 'the grid is lost at full power'],
        ['stuck-sensor', 'a pressure sensor is stuck'],
        ['storm', 'a storm on a full reservoir'],
        ['full-day', 'one full day of pumping and generating'],
      ]),
    ],
    accepts: [TO_LOG],
  },
} satisfies Record<string, Equipment>
export type Rig = keyof typeof HYDRO

/** The design as it is set at all the stations. What is not in the lab stays as in the plan. */
export function designOf(world: World): Design {
  const find = (rig: Rig) => world.things.find(({ equipment }) => equipment === rig)
  const read = (rig: Rig, property: string, usual: number) => {
    const thing = find(rig)
    const value = thing && world.value(thing.id, property)
    return typeof value === 'number' ? value : usual
  }
  const pick = (property: string, usual: string) => {
    const thing = find('station-controller')
    return thing ? String(world.value(thing.id, property)) : usual
  }
  return {
    damHeight: read('earth-dam', 'dam-height', DESIGN.damHeight),
    slope: read('earth-dam', 'valley-slope', DESIGN.slope),
    core: read('earth-dam', 'core-width', DESIGN.core),
    seepage: within(find('earth-dam')?.values?.leak, 1, 1, 10),
    diameter: read('pressure-pipe', 'pipe-width', DESIGN.diameter),
    wall: read('pressure-pipe', 'pipe-wall', DESIGN.wall),
    flow: read('pump-turbine', 'flow', DESIGN.flow),
    shaft: read('pump-turbine', 'shaft', DESIGN.shaft),
    gap: within(find('pump-turbine')?.values?.['seal-gap'], DESIGN.gap, 0.5, 6),
    poles: read('motor-generator', 'poles', DESIGN.poles),
    rating: read('motor-generator', 'rating', DESIGN.rating),
    gates: read('station-controller', 'gate-closing', DESIGN.gates),
    trip: pick('trip', DESIGN.trip),
    sensors: pick('sensors', DESIGN.sensors),
  }
}
export const modeOf = (world: World): string => {
  const controller = world.things.find(({ equipment }) => equipment === 'station-controller')
  return controller ? String(world.value(controller.id, 'mode')) : 'generate'
}

const channel = (name: string, unit: string, digits: number): Channel => ({ name, unit, digits })
export const READINGS = {
  'station-board': {
    'grid-power': channel('power to the grid', 'MW', 1),
    'power-taken': channel('power taken to pump', 'MW', 1),
    hours: channel('full power for', 'h', 1),
    refill: channel('full again in', 'h', 1),
    'energy-out': channel('energy out', 'MWh', 0),
    'energy-in': channel('energy in', 'MWh', 0),
    'round-trip': channel('energy that comes back', '%', 0),
  },
  'earth-dam': {
    'gross-head': channel('height between the two waters', 'm', 1),
    'sliding-safety': channel('safety against sliding', '', 1),
    'slope-safety': channel('safety of the valley slope', '', 2),
    seepage: channel('seepage', 'L/s', 1),
    earth: channel('earth in the dam', 'million m³', 2),
  },
  'pressure-pipe': {
    'water-speed': channel('speed of the water', 'm/s', 2),
    'head-lost': channel('head lost', 'm', 1),
    'highest-pressure': channel('highest pressure', 'MPa', 2),
    'wall-stress': channel('stress in the wall', 'MPa', 0),
    'bend-push': channel('push on the bend', 'MN', 1),
    steel: channel('steel in the pipe', 't', 0),
  },
  'pump-turbine': {
    head: channel('head at the machine', 'm', 0),
    'shaft-power': channel('power on the shaft', 'MW', 1),
    torque: channel('highest torque', 'MN·m', 2),
    'shaft-stress': channel('stress in the shaft', 'MPa', 0),
    'suction-there': channel('suction head there', 'm', 1),
    'suction-needed': channel('suction head needed', 'm', 1),
    'seal-leak': channel('leak past the seals', 'm³/s', 2),
  },
  'motor-generator': {
    rpm: channel('speed', 'rpm', 0),
    power: channel('electric power', 'MW', 1),
    current: channel('current', 'A', 0),
    load: channel('load', '% of the rating', 0),
    heat: channel('heat to carry away', 'MW', 2),
    cooling: channel('cooling water', 'kg/s', 1),
  },
  'station-controller': {
    'extra-head': channel('extra head when the gates close', 'm', 0),
    overspeed: channel('highest speed after the grid is lost', 'times the normal one', 2),
    'water-start': channel('starting time of the water', 's', 2),
    'machine-start': channel('starting time of the machine', 's', 1),
  },
} satisfies Record<Rig, Record<string, Channel>>

function resultsOf(rig: string, s: Station, mode: string): Record<string, number> {
  const isPumping = mode === 'pump'
  const now = (generating: number, pumping: number) =>
    mode === 'stop' ? 0 : isPumping ? pumping : generating
  const pumpSpeed = 0.8 * s.speed
  switch (rig) {
    case 'station-board':
      return {
        'grid-power': s.toGrid,
        'power-taken': s.fromGrid,
        hours: s.hours,
        refill: s.refill,
        'energy-out': s.energyOut,
        'energy-in': s.energyIn,
        'round-trip': s.roundTrip,
      }
    case 'earth-dam':
      return {
        'gross-head': s.grossHead,
        'sliding-safety': s.slidingSafety,
        'slope-safety': s.slopeSafety,
        seepage: s.seepage,
        earth: s.earth,
      }
    case 'pressure-pipe':
      return {
        'water-speed': now(s.speed, pumpSpeed),
        'head-lost': now(s.grossHead - s.netHead, s.pumpHead - s.grossHead),
        'highest-pressure': s.pressure,
        'wall-stress': s.wallStress,
        'bend-push': s.bendPush,
        steel: s.steel,
      }
    case 'pump-turbine':
      return {
        head: now(s.netHead, s.pumpHead) || s.grossHead,
        'shaft-power': now(s.shaftOut, s.shaftIn),
        torque: s.torque,
        'shaft-stress': s.shaftStress,
        'suction-there': s.suctionThere,
        'suction-needed': s.suctionNeeded,
        'seal-leak': s.leak,
      }
    case 'motor-generator':
      return {
        rpm: now(s.rpm, s.rpm),
        power: now(s.made, s.taken),
        current: now(s.currentOut, s.currentIn),
        load: now(s.loadOut, s.loadIn),
        heat: now(s.shaftOut - s.made, s.heat),
        cooling: now(((s.shaftOut - s.made) * 1e6) / 41_860, s.cooling),
      }
    default:
      return {
        'extra-head': s.extraHead,
        overspeed: s.overspeed,
        'water-start': s.waterStart,
        'machine-start': s.machineStart,
      }
  }
}

const RUNNING: Record<string, string> = {
  generate: 'the station generates',
  pump: 'the station pumps',
  stop: 'the station stands still',
}
/** What a change at one station does at the others, and whether the number is still within its limit */
const HEADLINES: {
  rig: Rig
  of: Channel
  value(s: Station): number
  isFine?(value: number, s: Station): boolean
}[] = [
  {
    rig: 'pressure-pipe',
    of: READINGS['pressure-pipe']['wall-stress'],
    value: (s) => s.wallStress,
    isFine: (value) => value <= LIMITS.stress,
  },
  { rig: 'pump-turbine', of: READINGS['pump-turbine']['shaft-power'], value: (s) => s.shaftOut },
  { rig: 'pump-turbine', of: READINGS['pump-turbine'].torque, value: (s) => s.torque },
  {
    rig: 'pump-turbine',
    of: READINGS['pump-turbine']['suction-needed'],
    value: (s) => s.suctionNeeded,
    isFine: (value, s) => value <= s.suctionThere,
  },
  { rig: 'motor-generator', of: READINGS['motor-generator'].rpm, value: (s) => s.rpm },
  {
    rig: 'motor-generator',
    of: { ...READINGS['motor-generator'].load, name: 'highest load' },
    value: loadOf,
    isFine: (value) => value <= 100,
  },
  {
    rig: 'station-board',
    of: READINGS['station-board']['grid-power'],
    value: (s) => s.toGrid,
    isFine: (value) => value >= TOWN.power,
  },
  {
    rig: 'station-board',
    of: READINGS['station-board'].hours,
    value: (s) => s.hours,
    isFine: (value) => value >= TOWN.hours,
  },
  {
    rig: 'station-board',
    of: READINGS['station-board'].refill,
    value: (s) => s.refill,
    isFine: (value) => value < TOWN.refill,
  },
  {
    rig: 'station-controller',
    of: READINGS['station-controller'].overspeed,
    value: (s) => s.overspeed,
    isFine: (value) => value <= LIMITS.overspeed,
  },
]
const MOST_TOLD = 4
function headlines(s: Station) {
  return HEADLINES.map(({ rig, of, value, isFine }) => {
    const shown = rounded(value(s), of.digits)
    return { rig, name: of.name, shown, text: asText(of, shown), isFine: isFine?.(shown, s) ?? true }
  })
}

/** What is set in another way than planned, for the notebook */
function changesOf(d: Design): string {
  const parts: [keyof Design, string][] = [
    ['damHeight', `dam ${d.damHeight} m`],
    ['slope', `valley slope ${d.slope}`],
    ['core', `core ${d.core} m`],
    ['diameter', `pipe ${d.diameter} m`],
    ['wall', `pipe wall ${d.wall} mm`],
    ['flow', `flow ${d.flow} m³/s`],
    ['shaft', `shaft ${d.shaft} m`],
    ['poles', `${d.poles} poles`],
    ['rating', `${d.rating} MVA`],
    ['gates', `gates close in ${d.gates} s`],
    ['trip', 'gates close only when the machine is too fast'],
    ['sensors', 'one pressure sensor'],
  ]
  return (
    parts
      .filter(([key]) => d[key] !== DESIGN[key])
      .map(([, words]) => words)
      .join(', ') || 'all as planned'
  )
}

export function simulateHydro(world: World): void {
  const rigs = world.things.filter(({ equipment = '' }) => Object.hasOwn(HYDRO, equipment))
  if (!rigs.length) return
  const setup = () => `${RUNNING[modeOf(world)]}, ${changesOf(designOf(world))}`
  logRigs(
    world,
    Object.fromEntries(
      Object.entries(READINGS).map(([rig, channels]) => [
        rig,
        { channels: channels as Record<string, Channel>, setup },
      ]),
    ),
  )
  const now = () => headlines(station(designOf(world)))
  let before = now()
  // A lesson can set things without the learner doing it.
  world.subscribe((outcome) => {
    if (!outcome) before = now()
  })
  runModels(world, HYDRO, ({ id, equipment, show, say }) => {
    const design = designOf(world)
    const [s, mode] = [station(design), modeOf(world)]
    const channels = READINGS[equipment as Rig] as Record<string, Channel>
    const shown = rounding(channels)(resultsOf(equipment, s, mode))
    show(shown)
    const told = Object.entries(channels)
      .map(([property, of]) => `${of.name} ${asText(of, shown[property]!)}`)
      .join(', ')
    if (equipment === 'station-board') {
      const meets = meetsTown(s)
      show({ 'meets-the-town': meets.every(Boolean) })
      const words = ['50 MW', 'for 6 hours', 'full again in under 8 hours', '70% of the energy back']
      return say(
        `${RUNNING[mode]}. The dam is ${design.damHeight} m high with a valley slope of ${design.slope} to 1, and the pipe ${design.diameter} m wide. Over a whole day: ${told}. What the town asks for: ${words.map((word, i) => `${word}, ${meets[i] ? 'met' : 'not met'}`).join('; ')}`,
      )
    }
    if (equipment === 'earth-dam') {
      show({ alarm: isLeaking(s) })
      return say(
        `${told}. The seepage alarm is set to ${ALARM} L/s${isLeaking(s) ? ', and it is on' : ''}${rounded(s.slopeSafety, 2) < 1 ? '. The valley slope is so steep that it would slide' : ''}`,
      )
    }
    if (equipment === 'pump-turbine') {
      return say(
        `${RUNNING[mode]}, and the machine shows ${told}${isBoiling(s) ? '. There is too little suction head to pump, so the water would boil at the blades' : ''}${rounded(s.shaftStress, 0) > LIMITS.shaft ? `. The shaft is under more stress than the ${LIMITS.shaft} MPa that are allowed here` : ''}`,
      )
    }
    if (equipment === 'motor-generator') {
      return say(
        `${RUNNING[mode]}, and the machine shows ${told}. Its load is ${s.loadOut.toFixed(0)}% when generating and ${s.loadIn.toFixed(0)}% when pumping${rounded(loadOf(s), 0) > 100 ? ', which is too much' : ''}`,
      )
    }
    if (equipment !== 'station-controller') return say(`${RUNNING[mode]}, and the pipe shows ${told}`)
    const test = runTest(design, s, String(world.value(id, 'test')))
    show({ 'test-result': test.result })
    say(
      `${test.note ? `the test ${test.result === 'held' ? 'is passed' : 'is not passed'}: ${test.note}. ` : ''}${test.note ? RUNNING[mode]!.replace(/^t/, 'T') : RUNNING[mode]}. If the grid is lost: ${told}, the speed must stay within ${LIMITS.overspeed} times, and the pipe wall gets ${s.wallStress.toFixed(0)} MPa of ${LIMITS.stress} MPa allowed`,
    )
  })
  world.addEffect(({ action, target }) => {
    const [old, found] = [before, now()]
    before = found
    if (action !== 'set') return undefined
    const { equipment } = world.thing(target)
    const changed = found
      .flatMap((one, i) => {
        const was = old[i]!
        if (one.rig === equipment || one.text === was.text) return []
        const isCrossed = one.isFine !== was.isFine
        // First what goes over a limit or comes back, and then what changes most.
        const weight = (isCrossed ? 100 : 0) + Math.abs(one.shown / was.shown - 1)
        const limit = isCrossed
          ? one.isFine
            ? ', which is within the limit again'
            : ', which is too far'
          : ''
        return [
          {
            weight,
            words: `at the ${HYDRO[one.rig].name}, ${one.name} ${one.text}, before ${was.text}${limit}`,
          },
        ]
      })
      .sort((a, b) => b.weight - a.weight)
    return changed.length
      ? {
          message: `Elsewhere: ${changed
            .slice(0, MOST_TOLD)
            .map(({ words }) => words)
            .join('; ')}.`,
        }
      : undefined
  })
}
