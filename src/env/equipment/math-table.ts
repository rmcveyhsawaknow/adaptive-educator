import type { Thing, World } from '../interaction/world'
import { GRAPHS, plot } from './graph'
import { lineOf, MOST_MARKS, number, tidy, written } from './numbers'
import type { Catalog, Values } from './outfit'
import { layProtractor, PROTRACTOR, PROTRACTORS, rayAt, readScales } from './protractor'

// Things for counting, measuring and algebra at the work table. No three.js here. `math-models.ts` draws them.

/** The pieces of a base-ten set, by how many small cubes they are made of. */
export const BLOCKS: Record<number, string> = {
  1: 'A small cube.',
  10: 'A rod of ten small cubes in a row.',
  100: 'A flat square of a hundred small cubes, ten rows of ten.',
  1000: 'A large cube, ten small cubes long, wide and high.',
}
export const cubesOf = ({ cubes = 1 }: Values = {}): number => (Object.hasOwn(BLOCKS, cubes) ? cubes : 1)

/** The sides of a shape. 0 is a circle. */
export const sidesOf = ({ sides = 4 }: Values = {}): number =>
  sides < 3 ? 0 : Math.min(12, Math.round(sides))
/** Only a shape with four sides can be longer than it is wide. */
export const widthOfShape = ({ sides = 4, width = 1 }: Values = {}): number =>
  sides === 4 ? Math.min(3, Math.max(0.3, width)) : 1

const COUNTING = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const inWords = (count: number) => COUNTING[count - 1] ?? String(count)

const MOST_TILES = 12
const MOST_LAYERS = 6
/** A stack of tiles needs `layers` in its values. Without it the tiles lie flat. */
export const layersOf = ({ layers = 1 }: Values = {}): number =>
  Math.min(MOST_LAYERS, Math.max(1, Math.round(layers)))

/** What can lie in a pan: bags that all weigh the same, and weights of one. */
export const PANS = ['left-bags', 'left-ones', 'right-bags', 'right-ones'] as const
const MOST_IN_PAN = 12

export interface Solid {
  about: string
  /** Of a solid with flat faces, which can be unfolded into one flat piece. */
  counts?: { faces: number; edges: number; corners: number }
}
const FOLDS = 'It is made of card and can be unfolded.'
/** What a person sees of a net, without the totals. */
const NETS: Record<string, { flat: string; closed: string }> = {
  cube: {
    flat: 'laid flat, it is a square with another square on each of its sides, and one more at the end of the back one',
    closed: 'closed, every corner is a place where three edges meet',
  },
  'square-pyramid': {
    flat: 'laid flat, it is a square with a triangle on each of its sides',
    closed: 'closed, an edge goes up to the point from each corner of the square',
  },
  'triangular-prism': {
    flat: 'laid flat, it is a rectangle with another rectangle on each long side and a triangle on each short side',
    closed: 'closed, an edge goes from each corner of one triangle to the same corner of the other',
  },
}
export const SOLIDS: Record<string, Solid> = {
  cube: {
    counts: { faces: 6, edges: 12, corners: 8 },
    about: `A box. All its sides are squares of the same size. ${FOLDS}`,
  },
  'square-pyramid': {
    counts: { faces: 5, edges: 8, corners: 5 },
    about: `A square bottom and triangles that meet in a point at the top. ${FOLDS}`,
  },
  'triangular-prism': {
    counts: { faces: 5, edges: 9, corners: 6 },
    about: `Like a tent: a triangle at each end and rectangles between them. ${FOLDS}`,
  },
  cylinder: {
    about: 'Like a can: a flat circle at the top and the bottom, and a curved side.',
  },
  cone: {
    about: 'A flat circle at the bottom and a curved side that ends in a point.',
  },
  sphere: { about: 'A smooth ball, round on every side.' },
}

const solids = Object.fromEntries(
  Object.entries(SOLIDS).map(([id, { about, counts }]) => [
    id,
    {
      name: id.replaceAll('-', ' '),
      about,
      movable: true,
      controls: counts
        ? [
            number('fold', 'fold', {
              min: 0,
              max: 100,
              step: 25,
              value: 100,
              show: (value) => (value === 0 ? 'flat' : value === 100 ? 'closed' : `${value}% closed`),
            }),
          ]
        : undefined,
    },
  ]),
)

