import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import { balance, flows, planYear, POLICIES, type Plan } from '../../src/env/rigs/grid'
import { protect, waits } from '../../src/env/rigs/protection'
import { createWorld } from '../../src/env/rooms/grid-control.world'

const DARK = { hour: 4, hydro: 0, steam: 0, gas: 0, battery: 0 }

describe('the grid board', () => {
  it('runs at 60 Hz only when supply and demand agree', () => {
    // At 4 o'clock 510 MW are used, and the wind gives 100 MW.
    const night = { ...DARK, hydro: 100, steam: 310 }
    expect(balance(night)).toMatchObject({ demand: 510, 'wind-power': 100, frequency: 60, 'cut-off': 0 })
    expect(balance({ ...night, steam: 350 }).frequency).toBeCloseTo(60.1, 9)
    expect(balance({ ...night, battery: -100 }).frequency).toBeCloseTo(59.75, 9)
  })

  it('cuts off districts before the frequency falls too far', () => {
    const short = balance({ ...DARK, hour: 18, hydro: 100, steam: 200, gas: 100 })
    // 540 MW are missing. Three tenths go, and 240 MW are left to the turbines.
    expect(short['cut-off']).toBeCloseTo(300, 6)
    expect(short.frequency).toBeCloseTo(59.4, 9)
    expect(balance(DARK, { 'wind-farm': 0 })).toMatchObject({ frequency: undefined, supply: 0 })
  })

  it('shares the power between both ways round', () => {
    expect(flows(300, 0)).toEqual({ 'north-city': 200, 'south-city': 100, 'north-south': 100 })
    expect(flows(300, 0, 'north-city')).toEqual({ 'north-city': 0, 'south-city': 300, 'north-south': 300 })
    // What arrives in the city is the same with any line out.
    for (const out of [undefined, 'north-city', 'south-city', 'north-south'] as const) {
      const flow = flows(180, 70, out)
      expect(flow['north-city'] + flow['south-city']).toBeCloseTo(250, 9)
      expect(flow['north-city'] + flow['north-south']).toBeCloseTo(180, 9)
    }
  })

  it('never makes an area export what it does not have', () => {
    // Only the wind in the north blows. The south and the city both take from it.
    const { flow } = balance(DARK)
    expect(flow['north-city']).toBeGreaterThan(0)
    expect(flow['north-city'] + flow['south-city']).toBeCloseTo(70, 9)
    expect(flow['north-city'] + flow['north-south']).toBeCloseTo(90, 9)
  })

  it('finds the worst case when one line fails', () => {
    const full = balance({ hour: 18, hydro: 300, steam: 400, gas: 240, battery: 0 })
    expect(full['highest-loading']).toBeLessThan(100)
    expect(full['if-one-fails']).toBeGreaterThan(100)
    expect(balance({ hour: 18, hydro: 240, steam: 300, gas: 400, battery: 0 })['if-one-fails']).toBeCloseTo(
      100,
      6,
    )
  })
})

describe('the region planner', () => {
  const plain: Plan = {
    ...{ sun: 0, wind: 0, battery: 0, policy: 'no-policy' },
    ...{ 'carbon-price': 0, limit: 6000, support: 0 },
  }
  const total = (plan: Plan, what: 'coal' | 'gas' | 'demand' | 'sun' | 'wind' | 'hydro' | 'battery') =>
    planYear(plan).hours.reduce((sum, hour) => sum + hour[what], 0)

  it('changes from coal to gas when the carbon price makes up for the cheaper coal', () => {
    // 11 $ of difference, and 0.615 t less for each MWh: 17.9 $ a ton
    const at = (price: number) => ({ ...plain, policy: 'carbon-price', 'carbon-price': price })
    expect(planYear(at(15)).emissions).toBeCloseTo(planYear(plain).emissions, 6)
    expect(planYear(at(20)).emissions).toBeLessThan(0.5 * planYear(plain).emissions)
    // Who uses the power pays the charge, and the state takes it in.
    const { bill, state, 'yearly-cost': cost } = planYear(at(15))
    expect((bill * total(plain, 'demand') * 365) / 1e6).toBeCloseTo(cost + state, 6)
  })

  it('keeps a limit without a charge, as far as gas can', () => {
    const limited = planYear({ ...plain, policy: 'emission-limit', limit: 4000 })
    expect(limited).toMatchObject({ 'limit-met': true, state: 0 })
    expect(limited.emissions).toBeCloseTo(4000, 6)
    expect(planYear({ ...plain, policy: 'emission-limit', limit: 1000 })['limit-met']).toBe(false)
  })

  it('stores what is too much for the evening, and loses a little', () => {
    const sunny = { ...plain, sun: 1500 }
    const stored = { ...sunny, battery: 2000 }
    expect(planYear(stored)['thrown-away']).toBeLessThan(planYear(sunny)['thrown-away'])
    const flow = planYear(stored).hours.map(({ battery }) => battery)
    const [given, taken] = [1, -1].map((sign) => flow.reduce((sum, mw) => sum + Math.max(0, sign * mw), 0))
    expect(given! / taken!).toBeCloseTo(0.85, 6)
    expect(Math.max(...flow)).toBeLessThanOrEqual(500)
    // Each hour is covered.
    for (const hour of planYear(stored).hours)
      expect(
        hour.hydro + hour.sun + hour.wind + hour.battery + hour.coal + hour.gas,
      ).toBeGreaterThanOrEqual(hour.demand - 1e-6)
  })

  it('never loses power that it does not tell of', () => {
    for (const sun of [0, 600, 2000])
      for (const wind of [0, 1700, 2000])
        for (const battery of [400, 3200, 6000]) {
          const { hours, 'thrown-away': away } = planYear({ ...plain, sun, wind, battery })
          const sum = (what: (hour: (typeof hours)[number]) => number) =>
            hours.reduce((all, hour) => all + what(hour), 0)
          const [given, taken] = [
            sum(({ battery: mw }) => Math.max(0, mw)),
            sum(({ battery: mw }) => Math.max(0, -mw)),
          ]
          expect(given).toBeCloseTo(0.85 * taken, 5)
          const made = sum((hour) => hour.hydro + hour.sun + hour.wind + hour.coal + hour.gas)
          expect(made - (taken - given)).toBeCloseTo(sum(({ demand }) => demand) + (away * 1000) / 365, 4)
        }
  })

  it('works for every plan', () => {
    for (const sun of [0, 2000])
      for (const wind of [0, 2000])
        for (const battery of [0, 6000])
          for (const policy of POLICIES) {
            const {
              hours: _,
              'limit-met': met,
              ...numbers
            } = planYear({
              ...{ sun, wind, battery, policy: policy.replaceAll(' ', '-') },
              ...{ 'carbon-price': 50, limit: 0, support: 60 },
            })
            for (const value of Object.values(numbers)) expect(Number.isFinite(value)).toBe(true)
            expect(numbers['thrown-away']).toBeGreaterThanOrEqual(0)
            expect(met === undefined).toBe(policy !== 'emission limit')
          }
  })
})

