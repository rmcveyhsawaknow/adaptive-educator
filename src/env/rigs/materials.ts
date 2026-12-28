import type { Equipment, Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { choice, number, runModels } from '../lab/model-table'
import { asText, logRigs, rounding, TO_LOG, within } from './logger'

// Samples that are pulled until they break, beams that are loaded in the middle, and columns that buckle.
// No three.js here. The numbers are typical ones for each material, and not from one real sample.

const pick = <T>(list: readonly T[], value = 1): T =>
  list[Math.min(list.length, Math.max(1, Math.round(value))) - 1]!

interface Material {
  name: string
  color: number
  /** Stiffness in GPa */
  stiffness: number
  /** In MPa */
  strength: number
  /** In kg/m³ */
  density: number
}
/** For beams and columns. Strength is where metal yields and where wood breaks. */
const STUFF: readonly Material[] = [
  { name: 'steel', color: 0x7d8a93, stiffness: 200, strength: 250, density: 7850 },
  { name: 'aluminum', color: 0xc3cbd0, stiffness: 69, strength: 276, density: 2700 },
  { name: 'spruce wood', color: 0xe0b67c, stiffness: 11, strength: 40, density: 450 },
]
export const stuffOf = (values: Values = {}) => pick(STUFF, values.material)

// --- Pulling ---

interface Sample {
  name: string
  color: number
  /** In GPa */
  stiffness: number
  /** The strain in percent at which it breaks */
  breaks: number
  /** Stress in MPa at a strain in percent, before it breaks */
  stress(strain: number): number
}
/** Springs back up to a yield stress, stays there, hardens up to a peak, and thins until it breaks. */
const ductile =
  (
    stiffness: number,
    yieldAt: number,
    flat: number,
    peak: number,
    peakAt: number,
    end: number,
    breaks: number,
  ) =>
  (strain: number) => {
    const elastic = stiffness * 10 * strain
    if (elastic <= yieldAt) return elastic
    if (strain <= flat) return yieldAt
    if (strain <= peakAt) return peak - (peak - yieldAt) * ((peakAt - strain) / (peakAt - flat)) ** 2
    return peak - (peak - end) * ((strain - peakAt) / (breaks - peakAt)) ** 2
  }
export const SAMPLES: readonly Sample[] = [
  {
    name: 'structural steel',
    color: 0x7d8a93,
    stiffness: 200,
    breaks: 28,
    stress: ductile(200, 250, 2, 400, 20, 320, 28),
  },
  {
    name: 'aluminum alloy',
    color: 0xc3cbd0,
    stiffness: 69,
    breaks: 15,
    stress: ductile(69, 276, 0.4, 310, 10, 270, 15),
  },
  {
    // It bends off early and breaks without a warning.
    name: 'gray cast iron',
    color: 0x4b4f53,
    stiffness: 100,
    breaks: 0.5,
    stress: (strain) => (1000 * strain) / (1 + (1000 * strain) / 374),
  },
  {
    name: 'nylon',
    color: 0xf1ead8,
    stiffness: 2.9,
    breaks: 30,
    stress: ductile(2.9, 78, 5, 82, 12, 60, 30),
  },
]
export const sampleOf = (values: Values = {}) => pick(SAMPLES, values.sample)

/** The strains in percent that the frame stops at. Small steps where metal still springs back. */
export const STRAINS = [
  0, 0.02, 0.04, 0.06, 0.08, 0.1, 0.12, 0.2, 0.3, 0.5, 1, 2, 3, 5, 7, 10, 12, 15, 18, 20, 22, 25, 28, 30,
] as const
/** A round bar 10 mm thick, measured over a length of 50 mm */
const AREA = Math.PI * 25
const GAUGE = 50

export function pull(sample: Sample, strain: number) {
  const broken = strain >= sample.breaks && strain > 0
  const stress = broken ? 0 : sample.stress(strain)
  // Once it is broken, the two pieces stretch no further.
  if (broken) strain = sample.breaks
  const upTo = STRAINS.filter((one) => one <= strain)
  return {
    broken,
    stress,
    force: (stress * AREA) / 1000,
    extension: (strain / 100) * GAUGE,
    strain,
    /** The highest stress so far */
    strength: Math.max(0, ...upTo.map((one) => sample.stress(one))),
    /** What stays when the frame lets go */
    permanent: Math.max(0, strain - sample.stress(strain) / (sample.stiffness * 10)),
  }
}
const PULLED = {
  force: { name: 'force', unit: 'kN', digits: 2 },
  extension: { name: 'stretched by', unit: 'mm', digits: 3 },
  stress: { name: 'stress', unit: 'MPa', digits: 1 },
  strain: { name: 'strain', unit: '%', digits: 2 },
  strength: { name: 'highest stress so far', unit: 'MPa', digits: 1 },
  permanent: { name: 'strain that would stay', unit: '%', digits: 2 },
}

// --- Beams ---

export type BeamShape = 'bar' | 'i-beam'
/** Sizes in mm. The flanges of an I-beam are 0.1 and its web is 0.06 of the depth. */
export function section(shape: BeamShape, depth: number, width: number) {
  const [flange, web] = [0.1 * depth, Math.min(width, 0.06 * depth)]
  const inner = depth - 2 * flange
  const isBar = shape === 'bar'
  return {
    area: isBar ? width * depth : width * depth - (width - web) * inner,
    /** The second moment of area in mm⁴ */
    inertia: (width * depth ** 3 - (isBar ? 0 : (width - web) * inner ** 3)) / 12,
  }
}
/** A beam on two supports with a load in the middle. Span in m and load in kN. */
export function bend(
  { stiffness, strength, density }: Material,
  { area, inertia }: ReturnType<typeof section>,
  depth: number,
  span: number,
  load: number,
) {
  const moment = (load * span) / 4
  const stress = (moment * 1e6 * (depth / 2)) / inertia
  return {
    moment,
    stress,
    deflection: (load * 1000 * (span * 1000) ** 3) / (48 * stiffness * 1000 * inertia),
    factor: load ? strength / stress : 0,
    mass: area * 1e-6 * span * density,
    holds: stress <= strength,
  }
}
const BENT = {
  moment: { name: 'bending moment', unit: 'kN·m', digits: 1 },
  stress: { name: 'highest stress', unit: 'MPa', digits: 1 },
  deflection: { name: 'sag in the middle', unit: 'mm', digits: 2 },
  factor: { name: 'safety factor', unit: '', digits: 2 },
  mass: { name: 'mass of the beam', unit: 'kg', digits: 1 },
}

// --- Columns ---

const ENDS = { 'both-ends-turn': 1, 'one-end-clamped': 0.7, 'both-ends-clamped': 0.5 } as const
/** The load in N that a round bar carries, and what ends it. Diameter and length in mm. */
export function columnLimit(material: Material, diameter: number, length: number, ends: string) {
  const inertia = (Math.PI * diameter ** 4) / 64
  const free = length * (ENDS[ends as keyof typeof ENDS] ?? 1)
  const buckles = (Math.PI ** 2 * material.stiffness * 1000 * inertia) / free ** 2
  const crushes = (material.strength * Math.PI * diameter ** 2) / 4
  return { load: Math.min(buckles, crushes), isCrushed: crushes < buckles }
}
const rodOf = (values: Values = {}) => within(values.diameter, 10, 5, 30)
const SQUEEZED = { sideways: { name: 'moved sideways', unit: 'mm', digits: 2 } }

const GOGGLES = {
  gear: ['safety-goggles'],
  why: 'A sample stores energy, and pieces can fly when it breaks.',
}
export const MATERIALS = {
  'load-frame': {
    name: 'load frame',
    about:
      'A tall steel frame with two grips. It stretches a round sample, 10 millimeters thick, and measures over a length of 50 millimeters. Its screen draws stress against strain. Each setting shows the test from its start up to that strain.',
    holds: { action: 'place', only: ['test-sample'], capacity: 1 },
    controls: [
      number('stretch', 'strain', {
        min: 0,
        max: STRAINS.length - 1,
        step: 1,
        value: 0,
        show: (value) => `${STRAINS[value]} %`,
        moves: ['Stretch it further', 'Go back to a smaller strain'],
      }),
    ],
    accepts: [TO_LOG],
  },
  'test-sample': {
    name: 'test sample',
    about: (values) =>
      `A round bar of ${sampleOf(values).name} with thick ends for the grips. The thin part is 10 millimeters across.`,
    movable: true,
    needs: GOGGLES,
  },
  'beam-rig': {
    name: 'beam rig',
    about:
      'Two supports and a press that pushes down in the middle. The gauges are set to zero with the beam in place, so they show what the load adds.',
    holds: { action: 'place', only: ['test-beam'], capacity: 1 },
    controls: [
      number('span', 'distance between the supports', { min: 1, max: 6, step: 0.5, value: 3, unit: 'm' }),
      number('load', 'load', { min: 0, max: 100, step: 1, value: 0, unit: 'kN' }),
    ],
    accepts: [TO_LOG],
  },
  'test-beam': {
    name: 'test beam',
    about: (values) => `A beam of ${stuffOf(values).name}. You choose its shape and its size.`,
    movable: true,
    needs: GOGGLES,
    controls: [
      {
        type: 'choice',
        property: 'shape',
        name: 'shape',
        options: [
          { value: 'bar', label: 'solid bar' },
          { value: 'i-beam', label: 'I-beam' },
        ],
        value: 'bar',
      },
      number('depth', 'height', { min: 40, max: 400, step: 10, value: 100, unit: 'mm' }),
      number('width', 'width', { min: 40, max: 200, step: 10, value: 50, unit: 'mm' }),
    ],
  },
  'column-rig': {
    name: 'column rig',
    about: (values) =>
      `A press that pushes on the top of a thin upright rod of ${stuffOf(values).name}, ${rodOf(values)} millimeters thick. A gauge at the middle shows how far the rod moves sideways.`,
    controls: [
      number('length', 'length of the rod', { min: 200, max: 2000, step: 100, value: 1000, unit: 'mm' }),
      choice('ends', 'ends', ['both ends turn', 'one end clamped', 'both ends clamped']),
      number('load', 'load', { min: 0, max: 20000, step: 50, value: 0, unit: 'N' }),
    ],
    accepts: [TO_LOG],
  },
} satisfies Record<string, Equipment>

export function simulateMaterials(world: World): void {
  // Goggles can come off once a sample is in place, so each rig looks again before it pushes harder.
  world.addGuard(({ action, target, property, value }) => {
    if (action !== 'set' || (property !== 'stretch' && property !== 'load')) return null
    if (!Object.hasOwn(MATERIALS, world.thing(target).equipment ?? '')) return null
    if (Number(value) <= Number(world.value(target, property))) return null
    const isSafe = world.things.some(
      ({ id, equipment }) => equipment === 'safety-goggles' && world.placeOf(id).at === 'worn',
    )
    return isSafe ? null : { message: `Put on the safety goggles first. ${GOGGLES.why}`, unsafe: true }
  })
  const wants = (what: string) => (rig: { id: string; on(): unknown }) =>
    rig.on() ? undefined : `Put a ${what} in the ${world.thing(rig.id).name} first.`
  logRigs(world, {
    'load-frame': {
      channels: PULLED,
      setup: (rig) => `${sampleOf(rig.on()?.values).name} at ${STRAINS[rig.read('stretch')]} % strain`,
      refuse: wants('sample'),
    },
    'beam-rig': {
      channels: BENT,
      setup(rig) {
        const beam = rig.on()!
        const [shape, depth, width] = ['shape', 'depth', 'width'].map((property) =>
          world.value(beam.id, property),
        )
        return `${stuffOf(beam.values).name} ${shape}, ${depth} by ${width} mm, ${rig.read('load')} kN on ${rig.read('span')} m`
      },
      refuse: wants('beam'),
    },
    'column-rig': {
      channels: SQUEEZED,
      setup: (rig) =>
        `${rig.read('load')} N on ${rig.read('length')} mm, ${String(world.value(rig.id, 'ends')).replaceAll('-', ' ')}`,
    },
  })
  const [pulled, bent, squeezed] = [rounding(PULLED), rounding(BENT), rounding(SQUEEZED)]
  runModels(world, MATERIALS, ({ id, equipment, read, show, say, on }) => {
    if (equipment === 'load-frame') {
      const sample = on()
      if (!sample) {
        for (const property of Object.keys(PULLED)) show({ [property]: 'none' })
        show({ broken: false })
        return say('the grips are empty')
      }
      const { broken, ...results } = pull(sampleOf(sample.values), STRAINS[read('stretch')]!)
      const shown = pulled(results)
      show({ ...shown, broken })
      say(
        broken
          ? `the sample has broken. The highest stress was ${asText(PULLED.strength, shown.strength)}`
          : `the force is ${asText(PULLED.force, shown.force)}, the stress is ${asText(PULLED.stress, shown.stress)}, and the sample is ${asText(PULLED.extension, shown.extension)} longer`,
      )
    }
    if (equipment === 'beam-rig') {
      const beam = on()
      if (!beam) {
        for (const property of Object.keys(BENT)) show({ [property]: 'none' })
        show({ holds: 'none' })
        return say('nothing lies on the supports')
      }
      const [depth, width] = [Number(world.value(beam.id, 'depth')), Number(world.value(beam.id, 'width'))]
      const shape = section(world.value(beam.id, 'shape') as BeamShape, depth, width)
      const { holds, ...results } = bend(stuffOf(beam.values), shape, depth, read('span'), read('load'))
      const shown = bent(results)
      show({ ...shown, holds })
      // Past that point a beam no longer follows the simple rule.
      if (!holds) show({ deflection: 'none' })
      if (!read('load')) show({ factor: 'none' })
      say(
        holds
          ? `the beam sags ${asText(BENT.deflection, shown.deflection)} in the middle. The moment is ${asText(BENT.moment, shown.moment)}, the highest stress is ${asText(BENT.stress, shown.stress)}, and the beam has a mass of ${asText(BENT.mass, shown.mass)}`
          : 'the beam has given way. The load is too much for it',
      )
    }
    if (equipment === 'column-rig') {
      const { values } = world.thing(id)
      const length = read('length')
      const { load, isCrushed } = columnLimit(
        stuffOf(values),
        rodOf(values),
        length,
        String(world.value(id, 'ends')),
      )
      const share = read('load') / load
      const buckled = share >= 1
      // No rod is quite straight. This one starts out by a five hundredth of its length.
      const shown = squeezed({ sideways: buckled ? 0 : ((length / 500) * share) / (1 - share) })
      show({
        sideways: buckled ? 'none' : shown.sideways,
        buckled: buckled && !isCrushed,
        crushed: buckled && isCrushed,
      })
      say(
        buckled
          ? isCrushed
            ? 'the rod is too short to bend out, and the load has crushed it'
            : 'the rod has bent out to the side and carries no more'
          : `the middle of the rod moved ${asText(SQUEEZED.sideways, shown.sideways)} sideways`,
      )
    }
  })
}
