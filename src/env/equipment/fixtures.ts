import type { World } from '../interaction/world'
import { number, runModels, useTools, type Model } from '../lab/model-table'
import { pick } from './building'
import { inches } from './inches'
import type { Catalog } from './outfit'

// The bathroom, the water heater and the furnace. docs/environments/workshop.md has the source of each limit. No
// three.js here. `src/env/rooms/workshop-fixtures.ts` draws them.

/** Inches above the floor, and inches of fall on each foot */
export const PLUMBING = { 'drain-height': 18, 'supply-height': 21, slope: 0.25 }
/** °F */
export const HEATER = { start: 150, safe: 120 }
/** The least carbon monoxide that sets off the alarm, in parts per million */
export const ALARM = 70
/** How much of the air is lost at the seam, in percent */
export const LOST = { open: 25, 'cloth-tape': 15, 'foil-tape': 3, sealant: 3 }
/** The step of the start at which a fault stops the furnace: a blocked vent, a dirty sensor, a full filter. */
export const STOPS = [0, 2, 5, 6]

const sizes = (values?: Record<string, number>) => ({ ...PLUMBING, ...values })
/** What stands on each sheet. The picture draws the same sizes. */
export const plumbingText = (sheet: string, values?: Record<string, number>): string => {
  const size = sizes(values)
  if (sheet === 'riser')
    return `the drain falls ${inches(size.slope)} on each foot toward the main pipe. A vent goes from the drain up through the roof and lets air in, so that running water does not suck a trap empty`
  if (sheet === 'sink-detail')
    return `the drain comes out of the wall ${inches(size['drain-height'])} above the floor, and the two supply valves ${inches(size['supply-height'])} above it. A trap joins the sink to the drain`
  return 'the sink and the toilet stand at the same wall. Solid lines are drains, dashed lines are vents. Lines with one dot carry cold water, and lines with two dots hot water'
}

/** What a person sees and hears at each step, when the furnace gets there. */
const STEPS = [
  'the thermostat calls, and a small light on the control board blinks',
  'a small fan hums and draws the old air out through the vent',
  'the igniter glows bright orange',
  'the gas valve clicks, and blue flames run along the burners',
  'the flames burn on, because the sensor in the flame tells the control board that they are there',
  'the big fan starts, and warm air comes out of the ducts',
]
const STUCK: Record<number, string> = {
  2: 'the small fan hums, but nothing follows. The switch that feels the draft in the vent stays open',
  5: 'the flames burn for a few seconds. Then the gas valve clicks shut and they go out, as if nobody had seen them',
  6: 'the big fan runs, but little air comes out. It gets too hot inside, a switch opens, and the flames go out',
}

