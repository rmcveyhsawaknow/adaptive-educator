import type { Equipment, Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { choice, number, runModels, useTools } from '../lab/model-table'
import { asText, isWorn, rounding, within, type Channel } from './logger'

// Dressing for a cleanroom, a tablet press and the bench that tests its tablets. No three.js here.
// Sources of the numbers: docs/environments/cleanroom.md.

// --- Dressing ---

/** In the order in which they go on, from head to foot and the gloves last. Hands are washed after the third one. */
export const GOWN = {
  'shoe-covers': {
    name: 'shoe covers',
    about:
      'Thin blue covers for your own shoes. They keep the dirt of the street out of the changing room.',
    wearable: true,
  },
  'hair-net': {
    name: 'hair net',
    about: 'A net for all of your hair. People lose hairs and flakes of skin all day long.',
    wearable: true,
  },
  'face-mask': {
    name: 'face mask',
    about: 'A mask for nose and mouth. Talking sends out drops that you cannot see.',
    wearable: true,
  },
  coverall: {
    name: 'coverall',
    about: 'A white suit with a hood, made of cloth that sheds no lint. It must not touch the floor.',
    wearable: true,
  },
  'clean-boots': {
    name: 'cleanroom boots',
    about:
      'High white boots that go over the legs of the coverall. You put them on while you swing over the bench.',
    wearable: true,
  },
  goggles: {
    name: 'goggles',
    about: 'Clear goggles that close the gap between hood and mask.',
    wearable: true,
  },
  'clean-gloves': {
    name: 'gloves',
    about: 'Thin gloves with long cuffs. You touch only the inside of the cuff when you put them on.',
    wearable: true,
  },
} satisfies Record<string, Equipment>
type Garment = keyof typeof GOWN
const ORDER = Object.keys(GOWN) as Garment[]
/** As they hang on the wall, and as they are listed. The learner has to know the order. */
export const HUNG: Garment[] = [
  'goggles',
  'coverall',
  'shoe-covers',
  'clean-gloves',
  'face-mask',
  'clean-boots',
  'hair-net',
]
/** Everything from here on is clean, so hands come first. */
const FIRST_CLEAN = ORDER.indexOf('face-mask')

// --- The press ---

/** Round numbers for a tablet of 500 mg */
const PRESS = { perMillimeter: 50, target: 500 }
export interface Batch {
  /** In mm, kN and turns a minute */
  fill: number
  force: number
  speed: number
}
export const powderOf = (values: Values = {}) => ({
  /** How many mg fit into each mm of the hole. A light powder needs a deeper one. */
  density: within(values['powder-density'], PRESS.perMillimeter, 40, 60),
  /** Changes which tablets are drawn */
  seed: Math.round(within(values.seed, 1, 1, 1000)),
})
/** Twenty numbers with the average 0 and a spread of 1, the same ones for the same seed */
function scatter(seed: number): number[] {
  let state = seed * 7919 + 17
  const next = () => (state = (state * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 5; i++) next()
  const drawn = Array.from({ length: 20 }, () => next() + next() + next() + next() - 2)
  const average = drawn.reduce((sum, value) => sum + value, 0) / drawn.length
  const spread = Math.sqrt(drawn.reduce((sum, value) => sum + (value - average) ** 2, 0) / drawn.length)
  return drawn.map((value) => (value - average) / spread)
}
/** Weights in mg of 20 tablets. A fast press leaves the powder less time to fill each hole evenly. */
export function weigh({ fill, speed }: Batch, values?: Values): number[] {
  const { density, seed } = powderOf(values)
  const spread = 0.006 + 0.018 * (speed / 60) ** 2
  return scatter(seed).map((share) => fill * density * (1 + share * spread))
}
/** The force in N that breaks a tablet. More pressing helps less and less. */
export const breaksAt = ({ force }: Batch) => 200 * (1 - Math.exp(-force / 15))
/** How much has dissolved after some minutes, in percent. A hard tablet lets the water in more slowly. */
export function dissolves(batch: Batch, minutes: number): number {
  const rate = 0.077 * Math.exp(-(breaksAt(batch) - 100) / 53)
  return 100 * (1 - Math.exp(-rate * minutes))
}
/** The slowest of six tablets lags a little behind the others. */
const SLOWEST = 0.96

const WEIGHED = {
  average: { name: 'average weight', unit: 'mg', digits: 1 },
  lightest: { name: 'lightest', unit: 'mg', digits: 1 },
  heaviest: { name: 'heaviest', unit: 'mg', digits: 1 },
  outside: { name: 'more than 5% from the average', unit: 'of 20', digits: 0 },
  furthest: { name: 'the furthest is off by', unit: '%', digits: 1 },
} satisfies Record<string, Channel>
const BROKEN = { hardness: { name: 'breaking force', unit: 'N', digits: 0 } } satisfies Record<
  string,
  Channel
>
const DISSOLVED = {
  dissolved: { name: 'dissolved, slowest of 6', unit: '%', digits: 0 },
} satisfies Record<string, Channel>

const TESTERS = {
  'tablet-scale': WEIGHED,
  'hardness-tester': BROKEN,
  'dissolution-tester': DISSOLVED,
}

const limitsOf = (values: Values = {}) => ({
  weight: within(values['weight-target'], PRESS.target, 400, 600),
  softest: within(values['hardness-low'], 70, 10, 170),
  hardest: Math.max(
    within(values['hardness-high'], 120, 20, 200),
    within(values['hardness-low'], 70, 10, 170) + 10,
  ),
  least: within(values['dissolved-min'], 80, 10, 100),
  minutes: 5 * Math.round(within(values['dissolved-after'], 30, 5, 60) / 5),
})

const DRESSED = {
  gear: [...HUNG],
  why: 'Everything you wear from outside, and you yourself, would bring dirt into the medicine.',
}
const tests = (label: string) => [{ with: 'sample-tray', action: 'measure' as const, label }]
export const TABLETS = {
  'hand-sink': {
    name: 'sink',
    about: 'A steel sink with a tap that opens by itself, soap and paper towels.',
    controls: [
      number('seconds', 'time you wash your hands', { min: 0, max: 60, step: 5, value: 0, unit: 's' }),
    ],
  },
  'tablet-press': {
    name: 'tablet press',
    about:
      'A round table with holes turns in a steel frame. Powder falls into each hole, the extra is scraped off, and two punches press the rest into a tablet. The depth of the hole sets the weight.',
    needs: DRESSED,
    controls: [
      { type: 'switch', property: 'on', name: 'press', on: false },
      number('fill', 'depth of the hole', { min: 8, max: 12, step: 0.1, value: 9, unit: 'mm' }),
      number('force', 'pressing force', { min: 4, max: 30, step: 1, value: 20, unit: 'kN' }),
      number('speed', 'speed', { min: 20, max: 80, step: 10, value: 80, unit: 'turns a minute' }),
    ],
    accepts: [{ with: 'sample-tray', action: 'use', label: 'Take 20 tablets from the {thing}' }],
  },
  'sample-tray': {
    name: 'sample tray',
    about: 'A steel tray with a lid and a label, for 20 tablets.',
    movable: true,
    needs: { gear: ['clean-gloves'], why: 'Never touch a tablet or its tray with bare hands.' },
  },
  'tablet-scale': {
    name: 'scale',
    about: 'A fine scale behind glass. It weighs 20 tablets one by one, to a tenth of a milligram.',
    accepts: tests('Weigh the tablets'),
  },
  'hardness-tester': {
    name: 'hardness tester',
    about: 'Two steel jaws press on a tablet until it breaks. It gives the average of 10 tablets.',
    accepts: tests('Break 10 tablets'),
  },
  'dissolution-tester': {
    name: 'dissolution tester',
    about:
      'Six glass vessels in a warm bath, at 37 °C like your body. In each one a paddle stirs a tablet with 50 turns a minute. It tells how much of the slowest one has dissolved.',
    controls: [
      number('minutes', 'time until the sample is taken', {
        min: 5,
        max: 60,
        step: 5,
        value: 5,
        unit: 'minutes',
      }),
    ],
    accepts: tests('Dissolve 6 tablets'),
  },
  'batch-record': {
    name: 'batch record',
    about: (values) => {
      const { weight, softest, hardest, least, minutes } = limitsOf(values)
      return `A folder with every step of the batch. Its limits are: an average weight of ${rounded5(0.95 * weight)} to ${rounded5(1.05 * weight)} mg, at most 2 of 20 tablets more than 5% from the average and none more than 10%, a breaking force of ${softest} to ${hardest} N, and at least ${least}% dissolved after ${minutes} minutes. On the last page someone signs what happens to the batch.`
    },
    controls: [
      choice('decision', 'decision', ['not made yet', 'release', 'reject', 'hold and find out why']),
    ],
  },
} satisfies Record<string, Equipment>
const rounded5 = (value: number) => Number(value.toFixed(1))

export function simulateTablets(world: World): void {
  const wornOf = (gear: Garment) => isWorn(world, gear)
  /** As the lab calls it */
  const nameOf = (gear: Garment) =>
    world.things.find(({ equipment }) => equipment === gear)?.name ?? GOWN[gear].name
  const sink = world.things.find(({ equipment }) => equipment === 'hand-sink')
  world.addGuard(({ action, target, property, value }) => {
    if (action === 'travel') return null
    const garment = world.thing(target).equipment as Garment | undefined
    if (action === 'set' && sink?.id === target && property === 'seconds') {
      if (ORDER.slice(FIRST_CLEAN).some(wornOf))
        return {
          message:
            'You wear clean clothes already, and water would splash on them. Take them off to wash again.',
        }
      if (Number(value) === 0) return null
      const missing = ORDER.slice(0, FIRST_CLEAN).find((gear) => !wornOf(gear))
      return missing
        ? {
            message: `Put on the ${nameOf(missing)} first. You would touch your ${missing === 'hair-net' ? 'hair' : 'shoes'} with washed hands.`,
          }
        : null
    }
    const at = garment ? ORDER.indexOf(garment) : -1
    if (at === -1) return null
    if (action === 'wear') {
      const missing = ORDER.slice(0, at).find((gear) => !wornOf(gear))
      if (missing) return { message: `Put on the ${nameOf(missing)} first. ${WHY[missing]}` }
      if (at >= FIRST_CLEAN && sink && Number(world.value(sink.id, 'seconds')) < 20)
        return {
          message:
            'Wash your hands for at least 20 seconds first. From here on, everything you touch is clean.',
        }
    }
    // Off again the other way round: what is on the outside comes off first.
    if (action === 'place' && world.placeOf(target).at === 'worn') {
      const later = ORDER.slice(at + 1).findLast(wornOf)
      if (later)
        return { message: `Take off the ${nameOf(later)} first. They come off in the opposite order.` }
    }
    return null
  })

  // Whoever touches shoes or hair has to wash again.
  world.addEffect(({ action, target }) => {
    if (!sink || (action !== 'wear' && action !== 'place')) return undefined
    const at = ORDER.indexOf(world.thing(target).equipment as Garment)
    if (at === -1 || at >= FIRST_CLEAN || !Number(world.value(sink.id, 'seconds'))) return undefined
    world.setValue(sink.id, 'seconds', 0)
    return { message: 'Now you have to wash your hands again.' }
  })

  /** The batch on each tray, as the press was set when it was taken */
  const taken = new Map<string, { batch: Batch; values?: Values }>()
  /** What each tester tested last */
  const tested = new Map<string, { tray: string; words: string }>()
  const sampleOf = (tray: string) => taken.get(tray)
  const empty = 'The tray is empty. Take tablets from the press first.'
  const [weighed, broken, dissolved] = [rounding(WEIGHED), rounding(BROKEN), rounding(DISSOLVED)]
  const told = <Name extends string>(channels: Record<Name, Channel>, shown: Record<Name, number>) =>
    (Object.keys(channels) as Name[]).map((property) => ({
      property,
      value: shown[property],
      text: `${channels[property].name} ${asText(channels[property], shown[property])}`,
    }))
  const setupOf = ({ fill, force, speed }: Batch) =>
    `pressed at ${fill} mm, ${force} kN and ${speed} turns a minute`
  const test = <Name extends string>(
    channels: Record<Name, Channel>,
    read: (sample: { batch: Batch; values?: Values }, target: string) => Record<Name, number>,
    also: (target: string) => string = () => '',
  ) => ({
    refuse: (_: unknown, tray: { id: string }) => (sampleOf(tray.id) ? undefined : empty),
    try({ id, show }: { id: string; show(results: Record<string, number>): void }, tray: { id: string }) {
      const sample = sampleOf(tray.id)!
      const shown = read(sample, id)
      show(shown)
      tested.set(id, {
        tray: tray.id,
        words: `of the ${world.thing(tray.id).name}, ${setupOf(sample.batch)}`,
      })
      const readings = told(channels, shown)
      return {
        message: readings
          .map(({ text }, i) => (i ? text : text[0]!.toUpperCase() + text.slice(1)))
          .join(', ')
          .concat('.'),
        readings,
        setup: `${setupOf(sample.batch)}${also(id)}`,
      }
    },
  })
  const minutesOf = (id: string) => Number(world.value(id, 'minutes'))
  useTools(world, {
    'sample-tray > tablet-press': {
      refuse: ({ id }) =>
        world.value(id, 'on') === true ? undefined : 'The press stands still. Switch it on first.',
      try({ id, read }, tray) {
        const batch = { fill: read('fill'), force: read('force'), speed: read('speed') }
        taken.set(tray.id, { batch, values: world.thing(id).values })
        tray.show({ 'is-filled': true })
        // Results of the sample before it, and what was decided about it, say nothing about this one.
        for (const other of world.things) {
          if (other.equipment === 'batch-record') world.setValue(other.id, 'decision', 'not-made-yet')
          if (tested.get(other.id)?.tray !== tray.id) continue
          for (const [tester, channels] of Object.entries(TESTERS))
            if (other.equipment === tester)
              for (const property of Object.keys(channels)) world.setValue(other.id, property, 'none')
        }
        return { message: 'You take 20 tablets from the running press and write the time on the label.' }
      },
    },
    'sample-tray > tablet-scale': test(WEIGHED, ({ batch, values }) => {
      const weights = weigh(batch, values)
      const average = weights.reduce((sum, weight) => sum + weight, 0) / weights.length
      return weighed({
        average,
        lightest: Math.min(...weights),
        heaviest: Math.max(...weights),
        outside: weights.filter((weight) => Math.abs(weight / average - 1) > 0.05).length,
        furthest: 100 * Math.max(...weights.map((weight) => Math.abs(weight / average - 1))),
      })
    }),
    'sample-tray > hardness-tester': test(BROKEN, ({ batch }) => broken({ hardness: breaksAt(batch) })),
    'sample-tray > dissolution-tester': test(
      DISSOLVED,
      ({ batch }, id) => dissolved({ dissolved: SLOWEST * dissolves(batch, minutesOf(id)) }),
      (id) => `, after ${minutesOf(id)} minutes`,
    ),
  })
  /** What a tester shows until it is used, or until its time is set again */
  const last = new Map<string, number>()
  runModels(world, TABLETS, ({ id, equipment, read, show, say }) => {
    const result = (property: string) => world.value(id, property)
    switch (equipment as keyof typeof TABLETS) {
      case 'hand-sink':
        return say(
          read('seconds')
            ? `you washed your hands for ${read('seconds')} seconds`
            : 'your hands are not washed yet',
        )
      case 'tablet-press':
        return say(
          result('on') === true ? 'the table turns, and tablets slide out of a chute' : 'it stands still',
        )
      case 'sample-tray': {
        const sample = sampleOf(id)
        if (!sample) show({ 'is-filled': false })
        return say(sample ? `it holds 20 tablets, ${setupOf(sample.batch)}` : 'it is empty')
      }
      case 'tablet-scale':
      case 'hardness-tester':
      case 'dissolution-tester': {
        const channels: Record<string, Channel> =
          equipment === 'tablet-scale' ? WEIGHED : equipment === 'hardness-tester' ? BROKEN : DISSOLVED
        const [first] = Object.keys(channels)
        if (equipment === 'dissolution-tester' && last.get(id) !== read('minutes')) {
          last.set(id, read('minutes'))
          show({ dissolved: 'none' })
        }
        if (typeof result(first!) !== 'number') {
          for (const property of Object.keys(channels)) show({ [property]: 'none' })
          return say('it is ready for a sample')
        }
        return say(
          `the last test, ${tested.get(id)?.words}, says: ${Object.entries(channels)
            .map(([property, channel]) => `${channel.name} ${asText(channel, Number(result(property)))}`)
            .join(', ')}`,
        )
      }
      case 'batch-record':
        return say(
          result('decision') === 'not-made-yet'
            ? 'the last page is not signed yet'
            : `the last page says: ${String(result('decision')).replaceAll('-', ' ')}`,
        )
    }
  })
}
const WHY: Record<Garment, string> = {
  'shoe-covers': 'The dirt of the street stays at the door.',
  'hair-net': 'Hair falls on everything you put on after it.',
  'face-mask': 'It goes on before the hood, which holds it in place.',
  coverall: 'The boots go over its legs.',
  'clean-boots': 'They take you over the bench to the clean side.',
  goggles: 'Once the gloves are on, they must not touch your face.',
  'clean-gloves': 'They go on last.',
}
