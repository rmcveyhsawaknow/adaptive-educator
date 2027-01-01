import type { Consequence, Control, Thing, World } from '../interaction/world'
import { chanceOf, lineOf, number, tidy, tidyList } from './numbers'
import type { Names, Values } from './outfit'
import { isSimulation, MACHINE, SETTINGS, type Setting } from './simulation-names'

// A board that works out one amount step by step, such as the foxes in a valley year by year. No three.js here.
// `simulation-models.ts` draws it. Everything runs on the device, and chance comes from a fixed seed.

const RUNS = [1, 10, 100]
const MOST_STEPS = 200
/** The board stops counting here. */
const MOST = 1e9

const isPercent = (setting: Setting) => ['grow', 'lose', 'harm', 'harm-chance'].includes(setting)
const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const isOpen = (values: Values, setting: Setting) => values[`open-${setting}`] === 1
/** A rule that the course neither sets nor leaves open is off. */
const isUsed = (values: Values, setting: Setting) =>
  setting === 'start' || values[setting] !== undefined || isOpen(values, setting)

/** How many steps a run has. */
export const stepsOf = ({ steps = 20 }: Values = {}) => between(Math.round(steps), 1, MOST_STEPS)
const usual = (setting: Setting, values: Values) =>
  values[setting] ?? (setting === 'start' || setting === 'room' ? 100 : 0)

export interface Words {
  amount: string
  step: string
  unit: string
  money: string
  limit: string
  of: Record<Setting, string>
}
export function wordsOf(names: Names = {}): Words {
  const step = names.step ?? 'step'
  const usual: Record<Setting, string> = {
    start: 'amount at the start',
    add: `added in each ${step}`,
    take: `taken in each ${step}`,
    grow: `growth in each ${step}`,
    lose: `loss in each ${step}`,
    rest: 'level it goes back to',
    room: 'most there is room for',
    harm: `loss in a bad ${step}`,
    'harm-chance': `chance of a bad ${step}`,
  }
  return {
    amount: names.amount ?? 'amount',
    step,
    unit: names.unit ?? '',
    money: names.money ?? 'dollars',
    limit: names.limit ?? 'limit',
    of: Object.fromEntries(SETTINGS.map((one) => [one, names[one] ?? usual[one]])) as Words['of'],
  }
}

const written = (value: number) => Math.abs(value).toLocaleString('en-US', { maximumFractionDigits: 6 })
/** As a person reads it: whole numbers from 100 on, and three digits below. */
export function told(value: number, unit = ''): string {
  const size = Math.abs(value)
  const short = size >= 100 ? Math.round(value) : size < 1e-6 ? 0 : Number(value.toPrecision(3))
  const sign = short < 0 ? '−' : ''
  return `${sign}${written(short)}${unit ? ` ${unit}` : ''}`
}
const shownAs =
  (setting: Setting, { unit }: Words) =>
  (value: number) =>
    isPercent(setting) ? `${value} %` : `${value < 0 ? '−' : ''}${written(value)}${unit ? ` ${unit}` : ''}`

function controlsOf(values: Values = {}, names?: Names): Control[] {
  const words = wordsOf(names)
  const settings = SETTINGS.filter((one) => isOpen(values, one)).map((setting) => {
    const value = usual(setting, values)
    // The usual range has the value of the course about in the middle.
    const most = isPercent(setting) ? 100 : Math.max(10, 2 * Math.abs(value))
    const from = values[`${setting}-min`] ?? (setting === 'room' ? 1 : value < 0 ? -most : 0)
    const line = lineOf({
      from,
      to: values[`${setting}-max`] ?? most,
      step: values[`${setting}-step`] ?? 1,
      start: value,
    })
    return number(setting, words.of[setting], {
      min: line.from,
      max: line.to,
      step: line.step,
      value: line.start,
      show: shownAs(setting, words),
    })
  })
  const runs = runsOf(values)
  return [
    { type: 'switch', property: 'on', name: 'simulation', on: false },
    ...settings,
    ...(values['open-runs'] === 1
      ? [
          {
            type: 'choice' as const,
            property: 'runs',
            name: 'number of runs',
            options: RUNS.map((many) => ({ value: `${many}`, label: `${many}` })),
            value: `${runs}`,
          },
        ]
      : []),
  ]
}
const runsOf = ({ runs = 1 }: Values = {}) =>
  RUNS.reduce((best, one) => (Math.abs(one - runs) < Math.abs(best - runs) ? one : best))