export const FIXTURES = {
  // The bathroom
  'plumbing-drawing': {
    name: 'plumbing drawing',
    about: 'Three sheets that show where the pipes of a bathroom go.',
    controls: [
      pick('sheet', 'sheet', {
        'floor-plan': 'seen from above',
        riser: 'the pipes from the side',
        'sink-detail': 'the wall behind the sink',
      }),
    ],
  },
  'plastic-pipe': {
    name: 'plastic pipe',
    about:
      'A white pipe and an elbow that it fits into. The cement melts a thin layer of both, and they become one piece. There is no way to take them apart again.',
    accepts: [
      { with: 'pipe-primer', action: 'use', label: 'Wipe the {tool} on the {thing} and into the elbow' },
      { with: 'pipe-cement', action: 'use', label: 'Brush the {tool} on the {thing} and into the elbow' },
    ],
    controls: [
      pick('cut-end', 'cut end', { rough: 'rough', smooth: 'smoothed inside and outside' }),
      pick('turn', 'twist as you push it in', { none: 'none', 'quarter-turn': 'a quarter turn' }),
      pick('held', 'time that you hold it', { no: 'a moment', yes: '30 seconds' }),
      // It goes back to the first by itself, so a learner can start again as often as they need.
      pick('piece', 'pipe you work on', { 'this-one': 'the one you have', 'new-one': 'a new one' }),
    ],
  },
  'pipe-primer': {
    name: 'primer',
    about:
      'A purple liquid that softens the plastic. The cement goes on while it is still wet. Its fumes burn easily and make you dizzy: it needs fresh air, gloves that it does not soak through, and no flame nearby. This workshop has fresh air, and leaves the gloves out.',
    movable: true,
    needs: { gear: ['safety-glasses'], why: 'A splash of primer hurts your eyes.' },
  },
  'pipe-cement': {
    name: 'pipe cement',
    about:
      'A thick liquid with a brush in the lid. It sets within seconds. Its fumes burn easily and make you dizzy: it needs fresh air, gloves that it does not soak through, and no flame nearby. This workshop has fresh air, and leaves the gloves out.',
    movable: true,
    needs: { gear: ['safety-glasses'], why: 'A splash of cement hurts your eyes.' },
  },
  'wash-basin': {
    name: 'sink',
    about:
      'A white bathroom sink on two legs. Below it you see the drain, the place for the trap and the two supply valves. A trap is a bend that keeps some water, and that water stops the gas from the sewer.',
    controls: [
      pick('trap', 'trap under the sink', {
        none: 'none',
        flat: 'one with its bend on its side',
        right: 'one with its bend at the bottom',
      }),
      pick('slip-nuts', 'nuts of the trap', { loose: 'loose', 'hand-tight': 'tight by hand' }),
      pick('stopper', 'stopper', { open: 'open', closed: 'closed' }),
      pick('supply', 'supply valves', { off: 'closed', on: 'open' }),
    ],
  },
  toilet: {
    name: 'toilet',
    about:
      'A white toilet on a drain in the floor. A ring of wax between them keeps water and gas in. Two bolts hold it, and the bowl cracks when one is pulled too tight. Its valve is closed and its tank is empty, so it can be lifted.',
    controls: [
      pick('ring', 'wax ring', { old: 'the old one, pressed flat', new: 'a new one' }),
      pick('bolts', 'bolts', {
        'one-side': 'one tight, one loose',
        evenly: 'both tight, a bit at a time',
      }),
    ],
  },

  // The utility room
  'water-heater': {
    name: 'water heater',
    about:
      'A tall electric tank. At its top is a relief valve: when the water gets too hot or its pressure too high, it opens and lets water out through a pipe. A label says how soon water burns the skin of an adult badly: at 150 °F in 2 seconds, at 140 °F in 6 seconds, at 130 °F in 30 seconds, at 120 °F in 5 minutes. Small children and old people are hurt most often. Nobody opens the relief valve by hand here, because the water behind it is hot.',
    controls: [
      number('temperature', 'temperature', {
        min: 100,
        max: 150,
        step: 5,
        value: HEATER.start,
        unit: '°F',
      }),
      pick('power', 'power of the heater', { on: 'on', off: 'off' }),
      pick('relief-pipe', 'end of the relief pipe', {
        capped: 'closed with a cap',
        'open-end': 'open, just above the floor drain',
      }),
    ],
  },
  furnace: {
    name: 'gas furnace',
    about: (values) =>
      'A furnace that burns gas and warms the air of a house. It starts in six steps, and each one waits for the one before it. The gas side stays closed here: only licensed people open it. ' +
      (values?.fault === 1
        ? 'Outside, a bird has built a nest in the end of the vent.'
        : 'Outside, the end of the vent is free.'),
    controls: [
      pick('power', 'power of the furnace', { on: 'on', off: 'off' }),
      pick('call-for-heat', 'thermostat', { off: 'no call for heat', on: 'a call for heat' }),
      number('watch', 'step that you watch', {
        min: 1,
        max: STEPS.length,
        step: 1,
        value: 1,
        show: (step) =>
          `${step}, ${['the call', 'the fan in the vent', 'the igniter', 'gas and flame', 'the flame sensor', 'the big fan'][step - 1]}`,
        moves: ['Watch the next step', 'Watch the step before'],
      }),
      pick('door', 'door of the filter', { closed: 'closed', open: 'open' }),
    ],
  },
  'furnace-filter': {
    name: 'furnace filter',
    about:
      'A flat frame with folded paper, behind the lower door of the furnace. A new one lies beside it.',
    controls: [
      pick('state', 'filter in the furnace', { full: 'the one that was there', new: 'the new one' }),
    ],
  },
  'service-card': {
    name: 'service card',
    about: 'A card that hangs at the furnace. It says who does the next repair.',
    controls: [
      pick('who', 'person for the repair', {
        nobody: 'nobody yet',
        myself: 'me',
        'licensed-person': 'a licensed person',
      }),
    ],
  },
  'co-alarm': {
    name: 'carbon monoxide alarm',
    about:
      'A white box on the wall with a small screen and a test button. Carbon monoxide comes from a flame that burns badly or from a blocked vent. Nobody can see it or smell it. The button tests the horn and the battery, not the part that feels the gas. Any number above 0 needs a check of what burns in the house. When the horn sounds, everybody goes out.',
    controls: [pick('test', 'test button', { 'not-yet': 'not pressed', pressed: 'pressed' })],
  },
  'front-door': {
    name: 'front door',
    about: 'The way out. A phone lies beside it.',
    controls: [
      pick('place', 'place where you are', { inside: 'inside', outside: 'outside, calling for help' }),
    ],
  },
  duct: {
    name: 'duct',
    about:
      'Two pieces of sheet metal duct that meet under the ceiling. Warm air from the furnace runs through them, and some gets out at the seam.',
    controls: [
      pick('seam', 'seam', {
        open: 'open',
        'cloth-tape': 'gray cloth tape',
        'foil-tape': 'metal foil tape',
        sealant: 'brushed with sealant',
      }),
      pick('hangers', 'hangers', { none: 'none between the ends', spaced: 'evenly spaced' }),
    ],
  },
} satisfies Catalog

