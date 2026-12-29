import type { Equipment, Values } from '../equipment/outfit'
import type { Refusal, World } from '../interaction/world'
import { choice, number, runModels } from '../lab/model-table'
import { isWorn, rounded, within } from './logger'

// Clean hands, protective clothing, beds and a chart in a clinic. The patient is a training manikin. No three.js here.
// docs/environments/clinic.md says what each model leaves out and where the rules come from.

// --- Protective clothing ---

/** In the order in which it goes on */
export const PROTECTION = {
  'isolation-gown': {
    name: 'gown',
    about:
      'A thin yellow gown that closes at the back. It covers you from the neck to the knees, and the arms to the wrists.',
    wearable: true,
  },
  'surgical-mask': {
    name: 'mask',
    about: 'A flat mask with folds and a strip of metal for the nose. It covers mouth, nose and chin.',
    wearable: true,
  },
  'eye-shield': {
    name: 'face shield',
    about: 'A clear shield on a headband. It keeps drops away from the eyes.',
    wearable: true,
  },
  'exam-gloves': {
    name: 'gloves',
    about:
      'A box of thin blue gloves. Each time you put some on, it is a new pair. They go over the cuffs of a gown.',
    wearable: true,
  },
} satisfies Record<string, Equipment>
type Cover = keyof typeof PROTECTION
const ON_ORDER = Object.keys(PROTECTION) as Cover[]
/** What was outermost comes off first, and the mask last. */
const OFF_ORDER: Cover[] = ['exam-gloves', 'eye-shield', 'isolation-gown', 'surgical-mask']
const OFF_WORDS: Record<Cover, string> = {
  'exam-gloves': '',
  'eye-shield': 'You lift it off by the band at the back, as its front may carry germs.',
  'isolation-gown':
    'You open it at the back, pull it off inside out, and touch only the inside. It goes into the bin.',
  'surgical-mask': 'You touch only its loops, never the front. It goes into the bin.',
}

/** Seconds that count as clean */
export const LONG_ENOUGH = { soap: 15, rub: 20 }

// --- The chart ---

/** Every two hours, from 8 in the morning */
export const TIMES = ['8:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00']
interface Sign {
  name: string
  unit: string
  usual: number
  digits: number
  /** How much two readings of the same person differ without a reason */
  spread: number
  range: [number, number]
}
export const SIGNS: Record<string, Sign> = {
  temperature: { name: 'temperature', unit: '°F', usual: 98.4, digits: 1, spread: 0.2, range: [94, 106] },
  pulse: { name: 'pulse', unit: 'beats a minute', usual: 72, digits: 0, spread: 2, range: [30, 180] },
  breathing: {
    name: 'breathing',
    unit: 'breaths a minute',
    usual: 14,
    digits: 0,
    spread: 1,
    range: [4, 50],
  },
  systolic: {
    name: 'systolic pressure, the upper number',
    unit: 'mmHg',
    usual: 116,
    digits: 0,
    spread: 4,
    range: [60, 220],
  },
  diastolic: {
    name: 'diastolic pressure, the lower number',
    unit: 'mmHg',
    usual: 74,
    digits: 0,
    spread: 3,
    range: [30, 130],
  },
  oxygen: { name: 'oxygen', unit: '%', usual: 98, digits: 0, spread: 1, range: [70, 100] },
}
/** A number from -1 to 1 that is always the same for the same place and seed */
export function wobble(seed: number, place: number): number {
  let mixed = (Math.round(seed) * 7919 + place * 104729 + 0x6d2b79f5) | 0
  mixed = Math.imul(mixed ^ (mixed >>> 15), 1 | mixed)
  mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
  return ((mixed ^ (mixed >>> 14)) >>> 0) / 2147483648 - 1
}
/** What the chart says about one sign at each time */
export function charted(sign: string, values: Values = {}): number[] {
  const { usual, digits, spread, range } = SIGNS[sign]!
  const start = within(values[sign], usual, ...range)
  const end = within(values[`${sign}-late`], start, ...range)
  const from = Math.round(within(values['change-at'], 1, 1, TIMES.length))
  const place = Object.keys(SIGNS).indexOf(sign)
  return TIMES.map((_, i) => {
    // It starts to move at the time of the change, and has got there at the last one.
    const steps = TIMES.length - from + 1
    const share = Math.max(0, i + 2 - from) / steps
    const noise = 0.6 * spread * wobble(values.seed ?? 1, 10 * place + i)
    return rounded(within(start + (end - start) * share + noise, usual, ...range), digits)
  })
}