MACHINE.board = {
  about: (values: Values = {}, names?: Names) => {
    const words = wordsOf(names)
    const { amount, step, of } = words
    const uses = (setting: Setting) => isUsed(values, setting)
    const fixed = SETTINGS.filter((one) => uses(one) && !isOpen(values, one)).map(
      (one) => `${of[one]} ${shownAs(one, words)(usual(one, values))}`,
    )
    const limit = values.limit
    return [
      `A screen that works out a model step by step and draws a line for it. The line shows this: ${amount}. Each step is one ${step}, and a run has ${stepsOf(values)} steps.`,
      `These numbers are fixed: ${tidyList(fixed)}.`.replace(/^These.*: \.$/, ''),
      uses('grow') && uses('room') ? `The closer it comes to the ${of.room}, the slower it grows.` : '',
      uses('lose') && uses('rest') ? `The loss is a part of what is above the ${of.rest}.` : '',
      uses('harm') ? `Whether a ${step} is a bad one is drawn by chance.` : '',
      values.spread ? 'Growth and loss are drawn by chance, one by one.' : '',
      limit === undefined
        ? ''
        : `A dashed line marks the ${words.limit} at ${told(limit, words.unit)}. A run fails when it goes ${fallsBelow(values) ? 'below' : 'above'} it.`,
    ]
      .filter(Boolean)
      .join(' ')
  },
  controls: controlsOf,
  simulate: simulateBoards,
}

// --- The model ---

export type Rules = Record<Setting, number> & { hasRoom: boolean; spread: boolean; steps: number }
type Chance = () => number
/** What came and went over a whole run. */
export type Totals = Record<'add' | 'take' | 'grow' | 'lose' | 'harm', number>
export interface Run {
  amounts: number[]
  totals: Totals
}

/** From many draws on, the bell curve is as good. */
const MANY = 100
/** How far a draw lies from the middle, for a bell curve with a width of 1. */
const bell = (chance: Chance) => Math.sqrt(-2 * Math.log(1 - chance())) * Math.cos(2 * Math.PI * chance())

/** How many of `count` it hits, each with the same chance. */
function hits(count: number, share: number, chance: Chance): number {
  if (count <= 0 || share <= 0) return 0
  if (share >= 1) return count
  if (share > 0.5) return count - hits(count, 1 - share, chance)
  const mean = count * share
  if (count > MANY && mean > MANY) {
    const drawn = Math.round(mean + bell(chance) * Math.sqrt(mean * (1 - share)))
    return between(drawn, 0, count)
  }
  // A few out of many come as if from an endless number.
  if (count > 10 * MANY) return Math.min(count, comes(mean, chance))
  let hit = 0
  for (let i = 0; i < count; i++) if (chance() < share) hit++
  return hit
}
/** How many come, when `mean` come on average. */
function comes(mean: number, chance: Chance): number {
  if (mean <= 0) return 0
  if (mean > MANY) return Math.max(0, Math.round(mean + bell(chance) * Math.sqrt(mean)))
  let [many, left] = [0, chance()]
  for (const none = Math.exp(-mean); left > none; left *= chance()) many++
  return many
}

