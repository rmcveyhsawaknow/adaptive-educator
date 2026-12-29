import { globSync, readFileSync } from 'node:fs'
import { Box3 } from 'three'
import { describe, expect, it } from 'vitest'
import type { Equipment } from '../../src/env/equipment/outfit'
import type { World } from '../../src/env/interaction/world'
import * as physics from '../../src/env/lab/physics'
import { create } from '../../src/env/rooms/science-lab'
import { createWorld, LAB_EQUIPMENT } from '../../src/env/rooms/science-lab.world'

/** Does the actions one after the other, and returns what the last one said. */
function run(world: World, ...actions: string[]) {
  const outcomes = actions.map((id) => {
    const outcome = world.perform(id)
    expect(outcome.done, `${id}: ${outcome.message}`).toBe(true)
    return outcome
  })
  return outcomes.at(-1)!
}
const material = (id: string, equipment: string) => ({ id, name: id, equipment })
const texts = (world: World) => world.readings.map(({ text }) => text)

describe('the physics', () => {
  it('matches known values for motion', () => {
    expect(physics.swingTime(1)).toBeCloseTo(2.006, 3)
    expect(physics.slideTime(1, 30)).toBeCloseTo(0.639, 3)
  })

  it('follows Ohm’s law in series and in parallel', () => {
    const series = physics.solveCircuit(6, [100, 200], 'series')
    expect(series.current).toBeCloseTo(0.02)
    expect(series.parts.map(({ voltage }) => voltage)).toEqual([expect.closeTo(2), expect.closeTo(4)])
    const parallel = physics.solveCircuit(6, [100, 200], 'parallel')
    expect(parallel.current).toBeCloseTo(0.09)
    expect(parallel.parts.map(({ voltage }) => voltage)).toEqual([6, 6])
    expect(physics.solveCircuit(6, [], 'series').current).toBe(0)
  })

  it('gives the pH of vinegar, baking soda in water, and pure water', () => {
    const water = physics.pour(physics.EMPTY, 50)
    expect(physics.ph(water)).toBeCloseTo(7, 2)
    expect(physics.ph(physics.pour(physics.EMPTY, 50, { vinegar: true }))).toBeCloseTo(2.42, 1)
    expect(physics.ph(physics.addSoda(water, 4.2))).toBeCloseTo(8.3, 1)
  })

  it('loses exactly the mass of the gas that a reaction makes', () => {
    const mixture = physics.addSoda(physics.pour(physics.EMPTY, 50, { vinegar: true }), 4.2)
    // 0.0416 mol of acid is used up, and each mole gives 44.01 g of gas.
    expect(physics.gasReleased(mixture)).toBeCloseTo(1.83, 2)
    expect(physics.contentsMass(mixture)).toBeCloseTo(50 + 4.2 - 1.83, 2)
  })

  it('warms water by the heat it gets, up to boiling, and cools it to the room again', () => {
    const water = physics.pour(physics.EMPTY, 100)
    expect(physics.warm(water, 60, true)).toBeCloseTo(33.8, 1)
    expect(physics.warm(water, 3600, true)).toBe(100)
    expect(physics.warm({ ...water, temperature: 80 }, 100_000, false)).toBeCloseTo(20)
  })
})

