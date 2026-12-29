import type { Control, World } from '../interaction/world'
import { lyingOn, number, runModels, useTools, type Model } from '../lab/model-table'
import type { Catalog } from './outfit'

// The corner of a building site: a ladder at a roof edge, a scaffold, and things that were delivered. What a
// learner sets decides what follows, and nothing here is left to chance. docs/environments/workshop.md has the
// source of each limit. No three.js here. `src/env/rooms/workshop-building.ts` draws them.

/** The data sheet of a made-up glue, in the 16 sections that every such sheet has (29 CFR 1910.1200, appendix D). */
export const SHEET: readonly (readonly [name: string, text: string])[] = [
  [
    'name and maker',
    'Site Bond 40, a glue for building sites. The maker and a phone number for emergencies',
  ],
  ['dangers', 'Danger. Burns very easily. Hurts the eyes. Can make you dizzy'],
  ['what is in it', 'A list of the materials in the glue, with their numbers'],
  [
    'first aid',
    'Eyes: Rinse carefully with water for several minutes. If it still hurts, get medical help. Breathing: Bring the person to fresh air',
  ],
  ['fire', 'How to put out a fire with this glue, and what the smoke can do'],
  ['spills', 'Put out all flames. Let fresh air in. Wear what section 8 says'],
  [
    'use and storage',
    'Use it only outdoors or where there is a lot of fresh air. Keep the can closed. Keep flames and sparks away',
  ],
  ['what to wear', 'Wear safety goggles'],
  ['what it is like', 'A thin yellow liquid with a strong smell'],
  ['what it reacts with', 'Keep it away from heat, sparks and flames'],
  ['harm to health', 'Its vapor can make you sleepy or dizzy'],
  ['harm to nature', 'Keep it out of drains and rivers'],
  ['throwing it away', 'Bring what is left, and empty cans, to the collection point for dangerous waste'],
  ['transport', 'The rules for driving it on the road'],
  ['laws', 'Other rules for this glue'],
  ['other', 'The date of this sheet'],
]

const feet = (value: number) => `${value} ft`
const LENGTH = 16
/** The first one is how people left it. */
export const pick = (property: string, name: string, options: Record<string, string>): Control => ({
  type: 'choice',
  property,
  name,
  options: Object.entries(options).map(([value, label]) => ({ value, label })),
  value: Object.keys(options)[0]!,
})

