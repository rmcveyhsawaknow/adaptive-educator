import type { Equipment, Values } from '../equipment/outfit'
import type { Control, Refusal, World } from '../interaction/world'
import { choice, number, runModels, useTools, type Tried } from '../lab/model-table'
import { isWorn, rounded, within } from './logger'

// Machines to be locked out, opened and repaired: a conveyor motor, a pump and a heat pump. No three.js here.
// docs/environments/workshop.md says what each model leaves out.

const has = (values: Values | undefined, fault: string) => (values?.[fault] ?? 0) > 0

// --- The motor of a conveyor ---

/** From the plate on the motor */
export const PLATE = { volts: 480, amps: 7.6, speed: 1760 }
const ROOM = 75
/** In A, for a part of the full load of the motor */
const ampsAt = (load: number) => rounded(Math.hypot(3, 7 * load), 1)

export interface MotorFaults {
  wornBelt: boolean
  badBearing: boolean
}
/** The motor and its belt while they run */
export function conveyor(tension: string, { wornBelt, badBearing }: MotorFaults) {
  const load = 0.8 + (badBearing ? 0.2 : 0) + (tension === 'too-tight' ? 0.1 : 0)
  const grip = (wornBelt ? 0.6 : 1) * (tension === 'slack' ? 0.7 : 1)
  return {
    current: ampsAt(load),
    speed: Math.round(1800 - 40 * load),
    'belt-speed': Math.round(100 * grip),
    bearing: 130 + (badBearing ? 80 : 0) + (tension === 'too-tight' ? 30 : 0),
  }
}

// --- A pump ---

export interface PumpSetup {
  suction: boolean
  /** From 0 to 100 */
  discharge: number
  wornSeal: boolean
  clogged: boolean
}
/** In psi, what the water above the pump weighs, and what the water in the tank does */
const [LIFT, TANK] = [10, 2]
/** The pump while it runs */
export function pumping({ suction, discharge, wornSeal, clogged }: PumpSetup) {
  const open = discharge / 100
  const loss = 0.0005 + (clogged ? 0.004 : 0)
  // The pump gives 50 psi less a part that grows with the square of the flow. The pipe asks for the lift and more.
  const flow = suction && open > 0 ? Math.sqrt((50 - LIFT) / (0.005 + 0.006 / open ** 2 + loss)) : 0
  const shown = Math.round(flow)
  return {
    flow: shown,
    'suction-pressure': suction ? rounded(TANK - loss * flow ** 2, 0) : -12,
    'discharge-pressure': suction ? Math.round(50 - (0.005 + loss) * flow ** 2) : 0,
    leak: wornSeal && suction ? 90 : 0,
    current: ampsAt(0.4 + 0.008 * flow),
    bearing: flow ? 140 : 200,
  }
}

// --- A heat pump ---

/** Pressure of refrigerant R-410A where it boils, in psi, from -20 °F in steps of 10 °F */
const BOILS = [27, 37, 49, 62, 78, 97, 118, 142, 170, 201, 235, 274, 317, 365, 418, 476, 539]
export function pressureAt(degrees: number): number {
  const at = within(degrees, 70, -20, 140) / 10 + 2
  const low = Math.min(Math.floor(at), BOILS.length - 2)
  return Math.round(BOILS[low]! + (at - low) * (BOILS[low + 1]! - BOILS[low]!))
}
export interface HeatSetup {
  mode: string
  /** In °F */
  outdoor: number
  dirtyFilter: boolean
  lowCharge: boolean
  /** The fan of the outdoor coil turns slowly. */
  slowFan: boolean
}
const INDOOR: Record<string, number> = { cool: 75, heat: 70 }
/** The heat pump while it runs */
export function moveHeat({ mode, outdoor, dirtyFilter, lowCharge, slowFan }: HeatSetup) {
  const isCooling = mode === 'cool'
  /** Where the refrigerant turns liquid when all is well */
  const usual = isCooling ? Math.max(80, outdoor + 15) : 105
  // Temperatures at which the refrigerant boils in one coil and turns liquid in the other
  const cold = isCooling
    ? 40 - (dirtyFilter ? 10 : 0) - (lowCharge ? 15 : 0)
    : Math.min(50, outdoor - 12) - (slowFan ? 12 : 0) - (lowCharge ? 15 : 0)
  const warm = isCooling
    ? usual + (slowFan ? 25 : 0) - (lowCharge ? 10 : 0)
    : usual + (dirtyFilter ? 20 : 0) - (lowCharge ? 10 : 0)
  /** Thousands of Btu in an hour */
  const taken = (36 + 0.45 * (cold - 40) - 0.25 * Math.max(0, warm - usual)) * (lowCharge ? 0.65 : 1)
  const power = 1.2 + 0.027 * (warm - cold)
  const heat = isCooling ? taken : taken + 3.412 * power
  const air = dirtyFilter ? 0.7 : 1.2
  // A part of the cooling goes into drying the air and not into making it colder.
  const change = ((isCooling ? 0.75 : 1) * heat) / (1.08 * air)
  const inside = INDOOR[mode]!
  return {
    'low-side': pressureAt(cold),
    'high-side': pressureAt(warm),
    'air-in': inside,
    'air-out': Math.round(inside + (isCooling ? -change : change)),
    'heat-moved': rounded(heat, 1),
    power: rounded(power, 1),
    cop: rounded(heat / 3.412 / power, 1),
    current: rounded((1000 * power) / 240 / 0.95, 1),
  }
}
/** In microfarads, of the capacitor that helps the outdoor fan */
export const CAPACITOR = { rated: 5, weak: 2, volts: 340 }