describe('experiments', () => {
  it('finds the density of a rod from its mass and volume, and keeps each result', () => {
    const world = createWorld({ bay: 'measuring-bench' })
    expect(run(world, 'pick-up:brass-rod', 'receive:balance').message).toBe(
      'The brass rod is on the balance. The balance shows 170.0 g.',
    )
    const outcome = run(world, 'pick-up:brass-rod', 'receive:measuring-cylinder')
    expect(outcome.message).toMatch(/The water rises to 70 mL\.$/)
    expect(world.readings).toEqual([
      expect.objectContaining({ property: 'mass', of: 'brass-rod', value: 170, text: '170.0 g' }),
      expect.objectContaining({ property: 'volume', value: 70, setup: 'with the brass rod' }),
    ])
    run(world, 'pick-up:oak-rod')
    expect(world.actionsFor('measuring-cylinder').map(({ id }) => id)).not.toContain(
      'receive:measuring-cylinder',
    )
    // Taking something else puts the rod back on the bench, so the cylinder is free for the next one.
    run(world, 'pick-up:brass-rod', 'pick-up:oak-rod', 'receive:measuring-cylinder')
    expect(world.placeOf('brass-rod').at).toBe('home')
  })

  it('lets wood float, and shows the same mass again only when it is weighed again', () => {
    const world = createWorld({ bay: 'measuring-bench' })
    expect(run(world, 'pick-up:oak-rod', 'receive:measuring-cylinder').message).toMatch(
      /rises to 64 mL\. The oak rod floats\.$/,
    )
    run(world, 'pick-up:pebble', 'receive:balance', 'inspect:pebble', 'pick-up:pebble', 'receive:balance')
    expect(texts(world)).toEqual(['64 mL', '47.7 g', '47.7 g'])
    world.clearReadings()
    expect(world.readings).toEqual([])
  })

  const chemistry = (...actions: string[]) => {
    const world = createWorld({})
    run(world, 'wear:safety-goggles', 'travel:chemistry-bench', ...actions)
    return world
  }

  it('mixes an acid and a base, with foam, a color and a pH', () => {
    const world = chemistry('pick-up:vinegar', 'use:beaker', 'pick-up:cabbage-juice')
    expect(run(world, 'use:beaker').message).toMatch(/It holds 50 mL of red liquid\.$/)
    expect(run(world, 'pick-up:baking-soda', 'use:beaker').message).toMatch(
      /It foams up as gas bubbles away/,
    )
    expect(run(world, 'use:beaker').message).not.toMatch(/foams/)
    expect(run(world, 'pick-up:ph-meter', 'measure:beaker').message).toMatch(/It shows pH 8\.\d\.$/)
    expect(run(world, 'inspect:beaker').message).toMatch(/It holds 50 mL of blue liquid\.$/)
    run(world, 'pick-up:beaker', 'use:sink')
    expect(world.value('beaker', 'volume')).toBe(0)
  })

  it('shows the mass going down when gas leaves a beaker on the balance', () => {
    const world = createWorld({
      bay: 'measuring-bench',
      materials: ['beaker', 'vinegar', 'baking-soda'].map((id) => material(id, id)),
    })
    run(world, 'travel:safety-station', 'wear:safety-goggles', 'travel:measuring-bench')
    run(world, 'pick-up:beaker', 'receive:balance', 'pick-up:vinegar', 'use:beaker')
    run(world, 'pick-up:baking-soda', 'use:beaker')
    expect(texts(world)).toEqual(['100.0 g', '150.0 g', '152.4 g'])
  })

  it('heats a beaker minute by minute, and protects the hands', () => {
    const world = chemistry('pick-up:water', 'use:beaker', 'use:beaker', 'put-back:water')
    run(world, 'pick-up:beaker', 'receive:hot-plate', 'switch.on:hot-plate')
    run(world, 'pick-up:timer', 'use:beaker', 'use:beaker', 'use:beaker', 'pick-up:thermometer')
    expect(run(world, 'measure:beaker').message).toMatch(/It shows 5\d\.\d °C\.$/)
    expect(world.perform('pick-up:beaker')).toMatchObject({
      done: false,
      message: expect.stringContaining('Put on the heat gloves'),
    })
    run(
      world,
      'put-back:thermometer',
      'travel:safety-station',
      'wear:heat-gloves',
      'travel:chemistry-bench',
    )
    run(world, 'pick-up:beaker')
    expect(world.perform('take-off:heat-gloves').done).toBe(false)
  })

  it('has powders that only tests tell apart', () => {
    const bring = [
      ...['safety-goggles', 'water', 'vinegar', 'cabbage-juice', 'ph-meter'].map((id) => material(id, id)),
      ...['a', 'b'].map((id) => material(id, 'beaker')),
    ]
    const tested = [1, 2, 3].map((powder) => {
      const world = createWorld({
        bay: 'chemistry-bench',
        materials: [...bring, { ...material('jar', 'white-powder'), values: { powder } }],
      })
      const { name, about } = world.thing('jar')
      expect(`${name} ${about}`).not.toMatch(/soda|salt|starch/)
      expect(world.perform('pick-up:jar').message).toMatch(
        /^Put on the safety-goggles first\. Powder can get/,
      )
      run(world, 'travel:safety-station', 'wear:safety-goggles', 'travel:chemistry-bench')
      run(world, 'pick-up:water', 'use:a', 'pick-up:vinegar', 'use:b')
      const message = run(world, 'pick-up:jar', 'use:a', 'use:b').message
      run(world, 'pick-up:cabbage-juice', 'use:a')
      return [message.includes('foams'), world.value('a', 'cloudy'), world.value('a', 'color')]
    })
    expect(tested).toEqual([
      [true, false, 'blue'],
      [false, false, 'purple'],
      [false, true, 'purple'],
    ])
  })

  it('cools slower under a lid and in wraps', () => {
    // Worked by hand: 100 mL from 80 °C for ten minutes. 20 + 60 e^(-loss * 600 / 418.4)
    expect(physics.warm({ volume: 100, temperature: 80 }, 600, false)).toBeCloseTo(49.29, 1)
    const lidAndFoam = physics.heatLoss(['foam-wrap', 'beaker-lid'])
    expect(lidAndFoam).toBeCloseTo(0.08 + 0.05 + 1 / 16.4)
    expect(physics.warm({ volume: 100, temperature: 80 }, 600, false, lidAndFoam)).toBeCloseTo(65.62, 1)
    expect(physics.heatLoss(['wool-wrap', 'wool-wrap'])).toBeCloseTo(0.4)
    const world = createWorld({
      bay: 'chemistry-bench',
      materials: [
        ...['safety-goggles', 'heat-gloves', 'water', 'timer', 'beaker-lid', 'foam-wrap'].map((id) =>
          material(id, id),
        ),
        ...['bare', 'warm'].map((id) => material(id, 'beaker')),
      ],
    })
    run(world, 'travel:safety-station', 'wear:safety-goggles', 'travel:chemistry-bench')
    run(world, 'pick-up:water', 'use:bare', 'use:bare', 'use:warm', 'use:warm', 'put-back:water')
    for (const id of ['bare', 'warm']) {
      run(world, `pick-up:${id}`, 'receive:hot-plate')
      if (!world.value('hot-plate', 'on')) run(world, 'switch.on:hot-plate')
      run(world, 'pick-up:timer', ...Array<string>(8).fill(`use:${id}`), 'pick-up:foam-wrap')
      expect(world.perform('receive:warm').done).toBe(id === 'bare') // the hot one needs gloves
      if (id === 'bare') run(world, 'pick-up:foam-wrap', 'put-back:foam-wrap')
      run(world, 'travel:safety-station')
      if (world.placeOf('heat-gloves').at !== 'worn') run(world, 'wear:heat-gloves')
      run(world, 'travel:chemistry-bench')
      if (id === 'warm') expect(world.perform('receive:warm').message).toContain('off the hot plate first')
      run(world, `pick-up:${id}`, `put-back:${id}`)
      if (id === 'bare')
        run(world, 'travel:safety-station', 'take-off:heat-gloves', 'travel:chemistry-bench')
    }
    run(world, 'pick-up:foam-wrap', 'receive:warm', 'pick-up:beaker-lid', 'receive:warm')
    expect(world.value('warm', 'cover-mass')).toBe(19)
    expect(world.value('warm', 'mass')).toBe(219)
    const start = ['bare', 'warm'].map((id) => Number(world.value(id, 'temperature')))
    run(world, 'pick-up:timer', ...Array<string>(10).fill('use:warm'))
    const [bare, warm] = ['bare', 'warm'].map((id, i) => Number(world.value(id, 'temperature')) / start[i]!)
    expect(warm).toBeGreaterThan(bare! + 0.15)
    // The covers come off before anything is poured in, or before it goes back on the plate.
    run(world, 'pick-up:water')
    expect(world.perform('use:warm').message).toContain('Take off the lid first.')
    run(world, 'pick-up:warm')
    expect(world.perform('receive:hot-plate').message).toContain('Take off the lid and the wraps first.')
    expect(world.perform('use:sink').done).toBe(false)
  })

  it('never heats an empty beaker', () => {
    const world = chemistry('pick-up:beaker', 'receive:hot-plate')
    const refusal = {
      done: false,
      message: 'Pour some water into the beaker first. Cold water can crack a hot, empty beaker.',
    }
    expect(world.perform('switch.on:hot-plate')).toMatchObject(refusal)
    run(world, 'travel:safety-station', 'take-off:safety-goggles', 'travel:chemistry-bench')
    expect(world.perform('switch.on:hot-plate').message).toMatch(/^Put on the safety goggles first/)
    run(world, 'travel:safety-station', 'wear:safety-goggles', 'travel:chemistry-bench')
    run(world, 'pick-up:beaker', 'put-back:beaker', 'switch.on:hot-plate', 'pick-up:beaker')
    expect(world.perform('receive:hot-plate')).toMatchObject(refusal)
    run(world, 'put-back:beaker', 'pick-up:water', 'use:beaker', 'put-back:water')
    run(world, 'pick-up:beaker', 'receive:hot-plate')
  })

  it('refuses what makes no sense, and says what to do', () => {
    const world = chemistry('pick-up:thermometer')
    expect(world.perform('measure:beaker').message).toBe('Pour some liquid into the beaker first.')
    run(world, 'pick-up:water', ...Array<string>(5).fill('use:beaker'))
    expect(world.perform('use:beaker').message).toMatch(/^The beaker is full\./)
    run(world, 'travel:demonstration-table', 'pick-up:stopwatch')
    expect(world.perform('measure:ramp').message).toBe('Place a cart on the ramp first.')
    run(world, 'travel:circuit-bench', 'pick-up:ammeter')
    expect(world.perform('measure:bulb').message).toBe('Connect the light bulb to the circuit board first.')
    expect(world.readings).toEqual([])
  })

  it('speaks of goggles as more than one', () => {
    const world = createWorld({ bay: 'chemistry-bench' })
    run(world, 'travel:safety-station', 'wear:safety-goggles')
    expect(run(world, 'take-off:safety-goggles').message).toBe(
      'The safety goggles are back in their place.',
    )
  })

  it('keeps chemicals and heat behind goggles', () => {
    const world = createWorld({ bay: 'chemistry-bench' })
    expect(world.perform('pick-up:vinegar').message).toMatch(/^Put on the safety goggles first/)
    expect(world.perform('switch.on:hot-plate').done).toBe(false)
  })

  it('measures a circuit that was built with the power off', () => {
    const world = createWorld({ bay: 'circuit-bench' })
    run(
      world,
      'pick-up:resistor-100',
      'receive:circuit-board',
      'pick-up:resistor-200',
      'receive:circuit-board',
    )
    run(world, 'switch.on:power-supply', 'pick-up:voltmeter', 'measure:resistor-200')
    expect(world.perform('choose.layout.parallel:circuit-board').message).toMatch(/^Switch off the power/)
    run(world, 'switch.on:power-supply', 'choose.layout.parallel:circuit-board', 'switch.on:power-supply')
    run(world, 'pick-up:ammeter', 'measure:circuit-board')
    expect(texts(world)).toEqual(['4.00 V', '90.0 mA'])
    expect(world.readings[1].setup).toBe('2 parts in parallel, 6 V')
    run(world, 'pick-up:bulb')
    expect(world.perform('receive:circuit-board').message).toMatch(/^Switch off the power supply first/)
    run(world, 'switch.on:power-supply', 'receive:circuit-board')
  })

  it('says how bright each bulb is, and what changed', () => {
    const world = createWorld({
      bay: 'circuit-bench',
      materials: [material('one', 'bulb'), material('two', 'bulb')],
    })
    expect(world.noteOf('one')).toBe('it is dark')
    run(world, 'pick-up:one', 'receive:circuit-board')
    expect(run(world, 'switch.on:power-supply').message).toBe(
      'The power supply is on. The one shines brightly.',
    )
    expect(world.set('power-supply', 'voltage', 12).message).toBe(
      'Voltage: 12 V. The one shines very brightly, brighter than before.',
    )
    expect(run(world, 'inspect:one').message).toMatch(/Now: it shines very brightly\.$/)
    world.set('power-supply', 'voltage', 7)
    expect(run(world, 'switch.on:power-supply').message).toBe('The power supply is off. The one goes dark.')
    run(world, 'pick-up:two', 'receive:circuit-board')
    expect(run(world, 'switch.on:power-supply').message).toBe(
      'The power supply is on. The one glows dimly, dimmer than before. The two glows dimly.',
    )
    expect(run(world, 'inspect:two').message).toMatch(/Now: it glows dimly\.$/)
    run(world, 'switch.on:power-supply')
    expect(run(world, 'switch.on:power-supply').message).toContain(
      'The one glows dimly, as bright as before.',
    )
  })

  it('keeps the bulb of the first of two boards lit', () => {
    const world = createWorld({
      bay: 'circuit-bench',
      materials: [material('a', 'circuit-board'), material('b', 'circuit-board'), material('one', 'bulb')],
    })
    run(world, 'pick-up:one', 'receive:a', 'switch.on:power-supply')
    expect(world.noteOf('one')).toBe('it shines brightly')
  })

  it('shows that mass does not change how fast a cart rolls, and length sets the pendulum', () => {
    const world = createWorld({ bay: 'demonstration-table' })
    run(world, 'pick-up:cart', 'receive:ramp', 'pick-up:stopwatch', 'measure:ramp')
    run(world, 'pick-up:weight', 'receive:cart', 'pick-up:stopwatch', 'measure:ramp', 'measure:pendulum')
    world.set('pendulum', 'length', 20)
    run(world, 'measure:pendulum')
    expect(texts(world)).toEqual(['1.08 s', '1.08 s', '14.19 s', '8.97 s'])
    expect(world.readings[1].setup).toBe('10 degrees, cart with a weight')
  })

  it('describes the board that was measured, and leaves out what a lesson hides', () => {
    const materials = [
      material('one', 'circuit-board'),
      material('two', 'circuit-board'),
      material('r', 'resistor-100'),
    ]
    const world = createWorld({
      bay: 'circuit-bench',
      materials: [...materials, material('meter', 'ammeter')],
    })
    run(world, 'choose.layout.parallel:two', 'pick-up:r', 'receive:two', 'switch.on:power-supply')
    run(world, 'pick-up:meter', 'measure:r')
    expect(world.readings[0]).toMatchObject({ text: '60.0 mA', setup: '1 part in parallel, 6 V' })
    world.setHidden('r', true)
    expect(world.value('two', 'current')).toBe(0)
  })

  it('works under the names of a lab, also with two beakers', () => {
    const world = createWorld({
      bay: 'chemistry-bench',
      materials: [
        material('left', 'beaker'),
        material('right', 'beaker'),
        material('tap-water', 'water'),
        material('probe', 'thermometer'),
      ],
    })
    run(world, 'pick-up:tap-water', 'use:left', 'pick-up:probe', 'measure:left')
    expect(world.value('left', 'volume')).toBe(50)
    expect(world.value('right', 'volume')).toBe(0)
  })
})