// --- What a learner finds in the room ---

const time = (property: string, name: string) =>
  number(property, name, { min: 0, max: 60, step: 5, value: 0, unit: 's' })
const BED = (which: string): Equipment => ({
  name: `${which} bed`,
  about:
    'A hospital bed on wheels. A pedal sets its brakes, and a panel on its side moves the whole bed and its head up and down. A rail folds down on each side.',
  controls: [
    number('height', 'height of the bed', { min: 16, max: 34, step: 2, value: 18, unit: 'in' }),
    number('head', 'slope of the head end', { min: 0, max: 60, step: 15, value: 30, unit: '°' }),
    choice('brakes', 'brakes', ['on', 'off']),
    choice('rails', 'side rails', ['up', 'down']),
  ],
})
const MANIKIN = (which: string): Equipment => ({
  name: `${which} manikin`,
  about:
    'A training manikin of smooth gray-green plastic, with seams at the neck, the shoulders and the elbows. It has a simple head without hair, and wears a short-sleeved gown. It plays the patient, so you treat it like one.',
  controls: [choice('arm', 'arm of the manikin', ['hanging down', 'on a pillow'])],
})

export const CARE = {
  ...PROTECTION,
  'hand-sink': {
    name: 'sink',
    about: 'A steel sink with a tap that opens by itself, soap and paper towels.',
    controls: [time('seconds', 'time you wash your hands with soap')],
  },
  'hand-rub': {
    name: 'hand rub',
    about:
      'A bottle on the wall. It gives hand rub with alcohol, which you spread over your whole hands until they are dry. It is not enough when you can see dirt on your hands.',
    controls: [time('seconds', 'time you rub your hands')],
  },
  'waste-bin': {
    name: 'waste bin',
    about:
      'A bin with a pedal, for used gloves, gowns and masks. A card above it asks how you take hold of each glove before you take them off.',
    controls: [
      {
        type: 'choice',
        property: 'first-glove',
        name: 'hold on the first glove',
        options: [
          { value: 'not-yet', label: 'none yet' },
          { value: 'fingertips', label: 'its fingertips' },
          { value: 'outside-at-wrist', label: 'its outside at the wrist' },
          { value: 'inside-the-cuff', label: 'the inside of its cuff' },
        ],
        value: 'not-yet',
      },
      {
        type: 'choice',
        property: 'second-glove',
        name: 'hold on the second glove',
        options: [
          { value: 'not-yet', label: 'none yet' },
          { value: 'outside-at-wrist', label: 'its outside at the wrist' },
          { value: 'inside-the-cuff', label: 'the inside of its cuff' },
        ],
        value: 'not-yet',
      },
    ],
  },
  'glow-lamp': {
    name: 'glow lamp',
    about:
      'A violet lamp over the sink. In training, a powder that nobody sees stands for germs. It lies on hands that come in from outside and on everything that a patient touches, and it glows under this lamp.',
    controls: [{ type: 'switch', property: 'on', on: false }],
  },
  'first-aid-kit': { name: 'first aid kit', about: 'A green box with a white cross.' },
  'care-bed': BED('first'),
  'second-bed': BED('second'),
  'training-manikin': MANIKIN('first'),
  'second-manikin': MANIKIN('second'),
  'patient-chart': {
    name: 'chart',
    about:
      'A screen over the desk with the chart of one patient for one day. It shows one sign at a time, measured every two hours. The patient is made up.',
    controls: [
      {
        type: 'choice',
        property: 'sign',
        name: 'chart',
        options: Object.entries(SIGNS).map(([value, { name }]) => ({ value, label: name })),
        value: 'temperature',
      },
      {
        type: 'choice',
        property: 'marked',
        name: 'time when the change starts',
        options: [
          { value: 'none', label: 'none' },
          ...TIMES.map((at) => ({ value: `at-${at.replace(':', '-')}`, label: at })),
        ],
        value: 'none',
      },
    ],
  },
} satisfies Record<string, Equipment>