describe('the relays', () => {
  const relays = { 'setting-a': 600, 'dial-a': 0.15, 'setting-b': 300, 'dial-b': 0.1 }
  it('waits by the standard inverse curve', () => {
    expect(waits(6000, 600, 1)).toBeCloseTo(2.97, 2)
    expect(waits(1200, 600, 1)).toBeCloseTo(10.03, 2)
    expect(waits(600, 600, 1)).toBeUndefined()
  })
  it('opens only the breaker that is needed', () => {
    expect(protect({ ...relays, fault: 'far' })).toMatchObject({ aOpens: false, bOpens: true })
    expect(protect({ ...relays, fault: 'near' })).toMatchObject({ aOpens: true, bOpens: false })
    expect(protect({ ...relays, fault: 'none' })).toMatchObject({ aOpens: false, bOpens: false })
    // Too close together, and both open.
    expect(protect({ ...relays, 'dial-a': 0.05, fault: 'far' }).aOpens).toBe(true)
    // A stuck breaker leaves it to relay A.
    const stuck = protect({ ...relays, fault: 'far' }, { 'b-stuck': 1 })
    expect(stuck).toMatchObject({ aOpens: true, bOpens: false })
    expect(stuck.cleared).toBeGreaterThan(protect({ ...relays, fault: 'far' }).cleared!)
    // It shows only once relay B has called for it.
    const early = { 'setting-a': 600, 'dial-a': 0.05, 'setting-b': 300, 'dial-b': 1, fault: 'far' as const }
    expect(protect(early, { 'b-stuck': 1 })).toMatchObject({ aOpens: true, isStuck: false })
    // Relay A goes on when the customers before B alone are too much for its setting.
    const touchy = { 'setting-a': 150, 'dial-a': 1, 'setting-b': 300, 'dial-b': 0.1 }
    expect(protect({ ...touchy, fault: 'far' })).toMatchObject({ aOpens: true, bOpens: true })
    // Set below what the customers draw, it opens for nothing.
    expect(protect({ ...relays, 'setting-a': 300, fault: 'none' }).aOpens).toBe(true)
  })
})

describe('the line bay', () => {
  const set = (world: World, property: string, value: string) => {
    world.pointAt('line-bay')
    return world.perform(`choose.${property}.${value}:line-bay`)
  }
  const test = (world: World) => {
    world.pointAt('line-bay')
    return world.perform(
      world.actionsFor('line-bay').find(({ deed }) => deed.with === 'voltage-detector')!.id,
    )
  }
  it('can only be worked in the safe order, there and back', () => {
    const world = createWorld({ bay: 'substation-yard' })
    expect(set(world, 'breaker', 'open')).toMatchObject({ done: false, unsafe: true })
    for (const gear of ['hard-hat', 'face-shield', 'insulating-gloves']) {
      world.pointAt(gear)
      world.perform(`wear:${gear}`)
    }
    world.pointAt('voltage-detector')
    world.perform('pick-up:voltage-detector')
    expect(test(world).message).toContain('138 kV')
    expect(set(world, 'isolators', 'open')).toMatchObject({ done: false, unsafe: true })
    expect(set(world, 'breaker', 'open').done).toBe(true)
    expect(set(world, 'tags', 'on').done).toBe(false)
    expect(set(world, 'isolators', 'open').done).toBe(true)
    expect(set(world, 'breaker', 'closed').done).toBe(false)
    test(world)
    expect(set(world, 'ground', 'closed').done).toBe(false)
    expect(set(world, 'tags', 'on').done).toBe(true)
    // The test before the tags does not count.
    expect(set(world, 'ground', 'closed').message).toContain('Test the line')
    test(world)
    expect(set(world, 'ground', 'closed').done).toBe(true)
    expect(world.value('line-bay', 'safe-to-work')).toBe(true)
    for (const [property, value] of [
      ['breaker', 'closed'],
      ['isolators', 'closed'],
      ['tags', 'off'],
    ] as const)
      expect(set(world, property, value)).toMatchObject({ done: false, unsafe: true })
    for (const [property, value] of [
      ['ground', 'open'],
      ['tags', 'off'],
      ['isolators', 'closed'],
      ['breaker', 'closed'],
    ] as const)
      expect(set(world, property, value).done).toBe(true)
    expect(world.value('line-bay', 'line-voltage')).toBe('none')
    expect(world.value('line-bay', 'safe-to-work')).toBe(false)
  })
})
