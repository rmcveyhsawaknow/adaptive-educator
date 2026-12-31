import type { ChoiceControl, Consequence, Control, World } from '../interaction/world'
import { lyingOn, number, runModels, useTools, type Model } from '../lab/model-table'
import { pick } from './building'
import { inches } from './inches'
import type { Catalog } from './outfit'
import { finishAt, surfaceSpeed } from './trades'

// The metal shop: drilling and tapping a plate, grinding, milling, and cutting steel with gas and plasma. The same
// work always gives the same result. docs/environments/workshop.md has the source of each limit.
// No three.js here. `src/env/rooms/workshop-metal.ts` draws them.

const CHIPS = 'Hot chips and sparks can fly into your eyes.'
const HOT = 'Bright light and hot drops of metal can burn your eyes and skin.'
const CATCH = {
  gear: ['work-gloves', 'welding-gloves'],
  why: 'A turning tool can catch a glove and pull your hand in.',
}
const CUTTING_GEAR = ['cutting-goggles', 'welding-gloves', 'welding-jacket']
const inch = { unit: 'in', show: inches }
const lever = (property: string, name: string, up: string, down: string): Control => ({
  ...(pick(property, name, {
    [up]: up.replaceAll('-', ' '),
    [down]: down.replaceAll('-', ' '),
  }) as ChoiceControl),
  momentary: true,
})

/** Bits by the size of the hole, in inches. The one in the middle leaves room for a 1/4-20 thread. */
export const BITS: Record<string, number> = { small: 0.125, 'for-thread': 0.201, 'quarter-inch': 0.25 }

