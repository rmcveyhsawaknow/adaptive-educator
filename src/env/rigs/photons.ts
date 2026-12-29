import type { Equipment, Values } from '../equipment/outfit'
import type { Control, World } from '../interaction/world'
import { number, runModels } from '../lab/model-table'
import { asText, logRigs, nothing, rounding, TO_LOG, within } from './logger'

// Single photons in an interferometer, and a key that is shared with photons. No three.js here.
// docs/environments/research-lab.md says what each model leaves out.

/** In nm. This much more path is one full turn of the phase. */
export const WAVE = 800
const RATES: Record<string, number> = { ten: 10, hundred: 100, thousand: 1000, 'ten-thousand': 10000 }
export const rateOf = (value: unknown) => RATES[String(value)] ?? 1000

/** Always the same numbers from 0 to 1 for the same seed */
export function dice(seed: number): () => number {
  let state = Math.round(seed) | 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

/** A number from a text, so that other settings draw other chances */
const seedOf = (words: string) => {
  let seed = 7
  for (const letter of words) seed = (Math.imul(seed, 31) + letter.charCodeAt(0)) | 0
  return seed
}

// --- One photon at a time ---

export interface Setup {
  source: string
  first: boolean
  second: boolean
  /** In degrees, of the plate in the upper path */
  phase: number
  /** In nm, what the upper path is longer than it should be */
  extra: number
  halfWave: number
  marker: boolean
  /** "none", or "at-45" for the angle of the polarizers in front of both detectors */
  polarizer: string
  block: string
  /** From 0 to 1: how well the two paths lie on each other */
  overlap: number
}
type Pair = readonly [re: number, im: number]

/** The chance that a photon clicks at detector 1 and at detector 2 */
export function clicks(setup: Setup): [number, number] {
  const turn = (2 * setup.halfWave * Math.PI) / 180
  // The polarization in each path: how much along 0° and how much along 90°
  const start = [Math.cos(turn), Math.sin(turn)]
  const angle = ((setup.phase + (360 * setup.extra) / WAVE) * Math.PI) / 180
  const half = setup.first ? Math.SQRT1_2 : 1
  // A splitter sends half on and half to the side, and what goes to the side gets a quarter of a turn.
  const upper: Pair =
    setup.first && setup.block !== 'upper' ? [-half * Math.sin(angle), half * Math.cos(angle)] : [0, 0]
  const lower: Pair = setup.block === 'lower' ? [0, 0] : [half, 0]
  const marked = setup.marker ? [start[1]!, start[0]!] : start
  const axis =
    setup.polarizer === 'none' ? undefined : (Number(setup.polarizer.replace('at-', '')) * Math.PI) / 180
  const directions =
    axis === undefined
      ? [
          [1, 0],
          [0, 1],
        ]
      : [[Math.cos(axis), Math.sin(axis)]]
  const chances: [number, number] = [0, 0]
  for (const [x, y] of directions as [number, number][]) {
    const [u, l] = [marked[0]! * x + marked[1]! * y, start[0]! * x + start[1]! * y]
    const [ur, ui, lr] = [upper[0] * u, upper[1] * u, lower[0] * l]
    const [alone, other] = [ur * ur + ui * ui, lr * lr]
    if (!setup.second) {
      chances[0] += alone
      chances[1] += other
      continue
    }
    // To detector 1 the lower path turns by a quarter, and to detector 2 the upper one does.
    const mixed = 2 * setup.overlap * ui * lr
    chances[0] += (alone + other + mixed) / 2
    chances[1] += (alone + other - mixed) / 2
  }
  return chances.map((chance) => Math.min(1, Math.max(0, chance))) as [number, number]
}

/** What the counters show after one second */
export function count(source: string, [one, two]: readonly [number, number], sent: number, seed: number) {
  const next = dice(seed)
  const counts = { 'detector-1': 0, 'detector-2': 0, both: 0 }
  // A pulse of the laser has one photon on average, and at times none or several.
  const [p1, p2] = source === 'dim-laser' ? [1 - Math.exp(-one), 1 - Math.exp(-two)] : [one, two]
  for (let i = 0; i < sent; i++) {
    if (source === 'dim-laser') {
      const [a, b] = [next() < p1, next() < p2]
      if (a) counts['detector-1']++
      if (b) counts['detector-2']++
      if (a && b) counts.both++
    } else {
      const at = next()
      if (at < p1) counts['detector-1']++
      else if (at < p1 + p2) counts['detector-2']++
    }
  }
  return counts
}

/** How far the upper path is off, from -400 to 400 nm. A full wave more or less changes nothing. */
export const errorOf = (extra: number) => {
  const rest = (((extra + WAVE / 2) % WAVE) + WAVE) % WAVE
  return rest - WAVE / 2 || 0
}
const driftOf = (values: Values = {}) => 10 * Math.round(within(values.drift, 0, -390, 390) / 10)

const COUNTS = {
  'detector-1': { name: 'detector 1', unit: 'clicks', digits: 0 },
  'detector-2': { name: 'detector 2', unit: 'clicks', digits: 0 },
  both: { name: 'both at the same moment', unit: 'times', digits: 0 },
}

// --- A key from photons ---

const BASES = ['upright', 'diagonal'] as const
type Basis = (typeof BASES)[number]
export interface Photon {
  bit: number
  sent: Basis
  read: Basis
  got: number
  /** Both used the same direction. */
  isKept: boolean
  isCompared: boolean
}
export interface KeySetup {
  photons: number
  sender: string
  receiver: string
  listener: string
  /** Percent of the kept bits that the two compare */
  compare: number
  /** Percent of the bits that flip on the way without a listener */
  noise: number
  seed: number
}

export function shareKey(setup: KeySetup): Photon[] {
  const next = dice(setup.seed)
  const pick = (choice: string): Basis => {
    const by = next() < 0.5 ? 'upright' : 'diagonal'
    return choice === 'upright' || choice === 'diagonal' ? choice : by
  }
  return Array.from({ length: setup.photons }, () => {
    const bit = next() < 0.5 ? 0 : 1
    const sent = pick(setup.sender)
    let [now, direction] = [bit, sent]
    // Reading it in the other direction gives 0 or 1 by chance, and the photon leaves as it was read.
    const measure = (basis: Basis) => {
      const byChance = next() < 0.5 ? 0 : 1
      if (basis !== direction) now = byChance
      direction = basis
      return now
    }
    const tap = pick(setup.listener)
    if (setup.listener === 'none') next()
    else measure(tap)
    if (next() * 100 < setup.noise) now = 1 - now
    const read = pick(setup.receiver)
    const got = measure(read)
    const isKept = read === sent
    return { bit, sent, read, got, isKept, isCompared: next() * 100 < setup.compare && isKept }
  })
}
/** The first photons in one value, so that the screen shows the same ones as the text */
const writtenOut = (photons: readonly Photon[]) =>
  photons.map(({ bit, sent, read, got }) => `${bit} ${sent} ${got} ${read}`).join(', ')
export const photonsOf = (value: unknown) =>
  String(value)
    .split(', ')
    .flatMap((words) => {
      const [bit, sent, got, read] = words.split(' ')
      if (!read) return []
      return [
        {
          bit: Number(bit),
          sent: sent as Basis,
          got: Number(got),
          read: read as Basis,
          isKept: sent === read,
        },
      ]
    })
const LISTENERS = ['none', 'random', 'upright']
const KEY = {
  kept: { name: 'bits with the same direction', unit: '', digits: 0 },
  compared: { name: 'bits compared', unit: '', digits: 0 },
  errors: { name: 'of them different', unit: '', digits: 0 },
  'error-rate': { name: 'error rate', unit: '%', digits: 1 },
  'key-length': { name: 'bits left for the key', unit: '', digits: 0 },
}

// --- What a learner finds in the room ---

const place = (property: string, name: string, isIn: boolean): Control => ({
  type: 'choice',
  property,
  name,
  options: [
    { value: 'in', label: 'in' },
    { value: 'out', label: 'out' },
  ],
  value: isIn ? 'in' : 'out',
})
const directions = (property: string, name: string): Control => ({
  type: 'choice',
  property,
  name,
  options: [
    { value: 'random', label: 'random for each photon' },
    { value: 'upright', label: 'always upright' },
    { value: 'diagonal', label: 'always diagonal' },
  ],
  value: 'random',
})

export const PHOTONS = {
  'laser-goggles': {
    name: 'laser goggles',
    about:
      'Goggles with green filters. A label on them says that they stop light of 800 nanometers, which is the light of the photon bench. Goggles for another laser may not.',
    wearable: true,
  },
  'photon-bench': {
    name: 'photon bench',
    about:
      'A heavy metal table with a grid of holes. A source on the left sends light of 800 nanometers. A first splitter, a half-silvered mirror, parts it into an upper path, at the back, and a lower one, at the front. Each path has a mirror, and the paths meet at a second splitter. Behind it are detector 1 and detector 2. A detector clicks when light arrives, at most once for each photon or pulse sent. In the upper path stand a glass plate that you tilt to change the phase, and a mirror on a fine screw that makes the path longer or shorter. The light starts out polarized at 0°. A half-wave plate after the source turns that by twice its own angle. A second plate can go into the upper path to mark it: it turns light at 0° to 90°. A polarizer in front of each detector lets through only the part of the light along its own angle. A card can block one path. The light is invisible, and the lines on the table show where it runs. Each reading with the data logger counts a new second.',
    needs: {
      gear: ['laser-goggles'],
      why: 'You cannot see light of 800 nanometers, so nothing warns you of a stray beam, and it can harm your eye.',
    },
    controls: [
      { type: 'switch', property: 'on', name: 'source', on: false },
      {
        type: 'choice',
        property: 'source',
        name: 'kind of light',
        options: [
          { value: 'single-photons', label: 'one photon at a time' },
          { value: 'dim-laser', label: 'dim laser pulses, with one photon on average and often none' },
        ],
        value: 'single-photons',
      },
      {
        type: 'choice',
        property: 'rate',
        name: 'number sent in a second',
        options: Object.entries(RATES).map(([value, rate]) => ({
          value,
          label: rate.toLocaleString('en-US'),
        })),
        value: 'thousand',
      },
      place('first-splitter', 'first splitter', true),
      place('second-splitter', 'second splitter', true),
      number('phase', 'phase of the glass plate', { min: 0, max: 360, step: 15, value: 0, unit: '°' }),
      number('trim', 'fine screw of the upper mirror', {
        min: -400,
        max: 400,
        step: 10,
        value: 0,
        unit: 'nm',
      }),
      {
        type: 'choice',
        property: 'block',
        name: 'path that a card blocks',
        options: [
          { value: 'none', label: 'none' },
          { value: 'upper', label: 'the upper path' },
          { value: 'lower', label: 'the lower path' },
        ],
        value: 'none',
      },
      number('half-wave', 'half-wave plate after the source', {
        min: 0,
        max: 90,
        step: 7.5,
        value: 0,
        unit: '°',
      }),
      place('marker', 'plate that marks the upper path', false),
      {
        type: 'choice',
        property: 'polarizer',
        name: 'polarizers in front of the detectors',
        options: [
          { value: 'none', label: 'none' },
          ...[0, 45, 90, 135].map((angle) => ({ value: `at-${angle}`, label: `${angle}°` })),
        ],
        value: 'none',
      },
    ],
    accepts: [TO_LOG],
  },
  'key-bench': {
    name: 'key bench',
    about:
      'Two closed boxes, one of the sender and one of the receiver, with a long coil of glass fiber between them. The sender gives each photon a bit, written in one of two directions, upright or diagonal. The receiver reads it in one of the two. Later they tell each other the directions, never the bits, and keep only the photons for which both used the same one. Of those they compare some openly, and throw the compared ones away. No light leaves the boxes.',
    controls: (values: Values = {}) => [
      { type: 'switch', property: 'on', name: 'link', on: false },
      number('photons', 'photons to send', { min: 100, max: 4000, step: 100, value: 1000 }),
      directions('sender-basis', 'direction of the sender'),
      directions('receiver-basis', 'direction of the receiver'),
      number('compare', 'part of the kept bits to compare', {
        min: 10,
        max: 90,
        step: 10,
        value: 50,
        unit: '%',
      }),
      ...(values.listener === undefined
        ? [
            {
              type: 'choice' as const,
              property: 'listener',
              name: 'listener on the fiber',
              options: [
                { value: 'none', label: 'nobody' },
                { value: 'random', label: 'one who reads each photon in a random direction' },
                { value: 'upright', label: 'one who always reads upright' },
              ],
              value: 'none',
            },
          ]
        : []),
      {
        type: 'choice',
        property: 'decision',
        name: 'decision about the key',
        options: [
          { value: 'not-made-yet', label: 'not made yet' },
          { value: 'use-it', label: 'use it' },
          { value: 'throw-it-away', label: 'throw it away' },
        ],
        value: 'not-made-yet',
      },
    ],
    accepts: [TO_LOG],
  },
} satisfies Record<string, Equipment>

type Read = (property: string) => unknown
export const setupOf = (read: Read, values?: Values): Setup => ({
  source: String(read('source')),
  first: read('first-splitter') === 'in',
  second: read('second-splitter') === 'in',
  phase: Number(read('phase')),
  extra: Number(read('trim')) + driftOf(values),
  halfWave: Number(read('half-wave')),
  marker: read('marker') === 'in',
  polarizer: String(read('polarizer')),
  block: String(read('block')),
  overlap: within(values?.overlap, 100, 50, 100) / 100,
})
export const keyOf = (read: Read, values: Values = {}, runs = 0): KeySetup => ({
  photons: Number(read('photons')),
  sender: String(read('sender-basis')),
  receiver: String(read('receiver-basis')),
  listener:
    values.listener === undefined
      ? String(read('listener'))
      : LISTENERS[within(Math.round(values.listener), 0, 0, 2)]!,
  compare: Number(read('compare')),
  noise: within(values.noise, 0, 0, 25),
  seed: (values.seed ?? 1) * 1000 + runs,
})

/** What stands on the photon bench, for the notebook and for someone who cannot see it */
const standing = (read: Read) => {
  const plate = Number(read('half-wave'))
  return [
    read('source') === 'dim-laser' ? 'dim laser pulses' : 'single photons',
    `${rateOf(read('rate')).toLocaleString('en-US')} in a second`,
    `first splitter ${read('first-splitter')}`,
    `second splitter ${read('second-splitter')}`,
    `phase ${read('phase')}°`,
    `screw at ${read('trim')} nm`,
    ...(read('block') === 'none' ? [] : [`${read('block')} path blocked`]),
    ...(plate ? [`half-wave plate at ${plate}°`] : []),
    ...(read('marker') === 'in' ? ['upper path marked by a plate at 45°'] : []),
    ...(read('polarizer') === 'none'
      ? []
      : [`polarizers at ${String(read('polarizer')).replace('at-', '')}°`]),
  ].join(', ')
}

export function simulatePhotons(world: World): void {
  /** Each time a source or a link is switched on, chance falls anew. */
  const runs = new Map<string, number>()
  const decisions = new Map<string, string>()
  /** The last count of each bench, as looking around works everything out again */
  const counts = new Map<string, { key: string; found: ReturnType<typeof count> }>()
  let isCleared = false
  const reader =
    (id: string): Read =>
    (property) =>
      world.value(id, property)
  world.addEffect(({ action, target }) => {
    if (action === 'switch-on') runs.set(target, (runs.get(target) ?? 0) + 1)
    return undefined
  })
  const countNow = (id: string) => {
    const { values } = world.thing(id)
    const get = reader(id)
    const key = `${values?.seed ?? 1} ${runs.get(id) ?? 0} ${standing(get)}`
    if (counts.get(id)?.key !== key) {
      const setup = setupOf(get, values)
      const found = count(setup.source, clicks(setup), rateOf(get('rate')), seedOf(key))
      counts.set(id, { key, found })
    }
    return counts.get(id)!.found
  }
  // A reading counts a new second, and this comes before the data logger writes it down.
  world.addEffect(({ action, target }) => {
    if (action !== 'measure' || world.thing(target).equipment !== 'photon-bench') return undefined
    runs.set(target, (runs.get(target) ?? 0) + 1)
    for (const [property, clicked] of Object.entries(countNow(target)))
      world.setValue(target, property, clicked)
    return undefined
  })
  world.addGuard(({ action, target, property, value }) =>
    action === 'set' &&
    property === 'decision' &&
    value === 'use-it' &&
    world.value(target, 'key-length') === 0
      ? { message: 'There is nothing to use. The key has no bits.' }
      : null,
  )
  world.addGuard(({ action, target, property, value }) =>
    action === 'set' &&
    property === 'decision' &&
    value !== 'not-made-yet' &&
    world.thing(target).equipment === 'key-bench' &&
    world.value(target, 'on') !== true
      ? { message: 'Switch the link on first. There is no key to decide about.' }
      : null,
  )
  logRigs(world, {
    'photon-bench': {
      channels: COUNTS,
      setup: (rig) => standing(reader(rig.id)),
      refuse: (rig) => (world.value(rig.id, 'on') === true ? undefined : 'Switch the source on first.'),
    },
    'key-bench': {
      channels: KEY,
      setup: (rig) =>
        `${rig.read('photons')} photons, sender ${world.value(rig.id, 'sender-basis')}, receiver ${world.value(rig.id, 'receiver-basis')}, ${listenerOf(rig.id)}${rig.read('compare')}% compared`,
      refuse: (rig) => (world.value(rig.id, 'on') === true ? undefined : 'Switch the link on first.'),
    },
  })
  /** Only one that the learner set. One that the lab hides stays hidden. */
  const listenerOf = (id: string) =>
    world.thing(id).values?.listener === undefined ? `listener ${world.value(id, 'listener')}, ` : ''
  const [counted, shared] = [rounding(COUNTS), rounding(KEY)]
  runModels(world, PHOTONS, ({ id, equipment, show, say }) => {
    const { values } = world.thing(id)
    const get = reader(id)
    const isOn = get('on') === true
    if (equipment === 'photon-bench') {
      const setup = setupOf(get, values)
      show({ 'path-error': errorOf(setup.extra) })
      if (!isOn) {
        show(nothing(COUNTS))
        return say(`the source is off. It is set to ${standing(get)}`)
      }
      const shown = counted(countNow(id))
      show(shown)
      return say(
        `in one second detector 1 clicks ${shown['detector-1']} times, detector 2 ${shown['detector-2']} times, and both at the same moment ${shown.both} times. The bench has ${standing(get)}`,
      )
    }
    if (equipment !== 'key-bench') return
    const setup = keyOf(get, values, runs.get(id))
    // Another key needs another decision.
    const key = `${isOn} ${JSON.stringify(setup)}`
    if (decisions.has(id) && decisions.get(id) !== key) {
      if (get('decision') !== 'not-made-yet') isCleared = true
      show({ decision: 'not-made-yet' })
    }
    decisions.set(id, key)
    if (!isOn) {
      show({ ...nothing(KEY), first: 'none' })
      return say('the link is off')
    }
    const photons = shareKey(setup)
    const kept = photons.filter(({ isKept }) => isKept)
    const compared = kept.filter(({ isCompared }) => isCompared)
    const errors = compared.filter(({ bit, got }) => bit !== got).length
    const rate = compared.length ? (100 * errors) / compared.length : 0
    const shown = shared({
      kept: kept.length,
      compared: compared.length,
      errors,
      'error-rate': rate,
      'key-length': kept.length - compared.length,
    })
    const first = photons.slice(0, 6)
    show({ first: writtenOut(first) })
    show(compared.length ? shown : { ...shown, 'error-rate': 'none' })
    say(
      `${listenerOf(id)}of ${setup.photons} photons, ${kept.length} were sent and read in the same direction. The two compare ${compared.length} of those bits, and ${errors} differ${compared.length ? `, an error rate of ${asText(KEY['error-rate'], shown['error-rate'])}` : ''}. That leaves ${shown['key-length']} bits for the key. The first photons as sent and as read: ${first
        .map(
          ({ bit, sent, read, got, isKept }) =>
            `${bit} ${sent}, ${got} ${read}${isKept ? '' : ' (not kept)'}`,
        )
        .join('; ')}`,
    )
  })
  world.addEffect(() => {
    if (!isCleared) return undefined
    isCleared = false
    return { message: 'This is another key, so the decision has to be made again.' }
  })
}