/** Which patient a thing belongs to */
const PATIENT: Record<string, string> = {
  'care-bed': 'first',
  'training-manikin': 'first',
  'second-bed': 'second',
  'second-manikin': 'second',
  'bedside-record': 'first',
  'second-record': 'second',
}
const FIRST_GLOVE: Record<string, string> = {
  fingertips: 'You pull at the fingertips. The glove stretches, and its outside snaps against your wrist.',
  'outside-at-wrist':
    'You pinch the outside at the wrist without touching your skin, and peel the glove off inside out. The gloved hand holds it.',
  'inside-the-cuff':
    'You put your gloved fingers under the cuff. The outside of that glove touches the skin of your wrist.',
}
const SECOND_GLOVE: Record<string, string> = {
  'outside-at-wrist': 'Your bare fingers take the outside of the glove.',
  'inside-the-cuff':
    'You slide a bare finger under the cuff, where the glove is clean, and peel it off over the first one.',
}
const AFTER = {
  gloves: 'Clean your hands after the gloves. Gloves can have holes that you do not see.',
  clothing: 'Clean your hands after taking off what you wore. Something may have got onto them.',
}
const AGAIN = 'To try another hold, finish, take off the gloves, clean your hands and put on a new pair.'
const coverOf = (kind: string) => (Object.hasOwn(PROTECTION, kind) ? (kind as Cover) : undefined)
const unsafe = (message: string): Refusal => ({ message, unsafe: true })

