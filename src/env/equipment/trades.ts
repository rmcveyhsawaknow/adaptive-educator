import type { Consequence, Reading, World } from '../interaction/world'
import { choice, number, runModels } from '../lab/model-table'
import { inches } from './inches'
import type { Catalog, Values } from './outfit'

// Pipes, the lathe, cooling, wall framing, and the parts of a car that start and turn. The same work always gives
// the same result. docs/environments/workshop.md explains the numbers and what each model leaves out.
// No three.js here. `src/env/rooms/workshop-trades.ts` draws them.

const EYES = 'Chips and dust can fly into your eyes.'
const inch = { unit: 'in', show: inches }
const tidy = (value: number, digits: number) => Number(value.toFixed(digits)) + 0
const thousandths = (value: number) => `${value.toFixed(3)} in`

export const TRADES = {
  // Plumbing
  'water-pipe': {
    name: 'copper pipe',
    about: 'A straight tube of copper, half an inch wide. Water runs through it under pressure.',
    movable: true,
    controls: [
      number('cut-at', 'place for the cut', { min: 1, max: 48, step: 0.125, value: 12, ...inch }),
      number('push-in', 'depth in the coupling', { min: 0, max: 1, step: 0.125, value: 0.5, ...inch }),
    ],
    accepts: [
      { with: 'tape-measure', action: 'measure' },
      { with: 'pipe-cutter', action: 'use', label: 'Cut the {thing} with the {tool}' },
      { with: 'reamer', action: 'use', label: 'Smooth the end of the {thing} with the {tool}' },
    ],
  },
  'pipe-fitting': {
    name: 'coupling',
    about:
      'A short brass sleeve that joins two pipes. Inside each end is a rubber ring, 1 inch deep. The pipe has to go past the ring to the stop.',
    movable: true,
  },
  'pipe-cutter': {
    name: 'pipe cutter',
    about:
      'A small clamp with a sharp wheel. It turns around the pipe and cuts deeper with each turn. The cut is straight, with a sharp edge.',
    movable: true,
    needs: { gear: ['safety-glasses'], why: EYES },
  },
  reamer: {
    name: 'reamer',
    about: 'A short tool with blades in a cone. It takes the sharp edge off a pipe that was cut.',
    movable: true,
  },
  'pressure-gauge': {
    name: 'pressure gauge',
    about:
      'A round dial on a brass stem. It shows how hard the water pushes, in pounds on each square inch.',
    movable: true,
  },
  'spirit-level': {
    name: 'level',
    about:
      'A long bar with a bubble in a small glass tube. Marks beside the bubble show how far something falls on each foot.',
    movable: true,
  },
  'test-rig': {
    name: 'test wall',
    about:
      'A board with clips for two pipes and a coupling. The left end is joined to the water valve, and the right end is closed.',
    holds: { action: 'connect', only: ['water-pipe', 'pipe-fitting'], capacity: 3 },
    accepts: [{ with: 'pressure-gauge', action: 'measure', label: 'Measure the pressure in the {thing}' }],
    isolatedBy: { source: 'water-valve', why: 'Water under pressure can throw a loose pipe at you.' },
  },
  'water-valve': {
    name: 'water valve',
    about:
      'A brass valve with a red handle. It lets water into the test wall. When it closes, the wall drains.',
    controls: [{ type: 'switch', property: 'on', on: false }],
  },
  'drain-pipe': {
    name: 'drain pipe',
    about:
      'A clear pipe, 2 inches wide, on hangers that can be set higher or lower. Waste water runs through it with nothing to push it.',
    controls: [
      number('fall', 'fall on each foot', { min: 0, max: 1, step: 0.0625, value: 0.0625, ...inch }),
    ],
    accepts: [{ with: 'spirit-level', action: 'measure', label: 'Measure the fall of the {thing}' }],
  },

  // Machining
  'gauge-part': {
    name: 'steel pin',
    about: 'A short round pin of steel, ground smooth. A machinist has to say how wide it is.',
    movable: true,
    accepts: [
      { with: 'tape-measure', action: 'measure' },
      { with: 'caliper', action: 'measure' },
      { with: 'micrometer', action: 'measure' },
    ],
  },
  caliper: {
    name: 'caliper',
    about: 'A steel ruler with two jaws and a small screen. It reads to a thousandth of an inch.',
    movable: true,
  },
  micrometer: {
    name: 'micrometer',
    about:
      'A steel frame like the letter C, with a fine screw. It reads to a ten-thousandth of an inch. Turn it until it clicks, and no further.',
    movable: true,
  },
  'round-bar': {
    name: 'steel bar',
    about: 'A round bar of mild steel, to be turned to size.',
    movable: true,
    accepts: [
      { with: 'caliper', action: 'measure' },
      { with: 'micrometer', action: 'measure' },
      { with: 'turning-tool', action: 'use', label: 'Take a cut off the {thing} with the {tool}' },
    ],
  },
  'turning-tool': {
    name: 'turning tool',
    about:
      'A small bar of high speed steel with a sharp corner. It shaves the bar while the bar spins. It cuts from all sides, so the bar gets thinner by twice the depth of the cut.',
    movable: true,
    runsOn: 'lathe',
    needs: { gear: ['safety-glasses'], why: 'Hot chips fly off the bar.' },
    controls: [
      number('depth', 'depth of the cut', {
        min: 0.001,
        max: 0.05,
        step: 0.001,
        value: 0.02,
        unit: 'in',
        show: thousandths,
      }),
    ],
  },
  lathe: {
    name: 'lathe',
    about:
      'A long, heavy machine. Its three jaws hold a bar and spin it. A clear guard folds down over the jaws.',
    needs: { gear: ['safety-glasses'], why: 'Hot chips fly off the bar.' },
    bars: {
      gear: ['work-gloves', 'welding-gloves'],
      why: 'A spinning bar can catch a glove and pull your hand in.',
    },
    holds: { action: 'place', only: ['round-bar'], capacity: 1 },
    controls: [
      { type: 'switch', property: 'on', on: false },
      number('spindle-speed', 'speed', {
        min: 100,
        max: 2000,
        step: 50,
        value: 1200,
        unit: 'turns a minute',
      }),
      choice('guard', 'guard', ['up', 'down']),
    ],
  },

  // Cooling
  condenser: {
    name: 'outdoor unit',
    about:
      'A metal box with a fan on top and thin fins around it. It gives off the heat that was in the room. Two ports with caps show the pressure inside.',
    accepts: [
      { with: 'gauge-set', action: 'measure', label: 'Measure both pressures of the {thing}' },
      { with: 'coil-brush', action: 'use', label: 'Clean the fins of the {thing} with the {tool}' },
    ],
    isolatedBy: { source: 'cut-off', why: 'The fan can start by itself, and there are 240 volts inside.' },
  },
  'air-handler': {
    name: 'indoor unit',
    about:
      'A tall cabinet. A fan pulls warm air in at the bottom, through a filter and past a cold coil, and pushes it out at the top.',
    holds: { action: 'place', only: ['air-filter'], capacity: 1 },
    accepts: [
      {
        with: 'air-thermometer',
        action: 'measure',
        label: 'Measure the air that goes in and out of the {thing}',
      },
    ],
  },
  thermostat: {
    name: 'thermostat',
    about:
      'A small screen on the wall. The room is at 80 °F. The cooling runs when it is set lower than that.',
    controls: [number('cool-to', 'temperature', { min: 65, max: 85, step: 1, value: 72, unit: '°F' })],
  },
  'cut-off': {
    name: 'cut-off switch',
    about:
      'A gray box above the outdoor unit. It cuts the power of that unit, so nobody can start it while you work.',
    controls: [{ type: 'switch', property: 'on', on: true }],
  },
  'gauge-set': {
    name: 'gauge set',
    about:
      'Two dials with hoses, blue for the low side and red for the high side. In the US, only a person with a certificate may open the system or add refrigerant.',
    movable: true,
    needs: {
      gear: ['safety-glasses', 'work-gloves'],
      why: 'Refrigerant that sprays out can freeze your eyes, and the fins have sharp edges. Work gloves do not protect you from refrigerant.',
    },
  },
  'air-thermometer': {
    name: 'air thermometer',
    about: 'A thin steel probe on a handle with a screen.',
    movable: true,
  },
  'coil-brush': {
    name: 'fin brush',
    about: 'A soft, wide brush. It takes dust off the thin fins and does not bend them.',
    movable: true,
  },
  'air-filter': {
    name: 'new air filter',
    about: 'A flat frame with folded white paper. It keeps dust off the cold coil.',
    movable: true,
  },

  // Framing
  'wall-frame': {
    name: 'wall frame',
    about:
      'A model of a wall that is 4 feet high, a fifth of its real size. It has a plate along the bottom and one along the top, and room for four studs. Its panels start at the middle of the first stud, as if the wall went on to the left. All measurements are those of the real wall.',
    holds: { action: 'place', only: ['stud'], capacity: 4 },
    controls: [
      number('spacing', 'distance from stud to stud', { min: 12, max: 24, step: 0.5, value: 19, ...inch }),
      number('lean', 'lean of the top', {
        min: -2,
        max: 2,
        step: 0.25,
        value: 1.5,
        show: (value) =>
          value === 0 ? 'none' : `${inches(Math.abs(value))} to the ${value > 0 ? 'right' : 'left'}`,
      }),
    ],
    accepts: [
      { with: 'tape-measure', action: 'measure' },
      { with: 'framing-square', action: 'measure', label: 'Check a corner of the {thing} with the {tool}' },
      { with: 'drill', action: 'use', label: 'Drive the screws of the {thing}, or take them out' },
    ],
  },
  stud: {
    name: 'stud',
    about: 'An upright of pine, sold as a 2 by 4. Once dry and planed, it is 1 1/2 by 3 1/2 inches.',
    movable: true,
  },
  'framing-square': {
    name: 'framing square',
    about: 'A flat steel L with inches along both arms. Its corner is exactly 90 degrees.',
    movable: true,
  },
  drill: {
    name: 'drill',
    about: 'A cordless drill with a bit for screws. Its trigger sets how fast it turns.',
    movable: true,
    needs: { gear: ['safety-glasses'], why: EYES },
    bars: {
      gear: ['work-gloves', 'welding-gloves'],
      why: 'A turning bit can catch a glove and twist your hand.',
    },
  },

  // Starting and gears
  'car-battery': {
    name: 'car battery',
    about: 'A heavy black box with two lead posts. A thick cable goes from each to the engine.',
    accepts: [
      { with: 'multimeter', action: 'measure', label: 'Measure the voltage of the {thing}' },
      { with: 'wire-brush', action: 'use', label: 'Brush the posts of the {thing}' },
      { with: 'battery-charger', action: 'use', label: 'Charge the {thing}' },
    ],
    isolatedBy: { source: 'ignition-key', why: 'The engine can start while your hands are near it.' },
  },
  starter: {
    name: 'starter motor',
    about: 'A strong electric motor that turns the engine until it runs by itself.',
    accepts: [{ with: 'multimeter', action: 'measure', label: 'Measure the voltage at the {thing}' }],
  },
  'ignition-key': {
    name: 'ignition key',
    about:
      'A key in a small panel. Switched on, it holds the engine at the start, as long as you need to measure.',
    controls: [{ type: 'switch', property: 'on', on: false }],
  },
  'battery-charger': {
    name: 'battery charger',
    about: 'A yellow box with a red and a black clip. A model lets a whole night of charging pass at once.',
    movable: true,
    needs: { gear: ['safety-glasses'], why: 'A battery holds acid, and gives off a gas that can burn.' },
  },
  'gear-set': {
    name: 'gear set',
    about:
      'Gears on a board, with a crank on the left one. You choose how many teeth each has. A small gear can go between them.',
    controls: [
      number('driver', 'teeth of the left gear', { min: 8, max: 40, step: 4, value: 12 }),
      number('driven', 'teeth of the right gear', { min: 8, max: 60, step: 4, value: 36 }),
      choice('between', 'gear between them', ['none', 'one']),
      number('turns', 'turns of the crank', { min: 0, max: 12, step: 1, value: 1 }),
    ],
  },
} satisfies Catalog