export function runOnce(rules: Rules, chance: Chance): Run {
  const { add, take, grow, lose, rest, room, harm, hasRoom, spread, steps } = rules
  // Something can cool to below 0, but there are no animals below 0.
  const least = Math.min(0, rest, rules.start)
  let now = spread ? Math.round(rules.start) : rules.start
  const totals: Totals = { add: 0, take: 0, grow: 0, lose: 0, harm: 0 }
  const amounts = [now]
  for (let step = 0; step < steps; step++) {
    const rate = (grow / 100) * (hasRoom ? 1 - now / room : 1)
    // Without enough room, more go than come.
    const born = !spread ? rate * now : rate < 0 ? -hits(now, -rate, chance) : comes(rate * now, chance)
    const grown = between(born, least - now, MOST - now - add)
    const above = now - rest
    const wanted = spread && !rest ? hits(now, lose / 100, chance) : (lose / 100) * above
    const lost = Math.min(wanted, now + grown + add - least)
    now += grown + add - lost
    const taken = Math.min(take, now - least)
    now -= taken
    const isBad = chance() < rules['harm-chance'] / 100
    const harmed = isBad ? (spread ? hits(now, harm / 100, chance) : (harm / 100) * now) : 0
    now -= harmed
    totals.add += add
    totals.take += taken
    totals.grow += grown
    totals.lose += lost
    totals.harm += harmed
    amounts.push(now)
  }
  return { amounts, totals }
}

const fallsBelow = (values: Values) => usual('start', values) >= values.limit!

export interface Result {
  runs: Run[]
  /** The mean of all runs for each step */
  mean: number[]
  end: number
  lowest: number
  highest: number
  /** In percent of the runs, or nothing without a limit */
  failed?: number
}

const meanOf = (numbers: readonly number[]) =>
  numbers.reduce((sum, value) => sum + value, 0) / numbers.length

export function simulate(rules: Rules, values: Values, many: number, seed: number): Result {
  const chance = chanceOf(seed)
  const runs = Array.from({ length: many }, () => runOnce(rules, chance))
  const mean = runs[0]!.amounts.map((_, step) => meanOf(runs.map(({ amounts }) => amounts[step]!)))
  const { limit } = values
  const fails = ({ amounts }: Run) =>
    fallsBelow(values)
      ? amounts.some((one) => one < limit! - 1e-9)
      : amounts.some((one) => one > limit! + 1e-9)
  return {
    runs,
    mean,
    end: mean.at(-1)!,
    lowest: meanOf(runs.map(({ amounts }) => Math.min(...amounts))),
    highest: meanOf(runs.map(({ amounts }) => Math.max(...amounts))),
    failed: limit === undefined ? undefined : (100 * runs.filter(fails).length) / many,
  }
}

// --- The board ---

/** What the board shows: this run, and the one before it. */
export interface Shown {
  now?: Result
  before?: Result
  /** Goes up with each run, so the model knows when to draw. */
  made: number
}
const SHOWN = new WeakMap<World, Map<string, Shown>>()
export const shownOn = (world: World, id: string): Shown => SHOWN.get(world)?.get(id) ?? { made: 0 }

const isBoard = ({ equipment }: Thing) => isSimulation(equipment)
const PARTS = ['add', 'take', 'grow', 'lose', 'harm'] as const

/** Up to eleven places of a line, for someone who cannot see it. */
export function placesOf(mean: readonly number[], { step, unit }: Words): string {
  const last = mean.length - 1
  const every = [1, 2, 5, 10, 20].find((one) => last / one <= 10) ?? 20
  const places = mean.flatMap((value, i) =>
    i === last || (i % every === 0 && last - i >= every / 2)
      ? [`${told(value, unit)} in ${step} ${i}`]
      : [],
  )
  return tidyList(places)
}