export const BUILDING = {
  'hard-hat': {
    name: 'hard hat',
    about: 'A hard yellow shell with straps inside. It takes the blow when something falls on your head.',
    wearable: true,
    kept: 'building site',
  },
  'extension-ladder': {
    name: 'extension ladder',
    about: (values) =>
      `A ladder in two parts. The upper part slides out, and two locks hold it. Measured along the ladder, it is ${feet(values?.['working-length'] ?? LENGTH)} from its foot to the edge of the roof. The picture is smaller than life, and the numbers are the real ones.` +
      (values?.['bent-rung'] ? ' One rung in the lower part is bent, and there is a crack beside it.' : ''),
    holds: { action: 'place', only: ['do-not-use-tag'], capacity: 1 },
    controls: [
      number('foot-out', 'distance of the foot from below the roof edge', {
        min: 1,
        max: 8,
        step: 0.5,
        value: 2,
        show: feet,
      }),
      number('above-edge', 'height of the rails above the roof edge', {
        min: 0,
        max: 5,
        step: 0.5,
        value: 1,
        show: feet,
      }),
      pick('locks', 'locks', { open: 'open', locked: 'locked' }),
      pick('tied', 'rope at the top', { no: 'loose', yes: 'tied' }),
    ],
  },
  'do-not-use-tag': {
    name: '“Do not use” tag',
    about: 'A red and white tag on a wire. It tells everyone on the site to leave a broken thing alone.',
    movable: true,
  },
  scaffold: {
    name: 'scaffold',
    about:
      'A steel frame on four wheels, with a platform to stand on and a rail around it. The picture is smaller than life, and the numbers are the real ones.',
    controls: [
      number('top-rail', 'height of the top rail above the platform', {
        min: 30,
        max: 48,
        step: 1,
        value: 32,
        unit: 'in',
      }),
      pick('planks', 'planks', { gaps: 'spread out', full: 'side by side' }),
      pick('wheels', 'wheels', { free: 'free', locked: 'locked' }),
    ],
  },
  'data-sheet': {
    name: 'data sheet',
    about:
      'The safety data sheet of Site Bond 40, a glue that was made up for this workshop. Such a sheet always has the same 16 sections. Turn to the one you need.',
    controls: [
      number('section', 'section', {
        min: 1,
        max: SHEET.length,
        step: 1,
        value: 1,
        show: (section) => `${section}, ${SHEET[section - 1]?.[0]}`,
        moves: ['Turn the pages forward', 'Turn the pages back'],
      }),
    ],
  },
  'spray-bottle': {
    name: 'spray bottle',
    about: 'A bottle with a yellow liquid in it. Somebody filled it from the large can of Site Bond 40.',
    movable: true,
    controls: [
      pick('label', 'label', {
        none: 'no label',
        'name-only': 'the name of the glue',
        'name-and-dangers': 'the name of the glue and its dangers',
      }),
    ],
  },
  crate: {
    name: 'crate',
    about: 'A wooden crate that a truck has brought. Nothing on it says how heavy it is.',
    movable: true,
    accepts: [{ with: 'floor-scale', action: 'measure', label: 'Weigh the {thing} on the {tool}' }],
  },
  'floor-scale': {
    name: 'floor scale',
    about: 'A low steel plate with a screen. Tip a crate and slide the scale under it.',
    movable: true,
  },
  'hand-truck': {
    name: 'hand truck',
    about: 'A tall frame with two wheels and a plate at the bottom. It carries the load for your back.',
    movable: true,
    holds: { action: 'place', only: ['crate'], capacity: 1 },
    controls: [pick('strapped', 'strap', { no: 'loose', yes: 'tight' })],
  },
  'site-path': {
    name: 'path',
    about: 'The way from the delivery area to the house. Things that are brought in go to its end.',
    holds: { action: 'place', only: ['crate', 'hand-truck'], capacity: 3 },
    controls: [pick('cleared', 'path', { no: 'blocked', yes: 'clear' })],
  },
} satisfies Catalog

/** Working length divided by the distance of the foot. 4 is right. Half a step to each side is good enough here. */
export const leans = (pitch: number) => (pitch > 4.5 ? 'too-steep' : pitch < 3.5 ? 'too-flat' : 'right')
/** Feet that the rails have to stand above the edge, for a hold when you step off. */
export const ABOVE = 3
/** Inches from the platform to the top rail. */
export const RAIL = { least: 38, most: 45 }
/** Pounds that one person should lift, at the very most. */
export const BY_HAND = 50
const CRATE = 40

const tidy = (value: number) => Number(value.toFixed(2))
const joined = (parts: string[]) =>
  parts.map((part, i) => (i ? part[0]!.toUpperCase() + part.slice(1) : part)).join('. ')

