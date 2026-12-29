import type { Equipment, Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { choice, runModels, useTools, type Model, type Tried } from '../lab/model-table'
import { SIGNS, wobble } from './care'
import { rounded, within } from './logger'

// Thermometer, watch, blood pressure cuff and oxygen sensor for the manikins in the clinic. No three.js here.
// docs/environments/clinic.md says what they leave out and where the numbers come from.

/** How much higher the numbers come out when the arm hangs down, in mmHg */
export const HANGING = { systolic: 7, diastolic: 4 }
/** Seconds that a learner counts */
const COUNT_FOR: Record<string, number> = { 'quarter-minute': 15, 'half-minute': 30, 'full-minute': 60 }
/** The lower number stays at least this far below the upper one, in mmHg */
const GAP = 15
/** What each manikin's readings are written on */
export const RECORDS = { 'bedside-record': 'training-manikin', 'second-record': 'second-manikin' }

const RECORD = (which: string): Equipment => ({
  name: `${which} record`,
  about:
    'A board on the wall over the cabinet. It keeps the last reading of each sign, and asks which one you want to repeat.',
  controls: [
    {
      type: 'choice',
      property: 'repeat',
      name: 'reading to repeat',
      options: [
        { value: 'none', label: 'none' },
        ...['temperature', 'pulse', 'breathing', 'pressure', 'oxygen'].map((value) => ({
          value,
          label: value === 'pressure' ? 'blood pressure' : value,
        })),
      ],
      value: 'none',
    },
  ],
})

export const VITALS = {
  'digital-thermometer': {
    name: 'thermometer',
    about:
      'A thin thermometer with a small display. Its tip goes under the tongue, with a new plastic cover for each patient.',
    movable: true,
  },
  'pulse-watch': {
    name: 'watch',
    about:
      'A watch that counts seconds. To count the pulse you lay two fingers on the inside of the wrist. To count breaths you watch the chest go up and down.',
    movable: true,
    controls: [
      choice('counting', 'sign to count', ['pulse', 'breathing']),
      {
        type: 'choice',
        property: 'count-for',
        name: 'counting time',
        options: Object.entries(COUNT_FOR).map(([value, seconds]) => ({
          value,
          label: `${seconds} seconds`,
        })),
        value: 'half-minute',
      },
    ],
  },
  'pressure-cuff': {
    name: 'blood pressure cuff',
    about:
      'A cuff with a small monitor. It goes around the bare upper arm, fills with air by itself and shows two numbers.',
    movable: true,
  },
  'finger-sensor': {
    name: 'oxygen sensor',
    about:
      'A clip for the finger. It shines light through the fingertip and works out how much oxygen the blood carries.',
    movable: true,
  },
  'bedside-record': RECORD('first'),
  'second-record': RECORD('second'),
} satisfies Record<string, Equipment>

/** What a manikin lets the learner do with them */
export const TO_MEASURE: Equipment['accepts'] = [
  { with: 'digital-thermometer', action: 'measure', label: 'Take the temperature of the {thing}' },
  {
    with: 'pulse-watch',
    action: 'measure',
    label: 'Count the pulse or the breaths of the {thing} with the {tool}',
  },
  { with: 'pressure-cuff', action: 'measure', label: 'Take the blood pressure of the {thing}' },
  { with: 'finger-sensor', action: 'measure', label: 'Put the {tool} on a finger of the {thing}' },
]

/** Where only one number of the blood pressure is given, the other one follows in the usual proportion. */
function withBothNumbers(values: Values = {}): Values {
  const both = { ...values }
  const share = SIGNS.diastolic!.usual / SIGNS.systolic!.usual
  for (const odd of ['', 'odd-']) {
    const [upper, lower] = [values[`${odd}systolic`], values[`${odd}diastolic`]]
    if (upper !== undefined) both[`${odd}diastolic`] ??= upper * share
    else if (lower !== undefined) both[`${odd}systolic`] = lower / share
  }
  return both
}

/** What the tools show at the nth time that a sign is taken, from 0. An odd reading comes back until it is doubted. */
export function taken(sign: string, given: Values = {}, nth = 0, isDoubted = false, patient = 0): number {
  const values = withBothNumbers(given)
  const { usual, digits, spread, range } = SIGNS[sign]!
  const odd = values[`odd-${sign}`]
  if (odd !== undefined && !isDoubted) return rounded(within(odd, usual, ...range), digits)
  const place = 100 + 1000 * Object.keys(SIGNS).indexOf(sign) + 500 * patient + nth
  return rounded(
    within(
      within(values[sign], usual, ...range) + spread * wobble(values.seed ?? 1, place),
      usual,
      ...range,
    ),
    digits,
  )
}

export function simulateVitals(world: World): void {
  /** How often each sign was taken, and its last reading, by manikin */
  const times = new Map<string, number>()
  const written = new Map<string, Map<string, string>>()
  /** The signs that the learner marked to repeat after reading them */
  const doubted = new Set<string>()
  const next = (id: string, sign: string) => {
    const key = `${id} ${sign}`
    const nth = times.get(key) ?? 0
    times.set(key, nth + 1)
    const { values, equipment } = world.thing(id)
    const patient = Object.values(RECORDS).indexOf(equipment as 'training-manikin')
    return { value: taken(sign, values, nth, doubted.has(key), patient), nth }
  }
  const manikinOf = (record: string) =>
    world.things.find((thing) => thing.equipment === RECORDS[record as keyof typeof RECORDS])?.id
  world.addEffect(({ action, target, property, value }) => {
    if (action !== 'set' || property !== 'repeat') return undefined
    const manikin = manikinOf(world.thing(target).equipment ?? '')
    for (const sign of value === 'pressure' ? ['systolic', 'diastolic'] : [value]) {
      const key = `${manikin} ${sign}`
      if (times.has(key)) doubted.add(key)
    }
    return undefined
  })
  const write = (id: string, line: string, text: string) => {
    const lines = written.get(id) ?? new Map<string, string>()
    written.set(id, lines.set(line, text))
  }

  const temperature = ({ id }: Model): Tried => {
    const { value } = next(id, 'temperature')
    const text = `${value.toFixed(1)} °F`
    write(id, 'temperature', text)
    return {
      message: `It beeps when it is done. It shows ${text}.`,
      readings: [{ property: 'temperature', value, text }],
    }
  }
  const counted = ({ id }: Model, watch: Model): Tried => {
    const sign = String(world.value(watch.id, 'counting'))
    const seconds = COUNT_FOR[String(world.value(watch.id, 'count-for'))]!
    // Whole beats are counted, so a short count can only give a few different rates.
    const count = Math.round((next(id, sign).value * seconds) / 60)
    const value = (count * 60) / seconds
    const [one, many] = sign === 'pulse' ? ['beat', 'beats'] : ['breath', 'breaths']
    const text = `${value} ${many} a minute`
    write(id, sign, text)
    const tally = `${count} ${count === 1 ? one : many} in ${seconds} seconds`
    return {
      message: `You count ${tally}.${seconds === 60 ? '' : ` Times ${60 / seconds}, that is ${value} in a minute.`}`,
      readings: [
        { property: `${sign}-count`, value: count, text: tally },
        { property: sign, value, text },
      ],
      setup: `counted for ${seconds} s`,
    }
  }
  const pressure = ({ id }: Model): Tried => {
    const isHanging = world.value(id, 'arm') === 'hanging-down'
    const { value: upper, nth } = next(id, 'systolic')
    const { value: lower } = next(id, 'diastolic')
    const [systolic, diastolic] = [
      upper + (isHanging ? HANGING.systolic : 0),
      Math.min(lower, upper - GAP) + (isHanging ? HANGING.diastolic : 0),
    ]
    write(id, 'blood pressure', `${systolic} over ${diastolic} mmHg`)
    return {
      message: `${nth ? 'You let the arm rest for a minute first. ' : ''}The cuff fills, gets tight, and lets the air out slowly. It shows ${systolic} over ${diastolic}.`,
      readings: [
        { property: 'systolic', value: systolic, text: `${systolic} mmHg, the upper number` },
        { property: 'diastolic', value: diastolic, text: `${diastolic} mmHg, the lower number` },
      ],
      setup: isHanging ? 'with the arm hanging down' : 'with the arm on a pillow',
    }
  }
  const oxygen = ({ id }: Model): Tried => {
    const { value } = next(id, 'oxygen')
    write(id, 'oxygen', `${value} %`)
    return {
      message: `You wait until the number stands still. It shows ${value} %.`,
      readings: [{ property: 'oxygen', value, text: `${value} %` }],
    }
  }
  useTools(
    world,
    Object.fromEntries(
      Object.values(RECORDS).flatMap((manikin) => [
        [`digital-thermometer > ${manikin}`, { try: temperature }],
        [`pulse-watch > ${manikin}`, { try: counted }],
        [`pressure-cuff > ${manikin}`, { try: pressure }],
        [`finger-sensor > ${manikin}`, { try: oxygen }],
      ]),
    ),
  )

  runModels(world, VITALS, ({ id, equipment, show, say }) => {
    if (equipment === 'pulse-watch')
      return say(
        `it is set to count the ${world.value(id, 'counting') === 'pulse' ? 'pulse' : 'breaths'} for ${COUNT_FOR[String(world.value(id, 'count-for'))]} seconds`,
      )
    if (!Object.hasOwn(RECORDS, equipment)) return
    const manikin = manikinOf(equipment)
    const lines = [...(written.get(manikin ?? '') ?? [])].map(([name, text]) => `${name} ${text}`)
    const again = String(world.value(id, 'repeat')).replace('pressure', 'blood pressure')
    show({ lines: lines.join('\n') })
    say(
      `${lines.length ? `it says ${lines.join(', ')}` : 'nothing is written on it yet'}. ${again === 'none' ? 'No reading is marked to repeat' : `Marked to repeat: ${again}`}`,
    )
  })
}
