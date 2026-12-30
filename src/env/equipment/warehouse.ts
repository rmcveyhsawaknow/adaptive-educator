import type { World } from '../interaction/world'
import { runModels, type Model } from '../lab/model-table'
import { BY_HAND, pick } from './building'
import type { Catalog, Values } from './outfit'

// A corner of a warehouse: a rack, a pallet with a jack, a walkway and a loading dock. A pallet moves only on the
// jack. docs/environments/workshop.md has the source of each rule. No three.js here.
// `src/env/rooms/workshop-warehouse.ts` draws it.

const pounds = (value: number) => `${value.toLocaleString('en-US')} lb`
/** What one level of the rack may carry, and what a carton weighs, in pounds, unless a lab says so. */
const LIMIT = 400
const CARTON = 25
/** A wooden pallet with nothing on it. */
const PALLET = 40

export const LEVELS = ['rack-bottom', 'rack-middle', 'rack-top'] as const
const isLevel = (kind = ''): boolean => (LEVELS as readonly string[]).includes(kind)

const level = (name: string, where: string, only: string[], capacity: number) => ({
  name,
  about: (values?: Values) =>
    `${where} Its load sign says that it may carry ${pounds(values?.limit ?? LIMIT)}.`,
  holds: { action: 'place' as const, only, capacity },
})

export const WAREHOUSE = {
  'pallet-rack': {
    name: 'pallet rack',
    about: (values) =>
      'A tall frame of thin steel posts with three levels. A load sign on each level says how much it may carry.' +
      (values?.['bent-post'] ? ' One of the front posts is bent, as if a truck had touched it.' : ''),
    holds: { action: 'place', only: ['barrier'], capacity: 1, where: 'at' },
  },
  'rack-bottom': level(
    'bottom level',
    'The lowest level of the rack, just above the floor. A pallet fits in.',
    ['pallet-jack', 'carton'],
    2,
  ),
  'rack-middle': level(
    'middle level',
    'The level of the rack between your knees and your chest.',
    ['carton'],
    3,
  ),
  'rack-top': level('top level', 'The highest level of the rack, above your head.', ['carton'], 3),
  pallet: {
    name: 'pallet',
    about:
      'A flat wooden platform with room for forks below it. A roll of wrap holds together what stands on it.',
    movable: true,
    accepts: [
      { with: 'pallet-jack', action: 'use', label: 'Push the forks of the {tool} under the {thing}' },
    ],
    holds: { action: 'place', only: ['carton'], capacity: 4 },
    controls: [pick('wrapped', 'wrap', { no: 'loose', yes: 'tight' })],
  },
  'pallet-jack': {
    name: 'pallet jack',
    about:
      'Two forks on small wheels, with a long handle and no motor. You pump the handle to raise the forks.',
    movable: true,
    controls: [pick('forks', 'forks', { down: 'down', up: 'up' })],
  },
  carton: {
    name: 'carton',
    about: (values) => `A closed cardboard box. Its label says ${pounds(values?.weight ?? CARTON)}.`,
    movable: true,
  },
  walkway: {
    name: 'walkway',
    about:
      'A path between two yellow lines on the floor, for people on foot. It leads along the rack to the packing area. Things that are brought there go to its end.',
    holds: { action: 'place', only: ['pallet-jack', 'carton'], capacity: 3 },
    controls: [pick('cleared', 'walkway', { no: 'blocked', yes: 'clear' })],
  },
  barrier: {
    name: 'barrier',
    about: 'A fence with yellow and black stripes that stands on its own feet. It closes off a place.',
    movable: true,
  },
  'loading-dock': {
    name: 'loading dock',
    about: (values) =>
      'The edge of the warehouse floor, about 4 feet above the ground outside. A yellow line marks it. ' +
      (values?.['no-trailer']
        ? 'No trailer stands behind the door.'
        : 'A trailer stands behind the door, with a gap between it and the floor. A window beside the door shows one of its wheels.'),
    holds: { action: 'place', only: ['dock-plate', 'barrier', 'pallet-jack'], capacity: 4, where: 'at' },
    controls: [
      pick('blocks', 'wheel blocks', { away: 'on their hook', set: 'at the wheels' }),
      pick('door', 'dock door', { open: 'open', closed: 'closed' }),
    ],
  },
  'dock-plate': {
    name: 'dock plate',
    about:
      'A strong plate with ribs and two handholds, made to lie over the gap between the dock and a trailer. A lip below keeps it from slipping.',
    movable: true,
  },
} satisfies Catalog

