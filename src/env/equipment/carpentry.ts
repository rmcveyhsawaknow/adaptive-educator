import type { World } from '../interaction/world'
import { number, runModels, useTools, type Model } from '../lab/model-table'
import { pick } from './building'
import { inches } from './inches'
import type { Catalog } from './outfit'

// The frame of a small house, the slab under it and a window in its wall. The sizes come from the drawings, and
// from `values` in a course. docs/environments/workshop.md has the source of each limit. No three.js here.
// `src/env/rooms/workshop-carpentry.ts` draws them.

/** The house that the drawings show, unless a course gives other sizes. Inches, and feet for what is long. */
export const HOUSE = {
  length: 16,
  width: 12,
  depth: 4,
  spacing: 16,
  'total-rise': 105,
  run: 10,
  span: 12,
  pitch: 6,
  'joist-span': 12,
}
/**
 * The window, in inches. In sixteenths of an inch: how much lower the left end of its opening is, and how far the
 * top of the frame is off to the left.
 */
export const WINDOW = { width: 36, height: 48, 'low-left': 3, skew: 4 }
/** A hole for pipes, beside a road. Feet, and 1 for what is there. */
export const TRENCH = { depth: 6, box: 0, water: 0, ladder: 0, soil: 1 }
export const STAIRS = { rise: 7.75, run: 10, uneven: 0.375 }
/** The length of a floor panel, in inches. */
export const PANEL = 96
/** Concrete over the bars, in inches. */
const COVER = 1.5

const inch = { unit: 'in', show: inches }
const PICTURE = 'The picture is smaller than life, and the numbers are the real ones.'
const SMALL = { step: 0.0625, ...inch }
const thin = (sixteenths: number) => (sixteenths ? inches(sixteenths / 16) : 'none')
const yards = (order: number) => `${order} cubic yard${order === 1 ? '' : 's'}`