const joined = (parts: string[]) =>
  parts.map((part, i) => (i ? part[0]!.toUpperCase() + part.slice(1) : part)).join('. ')

export function simulateFixtures(world: World): void {
  const kindOf = (id?: string) => world.things.find((thing) => thing.id === id)?.equipment
  const all = (equipment: string) => world.things.filter((thing) => thing.equipment === equipment)
  const is = (id: string, property: string, value: string) => world.value(id, property) === value

  /** What was done to each pipe before it was pushed in */
  const pipes = new Map<string, { primed: boolean; glued: boolean }>()
  /** Whether each sink is full, and what the last test of it showed */
  const sinks = new Map<string, { full: boolean; tested: boolean }>()
  /** Helpers have come, shut the furnace off and let everybody in again. */
  let cleared = false
  for (const { id, equipment, values } of world.things) {
    if (equipment === 'plastic-pipe') pipes.set(id, { primed: false, glued: false })
    if (equipment === 'wash-basin') sinks.set(id, { full: false, tested: false })
    if (equipment === 'co-alarm') world.setValue(id, 'level', values?.level ?? 0)
  }

  const sounding = () =>
    !cleared && all('co-alarm').some(({ id }) => Number(world.value(id, 'level')) >= ALARM)

  world.addGuard(({ action, target, property, value }) => {
    const kind = kindOf(target)
    if (sounding() && kind !== 'front-door' && !['travel', 'inspect'].includes(action))
      return 'The alarm for carbon monoxide sounds. Leave everything as it is, go to the front door in the utility room, and call for help from outside.'
    if (
      kind !== 'front-door' &&
      !['travel', 'inspect'].includes(action) &&
      all('front-door').some(({ id }) => is(id, 'place', 'outside'))
    )
      return 'You are outside. Go back in through the front door first.'
    if (action !== 'set') return null
    if (kind === 'plastic-pipe' && property === 'cut-end' && pipes.get(target)!.glued)
      return 'The end is in the elbow already. Take a new pipe to start again.'
    if (kind === 'plastic-pipe' && ['turn', 'held'].includes(property!) && !pipes.get(target)!.glued)
      return 'There is no cement on the pipe yet, so nothing would hold.'
    if (kind === 'plastic-pipe' && ['turn', 'held'].includes(property!) && is(target, 'held', 'yes'))
      return 'The cement has set, and nothing moves any more. Take a new pipe to start again.'
    if (kind === 'wash-basin' && ['trap', 'slip-nuts'].includes(property!)) {
      if (is(target, 'supply', 'on') || sinks.get(target)!.full)
        return 'There is water in the sink. Close the supply valves and let the sink run empty first.'
      if (property === 'slip-nuts' && value === 'hand-tight' && is(target, 'trap', 'none'))
        return 'There is no trap yet that the nuts could hold.'
    }
    if (kind === 'water-heater' && property !== 'power' && !is(target, 'power', 'off'))
      return 'Switch the power of the heater off first. The temperature is set behind a cover, with live wires next to it, and hot water can come out of the pipe.'
    if (kind === 'furnace' && property === 'door' && value === 'open' && !is(target, 'power', 'off'))
      return 'Switch the power of the furnace off before you open its door. A fan turns behind it.'
    if (kind === 'furnace' && property === 'power' && value === 'on' && is(target, 'door', 'open'))
      return 'Close the door first. A switch keeps the furnace off as long as it is open.'
    if (kind === 'furnace-filter') {
      const furnace = all('furnace')[0]
      if (furnace && !is(furnace.id, 'door', 'open'))
        return 'The filter is behind the door of the furnace. Switch its power off and open the door first.'
    }
    return null
  })

  world.addEffect(({ action, target, property, value }) => {
    if (action !== 'set') return undefined
    const kind = kindOf(target)
    if (kind === 'plastic-pipe' && property === 'piece' && value === 'new-one') {
      pipes.set(target, { primed: false, glued: false })
      for (const [setting, start] of [
        ['piece', 'this-one'],
        ['cut-end', 'rough'],
        ['turn', 'none'],
        ['held', 'no'],
      ])
        world.setValue(target, setting!, start!)
      return { message: 'You take a new pipe and a new elbow.' }
    }
    // Work on the end takes the primer off again.
    if (kind === 'plastic-pipe' && property === 'cut-end') pipes.get(target)!.primed = false
    if (kind === 'toilet' && property === 'ring') {
      world.setValue(target, 'bolts', 'one-side')
      return { message: 'You loosen the bolts, lift the toilet, and set it down again on the ring.' }
    }
    if (kind === 'wash-basin') {
      const sink = sinks.get(target)!
      if (property === 'trap') world.setValue(target, 'slip-nuts', 'loose')
      if (property === 'trap' || property === 'slip-nuts') sink.tested = false
      const [closed, on] = [is(target, 'stopper', 'closed'), is(target, 'supply', 'on')]
      if (closed && on && !sink.full) {
        sink.full = true
        return { message: 'The sink fills up to the overflow.' }
      }
      // With no trap, even a thin stream shows it.
      if (!closed && on && is(target, 'trap', 'none')) sink.tested = true
      if (!closed && sink.full) {
        sink.full = false
        sink.tested = true
        return { message: 'All the water runs out at once.' }
      }
    }
    if (kind === 'front-door' && value === 'outside' && sounding()) {
      cleared = true
      for (const { id } of all('furnace')) world.setValue(id, 'power', 'off')
      return {
        message:
          'You go out into the fresh air and call 911. Firefighters come, measure the air in the house, shut the furnace off and open the windows. After a while they say that you may go in again.',
      }
    }
    return undefined
  })

  useTools(world, {
    'pipe-primer > plastic-pipe': {
      refuse: ({ id }) =>
        pipes.get(id)!.glued ? 'The cement is on already. Take a new pipe to start again.' : undefined,
      try({ id }) {
        pipes.get(id)!.primed = true
        return { message: 'A purple ring shows where the plastic is soft.' }
      },
    },
    'pipe-cement > plastic-pipe': {
      refuse: ({ id }) =>
        pipes.get(id)!.glued ? 'The cement is on already. Take a new pipe to start again.' : undefined,
      try({ id }) {
        pipes.get(id)!.glued = true
        return { message: 'You brush cement on both parts and push the pipe in as far as it goes.' }
      },
    },
  })

  const update: Record<string, (model: Model) => void> = {
    'plumbing-drawing'({ id, say }) {
      say(plumbingText(String(world.value(id, 'sheet')), world.thing(id).values))
    },
    'plastic-pipe'({ id, show, say }) {
      const { primed, glued } = pipes.get(id)!
      const [smooth, turned, held] = [
        is(id, 'cut-end', 'smooth'),
        is(id, 'turn', 'quarter-turn'),
        is(id, 'held', 'yes'),
      ]
      show({ joint: !glued ? 'none' : primed && smooth && turned && held ? 'sound' : 'weak' })
      say(
        joined([
          smooth ? 'the cut end is smooth' : 'the cut end has a rough edge',
          primed ? 'a purple ring of primer shows' : 'there is no primer on it',
          ...(glued
            ? [
                'the pipe is in the elbow, with cement',
                held
                  ? turned
                    ? 'the cement is spread all around, and it has set'
                    : 'the cement has set in stripes, with gaps between them'
                  : 'the cement is still soft, and the pipe can still move',
              ]
            : []),
        ]),
      )
    },
    'wash-basin'({ id, show, say }) {
      const { full, tested } = sinks.get(id)!
      const trap = String(world.value(id, 'trap'))
      const loose = is(id, 'slip-nuts', 'loose')
      show({
        water: full,
        leak: !tested ? 'untested' : trap === 'none' ? 'pours' : loose ? 'drips' : 'none',
        drains: !tested
          ? 'untested'
          : trap === 'right'
            ? 'well'
            : trap === 'flat'
              ? 'smells'
              : 'onto-the-floor',
      })
      say(
        joined([
          full
            ? 'the sink is full'
            : is(id, 'supply', 'on')
              ? tested
                ? 'a thin stream runs down the drain'
                : 'a thin stream runs down the drain. It is too little to show a leak'
              : 'the sink is empty',
          ...(!tested
            ? []
            : trap === 'none'
              ? ['with no trap, the water runs straight onto the floor']
              : [
                  loose ? 'water drips from the nuts of the trap' : 'the nuts of the trap are dry',
                  trap === 'right'
                    ? 'the water ran out fast, and some stays in the bend'
                    : 'the water ran out, and none stays in the bend. It smells of the sewer',
                ]),
        ]),
      )
    },
    toilet({ id, show, say }) {
      const [old, rocks] = [is(id, 'ring', 'old'), !is(id, 'bolts', 'evenly')]
      show({ rocks, leak: old || rocks })
      say(
        joined([
          rocks ? 'the toilet rocks when you push it' : 'the toilet stands firm',
          old || rocks
            ? 'after a few flushes, water shows at its foot'
            : 'after a few flushes, the floor is still dry',
        ]),
      )
    },
    'water-heater'({ id, read, show, say }) {
      const capped = is(id, 'relief-pipe', 'capped')
      show({ safe: read('temperature') <= HEATER.safe && !capped })
      say(
        joined([
          `it is set to ${read('temperature')} °F, and its power is ${is(id, 'power', 'on') ? 'on' : 'off'}`,
          capped
            ? 'a cap closes the end of the relief pipe'
            : 'the relief pipe ends open, above the floor drain',
        ]),
      )
    },
    furnace({ id, read, show, say }) {
      const given = world.thing(id).values?.fault ?? 0
      const fault =
        given === 3 && all('furnace-filter').some((filter) => is(filter.id, 'state', 'new')) ? 0 : given
      const starts = is(id, 'power', 'on') && is(id, 'call-for-heat', 'on')
      const stops = STOPS[fault] ?? 0
      const [step, last] = [read('watch'), stops || STEPS.length]
      show({ runs: starts && !stops, 'stops-at': starts ? stops : 0 })
      say(
        is(id, 'power', 'off')
          ? is(id, 'door', 'open')
            ? 'its power is off, and the filter door is open'
            : 'its power is off'
          : !starts
            ? 'it waits. Nobody asks for heat'
            : step > last
              ? `at step ${step} nothing happens. The furnace does not get that far`
              : `at step ${step}, ${step === stops ? STUCK[step] : STEPS[step - 1]}`,
      )
    },
    'furnace-filter'({ id, say }) {
      const full = is(id, 'state', 'full') && all('furnace').some(({ values }) => values?.fault === 3)
      say(
        !all('furnace').some((furnace) => is(furnace.id, 'door', 'open'))
          ? 'the filter is behind the closed door of the furnace'
          : is(id, 'state', 'new')
            ? 'the new filter is in, with its arrow in the direction of the air'
            : full
              ? 'the filter in the furnace is gray and thick with dust. No light comes through'
              : 'the filter in the furnace is still nearly white',
      )
    },
    'co-alarm'({ id, read, show, say }) {
      if (cleared) world.setValue(id, 'level', 0)
      const loud = read('level') >= ALARM
      show({ alarm: loud ? 'sounding' : 'silent' })
      say(
        joined([
          `the screen shows ${read('level')} ppm`,
          loud
            ? 'the horn sounds four times, again and again'
            : is(id, 'test', 'pressed')
              ? 'the horn sounded loudly when you pressed the button'
              : 'the horn is silent',
        ]),
      )
    },
    'front-door'({ id, show, say }) {
      show({ outside: is(id, 'place', 'outside') })
      say(is(id, 'place', 'outside') ? 'you stand outside, in the fresh air' : 'you are inside')
    },
    duct({ id, show, say }) {
      const seam = String(world.value(id, 'seam')) as keyof typeof LOST
      show({ 'air-lost': LOST[seam] })
      say(
        joined([
          `of 100 parts of air, ${LOST[seam]} get out at the seam`,
          ...(seam === 'cloth-tape' ? ['the tape dries in the heat, and its edges curl up'] : []),
          is(id, 'hangers', 'spaced') ? 'the duct hangs straight' : 'the duct sags in the middle',
        ]),
      )
    },
  }
  runModels(
    world,
    Object.fromEntries(Object.keys(update).map((id) => [id, FIXTURES[id as keyof typeof FIXTURES]])),
    (model) => update[model.equipment]!(model),
  )
}