export const METAL = {
  'metal-plate': {
    name: 'steel plate',
    about: 'A plate of mild steel, 4 inches wide and 3 inches high. A caliper shows how thick it is.',
    movable: true,
    controls: [
      number('mark-x', 'place for the hole from the left edge', {
        min: 0.5,
        max: 3.5,
        step: 0.0625,
        value: 2,
        ...inch,
        moves: ['Move the place for the hole to the right', 'Move the place for the hole to the left'],
      }),
      number('mark-y', 'place for the hole from the lower edge', {
        min: 0.5,
        max: 2.5,
        step: 0.0625,
        value: 1.5,
        ...inch,
        moves: ['Move the place for the hole up', 'Move the place for the hole down'],
      }),
      // It goes back to the first by itself, so a learner can start again as often as they need.
      pick('piece', 'plate you work on', { 'this-one': 'the one you have', 'new-one': 'a new one' }),
    ],
    accepts: [
      { with: 'scriber', action: 'use', label: 'Scratch two crossing lines on the {thing}' },
      { with: 'center-punch', action: 'use', label: 'Punch a dent into the {thing} where the lines cross' },
      { with: 'hand-tap', action: 'use', label: 'Cut a thread into the hole of the {thing}' },
      { with: 'metal-file', action: 'use', label: 'File the edges of the {thing} smooth' },
      { with: 'caliper', action: 'measure', label: 'Measure how thick the {thing} is' },
    ],
  },
  scriber: {
    name: 'scriber',
    about: 'A steel needle with a handle. It scratches a thin, bright line into metal.',
    movable: true,
  },
  'center-punch': {
    name: 'center punch',
    about: 'A short steel bar with a point. One blow makes a small dent, so that a drill bit starts there.',
    movable: true,
    needs: { gear: ['safety-glasses'], why: CHIPS },
  },
  'hand-tap': {
    name: 'tap',
    about:
      'A hard screw with sharp edges, in a handle with two arms. Turned into a hole, it cuts a thread for a 1/4 inch screw. It breaks easily.',
    movable: true,
    needs: {
      gear: ['safety-glasses'],
      why: 'A tap is brittle. When it breaks, pieces can fly into your eyes.',
    },
    controls: [
      pick('turn-back', 'way you turn it', {
        no: 'forward only',
        yes: 'forward a turn, then back half a turn',
      }),
    ],
  },
  'metal-file': {
    name: 'file',
    about: 'A flat bar with rows of small teeth. It takes sharp edges off metal.',
    movable: true,
  },
  'drill-press': {
    name: 'drill press',
    about: 'A drill on a heavy column, over a table. A lever moves the bit down. The table has a vise.',
    needs: { gear: ['safety-glasses'], why: CHIPS },
    bars: CATCH,
    holds: { action: 'place', only: ['metal-plate'], capacity: 1 },
    controls: [
      { type: 'switch', property: 'on', on: false },
      number('speed', 'speed', { min: 300, max: 3500, step: 100, value: 3200, unit: 'turns a minute' }),
      pick('bit', 'bit', {
        'quarter-inch': '1/4 in wide',
        'for-thread': '0.201 in wide',
        small: '1/8 in wide',
      }),
      pick('held', 'plate', { 'by-hand': 'held by hand', 'in-vise': 'held in the vise' }),
      pick('guard', 'guard', { up: 'up', down: 'down' }),
      lever('lever', 'lever', 'up', 'down'),
    ],
  },
  'bench-grinder': {
    name: 'bench grinder',
    about:
      'A motor with a rough stone wheel. In front of the wheel is a rest for the work. At the top, a steel tongue stops pieces if the wheel breaks.',
    needs: { gear: ['safety-glasses'], why: CHIPS },
    bars: CATCH,
    controls: [
      { type: 'switch', property: 'on', on: false },
      number('rest-gap', 'gap between the wheel and the rest', {
        min: 0.0625,
        max: 0.5,
        step: 0.0625,
        value: 0.25,
        ...inch,
      }),
      number('tongue-gap', 'gap between the wheel and the tongue', {
        min: 0.0625,
        max: 0.75,
        step: 0.0625,
        value: 0.5,
        ...inch,
      }),
    ],
    accepts: [
      { with: 'metal-plate', action: 'use', label: 'Grind the edges of the {tool} on the {thing}' },
    ],
  },
  mill: {
    name: 'milling machine',
    about:
      'A tall machine with a turning cutter, half an inch wide with four edges. The table moves the work past the cutter, which shaves a layer off.',
    needs: { gear: ['safety-glasses'], why: CHIPS },
    bars: CATCH,
    holds: { action: 'place', only: ['metal-plate'], capacity: 1 },
    controls: [
      { type: 'switch', property: 'on', on: false },
      number('speed', 'speed', { min: 200, max: 3000, step: 100, value: 2500, unit: 'turns a minute' }),
      number('feed', 'speed of the table', { min: 1, max: 30, step: 1, value: 20, unit: 'in/min' }),
      number('depth', 'depth of the cut', { min: 0.01, max: 0.2, step: 0.01, value: 0.15, unit: 'in' }),
      pick('clamped', 'plate', { no: 'loose on the table', yes: 'clamped' }),
      lever('table', 'table', 'at-the-start', 'past-the-cutter'),
    ],
  },
  'cutting-goggles': {
    name: 'cutting goggles',
    about:
      'Dark green goggles, shade 5, for the light of a gas flame. They are too light for an electric arc.',
    wearable: true,
    kept: 'cutting bay',
  },
  'spark-lighter': {
    name: 'spark lighter',
    about: 'A steel spring with a flint in a cup. It makes sparks and keeps your hand away from the flame.',
    movable: true,
    needs: { gear: CUTTING_GEAR, why: HOT },
  },
  'leak-spray': {
    name: 'leak spray',
    about: 'A bottle of soapy water. Where gas comes out of a joint, it blows bubbles.',
    movable: true,
  },
  'gas-cutting-set': {
    name: 'gas cutting set',
    about: (values) =>
      `A green cylinder of oxygen and a red one of acetylene, a gas that burns. Hoses lead to a torch over a strip of ${metalOf(values)}, 1/4 inch thick.`,
    controls: [
      pick('cylinders', 'cylinders', { loose: 'loose', chained: 'chained to the wall' }),
      pick('oxygen-valve', 'valve of the oxygen', { closed: 'closed', open: 'open' }),
      pick('fuel-valve', 'valve of the acetylene', { closed: 'closed', open: 'open' }),
      number('oxygen-pressure', 'pressure of the oxygen', {
        min: 0,
        max: 60,
        step: 5,
        value: 10,
        unit: 'psi',
      }),
      number('fuel-pressure', 'pressure of the acetylene', {
        min: 0,
        max: 20,
        step: 1,
        value: 8,
        unit: 'psi',
      }),
      pick('joints', 'joints of the hoses', { 'as-found': 'as you found them', tightened: 'tightened' }),
      pick('flame', 'flame', { off: 'off', sooty: 'sooty', neutral: 'neutral', sharp: 'sharp' }),
      lever('cutting-lever', 'cutting lever', 'released', 'pressed'),
    ],
    accepts: [
      { with: 'leak-spray', action: 'use', label: 'Spray the joints of the {thing}' },
      { with: 'spark-lighter', action: 'use', label: 'Light the torch of the {thing}' },
    ],
  },
  'plasma-cutter': {
    name: 'plasma cutter',
    about: (values) =>
      `A box that pushes current through a thin jet of air. The air gets so hot that it melts metal and blows it away. The torch hangs over a strip of ${metalOf(values)}, 1/4 inch thick.`,
    needs: { gear: ['welding-helmet', 'welding-gloves', 'welding-jacket'], why: HOT },
    controls: [
      { type: 'switch', property: 'on', on: false },
      number('amperage', 'current', { min: 10, max: 60, step: 5, value: 20, unit: 'A' }),
      number('travel-speed', 'travel speed', { min: 10, max: 120, step: 5, value: 100, unit: 'in/min' }),
      number('air-pressure', 'pressure of the air', { min: 40, max: 120, step: 5, value: 50, unit: 'psi' }),
      lever('trigger', 'trigger', 'released', 'pressed'),
    ],
  },
} satisfies Catalog