export const CARPENTRY = {
  'drawing-set': {
    name: 'drawings',
    about:
      'Four large sheets with the sizes of a small house: the floor plan, a cut through the house, the stairs and the roof. Turn to the one you need.',
    controls: [
      pick('sheet', 'sheet', {
        'floor-plan': 'floor plan',
        section: 'section',
        'stair-detail': 'stairs',
        'roof-detail': 'roof',
      }),
    ],
  },
  'stair-frame': {
    name: 'stairs',
    about: `A flight of stairs from one floor to the next, made of boards. You choose how many steps there are, how high and how deep. ${PICTURE}`,
    accepts: [
      { with: 'tape-measure', action: 'measure', label: 'Measure from floor to floor at the {thing}' },
    ],
    controls: [
      number('risers', 'number of steps up', { min: 3, max: 20, step: 1, value: 12 }),
      number('rise', 'height of each step', { min: 4, max: 10, value: 8, ...SMALL }),
      number('run', 'depth of each step', { min: 8, max: 14, step: 0.25, value: 9, ...inch }),
    ],
  },
  'roof-frame': {
    name: 'roof',
    about: `A trial of the roof, close to the ground, so that nobody has to climb. Two low walls stand as far apart as those of the house, with a ridge above the middle. Pairs of rafters lean against the ridge. The length of a rafter goes from the middle of the ridge to the outside of the wall. ${PICTURE}`,
    accepts: [
      { with: 'tape-measure', action: 'measure', label: 'Measure across the walls under the {thing}' },
    ],
    controls: [
      number('pitch', 'slope', {
        min: 2,
        max: 12,
        step: 1,
        value: 3,
        show: (pitch) => `${pitch} in up for each 12 in across`,
      }),
      number('rafter', 'length of the rafters', { min: 36, max: 240, step: 0.125, value: 72, ...inch }),
    ],
  },
  'floor-frame': {
    name: 'floor',
    about: `A frame of boards on edge, called joists, with one joist missing. Each joist is as far from the next as you set, from middle to middle. The first distance starts at the outer edge of the frame, where the first panel starts too. A panel is 96 inches long. The panel that lies there has a hole for the stairs. ${PICTURE}`,
    holds: { action: 'place', only: ['joist'], capacity: 1 },
    controls: [
      number('spacing', 'distance from joist to joist', {
        min: 12,
        max: 24,
        step: 0.8,
        value: 24,
        ...inch,
      }),
      pick('opening', 'hole for the stairs', {
        open: 'open',
        'loose-board': 'under a loose board',
        'marked-cover': 'under a marked cover, screwed down',
      }),
    ],
  },
  joist: {
    name: 'joist',
    about:
      'A long board that stands on its edge and carries the floor. Few boards are quite straight. This one bends a little toward one edge, which is its crown.',
    movable: true,
    controls: [pick('crown', 'crown', { down: 'down', up: 'up' })],
  },
  'slab-form': {
    name: 'form for the slab',
    about:
      'Boards on edge around a piece of ground, with a grid of steel bars inside. Concrete fills it and gets hard. The picture shows the thickness larger than it is.',
    accepts: [{ with: 'tape-measure', action: 'measure' }],
    controls: [
      pick('ground', 'ground', { loose: 'loose', packed: 'packed down' }),
      number('depth', 'thickness of the slab', { min: 2, max: 8, step: 0.5, value: 2, ...inch }),
      number('bars-up', 'height of the bars above the ground', {
        min: 0,
        max: 6,
        step: 0.5,
        value: 0,
        ...inch,
      }),
      number('order', 'concrete to order', {
        min: 0,
        max: 12,
        step: 0.25,
        value: 0,
        show: yards,
      }),
      pick('pour', 'concrete', { 'not-yet': 'not poured', poured: 'poured' }),
      pick('curing', 'cover while it gets hard', { bare: 'none', 'damp-sheet': 'a damp sheet' }),
    ],
  },
  'window-unit': {
    name: 'window',
    about:
      'A new window in its opening. Thin wedges, called shims, go under its two lower corners. Tape around it keeps the rain out.',
    accepts: [
      { with: 'spirit-level', action: 'measure', label: 'Hold the {tool} on the {thing}' },
      { with: 'tape-measure', action: 'measure', label: 'Measure the {thing} from corner to corner' },
    ],
    controls: [
      number('shim-left', 'shims under the left corner', { min: 0, max: 8, step: 1, value: 0, show: thin }),
      number('shim-right', 'shims under the right corner', {
        min: 0,
        max: 8,
        step: 1,
        value: 0,
        show: thin,
      }),
      // How far, not where it stands now. Only the tape tells whether the frame is square.
      number('lean', 'push on the top of the frame, to the right', {
        min: 0,
        max: 8,
        step: 1,
        value: 0,
        show: thin,
        moves: ['Push the top to the right', 'Let the top go back to the left'],
      }),
      pick('tape', 'tape around it', {
        none: 'none',
        'bottom-up': 'from the bottom up',
        'top-down': 'from the top down',
      }),
      pick('caulk', 'caulk behind the frame', {
        none: 'none',
        'sides-and-top': 'at the sides and the top',
        'all-around': 'all around',
      }),
    ],
  },
  trench: {
    name: 'trench',
    about: (values) => {
      const of = (name: keyof typeof TRENCH) => values?.[name] ?? TRENCH[name]
      return [
        `A trench for pipes, ${of('depth')} ft deep, with walls that go straight down.`,
        of('box') ? 'A steel box stands in it and holds the walls back.' : 'Nothing holds the walls back.',
        `The soil from it lies ${of('soil')} ft from the edge.`,
        of('water') ? 'Water stands at the bottom.' : 'The bottom is dry.',
        of('ladder') ? 'A ladder goes down into it.' : 'There is no ladder.',
        'You look at it from outside. Nobody goes in here.',
      ].join(' ')
    },
    controls: [pick('barrier', 'barrier around it', { open: 'open', closed: 'closed' })],
  },
  'waterproof-gloves': {
    name: 'waterproof gloves',
    about: 'Long rubber gloves. Wet concrete burns the skin, and it goes through cloth and leather.',
    wearable: true,
    kept: 'slab and window',
  },
} satisfies Catalog

