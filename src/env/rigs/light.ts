import type { Equipment, Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { lyingOn, number, runModels } from '../lab/model-table'
import { pick } from './chemistry'
import { asText, logRigs, nothing, rounding, TO_LOG, within } from './logger'

// Light through a colored liquid, and light through a grating or two slits. No three.js here.
// docs/environments/research-lab.md says what each model leaves out.

// --- How much light a liquid takes ---

interface Dye {
  color: number
  look: string
  /** Where it takes the most light in nm, how much in L/(mol·cm), and how wide the peak is */
  peak: number
  most: number
  wide: number
}
const DYES: readonly Dye[] = [
  { look: 'purple', color: 0x8a3f8c, peak: 525, most: 2350, wide: 30 },
  { look: 'blue', color: 0x3f7fc4, peak: 630, most: 130000, wide: 20 },
  { look: 'red', color: 0xd4483f, peak: 504, most: 25900, wide: 38 },
  { look: 'yellow', color: 0xe6c13d, peak: 427, most: 27300, wide: 32 },
]
export const dyeOf = (values: Values = {}) => pick(DYES, values.dye)
/** In µmol/L */
export const strengthOf = (values: Values = {}) => within(values.concentration, 0, 0, 5000)
/** The rule of Beer and Lambert, for a cuvette that is 1 cm wide */
export const absorbs = (values: Values | undefined, wavelength: number) => {
  const { peak, most, wide } = dyeOf(values)
  return most * Math.exp(-(((wavelength - peak) / wide) ** 2) / 2) * strengthOf(values) * 1e-6
}
/** What the instrument shows before it is set to zero: the glass and the water take a little light as well. */
export function rawAbsorbance(values: Values | undefined, wavelength: number): number {
  const glass = 0.045 + (0.03 * (700 - wavelength)) / 300
  // A little stray light reaches the sensor, so nothing reads as fully dark.
  const through = 10 ** -absorbs(values, wavelength)
  return glass - Math.log10((through + 0.0005) / 1.0005)
}
const DIMMED = {
  absorbance: { name: 'absorbance', unit: '', digits: 3 },
  transmittance: { name: 'light that gets through', unit: '%', digits: 1 },
}

// --- Gratings and slits ---

interface Source {
  about: string
  color: number
  /** In nm */
  lines: readonly number[]
}
/** Bright lines from the NIST Atomic Spectra Database, only the strong ones that an eye sees */
const SOURCES: readonly Source[] = [
  {
    about: 'A thin glass tube of gas that glows pink.',
    color: 0xe88aa8,
    lines: [410.2, 434, 486.1, 656.3],
  },
  {
    about: 'A thin glass tube of gas that glows pale peach.',
    color: 0xf5c9a0,
    lines: [447.1, 492.2, 501.6, 587.6, 667.8],
  },
  {
    about: 'A thin glass tube of gas that glows pale blue.',
    color: 0xa9d3ee,
    lines: [404.7, 435.8, 546.1, 577, 579.1],
  },
  { about: 'A lamp that glows yellow.', color: 0xf3c237, lines: [589.3] },
  {
    about: 'A thin glass tube of gas that glows orange-red.',
    color: 0xf0703a,
    lines: [585.2, 614.3, 633.4, 640.2, 703.2],
  },
  { about: 'A small laser in a holder. Never look into its beam.', color: 0x50565e, lines: [] },
  { about: 'A lamp with a hot wire that glows white.', color: 0xfff3d6, lines: [400, 700] },
]
const [LASER, WHITE] = [6, 7]
const kindOf = (values: Values = {}) => Math.round(within(values.source, 1, 1, SOURCES.length))
export const sourceOf = (values: Values = {}) => {
  const kind = kindOf(values)
  const lines = kind === LASER ? [within(values.wavelength, 650, 400, 700)] : SOURCES[kind - 1]!.lines
  return { ...SOURCES[kind - 1]!, lines, isWhite: kind === WHITE, isLaser: kind === LASER }
}
/** The color of light, as people name it */
export const hueOf = (nm: number) =>
  nm < 450
    ? 'violet'
    : nm < 480
      ? 'blue'
      : nm < 500
        ? 'blue-green'
        : nm < 565
          ? 'green'
          : nm < 590
            ? 'yellow'
            : nm < 625
              ? 'orange'
              : 'red'
/** Half the width of the screen in cm */
export const SCREEN = 100
/** Whether light of a wavelength leaves the grating at all in this set of lines */
export const hasSet = (nm: number, linesPerMm: number, order: number) => nm * 1e-6 * linesPerMm * order < 1
/** Where light of a wavelength lands beside the middle, in cm */
export function landsAt(nm: number, linesPerMm: number, order: number, distance: number) {
  const sine = nm * 1e-6 * linesPerMm * order
  if (!hasSet(nm, linesPerMm, order)) return undefined
  const at = distance * Math.tan(Math.asin(sine))
  return at <= SCREEN ? at : undefined
}
/** From one bright stripe to the next behind two slits, in mm. The gap is in mm and the distance in cm. */
export const fringe = (nm: number, gap: number, distance: number) => (nm * 1e-6 * distance * 10) / gap

const line = (n: number) => ({ name: `line ${n}, from the middle`, unit: 'cm', digits: 1 })
const SPLIT = {
  'line-1': line(1),
  'line-2': line(2),
  'line-3': line(3),
  'line-4': line(4),
  'line-5': line(5),
  fringe: { name: 'from one stripe to the next', unit: 'mm', digits: 1 },
}
export const LINES_PER_MM: Record<string, number> = { 'grating-300': 300, 'grating-600': 600 }

export const LIGHT = {
  spectrophotometer: {
    name: 'spectrophotometer',
    about:
      'A closed box. A lamp and a grating send light of one wavelength through a cuvette, and a sensor behind it measures how much gets through. The glass and the water take a little light as well, so put in a cuvette without dye first and set the zero.',
    holds: { action: 'place', only: ['cuvette'], capacity: 1 },
    controls: [
      number('wavelength', 'wavelength', { min: 400, max: 700, step: 5, value: 400, unit: 'nm' }),
      {
        type: 'choice',
        property: 'zero',
        name: 'zero',
        options: [
          { value: 'not-set', label: 'not set' },
          { value: 'set', label: 'what is in it now' },
        ],
        value: 'not-set',
      },
    ],
    accepts: [TO_LOG],
  },
  cuvette: {
    name: 'cuvette',
    about: (values) =>
      `A small square glass, 1 centimeter wide inside, with ${strengthOf(values) ? `a ${dyeOf(values).look} liquid` : 'clear water'}. Hold it at the frosted sides.`,
    movable: true,
  },
  'optical-bench': {
    name: 'optical bench',
    about:
      'A long rail with a holder for a light source, a slide with a fine pattern, and a white screen, 2 meters wide, with a scale that starts at 0 in the middle.',
    holds: { action: 'place', only: ['light-source'], capacity: 1 },
    controls: [
      {
        type: 'choice',
        property: 'slide',
        name: 'slide',
        options: [
          { value: 'grating-300', label: 'grating with 300 lines in each millimeter' },
          { value: 'grating-600', label: 'grating with 600 lines in each millimeter' },
          { value: 'two-slits', label: 'two slits' },
        ],
        value: 'grating-300',
      },
      number('gap', 'distance between the two slits', {
        min: 0.1,
        max: 0.5,
        step: 0.05,
        value: 0.25,
        unit: 'mm',
      }),
      number('distance', 'distance from the slide to the screen', {
        min: 50,
        max: 200,
        step: 10,
        value: 100,
        unit: 'cm',
      }),
      number('order', 'set of lines to read, counted from the middle', {
        min: 1,
        max: 3,
        step: 1,
        value: 1,
      }),
    ],
    accepts: [TO_LOG],
  },
  'light-source': {
    name: 'light source',
    about: (values) => sourceOf(values).about,
    movable: true,
  },
} satisfies Record<string, Equipment>

export function simulateLight(world: World): void {
  /** What counts as nothing, and for which wavelength it was set */
  const zeros = new Map<string, { offset: number; wavelength: number; on: string }>()
  world.addGuard(({ action, target, property, value }) =>
    action === 'set' &&
    property === 'zero' &&
    value === 'set' &&
    world.thing(target).equipment === 'spectrophotometer' &&
    !lyingOn(world, target)
      ? {
          message:
            'Put a cuvette in the holder first. Without one, the glass and the water would count later.',
        }
      : null,
  )
  logRigs(world, {
    spectrophotometer: {
      channels: DIMMED,
      setup: (rig) =>
        `${rig.on()!.name}, ${rig.read('wavelength')} nm, ${zeros.has(rig.id) ? `zero set on ${zeros.get(rig.id)!.on}` : 'zero not set'}`,
      refuse: (rig) => (rig.on() ? undefined : 'Put a cuvette in the holder first.'),
    },
    'optical-bench': {
      channels: SPLIT,
      setup: (rig) =>
        [
          rig.on()!.name,
          ...(world.value(rig.id, 'slide') === 'two-slits'
            ? [`two slits ${rig.read('gap')} mm apart`]
            : [
                `${LINES_PER_MM[String(world.value(rig.id, 'slide'))]} lines per mm`,
                `set ${rig.read('order')}`,
              ]),
          `screen at ${rig.read('distance')} cm`,
        ].join(', '),
      refuse(rig) {
        if (!rig.on()) return 'Put a light source in the holder first.'
        const isEmpty = Object.keys(SPLIT).every((property) => world.value(rig.id, property) === 'none')
        return isEmpty ? 'There is nothing on the screen that can be measured.' : undefined
      },
    },
  })
  const [dimmed, split] = [rounding(DIMMED), rounding(SPLIT)]
  runModels(world, LIGHT, ({ id, equipment, read, show, say, on }) => {
    if (equipment === 'spectrophotometer') {
      const cuvette = on()
      const wavelength = read('wavelength')
      const raw = cuvette ? rawAbsorbance(cuvette.values, wavelength) : 0
      const isSet = world.value(id, 'zero') === 'set'
      if (!isSet) zeros.delete(id)
      else if (!zeros.has(id)) zeros.set(id, { offset: raw, wavelength, on: cuvette?.name ?? 'nothing' })
      else if (zeros.get(id)!.wavelength !== wavelength) {
        zeros.delete(id)
        show({ zero: 'not-set' })
      }
      const isLost = isSet && !zeros.has(id)
      const about = isLost
        ? '. The wavelength has changed, so the zero has to be set again'
        : isSet
          ? `. The zero was set on ${zeros.get(id)!.on}`
          : '. The zero is not set'
      if (!cuvette) {
        show(nothing(DIMMED))
        return say(`the holder is empty${about}`)
      }
      const absorbance = raw - (zeros.get(id)?.offset ?? 0)
      const shown = dimmed({ absorbance, transmittance: 100 * 10 ** -absorbance })
      show(shown)
      say(
        `the absorbance is ${asText(DIMMED.absorbance, shown.absorbance)}, and ${asText(DIMMED.transmittance, shown.transmittance)} of the light gets through${about}`,
      )
    }
    if (equipment === 'optical-bench') {
      show(nothing(SPLIT))
      const lamp = on()
      if (!lamp) return say('the holder is empty, and the screen is dark')
      const { lines, isWhite, isLaser } = sourceOf(lamp.values)
      const slide = String(world.value(id, 'slide'))
      const distance = read('distance')
      if (slide === 'two-slits') {
        if (!isLaser) return say('the light is spread too thin, and no stripes can be seen')
        const wide = split({ fringe: fringe(lines[0]!, read('gap'), distance) } as never).fringe
        show({ fringe: wide })
        return say(
          `a row of ${hueOf(lines[0]!)} stripes is on the screen, whose middle is shown enlarged, ${asText(SPLIT.fringe, wide)} from one to the next`,
        )
      }
      const found = lines.flatMap((nm, i) => {
        const at = landsAt(nm, LINES_PER_MM[slide]!, read('order'), distance)
        if (at === undefined) return []
        const property = `line-${i + 1}` as keyof typeof SPLIT
        const cm = split({ [property]: at } as never)[property]
        show({ [property]: cm })
        return [{ nm, cm: asText(SPLIT[property], cm) }]
      })
      const order = read('order')
      const set = ['first', 'second', 'third'][order - 1]
      if (!hasSet(lines[0]!, LINES_PER_MM[slide]!, order))
        return say(`this grating gives no ${set} set of lines for this light`)
      if (!found.length) return say(`the ${set} set of lines falls beside the screen`)
      if (isWhite)
        return say(
          found.length === 2
            ? `on each side of the middle, a band of all colors runs from violet at ${found[0]!.cm} to red at ${found[1]!.cm} from the middle`
            : `on each side of the middle, a band of all colors starts with violet at ${found[0]!.cm} from the middle, and its red end falls beside the screen`,
        )
      say(
        `the ${set} set on each side of the middle has ${found.length === 1 ? 'a bright line' : 'bright lines'}: ${found.map(({ nm, cm }) => `${hueOf(nm)} at ${cm}`).join(', ')}${found.length < lines.length ? '. Others fall beside the screen' : ''}`,
      )
    }
  })
}