async function boxes(world: World) {
  const { interaction } = await create({} as Parameters<typeof create>[0], {}, world)
  return Object.entries(interaction.objects).map(([id, object]) => {
    object.updateWorldMatrix(true, true)
    return { id, name: object.name, box: new Box3().setFromObject(object) }
  })
}

describe('setting out', () => {
  it('has a model for all equipment, and keeps everything apart', async () => {
    const world = createWorld({})
    const all = await boxes(world)
    expect(all.map(({ id }) => id).sort()).toEqual(world.things.map(({ id }) => id).sort())
    expect(all.filter(({ name }) => name === 'plain-box')).toEqual([])
    const overlaps = all.flatMap((one, i) =>
      all
        .slice(i + 1)
        .filter((other) => one.box.clone().expandByScalar(-0.002).intersectsBox(other.box))
        .map((other) => `${one.id} and ${other.id}`),
    )
    expect(overlaps).toEqual([])
  })

  it('sets out cards, charts and trays on a table of their own', async () => {
    const materials = [
      material('model', 'food-web'),
      material('fewer', 'chart'),
      material('fox', 'card'),
      material('mystery', 'no-such-thing'),
    ]
    const world = createWorld({ bay: 'discovery-table', materials })
    expect(world.station).toBe('discovery-table')
    expect(world.reachable.map(({ id }) => id)).toEqual(['model', 'mystery'])
    run(world, 'travel:work-table', 'pick-up:fox', 'travel:discovery-table', 'travel:work-table')
    expect(run(world, 'receive:fewer').message).toBe('The card “fox” is on the fewer.')
    const names = (await boxes(world)).map(({ name }) => name)
    expect(names.filter((name) => name === 'plain-box')).toHaveLength(1)
    const without = createWorld({ bay: 'discovery-table', materials: [material('model', 'food-web')] })
    expect(without.stations.map(({ id }) => id)).not.toContain('work-table')
  })

  it('keeps a card on its tray in sight on the way to the bench', async () => {
    const world = createWorld({
      bay: 'measuring-bench',
      materials: [material('tray', 'tray'), material('note', 'card'), material('rod', 'brass-rod')],
    })
    const { interaction, update } = await create({} as never, { bay: 'measuring-bench' }, world)
    const seen = () => {
      update!({ delta: 0, elapsed: 0, reducedMotion: true })
      return interaction!.objects.note!.parent!.visible
    }
    expect(seen()).toBe(false)
    run(world, 'travel:work-table', 'pick-up:note', 'receive:tray')
    expect(seen()).toBe(true)
    run(world, 'pick-up:tray', 'travel:measuring-bench')
    expect(seen()).toBe(true)
    run(world, 'put-back:tray', 'pick-up:rod', 'travel:work-table')
    expect(world.actions.map(({ id }) => id)).not.toContain('receive:tray') // it is too long
  })

  it('measures its own things as before when there is a table', () => {
    const world = createWorld({
      bay: 'measuring-bench',
      materials: [material('rod', 'brass-rod'), material('ruler', 'ruler'), material('note', 'card')],
    })
    expect(world.stationOf('ruler')).toBe('measuring-bench')
    expect(run(world, 'pick-up:ruler', 'measure:rod').message).toMatch(
      /^You used the ruler on the rod. It is [\d.]+ cm long and [\d.]+ cm thick\.$/,
    )
    expect(texts(world).join()).not.toContain('in')
  })

  it('loads with a second one of everything that is always there', async () => {
    const kinds = ['ramp', 'pendulum', 'measuring-cylinder', 'balance', 'circuit-board', 'power-supply']
    const world = createWorld({
      materials: kinds.flatMap((kind) => [material(`a-${kind}`, kind), material(`b-${kind}`, kind)]),
    })
    expect(await boxes(world)).toHaveLength(world.things.length)
  })

  it('works for the materials of every lab there is', () => {
    for (const file of globSync('content/courses/*/labs/*.json')) {
      const { materials } = JSON.parse(readFileSync(file, 'utf8'))
      expect(() => createWorld({ materials }), file).not.toThrow()
    }
  })
})