export const MATH_TABLE = {
  'base-ten': {
    name: 'block',
    about: (values) => BLOCKS[cubesOf(values)],
    movable: true,
  },
  coin: { name: 'coin', about: 'A round metal coin.', movable: true },
  bill: { name: 'bill', about: 'A green paper bill.', movable: true },
  mat: {
    name: 'mat',
    about: 'A large mat to put things together on.',
    holds: { action: 'place', capacity: 24 },
  },
  'shape-piece': {
    name: 'shape',
    about: (values) => {
      const sides = sidesOf(values)
      if (!sides) return 'A flat piece with a round edge and no corners.'
      return `A flat piece with ${inWords(sides)} straight sides${
        sides === 4 && widthOfShape(values) !== 1
          ? ', two long and two short'
          : ', all as long as each other'
      }.`
    },
    movable: true,
  },
  'tile-grid': {
    name: 'square tiles',
    about: (values) =>
      layersOf(values) > 1
        ? 'Wooden cubes on a board, in straight rows. You choose how many rows, how many cubes in each and how many layers.'
        : 'Square tiles on a board, in straight rows. You choose how many rows and how many tiles in each.',
    controls: (values) => [
      number('rows', 'number of rows', { min: 1, max: MOST_TILES, value: 1 }),
      number('columns', 'number in each row', { min: 1, max: MOST_TILES, value: 1 }),
      ...(layersOf(values) > 1
        ? [number('high', 'number of layers', { min: 1, max: layersOf(values), value: 1 })]
        : []),
    ],
  },
  'number-line': {
    name: 'number line',
    about: (values) => {
      const { from, to, step, count } = lineOf(values)
      const each = written(tidy(step), values)
      return `A long strip from ${written(from, values)} to ${written(to, values)}, ${
        count > MOST_MARKS
          ? ''
          : `with a mark at every ${each === '1' ? 'whole number' : `step of ${each}`}, `
      }and a red marker to slide along it.`
    },
    controls: (values) => {
      const { from, to, step, start } = lineOf(values)
      return [
        number('at', 'marker', {
          min: from,
          max: to,
          step,
          value: start,
          show: (value) => written(value, values),
        }),
      ]
    },
  },
  clock: {
    name: 'clock',
    about: 'A round white clock with twelve numbers, a short hour hand and a long minute hand.',
    controls: (values) => {
      const step = values?.['minute-step'] === 1 ? 1 : 5
      const hour = Math.min(12, Math.max(1, Math.round(values?.['start-hour'] ?? 12)))
      return [
        number('hour', 'hour', { min: 1, max: 12, value: hour }),
        number('minute', 'minutes', { min: 0, max: 60 - step, step, value: 0 }),
      ]
    },
  },
  'pan-balance': {
    name: 'balance',
    about:
      'A beam with a pan on each side. The pans are level when both sides weigh the same. Every cloth bag weighs the same, and nobody has written on it how much.',
    controls: (values) =>
      PANS.map((property) => {
        const [side, what] = property.split('-')
        const value = Math.min(MOST_IN_PAN, Math.max(0, Math.round(values?.[`start-${property}`] ?? 0)))
        return number(property, `${what === 'bags' ? 'bags' : 'weights of one'} on the ${side}`, {
          min: 0,
          max: MOST_IN_PAN,
          value,
        })
      }),
  },
  ...solids,
  ...GRAPHS,
  ...PROTRACTORS,
} satisfies Catalog as Catalog

/** What one bag in the balance weighs. */
export const bagOf = ({ bag = 3 }: Values = {}): number => bag

const sentence = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}`
const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`

