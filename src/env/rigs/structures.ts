import type { Equipment, Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { choice, number, runModels, useTools } from '../lab/model-table'
import { asText, logRigs, rounded, rounding, TO_LOG } from './logger'

// Trusses with a load on one joint, and a wall that holds back soil. No three.js here.

// --- Trusses ---

type Point = readonly [x: number, y: number]
interface Truss {
  name: string
  /** A and B are the supports. The height is 1 here and follows the setting. */
  joints: Record<string, Point>
  members: string[]
}
/** From one support to the other, in centimeters */
export const TRUSS_SPAN = 120
export const TRUSSES = {
  triangle: {
    name: 'triangle',
    joints: { a: [0, 0], b: [1, 0], c: [0.5, 1] },
    members: ['ab', 'ac', 'bc'],
  },
  'roof-truss': {
    name: 'roof truss',
    joints: { a: [0, 0], b: [1, 0], c: [0.5, 1], d: [0.5, 0] },
    members: ['ac', 'ad', 'bc', 'bd', 'cd'],
  },
  'bridge-truss': {
    name: 'bridge truss',
    joints: { a: [0, 0], b: [1, 0], c: [0.25, 1], d: [0.5, 0], e: [0.75, 1] },
    members: ['ac', 'ad', 'bd', 'be', 'cd', 'ce', 'de'],
  },
} satisfies Record<string, Truss>
export type TrussKind = keyof typeof TRUSSES
const MEMBERS = [...new Set(Object.values(TRUSSES).flatMap(({ members }) => members))].sort()

/** Solves equations that have one answer. The last column of each row is what it adds up to. */
export function solve(rows: number[][]): number[] {
  const size = rows.length
  for (let i = 0; i < size; i++) {
    let best = i
    for (let j = i + 1; j < size; j++) if (Math.abs(rows[j]![i]!) > Math.abs(rows[best]![i]!)) best = j
    ;[rows[i], rows[best]] = [rows[best]!, rows[i]!]
    for (let j = 0; j < size; j++) {
      if (j === i) continue
      const times = rows[j]![i]! / rows[i]![i]!
      for (let k = i; k <= size; k++) rows[j]![k]! -= times * rows[i]![k]!
    }
  }
  return rows.map((row, i) => row[size]! / row[i]!)
}

/**
 * The force in each member in newtons, pulled ones positive, and how hard the supports push up. Every joint is a
 * pin, so all forces on it have to add up to nothing. Height in centimeters.
 */
export function trussForces(kind: TrussKind, height: number, joint: string, load: number) {
  const { joints, members }: Truss = TRUSSES[kind]
  const names = Object.keys(joints)
  // The members, then A sideways, A up and B up
  const unknowns = members.length + 3
  const at = (name: string): Point => [joints[name]![0] * TRUSS_SPAN, joints[name]![1] * height]
  const rows = names.flatMap((name) =>
    [0, 1].map((axis) => {
      const row = Array<number>(unknowns + 1).fill(0)
      members.forEach((member, i) => {
        if (!member.includes(name)) return
        const other = member.replace(name, '')
        const way = [0, 1].map((n) => at(other)[n]! - at(name)[n]!)
        row[i] = way[axis]! / Math.hypot(...way)
      })
      if (name === 'a') row[members.length + axis] = 1
      if (name === 'b' && axis === 1) row[members.length + 2] = 1
      if (name === joint && axis === 1) row[unknowns] = load
      return row
    }),
  )
  const answers = solve(rows)
  return {
    members: Object.fromEntries(members.map((member, i) => [member, answers[i]!])) as Record<
      string,
      number
    >,
    supports: { a: answers[members.length + 1]!, b: answers[members.length + 2]! },
  }
}

// --- A wall that holds back soil ---

interface Soil {
  name: string
  /** In kN/m³, damp and full of water */
  weight: number
  soaked: number
  /** Friction angle in degrees */
  friction: number
  /** The pressure in kPa that the ground below the wall may carry */
  allowed: number
}
const SOILS: readonly Soil[] = [
  { name: 'sand', weight: 18, soaked: 20, friction: 34, allowed: 200 },
  { name: 'silty soil', weight: 18, soaked: 19.5, friction: 28, allowed: 120 },
]
export const backfillOf = (values: Values = {}) => SOILS[Math.round(values.soil ?? 1) === 2 ? 1 : 0]!
export const wallHeight = (values: Values = {}) => Math.min(5, Math.max(2, values.height ?? 3))
const WATER = 9.81
const CONCRETE = 24
/** In meters: the upright part, the foot, and how much of the foot is in front */
export const WALL = { stem: 0.3, foot: 0.4, toe: 0.2 }

/** One meter of the wall. Sizes in meters, the load on top in kPa, and water as its height behind the wall. */
export function wallCheck(soil: Soil, height: number, base: number, water: number, top: number) {
  const active = Math.tan(((45 - soil.friction / 2) * Math.PI) / 180) ** 2
  const [dry, light] = [height - water, soil.soaked - WATER]
  // Each push with the height above the foot at which it acts
  const pushes: [push: number, arm: number][] = [
    [(active * soil.weight * dry ** 2) / 2, water + dry / 3],
    [active * soil.weight * dry * water, water / 2],
    [(active * light * water ** 2) / 2, water / 3],
    [(WATER * water ** 2) / 2, water / 3],
    [active * top * height, height / 2],
  ]
  const sum = (list: [number, number][]) =>
    list.reduce(([all, turning], [size, arm]) => [all + size, turning + size * arm] as const, [
      0, 0,
    ] as const)
  const [push, tipping] = sum(pushes)
  const toe = WALL.toe * base
  const heel = Math.max(0, base - toe - WALL.stem)
  const inside = height - WALL.foot
  const wet = Math.max(0, water - WALL.foot)
  const [weight, holding] = sum([
    [CONCRETE * WALL.stem * inside, toe + WALL.stem / 2],
    [CONCRETE * WALL.foot * base, base / 2],
    [heel * (soil.soaked * wet + soil.weight * (inside - wet) + top), base - heel / 2],
  ])
  // Water below the foot lifts it, most at the back.
  const [lift, lifting] = [(WATER * water * base) / 2, (WATER * water * base ** 2) / 3]
  const down = weight - lift
  /** Where the ground pushes up, measured from the front edge */
  const middle = (holding - tipping - lifting) / down
  const bearing =
    middle <= 0 || down <= 0
      ? Infinity
      : middle >= base / 3
        ? (down / base) * (1 + (6 * (base / 2 - middle)) / base)
        : (2 * down) / (3 * middle)
  return {
    push,
    overturning: holding / (tipping + lifting),
    // Concrete slides on soil a little more easily than soil on soil.
    sliding: (down * Math.tan((soil.friction * Math.PI) / 180) * 0.8) / push,
    bearing,
  }
}
const HELD = {
  push: { name: 'push on each meter of the wall', unit: 'kN', digits: 1 },
  overturning: { name: 'safety against tipping', unit: '', digits: 2 },
  sliding: { name: 'safety against sliding', unit: '', digits: 2 },
  bearing: { name: 'pressure below the front edge', unit: 'kPa', digits: 0 },
  water: { name: 'water behind the wall', unit: 'm', digits: 1 },
}
/** Ground gives way at about three times the pressure that a design allows. */
const RESERVE = 3

const WAYS = {
  none: 'the wall stands',
  tips: 'the wall tips forward',
  sinks: 'the ground below the front edge gives way, and the wall leans forward',
  slides: 'the wall slides forward',
}

export const STRUCTURES = {
  'truss-rig': {
    name: 'truss rig',
    about:
      'A table with rods and pins for a model truss, 120 centimeters from support A to support B. A weight hangs from one joint, and every rod has a force gauge. The joints have letters. A rod is called by the two joints at its ends.',
    controls: [
      choice('truss', 'truss', ['triangle', 'roof truss', 'bridge truss']),
      number('height', 'height', { min: 20, max: 80, step: 5, value: 40, unit: 'cm' }),
      {
        type: 'choice',
        property: 'joint',
        name: 'loaded joint',
        options: ['c', 'd', 'e'].map((value) => ({ value, label: value.toUpperCase() })),
        value: 'c',
      },
      number('load', 'load', { min: 0, max: 500, step: 10, value: 100, unit: 'N' }),
    ],
    accepts: [{ ...TO_LOG, label: 'Read the force in each rod of the {thing} with the {tool}' }],
  },
  'soil-box': {
    name: 'soil box',
    about: (values) =>
      `A glass box with a model of a concrete wall that holds back ${backfillOf(values).name}. The real wall is ${wallHeight(values)} meters high, and the numbers on the screen are for one meter of it. A small drain runs through the foot of the wall.`,
    controls: [
      number('base', 'width of the foot', { min: 0.8, max: 4, step: 0.1, value: 1.5, unit: 'm' }),
      number('top-load', 'load on top of the soil', { min: 0, max: 30, step: 5, value: 0, unit: 'kPa' }),
    ],
    accepts: [
      TO_LOG,
      { with: 'drain-rod', action: 'use', label: 'Push the {tool} through the drain of the {thing}' },
    ],
  },
  'drain-rod': {
    name: 'drain rod',
    about: 'A long flexible rod with a brush at its end. It clears a drain.',
    movable: true,
  },
} satisfies Record<string, Equipment>

export function simulateStructures(world: World): void {
  const kindOf = (id: string) => String(world.value(id, 'truss')) as TrussKind
  // A triangle has only one joint to load.
  world.addGuard(({ action, target, property, value }) => {
    if (action !== 'set' || world.thing(target).equipment !== 'truss-rig') return null
    const has = (kind: TrussKind, joint: unknown) => Object.hasOwn(TRUSSES[kind].joints, String(joint))
    if (property === 'joint' && !has(kindOf(target), value))
      return `The ${TRUSSES[kindOf(target)].name} has no joint ${String(value).toUpperCase()}.`
    if (property === 'truss' && !has(value as TrussKind, world.value(target, 'joint')))
      return `The ${TRUSSES[value as TrussKind].name} has no joint ${String(world.value(target, 'joint')).toUpperCase()}. Hang the load from C first.`
    return null
  })
  /** The soil boxes whose drain works */
  const clear = new Set(
    world.things.flatMap(({ id, equipment, values }) =>
      equipment === 'soil-box' && !values?.['blocked-drain'] ? [id] : [],
    ),
  )
  const newton = { unit: 'N', digits: 1, name: '' }
  useTools(world, {
    'data-logger > truss-rig': {
      try({ id, read, show }) {
        const kind = kindOf(id)
        const joint = String(world.value(id, 'joint'))
        const { members, supports } = trussForces(kind, read('height'), joint, read('load'))
        const forces = Object.entries(members).map(([name, force]) => [name, rounded(force, 1)] as const)
        const ups = Object.entries(supports).map(
          ([name, up]) => [`support-${name}`, rounded(up, 1)] as const,
        )
        show(Object.fromEntries([...forces, ...ups]))
        const told = forces.map(
          ([name, force]) =>
            `${name.toUpperCase()} ${force ? `is ${force > 0 ? 'pulled' : 'pushed together'} with ${asText(newton, Math.abs(force))}` : 'carries nothing'}`,
        )
        return {
          message: `${told.join('. ')}. The supports push up with ${ups.map(([name, up]) => `${asText(newton, up)} at ${name.at(-1)!.toUpperCase()}`).join(' and ')}.`,
          readings: [
            ...forces.map(([property, value]) => ({
              property,
              value,
              text: `${property.toUpperCase()} ${asText(newton, value)}`,
            })),
            ...ups.map(([property, value]) => ({
              property,
              value,
              text: `support ${property.at(-1)!.toUpperCase()} ${asText(newton, value)}`,
            })),
          ],
          setup: `${TRUSSES[kind].name}, ${read('height')} cm high, ${read('load')} N at ${joint.toUpperCase()}`,
        }
      },
    },
    'drain-rod > soil-box': {
      refuse: ({ id }) =>
        clear.has(id) ? 'Water already runs out of the drain, so nothing blocks it.' : undefined,
      try({ id }) {
        clear.add(id)
        return {
          message: 'Mud and roots come out of the drain, and then the water that stood behind the wall.',
        }
      },
    },
  })
  logRigs(world, {
    'soil-box': {
      channels: HELD,
      setup: (rig) => `foot ${rig.read('base')} m, ${rig.read('top-load')} kPa on top`,
    },
  })
  const held = rounding(HELD)
  const last = new Map<string, string>()
  runModels(world, STRUCTURES, ({ id, equipment, read, show, say }) => {
    if (equipment === 'truss-rig') {
      const joint = String(world.value(id, 'joint'))
      const now = [kindOf(id), read('height'), joint, read('load')].join()
      // The gauges are read for one setting.
      if (last.get(id) !== now)
        for (const name of [...MEMBERS, 'support-a', 'support-b']) show({ [name]: 'none' })
      last.set(id, now)
      const isRead = world.value(id, 'ac') !== 'none'
      say(
        `a load of ${read('load')} N hangs from joint ${joint.toUpperCase()}${isRead ? ', and the gauges are read' : ''}`,
      )
    }
    if (equipment === 'soil-box') {
      const { values } = world.thing(id)
      const [soil, height] = [backfillOf(values), wallHeight(values)]
      const water = clear.has(id) ? 0 : 0.8 * height
      const found = wallCheck(soil, height, read('base'), water, read('top-load'))
      const moves =
        found.overturning < 1 || found.bearing === Infinity
          ? 'tips'
          : found.bearing > RESERVE * soil.allowed
            ? 'sinks'
            : found.sliding < 1
              ? 'slides'
              : 'none'
      const shown = held({ ...found, bearing: Number.isFinite(found.bearing) ? found.bearing : 0, water })
      show({ ...shown, allowed: soil.allowed, moves, stands: moves === 'none', drains: clear.has(id) })
      if (!Number.isFinite(found.bearing)) show({ bearing: 'none' })
      const wet = clear.has(id)
        ? ''
        : `. No water comes out of the drain, and it stands ${asText(HELD.water, shown.water)} high behind the wall`
      say(
        `${WAYS[moves]}. The soil${clear.has(id) ? ' pushes' : ' and the water push'} it with ${asText(HELD.push, shown.push)} on each meter. The safety against tipping is ${asText(HELD.overturning, shown.overturning)} and against sliding ${asText(HELD.sliding, shown.sliding)}${Number.isFinite(found.bearing) ? `, and the ground below the front edge carries ${asText(HELD.bearing, shown.bearing)}` : ''}. The foot is ${read('base')} m wide${wet}`,
      )
    }
  })
}
