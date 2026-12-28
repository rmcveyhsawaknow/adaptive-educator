import type { Equipment, Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { number, runModels, useTools, type Model } from '../lab/model-table'
import { logRigs, nothing, rounded, TO_LOG, within, type Channel } from './logger'

// Copying DNA, sorting it by size on a gel, and growing bacteria on plates. No three.js here.
// docs/environments/research-lab.md says what each model leaves out.

// --- DNA ---

const tubeOf = (values: Values = {}) => ({
  /** Copies in the tube at the start */
  template: values.ready ? 6e11 : within(values.template, 10000, 0, 1e9),
  /** In base pairs */
  size: within(values.size, 500, 50, 3000),
  /** A second piece, or 0 */
  second: values['second-size'] ? within(values['second-size'], 0, 50, 3000) : 0,
  /** Where half of the primers let go, in °C */
  melting: within(values.melting, 60, 50, 72),
})
/** More copies than this and the tube runs out of building blocks. */
const FULL = 2e12
export interface Program {
  hot: number
  anneal: number
  extend: number
  cycles: number
}
/** The part of the pieces that is copied in one cycle */
export function yieldOf({ hot, anneal, extend }: Program, size: number, melting: number) {
  const part = (value: number) => Math.min(1, Math.max(0, value))
  const opens = part((hot - 89) / 5) * (hot > 97 ? 0.5 : 1)
  const holds = part((melting + 5 - anneal) / 8)
  // The enzyme needs a minute for each 1,000 base pairs.
  const finishes = part(extend / ((size / 1000) * 60)) ** 4
  return 0.95 * opens * holds * finishes
}
export const copied = (start: number, share: number, cycles: number) =>
  Math.min(Math.max(FULL, start), start * (1 + share) ** cycles)
/** One base pair weighs 650 g in a mole. */
export const nanograms = (copies: number, size: number) => ((copies * size * 650) / 6.022e23) * 1e9
/** Less than this does not glow in a gel. */
const GLOWS = 5
/** How long a wrong piece is, as a part of the right one */
const WRONG = 0.6
/** Primers hold on to wrong places when it is this much colder than where they let go. */
const TOO_COLD = 12
const DNA: Channel = { name: 'DNA in the tube', unit: 'ng', digits: 1 }

export const LADDER = [100, 200, 300, 500, 1000, 1500, 3000] as const
export const LANES = 5
/** In mm */
export const GEL = 80
/** How far a piece has moved, in mm */
export const moved = (size: number, percent: number, volts: number, minutes: number) =>
  minutes *
  (volts / 100) *
  Math.max(0.02, 1.25 - 0.2 * (percent - 1) - (0.55 + 0.07 * (percent - 1)) * Math.log10(size / 100))

export interface Lane {
  name: string
  isLadder: boolean
  /** From the brightest on, with the place in mm. One that ran off the end has none. */
  bands: { size: number; at?: number; glow: number }[]
}
export function lanesOf(world: World, gel: string): (Lane | undefined)[] {
  const read = (property: string) => Number(world.value(gel, property))
  const at = (size: number) => {
    const mm = moved(size, read('percent'), read('volts'), read('minutes'))
    return mm <= GEL ? rounded(mm, 1) : undefined
  }
  const lanes: (Lane | undefined)[] = Array.from({ length: LANES }, () => undefined)
  for (const { id, name, equipment, values } of world.things) {
    const place = world.placeOf(id)
    if (place.at !== 'on' || place.id !== gel) continue
    const isLadder = equipment === 'dna-ladder'
    const { size, second } = tubeOf(values)
    const copies = Number(world.value(id, 'copies'))
    const wrong = Number(world.value(id, 'wrong-copies'))
    const pieces = isLadder
      ? LADDER.map((size) => ({ size, glow: 40 }))
      : [
          { size, glow: nanograms(copies, size) },
          ...(second
            ? [{ size: second, glow: nanograms(Number(world.value(id, 'second-copies')), second) }]
            : []),
          ...(wrong ? [{ size: Math.round(size * WRONG), glow: nanograms(wrong, size * WRONG) }] : []),
        ].filter(({ glow }) => glow >= GLOWS)
    lanes[place.slot] = {
      name,
      isLadder,
      bands: pieces.map(({ size, glow }) => ({ size, glow, at: at(size) })),
    }
  }
  return lanes
}
const mm = (name: string): Channel => ({ name, unit: 'mm', digits: 1 })
const BANDS: Record<string, Channel> = {
  ...Object.fromEntries(LADDER.map((size) => [`ladder-${size}`, mm(`ladder, ${size} base pairs`)])),
  ...Object.fromEntries(
    Array.from({ length: LANES }, (_, i) => [
      [`lane-${i + 1}`, mm(`lane ${i + 1}`)],
      [`lane-${i + 1}-second`, mm(`lane ${i + 1}, second band`)],
    ]).flat(),
  ),
}

// --- Bacteria ---

const PER_PLATE = 0.1
/** More colonies than this cannot be counted. */
const MOST = 300
/** Hours at 37 °C until colonies can be seen */
const GROWN = 16
export const pace = (celsius: number) =>
  celsius > 45 ? 0 : Math.exp(-(((celsius - 37) / (celsius < 37 ? 12 : 9)) ** 2))
/** Always the same number from -1 to 1 for a plate, so that plates differ as real ones do. */
const luck = (id: string) => {
  let state = 7
  for (const letter of id) state = (state * 31 + letter.charCodeAt(0)) % 9973
  return Math.sin(state)
}
/** Colonies from 0.1 mL, with the spread that counting always has */
export const settled = (perMl: number, dilution: number, id: string) => {
  const mean = perMl * 10 ** -dilution * PER_PLATE
  return Math.max(0, Math.round(mean + luck(id) * Math.sqrt(mean)))
}
const COUNTED: Record<string, Channel> = {
  colonies: { name: 'colonies', unit: '', digits: 0 },
  'other-colonies': { name: 'colonies of another kind', unit: '', digits: 0 },
}
const thousands = (value: number) => value.toLocaleString('en-US')

const GLOVES = {
  gear: ['lab-gloves'],
  why: 'They protect you from the sample, and the sample from you.',
}
export const LIFE = {
  'thermal-cycler': {
    name: 'thermal cycler',
    about:
      'A block with holes for small tubes under a hot lid. It heats and cools the tubes again and again: hot, so that the two strands of DNA come apart, cooler, so that short primers find their places, and 72 °C, at which an enzyme builds the new strands. A run takes about an hour, and here it passes at once.',
    holds: { action: 'place', only: ['sample-tube'], capacity: LANES },
    controls: [
      { type: 'switch', property: 'on', name: 'run', on: false },
      number('hot', 'hot step', { min: 85, max: 99, step: 1, value: 85, unit: '°C' }),
      number('anneal', 'cool step', { min: 40, max: 72, step: 1, value: 72, unit: '°C' }),
      number('extend', 'time at 72 °C', { min: 10, max: 180, step: 10, value: 10, unit: 's' }),
      number('cycles', 'cycles', { min: 5, max: 40, step: 1, value: 5 }),
    ],
  },
  'sample-tube': {
    name: 'sample tube',
    about: (values) =>
      values?.ready
        ? 'A tiny tube with a clear drop. It holds enough DNA for a gel.'
        : `A tiny tube with a clear drop. It holds DNA, primers, building blocks and an enzyme. Half of the primers let go at ${tubeOf(values).melting} °C.`,
    movable: true,
    needs: GLOVES,
    accepts: [TO_LOG],
  },
  'dna-ladder': {
    name: 'DNA ladder',
    about: `A tube of DNA pieces whose sizes are known: ${LADDER.map(thousands).join(', ')} base pairs.`,
    movable: true,
    needs: GLOVES,
  },
  'gel-box': {
    name: 'gel box',
    about: `A slab of clear gel, ${GEL} millimeters long, under salt water. At one end it has ${LANES} small wells for samples. A voltage pulls the DNA to the other end, and small pieces run faster than large ones. A dye makes the DNA glow. Each setting is a fresh run of that length.`,
    holds: { action: 'place', only: ['sample-tube', 'dna-ladder'], capacity: LANES },
    controls: [
      number('percent', 'gel strength', { min: 1, max: 2, step: 0.5, value: 1, unit: '%' }),
      number('volts', 'voltage', { min: 60, max: 140, step: 10, value: 100, unit: 'V' }),
      number('minutes', 'time', { min: 0, max: 90, step: 5, value: 0, unit: 'minutes' }),
    ],
    accepts: [TO_LOG],
  },
  incubator: {
    name: 'incubator',
    about:
      'A warm cupboard with a glass door and room for six plates. Each setting shows the plates in it after that many hours.',
    holds: { action: 'place', only: ['culture-plate'], capacity: 6 },
    controls: [
      number('temperature', 'temperature', { min: 20, max: 50, step: 1, value: 20, unit: '°C' }),
      number('hours', 'time', { min: 0, max: 72, step: 2, value: 0, unit: 'hours' }),
    ],
  },
  'gas-burner': {
    name: 'gas burner',
    about: 'A metal tube on a foot, with a hose for gas. A blue flame makes a wire loop free of germs.',
    needs: { gear: ['safety-goggles'], why: 'What is on the loop can spit in the flame.' },
    bars: { gear: ['lab-gloves'], why: 'Thin gloves melt and burn near a flame.' },
    controls: [{ type: 'switch', property: 'on', name: 'flame', on: false }],
    accepts: [{ with: 'wire-loop', action: 'use', label: 'Hold the {tool} in the flame until it glows' }],
  },
  'wire-loop': {
    name: 'wire loop',
    about: 'A thin handle with a small loop of wire at its end. It picks up a tiny drop.',
    movable: true,
  },
  'culture-bottle': {
    name: 'culture bottle',
    about: 'A small glass bottle with a blue cap and a slightly cloudy liquid.',
    movable: true,
    accepts: [
      { with: 'wire-loop', action: 'use', label: 'Dip the {tool} into the {thing}' },
      { with: 'pipette', action: 'use', label: 'Take some of the {thing} with the {tool}' },
    ],
  },
  pipette: {
    name: 'pipette',
    about:
      'A handle with a button that takes up small amounts of liquid. It gets a clean tip each time, and thins the liquid with sterile water as far as you choose. A plate gets 0.1 mL.',
    movable: true,
    controls: [
      number('dilution', 'thinned', {
        min: 0,
        max: 7,
        step: 1,
        value: 0,
        show: (value) => (value ? `1 to ${thousands(10 ** value)}` : 'not at all'),
      }),
    ],
  },
  'culture-plate': {
    name: 'plate',
    about: 'A round, flat dish with a lid and a pale jelly that feeds bacteria.',
    movable: true,
    accepts: [
      { with: 'wire-loop', action: 'use', label: 'Streak the {tool} over the {thing}' },
      { with: 'pipette', action: 'use', label: 'Spread the drop in the {tool} over the {thing}' },
      { with: 'data-logger', action: 'measure', label: 'Count the {thing} with the camera of the {tool}' },
    ],
  },
} satisfies Record<string, Equipment>

/** What was put on a plate */
interface Sown {
  /** How far it was thinned, as a power of ten */
  dilution: number
  way: 'streaked' | 'spread'
  /** Colonies that will grow */
  own: number
  others: number
}

export function simulateLife(world: World): void {
  const isOn = (id: string) => world.value(id, 'on') === true
  const kind = (id: string) => world.thing(id).equipment
  const onIt = (id: string) => {
    const place = world.placeOf(id)
    return place.at === 'on' ? place.id : undefined
  }
  // --- Rules ---
  world.addGuard(({ action, target, to }) => {
    if (!['place', 'pick-up', 'set'].includes(action)) return null
    const lid = action === 'place' ? to : action === 'pick-up' ? onIt(target) : target
    if (!lid || !['thermal-cycler', 'gel-box'].includes(kind(lid) ?? '')) return null
    if (kind(lid) === 'thermal-cycler')
      return isOn(lid)
        ? { message: 'Switch off the run first. The lid is hot, and the program cannot change now.' }
        : null
    return action !== 'set' && Number(world.value(lid, 'minutes')) > 0
      ? {
          message:
            'Set the time to 0 for a fresh gel first. Never reach into the box while the voltage is on.',
          unsafe: true,
        }
      : null
  })

  // --- Bacteria ---
  const sown = new Map<string, Sown>()
  /** Loops, pipettes and bottles: what is on them, and whether something else came along */
  const carried = new Map<string, { bottle: string; perMl: number; isMixed: boolean }>()
  const clean = new Set<string>()
  const mixed = new Set(
    world.things.flatMap(({ id, equipment, values }) =>
      equipment === 'culture-bottle' && values?.contaminated ? [id] : [],
    ),
  )
  const perMlOf = (id: string) => within(world.thing(id).values?.['per-ml'], 2_000_000, 0, 1e9)
  const take = (bottle: Model, tool: Model) => {
    carried.set(tool.id, { bottle: bottle.id, perMl: perMlOf(bottle.id), isMixed: mixed.has(bottle.id) })
  }
  const sow = (plate: Model, tool: Model, way: Sown['way'], own: number, dilution = 0) => {
    sown.set(plate.id, {
      way,
      own,
      dilution,
      others: carried.get(tool.id)!.isMixed
        ? Math.round((3 + 2 * Math.abs(luck(plate.id))) * 10 ** -dilution)
        : 0,
    })
    carried.delete(tool.id)
    clean.delete(tool.id)
  }
  const refuse = (plate: Model, tool: Model) =>
    sown.has(plate.id)
      ? 'This plate has been used. Take a fresh one.'
      : onIt(plate.id)
        ? 'Take the plate out first.'
        : world.value(plate.id, 'grown')
          ? 'This plate has been in the incubator. Keep it shut, and take a fresh one.'
          : carried.has(tool.id)
            ? undefined
            : 'There is nothing on it yet. Take some of the culture first.'
  const nameOf = (id: string) => world.thing(id).name
  useTools(world, {
    'wire-loop > gas-burner': {
      refuse: ({ id }) => (isOn(id) ? undefined : 'Light the flame first.'),
      try(_burner, loop) {
        carried.delete(loop.id)
        clean.add(loop.id)
        return {
          message: 'The wire glows red, and nothing on it is alive. It cools down in a few seconds.',
        }
      },
    },
    'wire-loop > culture-bottle': {
      try(bottle, loop) {
        // What was on a loop that skipped the flame is now in the bottle as well.
        if (!clean.has(loop.id) && carried.get(loop.id)?.bottle !== bottle.id) mixed.add(bottle.id)
        clean.delete(loop.id)
        take(bottle, loop)
        return { message: `A small drop of the ${nameOf(bottle.id)} hangs in the loop.` }
      },
    },
    'pipette > culture-bottle': {
      try(bottle, pipette) {
        take(bottle, pipette)
        return { message: `The pipette has a clean tip and holds some of the ${nameOf(bottle.id)}.` }
      },
    },
    'wire-loop > culture-plate': {
      refuse,
      try(plate, loop) {
        const { perMl } = carried.get(loop.id)!
        sow(plate, loop, 'streaked', perMl ? 24 + Math.round(6 * luck(plate.id)) : 0)
        return {
          message:
            'You draw the loop over the jelly in a zigzag, turn the plate, and draw on, so the drop thins out.',
        }
      },
    },
    'pipette > culture-plate': {
      refuse,
      try(plate, pipette) {
        const { perMl } = carried.get(pipette.id)!
        const dilution = pipette.read('dilution')
        sow(plate, pipette, 'spread', settled(perMl, dilution, plate.id), dilution)
        return {
          message: `You spread 0.1 mL over the whole plate${dilution ? `, thinned 1 to ${thousands(10 ** dilution)}` : ''}.`,
        }
      },
    },
  })

  // --- Readings ---
  logRigs(world, {
    'sample-tube': { channels: { nanograms: DNA }, setup: () => 'by its glow' },
    'gel-box': {
      channels: BANDS,
      setup: ({ read }) => `${read('percent')} % gel, ${read('volts')} V, ${read('minutes')} minutes`,
      refuse: ({ id }) =>
        Object.keys(BANDS).every((property) => world.value(id, property) === 'none')
          ? 'No band can be measured yet.'
          : undefined,
    },
    'culture-plate': {
      channels: COUNTED,
      setup: ({ id }) =>
        `${world.noteOf(id)?.split('. ')[0]}${world.value(id, 'way') === 'streaked' ? ', only those that stand alone' : ''}`,
      refuse: ({ id }) =>
        world.value(id, 'too-many') ? 'There are too many colonies on it to count.' : undefined,
    },
  })

  // --- What follows ---
  const start = (id: string) => tubeOf(world.thing(id).values)
  const tubes = new Map<string, Record<'copies' | 'second' | 'wrong', number>>()
  const inTube = (id: string) => {
    const { template, second } = start(id)
    return tubes.get(id) ?? { copies: template, second: second ? template : 0, wrong: 0 }
  }
  const running = new Set<string>()
  const update = ({ id, equipment, read, show, say }: Model) => {
    if (equipment === 'sample-tube') {
      const { copies, second, wrong } = inTube(id)
      const sizes = start(id)
      show({
        copies,
        'second-copies': second,
        'wrong-copies': wrong,
        nanograms: rounded(
          nanograms(copies, sizes.size) +
            nanograms(second, sizes.second) +
            nanograms(wrong, sizes.size * WRONG),
          DNA.digits,
        ),
      })
    }
    if (equipment === 'thermal-cycler') {
      const inside = world.things.filter((thing) => onIt(thing.id) === id)
      if (isOn(id) && !running.has(id)) {
        running.add(id)
        const program = {
          hot: read('hot'),
          anneal: read('anneal'),
          extend: read('extend'),
          cycles: read('cycles'),
        }
        for (const tube of inside) {
          const { size, second, melting } = start(tube.id)
          const now = inTube(tube.id)
          const grow = (from: number, long: number, part = 1) =>
            copied(from, part * yieldOf(program, long, melting), program.cycles)
          const isLoose = program.anneal < melting - TOO_COLD
          tubes.set(tube.id, {
            copies: grow(now.copies, size),
            second: grow(now.second, second),
            wrong: isLoose ? grow(Math.max(now.wrong, now.copies), size * WRONG, 0.96) : now.wrong,
          })
        }
      }
      if (!isOn(id)) running.delete(id)
      say(
        isOn(id)
          ? `the run is over. The display shows ${read('cycles')} cycles of ${read('hot')} °C, ${read('anneal')} °C, and ${read('extend')} seconds at 72 °C`
          : `it waits, with ${inside.length || 'no'} ${inside.length === 1 ? 'tube' : 'tubes'} in it`,
      )
    }
    if (equipment === 'gel-box') {
      show(nothing(BANDS))
      const lanes = lanesOf(world, id)
      const told = lanes.flatMap((lane, i) => {
        if (!lane) return []
        for (const [n, { at, size }] of lane.bands.entries()) {
          const property = lane.isLadder ? `ladder-${size}` : `lane-${i + 1}${n ? '-second' : ''}`
          if (at !== undefined && read('minutes') && n < (lane.isLadder ? 99 : 2)) show({ [property]: at })
        }
        const there = lane.bands.filter(({ at }) => at !== undefined)
        const words = there.map(({ at, size, glow }) =>
          lane.isLadder
            ? `${thousands(size)} base pairs at ${at!.toFixed(1)} mm`
            : `${glow < 20 ? 'a faint band' : glow < 100 ? 'a band' : 'a bright band'} at ${at!.toFixed(1)} mm`,
        )
        return [
          `lane ${i + 1}, ${lane.name}: ${words.join(', ') || (lane.bands.length ? 'everything ran off the end' : 'no band')}${words.length && there.length < lane.bands.length ? ', and the rest ran off the end' : ''}`,
        ]
      })
      say(
        !told.length
          ? 'the wells are empty'
          : read('minutes')
            ? `the bands glow. ${told.join('. ').replace(/(^|\. )l/g, '$1L')}`
            : `the samples lie in their wells: ${lanes.flatMap((lane, i) => (lane ? [`${lane.name} in lane ${i + 1}`] : [])).join(', ')}`,
      )
    }
    if (equipment === 'incubator') {
      const hours = read('hours') * pace(read('temperature'))
      const inside = world.things.filter((thing) => onIt(thing.id) === id)
      for (const { id: plate } of inside) world.setValue(plate, 'grown', hours >= GROWN)
      say(
        inside.length
          ? `${inside.length} ${inside.length === 1 ? 'plate has' : 'plates have'} been in it for ${read('hours')} hours at ${read('temperature')} °C`
          : 'it is empty',
      )
    }
    if (equipment === 'wire-loop')
      say(
        carried.has(id)
          ? 'a small drop hangs in it'
          : clean.has(id)
            ? 'it has just been in the flame'
            : 'it has not been in the flame since it was last used',
      )
    if (equipment === 'pipette') say(carried.has(id) ? 'its tip is full' : 'it has no tip')
    if (equipment === 'culture-plate') {
      const now = sown.get(id)
      const isGrown = world.value(id, 'grown') === true
      const others = (now?.others ?? 0) + (world.thing(id).values?.contaminated ? 4 : 0)
      const isFull = isGrown && (now?.own ?? 0) > MOST
      show({
        way: now?.way ?? 'none',
        colonies: !isGrown ? 0 : isFull ? 'none' : (now?.own ?? 0),
        'other-colonies': isGrown ? others : 0,
        'too-many': isFull,
      })
      const way = now
        ? `it has been ${now.way}${now.way === 'spread' ? ` with 0.1 mL${now.dilution ? `, thinned 1 to ${thousands(10 ** now.dilution)}` : ', not thinned'}` : ''}`
        : 'nothing has been put on it'
      if (!isGrown) return say(`${way}. Nothing can be seen on the jelly yet`)
      const small = now?.own ?? 0
      say(
        `${way}. ${
          isFull
            ? 'Small white colonies cover it so closely that nobody can count them'
            : now?.way === 'streaked' && small
              ? `Small white colonies are thick at the start of the streaks, and ${small} stand alone at the end`
              : small
                ? `${small} small white ${small === 1 ? 'colony is' : 'colonies are'} on it`
                : 'No small white colonies are on it'
        }${others ? `. ${others} large yellow ones are there as well` : ''}`,
      )
    }
  }
  // A run changes the tubes in it, and those change the gel. The same goes for plates.
  const { 'sample-tube': tube, 'gel-box': gel, 'culture-plate': plate, ...first } = LIFE
  for (const kinds of [
    first,
    { 'sample-tube': tube },
    { 'gel-box': gel },
    { 'culture-plate': plate },
  ] as Record<string, Equipment>[])
    runModels(world, kinds, update)
}