function simulateBoards(world: World): void {
  const boards = world.things.filter(isBoard)
  if (!boards.length) return
  const shown = new Map(boards.map(({ id }): [string, Shown] => [id, { made: 0 }]))
  SHOWN.set(world, shown)

  const read = ({ id, values = {} }: Thing, setting: Setting) =>
    isOpen(values, setting) ? Number(world.value(id, setting)) : usual(setting, values)
  const rulesOf = (board: Thing): Rules => ({
    ...(Object.fromEntries(SETTINGS.map((one) => [one, read(board, one)])) as Record<Setting, number>),
    hasRoom: isUsed(board.values ?? {}, 'room') && read(board, 'room') > 0,
    spread: Boolean(board.values?.spread),
    steps: stepsOf(board.values),
  })
  const costOf = (board: Thing) =>
    SETTINGS.reduce((sum, one) => {
      const each = board.values?.[`cost-${one}`] ?? 0
      return sum + each * Math.abs(read(board, one) - usual(one, board.values ?? {}))
    }, 0)
  const hasCost = ({ values = {} }: Thing) => SETTINGS.some((one) => values[`cost-${one}`])
  const seen = new Map<string, string>()
  const setting = (board: Thing) =>
    JSON.stringify([...SETTINGS.map((one) => read(board, one)), world.value(board.id, 'runs')])

  /** Keeps what checks can read, and says what a person would see. */
  const settle = (board: Thing): string => {
    const { id, values = {}, names } = board
    const words = wordsOf(names)
    const { now, before } = shown.get(id)!
    const keep = (property: string, value: number | undefined) =>
      world.setValue(id, property, value === undefined ? 'none' : tidy(value))
    keep('end', now?.end)
    keep('lowest', now?.lowest)
    keep('highest', now?.highest)
    keep('failed', now?.failed)
    keep('cost', costOf(board))
    keep('taken', now?.runs.length ?? 0)
    for (const part of PARTS)
      keep(`total-${part}`, now && meanOf(now.runs.map(({ totals }) => totals[part])))
    const many = now?.runs.length ?? 0
    const failed = (result: Result) =>
      result.failed === undefined
        ? ''
        : result.runs.length === 1
          ? result.failed
            ? `it went ${fallsBelow(values) ? 'below' : 'above'} the ${words.limit}`
            : `it stayed ${fallsBelow(values) ? 'above' : 'below'} the ${words.limit}`
          : `${told(result.failed)} % of the runs went ${fallsBelow(values) ? 'below' : 'above'} the ${words.limit}`
    const line = now
      ? [
          `${many > 1 ? `the mean of ${many} runs` : 'the line'} for ${words.amount} is at ${placesOf(now.mean, words)}`,
          failed(now),
        ]
      : ['no line yet']
    const last = before
      ? [
          `the run before ended at ${told(before.end, words.unit)}${failed(before) ? `, and ${failed(before)}` : ''}`,
        ]
      : []
    const cost = hasCost(board)
      ? `the price of this plan, in ${words.money}, is ${told(costOf(board))}`
      : ''
    // A close look tells more than the message after a run.
    const { values: given = {} } = board
    const flows = now
      ? PARTS.filter((part) => isUsed(given, part)).map(
          (part) => `${words.of[part]} ${told(world.value(id, `total-${part}`) as number, words.unit)}`,
        )
      : []
    const more = now
      ? [
          `the lowest point is ${told(now.lowest, words.unit)} and the highest ${told(now.highest, words.unit)}`,
          flows.length ? `added up over the whole run: ${tidyList(flows)}` : '',
        ]
      : []
    world.setNote(id, [...line, ...more, ...last, cost].filter(Boolean).join('; '))
    return [...(now ? [...line, ...last] : []), cost]
      .filter(Boolean)
      .map((one) => `${one[0]!.toUpperCase()}${one.slice(1)}.`)
      .join(' ')
  }
  for (const board of boards) {
    seen.set(board.id, setting(board))
    settle(board)
  }

  world.addEffect(({ action, target }): Consequence | undefined => {
    const board = boards.find(({ id }) => id === target)
    if (!board || !['set', 'switch-on'].includes(action)) return undefined
    const { id, values = {} } = board
    const now = setting(board)
    const changed = seen.get(id) !== now
    seen.set(id, now)
    if (action === 'set' && !changed) return undefined
    const state = shown.get(id)!
    const cleared = action !== 'switch-on' && state.now !== undefined
    // The last line stays, so two runs can be compared.
    if (state.now) state.before = state.now
    state.now = undefined
    if (action === 'switch-on') {
      state.made++
      const many = values['open-runs'] === 1 ? Number(world.value(id, 'runs')) : runsOf(values)
      state.now = simulate(rulesOf(board), values, many, (values.seed ?? 1) * 1000 + state.made)
    } else if (world.value(id, 'on') === true) world.setValue(id, 'on', false)
    const words = settle(board)
    const message = cleared
      ? `The line is a pale one now, to compare the next run with. ${action === 'set' ? 'Switch the simulation on for a new run. ' : ''}${words}`
      : words
    return message.trim() ? { message: message.trim() } : undefined
  })
}