describe('the equipment list', () => {
  const world = createWorld({})

  it('names only equipment that exists', () => {
    const known = Object.keys(LAB_EQUIPMENT)
    for (const [id, kind] of Object.entries(LAB_EQUIPMENT)) {
      const { accepts, holds, needs, isolatedBy } = kind as Equipment
      const named = [
        ...(accepts ?? []).map((entry) => entry.with),
        ...(holds?.only ?? []),
        ...(needs?.gear ?? []),
        ...(isolatedBy ? [isolatedBy.source] : []),
      ]
      expect(known, id).toEqual(expect.arrayContaining(named))
    }
    // The collision track would hide the boards behind it. The powder and the covers belong to one kind of lab.
    const onlyWithLabs = [
      'collision-track',
      'white-powder',
      'beaker-lid',
      'foam-wrap',
      'wool-wrap',
      'foil-wrap',
    ]
    expect([...world.things.map(({ equipment }) => equipment), ...onlyWithLabs].sort()).toEqual(
      known.sort(),
    )
  })

  it('is in the guide for course authors', () => {
    const guide = readFileSync('docs/environments/science-lab.md', 'utf8')
    for (const id of [...Object.keys(LAB_EQUIPMENT), ...world.stations.map((station) => station.id)])
      expect(guide).toContain(`\`${id}\``)
  })
})