const tidy = (value: number) => Number(value.toFixed(4))
const joined = (parts: string[]) =>
  parts.map((part, i) => (i ? part[0]!.toUpperCase() + part.slice(1) : part)).join('. ')
/** "8 ft 9 in" */
const feet = (length: number) => {
  const [whole, rest] = [Math.floor(length / 12), length % 12]
  return [whole ? `${whole} ft` : '', rest || !whole ? inches(rest) : ''].filter(Boolean).join(' ')
}
const sixteenth = (length: number) => Math.round(length * 16) / 16

/** How much higher the last step is than the others. */
export const lastStep = (total: number, risers: number, rise: number) => tidy(total - risers * rise)
/** From the middle of the ridge to the outside of the wall. The span is in feet. */
export const rafterFor = (span: number, pitch: number) => span * 6 * Math.hypot(1, pitch / 12)
/** Cubic yards in a slab, from feet and inches */
export const volumeOf = (length: number, width: number, depth: number) => (length * width * depth) / 12 / 27
/** Some is always lost, so 4 to 10 in 100 more than the form holds, and then up to the next quarter yard. */
export const fills = (order: number, volume: number) =>
  order < volume * 1.04 ? 'short' : order < volume * 1.1 + 0.25 ? 'right' : 'too-much'
/** Not below the middle of the slab, and with enough concrete above. */
export const barsAt = (up: number, depth: number) =>
  up < depth / 2 ? 'too-low' : up > depth - COVER ? 'too-high' : 'right'

