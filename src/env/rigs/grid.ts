import type { Equipment, Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { choice, number, runModels } from '../lab/model-table'
import { asText, logRigs, rounding, TO_LOG, within } from './logger'

// A small power grid for one hour, and a region planned for a whole year. No three.js here.
// Sources of the numbers: docs/environments/grid-control.md.

/** What people and firms use in each hour from midnight on, as a share of the highest hour */
export const DAY = [
  0.56, 0.53, 0.51, 0.5, 0.51, 0.56, 0.66, 0.76, 0.8, 0.81, 0.82, 0.83, 0.83, 0.83, 0.84, 0.86, 0.9, 0.96,
  1, 0.98, 0.92, 0.82, 0.71, 0.62,
]
/** What a wind farm gives in each hour, as a share of its size: 40% over the day */
const WIND = [
  0.5, 0.55, 0.55, 0.5, 0.5, 0.45, 0.4, 0.35, 0.3, 0.3, 0.3, 0.35, 0.35, 0.4, 0.4, 0.4, 0.35, 0.3, 0.3,
  0.35, 0.4, 0.45, 0.5, 0.5,
]
/** What a sun farm gives: nothing before 6 and after 18 o'clock, and 23% over the day */
const sunAt = (hour: number) =>
  hour <= 6 || hour >= 18 ? 0 : 0.8 * Math.sin((Math.PI * (hour - 6)) / 12) ** 1.2

/** Running costs in $ and CO₂ in t, both for each MWh */
const COAL = { cost: 30, carbon: 1.05 }
const GAS = { cost: 41, carbon: 0.435 }

const tens = (value: number) => Math.round(value / 10) * 10
const clock = (hour: number) => `${String(hour).padStart(2, '0')}:00`

// --- The grid board ---

export type Area = 'north' | 'city' | 'south'
export const LINES = {
  'north-city': { name: 'north line', from: 'north', to: 'city', limit: 'north-line', usual: 300 },
  'south-city': { name: 'south line', from: 'south', to: 'city', limit: 'south-line', usual: 400 },
  'north-south': { name: 'cross line', from: 'north', to: 'south', limit: 'cross-line', usual: 200 },
} as const satisfies Record<string, { name: string; from: Area; to: Area; limit: string; usual: number }>
export type LineId = keyof typeof LINES
const LINE_IDS = Object.keys(LINES) as LineId[]
/** Where the power is used */
const USE: Record<Area, number> = { north: 0.1, city: 0.7, south: 0.2 }
/** How much the grid is short of when it runs 1 Hz slow, in MW. Turbines and motors together. */
const STIFF = 400
/** Below this, whole districts are cut off by themselves, in steps of a tenth. */
const LOWEST = 59.3
const HIGHEST = 60.7

/** The power on each line in MW, along its direction. All three are alike, so power takes both ways. */
export function flows(north: number, south: number, out?: LineId): Record<LineId, number> {
  // The city takes what the two others have to spare.
  if (out === 'north-city') return { 'north-city': 0, 'south-city': north + south, 'north-south': north }
  if (out === 'south-city') return { 'north-city': north + south, 'south-city': 0, 'north-south': -south }
  if (out === 'north-south') return { 'north-city': north, 'south-city': south, 'north-south': 0 }
  return {
    'north-city': (2 * north + south) / 3,
    'south-city': (north + 2 * south) / 3,
    'north-south': (north - south) / 3,
  }
}

export interface Hour {
  hour: number
  hydro: number
  steam: number
  gas: number
  battery: number
  out?: LineId
}
export const sizesOf = (values: Values = {}) => ({
  peak: tens(within(values.peak, 1000, 300, 1300)),
  sun: tens(within(values['sun-farm'], 300, 0, 800)),
  wind: tens(within(values['wind-farm'], 200, 0, 800)),
  limits: Object.fromEntries(
    LINE_IDS.map((id) => [id, within(values[LINES[id].limit], LINES[id].usual, 50, 1000)]),
  ) as Record<LineId, number>,
})
export function balance({ hour, hydro, steam, gas, battery, out }: Hour, values?: Values) {
  const { peak, sun, wind, limits } = sizesOf(values)
  const [demand, fromSun, fromWind] = [
    tens(peak * DAY[hour]!),
    tens(sun * sunAt(hour)),
    tens(wind * WIND[hour]!),
  ]
  const supply = hydro + steam + gas + battery + fromSun + fromWind
  const isDark = supply <= 0
  let cut = 0
  // Each step cuts off a tenth of the demand, until the plants can hold what is left.
  while (!isDark && cut < 0.95 && (supply - demand * (1 - cut)) / STIFF < LOWEST - 60 - 1e-9) cut += 0.1
  const served = isDark ? 0 : demand * (1 - cut)
  // Turbines and motors in every area make up for what is too much or missing, each with its share.
  const north = isDark ? 0 : hydro + fromWind - supply * USE.north
  const south = isDark ? 0 : steam + fromSun - supply * USE.south
  const loadOf = (id: LineId, away?: LineId) => (100 * Math.abs(flows(north, south, away)[id])) / limits[id]
  const loadings = Object.fromEntries(LINE_IDS.map((id) => [id, loadOf(id, out)])) as Record<LineId, number>
  return {
    demand,
    'sun-power': fromSun,
    'wind-power': fromWind,
    supply,
    imbalance: supply - demand,
    frequency: isDark ? undefined : 60 + (supply - served) / STIFF,
    'cut-off': demand - served,
    flow: flows(north, south, out),
    loadings,
    'highest-loading': Math.max(...LINE_IDS.map((id) => loadings[id])),
    /** The worst case when one more line fails. With one line out already, the next one would cut an area off. */
    'if-one-fails': out
      ? undefined
      : Math.max(...LINE_IDS.flatMap((away) => LINE_IDS.map((id) => loadOf(id, away)))),
    cost: steam * COAL.cost + gas * GAS.cost,
    carbon: steam * COAL.carbon + gas * GAS.carbon,
  }
}
const BALANCED = {
  demand: { name: 'demand', unit: 'MW', digits: 0 },
  supply: { name: 'supply', unit: 'MW', digits: 0 },
  frequency: { name: 'frequency', unit: 'Hz', digits: 3 },
  'highest-loading': { name: 'fullest line', unit: '%', digits: 0 },
  'if-one-fails': { name: 'fullest line if one fails', unit: '%', digits: 0 },
  cost: { name: 'fuel cost', unit: '$ an hour', digits: 0 },
  carbon: { name: 'CO₂', unit: 't an hour', digits: 0 },
}

export const hourOf = (world: World, id: string): Hour => {
  const read = (property: string) => Number(world.value(id, property))
  const out = world.value(id, 'line-out')
  return {
    hour: read('hour'),
    hydro: read('hydro'),
    steam: read('steam'),
    gas: read('gas'),
    battery: read('battery'),
    out: out === 'none' ? undefined : (out as LineId),
  }
}

// --- The region planner ---

/** What a year of a new plant costs in $: a share of its price, and its upkeep. For each MW, or MWh of battery. */
const YEARLY = { sun: 133_000, wind: 198_000, battery: 37_000 }
/** Plants that are already there, in MW */
export const OLD = { hydro: 100, coal: 500, gas: 900 }
/** A battery gives back 85% of what goes in, and is emptied in 4 hours at full power. */
const BATTERY = { keeps: 0.85, hours: 4 }
export const POLICIES = ['no policy', 'carbon price', 'emission limit', 'support for sun and wind']

export interface Plan {
  sun: number
  wind: number
  battery: number
  policy: string
  /** $ for each t of CO₂ */
  'carbon-price': number
  /** Thousand t a year */
  limit: number
  /** $ for each MWh from sun and wind that is used */
  support: number
}
export interface PlannedHour {
  demand: number
  hydro: number
  sun: number
  wind: number
  /** Above zero when the battery gives, below when it takes */
  battery: number
  coal: number
  gas: number
}
export const pricesOf = (values: Values = {}) => ({
  coal: within(values['coal-cost'], COAL.cost, 5, 200),
  gas: within(values['gas-cost'], GAS.cost, 5, 200),
  harm: within(values['harm-per-ton'], 0, 0, 1000),
  peak: within(values.peak, 1000, 300, 1300),
})
export function planYear(plan: Plan, values?: Values) {
  const prices = pricesOf(values)
  const demand = DAY.map((share) => share * prices.peak)
  const clean = demand.map((_, hour) => ({ sun: plan.sun * sunAt(hour), wind: plan.wind * WIND[hour]! }))
  /** What is left for the battery and the old plants. Below zero, there is too much. */
  const left = demand.map((use, hour) => use - OLD.hydro - clean[hour]!.sun - clean[hour]!.wind)
  const power = plan.battery / BATTERY.hours
  // The battery takes what is too much, and gives it back where most is missing. It takes no more than it can give.
  const wanted = left.reduce((sum, need) => sum + Math.min(power, Math.max(0, need)), 0)
  const room = Math.min(plan.battery, wanted) / BATTERY.keeps
  let stored = 0
  const battery = left.map((need) => {
    const taken = need < 0 ? Math.min(-need, power, room - stored) : 0
    stored += taken
    return -taken
  })
  const gives = stored * BATTERY.keeps
  if (gives > 0) {
    const cutTo = (level: number) =>
      left.map((need) => Math.min(power, Math.max(0, need - Math.max(0, level))))
    let [low, high] = [0, Math.max(...left)]
    for (let i = 0; i < 60; i++) {
      const middle = (low + high) / 2
      if (cutTo(middle).reduce((sum, mw) => sum + mw, 0) > gives) low = middle
      else high = middle
    }
    cutTo(high).forEach((mw, hour) => (battery[hour]! += mw))
  }
  const rest = left.map((need, hour) => Math.max(0, need - battery[hour]!))
  const total = (list: readonly number[]) => list.reduce((sum, mw) => sum + mw, 0)

  // The cheaper of the two old plants runs first. A carbon price can turn the order round.
  const charge = plan.policy === 'carbon-price' ? plan['carbon-price'] : 0
  const isCoalFirst = prices.coal + charge * COAL.carbon <= prices.gas + charge * GAS.carbon
  const [coalMost, coalLeast] = [
    rest.map((mw) => Math.min(mw, OLD.coal)),
    rest.map((mw) => Math.max(0, mw - OLD.gas)),
  ]
  const carbonOf = (coal: readonly number[]) =>
    (total(coal) * COAL.carbon + (total(rest) - total(coal)) * GAS.carbon) * 0.365
  let coal = isCoalFirst ? coalMost : coalLeast
  const isLimited = plan.policy === 'emission-limit'
  if (isLimited && carbonOf(coal) > plan.limit) {
    const [most, least] = [carbonOf(coal), carbonOf(coalLeast)]
    const share = most === least ? 1 : Math.min(1, (most - plan.limit) / (most - least))
    coal = coal.map((mw, hour) => mw + (coalLeast[hour]! - mw) * share)
  }
  const hours: PlannedHour[] = demand.map((use, hour) => ({
    demand: use,
    hydro: OLD.hydro,
    ...clean[hour]!,
    battery: battery[hour]!,
    coal: coal[hour]!,
    gas: rest[hour]! - coal[hour]!,
  }))
  const emissions = carbonOf(coal)
  const fuel = (total(coal) * prices.coal + (total(rest) - total(coal)) * prices.gas) * 365
  const built = plan.sun * YEARLY.sun + plan.wind * YEARLY.wind + plan.battery * YEARLY.battery
  const offered = total(clean.map(({ sun, wind }) => sun + wind))
  const spilled = total(left.map((need, hour) => Math.max(0, -need + battery[hour]!)))
  const [paid, given] = [
    emissions * 1000 * charge,
    plan.policy === 'support-for-sun-and-wind' ? (offered - spilled) * 365 * plan.support : 0,
  ]
  const million = 1e6
  return {
    hours,
    emissions,
    'yearly-cost': (fuel + built) / million,
    bill: (fuel + built + paid - given) / (total(demand) * 365),
    state: (paid - given) / million,
    'clean-share': 100 * (1 - total(rest) / total(demand)),
    'thrown-away': (spilled * 365) / 1000,
    harm: (emissions * 1000 * prices.harm) / million,
    'limit-met': isLimited ? emissions <= plan.limit + 1e-6 : undefined,
  }
}
const PLANNED = {
  emissions: { name: 'CO₂ in a year', unit: 'thousand t', digits: 0 },
  'yearly-cost': { name: 'cost of fuel and new plants', unit: 'million $', digits: 0 },
  bill: { name: 'paid by those who use the power', unit: '$ for each MWh', digits: 1 },
  state: { name: 'income of the state', unit: 'million $', digits: 0 },
  'clean-share': { name: 'share without CO₂', unit: '%', digits: 0 },
  'thrown-away': { name: 'sun and wind power not used', unit: 'thousand MWh', digits: 0 },
  harm: { name: 'harm to others from the CO₂', unit: 'million $', digits: 0 },
}
export const planOf = (world: World, id: string): Plan => {
  const read = (property: string) => Number(world.value(id, property))
  return {
    sun: read('sun'),
    wind: read('wind'),
    battery: read('battery'),
    policy: String(world.value(id, 'policy')),
    'carbon-price': read('carbon-price'),
    limit: read('limit'),
    support: read('support'),
  }
}

const plant = (property: string, name: string, max: number) =>
  number(property, name, { min: 0, max, step: 10, value: 0, unit: 'MW' })
export const GRID = {
  'grid-board': {
    name: 'grid board',
    about: (values) => {
      const { sun, wind, limits } = sizesOf(values)
      return `A map of a small grid on the wall. The north has a hydro plant and a wind farm of ${wind} MW, the south has a steam plant that burns coal and a sun farm of ${sun} MW, and the city has a gas plant and a battery. The city uses 70% of the power, the south 20% and the north 10%. Three lines join them: the north line to the city can carry ${limits['north-city']} MW, the south line to the city ${limits['south-city']} MW, and the cross line between north and south ${limits['north-south']} MW. You choose the hour and what each plant gives. Sun and wind give what they can.`
    },
    controls: [
      number('hour', 'time of day', { min: 0, max: 23, step: 1, value: 4, show: clock }),
      plant('hydro', 'hydro plant', 300),
      plant('steam', 'steam plant', 400),
      plant('gas', 'gas plant', 500),
      number('battery', 'battery', {
        min: -100,
        max: 100,
        step: 10,
        value: 0,
        show: (value) => (value < 0 ? `taking ${-value} MW` : value ? `giving ${value} MW` : 'resting'),
      }),
      {
        type: 'choice',
        property: 'line-out',
        name: 'line that is out of service',
        options: [
          { value: 'none', label: 'none' },
          ...LINE_IDS.map((value) => ({ value, label: LINES[value].name })),
        ],
        value: 'none',
      },
    ],
    accepts: [TO_LOG],
  },
  'region-planner': {
    name: 'region planner',
    about: (values) => {
      const { coal, gas, harm, peak } = pricesOf(values)
      return `A model of a region whose busiest hour needs ${peak} MW. It has a hydro plant of ${OLD.hydro} MW, a coal plant of ${OLD.coal} MW and a gas plant of ${OLD.gas} MW, all paid off. A MWh from coal costs $${coal} and makes 1.05 tons of CO₂, one from gas costs $${gas} and makes 0.435 tons. You choose how much sun, wind and battery to build, and a policy. Built plants are paid over 20 years or so, and the numbers are for one year.${harm ? ` Each ton of CO₂ is taken to do $${harm} of harm to others.` : ''}`
    },
    controls: [
      number('sun', 'sun farms', { min: 0, max: 2000, step: 100, value: 0, unit: 'MW' }),
      number('wind', 'wind farms', { min: 0, max: 2000, step: 100, value: 0, unit: 'MW' }),
      number('battery', 'batteries', { min: 0, max: 6000, step: 400, value: 0, unit: 'MWh' }),
      choice('policy', 'policy', POLICIES),
      number('carbon-price', 'carbon price', {
        min: 0,
        max: 200,
        step: 5,
        value: 0,
        show: (value) => `$${value} a ton`,
      }),
      number('limit', 'emission limit', {
        min: 0,
        max: 6000,
        step: 250,
        value: 6000,
        unit: 'thousand tons a year',
      }),
      number('support', 'support', {
        min: 0,
        max: 60,
        step: 5,
        value: 0,
        show: (value) => `$${value} for each MWh`,
      }),
    ],
    accepts: [TO_LOG],
  },
} satisfies Record<string, Equipment>

export function simulateGrid(world: World): void {
  logRigs(world, {
    'grid-board': {
      channels: BALANCED,
      setup(rig) {
        const { hour, hydro, steam, gas, battery, out } = hourOf(world, rig.id)
        return `${clock(hour)}, hydro ${hydro}, steam ${steam}, gas ${gas}, battery ${battery} MW${out ? `, without the ${LINES[out].name}` : ''}`
      },
    },
    'region-planner': {
      channels: PLANNED,
      setup(rig) {
        const { sun, wind, battery, policy, ...levels } = planOf(world, rig.id)
        const level =
          policy === 'carbon-price'
            ? ` of $${levels['carbon-price']}`
            : policy === 'emission-limit'
              ? ` of ${levels.limit} thousand t`
              : policy === 'no-policy'
                ? ''
                : ` of $${levels.support}`
        return `sun ${sun} MW, wind ${wind} MW, battery ${battery} MWh, ${policy.replaceAll('-', ' ')}${level}`
      },
    },
  })
  const [balanced, planned] = [rounding(BALANCED), rounding(PLANNED)]
  runModels(world, GRID, ({ id, equipment, show, say }) => {
    const { values } = world.thing(id)
    if (equipment === 'grid-board') {
      const now = hourOf(world, id)
      const found = balance(now, values)
      const { frequency, 'if-one-fails': next, ...rest } = found
      const shown = balanced({ ...rest, frequency: frequency ?? 0, 'if-one-fails': next ?? 0 })
      show({
        ...shown,
        ...(frequency === undefined && { frequency: 'none' }),
        ...(next === undefined && { 'if-one-fails': 'none' }),
        ...(frequency === undefined && { 'highest-loading': 'none', 'if-one-fails': 'none' }),
        imbalance: found.imbalance,
        'cut-off': Math.round(found['cut-off']),
        'sun-power': found['sun-power'],
        'wind-power': found['wind-power'],
        'is-overloaded': frequency === undefined ? 'none' : shown['highest-loading'] > 100,
      })
      const lines = LINE_IDS.map((line) => {
        const { name, from, to } = LINES[line]
        if (line === now.out) return `the ${name} is out of service`
        const flow = Math.round(found.flow[line])
        const way = flow === 0 ? '' : flow > 0 ? ` from ${from} to ${to}` : ` from ${to} to ${from}`
        return `the ${name} carries ${Math.abs(flow)} MW${way}, ${Math.round(found.loadings[line])}% of what it can${found.loadings[line] > 100.5 ? ' and too much' : ''}`
      })
      return say(
        [
          `at ${clock(now.hour)} the demand is ${found.demand} MW. Sun gives ${found['sun-power']} MW and wind ${found['wind-power']} MW`,
          frequency === undefined
            ? 'All plants together give no more than the battery takes, and the grid is dark'
            : `All plants together give ${found.supply} MW, and the frequency is ${asText(BALANCED.frequency, shown.frequency)}`,
          ...(found['cut-off'] > 0 && frequency !== undefined
            ? [
                `The frequency fell so far that districts with ${Math.round(found['cut-off'])} MW were cut off`,
              ]
            : []),
          ...(shown.frequency > HIGHEST
            ? ['That is so fast that plants begin to switch themselves off']
            : []),
          ...(frequency === undefined ? [] : lines).map(
            (words) => words[0]!.toUpperCase() + words.slice(1),
          ),
          ...(frequency === undefined
            ? []
            : next === undefined
              ? ['If one more line fails, an area is cut off']
              : [
                  `If any one line failed, the fullest of the others would be at ${shown['if-one-fails']}%`,
                ]),
          `The fuel costs $${shown.cost} an hour and makes ${shown.carbon} t of CO₂`,
        ].join('. '),
      )
    }
    const plan = planOf(world, id)
    const { hours, 'limit-met': isMet, ...found } = planYear(plan, values)
    const shown = planned(found)
    const { harm } = pricesOf(values)
    const sum = (what: (hour: PlannedHour) => number) => hours.reduce((all, hour) => all + what(hour), 0)
    const shares = (['hydro', 'sun', 'wind', 'coal', 'gas'] as const).map(
      (from) => `${from} ${Math.round((100 * sum((hour) => hour[from])) / sum((hour) => hour.demand))}%`,
    )
    show({
      ...shown,
      harm: harm ? shown.harm : 'none',
      'limit-met': isMet ?? 'none',
      'coal-power': Math.round(sum(({ coal }) => coal) / 24),
      'gas-power': Math.round(sum(({ gas }) => gas) / 24),
    })
    say(
      [
        `compared with what is used, the plants make: ${shares.join(', ')}`,
        `${asText(PLANNED['clean-share'], shown['clean-share'])} of the power comes without CO₂, and the rest makes ${asText(PLANNED.emissions, shown.emissions)} of it in a year`,
        `Fuel and new plants cost ${asText(PLANNED['yearly-cost'], shown['yearly-cost'])} a year`,
        `Those who use the power pay $${shown.bill} for each MWh`,
        shown.state
          ? `The state ${shown.state > 0 ? 'takes in' : 'pays'} ${Math.abs(shown.state)} million $`
          : 'The state neither pays nor earns',
        ...(shown['thrown-away']
          ? [`${asText(PLANNED['thrown-away'], shown['thrown-away'])} of sun and wind power find no use`]
          : []),
        ...(harm ? [`The harm to others is ${asText(PLANNED.harm, shown.harm)}`] : []),
        ...(isMet === false
          ? ['These plants cannot keep the limit, even with as little coal as they can']
          : []),
      ].join('. '),
    )
  })
}
