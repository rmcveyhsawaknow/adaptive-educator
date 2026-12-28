import type { Equipment } from '../equipment/outfit'
import type { Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { number, runModels, useTools, type Model } from '../lab/model-table'

// A meadow of 20 by 10 meters to sample, and traps to estimate how many beetles live in it. No three.js here.
// The plants are drawn by chance from a fixed seed, so every learner counts the same ones.

export const PLOT = { along: 20, across: 10 }

interface Species {
  id: string
  name: string
  color: string
  /** The mean number in a square meter in each of the three meadows */
  means: readonly [number, number, number]
  /** How it changes from the hedge (-1) to the ditch (1) along the plot */
  slope: number
  /** How much more of it grows on the trodden path at the near edge */
  path: number
}
/** Counts in a real meadow differ a lot. These are made up so that the samples show clear patterns. */
export const SPECIES: readonly Species[] = [
  { id: 'dandelion', name: 'dandelion', color: '#f2c230', means: [3, 1, 2], slope: 0, path: 1.3 },
  { id: 'clover', name: 'white clover', color: '#fbfbf6', means: [6, 3, 2], slope: -0.8, path: 1 },
  { id: 'daisy', name: 'daisy', color: '#f7dfe6', means: [5, 2, 0], slope: -0.3, path: 0.8 },
  { id: 'plantain', name: 'ribwort plantain', color: '#8a6a45', means: [2, 2, 1], slope: 0, path: 3 },
  { id: 'buttercup', name: 'buttercup', color: '#ffd90f', means: [1, 3, 4], slope: 0.9, path: 0.3 },
  { id: 'yarrow', name: 'yarrow', color: '#e9e2d0', means: [0, 2, 0], slope: -0.6, path: 0.3 },
  { id: 'knapweed', name: 'knapweed', color: '#a35fa8', means: [0, 2, 0], slope: -0.2, path: 0.1 },
  { id: 'rush', name: 'soft rush', color: '#2f5d3a', means: [0, 0, 3], slope: 1, path: 0 },
]

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
export const meadowOf = (values: Values = {}) => clamp(Math.round(values.meadow ?? 1), 1, 3)

/** Always the same number from 0 to 1 for the same whole numbers */
export function chance(...parts: number[]): number {
  let hash = 2166136261
  for (const part of parts) {
    hash = Math.imul(hash ^ (Math.round(part) + 7919), 16777619)
    hash ^= hash >>> 13
    hash = Math.imul(hash, 0x5bd1e995)
    hash ^= hash >>> 15
  }
  return (hash >>> 0) / 4294967296
}

/** What a square meter would hold on average */
const meanAt = ({ means, slope, path }: Species, meadow: number, along: number, across: number) =>
  means[meadow - 1]! *
  (1 + slope * ((2 * (along + 0.5)) / PLOT.along - 1)) *
  // Nobody treads the rest, where it makes up for nothing.
  (across === 0 ? path : 1)

/** How many plants of each kind stand in one square meter */
export function plantsAt(meadow: number, along: number, across: number): Record<string, number> {
  return Object.fromEntries(
    SPECIES.map((species, i) => {
      const mean = meanAt(species, meadow, along, across)
      // Poisson, by adding up chances until they pass the drawn one
      let [count, one] = [0, Math.exp(-mean)]
      let sum = one
      for (const drawn = chance(meadow, along, across, i); drawn > sum && count < 40;) {
        count++
        one *= mean / count
        sum += one
      }
      return [species.id, count]
    }),
  )
}

/** All plants of a kind in the whole meadow. A lab never tells it, and an estimate can be compared with it. */
export function totalOf(meadow: number, id: string): number {
  let sum = 0
  for (let along = 0; along < PLOT.along; along++)
    for (let across = 0; across < PLOT.across; across++) sum += plantsAt(meadow, along, across)[id]!
  return sum
}

export const PLACE_ON_PLOT = [
  number('along', 'meters along the plot', {
    min: 0,
    max: PLOT.along - 1,
    step: 1,
    value: 0,
    on: ['meadow-plot'],
    unit: 'm',
  }),
  number('across', 'meters from the path', {
    min: 0,
    max: PLOT.across - 1,
    step: 1,
    value: 0,
    on: ['meadow-plot'],
    unit: 'm',
  }),
]

const LOOKS = [
  'The grass is short, with many low flowers. It is mown often',
  'The grass is long, with flowers of many kinds. It is cut once a year',
  'The ground is wet, and tufts of rush stand toward the far end',
]
const NIGHTS = 2
export const MEADOW = {
  'meadow-plot': {
    name: 'meadow plot',
    about: (values) =>
      `A strip of meadow, 20 meters long and 10 meters wide, marked with string. ${LOOKS[meadowOf(values) - 1]}. A path runs along the near side. A hedge stands at the left end, and a ditch is at the right end.`,
    holds: { action: 'place', only: ['quadrat', 'transect-tape'], capacity: 6 },
  },
  quadrat: {
    name: 'quadrat',
    about: 'A light square frame, 1 meter on each side. Everything inside it is counted.',
    movable: true,
    controls: PLACE_ON_PLOT,
    accepts: [
      { with: 'field-notebook', action: 'measure', label: 'Count the plants in the {thing}' },
      {
        with: 'random-numbers',
        action: 'use',
        label: 'Put the {thing} at a place from the {tool}',
      },
    ],
  },
  'transect-tape': {
    name: 'transect tape',
    about: 'A long tape on a reel. It marks a straight line across the plot from the hedge to the ditch.',
    movable: true,
    controls: [
      number('across', 'meters from the path', {
        min: 0,
        max: PLOT.across - 1,
        step: 1,
        value: 4,
        unit: 'm',
      }),
    ],
  },
  'random-numbers': {
    name: 'random numbers',
    about: 'A list of random numbers. Two of them say how far along and how far across to go.',
    movable: true,
  },
  'field-notebook': {
    name: 'field notebook',
    about: 'A small book with waterproof paper and a pencil on a string.',
    movable: true,
  },
  'beetle-traps': {
    name: 'beetle traps',
    about:
      'Twenty cups set into the ground, so that ground beetles fall in at night. In the morning the beetles are counted, marked with a dot of paint and set free.',
    controls: [
      number('night', 'nights that have passed', {
        min: 0,
        max: NIGHTS,
        step: 1,
        value: 0,
        moves: ['Wait for a night', 'Go back a night'],
      }),
    ],
  },
} satisfies Record<string, Equipment>

/** How many of `catch` beetles have a mark, when `marked` of all do. Each one is drawn by chance. */
function catches(values: Values = {}) {
  const beetles = clamp(Math.round(values.beetles ?? 120), 40, 1000)
  const seed = values.seed ?? 1
  const size = (night: number) => Math.round(beetles * (0.24 + 0.1 * chance(seed, night)))
  const [first, second] = [size(1), size(2)]
  let [marked, left, again] = [first, beetles, 0]
  for (let i = 0; i < second; i++) {
    if (chance(seed, 3, i) < marked / left) {
      again++
      marked--
    }
    left--
  }
  return { first, second, again }
}

const total = (counts: Record<string, number>) =>
  Object.values(counts).reduce((sum, count) => sum + count, 0)

export function simulateMeadow(world: World): void {
  /** What was counted in each plot, by place */
  const samples = new Map<string, Map<string, { counts: Record<string, number>; random: boolean }>>()
  /** Where the numbers last sent each quadrat */
  const sent = new Map<string, string>()
  let draws = 0
  const at = (quadrat: Model) => `${quadrat.read('along')}-${quadrat.read('across')}`
  const plotOf = (id: string) => {
    const place = world.placeOf(id)
    return place.at === 'on' && world.thing(place.id).equipment === 'meadow-plot' ? place.id : undefined
  }
  /** How many of the places counted lie along the tape, wherever it lies now */
  const alongTape = (plot: string) => {
    const tape = world.things.find(
      ({ id, equipment }) => equipment === 'transect-tape' && plotOf(id) === plot,
    )
    if (!tape) return 0
    const line = String(world.value(tape.id, 'across'))
    return [...(samples.get(plot)?.keys() ?? [])].filter((place) => place.split('-')[1] === line).length
  }
  const onPlot = ({ id }: Model) =>
    plotOf(id) ? undefined : `Lay the ${world.thing(id).name} on the meadow first.`

  useTools(world, {
    'random-numbers > quadrat': {
      refuse: onPlot,
      try(quadrat) {
        const seed = world.thing(quadrat.id).values?.seed ?? 1
        // Never the same place twice, as long as there are others
        const taken = samples.get(plotOf(quadrat.id)!)
        let place = { along: 0, across: 0 }
        for (let tries = 0; tries < 50; tries++) {
          draws++
          place = {
            along: Math.floor(chance(seed, draws, 1) * PLOT.along),
            across: Math.floor(chance(seed, draws, 2) * PLOT.across),
          }
          if (!taken?.has(`${place.along}-${place.across}`)) break
        }
        quadrat.show(place)
        sent.set(quadrat.id, at(quadrat))
        return {
          message: `The numbers are ${place.along} and ${place.across}. The ${world.thing(quadrat.id).name} lies ${place.along} m along the plot and ${place.across} m from the path.`,
        }
      },
    },
    'field-notebook > quadrat': {
      refuse: onPlot,
      try(quadrat) {
        const plot = plotOf(quadrat.id)!
        const [along, across] = [quadrat.read('along'), quadrat.read('across')]
        const counts = plantsAt(meadowOf(world.thing(plot).values), along, across)
        const mine = samples.get(plot) ?? new Map()
        samples.set(plot, mine)
        const again = mine.has(at(quadrat))
        mine.set(at(quadrat), {
          counts,
          random: mine.get(at(quadrat))?.random || sent.get(quadrat.id) === at(quadrat),
        })
        const all = [...mine.values()]
        const sums = Object.fromEntries(
          SPECIES.map(({ id }) => [id, all.reduce((sum, one) => sum + one.counts[id]!, 0)]),
        )
        const plants = total(sums)
        const results: Record<string, number> = {
          samples: all.length,
          'random-samples': all.filter(({ random }) => random).length,
          plants,
          found: SPECIES.filter(({ id }) => sums[id]).length,
          // The chance that two plants picked at random are of different kinds
          simpson: plants
            ? Number((1 - SPECIES.reduce((sum, { id }) => sum + (sums[id]! / plants) ** 2, 0)).toFixed(4))
            : 0,
        }
        for (const { id } of SPECIES) results[`mean-${id}`] = Number((sums[id]! / all.length).toFixed(4))
        for (const [property, value] of Object.entries(results)) world.setValue(plot, property, value)
        world.setNote(plot, `${all.length} ${all.length === 1 ? 'place' : 'places'} counted so far`)
        const here = SPECIES.filter(({ id }) => counts[id])
        return {
          message: `${here.length ? `You find ${here.map(({ id, name }) => `${name} ${counts[id]}`).join(', ')}` : 'Only grass grows here'}.${again ? ' You have counted this place before, so it still counts once.' : ''}`,
          readings: here.map(({ id, name }) => ({
            property: id,
            value: counts[id]!,
            text: `${counts[id]} of ${name}`,
          })),
          setup: `${along} m along, ${across} m from the path`,
        }
      },
    },
  })
  runModels(world, MEADOW, ({ id, equipment, read, show, say }) => {
    if (equipment === 'quadrat')
      say(
        plotOf(id) ? `it lies ${read('along')} m along the plot and ${read('across')} m from the path` : '',
      )
    if (equipment === 'transect-tape')
      say(
        plotOf(id)
          ? `it runs from the hedge to the ditch, ${read('across')} m from the path, with a mark at every meter`
          : '',
      )
    if (equipment === 'meadow-plot') show({ 'tape-samples': alongTape(id) })
    if (equipment === 'meadow-plot' && !samples.has(id)) {
      show({ samples: 0, 'random-samples': 0, plants: 0, found: 0, simpson: 0 })
      for (const species of SPECIES) show({ [`mean-${species.id}`]: 0 })
    }
    if (equipment === 'beetle-traps') {
      const { first, second, again } = catches(world.thing(id).values)
      const night = read('night')
      show({
        first: night > 0 ? first : 0,
        second: night > 1 ? second : 0,
        'marked-again': night > 1 ? again : 0,
      })
      say(
        night < 1
          ? 'the traps are open, and no night has passed yet'
          : night < 2
            ? `after the first night there are ${first} beetles in the traps. All get a dot of paint and go free`
            : `after the second night there are ${second} beetles in the traps, and ${again} of them have a dot. On the first morning ${first} got one`,
      )
    }
  })
}