function metalOf(values?: Record<string, number>) {
  return values?.stainless ? 'stainless steel' : values?.aluminum ? 'aluminum' : 'mild steel'
}

/** Inches. 29 CFR 1910.215 (a)(4) and (b)(9). */
export const GAPS = { rest: 0.125, tongue: 0.25 }
/** Acetylene can explode by itself above this, in psi. 29 CFR 1910.253 (a)(2). */
export const ACETYLENE = 15
const CUTTER = { wide: 0.5, edges: 4, deepest: 0.125 }

/** What a pass of the mill leaves behind. `feed` is in inches a minute. */
export function millFinish(speed: number, feed: number, depth: number) {
  const finish = finishAt(surfaceSpeed(speed, CUTTER.wide))
  if (finish !== 'smooth') return finish
  const chip = feed / speed / CUTTER.edges
  if (chip < 0.001) return 'burned'
  if (chip > 0.003) return 'torn'
  return depth > CUTTER.deepest ? 'wavy' : 'smooth'
}

export interface Torch {
  oxygen: number
  fuel: number
  flame: string
  metal: string
}
export function gasCut({ oxygen, fuel, flame, metal }: Torch): { quality: string; message: string } {
  const of = (quality: string, message: string) => ({ quality, message })
  if (metal === 'aluminum')
    return of(
      'no-cut',
      'The aluminum does not cut. It does not change color, so it looks cold, and then it melts and sags all at once.',
    )
  if (metal !== 'mild steel')
    return of(
      'no-cut',
      `The ${metal} glows red and does not cut. It does not burn in oxygen as mild steel does.`,
    )
  if (flame === 'sooty')
    return of('no-cut', 'The flame has too little oxygen. The steel gets black and not hot enough.')
  if (flame === 'sharp')
    return of('ragged', 'The flame has too much oxygen. The upper edge of the cut melted and is rough.')
  if (fuel < 3)
    return of(
      'no-cut',
      'The flame is so small that the steel does not get hot enough. It needs more acetylene.',
    )
  if (fuel > 5)
    return of('ragged', 'The flame is so strong that the upper edge of the cut melted. Use less acetylene.')
  if (oxygen < 25) return of('ragged', 'The cut is slow and ragged. The oxygen pushes too weakly.')
  if (oxygen > 40) return of('wide', 'The cut is wide and hollow. The oxygen pushes too hard.')
  return of('clean', 'The oxygen burns a narrow cut with straight sides.')
}

export function plasmaCut(
  amperage: number,
  speed: number,
  air: number,
): { quality: string; message: string } {
  const of = (quality: string, message: string) => ({ quality, message })
  if (air < 80)
    return of('ragged', 'The arc spits and the cut is ragged. The air is too weak to blow the metal away.')
  if (air > 100) return of('ragged', 'The arc jumps and the cut is ragged. The air pushes too hard.')
  if (amperage < 40)
    return of(
      'not-through',
      'Sparks blow back at you, and the cut does not go through. The current is too low.',
    )
  if (amperage > 50)
    return of('wide', 'The cut is wide, with round edges. The current is higher than this strip needs.')
  if (speed > 70)
    return of(
      'not-through',
      'Sparks blow back at you, and the cut does not go through. The torch moves too fast.',
    )
  if (speed < 40)
    return of(
      'slag',
      'The sparks fall straight down, and drops of metal hang under a wide cut. The torch moves too slowly.',
    )
  return of('clean', 'The sparks leave below and slant back a little. The cut is narrow and clean.')
}

interface Spot {
  x: number
  y: number
  /** Where the hole is. Without a dent, that is a little beside the mark. */
  holeX?: number
  punched?: boolean
  hole?: number
  tapped?: boolean
}
const spotsOf = new WeakMap<World, Map<string, Spot[]>>()
/** The marks and holes on a plate, for the picture. */
export const spotsOn = (world: World, id: string): readonly Spot[] => spotsOf.get(world)?.get(id) ?? []