// --- What follows from the work ---

const PIPE_LENGTH = 24
export const lengthOfPipe = (values: Values | undefined) => values?.length ?? PIPE_LENGTH
/** Pounds per square inch in the water main. */
export const MAIN = 60
/** A pipe has to go this deep, in inches. */
export const SOCKET = 1
/** Inches of fall on each foot. Less leaves scraps behind. More carries them too, and takes height that a house may not have. */
export const FALL = { least: 0.25, most: 0.5 }
export const flowAt = (fall: number) =>
  fall < FALL.least ? 'too-slow' : fall > FALL.most ? 'too-fast' : 'clears'

/** Feet a minute that a tool of high speed steel cuts mild steel at. */
export const surfaceSpeed = (turns: number, diameter: number) => (Math.PI * diameter * turns) / 12
/** What the bar looks like after a cut at this speed. */
export const finishAt = (speed: number) => (speed < 70 ? 'torn' : speed > 130 ? 'burned' : 'smooth')
const BAR = 1
const PIN = 0.625
const THINNEST = 0.25

export interface Faults {
  dirtyCoil: boolean
  blockedFilter: boolean
  lowCharge: boolean
}
const ROOM = 80
/** Pressures in psi, and degrees Fahrenheit that the air loses. They stand for one hot day and one machine. */
export function cooling({ dirtyCoil, blockedFilter, lowCharge }: Faults) {
  let [low, high, drop] = [120, 340, 20]
  if (dirtyCoil) [low, high, drop] = [low + 15, high + 120, drop - 6]
  if (blockedFilter) [low, high, drop] = [low - 25, high - 40, drop + 8]
  if (lowCharge) [low, high, drop] = [low - 35, high - 80, drop - 10]
  return { low, high, drop }
}
/** Both sides are the same once the machine has stood still for a while. */
const AT_REST = 230