/** Keeps what checks can read, and says what a person would see. */
export function simulateMath(world: World): void {
  const things = world.things.filter(
    ({ equipment = '' }) => Object.hasOwn(MATH_TABLE, equipment) || equipment === 'tray',
  )
  if (!things.length) return
  const read = (id: string, property: string, usual = 0) => Number(world.value(id, property) ?? usual)

  const update = (thing: Thing) => {
    const { id, equipment = '', values } = thing
    switch (equipment) {
      case 'mat':
      case 'tray': {
        const on = world.things.filter((other) => {
          const place = world.placeOf(other.id)
          return place.at === 'on' && place.id === id
        })
        const sum = (property: string, usual: (thing: Thing) => number) =>
          tidy(on.reduce((total, other) => total + (other.values?.[property] ?? usual(other)), 0))
        // A block is worth its cubes unless the lab says otherwise, such as a tenth for a rod.
        world.setValue(
          id,
          'total',
          sum('value', (other) => (other.equipment === 'base-ten' ? cubesOf(other.values) : 0)),
        )
        world.setValue(
          id,
          'cents',
          sum('cents', () => 0),
        )
        break
      }
      case 'tile-grid': {
        const [rows, columns, high] = [read(id, 'rows', 1), read(id, 'columns', 1), read(id, 'high', 1)]
        world.setValue(id, 'area', rows * columns)
        world.setValue(id, 'perimeter', 2 * (rows + columns))
        world.setValue(id, 'volume', rows * columns * high)
        world.setNote(
          id,
          `${plural(rows, 'row')} of ${columns}${layersOf(values) > 1 ? `, ${plural(high, 'layer')}` : ''}`,
        )
        break
      }
      case 'number-line':
        world.setNote(id, `the marker is at ${written(read(id, 'at'), values)}`)
        break
      case 'clock':
        world.setNote(id, `the clock shows ${clockTime(read(id, 'hour', 12), read(id, 'minute'))}`)
        break
      case 'pan-balance': {
        const tilt = tiltOf(world, thing)
        world.setValue(id, 'balanced', tilt === 0)
        const load = (side: string) =>
          `${plural(read(id, `${side}-bags`), 'bag')} and ${plural(read(id, `${side}-ones`), 'weight')} on the ${side}`
        world.setNote(
          id,
          `${load('left')}, ${load('right')}, ${
            tilt === 0 ? 'and the pans are level' : `and the ${tilt < 0 ? 'left' : 'right'} pan is lower`
          }`,
        )
        break
      }
      case PROTRACTOR:
        layProtractor(world, thing)
        break
      default: {
        if (Object.hasOwn(GRAPHS, equipment)) plot(world, thing)
        if (!Object.hasOwn(SOLIDS, equipment)) return
        for (const [property, value] of Object.entries(SOLIDS[equipment]!.counts ?? {}))
          world.setValue(id, property, value)
        const fold = read(id, 'fold', 100)
        const net = NETS[equipment]
        if (net) world.setNote(id, fold === 0 ? net.flat : fold === 100 ? net.closed : 'half open')
      }
    }
  }
  for (const thing of things) {
    if (thing.equipment === PROTRACTOR) readScales(world, thing)
    update(thing)
  }
  world.addEffect(({ action, target, property }) => {
    if (['inspect', 'travel'].includes(action)) return
    // Only the first ray goes to the other side, so the angle is now what was left of a half turn.
    const isTurned =
      action === 'set' && property === 'opens' && world.thing(target).equipment === PROTRACTOR
    if (isTurned) world.setValue(target, 'angle', 180 - read(target, 'angle'))
    for (const thing of things) update(thing)
    // The pans move by themselves, so the learner hears what they do.
    const { equipment } = world.stations.some(({ id }) => id === target) ? {} : world.thing(target)
    if (action !== 'set') return
    if (equipment === PROTRACTOR) {
      const ray = `The red ray is ${rayAt(world, target)}.`
      return { message: isTurned ? `${sentence(world.noteOf(target))}. ${ray}` : ray }
    }
    const note = equipment === 'graph-board' ? world.noteOf(target) : ''
    if (note) return { message: `${sentence(note)}.` }
    if (equipment !== 'pan-balance') return
    const tilt = tiltOf(world, world.thing(target))
    return {
      message: tilt === 0 ? 'The pans are level.' : `The ${tilt < 0 ? 'left' : 'right'} pan is lower.`,
    }
  })
}

export const clockTime = (hour: number, minute: number) => `${hour}:${String(minute).padStart(2, '0')}`

/** Below 0 when the left side is heavier. */
export function tiltOf(world: World, { id, values }: Thing): number {
  const weight = (side: string) =>
    Number(world.value(id, `${side}-bags`)) * bagOf(values) + Number(world.value(id, `${side}-ones`))
  return tidy(weight('right') - weight('left'))
}

export const isMath = (equipment = ''): boolean => Object.hasOwn(MATH_TABLE, equipment)
/** The size of a `mat`. */
export const MAT = { width: 0.62, depth: 0.42 }
