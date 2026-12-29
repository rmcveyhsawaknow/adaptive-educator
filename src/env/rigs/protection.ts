import type { Equipment, Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { number, runModels, useTools } from '../lab/model-table'
import { isWorn, logRigs, rounding, TO_LOG, within, asText } from './logger'

// Relays that cut off a fault, and a line that is made safe to work on. No three.js here.
// Sources of the numbers: docs/environments/grid-control.md.

/** How long a relay waits, in s: the "standard inverse" curve of IEC 60255. Never when the current is below its setting. */
export function waits(current: number, setting: number, dial: number): number | undefined {
  const times = current / setting
  return times > 1 ? (dial * 0.14) / (times ** 0.02 - 1) : undefined
}
/** How long a breaker takes to open, in s */
export const OPENING = 0.1

/** A line with relay A at the substation and relay B half way. Currents in A. */
export const feederOf = (values: Values = {}) => {
  const [allLoad, near] = [
    within(values['load-a'], 400, 50, 2000),
    within(values['near-fault'], 5000, 500, 40000),
  ]
  return {
    /** What the customers draw, behind A and behind B */
    loads: { a: allLoad, b: Math.min(allLoad, within(values['load-b'], allLoad / 2, 10, 2000)) },
    /** What flows into a fault before B and into one behind it, which is farther away */
    faults: { near, far: Math.min(near, within(values['far-fault'], 0.4 * near, 300, 40000)) },
    isStuck: (values['b-stuck'] ?? 0) > 0,
  }
}
export type FaultAt = 'none' | 'near' | 'far'
export interface Relays {
  'setting-a': number
  'dial-a': number
  'setting-b': number
  'dial-b': number
  fault: FaultAt
}
export function protect(relays: Relays, values?: Values) {
  const { loads, faults, isStuck } = feederOf(values)
  const { fault } = relays
  const current = {
    a: fault === 'none' ? loads.a : faults[fault],
    b: fault === 'far' ? faults.far : fault === 'near' ? 0 : loads.b,
  }
  const [a, b] = [
    waits(current.a, relays['setting-a'], relays['dial-a']),
    waits(current.b, relays['setting-b'], relays['dial-b']),
  ]
  // B is first when its breaker has opened before A has waited long enough.
  const isBFirst = b !== undefined && !isStuck && (a === undefined || b + OPENING <= a)
  // Then A still sees what the customers before B draw. When that is above its setting, it waits on, only slower.
  const after =
    isBFirst && a !== undefined
      ? waits(loads.a - loads.b, relays['setting-a'], relays['dial-a'])
      : undefined
  const aOpens = a !== undefined && (!isBFirst || after !== undefined)
  const bOpens = b !== undefined && !isStuck && !(aOpens && !isBFirst && a! + OPENING <= b)
  const cleared = Math.min(aOpens && !isBFirst ? a! + OPENING : Infinity, bOpens ? b! + OPENING : Infinity)
  return {
    current,
    'time-a': a,
    'time-b': b,
    margin: a !== undefined && b !== undefined ? a - b : undefined,
    aOpens,
    bOpens,
    /** The stuck breaker shows only when relay B has called for it. */
    isStuck: isStuck && b !== undefined && (a === undefined || b < a + OPENING),
    /** When no current feeds the fault any more */
    cleared: fault !== 'none' && Number.isFinite(cleared) ? cleared : undefined,
  }
}
const TIMED = {
  'time-a': { name: 'relay A waits', unit: 's', digits: 2 },
  'time-b': { name: 'relay B waits', unit: 's', digits: 2 },
  margin: { name: 'A waits longer by', unit: 's', digits: 2 },
  cleared: { name: 'current cut off after', unit: 's', digits: 2 },
}
export const relaysOf = (world: World, id: string): Relays => {
  const read = (property: string) => Number(world.value(id, property))
  return {
    'setting-a': read('setting-a'),
    'dial-a': read('dial-a'),
    'setting-b': read('setting-b'),
    'dial-b': read('dial-b'),
    fault: world.value(id, 'fault') as FaultAt,
  }
}

/** The yard line. Volts are between the wires, in kV. */
const VOLTS = 138
const two = (property: string, name: string, first: [string, string], second: [string, string]) => ({
  type: 'choice' as const,
  property,
  name,
  options: [first, second].map(([value, label]) => ({ value, label })),
  value: first[0],
})
const YARD_GEAR = ['hard-hat', 'face-shield', 'insulating-gloves']
const WHY_GEAR = 'A line at 138 kV can throw an arc across the air.'
const setting = (relay: 'A' | 'B') =>
  number(`setting-${relay.toLowerCase()}`, `current that starts relay ${relay}`, {
    min: 50,
    max: 1500,
    step: 50,
    value: 600,
    unit: 'A',
  })
const dial = (relay: 'A' | 'B') =>
  number(`dial-${relay.toLowerCase()}`, `time dial of relay ${relay}`, {
    min: 0.05,
    max: 1,
    step: 0.05,
    value: 0.1,
  })

export const PROTECTION = {
  'relay-panel': {
    name: 'relay panel',
    about: (values) => {
      const { loads, faults } = feederOf(values)
      return `A model of a line that leaves a substation. Relay A watches it at the start, and relay B half way. Each one can open its breaker. A relay starts when the current goes above its setting, and waits less the more current flows. The time dial makes the whole wait longer. On a usual day ${loads.a} A pass relay A and ${loads.b} A pass relay B. A fault before B draws ${faults.near} A, and one behind B draws ${faults.far} A. A breaker takes 0.1 seconds to open.`
    },
    controls: [
      setting('A'),
      dial('A'),
      setting('B'),
      dial('B'),
      {
        type: 'choice',
        property: 'fault',
        name: 'fault',
        options: [
          { value: 'none', label: 'none' },
          { value: 'near', label: 'before relay B' },
          { value: 'far', label: 'behind relay B' },
        ],
        value: 'none',
      },
    ],
    accepts: [TO_LOG],
  },
  'line-bay': {
    name: 'line bay',
    about:
      'The place in the yard where a line at 138 kilovolts arrives. A gray breaker can cut the current. On each side of it is an isolator, an arm that swings open so that you can see the gap. An isolator cannot cut a current. A third arm joins the line to the ground. You work them from a panel, for both ends of the line.',
    controls: [
      two('breaker', 'breaker', ['closed', 'closed'], ['open', 'open']),
      two('isolators', 'isolators', ['closed', 'closed'], ['open', 'open']),
      two('tags', 'locks and tags', ['off', 'off'], ['on', 'on']),
      two('ground', 'ground switch', ['open', 'open'], ['closed', 'closed']),
    ],
    accepts: [{ with: 'voltage-detector', action: 'measure', label: 'Test the {thing} with the {tool}' }],
  },
  'voltage-detector': {
    name: 'voltage detector',
    about:
      'A yellow stick, 3 meters long, with a detector at its tip. It shows the voltage of the line without touching you.',
    movable: true,
    needs: { gear: YARD_GEAR, why: WHY_GEAR },
  },
} satisfies Record<string, Equipment>

export function simulateProtection(world: World): void {
  /** Line bays that were found dead since they were tagged */
  const proven = new Set<string>()
  const is = (id: string, property: string, value: string) => world.value(id, property) === value
  /** Why a step cannot be done now */
  const refusal = (id: string, property: string, value: unknown): string | null => {
    const [isGrounded, isTagged] = [is(id, 'ground', 'closed'), is(id, 'tags', 'on')]
    switch (`${property} ${String(value)}`) {
      case 'breaker closed':
        if (isGrounded)
          return 'The line is joined to the ground. Closing the breaker now would short it out. Open the ground switch first.'
        return isTagged
          ? 'There is a tag on it: people may be at work on the line. Take off the locks and tags first.'
          : is(id, 'isolators', 'open')
            ? 'Close the isolators first. They must never close onto a line that the breaker has made live.'
            : null
      case 'isolators open':
        return is(id, 'breaker', 'closed')
          ? 'Open the breaker first. An isolator cannot cut a current, and an arc would jump across the gap.'
          : null
      case 'isolators closed':
        if (isTagged) return 'They are locked and tagged. Take off the locks and tags first.'
        return is(id, 'breaker', 'closed')
          ? 'Open the breaker first. An isolator must never close onto a current.'
          : null
      case 'tags on':
        if (is(id, 'breaker', 'closed'))
          return 'Open the breaker again first. It stays open while people are at work.'
        return is(id, 'isolators', 'open')
          ? null
          : 'Open the isolators first. A lock belongs on a gap that you can see.'
      case 'tags off':
        return isGrounded
          ? 'Open the ground switch first. The locks come off last, when nobody works on the line.'
          : null
      case 'ground closed':
        if (!isTagged)
          return 'Open the isolators, and lock and tag them first. Otherwise someone could switch the line on while you ground it.'
        return proven.has(id)
          ? null
          : 'Test the line with the voltage detector first. Never ground a line that may be live.'
      default:
        return null
    }
  }
  world.addGuard(({ action, target, property = '', value }) => {
    if (action !== 'set' || world.thing(target).equipment !== 'line-bay') return null
    const missing = YARD_GEAR.filter((gear) => !isWorn(world, gear))
    if (missing.length)
      return {
        message: `Put on the ${missing.map((gear) => gear.replaceAll('-', ' ')).join(' and the ')} first. ${WHY_GEAR}`,
        unsafe: true,
      }
    const message = refusal(target, property, value)
    return message ? { message, unsafe: true } : null
  })
  /** How the switches stood when each line was tested */
  const testedAt = new Map<string, string>()
  const standing = (id: string) =>
    `${String(world.value(id, 'breaker'))} ${String(world.value(id, 'isolators'))}`
  const LIVE = { property: 'line-voltage', name: 'voltage of the line' }
  useTools(world, {
    'voltage-detector > line-bay': {
      try({ id, show }) {
        const volts = is(id, 'breaker', 'closed') && is(id, 'isolators', 'closed') ? VOLTS : 0
        show({ [LIVE.property]: volts })
        testedAt.set(id, standing(id))
        if (!volts && is(id, 'tags', 'on')) proven.add(id)
        return {
          message: volts
            ? `The detector lights up and beeps: ${volts} kV. The line is live, and the detector works.`
            : 'The detector stays dark: 0 kV.',
          readings: [{ property: LIVE.property, value: volts, text: `${LIVE.name} ${volts} kV` }],
          setup: `breaker ${String(world.value(id, 'breaker'))}, isolators ${String(world.value(id, 'isolators'))}`,
        }
      },
    },
  })
  logRigs(world, {
    'relay-panel': {
      channels: TIMED,
      setup(rig) {
        const relays = relaysOf(world, rig.id)
        return `A ${relays['setting-a']} A at ${relays['dial-a']}, B ${relays['setting-b']} A at ${relays['dial-b']}, fault ${relays.fault === 'near' ? 'before B' : 'behind B'}`
      },
      refuse: ({ id }) =>
        is(id, 'fault', 'none')
          ? 'Set a fault first. Without one, no relay should start.'
          : world.value(id, 'time-a') === 'none' && world.value(id, 'time-b') === 'none'
            ? 'No relay starts, so there is no time to read. The fault goes on.'
            : undefined,
    },
  })
  const timed = rounding(TIMED)
  runModels(world, PROTECTION, ({ id, equipment, show, say }) => {
    if (equipment === 'line-bay') {
      const states = ['breaker', 'isolators', 'tags', 'ground'].map((property) =>
        String(world.value(id, property)),
      )
      if (states[2] !== 'on') proven.delete(id)
      show({ 'safe-to-work': states.join(' ') === 'open open on closed' })
      // A test says nothing about the time after a switch has moved.
      if (testedAt.get(id) !== standing(id)) show({ 'line-voltage': 'none' })
      return say(
        `the breaker is ${states[0]}, and the isolators are ${states[1]}. ${states[2] === 'on' ? 'Locks and tags are on them' : 'No locks or tags are on them'}. The ground switch is ${states[3]}${states[3] === 'closed' ? ', and the line is joined to the ground' : ''}`,
      )
    }
    if (equipment !== 'relay-panel') return
    const relays = relaysOf(world, id)
    const { loads } = feederOf(world.thing(id).values)
    const { aOpens, bOpens, isStuck, current, ...times } = protect(relays, world.thing(id).values)
    const shown = timed({
      'time-a': times['time-a'] ?? 0,
      'time-b': times['time-b'] ?? 0,
      margin: times.margin ?? 0,
      cleared: times.cleared ?? 0,
    })
    const told = Object.fromEntries(
      Object.entries(shown).map(([property, value]) => [
        property,
        times[property as keyof typeof times] === undefined ? 'none' : value,
      ]),
    )
    const isFault = relays.fault !== 'none'
    // A relay that starts at what the customers draw is set wrong, whatever its breaker does.
    const usual = protect({ ...relays, fault: 'none' }, world.thing(id).values)
    const isTouchy = usual['time-a'] !== undefined || usual['time-b'] !== undefined
    const isWrong = !isFault && isTouchy
    const opened = aOpens && bOpens ? 'both' : aOpens ? 'a' : bOpens ? 'b' : 'none'
    const dark = aOpens ? 'all' : bOpens ? 'half' : 'none'
    show({
      ...told,
      opened,
      dark,
      'trips-by-itself': isWrong,
      /** The fault is cut off, and nobody loses power who need not */
      'is-selective': isFault && !isTouchy && opened === (relays.fault === 'near' ? 'a' : 'b'),
    })
    const wait = (relay: 'A' | 'B') => {
      const time = told[`time-${relay.toLowerCase()}`]
      const amps = current[relay === 'A' ? 'a' : 'b']
      return `${amps} A pass relay ${relay}, which ${time === 'none' ? 'does not start' : `waits ${asText(TIMED['time-a'], Number(time))}`}`
    }
    say(
      [
        isFault
          ? `there is a fault ${relays.fault === 'near' ? 'before' : 'behind'} relay B`
          : `there is no fault, and the customers draw ${loads.a} A`,
        `${wait('A')}, and ${wait('B')}`,
        ...(isStuck ? ['The breaker of relay B is stuck and stays closed'] : []),
        opened === 'none'
          ? isFault
            ? 'No breaker opens, and the fault goes on'
            : isWrong
              ? 'The customers keep their power only because of that. The relay should not start on a usual day'
              : 'Both breakers stay closed, as they should'
          : `${opened === 'both' ? 'Both breakers open' : `The breaker of relay ${opened.toUpperCase()} opens`}, and ${dark === 'all' ? 'all customers are' : 'the customers behind relay B are'} without power${isWrong ? ', though nothing is broken' : ''}`,
        ...(isFault && isTouchy ? ['One of the relays starts on a usual day too, without a fault'] : []),
        ...(isFault && opened !== 'none'
          ? [`The current is cut off after ${asText(TIMED.cleared, shown.cleared)}`]
          : []),
      ].join('. '),
    )
  })
}