const FINISH: Record<string, string> = {
  smooth: 'smooth',
  torn: 'rough and torn',
  burned: 'blue from heat',
  wavy: 'wavy',
}
const count = (many: number, one: string) => `${many} ${one}${many === 1 ? '' : 's'}`

export function simulateMetal(world: World): void {
  if (!world.things.some(({ equipment = '' }) => Object.hasOwn(METAL, equipment))) return
  const kindOf = (id?: string) => world.things.find((thing) => thing.id === id)?.equipment
  const is = (id: string, property: string, value: unknown) => world.value(id, property) === value
  const numberOf = (id: string, property: string) => Number(world.value(id, property))
  const spots = new Map<string, Spot[]>()
  spotsOf.set(world, spots)
  /** What is at the place that the plate is set to */
  const here = (plate: string) =>
    spots.get(plate)?.find(({ x, y }) => x === numberOf(plate, 'mark-x') && y === numberOf(plate, 'mark-y'))
  const unsafe = (message: string) => ({ message, unsafe: true })

  for (const { id, equipment, values } of world.things) {
    if (equipment === 'metal-plate') {
      spots.set(id, [])
      world.setValue(id, 'thickness', values?.thickness ?? 0.25)
      world.setValue(id, 'burrs', false)
      world.setValue(id, 'sharp-edges', true)
    }
    if (equipment === 'gas-cutting-set') world.setValue(id, 'leak', 'untested')
    if (equipment === 'gas-cutting-set' || equipment === 'plasma-cutter')
      world.setValue(id, 'cut-quality', 'untried')
  }

  const BURNING = 'Turn the flame off first.'
  world.addGuard(({ action, target, with: tool, to, property, value }) => {
    if (action === 'travel' || action === 'inspect') return null
    const kind = kindOf(target)
    const { name } = world.thing(target)
    if (kind === 'metal-plate') {
      const place = world.placeOf(target)
      for (const id of [place.at === 'on' ? place.id : undefined, to]) {
        const machine = kindOf(id)
        if (id && (machine === 'drill-press' || machine === 'mill') && is(id, 'on', true))
          return unsafe(
            `Switch off the ${world.thing(id).name} and let it stop first. It can pull your hand in.`,
          )
        if (id && machine === 'drill-press' && is(id, 'lever', 'down'))
          return `The bit is still down. Bring the lever of the ${world.thing(id).name} up first.`
      }
      return null
    }
    if (kind === 'drill-press' || kind === 'mill') {
      const on = is(target, 'on', true)
      const plate = lyingOn(world, target)
      if (action === 'switch-on') {
        if (kind === 'drill-press' && !is(target, 'guard', 'down'))
          return unsafe(
            `Set the guard of the ${name} to down first. It keeps your hair and hands away from the bit.`,
          )
        const moved = kind === 'mill' ? !is(target, 'table', 'at-the-start') : !is(target, 'lever', 'up')
        if (moved) return `Bring the ${kind === 'mill' ? 'table back to the start' : 'lever up'} first.`
        if (plate && kind === 'drill-press' && !is(target, 'held', 'in-vise'))
          return unsafe(
            `The bit can grab a ${plate.name} that you hold by hand, and spin it. Put it in the vise first.`,
          )
        if (plate && kind === 'mill' && !is(target, 'clamped', 'yes'))
          return unsafe(`The cutter can throw a loose ${plate.name}. Clamp it first.`)
      }
      if (action !== 'set') return null
      if (['bit', 'held', 'guard', 'clamped', 'depth'].includes(property!) && on)
        return unsafe(`Switch off the ${name} and let it stop first.`)
      if (['bit', 'held', 'guard'].includes(property!) && is(target, 'lever', 'down'))
        return 'The bit is still down. Bring the lever up first.'
      if ((property === 'held' && value === 'in-vise') || (property === 'clamped' && value === 'yes'))
        if (!plate) return `Place a plate on the ${name} first.`
      if (
        (property === 'lever' && value === 'down') ||
        (property === 'table' && value === 'past-the-cutter')
      ) {
        if (!plate) return `Place a plate on the ${name} first.`
        if (!on) return `Switch on the ${name} first.`
        if (kind === 'mill' && numberOf(plate.id, 'thickness') - numberOf(target, 'depth') < 0.045)
          return `The ${plate.name} would get too thin. Take less off.`
        if (kind === 'drill-press' && !here(plate.id))
          return `There is no mark under the bit. Scratch lines on the ${plate.name} where the hole goes first.`
      }
      return null
    }
    if (kind === 'bench-grinder') {
      const [rest, tongue] = [numberOf(target, 'rest-gap'), numberOf(target, 'tongue-gap')]
      if (action === 'switch-on') {
        if (rest > GAPS.rest)
          return unsafe(
            'The gap at the rest is so wide that the work can be pulled in and break the wheel. Close it up to 1/8 inch or less.',
          )
        if (tongue > GAPS.tongue)
          return unsafe(
            'The gap at the tongue is so wide that pieces of a broken wheel could hit you. Close it to 1/4 inch or less.',
          )
      }
      if (action === 'set' && is(target, 'on', true))
        return unsafe(`Switch off the ${name} and let the wheel stop first.`)
      if (action === 'use' && !is(target, 'on', true)) return `Switch on the ${name} first.`
      return null
    }
    const cutter = world.things.find(
      ({ id, equipment }) => equipment === 'gas-cutting-set' && !is(id, 'flame', 'off'),
    )
    // Nobody takes gear off beside a burning torch.
    if (cutter && action === 'place' && world.placeOf(target).at === 'worn' && CUTTING_GEAR.includes(kind!))
      return unsafe(`${BURNING} ${HOT}`)
    if (kind === 'gas-cutting-set') {
      const burns = !is(target, 'flame', 'off')
      const open = is(target, 'oxygen-valve', 'open') && is(target, 'fuel-valve', 'open')
      if (property === 'fuel-pressure' && Number(value) > ACETYLENE)
        return unsafe(`Acetylene can explode by itself above ${ACETYLENE} psi. Stay well below that.`)
      if (
        (property?.endsWith('-pressure') || (property === 'flame' && value !== 'off')) &&
        is(target, 'cutting-lever', 'pressed')
      )
        return 'Release the cutting lever first.'
      if (property?.endsWith('-valve') && value === 'open') {
        const arc = world.things.find(
          ({ id, equipment }) =>
            equipment === 'plasma-cutter' && is(id, 'on', true) && is(id, 'trigger', 'pressed'),
        )
        // The reasons are the owner's signed sentences from "Cut and choose metals".
        if (arc)
          return unsafe(
            `${
              property === 'fuel-valve'
                ? 'Gas can run out of the hose and fill the room. The arc would light it.'
                : 'In air with too much oxygen, clothes and hair burn very fast.'
            } Switch off the ${arc.name} first.`,
          )
      }
      if (property === 'cylinders' && burns) return unsafe(BURNING)
      if (property === 'joints') {
        if (burns) return unsafe(BURNING)
        if (!is(target, 'oxygen-valve', 'closed') || !is(target, 'fuel-valve', 'closed'))
          return unsafe('Close the valves of both cylinders before you work on a joint.')
      }
      if (kindOf(tool) === 'leak-spray') {
        if (burns) return unsafe(BURNING)
        if (!open)
          return 'Open the valves of both cylinders first. Without gas in the hoses, nothing can leak.'
        if (!numberOf(target, 'oxygen-pressure') || !numberOf(target, 'fuel-pressure'))
          return 'Set a pressure for both gases first. Without gas in the hoses, nothing can leak.'
      }
      if (kindOf(tool) === 'spark-lighter') {
        if (burns) return 'The torch burns already.'
        if (!is(target, 'cylinders', 'chained'))
          return unsafe(
            'A cylinder that falls over can break its valve and shoot away. Chain the cylinders first.',
          )
        if (!open) return 'Open the valves of both cylinders first.'
        if (is(target, 'leak', 'found'))
          return unsafe(
            'Gas leaks out of a joint. It would catch fire. Close the valves and tighten the joint first.',
          )
        if (!is(target, 'leak', 'none'))
          return unsafe('You do not know if the joints are tight. Test them with the leak spray first.')
        if (!numberOf(target, 'fuel-pressure')) return 'No acetylene comes out. Set its pressure first.'
      }
      if (property === 'flame' && value !== 'off') {
        if (!burns) return 'Nothing burns yet. Light the torch with the spark lighter first.'
        if (!numberOf(target, 'oxygen-pressure'))
          return 'No oxygen comes out, so the flame stays sooty. Set its pressure first.'
      }
      if (property === 'cutting-lever' && value === 'pressed' && !burns)
        return 'Only oxygen would come out. Light the torch first.'
    }
    if (kind === 'plasma-cutter') {
      if (action === 'switch-on' && !is(target, 'trigger', 'released')) return 'Release the trigger first.'
      if (property === 'trigger' && value === 'pressed' && !is(target, 'on', true))
        return `Switch on the ${name} first.`
      if (action === 'set' && property !== 'trigger' && is(target, 'trigger', 'pressed'))
        return 'Release the trigger first.'
    }
    return null
  })

  const onPlate = (
    work: (id: string, spot: Spot | undefined, tool: string) => string,
    refuse?: (id: string, spot: Spot | undefined) => string | undefined,
  ) => ({
    refuse: (plate: Model) => refuse?.(plate.id, here(plate.id)),
    try: (plate: Model, tool: Model) => ({ message: work(plate.id, here(plate.id), tool.id) }),
  })
  useTools(world, {
    'scriber > metal-plate': onPlate((id, spot) => {
      if (spot) return 'The lines were there already.'
      spots.get(id)!.push({ x: numberOf(id, 'mark-x'), y: numberOf(id, 'mark-y') })
      return 'Two thin lines cross where the hole goes.'
    }),
    'center-punch > metal-plate': onPlate(
      (_, spot) => {
        spot!.punched = true
        return 'A small dent marks the middle of the hole.'
      },
      (_, spot) =>
        !spot
          ? 'Scratch two lines first, so that you know where to punch.'
          : spot.hole
            ? 'There is a hole already.'
            : undefined,
    ),
    'hand-tap > metal-plate': onPlate(
      (_, spot, tap) => {
        if (spot!.tapped) return 'The thread is there already.'
        if (spot!.hole! > BITS['for-thread']!)
          return 'The tap turns without cutting. The hole is too wide for a thread.'
        if (!is(tap, 'turn-back', 'yes'))
          return 'After two turns the chips jam, and the tap is about to break. You turn it out again. Turn it back often, to break the chips.'
        spot!.tapped = true
        return 'The chips break and fall out. The hole has a clean thread for a 1/4 inch screw.'
      },
      (_, spot) =>
        !spot?.hole
          ? 'There is no hole at the place that the plate is set to.'
          : spot.hole < BITS['for-thread']!
            ? 'The hole is so narrow that the tap would break. Drill it wider first.'
            : undefined,
    ),
    'metal-file > metal-plate': onPlate((id) => {
      for (const property of ['burrs', 'sharp-edges']) world.setValue(id, property, false)
      return `The edges ${spots.get(id)!.some(({ hole }) => hole) ? 'and the holes ' : ''}are smooth to the touch.`
    }),
    'caliper > metal-plate': {
      try({ id }) {
        const value = Number(numberOf(id, 'thickness').toFixed(3))
        const text = `${value.toFixed(3)} in`
        return { message: `It is ${text} thick.`, readings: [{ property: 'thickness', value, text }] }
      },
    },
    'metal-plate > bench-grinder': {
      try(_, plate) {
        world.setValue(plate.id, 'sharp-edges', false)
        const left = is(plate.id, 'burrs', true)
          ? ' The wheel does not reach the burrs around the holes. That takes a file.'
          : ''
        return { message: `Sparks fly down, and the outer edges are smooth.${left}` }
      },
    },
    'leak-spray > gas-cutting-set': {
      try({ id }) {
        const leaks = Number(world.value(id, 'loose-joint') ?? 0) > 0 && !is(id, 'joints', 'tightened')
        world.setValue(id, 'leak', leaks ? 'found' : 'none')
        return {
          message: leaks
            ? 'Bubbles grow at one joint of the red hose. Gas comes out there.'
            : 'No bubbles. All joints are tight.',
        }
      },
    },
    'spark-lighter > gas-cutting-set': {
      try({ id }) {
        world.setValue(id, 'flame', 'sooty')
        return { message: 'The acetylene catches fire.' }
      },
    },
  })

  world.addEffect(({ action, target, property, value }): Consequence | undefined => {
    const kind = kindOf(target)
    if (kind === 'metal-plate' && property === 'piece' && value === 'new-one') {
      spots.set(target, [])
      for (const [name, start] of Object.entries({
        piece: 'this-one',
        thickness: world.thing(target).values?.thickness ?? 0.25,
        burrs: false,
        'sharp-edges': true,
        finish: 'none',
        face: 'none',
      }))
        world.setValue(target, name, start)
      return { message: 'You put the old plate in the scrap box and take a new one.' }
    }
    if (kind === 'metal-plate' && action === 'pick-up') {
      // Who takes the plate off has opened the vise or the clamps.
      for (const { id, equipment } of world.things)
        if (!lyingOn(world, id)) {
          if (equipment === 'drill-press') world.setValue(id, 'held', 'by-hand')
          if (equipment === 'mill') world.setValue(id, 'clamped', 'no')
        }
      return undefined
    }
    if (kind === 'drill-press' && property === 'lever' && value === 'down') {
      const plate = lyingOn(world, target)!.id
      const spot = here(plate)!
      const bit = BITS[String(world.value(target, 'bit'))]!
      if (spot.hole && spot.hole >= bit) return { message: 'The bit goes through the hole that is there.' }
      const finish = finishAt(surfaceSpeed(numberOf(target, 'speed'), bit))
      const wandered = !spot.punched && !spot.hole
      // Toward the middle, so it never leaves the plate.
      const side = spot.x > 2 ? -1 : 1
      spot.holeX ??= spot.x + (wandered ? side * 0.0625 : 0)
      spot.hole = bit
      spot.tapped = false
      world.setValue(plate, 'burrs', true)
      world.setValue(plate, 'finish', finish)
      const how = {
        smooth: 'Long chips curl up, and the hole is clean.',
        torn: 'For a bit this narrow, it turns too slowly. The wall of the hole is rough.',
        burned: 'The bit smokes and turns blue. For a bit this wide, it turns too fast.',
      }[finish]
      return {
        message: `${wandered ? `Without a dent, the bit slides 1/16 inch to the ${side > 0 ? 'right' : 'left'} before it cuts. ` : ''}${how} Sharp burrs stand around the hole.`,
      }
    }
    if (kind === 'mill' && property === 'table' && value === 'past-the-cutter') {
      const plate = lyingOn(world, target)!.id
      const [speed, feed, depth] = ['speed', 'feed', 'depth'].map((name) => numberOf(target, name)) as [
        number,
        number,
        number,
      ]
      const finish = millFinish(speed, feed, depth)
      world.setValue(plate, 'thickness', Number((numberOf(plate, 'thickness') - depth).toFixed(3)))
      world.setValue(plate, 'finish', finish)
      world.setValue(plate, 'face', finish)
      world.setValue(plate, 'sharp-edges', true)
      const turns = surfaceSpeed(speed, CUTTER.wide)
      const why =
        finish === 'smooth'
          ? 'Small chips fly off, and the plate is bright and flat.'
          : finish === 'wavy'
            ? 'The machine shakes, and the plate is wavy. The cut is too deep.'
            : finishAt(turns) === 'burned'
              ? 'The cutter smokes, and the plate turns blue. The cutter turns too fast.'
              : finishAt(turns) === 'torn'
                ? 'The plate is torn. The cutter turns too slowly.'
                : finish === 'torn'
                  ? 'The plate is torn. The table moves too fast, so each edge bites off too much.'
                  : 'The plate turns blue. The table moves so slowly that the cutter rubs and does not cut.'
      return { message: `The table moves past the cutter. ${why}` }
    }
    if (kind === 'gas-cutting-set') {
      if (property === 'joints') world.setValue(target, 'leak', 'untested')
      if (property?.endsWith('-valve') && value === 'closed' && !is(target, 'flame', 'off')) {
        world.setValue(target, 'flame', 'off')
        world.setValue(target, 'cutting-lever', 'released')
        return { message: 'The flame goes out.' }
      }
      if (property === 'fuel-pressure' && value === 0 && !is(target, 'flame', 'off')) {
        world.setValue(target, 'flame', 'off')
        return { message: 'The flame goes out.' }
      }
      if (property === 'oxygen-pressure' && value === 0 && !is(target, 'flame', 'off'))
        world.setValue(target, 'flame', 'sooty')
      if (property === 'cutting-lever' && value === 'pressed') {
        const { quality, message } = gasCut({
          oxygen: numberOf(target, 'oxygen-pressure'),
          fuel: numberOf(target, 'fuel-pressure'),
          flame: String(world.value(target, 'flame')),
          metal: metalOf(world.thing(target).values),
        })
        world.setValue(target, 'cut-quality', quality)
        return {
          message: `You hold the flame at the edge ${quality === 'no-cut' ? 'for a while' : 'until it glows red'}, then press the lever and move along. ${message}`,
        }
      }
      if (property === 'flame' && value === 'off') world.setValue(target, 'cutting-lever', 'released')
    }
    if (kind === 'plasma-cutter' && property === 'trigger' && value === 'pressed') {
      const [amperage, speed, air] = ['amperage', 'travel-speed', 'air-pressure'].map((name) =>
        numberOf(target, name),
      ) as [number, number, number]
      const { quality, message } = plasmaCut(amperage, speed, air)
      world.setValue(target, 'cut-quality', quality)
      return { message }
    }
    return undefined
  })

  const update: Record<string, (model: Model) => void> = {
    'metal-plate'({ id, show, say }) {
      const all = spots.get(id)!
      const now = here(id)
      const holes = all.filter(({ hole }) => hole)
      const tapped = holes.filter((one) => one.tapped).length
      show({
        marked: now !== undefined,
        punched: now?.punched === true,
        holes: holes.length,
        tapped,
        ...Object.fromEntries(
          holes.flatMap(({ x, holeX, y, hole }, i) => [
            [`hole-${i + 1}-x`, holeX ?? x],
            [`hole-${i + 1}-y`, y],
            [`hole-${i + 1}-size`, hole!],
          ]),
        ),
      })
      const at = `${inches(numberOf(id, 'mark-x'))} from the left and ${inches(numberOf(id, 'mark-y'))} from below`
      const state = !now
        ? 'there is nothing yet'
        : now.tapped
          ? 'there is a hole with a thread'
          : now.hole
            ? `there is a hole, ${Object.hasOwn(SIZES, now.hole) ? SIZES[now.hole] : now.hole} wide`
            : now.punched
              ? 'there is a dent'
              : 'two lines cross'
      const finish = world.value(id, 'finish')
      say(
        [
          `at the place it is set to, ${at}, ${state}`,
          holes.length ? `It has ${count(holes.length, 'hole')}, ${tapped || 'none'} with a thread` : '',
          is(id, 'burrs', true) ? 'Sharp burrs stand around the holes' : '',
          is(id, 'sharp-edges', true) ? 'Its outer edges are sharp' : 'Its outer edges are smooth',
          finish === undefined || finish === 'none' ? '' : `The last cut left it ${FINISH[String(finish)]}`,
        ]
          .filter(Boolean)
          .join('. '),
      )
    },
    'drill-press'({ id, say, on }) {
      const plate = on()
      say(
        plate
          ? `the ${plate.name} lies under the bit, ${is(id, 'held', 'in-vise') ? 'held by the vise' : 'held by nothing but your hand'}`
          : 'its table is empty',
      )
    },
    mill({ id, say, on }) {
      const plate = on()
      say(
        plate
          ? `the ${plate.name} lies on the table, ${is(id, 'clamped', 'yes') ? 'clamped' : 'not clamped'}`
          : 'its table is empty',
      )
    },
    'bench-grinder'({ read, show, say }) {
      const [rest, tongue] = [read('rest-gap') <= GAPS.rest, read('tongue-gap') <= GAPS.tongue]
      show({ 'safe-gaps': rest && tongue })
      say(
        rest && tongue
          ? 'both gaps are narrow enough'
          : rest
            ? 'the gap at the tongue is too wide'
            : tongue
              ? 'the gap at the rest is too wide'
              : 'both gaps are too wide',
      )
    },
    'gas-cutting-set'({ id, say }) {
      const flame = String(world.value(id, 'flame'))
      const valves = ['oxygen-valve', 'fuel-valve'].filter((valve) => is(id, valve, 'open')).length
      say(
        [
          is(id, 'cylinders', 'chained')
            ? 'a chain holds the cylinders'
            : 'nothing holds the cylinders, so they could fall over',
          ['Both valves are closed', 'One valve is open', 'Both valves are open'][valves]!,
          {
            untested: 'Nobody has tested the joints',
            found: 'One joint leaks',
            none: 'The joints are tight',
          }[String(world.value(id, 'leak'))]!,
          {
            off: 'The torch is off',
            sooty: 'The flame is long and yellow, and it smokes',
            neutral: 'The flame has a short, bright blue cone with a round tip',
            sharp: 'The flame has a very short, pointed cone, and it hisses',
          }[flame]!,
          CUTS[String(world.value(id, 'cut-quality'))] ?? '',
        ]
          .filter(Boolean)
          .map((part, i) => (i ? `${part[0]!.toUpperCase()}${part.slice(1)}` : part))
          .join('. '),
      )
    },
    'plasma-cutter'({ id, say }) {
      say(CUTS[String(world.value(id, 'cut-quality'))] ?? '')
    },
  }
  runModels(
    world,
    Object.fromEntries(Object.keys(update).map((id) => [id, METAL[id as keyof typeof METAL]])),
    (model) => update[model.equipment]!(model),
  )
}
const SIZES: Record<number, string> = { 0.125: '1/8 in', 0.201: '0.201 in', 0.25: '1/4 in' }
/** What a cut looks like later. Nothing is there when nobody has tried yet. */
const CUTS: Record<string, string> = {
  clean: 'the last cut is narrow and clean',
  ragged: 'the last cut is ragged',
  wide: 'the last cut is too wide',
  slag: 'drops of metal hang under the last cut',
  'not-through': 'the last cut does not go through',
  'no-cut': 'the last try did not cut the strip',
}