// --- What a learner finds in the bays ---

const two = (property: string, name: string, [first, second]: [string, string]) =>
  choice(property, name, [first, second])
const DISCONNECT = two('disconnect', 'disconnect switch', ['on', 'off'])
const START: Control = { type: 'switch', property: 'on', on: false }
const LOCK_AT =
  'A red handle on the box beside it is the disconnect switch. It cuts the power, and has a hole for a lock. Test sockets in the door lead to the wires behind the switch, so a meter can test them with the door closed.'
const meter = (label: string) => ({ with: 'multimeter', action: 'measure' as const, label })
const CLAMP = {
  with: 'clamp-meter',
  action: 'measure' as const,
  label: 'Measure the current of the {thing} with the {tool}',
}
const HEAT = {
  with: 'infrared-thermometer',
  action: 'measure' as const,
  label: 'Measure the bearing of the {thing} with the {tool}',
}
const VOLTS = meter('Test the voltage of the {thing} with the {tool}')
const WHY_GLASSES = 'Springs, grit and water can fly out of an open machine.'

export const SERVICE = {
  'personal-lock': {
    name: 'personal lock and tag',
    about:
      'A red padlock with a tag. On the tag stand your name and why the machine is off. Only you have the key, and you alone take the lock off.',
    movable: true,
  },
  'proving-unit': {
    name: 'proving unit',
    about:
      'A small box with a battery and two sockets. It always gives 240 volts for a test, so it shows whether a meter works.',
    movable: true,
    accepts: [meter('Test the {tool} on the {thing}')],
  },
  'clamp-meter': {
    name: 'clamp meter',
    about:
      'A yellow meter with a jaw that closes around a wire. It shows the current without touching the metal. On these machines a loop of insulated wire comes out of the case for it, so nothing has to be opened.',
    movable: true,
  },
  'infrared-thermometer': {
    name: 'infrared thermometer',
    about: 'A thermometer shaped like a small drill. Point it at a surface and read how hot it is.',
    movable: true,
  },

  'conveyor-motor': {
    name: 'conveyor motor',
    about: `A gray motor that drives a conveyor with a rubber belt. Its plate says ${PLATE.volts} V, three phases, ${PLATE.amps} A, ${PLATE.speed.toLocaleString('en-US')} turns a minute. The panel beside it has a start and a stop button. Inside are three fuses, a contactor, which is a switch worked by a magnet, and an overload relay, which cuts the motor off when its current stays above the setting. ${LOCK_AT}`,
    needs: { gear: ['safety-glasses'], why: WHY_GLASSES },
    controls: (values = {}) => [
      DISCONNECT,
      START,
      two('cover', 'belt guard and panel door', ['closed', 'open']),
      number('overload', 'setting of the overload relay', {
        min: 5,
        max: 12,
        step: 0.1,
        value: rounded(within(values.overload, PLATE.amps, 5, 12), 1),
        unit: 'A',
      }),
      two('relay', 'overload relay', ['ready', 'tripped']),
      {
        type: 'choice',
        property: 'hold',
        name: 'wires of the holding contact',
        options: [
          { value: 'across-start', label: 'both sides of the start button' },
          { value: 'across-stop', label: 'both sides of the stop button' },
          { value: 'loose', label: 'loose' },
        ],
        value: has(values, 'loose-wires') ? 'loose' : 'across-start',
      },
      choice('tension', 'tension of the belt', ['right', 'slack', 'too tight']),
    ],
    holds: {
      action: 'place',
      only: ['personal-lock', 'drive-belt', 'motor-bearing', 'motor-fuse', 'contactor'],
      capacity: 8,
    },
    accepts: [VOLTS, CLAMP, HEAT],
  },
  'drive-belt': {
    name: 'new drive belt',
    about: 'A black rubber belt with a V shape. It takes the turning of the motor to the conveyor.',
    movable: true,
  },
  'motor-bearing': {
    name: 'new bearing',
    about: 'Two steel rings with balls between them. It carries the shaft of the motor.',
    movable: true,
  },
  'motor-fuse': {
    name: 'new fuse',
    about:
      'A tube as long as a finger with metal ends. A wire in it melts when far too much current flows.',
    movable: true,
  },
  contactor: {
    name: 'new contactor',
    about:
      'A block with a coil and four contacts. Three switch the motor. The small fourth one is the holding contact.',
    movable: true,
  },

  'water-pump': {
    name: 'water pump',
    about: `A blue pump that a motor turns. Water comes in from a tank through a valve and a strainer, and goes up a pipe through a check valve and a second valve. The check valve lets no water run back. A dial on each side of the pump shows the pressure. Where the shaft goes into the pump, a seal keeps the water in. A small drain is at its lowest point. ${LOCK_AT}`,
    needs: { gear: ['safety-glasses'], why: WHY_GLASSES },
    controls: [
      DISCONNECT,
      START,
      two('suction-valve', 'valve before the pump', ['open', 'closed']),
      number('discharge-valve', 'opening of the valve behind the pump', {
        min: 0,
        max: 100,
        step: 10,
        value: 100,
        unit: '%',
      }),
      two('drain', 'drain', ['closed', 'open']),
      two('cover', 'pump casing', ['closed', 'open']),
    ],
    holds: { action: 'place', only: ['personal-lock', 'pump-seal', 'pump-strainer'], capacity: 6 },
    accepts: [VOLTS, CLAMP, HEAT],
  },
  'pump-seal': {
    name: 'new shaft seal',
    about:
      'Two very smooth rings and a spring. One ring turns with the shaft and the other stands still. Do not touch their faces.',
    movable: true,
  },
  'pump-strainer': {
    name: 'clean strainer',
    about: 'A basket of steel mesh. It catches leaves and grit before they reach the pump.',
    movable: true,
  },

  'heat-pump': {
    name: 'heat pump',
    about: `A cabinet with a door on its front, set up for learning. Both coils are in one case: the indoor one on the left, and the outdoor one on the right. A compressor pumps the refrigerant round. A reversing valve sends it one way for heating and the other way for cooling. A narrow valve between the coils lets its pressure drop. Two ports show the pressures. ${LOCK_AT} A capacitor inside keeps its charge after the power is off.`,
    needs: { gear: ['safety-glasses'], why: WHY_GLASSES },
    controls: (values = {}) => [
      DISCONNECT,
      START,
      two('mode', 'mode', ['cool', 'heat']),
      number('outdoor', 'temperature outdoors', {
        min: 0,
        max: 110,
        step: 5,
        value: 5 * Math.round(within(values.outdoor, 95, 0, 110) / 5),
        unit: '°F',
      }),
      two('cover', 'door', ['closed', 'open']),
    ],
    holds: { action: 'place', only: ['personal-lock', 'air-filter', 'run-capacitor'], capacity: 6 },
    accepts: [
      VOLTS,
      CLAMP,
      { with: 'gauge-set', action: 'measure', label: 'Measure both pressures of the {thing}' },
      {
        with: 'air-thermometer',
        action: 'measure',
        label: 'Measure the room air that goes in and out of the {thing}',
      },
      { with: 'bleed-resistor', action: 'use', label: 'Discharge the capacitor with the {tool}' },
    ],
  },
  'run-capacitor': {
    name: 'new capacitor',
    about: `A silver can with two terminals. Its label says ${CAPACITOR.rated} microfarads, 440 volts. It helps the outdoor fan to turn at full speed.`,
    movable: true,
  },
  'bleed-resistor': {
    name: 'discharge tool',
    about:
      'Two insulated probes with a resistor between them. It empties a capacitor slowly and without a spark.',
    movable: true,
  },
} satisfies Record<string, Equipment>