export function simulateCarpentry(world: World): void {
  if (!world.things.some(({ equipment = '' }) => Object.hasOwn(CARPENTRY, equipment))) return
  const kindOf = (id?: string) => world.things.find((thing) => thing.id === id)?.equipment
  const is = (id: string, property: string, value: string) => world.value(id, property) === value

  const sizes: Record<string, Record<string, number>> = {
    'drawing-set': HOUSE,
    'stair-frame': { 'total-rise': HOUSE['total-rise'] },
    'roof-frame': { span: HOUSE.span },
    'slab-form': { length: HOUSE.length, width: HOUSE.width },
    'window-unit': WINDOW,
    trench: TRENCH,
  }
  // The drawings keep theirs to themselves, because the learner reads them there.
  for (const { id, equipment = '', values } of world.things)
    if (equipment !== 'drawing-set')
      for (const [name, usual] of Object.entries(sizes[equipment] ?? {}))
        // Shims are a sixteenth thick, so what is wrong comes in sixteenths too.
        world.setValue(
          id,
          name,
          ['low-left', 'skew'].includes(name)
            ? Math.max(-8, Math.min(8, Math.round(values?.[name] ?? usual)))
            : (values?.[name] ?? usual),
        )

  world.addGuard(({ action, target, property, value }) => {
    if (action !== 'set') return null
    if (kindOf(target) === 'window-unit' && property !== 'tape' && !is(target, 'tape', 'none'))
      return 'The tape holds the window in its place. Take the tape off first.'
    if (kindOf(target) !== 'slab-form') return null
    if (property === 'pour' && value === 'poured') {
      const missing = ['waterproof-gloves', 'safety-glasses'].flatMap((gear) => {
        const all = world.things.filter(({ equipment }) => equipment === gear)
        return all.some(({ id }) => world.placeOf(id).at === 'worn') ? [] : all.slice(0, 1)
      })
      if (missing.length)
        return {
          message: `Put on the ${missing.map(({ name }) => name).join(' and the ')} first. Wet concrete burns skin and eyes.`,
          unsafe: true,
        }
      if (!world.value(target, 'order')) return 'No concrete is ordered yet.'
    }
    const poured = is(target, 'pour', 'poured')
    if (property === 'curing' && !poured) return 'There is no concrete to cover yet.'
    if (poured && !['pour', 'curing'].includes(property!))
      return 'The concrete is in, so this cannot be changed any more. To start again, set the concrete to not poured.'
    return null
  })

  world.addEffect(({ action, target, property, value }) => {
    if (action !== 'set' || property !== 'pour' || value !== 'not-yet') return undefined
    world.setValue(target, 'curing', 'bare')
    return { message: 'The old slab is taken out, and the form is empty again.' }
  })

  const long = (property: string, value: number, text = feet(value)) => ({ property, value, text })
  useTools(world, {
    'tape-measure > stair-frame': {
      try({ read }) {
        const rise = read('total-rise')
        const text = `${feet(rise)}, or ${inches(rise)}`
        return {
          message: `From the top of one floor to the top of the next it is ${text}.`,
          readings: [long('total-rise', rise, inches(rise))],
        }
      },
    },
    'tape-measure > roof-frame': {
      try({ read }) {
        const span = read('span')
        return {
          message: `From the outside of one wall to the outside of the other it is ${span} ft.`,
          readings: [long('span', span, `${span} ft`)],
        }
      },
    },
    'tape-measure > slab-form': {
      try({ read }) {
        const [length, width] = [read('length'), read('width')]
        return {
          message: `Inside the boards it is ${length} ft long and ${width} ft wide.`,
          readings: [long('length', length, `${length} ft`), long('width', width, `${width} ft`)],
        }
      },
    },
    'tape-measure > window-unit': {
      try({ read }) {
        const [first, second] = [read('diagonal-1'), read('diagonal-2')]
        return {
          message: `From the lower left corner to the upper right one it is ${inches(first)}. From the lower right corner to the upper left one it is ${inches(second)}.`,
          readings: [
            long('diagonal-1', first, inches(first)),
            long('diagonal-2', second, inches(second)),
            long('difference', read('difference'), inches(read('difference'))),
          ],
        }
      },
    },
    'spirit-level > window-unit': {
      try({ id, read }) {
        const [tilt, off] = [tiltOf(read), Number(world.value(id, 'out-of-level'))]
        const side = tilt > 0 ? 'left' : 'right'
        return {
          message: off
            ? // The bubble goes up.
              `The bubble stands to the ${side}. The ${side} side is ${inches(off)} higher.`
            : 'The bubble is in the middle. The window is level.',
          readings: [long('out-of-level', off, inches(off))],
        }
      },
    },
  })

  const update: Record<string, (model: Model) => void> = {
    'drawing-set'({ id, say }) {
      say(`this sheet is on top. ${sheetText(String(world.value(id, 'sheet')), world.thing(id).values)}`)
    },
    'stair-frame'({ read, show, say }) {
      const [risers, rise, run] = [read('risers'), read('rise'), read('run')]
      const last = lastStep(read('total-rise'), risers, rise)
      const top = rise + last
      const even = Math.abs(last) <= STAIRS.uneven
      const [low, deep, past] = [Math.max(rise, top) <= STAIRS.rise, run >= STAIRS.run, top <= 0]
      show({
        'last-step': last,
        even,
        'within-limits': even && low && deep,
        'total-run': tidy((risers - 1) * run),
      })
      say(
        joined([
          !last
            ? 'all steps are the same height'
            : past
              ? 'the stairs go up past the upper floor'
              : `the last step up is ${inches(Math.abs(last))} ${last > 0 ? 'higher' : 'lower'} than the others, ${even ? 'which is still allowed' : 'and someone could trip there'}`,
          past
            ? 'take steps away, or make them lower'
            : low
              ? 'no step is too high'
              : `${rise > STAIRS.rise ? 'the steps are' : 'the last step is'} higher than ${inches(STAIRS.rise)}, the most that is allowed in a house`,
          deep
            ? 'the steps are deep enough for a foot'
            : `the steps are less than ${inches(STAIRS.run)} deep, too little for a foot`,
        ]),
      )
    },
    'roof-frame'({ read, show, say }) {
      const [pitch, span] = [read('pitch'), read('span')]
      const over = read('rafter') - rafterFor(span, pitch)
      const fits = Math.abs(over) <= 0.125
      show({ fits, 'ridge-height': tidy((span * 6 * pitch) / 12) })
      say(
        joined([
          `the ridge is ${feet((span * 6 * pitch) / 12)} higher than the walls`,
          fits
            ? 'the rafters fit between the ridge and the walls'
            : over < 0
              ? 'the rafters are too short, and leave a gap at the ridge'
              : 'the rafters are too long, and stick out past the ridge',
        ]),
      )
    },
    'floor-frame'({ id, read, show, say, on }) {
      const spacing = read('spacing')
      const [joist, lands] = [on(), Number.isInteger(tidy(PANEL / spacing))]
      const flat = joist !== undefined && is(joist.id, 'crown', 'up')
      show({ 'panel-fits': lands && joist !== undefined, flat })
      say(
        joined([
          {
            open: 'the hole for the stairs is open, and someone could fall through it',
            'loose-board':
              'a loose board lies over the hole for the stairs. It can slide away, and nobody sees what is under it',
            'marked-cover':
              'a strong cover is screwed down over the hole for the stairs. It says “Hole” in large letters',
          }[String(world.value(id, 'opening'))]!,
          lands
            ? 'the end of the panel lies on the middle of a joist'
            : 'the end of the panel hangs between two joists, with nothing under it',
          !joist
            ? 'one joist is missing, and there is a gap'
            : flat
              ? 'all joists are in, with their crowns up. The weight of the floor presses them straight'
              : 'all joists are in. The crown of the new one is down, so the floor will sag there',
        ]),
      )
    },
    joist({ id, say }) {
      say(is(id, 'crown', 'up') ? 'its crown is up' : 'its crown is down')
    },
    'slab-form'({ id, read, show, say }) {
      const [depth, order] = [read('depth'), read('order')]
      const volume = volumeOf(read('length'), read('width'), depth)
      const [amount, bars] = [fills(order, volume), barsAt(read('bars-up'), depth)]
      const packed = is(id, 'ground', 'packed')
      const poured = is(id, 'pour', 'poured')
      show({ filled: poured ? amount : 'nothing', bars, ready: packed && bars === 'right' })
      say(
        joined([
          packed ? 'the ground is packed down' : 'the ground is loose, so the slab can sink and crack',
          read('bars-up') === 0
            ? 'the bars lie on the ground, where they do not help the concrete'
            : read('bars-up') >= depth
              ? 'the bars stick out of the slab'
              : {
                  'too-low': 'the bars are in the lower half, too low to hold cracks at the top together',
                  'too-high': 'the bars are so high that too little concrete covers them',
                  right: 'the bars have a good place, not below the middle and well covered',
                }[bars]!,
          ...(!poured
            ? [
                order
                  ? `${yards(order)} of concrete ${order === 1 ? 'is' : 'are'} ordered`
                  : 'no concrete is ordered yet',
              ]
            : [
                order < volume
                  ? 'the concrete does not fill the form'
                  : {
                      short:
                        'the concrete just fills the form, but some was lost on the way, so one corner stays low',
                      right: 'the concrete fills the form, with a little to spare',
                      'too-much': 'the concrete fills the form, and a lot is left over',
                    }[amount]!,
                is(id, 'curing', 'bare')
                  ? 'nothing covers it, so its top can dry out before it is hard'
                  : 'a damp sheet covers it, so it stays wet while it gets hard',
              ]),
        ]),
      )
    },
    trench({ id, say }) {
      say(
        is(id, 'barrier', 'closed')
          ? 'a barrier goes all around it, so nobody can fall in'
          : 'the barrier is open, and someone could fall in',
      )
    },
    'window-unit'({ id, read, show, say }) {
      const [width, height, lean] = [read('width'), read('height'), (read('lean') - read('skew')) / 16]
      const [tape, caulk] = [String(world.value(id, 'tape')), String(world.value(id, 'caulk'))]
      const off = tidy(Math.abs(tiltOf(read)))
      const [first, second] = [lean, -lean].map((by) => sixteenth(Math.hypot(width + by, height)))
      show({
        'out-of-level': off,
        level: off === 0,
        square: first === second,
        'diagonal-1': first!,
        'diagonal-2': second!,
        difference: Math.abs(first! - second!),
        dry: tape === 'bottom-up' && caulk === 'sides-and-top',
      })
      say(
        joined([
          `shims: ${thin(read('shim-left'))} on the left and ${thin(read('shim-right'))} on the right. Whether the window is level and square takes a tool to tell`,
          {
            none: 'there is no tape around it, so rain can get into the wall',
            'bottom-up': 'each piece of tape lies over the one below it, so rain runs off on the outside',
            'top-down':
              'each piece of tape lies over the one above it, so rain that runs down gets behind the tape',
          }[tape]!,
          {
            none: 'there is no caulk behind the frame, so wind and rain get in at the sides',
            'sides-and-top':
              'caulk closes the sides and the top. The bottom is open, so water that gets in can run out',
            'all-around': 'caulk closes all sides, so water that gets in cannot run out at the bottom',
          }[caulk]!,
        ]),
      )
    },
  }
  runModels(
    world,
    Object.fromEntries(Object.keys(update).map((id) => [id, CARPENTRY[id as keyof typeof CARPENTRY]])),
    (model) => update[model.equipment]!(model),
  )
}

