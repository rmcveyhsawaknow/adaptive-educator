import type { Equipment, Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { choice, number, runModels } from '../lab/model-table'
import { asText, guardSettings, logRigs, nothing, rounding, TO_LOG, within } from './logger'

// A titration, heat in an insulated cup, and half-cells that make a voltage. No three.js here.
// docs/environments/research-lab.md says what each model leaves out.

export const pick = <T>(list: readonly T[], value = 1): T =>
  list[Math.min(list.length, Math.max(1, Math.round(value))) - 1]!

// --- Titration ---

const WATER = 1e-14
/** The steps in which each acid gives away its hydrogen. A strong acid has given it away from the start. */
const ACIDS: readonly (readonly number[])[] = [[-7], [4.76], [2.15, 7.2, 12.35]]
const flaskOf = (values: Values = {}) => ({
  steps: pick(ACIDS, values.acid),
  /** In mol/L */
  acid: within(values.concentration, 100, 1, 1000) / 1000,
  /** In mL */
  volume: within(values.volume, 25, 5, 100),
  base: within(values['base-concentration'], 100, 10, 1000) / 1000,
})
/** The pH at which all charges in the flask add up to nothing, with so many mL of base */
export function titrate(values: Values | undefined, added: number): number {
  const { steps, acid, volume, base } = flaskOf(values)
  const total = volume + added
  const [acids, sodium] = [(acid * volume) / total, (base * added) / total]
  const surplus = (ph: number) => {
    const h = 10 ** -ph
    // How much of the acid has lost none, one, two or three
    const parts = steps.reduce((list, pka) => [...list, (list.at(-1)! * 10 ** -pka) / h], [1])
    const sum = parts.reduce((all, part) => all + part, 0)
    const negative = parts.reduce((all, part, i) => all + i * part, 0) / sum
    return sodium + h - WATER / h - acids * negative
  }
  let [low, high] = [0, 14]
  for (let i = 0; i < 50; i++) {
    const middle = (low + high) / 2
    if (surplus(middle) > 0) low = middle
    else high = middle
  }
  return (low + high) / 2
}
/** The pH where the first and the last color meet the one between */
const INDICATORS: Record<string, { from: number; to: number; colors: readonly [string, string, string] }> =
  {
    phenolphthalein: { from: 8.2, to: 10, colors: ['clear', 'pale pink', 'pink'] },
    'bromothymol-blue': { from: 6, to: 7.6, colors: ['yellow', 'green', 'blue'] },
    'methyl-orange': { from: 3.1, to: 4.4, colors: ['red', 'orange', 'yellow'] },
  }
export function colorAt(indicator: string, ph: number): string {
  const kind = INDICATORS[indicator]
  if (!kind) return 'clear'
  return kind.colors[ph < kind.from ? 0 : ph < kind.to ? 1 : 2]!
}
const TITRATED = {
  added: { name: 'base added', unit: 'mL', digits: 2 },
  ph: { name: 'pH', unit: '', digits: 2 },
}

// --- Heat ---

export const ROOM = 21
/** Joules for each gram and degree, for water and thin solutions */
const WATER_HEAT = 4.18
interface Salt {
  name: string
  /** Grams in one mole */
  molar: number
  /** kJ given off when one mole dissolves, less than zero when it takes heat */
  gives: number
}
const SALTS: readonly Salt[] = [
  { name: 'ammonium nitrate', molar: 80.04, gives: -25.7 },
  { name: 'calcium chloride', molar: 110.98, gives: 81.3 },
  { name: 'sodium hydroxide', molar: 40, gives: 44.5 },
  { name: 'table salt', molar: 58.44, gives: -3.9 },
]
const METALS = [
  { name: 'aluminum', color: 0xc3cbd0, heat: 0.897 },
  { name: 'copper', color: 0xc77b4f, heat: 0.385 },
  { name: 'iron', color: 0x6b7278, heat: 0.449 },
  { name: 'lead', color: 0x50565e, heat: 0.129 },
] as const
export const saltOf = (values: Values = {}) => pick(SALTS, values.salt)
export const metalOf = (values: Values = {}) => pick(METALS, values.metal)
const blockOf = (values: Values = {}) => within(values.mass, 100, 20, 500)
const cupOf = (values: Values = {}) => within(values['cup-heat'], 40, 0, 200)

/** What goes into the cup half a minute after the start */
export type Load = { salt: Salt; grams: number } | { heat: number; grams: number }
export const START = 0.5
/** The temperature in the cup after so many minutes. Heat leaks out slowly, so the highest one is a little too low. */
export function inCup(load: Load | undefined, water: number, cup: number, minutes: number): number {
  const since = minutes - START
  if (!load || since <= 0) return ROOM
  let rise: number
  if ('salt' in load) {
    const joules = (load.grams / load.salt.molar) * load.salt.gives * 1000
    rise = joules / ((water + load.grams) * WATER_HEAT + cup)
  } else {
    const block = load.grams * load.heat
    rise = (block * (100 - ROOM)) / (block + water * WATER_HEAT + cup)
  }
  return ROOM + rise * (1 - Math.exp(-since / 0.25)) * Math.exp(-0.012 * since)
}
const WARMED = { temperature: { name: 'temperature', unit: '°C', digits: 1 } }

// --- Cells ---

/** Volts against hydrogen, at 25 °C with 1 mol/L, and how many electrons each atom gives */
const HALVES = {
  copper: { volts: 0.34, electrons: 2 },
  zinc: { volts: -0.76, electrons: 2 },
  silver: { volts: 0.8, electrons: 1 },
  iron: { volts: -0.44, electrons: 2 },
  lead: { volts: -0.13, electrons: 2 },
  magnesium: { volts: -2.37, electrons: 2 },
}
export type Strip = keyof typeof HALVES
/** The metals by their number, from 1 on. As numbers they take two buttons and not ten. */
const STRIPS = Object.keys(HALVES) as Strip[]
export const stripAt = (value: number) => pick(STRIPS, value)
const strip = (side: string, value: number) =>
  number(side, `metal on the ${side}`, {
    min: 1,
    max: STRIPS.length,
    step: 1,
    value,
    show: stripAt,
    moves: [`Take the next metal on the ${side}`, `Take the metal before it on the ${side}`],
  })
/** The Nernst equation. The strength of the solution is a power of ten, in mol/L. */
export const halfCell = (metal: Strip, power: number) => {
  const { volts, electrons } = HALVES[metal]
  return volts + (0.05916 / electrons) * power
}
const JOINED = { voltage: { name: 'voltage', unit: 'V', digits: 3 } }
const strength = (power: number) => `${(10 ** power).toFixed(-power)} mol/L`

const DROPS = {
  id: 'safety-goggles',
  name: 'safety goggles',
}
const SPLASH = 'Drops can splash into your eyes.'
const HANDS = { gear: ['safety-goggles', 'lab-gloves'], why: 'These chemicals harm skin and eyes.' }

export const CHEMISTRY = {
  titrator: {
    name: 'burette and pH meter',
    about: (values) => {
      const { volume, base } = flaskOf(values)
      return `A burette, a tall glass tube with a tap, over a flask with ${volume} mL of an acid. The burette holds a base, sodium hydroxide with ${+(base * 1000).toFixed(1)} mmol in each liter. A stirrer mixes the flask, and a pH meter stands in it. Each setting is a fresh run up to that volume.`
    },
    controls: [
      number('added', 'base added', {
        min: 0,
        max: 50,
        step: 0.05,
        value: 0,
        show: (value) => `${value} mL`,
        moves: ['Let more in', 'Start again, and let less in'],
      }),
      choice('indicator', 'indicator', ['none', 'phenolphthalein', 'bromothymol blue', 'methyl orange']),
    ],
    accepts: [TO_LOG],
  },
  calorimeter: {
    name: 'calorimeter',
    about: `An insulated cup of water with a lid, a stirrer and a thermometer. The water starts at ${ROOM} °C. What you put in falls into the water after half a minute, and the screen draws the temperature.`,
    holds: { action: 'place', only: ['salt-jar', 'metal-block'], capacity: 1 },
    controls: [
      number('water', 'water', { min: 50, max: 250, step: 10, value: 100, unit: 'mL' }),
      number('minutes', 'time', { min: 0, max: 10, step: 0.5, value: 0, unit: 'minutes' }),
    ],
    accepts: [TO_LOG],
  },
  'salt-jar': {
    name: 'jar of salt',
    about: (values) => `A jar of ${saltOf(values).name} with a spoon and a small scale.`,
    movable: true,
    needs: HANDS,
    controls: [number('grams', 'mass', { min: 1, max: 20, step: 1, value: 5, unit: 'g' })],
  },
  'metal-block': {
    name: 'metal block',
    about: (values) =>
      `A block of ${metalOf(values).name}, ${blockOf(values)} g, that has been lying in boiling water, so it is at 100 °C. It hangs on a hook, so your hand never touches it.`,
    movable: true,
    needs: { gear: ['safety-goggles'], why: 'Hot water can splash.' },
  },
  'half-cells': {
    name: 'two half-cells',
    about:
      'Two beakers, each with a strip of metal in a solution of the same metal. A strip of wet paper with a salt joins the beakers when you lay it over them. A voltmeter shows how much higher the right strip is than the left one. It is 25 °C.',
    controls: [
      strip('left', 1),
      strip('right', 1),
      number('left-strength', 'solution on the left', {
        min: -4,
        max: 0,
        step: 1,
        value: 0,
        show: strength,
      }),
      number('right-strength', 'solution on the right', {
        min: -4,
        max: 0,
        step: 1,
        value: 0,
        show: strength,
      }),
      choice('bridge', 'salt bridge', ['away', 'over the beakers']),
    ],
    accepts: [TO_LOG],
  },
} satisfies Record<string, Equipment>

/** What lies in the cup */
export function loadOf(
  world: World,
  on: { id: string; equipment?: string; values?: Values } | undefined,
): Load | undefined {
  if (!on) return undefined
  if (on.equipment === 'salt-jar')
    return { salt: saltOf(on.values), grams: Number(world.value(on.id, 'grams')) }
  return { heat: metalOf(on.values).heat, grams: blockOf(on.values) }
}

export function simulateChemistry(world: World): void {
  guardSettings(world, CHEMISTRY, ['added', 'grams', 'minutes'], { gear: DROPS, why: SPLASH })
  guardSettings(world, CHEMISTRY, ['grams'], {
    gear: { id: 'lab-gloves', name: 'lab gloves' },
    why: HANDS.why,
  })
  const wordFor = (id: string, property: string) => String(world.value(id, property)).replaceAll('-', ' ')
  logRigs(world, {
    titrator: {
      channels: TITRATED,
      setup({ id }) {
        const indicator = wordFor(id, 'indicator')
        return indicator === 'none' ? 'no indicator' : `${indicator}, ${String(world.value(id, 'color'))}`
      },
    },
    calorimeter: {
      channels: WARMED,
      setup(rig) {
        const thing = rig.on()
        const load = loadOf(world, thing)
        const what = !load
          ? 'nothing in it'
          : 'salt' in load
            ? `${load.grams} g of ${load.salt.name}`
            : `${load.grams} g of ${metalOf(thing?.values).name}`
        return `${what}, ${rig.read('water')} mL, at ${rig.read('minutes')} minutes`
      },
    },
    'half-cells': {
      channels: JOINED,
      setup: ({ id, read }) =>
        `${stripAt(read('left'))} ${strength(read('left-strength'))}, ${stripAt(read('right'))} ${strength(read('right-strength'))}`,
      refuse: ({ id }) =>
        world.value(id, 'bridge') === 'away' ? 'Lay the salt bridge over the beakers first.' : undefined,
    },
  })
  const [titrated, warmed, joined] = [rounding(TITRATED), rounding(WARMED), rounding(JOINED)]
  runModels(world, CHEMISTRY, ({ id, equipment, read, show, say, on }) => {
    const { values } = world.thing(id)
    if (equipment === 'titrator') {
      const ph = titrate(values, read('added'))
      const color = colorAt(String(world.value(id, 'indicator')), ph)
      const shown = titrated({ added: read('added'), ph })
      show({ ph: shown.ph, color: color.replaceAll(' ', '-') })
      say(`the pH is ${asText(TITRATED.ph, shown.ph)}, and the liquid in the flask is ${color}`)
    }
    if (equipment === 'calorimeter') {
      const thing = on()
      const shown = warmed({
        temperature: inCup(loadOf(world, thing), read('water'), cupOf(values), read('minutes')),
      })
      show(shown)
      const isIn = thing && read('minutes') > START
      say(
        `${isIn ? '' : thing ? 'the water waits for what hangs above it, and ' : 'there is only water in it, and '}the thermometer shows ${asText(WARMED.temperature, shown.temperature)}`,
      )
    }
    if (equipment === 'half-cells') {
      if (world.value(id, 'bridge') === 'away') {
        show(nothing(JOINED))
        return say('the beakers are not joined, and the voltmeter shows nothing')
      }
      const side = (name: string) => halfCell(stripAt(read(name)), read(`${name}-strength`))
      const shown = joined({ voltage: side('right') - side('left') })
      show(shown)
      say(`the voltmeter shows ${asText(JOINED.voltage, shown.voltage)}`)
    }
  })
}