/** A machine that can be locked out, and what its new parts put right */
const MACHINES: Record<
  string,
  { cover: string; inside: string[]; parts: Record<string, { cures: string[]; done: string }> }
> = {
  'conveyor-motor': {
    cover: 'belt guard and the panel door',
    inside: ['hold', 'tension', 'overload'],
    parts: {
      'drive-belt': { cures: ['worn-belt'], done: 'The new belt lies slack on both wheels.' },
      'motor-bearing': { cures: ['bad-bearing'], done: 'The shaft turns smoothly by hand.' },
      'motor-fuse': { cures: ['blown-fuse'], done: 'All three fuses are whole now.' },
      contactor: { cures: ['worn-contact'], done: 'Its wires sit where the old ones sat.' },
    },
  },
  'water-pump': {
    cover: 'pump casing',
    inside: [],
    parts: {
      'pump-seal': { cures: ['worn-seal'], done: 'The faces of the new seal are clean and meet flat.' },
      'pump-strainer': { cures: ['clogged'], done: 'Water can run freely through its mesh.' },
    },
  },
  'heat-pump': {
    cover: 'door',
    inside: [],
    parts: {
      'air-filter': { cures: ['dirty-filter'], done: 'The new filter is white, and light comes through.' },
      'run-capacitor': { cures: ['weak-capacitor'], done: 'Both its wires are on.' },
    },
  },
}