/** How much higher the left corner of the window is than the right one, in inches. */
export const tiltOf = (read: (property: string) => number) =>
  (read('shim-left') - read('shim-right') - read('low-left')) / 16

/** The sizes that stand in the drawing itself, and where, from -1 to 1 across and up. */
export function sheetSizes(sheet: string, values: Record<string, number> = {}): [string, number, number][] {
  const of = (name: keyof typeof HOUSE) => values[name] ?? HOUSE[name]
  return (
    {
      'floor-plan': [
        [`${of('length')} ft`, 0, -0.85],
        [`${of('width')} ft`, -0.94, 0],
      ],
      section: [
        [inches(of('spacing')), -0.33, 0.12],
        [`slab ${inches(of('depth'))}`, 0, -0.82],
        [`joists ${of('joist-span')} ft`, 0, -0.25],
      ],
      'stair-detail': [
        [inches(of('total-rise')), 0.8, 0],
        [inches(of('run')), 0.1, -0.15],
      ],
      'roof-detail': [
        [`${of('span')} ft`, 0, -0.45],
        [`${of('pitch')} / 12`, 0.65, 0.4],
      ],
    } as Record<string, [string, number, number][]>
  )[sheet]!
}

/** What a sheet says, with the sizes that a course gives. */
export function sheetText(sheet: string, values: Record<string, number> = {}): string {
  const of = (name: keyof typeof HOUSE) => values[name] ?? HOUSE[name]
  const rise = of('total-rise')
  return {
    'floor-plan': `Floor plan. The house is ${of('length')} ft long and ${of('width')} ft wide. One slab lies under all of it`,
    section: `Section, a cut through the house. The slab is ${inches(of('depth'))} thick, with steel bars not below its middle. The floor joists are ${inches(of('spacing'))} apart, from middle to middle. They reach ${of('joist-span')} ft from wall to wall`,
    'stair-detail': `Stairs. From the top of one floor to the top of the next: ${feet(rise)}, or ${inches(rise)}. Each step is ${inches(of('run'))} deep`,
    'roof-detail': `Roof. ${of('span')} ft from the outside of one wall to the outside of the other. The ridge is above the middle. The roof goes up ${of('pitch')} in for each 12 in across`,
  }[sheet]!
}