export function simulateWarehouse(world: World): void {
  const all = (equipment: string) => world.things.filter((thing) => thing.equipment === equipment)
  if (!world.things.some(({ equipment = '' }) => Object.hasOwn(WAREHOUSE, equipment))) return
  const kindOf = (id?: string) => world.things.find((thing) => thing.id === id)?.equipment
  const is = (id: string, property: string, value: string) => world.value(id, property) === value
  const under = (id: string) => {
    const place = world.placeOf(id)
    return place.at === 'on' ? place.id : undefined
  }
  const onIt = (id: string) => world.things.filter((thing) => under(thing.id) === id)
  const kindOn = (id: string, equipment: string) => onIt(id).find((thing) => thing.equipment === equipment)
  const weightOf = (id: string): number =>
    (kindOf(id) === 'carton' ? Number(world.value(id, 'weight')) : kindOf(id) === 'pallet' ? PALLET : 0) +
    onIt(id).reduce((sum, thing) => sum + weightOf(thing.id), 0)
  /** The pallets that stand here, also those on a jack. */
  const pallets = (id: string) =>
    onIt(id).flatMap(({ id: one, equipment }) =>
      equipment === 'pallet'
        ? [{ id: one, raised: false }]
        : onIt(one).flatMap((thing) =>
            thing.equipment === 'pallet' ? [{ id: thing.id, raised: is(one, 'forks', 'up') }] : [],
          ),
    )
  const arrivals = (id: string) => {
    const here = pallets(id)
    return here.some(({ raised }) => raised)
      ? 'still-raised'
      : here.length || kindOn(id, 'carton')
        ? 'safe'
        : 'nothing'
  }

  for (const { id, equipment, values } of world.things) {
    if (equipment === 'carton') world.setValue(id, 'weight', values?.weight ?? CARTON)
    if (isLevel(equipment)) world.setValue(id, 'limit', values?.limit ?? LIMIT)
  }
  const racks = all('pallet-rack')
  const bent = racks.some(({ values }) => Number(values?.['bent-post']) > 0)
  /** Where a pallet came from, for a jack that was put away before it had lifted it. */
  const from = new Map<string, string | undefined>()

  /** What each jack stands on, or stood on until it was picked up. */
  const stoodOn = new Map<string, string | undefined>()
  const remember = () => {
    for (const { id } of all('pallet-jack')) if (world.placeOf(id).at !== 'hand') stoodOn.set(id, under(id))
  }
  remember()

  const rackRule = (what: string) => {
    const barrier = racks.flatMap(({ id }) => kindOn(id, 'barrier') ?? [])[0]
    if (bent)
      return {
        message: `A post of the rack is bent, so it can give way. Keep away from it${barrier ? '' : ', close it off with the barrier,'} and report it. ${what}`,
        unsafe: true,
      }
    return barrier ? `The ${barrier.name} closes off the rack. Take it away first.` : null
  }
  const dockRule = (id: string, kind?: string) => {
    const { name, values } = world.thing(id)
    const barrier = kindOn(id, 'barrier')
    if (kind === 'barrier') return null
    if (values?.['no-trailer'])
      return {
        message: `No trailer is at the ${name}. Behind the door, the floor ends.`,
        unsafe: true,
      }
    if (barrier) return `The ${barrier.name} closes off the ${name}. Take it away first.`
    if (is(id, 'door', 'closed')) return `The door of the ${name} is closed. Open it first.`
    if (!is(id, 'blocks', 'set'))
      return {
        message: 'The trailer can still roll away. Put the blocks at its wheels first.',
        unsafe: true,
      }
    if (kind !== 'dock-plate' && !kindOn(id, 'dock-plate'))
      return {
        message: `There is a gap between the ${name} and the trailer. Lay the plate over it first.`,
        unsafe: true,
      }
    if (kind === 'pallet-jack' && pallets(id).length)
      return 'There is no more room in the trailer. A pallet stands in it already.'
    return null
  }

  world.addGuard(({ action, target, to, with: tool, property, value }) => {
    const kind = kindOf(target)
    const { name } = world.stations.some(({ id }) => id === target) ? { name: '' } : world.thing(target)
    if (kind === 'pallet') {
      if (action === 'pick-up') return `By hand, the ${name} is too heavy and too wide. Use a pallet jack.`
      if (action === 'use' && kindOf(tool) === 'pallet-jack') {
        const at = under(target)
        if (is(tool!, 'forks', 'up'))
          return 'The forks are up, so they don’t fit under it. Let them down first.'
        if (at && isLevel(kindOf(at))) return rackRule('Nobody moves its pallets now.')
        if (at && kindOf(at) === 'loading-dock') return dockRule(at)
      }
      if (action === 'set' && property === 'wrapped' && value === 'yes' && !onIt(target).length)
        return `There is nothing on the ${name} to wrap.`
      return null
    }
    const moves = action === 'pick-up' || action === 'place'
    const at = moves ? under(target) : undefined
    if (kind === 'carton' && moves) {
      for (const one of [at, to])
        if (one && kindOf(one) === 'pallet' && is(one, 'wrapped', 'yes'))
          return `The wrap around the ${world.thing(one).name} is tight. Take it off first.`
      if (
        to &&
        kindOf(to) !== 'pallet' &&
        Object.hasOwn(WAREHOUSE, kindOf(to) ?? '') &&
        weightOf(target) > BY_HAND
      )
        return {
          message: `The ${name} is too heavy to carry there. It can hurt your back. Put it on the pallet, and use the jack.`,
          unsafe: true,
        }
    }
    const load = kind === 'pallet-jack' ? kindOn(target, 'pallet') : undefined
    if (load && action === 'place' && to) {
      if (is(target, 'forks', 'down'))
        return `The ${load.name} still stands on the floor. Raise the forks first.`
      if (onIt(load.id).length && !is(load.id, 'wrapped', 'yes'))
        return `The cartons on the ${load.name} are loose and could slide off on the way. Put the ${world.thing(target).name} back, and wrap them first.`
    }
    if (kind === 'carton' || kind === 'pallet-jack') {
      if ([at, to].some((one) => one && isLevel(kindOf(one))))
        return rackRule('Nobody loads or unloads it now.')
      if (to && kindOf(to) === 'walkway' && !is(to, 'cleared', 'yes'))
        return {
          message: `A broom and some wrap lie on the ${world.thing(to).name}. You could trip over them. Clear it first.`,
          unsafe: true,
        }
    }
    if (to && moves && kindOf(to) === 'loading-dock') return dockRule(to, kind)
    if (kind === 'dock-plate' && action === 'pick-up' && at && kindOn(at, 'pallet-jack'))
      return 'The jack is still in the trailer. Bring it out first.'
    if (kind === 'loading-dock' && action === 'set') {
      const plate = kindOn(target, 'dock-plate')
      if (property === 'door' && value === 'open' && world.thing(target).values?.['no-trailer'])
        return {
          message: 'No trailer is there. An open door would be a hole in the wall.',
          unsafe: true,
        }
      if (property === 'door' && value === 'closed' && plate)
        return `The ${plate.name} lies in the way. Take it away first.`
      if (property === 'blocks' && value === 'set' && world.thing(target).values?.['no-trailer'])
        return 'No trailer is there, so there are no wheels to block.'
      if (property === 'blocks' && value === 'away' && (plate || is(target, 'door', 'open')))
        return {
          message: `The blocks go last. First ${plate ? `take the ${plate.name} away, and then ` : ''}close the door.`,
          unsafe: true,
        }
    }
    return null
  })

  world.addEffect(({ action, target, with: tool, to }) => {
    const kind = kindOf(target)
    if (action === 'use' && kind === 'pallet' && kindOf(tool) === 'pallet-jack') {
      from.set(target, under(target))
      world.carryAlong(target, tool!)
      return {
        isInstead: true,
        message: `The forks are under the ${world.thing(target).name}. It still stands on the floor.`,
      }
    }
    if (kind !== 'pallet-jack') return undefined
    const load = kindOn(target, 'pallet')
    if (!load || !is(target, 'forks', 'down')) return undefined
    // The jack rolls out from under it, or was never lifted.
    if (action === 'pick-up') {
      world.carryAlong(load.id, stoodOn.get(target) ?? null)
      return { message: `The ${load.name} stays where it is.` }
    }
    if (action === 'place' && !to) {
      world.carryAlong(load.id, from.get(load.id) ?? null)
      return { message: `The ${load.name} stays where it was.` }
    }
    return undefined
  })
  world.addEffect(() => void remember())

  const update: Record<string, (model: Model) => void> = {
    pallet({ id, show, say }) {
      const count = onIt(id).length
      show({ weight: weightOf(id), cartons: count })
      if (!count) world.setValue(id, 'wrapped', 'no')
      say(
        count
          ? `${count === 1 ? 'one carton stands' : `${count} cartons stand`} on it, ${is(id, 'wrapped', 'yes') ? 'held by the wrap' : 'with no wrap around'}. With its load, it weighs ${pounds(weightOf(id))}`
          : 'it is empty',
      )
    },
    'pallet-jack'({ id, say }) {
      const load = kindOn(id, 'pallet')
      const up = is(id, 'forks', 'up')
      say(
        load
          ? up
            ? `the ${load.name} is off the floor, on the raised forks`
            : `its forks are under the ${load.name}, which stands on the floor`
          : `its forks are ${up ? 'up' : 'down'}, with nothing on them`,
      )
    },
    walkway({ id, show, say }) {
      show({ arrived: arrivals(id) })
      say(
        is(id, 'cleared', 'yes')
          ? 'the way is free from end to end'
          : 'a broom and a strip of wrap lie across it, where someone could trip',
      )
    },
    'loading-dock'({ id, show, say }) {
      const [plate, barrier] = [kindOn(id, 'dock-plate'), kindOn(id, 'barrier')]
      const [open, set] = [is(id, 'door', 'open'), is(id, 'blocks', 'set')]
      const isThere = !world.thing(id).values?.['no-trailer']
      show({
        ready: isThere && open && set && plate !== undefined && !barrier,
        'closed-off': !open || barrier !== undefined,
        'can-leave': isThere && !open && !set,
        arrived: arrivals(id),
      })
      say(
        [
          `the door is ${open ? 'open' : 'closed'}`,
          ...(isThere
            ? [
                set ? 'blocks at the wheels hold the trailer' : 'nothing holds the wheels of the trailer',
                plate ? 'the plate lies over the gap' : 'nothing covers the gap',
              ]
            : []),
          ...(barrier ? ['a barrier stands in front of it'] : []),
        ].join(', '),
      )
    },
    'pallet-rack'({ id, show, say }) {
      const loads = LEVELS.map((kind) => all(kind).reduce((sum, one) => sum + weightOf(one.id), 0))
      const most = Math.max(...loads)
      const heaviest = LEVELS.filter((_, i) => loads[i] === most)
      const [where] = heaviest.length > 1 ? ['even'] : heaviest.map((kind) => kind.replace('rack-', ''))
      const barrier = kindOn(id, 'barrier')
      show({
        'most-weight': most ? where! : 'nowhere',
        'over-limit': all('rack-bottom')
          .concat(all('rack-middle'), all('rack-top'))
          .some((one) => weightOf(one.id) > Number(world.value(one.id, 'limit'))),
        'closed-off': barrier !== undefined,
      })
      say(
        [
          !most
            ? 'nothing stands on it'
            : where === 'even'
              ? 'no single level carries the most weight'
              : `most of the weight is on the ${where} level`,
          ...(barrier ? ['a barrier stands in front of it'] : []),
        ].join(', and '),
      )
    },
  }
  for (const kind of LEVELS)
    update[kind] = ({ id, read, show, say }) => {
      const load = weightOf(id)
      show({ load, 'over-limit': load > read('limit'), arrived: arrivals(id) })
      say(
        load
          ? `it carries ${pounds(load)}${load > read('limit') ? `, more than the ${pounds(read('limit'))} on its load sign` : ''}`
          : 'it is empty',
      )
    }
  runModels(
    world,
    Object.fromEntries(Object.keys(update).map((id) => [id, WAREHOUSE[id as keyof typeof WAREHOUSE]])),
    (model) => update[model.equipment]!(model),
  )
}