/** From the middle of one stud to the next. The wall is 4 feet high. */
const WALL_HEIGHT = 48
const STUDS = 4
export const frameWidth = (spacing: number) => spacing * (STUDS - 1) + 1.5
export function squareness(spacing: number, lean: number) {
  const width = frameWidth(spacing)
  return {
    'diagonal-1': tidy(Math.hypot(width + lean, WALL_HEIGHT), 4),
    'diagonal-2': tidy(Math.hypot(width - lean, WALL_HEIGHT), 4),
    angle: tidy(90 - (Math.atan2(lean, WALL_HEIGHT) * 180) / Math.PI, 1),
  }
}
/** Panels are 4 feet wide. Their edge needs a stud behind it, and this wall has four. */
export const panelFits = (spacing: number) => Number.isInteger(48 / spacing) && 48 / spacing < STUDS

/** Volts at the battery and at the starter. `charge` is from 0 to 1. */
export function starting(charge: number, corroded: boolean, worn: boolean, on: boolean) {
  const rest = 11.8 + 0.8 * charge
  if (!on) return { battery: tidy(rest, 1), starter: 0, crank: 'off' }
  // A bad joint lets little current through, so the battery hardly feels it.
  const battery = corroded ? rest - 0.4 : rest - 1.8 - Math.max(0, 0.75 - charge) * 8 - (worn ? 1.8 : 0)
  const atStarter = battery - (corroded ? 5.5 : 0.3)
  return {
    battery: tidy(battery, 1),
    starter: tidy(atStarter, 1),
    crank: atStarter >= 9.6 ? 'fast' : atStarter >= 7.5 ? 'slow' : 'click',
  }
}
const CRANK: Record<string, string> = {
  off: 'the engine stands still',
  fast: 'the engine turns fast and is ready to start',
  slow: 'the engine turns slowly and does not start',
  click: 'it only clicks, and the engine does not turn',
}