const unsafe = (message: string): Refusal => ({ message, unsafe: true })

export function simulateService(world: World): void {
  const kindOf = (id?: string) =>
    id === undefined ? '' : (world.things.find((thing) => thing.id === id)?.equipment ?? '')
  const machines = world.things.filter(({ equipment = '' }) => Object.hasOwn(MACHINES, equipment))
  if (!machines.length) return
  const is = (id: string, property: string, value: string | boolean) => world.value(id, property) === value
  const lyingOn = (id: string) =>
    world.things.filter((thing) => {
      const place = world.placeOf(thing.id)
      return place.at === 'on' && place.id === id
    })
  const locksOn = (id: string) => lyingOn(id).filter(({ equipment }) => equipment === 'personal-lock')
  /** A fault that the lab gave and that no new part has put right */
  const isFaulty = (id: string, fault: string) =>
    has(world.thing(id).values, fault) &&
    !lyingOn(id).some(({ equipment = '' }) => MACHINES[kindOf(id)]!.parts[equipment]?.cures.includes(fault))
  /** What was found dead since the switch was opened and locked */
  const [deadWires, deadParts] = [new Set<string>(), new Set<string>()]
  const charged = new Set(machines.filter(({ equipment }) => equipment === 'heat-pump').map(({ id }) => id))
  /** Meters that showed a voltage since the power was last switched on */
  const provenMeters = new Set<string>()
  /** Pumps that were emptied while both valves were closed */
  const drained = new Set<string>()
  const hasProver = world.things.some(({ equipment }) => equipment === 'proving-unit')
  const isSafe = (id: string) =>
    is(id, 'disconnect', 'off') &&
    locksOn(id).length > 0 &&
    deadWires.has(id) &&
    (kindOf(id) !== 'heat-pump' || deadParts.has(id)) &&
    casingPressure(id) === 0
  /** In psi, of the water that stands in a pump */
  const casingPressure = (id: string) => (kindOf(id) !== 'water-pump' || drained.has(id) ? 0 : TANK)

  /** Why nobody may work inside now */
  const whyNotInside = (id: string): Refusal | null => {
    const { name, equipment = '' } = world.thing(id)
    if (is(id, 'cover', 'open') && !isWorn(world, 'safety-glasses'))
      return unsafe(`Put on the safety glasses first. ${WHY_GLASSES}`)
    if (is(id, 'cover', 'closed')) return { message: `Open the ${MACHINES[equipment]!.cover} first.` }
    if (!deadWires.has(id))
      return unsafe(
        `Test the ${name} with the multimeter first. A lock does not show that the wires are dead.`,
      )
    if (equipment === 'heat-pump' && !deadParts.has(id))
      return unsafe(
        charged.has(id)
          ? 'The capacitor may still hold a charge. Use the discharge tool on it, and then measure again.'
          : 'Measure the capacitor once more. Touch it only when the meter shows 0 V.',
      )
    return null
  }
  const refuseSetting = (id: string, property: string, value: unknown): Refusal | null => {
    const { name, equipment = '' } = world.thing(id)
    const { cover, inside } = MACHINES[equipment]!
    const isOpen = is(id, 'cover', 'open')
    const isRunning = is(id, 'on', true)
    if (inside.includes(property)) return whyNotInside(id)
    if (property === 'disconnect' && value === 'off')
      return isRunning
        ? { message: `Stop the ${name} with its stop button first. Then open the disconnect switch.` }
        : null
    if (property === 'disconnect') {
      if (locksOn(id).length)
        return unsafe(
          'Your lock holds the disconnect switch off. Finish the work, close the machine, and take your lock off first.',
        )
      return isOpen ? unsafe(`Close the ${cover} first.`) : null
    }
    if (property === 'cover' && value === 'open') {
      if (!isWorn(world, 'safety-glasses'))
        return unsafe(`Put on the safety glasses first. ${WHY_GLASSES} Safety gear is at the gear wall.`)
      if (is(id, 'disconnect', 'on'))
        return unsafe(
          `Switch the disconnect switch of the ${name} off, and lock it first. Someone could start it while your hands are inside.`,
        )
      if (!locksOn(id).length)
        return unsafe('Put your personal lock on the disconnect switch first. Off is not enough.')
      if (casingPressure(id))
        return unsafe(
          'There is still water inside. Close both valves and open the drain first. Do not trust the check valve alone.',
        )
    }
    if (['suction-valve', 'discharge-valve', 'drain'].includes(property) && isOpen)
      return unsafe('Close the pump casing first. Water would run out of the open pump.')
    if (property === 'drain' && value === 'open' && isRunning)
      return { message: `Stop the ${name} before you open its drain.` }
    return null
  }

  world.addGuard(({ action, target, to, with: tool, property = '', value }) => {
    if (action === 'travel' || action === 'inspect') return null
    const place = world.placeOf(target)
    if (action === 'place' && place.at === 'worn' && kindOf(target) === 'safety-glasses') {
      const open = machines.find(({ id }) => is(id, 'cover', 'open'))
      if (open) return unsafe(`Close the ${open.name} before you take off the glasses. ${WHY_GLASSES}`)
    }
    if (action === 'pick-up' && place.at === 'on' && Object.hasOwn(MACHINES, kindOf(place.id))) {
      if (kindOf(target) !== 'personal-lock') return whyNotInside(place.id)
      return is(place.id, 'cover', 'open')
        ? unsafe(
            `Close the ${MACHINES[kindOf(place.id)]!.cover} first. The lock comes off last, when nobody works on the machine.`,
          )
        : null
    }
    if (action === 'place' && to !== undefined && Object.hasOwn(MACHINES, kindOf(to))) {
      if (kindOf(target) === 'personal-lock')
        return is(to, 'disconnect', 'on')
          ? 'Switch the disconnect switch off first. The lock only fits through the handle when it is off.'
          : null
      const refusal = whyNotInside(to)
      if (refusal) return refusal
      if (lyingOn(to).some(({ equipment }) => equipment === kindOf(target)))
        return 'There is a new one in it already.'
      if (kindOf(target) === 'drive-belt' && !is(to, 'tension', 'slack'))
        return 'Set the tension of the belt to slack first. A belt that is forced over a wheel breaks inside.'
      return null
    }
    if (!Object.hasOwn(MACHINES, kindOf(target))) return null
    if (action === 'use' && kindOf(tool) === 'bleed-resistor') {
      if (is(target, 'cover', 'closed')) return 'Open the door first.'
      return deadWires.has(target)
        ? null
        : unsafe('Test the wires with the multimeter first. This tool is not made for live wires.')
    }
    if (
      action === 'switch-on' &&
      kindOf(target) === 'water-pump' &&
      is(target, 'drain', 'open') &&
      is(target, 'disconnect', 'on')
    )
      return 'Close the drain first. The water would run out on the floor.'
    return action === 'set' ? refuseSetting(target, property, value) : null
  })

  // --- Starting and stopping ---

  const motorFaults = (id: string): MotorFaults => ({
    wornBelt: isFaulty(id, 'worn-belt'),
    badBearing: isFaulty(id, 'bad-bearing'),
  })
  const motorNow = (id: string) => conveyor(String(world.value(id, 'tension')), motorFaults(id))
  const pumpNow = (id: string) =>
    pumping({
      suction: is(id, 'suction-valve', 'open'),
      discharge: Number(world.value(id, 'discharge-valve')),
      wornSeal: isFaulty(id, 'worn-seal'),
      clogged: isFaulty(id, 'clogged'),
    })
  const heatNow = (id: string) =>
    moveHeat({
      mode: String(world.value(id, 'mode')),
      outdoor: Number(world.value(id, 'outdoor')),
      dirtyFilter: isFaulty(id, 'dirty-filter'),
      lowCharge: isFaulty(id, 'low-charge'),
      slowFan: isFaulty(id, 'weak-capacitor'),
    })
  const runsNow = (id: string) => is(id, 'on', true)
  const trip = (id: string) => {
    world.setValue(id, 'on', false)
    world.setValue(id, 'relay', 'tripped')
  }
  /** Why a machine that was just started stands still again */
  const whyItStops = (id: string): string | undefined => {
    if (is(id, 'disconnect', 'off')) {
      const words = 'You press start. Nothing moves and nothing hums. The button is back at stop.'
      if (kindOf(id) === 'conveyor-motor' && is(id, 'relay', 'tripped'))
        return `${words} But this shows nothing yet: the overload relay has tripped, so the motor would not start anyway. Set it to ready and try again.`
      if (!locksOn(id).length)
        return `${words} But this proves nothing for later: with no lock on it, somebody can switch the power on again. Put your lock on and press start again.`
      world.setValue(id, 'tried', true)
      return words
    }
    if (kindOf(id) !== 'conveyor-motor') return undefined
    if (is(id, 'relay', 'tripped'))
      return 'You press start. Nothing happens: the overload relay has tripped. Find out why before you set it to ready.'
    if (isFaulty(id, 'blown-fuse')) {
      trip(id)
      return 'The motor hums loudly and does not turn. After a few seconds the overload relay trips.'
    }
    const hold = world.value(id, 'hold')
    if (hold === 'across-start' && !isFaulty(id, 'worn-contact')) return undefined
    return `The motor turns only while you hold the start button. When you let go, the contactor drops out, and the motor stops.${hold === 'across-stop' ? ' And as long as you hold it, the stop button does nothing.' : ''}`
  }
  /** What happens by itself after a deed */
  const settle = (id: string): string[] => {
    if (kindOf(id) === 'water-pump') {
      const isShut = is(id, 'suction-valve', 'closed') && world.value(id, 'discharge-valve') === 0
      if (!isShut) drained.delete(id)
      else if (is(id, 'drain', 'open')) drained.add(id)
    }
    if (kindOf(id) !== 'conveyor-motor' || !runsNow(id)) return []
    const { current } = motorNow(id)
    if (is(id, 'relay', 'tripped')) {
      world.setValue(id, 'on', false)
      return ['The relay has tripped, and the motor stops.']
    }
    if (current <= Number(world.value(id, 'overload'))) return []
    trip(id)
    return [
      `The motor draws ${current} A, more than the relay is set to. After a while the relay trips, and the motor stops.`,
    ]
  }
  world.addEffect(({ action, target, property, value, to }) => {
    if (action === 'travel') return undefined
    const messages: string[] = []
    let isInstead = false
    const machine = [to, target].find((id) => id !== undefined && Object.hasOwn(MACHINES, kindOf(id)))
    if (action === 'switch-on' && machine) {
      const why = whyItStops(machine)
      if (why) {
        world.setValue(machine, 'on', false)
        messages.push(why)
        isInstead = true
      }
    }
    if (action === 'set' && property === 'disconnect' && value === 'on' && machine) {
      charged.add(machine)
      provenMeters.clear()
    }
    if (action === 'place' && machine && to === machine) {
      if (kindOf(target) === 'personal-lock')
        messages.push('The lock clicks shut, and the handle cannot move. Your name is on the tag.')
      else {
        messages.push(MACHINES[kindOf(machine)]!.parts[kindOf(target)]!.done)
      }
    }
    for (const { id } of machines) {
      messages.push(...settle(id))
      // A test says nothing about the time after the switch or the lock has moved.
      if (is(id, 'disconnect', 'on') || !locksOn(id).length) {
        deadWires.delete(id)
        deadParts.delete(id)
        world.setValue(id, 'tried', false)
      }
    }
    return messages.length ? { message: messages.join(' '), isInstead } : undefined
  })

  // --- Measuring ---

  const reading = (property: string, name: string, value: number, unit: string) => ({
    property,
    value,
    text: `${name} ${value} ${unit}`,
  })
  const told = (readings: NonNullable<Tried['readings']>, more = ''): Tried => ({
    message: `It shows: ${readings.map(({ text }) => text).join(', ')}.${more && ` ${more}`}`,
    readings,
  })
  const testVolts = (id: string, tool: string): Tried => {
    const isLive = is(id, 'disconnect', 'on')
    const isHeatPump = kindOf(id) === 'heat-pump'
    const readings = isHeatPump
      ? [reading('voltage', 'from wire to wire', isLive ? 240 : 0, 'V')]
      : (
          [
            ['voltage-ab', 'from A to B'],
            ['voltage-bc', 'from B to C'],
            ['voltage-ca', 'from C to A'],
          ] as const
        ).map(([property, name], i) =>
          reading(
            property,
            name,
            isLive && (i === 2 || !isFaulty(id, 'blown-fuse')) ? PLATE.volts : 0,
            'V',
          ),
        )
    readings.push(
      reading('voltage-to-ground', 'the highest to ground', isLive ? (isHeatPump ? 120 : 277) : 0, 'V'),
    )
    if (isLive) {
      provenMeters.add(tool)
      return told(
        readings,
        readings.some(({ value }) => !value)
          ? 'One pair of wires has its full voltage, and the other two have none. The machine is live, and one wire is open.'
          : 'The machine is live.',
      )
    }
    const isLocked = locksOn(id).length > 0
    // A meter that was not tried on something live may only be broken.
    const isDoubtful = hasProver && !provenMeters.has(tool)
    const isProof = isLocked && !isDoubtful
    if (isProof) deadWires.add(id)
    if (isHeatPump && is(id, 'cover', 'open')) {
      const left = charged.has(id) ? CAPACITOR.volts : 0
      readings.push(reading('capacitor-voltage', 'at the capacitor', left, 'V'))
      if (!left) {
        if (isProof) deadParts.add(id)
        readings.push(
          reading(
            'capacitance',
            'the capacitor holds',
            isFaulty(id, 'weak-capacitor') ? CAPACITOR.weak : CAPACITOR.rated,
            'µF',
          ),
        )
      }
    }
    return told(
      readings,
      isDoubtful
        ? 'That may also be a broken meter. Test it on the proving unit, and then test here again.'
        : isLocked
          ? `The wires are dead.${isHeatPump && is(id, 'cover', 'open') && charged.has(id) ? ' But the capacitor is still charged. Do not touch it.' : ''}${hasProver ? ' Now try the meter on the proving unit once more, to see that it still works.' : ''}`
          : 'The wires are dead now, but no lock keeps them so. Lock the switch, and then test again.',
    )
  }
  const currentOf = (id: string) => {
    if (!runsNow(id)) return 0
    return { 'conveyor-motor': motorNow, 'water-pump': pumpNow, 'heat-pump': heatNow }[kindOf(id)]!(id)
      .current
  }
  const clamp = {
    try: ({ id }: { id: string }) => told([reading('current', 'current', currentOf(id), 'A')]),
  }
  const volts = {
    try: ({ id }: { id: string }, tool: { id: string }) => testVolts(id, tool.id),
  }
  const bearing = (now: (id: string) => { bearing: number }) => ({
    try: ({ id }: { id: string }) =>
      told([reading('bearing', 'bearing', runsNow(id) ? now(id).bearing : ROOM, '°F')]),
  })
  useTools(world, {
    'multimeter > proving-unit': {
      try(_, tool) {
        provenMeters.add(tool.id)
        return told([reading('voltage', 'voltage', 240, 'V')], 'Your meter works.')
      },
    },
    'multimeter > conveyor-motor': volts,
    'multimeter > water-pump': volts,
    'multimeter > heat-pump': volts,
    'clamp-meter > conveyor-motor': clamp,
    'clamp-meter > water-pump': clamp,
    'clamp-meter > heat-pump': clamp,
    'infrared-thermometer > conveyor-motor': bearing(motorNow),
    'infrared-thermometer > water-pump': bearing(pumpNow),
    'gauge-set > heat-pump': {
      try({ id }) {
        const rest = pressureAt(70)
        const now = runsNow(id) ? heatNow(id) : { 'low-side': rest, 'high-side': rest }
        return told(
          [
            reading('low-side', 'low side', now['low-side'], 'psi'),
            reading('high-side', 'high side', now['high-side'], 'psi'),
          ],
          runsNow(id) ? '' : 'It is not running, so both sides are the same.',
        )
      },
    },
    'air-thermometer > heat-pump': {
      try({ id }) {
        const inside = INDOOR[String(world.value(id, 'mode'))]!
        const now = runsNow(id) ? heatNow(id) : { 'air-in': inside, 'air-out': inside }
        return told([
          reading('air-in', 'air going in', now['air-in'], '°F'),
          reading('air-out', 'air coming out', now['air-out'], '°F'),
        ])
      },
    },
    'bleed-resistor > heat-pump': {
      try({ id }) {
        const was = charged.delete(id)
        return {
          message: was
            ? 'You hold the probes on both terminals for some seconds. Measure again before you touch it.'
            : 'The capacitor was empty already.',
        }
      },
    },
  })

  // --- What a person sees ---

  /** The words about the switch, the lock and the cover */
  const standing = (id: string) =>
    [
      `the disconnect switch is ${world.value(id, 'disconnect')}`,
      locksOn(id).length ? 'your lock and tag are on it' : '',
      `the ${MACHINES[kindOf(id)]!.cover} ${kindOf(id) === 'conveyor-motor' ? 'are' : 'is'} ${world.value(id, 'cover')}`,
    ]
      .filter(Boolean)
      .join(', ')
  for (const { id, values } of machines) {
    world.setValue(id, 'tried', false)
    if (has(values, 'running') && !(kindOf(id) === 'conveyor-motor' && whyItStops(id)))
      world.setValue(id, 'on', true)
    settle(id)
  }
  const kinds = Object.fromEntries(
    Object.keys(MACHINES).map((kind) => [kind, SERVICE[kind as keyof typeof SERVICE]]),
  )
  const OFF = 'none'
  runModels(world, kinds, ({ id, equipment, show, say }) => {
    const [isRunning, isOpen] = [runsNow(id), is(id, 'cover', 'open')]
    show({ 'safe-to-work': isSafe(id), locked: locksOn(id).length > 0 })
    const seen: string[] = []
    if (equipment === 'conveyor-motor') {
      const now = motorNow(id)
      const { wornBelt, badBearing } = motorFaults(id)
      show({ speed: isRunning ? now.speed : 0, 'belt-speed': isRunning ? now['belt-speed'] : 0 })
      seen.push(
        isRunning
          ? `the motor turns at ${now.speed.toLocaleString('en-US')} turns a minute, and the conveyor moves at ${now['belt-speed']} feet a minute`
          : 'the motor and the conveyor stand still',
      )
      if (isRunning && now['belt-speed'] < 100) seen.push('The drive belt squeals and slips')
      if (isRunning && badBearing) seen.push('The motor growls')
      if (is(id, 'relay', 'tripped')) seen.push('The overload relay has tripped')
      if (isOpen) {
        seen.push(`The dial of the overload relay is at ${world.value(id, 'overload')} A`)
        seen.push(
          `The drive belt is ${wornBelt ? 'cracked and shiny' : 'whole'}, and its tension is ${String(world.value(id, 'tension')).replace('-', ' ')}`,
        )
        if (badBearing) seen.push('The shaft grinds when you turn it by hand')
        if (isFaulty(id, 'blown-fuse')) seen.push('The window of one fuse is black')
        if (isFaulty(id, 'worn-contact')) seen.push('The holding contact of the contactor is burned')
        if (is(id, 'hold', 'loose')) seen.push('Two wires of the holding contact hang loose')
      }
    } else if (equipment === 'water-pump') {
      const now = pumpNow(id)
      const isIsolated = is(id, 'suction-valve', 'closed') && world.value(id, 'discharge-valve') === 0
      const water = casingPressure(id)
      const shown = isRunning
        ? now
        : {
            flow: 0,
            'suction-pressure': water,
            'discharge-pressure': water,
            leak: now.leak && water ? 30 : 0,
          }
      const { flow, leak } = shown
      show({
        flow,
        leak,
        'suction-pressure': shown['suction-pressure'],
        'discharge-pressure': shown['discharge-pressure'],
      })
      seen.push(
        `${isRunning ? `the pump moves ${flow} gallons a minute` : 'the pump stands still'}. The dial before it shows ${shown['suction-pressure']} psi, and the one behind it ${shown['discharge-pressure']} psi`,
      )
      if (isRunning && is(id, 'suction-valve', 'closed'))
        seen.push('No water comes in. The seal runs dry and gets hot. Stop the pump')
      else if (isRunning && !flow) seen.push('The water has nowhere to go and gets hot. Do not leave it so')
      if (isRunning && flow && isFaulty(id, 'clogged'))
        seen.push('It crackles as if marbles went through it')
      seen.push(
        leak
          ? `Water drips from the shaft, ${leak} drops a minute`
          : isFaulty(id, 'worn-seal')
            ? 'The floor under the shaft is wet'
            : 'The shaft is dry',
      )
      if (!isRunning && is(id, 'drain', 'open') && !isIsolated)
        seen.push('Water runs out of the drain and does not stop, as a valve is still open')
      if (isOpen)
        seen.push(
          `The faces of the seal are ${isFaulty(id, 'worn-seal') ? 'scratched' : 'smooth'}, and the strainer is ${isFaulty(id, 'clogged') ? 'full of leaves' : 'clean'}`,
        )
    } else {
      const now = heatNow(id)
      const isCooling = is(id, 'mode', 'cool')
      const { power, cop } = now
      show(
        isRunning
          ? { power, cop, 'heat-moved': now['heat-moved'] }
          : { power: 0, cop: OFF, 'heat-moved': 0 },
      )
      seen.push(
        isRunning
          ? `it ${isCooling ? 'takes heat out of the room and gives it off outdoors' : 'takes heat from the air outdoors and brings it into the room'}. It is ${world.value(id, 'outdoor')} °F outdoors. The screen shows ${now['heat-moved']} thousand Btu an hour ${isCooling ? 'taken out of' : 'brought into'} the room, with ${power} kW of power. That is ${cop} times as much heat as the power it uses`
          : 'it stands still',
      )
      if (isRunning && isFaulty(id, 'weak-capacitor')) seen.push('The outdoor fan turns slowly')
      if (isOpen) {
        seen.push(`The filter is ${isFaulty(id, 'dirty-filter') ? 'gray with dust' : 'clean'}`)
        if (isFaulty(id, 'weak-capacitor')) seen.push('The top of the capacitor bulges')
      }
    }
    seen.push(standing(id).replace(/^t/, 'T'))
    say(seen.join('. '))
  })
}