export function simulateCare(world: World): void {
  const kindOf = (id?: string) => (id === undefined ? '' : (world.thing(id).equipment ?? ''))
  const first = (equipment: string) => world.things.find((thing) => thing.equipment === equipment)
  const [sink, rub, bin] = ['hand-sink', 'hand-rub', 'waste-bin'].map(first)
  const nameOf = (cover: Cover) => first(cover)?.name ?? PROTECTION[cover].name
  const wears = (cover: Cover) => isWorn(world, cover)
  /** What is on the skin and on the gloves: nothing, what came in from outside, or what one patient has */
  let hands: string | undefined = 'outside'
  let gloves: string | undefined
  /** What was taken off since the last wash. Gloves can have holes, so the hands are cleaned after them in any case. */
  let after: 'gloves' | 'clothing' | undefined
  const lastWorn = new Set<string>()
  /** Which patient a worn thing was with */
  const used = new Map<string, string>()
  const isClean = () => !hands && !after
  /** Hands that are not clean any more need a new wash, so its time starts again. */
  const soil = (_: string) => {
    for (const place of [sink, rub]) if (place) world.setValue(place.id, 'seconds', 0)
  }
  /** How many gloves are off already while the learner still holds them */
  const glovesOff = () =>
    bin && wears('exam-gloves')
      ? ['first-glove', 'second-glove'].filter((each) => world.value(bin.id, each) !== 'not-yet').length
      : 0
  /** Takes the state along when something worn is gone. Returns what the learner reads. */
  const takeOff = (id: string, cover: Cover): string => {
    lastWorn.delete(id)
    const wasUsed = used.delete(id)
    if (cover !== 'exam-gloves') {
      if (wasUsed) soil((after ??= 'clothing'))
      return `You take off the ${nameOf(cover)}. ${OFF_WORDS[cover]}${wasUsed ? ' Clean your hands when everything is off.' : ''}`
    }
    soil((after = 'gloves'))
    const isRight = !bin || Number(world.value(bin.id, 'mistakes')) === 0
    if (bin && world.value(bin.id, 'second-glove') !== 'not-yet')
      world.setValue(bin.id, 'removed', isRight ? 'cleanly' : 'not-cleanly')
    else if (bin) world.setValue(bin.id, 'first-glove', 'not-yet')
    const said = isRight
      ? 'You did not touch their outside with your skin. Clean your hands now all the same.'
      : gloves
        ? 'Their outside touched your skin. Clean your hands at once.'
        : 'Their outside touched your skin. Nothing was on it this time. Clean your hands all the same.'
    gloves = undefined
    return `You drop both gloves in the bin. ${said}`
  }

  /** The patient that a deed touches. Looking is not touching. */
  const touched = (deed: { action: string; target: string; to?: string; with?: string }) => {
    if (['travel', 'inspect', 'wear', 'pick-up'].includes(deed.action)) return undefined
    // Breaths are counted by watching.
    if (deed.with && world.value(deed.with, 'counting') === 'breathing') return undefined
    const place = world.placeOf(deed.target)
    return PATIENT[kindOf(deed.to)] ?? (place.at === 'on' ? undefined : PATIENT[kindOf(deed.target)])
  }
  const isGloveChoice = (property = '') => property === 'first-glove' || property === 'second-glove'
  /** What a sign at the bed asks for */
  const missingFor = (patient: string): Cover[] => {
    const manikin = first(patient === 'first' ? 'training-manikin' : 'second-manikin')
    const level = Math.round(within(manikin?.values?.precautions, 0, 0, 2))
    const asked: Cover[] =
      level === 1 ? ['isolation-gown', 'exam-gloves'] : level === 2 ? ['surgical-mask'] : []
    return asked.filter((cover) => first(cover) && !wears(cover))
  }

  // A lesson can hide something that was worn. It is gone then, as if it had been taken off.
  world.subscribe((outcome) => {
    if (outcome) return
    for (const id of [...lastWorn]) if (world.placeOf(id).at !== 'worn') takeOff(id, coverOf(kindOf(id))!)
  })
  world.addGuard((deed) => {
    const { action, target, property, value } = deed
    if (action === 'travel') return null
    const kind = kindOf(target)
    if (
      action === 'set' &&
      (target === sink?.id || target === rub?.id) &&
      Number(value) > 0 &&
      wears('exam-gloves')
    )
      return { message: 'Take off the gloves first. Gloves are changed, not washed.' }
    if (action === 'set' && target === bin?.id && isGloveChoice(property)) {
      if (!wears('exam-gloves')) return { message: 'You wear no gloves now.' }
      const [one, two] = ['first-glove', 'second-glove'].map((each) => world.value(target, each))
      if (value === 'not-yet')
        return { message: 'A glove that is off does not go on again. Take a new pair.' }
      if (property === 'first-glove' && one !== 'not-yet')
        return { message: `The first glove is off already. ${AGAIN}` }
      if (property === 'second-glove' && one === 'not-yet')
        return { message: 'Take off the first glove first.' }
      if (property === 'second-glove' && two !== 'not-yet')
        return { message: `Both gloves are off already. ${AGAIN}` }
      return null
    }
    const cover = coverOf(kind)
    if (cover && action === 'wear') {
      if (wears(cover)) return { message: `Take off the ${nameOf(cover)} that you wear first.` }
      const later = ON_ORDER.slice(ON_ORDER.indexOf(cover) + 1).find(wears)
      if (later)
        return {
          message: `Take off the ${nameOf(later)} first. The order is gown, mask, face shield and gloves, so that the gloves go over the cuffs.`,
        }
      if (cover === 'exam-gloves' && !isClean())
        return unsafe('Clean your hands first. Otherwise what is on them gets onto the gloves.')
      return null
    }
    if (cover && action === 'place' && world.placeOf(target).at === 'worn') {
      const before = OFF_ORDER.slice(0, OFF_ORDER.indexOf(cover)).find(wears)
      if (before)
        return unsafe(
          `Take off the ${nameOf(before)} first. ${before === 'exam-gloves' ? 'They are the dirtiest, and would touch your clothes and your face.' : 'What carries the most germs comes off first, and the mask last.'}`,
        )
      if (cover === 'exam-gloves' && bin && world.value(bin.id, 'second-glove') === 'not-yet')
        return {
          message: `Go to the ${bin.name} and choose how you take hold of ${world.value(bin.id, 'first-glove') === 'not-yet' ? 'each glove' : 'the second glove'} first.`,
        }
      return null
    }
    const off = glovesOff()
    const isHalfOff =
      off === 1
        ? { message: 'One glove is off. Take off the second one first.' }
        : off === 2 && {
            message: 'You still hold the used gloves. Take them off to drop them in the bin first.',
          }
    if (action === 'pick-up' && isHalfOff) return isHalfOff
    const patient = touched(deed)
    if (patient) {
      if (isHalfOff) return isHalfOff
      const missing = missingFor(patient)
      if (missing.length)
        return unsafe(
          `A sign at this bed asks for ${missing.length === 2 ? 'a gown and gloves' : missing[0] === 'surgical-mask' ? 'a mask' : missing[0] === 'exam-gloves' ? 'gloves' : 'a gown'}. Put that on before you touch the patient or the bed.`,
        )
      const gown = world.things.find(
        ({ id, equipment }) => equipment === 'isolation-gown' && lastWorn.has(id),
      )
      const isGownOfOther = gown && used.has(gown.id) && used.get(gown.id) !== patient
      if (wears('exam-gloves') && gloves && gloves !== patient)
        return unsafe(
          `These gloves${isGownOfOther ? ' and this gown' : ''} touched another patient. Take them off, clean your hands and put on new ones.`,
        )
      if (isGownOfOther)
        return unsafe(
          'This gown touched another patient. Take it off, clean your hands and put on a new one if you need it.',
        )
      if (wears('exam-gloves') || isClean() || (hands === patient && !after)) return null
      return unsafe(
        after
          ? AFTER[after]
          : hands === 'outside'
            ? 'Clean your hands before you touch a patient or a bed.'
            : 'Clean your hands between two patients.',
      )
    }
    if (kind === 'patient-chart' && action === 'set') {
      if (isHalfOff) return isHalfOff
      if (wears('exam-gloves') && gloves)
        return unsafe('Take off the gloves before you touch the chart. Others touch it with bare hands.')
      if (!wears('exam-gloves') && (after || (hands && hands !== 'outside')))
        return unsafe('Clean your hands before you touch the chart. Others touch it with bare hands.')
    }
    return null
  })

  world.addEffect((deed) => {
    const { action, target, property } = deed
    if (action === 'travel') return undefined
    const kind = kindOf(target)
    const cover = coverOf(kind)
    const messages: string[] = []
    let isInstead = false
    const cleaned = target === sink?.id ? LONG_ENOUGH.soap : target === rub?.id ? LONG_ENOUGH.rub : 0
    if (action === 'set' && cleaned && !isClean()) {
      const seconds = Number(world.value(target, 'seconds'))
      if (seconds >= cleaned) hands = after = undefined
      else if (seconds) messages.push(`That is too short. It takes at least ${cleaned} seconds.`)
    }
    if (action === 'set' && target === bin?.id && isGloveChoice(property)) {
      const hold = String(world.value(target, property!))
      const isFirst = property === 'first-glove'
      const isRight = hold === (isFirst ? 'outside-at-wrist' : 'inside-the-cuff')
      messages.push((isFirst ? FIRST_GLOVE : SECOND_GLOVE)[hold]!)
      if (!isRight) {
        world.setValue(target, 'mistakes', Number(world.value(target, 'mistakes')) + 1)
        messages.push(
          gloves
            ? 'What was on the glove is now on your skin.'
            : 'Nothing was on the glove this time, but this is how germs get onto your skin.',
        )
        if (gloves) soil((hands = gloves))
      }
      if (!isFirst) messages.push('Now take off the gloves, which drops both in the bin.')
    }
    if (action === 'wear' && cover) {
      used.delete(target)
      if (cover === 'exam-gloves') {
        gloves = undefined
        if (bin) {
          for (const each of ['first-glove', 'second-glove']) world.setValue(bin.id, each, 'not-yet')
          world.setValue(bin.id, 'mistakes', 0)
          world.setValue(bin.id, 'removed', 'none')
        }
      }
    }
    if (cover && action === 'place' && lastWorn.has(target) && world.placeOf(target).at !== 'worn') {
      isInstead = true
      messages.push(takeOff(target, cover))
    }
    lastWorn.clear()
    for (const { id, equipment = '' } of world.things)
      if (Object.hasOwn(PROTECTION, equipment) && world.placeOf(id).at === 'worn') lastWorn.add(id)
    const patient = touched(deed)
    if (patient) {
      for (const id of lastWorn) used.set(id, patient)
      if (wears('exam-gloves')) gloves = patient
      else soil((hands = patient))
    }
    return messages.length ? { message: messages.join(' '), isInstead } : undefined
  })
  if (bin) {
    world.setValue(bin.id, 'mistakes', 0)
    world.setValue(bin.id, 'removed', 'none')
  }

  runModels(world, CARE, ({ id, equipment, read, show, say }) => {
    const is = (property: string) => world.value(id, property)
    switch (equipment) {
      case 'hand-sink':
      case 'hand-rub':
        show({ 'hands-clean': isClean() })
        return say(
          isClean()
            ? 'your hands are clean'
            : after && !hands
              ? 'you took off what you wore and have not cleaned your hands since'
              : 'your hands are not clean',
        )
      case 'waste-bin': {
        const [one, two] = [is('first-glove'), is('second-glove')]
        return say(
          is('removed') !== 'none'
            ? 'used gloves are in it'
            : one === 'not-yet'
              ? 'it is closed'
              : two === 'not-yet'
                ? 'you hold the first glove in the hand that still has one'
                : 'both gloves are off, one inside the other, and you hold them over the bin',
        )
      }
      case 'glow-lamp': {
        const off = glovesOff()
        const isOnGloves = wears('exam-gloves') && off < 2 && gloves !== undefined
        const marks = isOnGloves ? (hands ? 'on-both' : 'on-gloves') : hands ? 'on-hands' : 'none'
        show({ off, marks: is('on') === true ? marks : 'unknown' })
        return say(
          is('on') !== true
            ? 'the lamp is off'
            : {
                none: 'the lamp is on, and nothing glows on you',
                'on-hands': 'the lamp is on, and spots glow on your skin',
                'on-gloves': `the lamp is on, and spots glow on ${off ? 'the glove that you still wear' : 'your gloves'}`,
                'on-both': `the lamp is on, and spots glow on ${off ? 'the glove that you still wear' : 'your gloves'} and on your skin`,
              }[marks]!,
        )
      }
      case 'care-bed':
      case 'second-bed':
        return say(
          `it stands at ${read('height')} inches with its head end at ${read('head')}°. The brakes are ${is('brakes')}, and the side rails are ${is('rails')}`,
        )
      case 'training-manikin':
      case 'second-manikin': {
        const level = Math.round(within(world.thing(id).values?.precautions, 0, 0, 2))
        return say(
          `its arm ${is('arm') === 'on-a-pillow' ? 'lies on a pillow, as high as the heart' : 'hangs down over the edge of the bed'}${['', '. A sign at the bed asks for a gown and gloves', '. A sign at the bed asks for a mask'][level]}`,
        )
      }
      case 'patient-chart': {
        const { name, unit } = SIGNS[String(is('sign'))]!
        const row = charted(String(is('sign')), world.thing(id).values)
        const marked = String(is('marked'))
        show({ line: row.join(' ') })
        return say(
          `${name} (${unit}): ${row.map((value, i) => `${TIMES[i]} ${value.toFixed(SIGNS[String(is('sign'))]!.digits)}`).join(', ')}. ${marked === 'none' ? 'No time is marked' : `You marked ${marked.slice(3).replace('-', ':')}`}`,
        )
      }
    }
  })
}
