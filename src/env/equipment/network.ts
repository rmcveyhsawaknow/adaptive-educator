import type { World } from '../interaction/world'
import { choice, runModels } from '../lab/model-table'
import { number, tidyList } from './numbers'
import type { Catalog, Values } from './outfit'

// A message on its way through a small network. No three.js here. `board-models.ts` draws it.

export interface Device {
  name: string
  /** On the board, from the middle, in shares of its width and height. */
  at: readonly [x: number, y: number]
  kind: 'end' | 'router' | 'server'
}
export const DEVICES = {
  phone: { name: 'phone', at: [-0.42, 0.25], kind: 'end' },
  laptop: { name: 'laptop', at: [-0.42, -0.25], kind: 'end' },
  home: { name: 'home router', at: [-0.24, 0], kind: 'router' },
  north: { name: 'north router', at: [-0.04, 0.3], kind: 'router' },
  south: { name: 'south router', at: [-0.04, -0.3], kind: 'router' },
  east: { name: 'east router', at: [0.2, 0], kind: 'router' },
  library: { name: 'library server', at: [0.42, 0.25], kind: 'server' },
  shop: { name: 'shop server', at: [0.42, -0.25], kind: 'server' },
} as const satisfies Record<string, Device>
export type DeviceId = keyof typeof DEVICES

/** Milliseconds from one end to the other. `cable` is set when the learner can cut it. */
export const LINKS: readonly { ends: readonly [DeviceId, DeviceId]; time: number; cable?: string }[] = [
  { ends: ['phone', 'home'], time: 4 },
  { ends: ['laptop', 'home'], time: 2 },
  { ends: ['home', 'north'], time: 10, cable: 'home-north' },
  { ends: ['home', 'south'], time: 14, cable: 'home-south' },
  { ends: ['north', 'south'], time: 5, cable: 'north-south' },
  { ends: ['north', 'east'], time: 12, cable: 'north-east' },
  { ends: ['south', 'east'], time: 11, cable: 'south-east' },
  { ends: ['east', 'library'], time: 6 },
  { ends: ['east', 'shop'], time: 8 },
]
/** As many cables as the longest way has. */
const MOST_HOPS = 5

/** `values` can give a cable another time, such as `time-home-north`. */
const timeOf = (cable: string | undefined, usual: number, values: Values = {}) =>
  Math.max(1, (cable && values[`time-${cable}`]) || usual)

/** The quickest way that is left, or undefined. */
export function route(
  from: DeviceId,
  to: DeviceId,
  works: (cable: string) => boolean,
  values?: Values,
): { path: DeviceId[]; time: number } | undefined {
  const best = new Map<DeviceId, { path: DeviceId[]; time: number }>([[from, { path: [from], time: 0 }]])
  const done = new Set<DeviceId>()
  for (;;) {
    const next = [...best].filter(([id]) => !done.has(id)).sort(([, a], [, b]) => a.time - b.time)[0]
    if (!next) return undefined
    const [here, way] = next
    if (here === to) return way
    done.add(here)
    // Only routers pass a message on.
    if (here !== from && DEVICES[here].kind !== 'router') continue
    for (const { ends, time, cable } of LINKS) {
      if (!ends.includes(here) || (cable && !works(cable))) continue
      const there = ends[0] === here ? ends[1] : ends[0]
      const total = way.time + timeOf(cable, time, values)
      if (total < (best.get(there)?.time ?? Infinity))
        best.set(there, { path: [...way.path, there], time: total })
    }
  }
}

export const NETWORK = {
  'network-board': {
    name: 'network board',
    about: (values) =>
      `A small network with a phone and a laptop at home, four routers and two servers. The home router is joined to the north and the south router, and so is the east router, which leads to both servers. The north and the south router are joined too. Times: ${LINKS.map(({ ends: [a, b], time, cable }) => `${DEVICES[a].name} to ${DEVICES[b].name} ${timeOf(cable, time, values)}`).join(', ')} milliseconds. A message takes the quickest way.`,
    controls: [
      choice('from', 'sender', ['phone', 'laptop']),
      choice('to', 'receiver', ['library', 'shop']),
      choice('lock', 'message', ['open', 'locked']),
      number('hop', 'cables the message has passed', { min: 0, max: MOST_HOPS, value: 0 }),
      ...LINKS.flatMap(({ cable, ends: [a, b] }) =>
        cable
          ? [choice(cable, `cable from the ${DEVICES[a].name} to the ${DEVICES[b].name}`, ['whole', 'cut'])]
          : [],
      ),
    ],
  },
} satisfies Catalog

export const simulateNetwork = (world: World): void =>
  runModels(world, NETWORK, ({ id, read, show, say }) => {
    const chosen = (property: string) => String(world.value(id, property))
    const [from, to] = [chosen('from') as DeviceId, chosen('to') as DeviceId]
    const way = route(from, to, (cable) => chosen(cable) !== 'cut', world.thing(id).values)
    const locked = chosen('lock') === 'locked'
    const text = `the message is ${locked ? 'locked' : 'open'}`
    const path = way?.path.join('-') ?? 'none'
    const before = world.value(id, 'path')
    // Another way starts at the sender again.
    if (before !== undefined && before !== path) show({ hop: 0 })
    if (!way) {
      show({ hop: 0, path: 'none', at: from, time: 'none', cables: 'none', arrives: false, 'can-read': 0 })
      return say(
        `${text}, no way leads to the ${DEVICES[to].name}, and the message stays on the ${DEVICES[from].name}`,
      )
    }
    const hops = way.path.length - 1
    const now = Math.min(read('hop'), hops)
    const here = way.path[now]!
    const passed = way.path.slice(1, now + 1).filter((device) => DEVICES[device].kind === 'router')
    show({
      // No further than the end
      hop: now,
      path,
      at: here,
      time: way.time,
      cables: hops,
      arrives: now === hops,
      // The routers it has come to so far
      'can-read': locked ? 0 : passed.length,
    })
    const readers = passed.length
      ? `, ${tidyList(passed.map((device) => `the ${DEVICES[device].name}`))} could read ${locked ? 'only who it is for' : 'all of it'}`
      : ''
    say(
      `${text}, it is on the ${DEVICES[here].name}${now === hops ? ', where it was going' : `, and goes to the ${DEVICES[way.path[now + 1]!].name} next`}${readers}`,
    )
  })