export function simulateTrades(world: World): void {
  if (!world.things.some(({ equipment = '' }) => Object.hasOwn(TRADES, equipment))) return
  const kindOf = (id?: string) => world.things.find((thing) => thing.id === id)?.equipment
  const allOf = (equipment: string) => world.things.filter((thing) => thing.equipment === equipment)
  /** What a lesson hides is left out, as in the safety rules. */
  const runs = (id: string) => world.value(id, 'on') === true && !world.isHidden(id)
  const isOn = (equipment: string) => allOf(equipment).some(({ id }) => runs(id))
  const valueOf = (id: string, property: string, usual: number) =>
    Number(world.value(id, property) ?? usual)
  const has = (id: string | undefined, fault: string) => id !== undefined && valueOf(id, fault, 0) > 0
  const first = (equipment: string) => allOf(equipment)[0]?.id
  const partsOf = (rig: string) =>
    world.things.filter(({ id }) => {
      const place = world.placeOf(id)
      return place.at === 'on' && place.id === rig
    })
  /** The lathe that holds the bar. */
  const latheOf = (bar: string) => {
    const place = world.placeOf(bar)
    return place.at === 'on' && kindOf(place.id) === 'lathe' ? place.id : undefined
  }

  // Steps compare with what was there before, so nothing starts without a size.
  for (const [equipment, property, usual] of [
    ['water-pipe', 'length', PIPE_LENGTH],
    ['round-bar', 'diameter', BAR],
    ['gauge-part', 'diameter', PIN],
    ['car-battery', 'charge', 100],
  ] as const)
    for (const { id } of allOf(equipment)) world.setValue(id, property, valueOf(id, property, usual))

  /** What the pipes on the test wall do under pressure. */
  const pipework = (rig: string) => {
    const parts = partsOf(rig)
    const pipes = parts.filter(({ equipment }) => equipment === 'water-pipe').map(({ id }) => id)
    const complete = pipes.length === 2 && parts.length === 3
    const leak = pipes.some((id) => valueOf(id, 'push-in', 0) < SOCKET)
      ? 'spray'
      : pipes.some((id) => world.value(id, 'sharp') === true)
        ? 'drip'
        : 'none'
    return { complete, leak: complete && isOn('water-valve') ? leak : 'untested' }
  }
  const pressures = (rig: string) => {
    const { leak } = pipework(rig)
    if (leak === 'untested') return { now: 0, later: 0 }
    return leak === 'spray' ? { now: 20, later: 0 } : { now: MAIN, later: leak === 'drip' ? 45 : MAIN }
  }
  /** The thermostat asks for cool air. The fan of the indoor unit has power of its own. */
  const blows = () => {
    const thermostat = first('thermostat')
    return !thermostat || valueOf(thermostat, 'cool-to', 72) < ROOM
  }
  const cools = () => isOn('cut-off') && blows()
  const blocked = (id: string | undefined) => has(id, 'blocked-filter') && !partsOf(id!).length
  const faults = (outdoor = first('condenser'), indoor = first('air-handler')): Faults => ({
    dirtyCoil: has(outdoor, 'dirty-coil'),
    lowCharge: has(outdoor, 'low-charge'),
    blockedFilter: blocked(indoor),
  })
  /** The first battery feeds the starter. Any other one stands by itself. */
  const start = (battery = first('car-battery')) =>
    starting(
      (battery ? valueOf(battery, 'charge', 100) : 100) / 100,
      has(battery, 'corroded'),
      has(first('starter'), 'worn'),
      isOn('ignition-key') && battery === first('car-battery'),
    )

  world.addGuard(({ action, target, with: tool, to, property, value }) => {
    const [kind, using] = [kindOf(target), kindOf(tool)]
    if (action === 'travel' || action === 'inspect' || !kind) return null
    const { name } = world.thing(target)
    if (kind === 'water-pipe' && using === 'pipe-cutter') {
      const length = valueOf(target, 'length', PIPE_LENGTH)
      if (valueOf(target, 'cut-at', 0) >= length)
        return `The ${name} is only ${inches(length)} long. Set the place for the cut nearer to its left end.`
      const place = world.placeOf(target)
      if (place.at === 'on') return `Take the ${name} off the ${world.thing(place.id).name} first.`
    }
    if (to && kindOf(to) === 'test-rig') {
      const same = partsOf(to).filter(({ equipment }) => equipment === kind)
      if (same.length >= (kind === 'water-pipe' ? 2 : 1))
        return `There is no room for another ${kind === 'water-pipe' ? 'pipe' : 'coupling'} on the ${world.thing(to).name}.`
    }
    if (kind === 'water-valve' && action === 'switch-on') {
      const rigs = allOf('test-rig')
      const open = rigs.find(({ id }) => partsOf(id).length > 0 && !pipework(id).complete)
      const empty = rigs.every(({ id }) => !partsOf(id).length) ? rigs[0] : undefined
      const rig = open ?? empty
      if (rig)
        return `The water would run out of an open end. Connect two pipes and a coupling to the ${rig.name} first.`
    }
    if (kind === 'lathe') {
      const up = world.value(target, 'guard') !== 'down'
      const running = world.value(target, 'on') === true
      if (action === 'switch-on' && up)
        return {
          message: `Set the guard of the ${name} to down first. A bar that comes loose flies out of the jaws.`,
          unsafe: true,
        }
      if (running && action === 'set' && property === 'guard' && value === 'up')
        return { message: `Switch off the ${name} before you lift its guard.`, unsafe: true }
    }
    if (kind === 'round-bar') {
      const held = latheOf(target)
      const lathe = held ?? (kindOf(to) === 'lathe' ? to : undefined)
      if (lathe && runs(lathe) && action !== 'use')
        return {
          message: `Switch off the ${world.thing(lathe).name} and let it stop first. A spinning bar can pull your hand in.`,
          unsafe: true,
        }
      if (using === 'turning-tool') {
        if (!held) return `Put the ${name} in the lathe first.`
        if (!runs(held)) return `Switch on the ${world.thing(held).name} first.`
        if (valueOf(target, 'diameter', BAR) - 2 * valueOf(tool!, 'depth', 0) < THINNEST)
          return `The ${name} would get too thin and bend. Leave it at ${THINNEST} in or more.`
      }
    }
    if (kind === 'wall-frame') {
      if (action === 'set' && world.value(target, 'fastened') === true)
        return `The screws hold the ${name} as it is. Use the drill on it to take them out first.`
      if (using === 'drill' && partsOf(target).length < STUDS)
        return `Put ${STUDS} studs in the ${name} first.`
    }
    if (kind === 'stud') {
      const place = world.placeOf(target)
      if (place.at === 'on' && world.value(place.id, 'fastened') === true)
        return `The ${name} is screwed on. Use the drill on the ${world.thing(place.id).name} to take the screws out.`
    }
    return null
  })

  world.addEffect(({ action, target, with: tool }): Consequence | undefined => {
    const [kind, using] = [kindOf(target), kindOf(tool)]
    if (action === 'travel' || !kind) return undefined
    const { name } = world.thing(target)
    const readings: Reading[] = []
    const read = (property: string, value: number, text: string) => {
      readings.push({ property, of: target, name, value, text })
      return text
    }
    const say = (message: string): Consequence => ({ message, readings })

    switch (kind) {
      case 'water-pipe': {
        const length = valueOf(target, 'length', PIPE_LENGTH)
        if (using === 'tape-measure') return say(`It is ${read('length', length, inches(length))} long.`)
        if (using === 'pipe-cutter') {
          const cut = valueOf(target, 'cut-at', 0)
          world.setValue(target, 'length', cut)
          world.setValue(target, 'sharp', true)
          return say(`It is now ${inches(cut)} long. The new end has a sharp edge.`)
        }
        if (using === 'reamer') {
          const was = world.value(target, 'sharp') === true
          world.setValue(target, 'sharp', false)
          return say(was ? 'The sharp edge is gone.' : 'The end was smooth already.')
        }
        return undefined
      }
      case 'test-rig': {
        if (using !== 'pressure-gauge') return undefined
        const { now, later } = pressures(target)
        read('pressure', now, `${now} psi`)
        read('pressure-after', later, `${later} psi`)
        return say(
          now
            ? `It shows ${now} psi. The valve to the main is closed for a test, and ten minutes later it shows ${later} psi.`
            : 'It shows 0 psi, as the water valve is closed.',
        )
      }
      case 'water-valve': {
        if (action !== 'switch-on') return undefined
        const leak = allOf('test-rig')
          .map(({ id }) => pipework(id).leak)
          .find((one) => one !== 'none')
        return say(
          leak === 'spray'
            ? 'Water sprays out of the coupling.'
            : leak === 'drip'
              ? 'A drop forms at the coupling, and then another.'
              : 'The joint is dry.',
        )
      }
      case 'drain-pipe': {
        const fall = valueOf(target, 'fall', 0)
        if (using === 'spirit-level')
          return say(
            fall
              ? `The pipe falls ${read('fall', fall, inches(fall))} on each foot.`
              : `The bubble is in the middle. The pipe falls ${read('fall', 0, '0 in')} on each foot.`,
          )
        return undefined
      }
      case 'gauge-part':
      case 'round-bar': {
        const width = valueOf(target, 'diameter', kind === 'round-bar' ? BAR : PIN)
        if (action === 'measure') {
          const text =
            using === 'tape-measure'
              ? read(
                  'diameter',
                  Math.round(width * 16) / 16,
                  `about ${inches(Math.round(width * 16) / 16)}`,
                )
              : using === 'caliper'
                ? read('diameter', tidy(width, 3), thousandths(width))
                : read('diameter', tidy(width, 4), `${width.toFixed(4)} in`)
          return say(`It is ${text} wide.`)
        }
        if (using !== 'turning-tool') return undefined
        const lathe = latheOf(target)!
        const now = tidy(width - 2 * valueOf(tool!, 'depth', 0), 4)
        const finish = finishAt(surfaceSpeed(valueOf(lathe, 'spindle-speed', 0), width))
        world.setValue(target, 'diameter', now)
        world.setValue(target, 'finish', finish)
        return say(
          finish === 'smooth'
            ? 'A long chip curls off, and the bar is bright and smooth.'
            : finish === 'torn'
              ? 'The bar looks rough and torn. For a bar this wide, it spins too slowly.'
              : 'The chips turn blue and the tool smokes. For a bar this wide, it spins too fast.',
        )
      }
      case 'condenser': {
        if (using === 'coil-brush') {
          const was = has(target, 'dirty-coil')
          world.setValue(target, 'dirty-coil', 0)
          return say(
            was ? 'Gray dust falls out, and light comes through the fins.' : 'The fins were clean already.',
          )
        }
        if (using !== 'gauge-set') return undefined
        const { low, high } = cools() ? cooling(faults(target)) : { low: AT_REST, high: AT_REST }
        return say(
          `The low side is at ${read('low-side', low, `${low} psi`)} and the high side at ${read('high-side', high, `${high} psi`)}.${cools() ? '' : ' The unit is not running.'}`,
        )
      }
      case 'air-handler': {
        if (using !== 'air-thermometer') return undefined
        const out = ROOM - (cools() ? cooling(faults(undefined, target)).drop : 0)
        return say(
          `The air goes in at ${read('air-in', ROOM, `${ROOM} °F`)} and comes out at ${read('air-out', out, `${out} °F`)}.`,
        )
      }
      case 'wall-frame': {
        if (using === 'drill') {
          const fastened = world.value(target, 'fastened') !== true
          world.setValue(target, 'fastened', fastened)
          return say(fastened ? 'Two screws hold each end of every stud.' : 'The screws are out again.')
        }
        if (action !== 'measure') return undefined
        const spacing = valueOf(target, 'spacing', 16)
        const now = squareness(spacing, valueOf(target, 'lean', 0))
        if (using === 'framing-square')
          return say(`The lower left corner is ${read('angle', now.angle, `${now.angle}°`)}.`)
        const [one, two] = [now['diagonal-1'], now['diagonal-2']]
        return say(
          `From the middle of one stud to the next it is ${read('spacing', spacing, inches(spacing))}. From the lower left corner to the upper right one it is ${read('diagonal-1', one, sixteenth(one))}, and the other way across ${read('diagonal-2', two, sixteenth(two))}.`,
        )
      }
      case 'car-battery':
        if (using === 'wire-brush') {
          const was = has(target, 'corroded')
          world.setValue(target, 'corroded', 0)
          return say(
            was ? 'The white crust is gone, and the posts shine.' : 'The posts were clean already.',
          )
        }
        if (using === 'battery-charger') {
          world.setValue(target, 'charge', 100)
          return say('The light on the charger turns green.')
        }
        if (using !== 'multimeter') return undefined
        return say(`It shows ${read('voltage', start(target).battery, `${start(target).battery} V`)}.`)
      case 'starter':
        if (using !== 'multimeter') return undefined
        return say(`It shows ${read('voltage', start().starter, `${start().starter} V`)}.`)
      case 'ignition-key':
        if (action !== 'switch-on') return undefined
        return say(`${CRANK[start().crank]![0]!.toUpperCase()}${CRANK[start().crank]!.slice(1)}.`)
    }
    return undefined
  })

  runModels(world, { 'drain-pipe': TRADES['drain-pipe'], 'gear-set': TRADES['gear-set'] }, (model) => {
    const { equipment, read, show, say } = model
    if (equipment === 'drain-pipe') {
      const flow = flowAt(read('fall'))
      show({ flow })
      return say(
        {
          'too-slow': 'the water stands in the pipe, and scraps settle at the bottom',
          clears: 'the water runs through and takes the scraps along',
          'too-fast': 'the water takes the scraps along, but the pipe falls more than it needs to',
        }[flow],
      )
    }
    const [driver, driven, turns] = [read('driver'), read('driven'), read('turns')]
    const same = world.value(model.id, 'between') === 'one'
    const now = tidy((turns * driver) / driven, 2)
    show({ 'driven-turns': now, 'same-way': same })
    say(
      turns
        ? `the right gear made ${now} ${now === 1 ? 'turn' : 'turns'}, ${same ? 'the same way as' : 'the other way than'} the left one`
        : 'the gears stand still',
    )
  })

  /** Keeps what steps can check, and what a person would see. */
  const showWork = () => {
    // A step that opens the valve can check the leak there.
    const leaks = allOf('test-rig').map(({ id }) => pipework(id).leak)
    const worst = ['spray', 'drip', 'none'].find((leak) => leaks.includes(leak)) ?? 'untested'
    for (const { id } of allOf('water-valve')) world.setValue(id, 'leak', worst)
    for (const { id, equipment } of world.things) {
      const is = (property: string) => world.value(id, property) === true
      if (equipment === 'water-pipe') {
        const notes = is('sharp') ? ['a sharp edge at the end'] : []
        world.setNote(id, notes.join(', '))
      } else if (equipment === 'test-rig') {
        const { leak } = pipework(id)
        const names = partsOf(id).map(({ name }) => name)
        world.setValue(id, 'leak', leak)
        world.setNote(
          id,
          [
            names.length ? `connected: ${names.join(', ')}` : 'nothing connected',
            ...(leak === 'untested'
              ? []
              : [{ spray: 'water sprays out', drip: 'it drips', none: 'the joint is dry' }[leak]!]),
          ].join(', '),
        )
      } else if (equipment === 'round-bar') {
        const finish = world.value(id, 'finish')
        world.setNote(id, finish === undefined ? '' : `the last cut left it ${finish}`)
      } else if (equipment === 'condenser') {
        const dirty = has(id, 'dirty-coil')
        world.setNote(
          id,
          `${dirty ? 'gray dust covers the fins' : 'the fins are clean'}, ${cools() ? 'the fan turns' : 'it stands still'}`,
        )
      } else if (equipment === 'air-handler') {
        const clean = partsOf(id).length ? 'a new filter is in it' : ''
        const old = blocked(id) ? 'the filter in it is gray and full of dust' : 'the filter in it is clean'
        world.setNote(
          id,
          `${clean || old}, ${cools() ? 'cool air comes out' : blows() ? 'the air comes out as warm as it went in' : 'it stands still'}`,
        )
      } else if (equipment === 'wall-frame') {
        const spacing = valueOf(id, 'spacing', 16)
        world.setValue(id, 'panel-fits', panelFits(spacing))
        const studs = partsOf(id).length
        world.setNote(
          id,
          [
            studs ? `${studs} of ${STUDS} studs in place` : 'no studs in it yet',
            ...(is('fastened') ? ['screwed together'] : []),
            // Whether the edge of a panel has a stud behind it is for the learner to find out.
            `counted from the middle of the first stud, the marks for the middles are at ${listed(Array.from({ length: STUDS }, (_, i) => rounded(i * spacing)))} inches, and a 4-foot panel that starts there reaches from 0 to 48`,
          ].join(', '),
        )
      } else if (equipment === 'car-battery') {
        world.setNote(id, has(id, 'corroded') ? 'something white sits on the posts' : 'the posts are clean')
      } else if (equipment === 'ignition-key') {
        const { crank } = start()
        world.setValue(id, 'crank', crank)
        world.setValue(id, 'starts', crank === 'fast')
        world.setNote(id, CRANK[crank]!)
      }
    }
  }
  showWork()
  world.addEffect(() => void showWork())
}

const rounded = (value: number) => Math.round(value * 10) / 10
const listed = (items: number[]) => `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`

/** As a person reads it off a tape. */
const sixteenth = (value: number) => inches(Math.round(value * 16) / 16)