export function simulateBuilding(world: World): void {
  if (!world.things.some(({ equipment = '' }) => Object.hasOwn(BUILDING, equipment))) return
  const kindOf = (id?: string) => world.things.find((thing) => thing.id === id)?.equipment
  const weightOf = (id: string) => Number(world.value(id, 'weight') ?? CRATE)
  const is = (id: string, property: string, value: string) => world.value(id, property) === value

  /** The path that something stands on. */
  const pathUnder = (id: string) => {
    const place = world.placeOf(id)
    return place.at === 'on' && kindOf(place.id) === 'site-path' ? place.id : undefined
  }
  /** Crates that are at the end of a path, or were picked up there. */
  const arrived = new Set<string>()

  for (const { id, equipment, values } of world.things) {
    if (equipment === 'crate') world.setValue(id, 'weight', values?.weight ?? CRATE)
    if (equipment === 'extension-ladder')
      world.setValue(id, 'working-length', values?.['working-length'] ?? LENGTH)
    if (equipment === 'hand-truck') world.setValue(id, 'slid', false)
  }

  world.addGuard(({ action, target, to, property }) => {
    if (action === 'travel' || action === 'inspect') return null
    const [kind, onto] = [kindOf(target), kindOf(to)]
    const { name } = world.thing(target)
    const works = action === 'set' && (kind === 'extension-ladder' || kind === 'scaffold')
    if (works || (kind === 'do-not-use-tag' && onto === 'extension-ladder')) {
      const hats = world.things.filter(({ equipment }) => equipment === 'hard-hat')
      if (hats.length && !hats.some(({ id }) => world.placeOf(id).at === 'worn'))
        return {
          message: `Put on the ${hats[0]!.name} first. Tools and parts can fall from above. It hangs beside the tool board at the building site.`,
          unsafe: true,
        }
    }
    if (works && world.value(target, 'tagged') === true)
      return {
        message: `The tag says that nobody may use the ${name}. It stays as it is until it is repaired.`,
        unsafe: true,
      }
    const moves = ['pick-up', 'place'].includes(action)
    if (kind === 'crate' && moves) {
      const place = world.placeOf(target)
      if (place.at === 'on' && is(place.id, 'strapped', 'yes'))
        return `The strap holds the ${name}. Take the strap off first.`
      if (onto === 'hand-truck' && pathUnder(to!))
        return `The ${world.thing(to!).name} is at the end of the path. Bring it back to the ${name} first.`
      if (onto === 'site-path' && weightOf(target) > BY_HAND && !arrived.has(target))
        return {
          message: `The ${name} is too heavy to carry all the way. It can hurt your back. Use a hand truck.`,
          unsafe: true,
        }
    }
    if (kind === 'hand-truck' && action === 'set' && property === 'strapped') {
      const load = lyingOn(world, target)
      if (!load) return `There is nothing on the ${name} to strap.`
      if (world.value(target, 'slid') === true)
        return `The ${load.name} lies on the ground. Bring the ${name} back, and then strap the load.`
    }
    if (onto === 'site-path' && moves && !is(to!, 'cleared', 'yes'))
      return {
        message: `Boards and a hose lie on the ${world.thing(to!).name}. You could trip over them. Clear it first.`,
        unsafe: true,
      }
    return null
  })

  world.addEffect(({ action, target, to }) => {
    const truck = kindOf(target) === 'hand-truck'
    if (truck && action === 'pick-up') world.setValue(target, 'slid', false)
    // The load slides off a truck without a strap.
    const load = truck && to && kindOf(to) === 'site-path' ? lyingOn(world, target) : undefined
    const slid = load !== undefined && !is(target, 'strapped', 'yes')
    if (load) world.setValue(target, 'slid', slid)
    for (const { id, equipment } of world.things) {
      if (equipment !== 'crate') continue
      const place = world.placeOf(id)
      if (place.at === 'hand') continue // it still counts as being where it was
      const under = place.at === 'on' ? place.id : undefined
      const there = under && (kindOf(under) === 'site-path' || pathUnder(under))
      if (there) arrived.add(id)
      else arrived.delete(id)
    }
    if (!load) return undefined
    const { name } = world.thing(target)
    return {
      message: slid
        ? `Without a strap, the ${load.name} slid off the ${name} on the way. Bring the ${name} back and strap the load.`
        : `The ${load.name} arrives safely.`,
    }
  })

  useTools(world, {
    'floor-scale > crate': {
      try({ id }) {
        const weight = weightOf(id)
        return {
          message: `It weighs ${weight} pounds.`,
          readings: [{ property: 'weight', value: weight, text: `${weight} lb` }],
        }
      },
    },
  })

  const update: Record<string, (model: Model) => void> = {
    'extension-ladder'({ id, read, show, say, on }) {
      const pitch = tidy(read('working-length') / read('foot-out'))
      const lean = leans(pitch)
      const locked = is(id, 'locks', 'locked')
      const above = read('above-edge')
      // A bent rung makes it unsafe as well. The message leaves that to a close look.
      const sound = !(Number(world.value(id, 'bent-rung')) > 0)
      show({ pitch, steady: lean === 'right' && locked && sound, tagged: on() !== undefined })
      say(
        joined([
          {
            'too-steep': 'it stands too steep, and could tip over backward',
            'too-flat': 'it leans too far, and its foot could slide away',
            right: 'it leans at a good angle',
          }[lean],
          locked ? 'the locks are closed' : 'the locks are open, so the upper part could slide down',
          above < ABOVE
            ? `the rails stand ${feet(above)} above the edge, too low to hold on to when you step off`
            : `the rails stand ${feet(above)} above the edge, enough to hold on to when you step off`,
          is(id, 'tied', 'yes') ? 'a rope ties it at the top' : 'nothing ties it at the top',
          ...(on() ? ['a tag on it says “Do not use”'] : []),
        ]),
      )
    },
    scaffold({ id, read, show, say }) {
      const rail = read('top-rail')
      const full = is(id, 'planks', 'full')
      const locked = is(id, 'wheels', 'locked')
      const good = rail >= RAIL.least && rail <= RAIL.most
      show({ ready: good && full && locked })
      say(
        joined([
          rail < RAIL.least
            ? `the top rail is ${rail} in above the platform, so low that you could fall over it`
            : rail > RAIL.most
              ? `the top rail is ${rail} in above the platform, higher than the rules usually allow`
              : `the top rail is ${rail} in above the platform, a good height`,
          full
            ? 'planks cover the whole platform'
            : 'there are wide gaps between the planks, where a foot or a tool can go through',
          locked ? 'the wheels are locked' : 'the wheels can roll',
        ]),
      )
    },
    'data-sheet'({ read, say }) {
      const [name, text] = SHEET[read('section') - 1]!
      say(`section ${read('section')}, ${name}, is open. It says: ${text}`)
    },
    'spray-bottle'({ id, say }) {
      say(
        {
          none: 'it has no label, so nobody can tell what is in it',
          'name-only': 'its label says Site Bond 40, and nothing about its dangers',
          'name-and-dangers': 'its label says: Site Bond 40. Danger. Burns very easily. Hurts the eyes',
        }[String(world.value(id, 'label'))]!,
      )
    },
    'hand-truck'({ id, say, on }) {
      const load = on()
      // An empty truck has no use for its strap.
      if (!load)
        for (const [property, value] of [
          ['strapped', 'no'],
          ['slid', false],
        ] as const)
          world.setValue(id, property, value)
      const slid = world.value(id, 'slid') === true
      say(
        load && slid
          ? `the ${load.name} has slid off it and lies on the ground`
          : load
            ? `the ${load.name} stands on it, ${is(id, 'strapped', 'yes') ? 'held by the strap' : 'with no strap around it'}`
            : 'it is empty',
      )
    },
    'site-path'({ id, show, say }) {
      const loads = world.things.flatMap((thing) => {
        if (pathUnder(thing.id) !== id) return []
        if (thing.equipment === 'crate') return ['safe']
        return lyingOn(world, thing.id)
          ? [world.value(thing.id, 'slid') === true ? 'slid-off' : 'safe']
          : []
      })
      show({ arrived: loads.includes('slid-off') ? 'slid-off' : (loads[0] ?? 'nothing') })
      say(
        is(id, 'cleared', 'yes')
          ? 'the way is free from end to end'
          : 'boards and a hose lie across it, where someone could trip',
      )
    },
  }
  runModels(
    world,
    Object.fromEntries(Object.keys(update).map((id) => [id, BUILDING[id as keyof typeof BUILDING]])),
    (model) => update[model.equipment]!(model),
  )
}
