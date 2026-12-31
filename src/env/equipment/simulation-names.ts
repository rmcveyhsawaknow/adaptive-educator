import type { World } from '../interaction/world'
import type { Catalog, Equipment } from './outfit'

// What a course can write about a simulation board. The content check reads it too, so it imports only types.

export const SIMULATION = 'simulation-board'

/** What a course can fix, or leave to the learner. */
export const SETTINGS = [
  'start',
  'add',
  'take',
  'grow',
  'lose',
  'rest',
  'room',
  'harm',
  'harm-chance',
] as const
export type Setting = (typeof SETTINGS)[number]
/** What a course can name besides the settings. */
export const WORDS = ['amount', 'step', 'unit', 'money', 'limit'] as const

export const isSimulation = (equipment = ''): boolean => equipment === SIMULATION

/**
 * How the board works. `simulation.ts` fills this in. It is a download of its own, which `openWorld` starts when a lab
 * uses the board: each room has the catalog, and has no space left for the model.
 */
export const MACHINE: {
  board?: Pick<Equipment, 'controls'> & {
    about: Exclude<Equipment['about'], string>
    simulate: (world: World) => void
  }
} = {}
export const SIMULATIONS: Catalog = {
  [SIMULATION]: {
    name: 'simulation board',
    about: (values, names) =>
      MACHINE.board?.about(values, names) ?? 'A screen that works out a model step by step.',
    controls: (values, names) => {
      const { controls = [] } = MACHINE.board ?? {}
      return typeof controls === 'function' ? controls(values, names) : controls
    },
  },
}

const PERCENT: readonly Setting[] = ['lose', 'harm', 'harm-chance']

/** What is wrong with the values and names of a board, each with the field it is about. */
export function problemsOf(
  values: Record<string, number> = {},
  names: Record<string, string> = {},
): { at: ['values' | 'names', string]; message: string }[] {
  const found: ReturnType<typeof problemsOf> = []
  const about = (key: string, message: string) => found.push({ at: ['values', key], message })
  const own = new Set(['steps', 'seed', 'limit', 'spread', 'runs', 'open-runs'])
  for (const key of Object.keys(values)) {
    if (own.has(key)) continue
    if ((SETTINGS as readonly string[]).includes(key)) continue
    const setting = SETTINGS.find((one) =>
      [`open-${one}`, `${one}-min`, `${one}-max`, `${one}-step`, `cost-${one}`].includes(key),
    )
    if (!setting) about(key, 'A simulation board has no such value')
    else if (values[`open-${setting}`] !== 1)
      about(key, `This only works with "open-${setting}": 1, so that the learner can change it`)
  }
  for (const setting of SETTINGS) {
    if (values[`open-${setting}`] !== 1) continue
    const value = values[setting]
    if (value === undefined) {
      about(`open-${setting}`, `Say where it starts, with "${setting}"`)
      continue
    }
    const from = values[`${setting}-min`]
    const steps = (value - (from ?? 0)) / (values[`${setting}-step`] ?? 1)
    if (value < (from ?? -Infinity) || value > (values[`${setting}-max`] ?? Infinity))
      about(setting, 'It has to lie between its min and max')
    else if (Math.abs(steps - Math.round(steps)) > 1e-6)
      about(setting, `It has to be a whole number of steps from "${setting}-min"`)
    const [most, step] = [values[`${setting}-max`], values[`${setting}-step`] ?? 1]
    if (step <= 0) about(`${setting}-step`, 'It has to be above 0')
    const room =
      ((most ?? (PERCENT.includes(setting) || setting === 'grow' ? 100 : (from ?? 0))) - (from ?? 0)) / step
    if (Math.abs(room - Math.round(room)) > 1e-6)
      about(`${setting}-step`, 'The steps have to end on the max, which is 100 for a percentage unless set')
  }
  for (const setting of SETTINGS)
    if (setting !== 'start' && setting !== 'rest' && (values[setting] ?? 0) < 0)
      about(setting, 'It can\'t be below 0. What goes has settings of its own: "take" and "lose"')
  for (const setting of PERCENT)
    if ((values[setting] ?? 0) > 100 || (values[`${setting}-max`] ?? 0) > 100)
      about(setting, "It can't be above 100 percent")
  if (![1, 10, 100].includes(values.runs ?? 1)) about('runs', 'It can be 1, 10 or 100')
  const { steps = 20, limit } = values
  if (!Number.isInteger(steps) || steps < 1 || steps > 200)
    about('steps', 'It has to be a whole number up to 200')
  if (values.room !== undefined && values.room <= 0) about('room', 'It has to be above 0')
  if ((values['room-min'] ?? 1) <= 0) about('room-min', 'It has to be above 0')
  if (limit !== undefined && limit <= 0 && values.rest === undefined)
    about('limit', 'Nothing goes below 0, so this never fails. Use 1 for the last one')
  if (values.spread)
    for (const setting of ['start', 'add', 'take'] as const)
      for (const key of [setting, `${setting}-min`, `${setting}-max`, `${setting}-step`])
        if (!Number.isInteger(values[key] ?? 0))
          about(key, 'With "spread" it is about whole things, so it has to be a whole number')
  if (values['harm'] !== undefined && values['harm-chance'] === undefined)
    about('harm', 'Say how often it strikes, with "harm-chance"')
  if (values['harm-chance'] !== undefined && values['harm'] === undefined)
    about('harm-chance', 'Say how much is lost then, with "harm"')
  if (values.spread && values.rest !== undefined)
    about('spread', 'Only what is counted can come and go one by one, and that does not go back to a level')
  if (!values.spread && !values['harm-chance'] && ((values.runs ?? 1) > 1 || values['open-runs']))
    about(values.runs === undefined ? 'open-runs' : 'runs', 'Without chance, all runs are the same')
  for (const key of Object.keys(names))
    if (![...SETTINGS, ...WORDS].includes(key as Setting))
      found.push({ at: ['names', key], message: 'A simulation board has nothing with this name' })
  return found
}
