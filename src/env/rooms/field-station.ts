import { SphereGeometry } from 'three'
import { firstAidKit, ModelSet, type Model } from '../equipment/models'
import { hex, plate } from '../equipment/plate'
import { placed, type Bay } from '../equipment/shop'
import { siteScene, type Bring } from '../equipment/site-scene'
import { BEDS, faceOf, soilOf } from '../field/ground'
import { chance, meadowOf, plantsAt, PLOT, SPECIES } from '../field/meadow'
import { causeOf, placeAt } from '../field/water'
import { blob, line, screen, text } from '../lab/drawing'
import { COLOR, Kit, SAFETY } from '../look'
import type { FIELD_EQUIPMENT } from './field-station.world'

// The field station: a shelter with four places to study around it. What can be done there is in field-station.world.ts.

const { PI } = Math
const GRASS = 0x86a75c
const EARTH = 0x7d5f42

/** A folding table for the tools */
function camp(kit: Kit, [x, y, z]: readonly [number, number, number], width: number, depth: number) {
  kit.box([width, 0.04, depth], COLOR.pine, { at: [x, y - 0.02, z] })
  for (const s of [-1, 1])
    for (const lean of [-1, 1])
      kit.cylinder(
        0.018,
        y * 1.12,
        COLOR.iron,
        { at: [x + s * (width / 2 - 0.12), y / 2 - 0.02, z], turn: [lean * 0.42, 0, 0] },
        6,
      )
}
function tree(kit: Kit, x: number, z: number, size: number, isPine = false) {
  kit.cylinder([0.08 * size, 0.12 * size], 1.2 * size, COLOR.walnut, { at: [x, 0.6 * size, z] }, 7)
  if (isPine)
    for (let i = 0; i < 3; i++)
      kit.cone(
        (0.95 - i * 0.22) * size,
        1.3 * size,
        i % 2 ? COLOR.leaf : 0x47713a,
        { at: [x, (1.4 + i * 0.75) * size, z] },
        8,
      )
  else
    kit
      .ball(1.05 * size, COLOR.leaf, { at: [x, 2 * size, z] })
      .ball(0.75 * size, 0x47713a, { at: [x + 0.55 * size, 2.7 * size, z + 0.2 * size] })
}

// --- The places ---

function shelter(): Bay {
  const wall = -2.35
  const hang = (equipment: string, x: number, y: number) => {
    const object = MODEL_SET.build(equipment)
    object.position.set(x, y, wall + 0.12)
    return object
  }
  const radio = new Kit()
    .box([0.14, 0.24, 0.07], SAFETY.caution)
    .box([0.1, 0.06, 0.01], COLOR.iron, { at: [0, 0.06, 0.036] })
    .cylinder(0.008, 0.22, COLOR.rubber, { at: [0.045, 0.22, 0] }, 6)
    .cylinder(0.018, 0.02, COLOR.iron, { at: [-0.04, 0.125, 0] })
  const aid = firstAidKit()
  aid.position.set(1.1, 1.62, wall + 0.07)
  return {
    ground: 0xb9a584,
    build(kit) {
      for (const x of [-1.95, 1.95])
        for (const z of [wall, -0.2]) kit.box([0.12, 2.35, 0.12], COLOR.walnut, { at: [x, 1.17, z] })
      for (let i = 0; i < 9; i++)
        kit.box([3.8, 0.2, 0.04], i % 2 ? COLOR.oak : 0xb8834a, { at: [0, 0.32 + i * 0.21, wall - 0.03] })
      // A roof that slopes to the back
      kit.box([4.6, 0.08, 2.9], COLOR.brick, { at: [0, 2.5, -1.25], turn: [0.12, 0, 0] })
      kit.box([2.5, 0.07, 0.05], COLOR.walnut, { at: [-0.35, 1.98, wall + 0.03] })
      kit.box([2.6, 0.08, 0.6], COLOR.oak, { at: [-0.2, 0.78, wall + 0.4] })
      for (const x of [-1.35, 0.95]) kit.box([0.08, 0.76, 0.5], COLOR.walnut, { at: [x, 0.38, wall + 0.4] })
      // A map of the area
      kit
        .box([0.66, 0.46, 0.02], COLOR.paper, { at: [-0.2, 1.3, wall + 0.02] })
        .box([0.62, 0.42, 0.01], 0xb9cf94, { at: [-0.2, 1.3, wall + 0.032] })
        .box([0.62, 0.05, 0.01], COLOR.denim, { at: [-0.2, 1.24, wall + 0.038], turn: [0, 0, 0.25] })
        .box([0.12, 0.09, 0.01], COLOR.coral, { at: [-0.02, 1.4, wall + 0.04] })
    },
    fixed: {
      'rubber-boots': placed(boots(new Kit()), [-1.5, 0.02, wall + 0.75]),
      'hard-hat': hang('hard-hat', -1.3, 1.72),
      'safety-goggles': hang('safety-goggles', -0.75, 1.76),
      'sun-hat': hang('sun-hat', 0.35, 1.74),
      'first-aid-kit': aid,
      'field-radio': placed(radio, [1.55, 1.55, wall + 0.08]),
    },
    bench: { at: [-0.2, 0.82, wall + 0.42], width: 2.4, depth: 0.5 },
    shadows: [{ at: [0, 0.01, -1.4], size: [4.2, 2.4] }],
    lamp: [0, 2.2, -1],
    view: { eye: [0, 1.65, 1.5], target: [0, 1.25, -2.4] },
  }
}

/** Meters in the model for each meter in the meadow */
const SCALE = 0.13
const plotAt = (along: number, across: number): [number, number] => [
  (along + 0.5 - PLOT.along / 2) * SCALE,
  -(across + 0.5 - PLOT.across / 2) * SCALE,
]
const PLOT_Z = -0.85

function meadow(): Bay {
  const plot = new Kit().box([PLOT.along * SCALE + 0.1, 0.03, PLOT.across * SCALE + 0.1], 0x6f8f45, {
    at: [0, 0.012, 0],
  })
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      plot.cylinder(0.012, 0.16, COLOR.coral, {
        at: [(x * PLOT.along * SCALE) / 2, 0.08, (z * PLOT.across * SCALE) / 2],
      })
  const traps = new Kit()
  for (let i = 0; i < 20; i++)
    traps
      .cylinder(
        0.028,
        0.02,
        COLOR.paper,
        { at: [((i % 10) - 4.5) * 0.14, 0.012, (Math.floor(i / 10) - 0.5) * 0.16] },
        10,
      )
      .cylinder(
        0.022,
        0.004,
        COLOR.iron,
        { at: [((i % 10) - 4.5) * 0.14, 0.024, (Math.floor(i / 10) - 0.5) * 0.16] },
        10,
      )
  return {
    build(kit) {
      // The hedge at the left end and the ditch at the right one, with the path in front
      for (let i = 0; i < 6; i++)
        kit.ball(0.24, i % 2 ? COLOR.leaf : 0x47713a, { at: [-1.62, 0.2, -1.6 + i * 0.27] })
      kit
        .box([0.16, 0.012, 1.5], 0x6f9aa5, { at: [1.52, 0.004, PLOT_Z] })
        .box([3.3, 0.012, 0.22], 0xc2a87c, { at: [0, 0.004, PLOT_Z + 0.83] })
      camp(kit, [0, 0.62, -2.2], 2.6, 0.62)
      tree(kit, -2.4, -4.2, 1.1)
    },
    fixed: { 'meadow-plot': placed(plot, [0, 0, PLOT_Z]), 'beetle-traps': placed(traps, [0, 0, 0.36]) },
    slots: { 'meadow-plot': Array.from({ length: 6 }, () => ({ at: [0, 0.035, 0] as const })) },
    bench: { at: [0, 0.62, -2.2], width: 2.4, depth: 0.5 },
    shadows: [{ at: [0, 0.01, -2.2], size: [2.8, 0.8] }],
    lamp: [0, 2, -1],
    view: { eye: [0, 2.05, 1.95], target: [0, 0.1, -0.95] },
  }
}

const FLAGS = [-1.25, 0, 1.25]
function streamBank(): Bay {
  const stream = new Kit()
  stream.box([5.9, 0.02, 1.5], 0x8b7a5f, { at: [0, -0.01, 0] })
  for (let i = 0; i < 26; i++)
    stream.ball(
      0.05 + 0.06 * chance(5, i),
      i % 3 ? COLOR.concrete : 0x7c7264,
      {
        at: [-2.8 + 5.6 * chance(1, i), 0.02, -0.7 + 1.4 * chance(2, i)],
        turn: [i, i * 2, 0],
      },
      0,
    )
  // The drain pipe comes out of the far bank.
  stream
    .cylinder(0.13, 0.7, COLOR.concrete, { at: [-0.1, 0.24, -0.86], turn: [PI / 2, 0, 0] })
    .cylinder(0.1, 0.71, COLOR.rubber, { at: [-0.1, 0.24, -0.858], turn: [PI / 2, 0, 0] })
  for (const [i, x] of FLAGS.entries())
    stream
      .cylinder(0.012, 0.7, COLOR.pine, { at: [x, 0.35, -0.62] }, 6)
      .box([0.2, 0.13, 0.01], [COLOR.leaf, COLOR.coral, COLOR.brass][i]!, { at: [x + 0.11, 0.62, -0.62] })
  return {
    build(kit) {
      kit.box([5.9, 0.16, 0.6], 0x6f8f45, { at: [0, 0.04, -2.3], turn: [0.2, 0, 0] })
      for (let i = 0; i < 9; i++)
        kit.cone(
          0.04,
          0.5 + 0.3 * chance(3, i),
          0x5f7f3f,
          { at: [-2.6 + i * 0.62, 0.3, -2.25 - 0.2 * chance(4, i)] },
          5,
        )
      kit
        .box([1.9, 0.26, 0.6], COLOR.walnut, { at: [0, 0.13, 0.25] })
        .box([2, 0.04, 0.7], COLOR.oak, { at: [0, 0.28, 0.25] })
      tree(kit, 1.9, -4, 1.2)
    },
    fixed: { stream: placed(stream, [0, 0, -1.15]) },
    bench: { at: [0, 0.3, 0.25], width: 1.85, depth: 0.64 },
    shadows: [{ at: [0, 0.01, 0.2], size: [2.2, 0.7] }],
    lamp: [0, 2, -1],
    view: { eye: [0, 2.05, 2.1], target: [0, 0.2, -0.8] },
  }
}

const CORE = { width: 0.3, height: 1.2 }
function fieldEdge(): Bay {
  const soil = new Kit()
    .box([0.9, 0.03, 0.7], EARTH, { at: [0, 0, 0.45] })
    .cylinder(0.05, 0.034, 0x2c2119, { at: [0, 0.002, 0.45] })
    // The board on which the soil is laid out in order
    .box([CORE.width + 0.3, CORE.height + 0.14, 0.03], COLOR.pine, { at: [0, 0.82, -0.02] })
  for (const s of [-1, 1]) soil.box([0.05, 0.9, 0.05], COLOR.walnut, { at: [s * 0.24, 0.4, -0.05] })
  const instrument = new Kit()
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * PI) / 3 + 0.5
    instrument.cylinder(
      0.022,
      1.4,
      SAFETY.caution,
      {
        at: [Math.sin(a) * 0.2, 0.67, Math.cos(a) * 0.2],
        turn: [-Math.cos(a) * 0.29, 0, Math.sin(a) * 0.29],
      },
      6,
    )
  }
  instrument
    .cylinder(0.09, 0.04, COLOR.iron, { at: [0, 1.35, 0] })
    .box([0.2, 0.09, 0.14], COLOR.cream, { at: [0, 1.42, 0] })
    .box([0.05, 0.22, 0.12], COLOR.cream, { at: [-0.085, 1.56, 0] })
    .box([0.05, 0.22, 0.12], COLOR.cream, { at: [0.085, 1.56, 0] })
    .cylinder(0.045, 0.2, COLOR.iron, { at: [0, 1.58, 0], turn: [PI / 2, 0, 0] })
    .box([0.11, 0.05, 0.01], COLOR.spruce, { at: [0, 1.42, 0.072] })
  return {
    ground: 0x9aa365,
    build(kit) {
      camp(kit, [1.1, 0.7, -1.9], 1.5, 0.8)
      // A fence behind the field
      for (let i = 0; i < 5; i++)
        kit.box([0.08, 0.9, 0.08], COLOR.walnut, { at: [-2.6 + i * 1.3, 0.45, -3.2] })
      for (const y of [0.4, 0.75]) kit.box([5.6, 0.07, 0.03], COLOR.oak, { at: [0, y, -3.15] })
      tree(kit, -2, -5, 1.3)
    },
    fixed: {
      'soil-plot': placed(soil, [-1.05, 0, -1.9]),
      'total-station': placed(instrument, [-0.1, 0, -1.7]),
    },
    bench: { at: [1.1, 0.7, -1.9], width: 1.4, depth: 0.74 },
    shadows: [
      { at: [1.1, 0.01, -1.9], size: [1.8, 0.8] },
      { at: [-0.1, 0.01, -1.7], size: [0.7, 0.7] },
    ],
    lamp: [0, 2, -1],
    view: { eye: [0, 1.7, 1.35], target: [0, 0.8, -1.9] },
  }
}

const FACE = { width: 3.1, height: 1.9 }
function outcrop(): Bay {
  const rock = new Kit().box([FACE.width + 0.1, FACE.height + 0.06, 0.4], 0x8d857a, {
    at: [0, FACE.height / 2, -0.22],
  })
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1
    rock.ball(
      0.28 + 0.2 * chance(8, i),
      i % 3 ? 0x8d857a : 0x78716a,
      {
        at: [side * (FACE.width / 2 + 0.12 * chance(6, i)), 0.2 + (i / 12) * 1.8, -0.25],
        turn: [i, i, 0],
      },
      0,
    )
  }
  for (let i = 0; i < 8; i++)
    rock.ball(0.25, i % 2 ? 0x6f8f45 : 0x5f7f3f, { at: [-1.5 + i * 0.43, FACE.height + 0.04, -0.25] })
  return {
    ground: 0xa99f8d,
    build(kit) {
      for (let i = 0; i < 9; i++)
        kit.ball(
          0.1 + 0.08 * chance(9, i),
          COLOR.concrete,
          { at: [-2.4 + i * 0.6, 0.04, -1.9 + 0.3 * chance(7, i)] },
          0,
        )
      kit.box([2.1, 0.5, 0.5], 0x968c7e, { at: [0, 0.25, -1.05] })
      tree(kit, 2.6, -4.6, 1, true)
    },
    fixed: { 'rock-face': placed(rock, [0, 0, -2.2]) },
    bench: { at: [0, 0.5, -1.05], width: 1.9, depth: 0.42 },
    shadows: [{ at: [0, 0.01, -1.05], size: [2.4, 0.8] }],
    lamp: [0, 2, -1],
    view: { eye: [0, 1.7, 1.35], target: [0, 0.95, -2.2] },
  }
}

// --- Tools ---

const boots = (kit: Kit) => {
  for (const s of [-1, 1])
    kit
      .cylinder([0.07, 0.06], 0.32, COLOR.spruce, { at: [s * 0.1, 0.2, -0.02] })
      .box([0.11, 0.09, 0.25], COLOR.spruce, { at: [s * 0.1, 0.06, 0.05] })
      .box([0.12, 0.025, 0.27], COLOR.rubber, { at: [s * 0.1, 0.0125, 0.05] })
  return kit
}
const standing = (draw: Model['draw']): Model => ({ pose: 'standing', draw })
const flat = (draw: Model['draw']): Model => ({ pose: 'flat', draw })
/** Tools that stay in their place are built by their bay. */
const MODELS: Partial<Record<keyof typeof FIELD_EQUIPMENT, Model>> = {
  'rubber-boots': standing(boots),
  'hard-hat': flat((kit) =>
    kit
      .ball(0.13, SAFETY.caution, { at: [0, 0, 0] }, 2)
      .cylinder(0.165, 0.02, SAFETY.caution, { at: [0, -0.05, 0.02] })
      .box([0.03, 0.03, 0.22], 0xd9a91f, { at: [0, 0.115, 0] }),
  ),
  'safety-goggles': flat((kit) =>
    kit
      .box([0.2, 0.09, 0.05], COLOR.teal)
      .box([0.175, 0.066, 0.02], COLOR.daylight, { at: [0, 0, 0.022] })
      .ring(0.1, 0.008, COLOR.rubber, { at: [0, 0, -0.05], turn: [PI / 2, 0, 0] }),
  ),
  'sun-hat': flat((kit) =>
    kit
      .cylinder(0.2, 0.015, 0xdcc07a, { turn: [PI / 2, 0, 0] }, 20)
      .cylinder([0.09, 0.11], 0.1, 0xdcc07a, { at: [0, 0, 0.05], turn: [PI / 2, 0, 0] })
      .cylinder(0.112, 0.025, COLOR.coral, { at: [0, 0, 0.02], turn: [PI / 2, 0, 0] }),
  ),
  quadrat: standing((kit) => {
    const half = SCALE / 2
    for (const s of [-1, 1])
      kit
        .box([SCALE + 0.012, 0.012, 0.012], COLOR.coral, { at: [0, 0.006, s * half] })
        .box([0.012, 0.012, SCALE + 0.012], COLOR.coral, { at: [s * half, 0.006, 0] })
    return kit
  }),
  'transect-tape': standing((kit) =>
    kit
      .cylinder(0.055, 0.03, SAFETY.caution, { at: [0, 0.055, 0], turn: [PI / 2, 0, 0] })
      .box([0.03, 0.05, 0.02], COLOR.iron, { at: [0.055, 0.02, 0] }),
  ),
  'random-numbers': standing((kit) => {
    kit
      .box([0.16, 0.012, 0.21], COLOR.oak, { at: [0, 0.006, 0] })
      .box([0.14, 0.004, 0.18], COLOR.paper, { at: [0, 0.014, 0.01] })
    for (let i = 0; i < 12; i++)
      kit.box([0.024, 0.002, 0.012], COLOR.iron, {
        at: [-0.045 + (i % 3) * 0.045, 0.017, -0.05 + Math.floor(i / 3) * 0.04],
      })
    return kit
  }),
  'field-notebook': standing((kit) =>
    kit
      .box([0.13, 0.018, 0.18], SAFETY.caution, { at: [0, 0.009, 0] })
      .box([0.02, 0.02, 0.18], COLOR.iron, { at: [-0.058, 0.01, 0] })
      .cylinder(0.005, 0.15, COLOR.brass, { at: [0.09, 0.006, 0], turn: [PI / 2, 0, 0.1] }, 6),
  ),
  'sample-bottle': standing((kit) =>
    kit
      .cylinder(0.04, 0.13, COLOR.daylight, { at: [0, 0.065, 0], finish: 'glass' })
      .cylinder(0.018, 0.03, COLOR.daylight, { at: [0, 0.145, 0], finish: 'glass' })
      .cylinder(0.022, 0.02, COLOR.denim, { at: [0, 0.165, 0] })
      .cylinder(0.041, 0.05, COLOR.paper, { at: [0, 0.06, 0] }),
  ),
  'water-test-kit': standing((kit) => {
    kit
      .box([0.3, 0.05, 0.2], COLOR.denim, { at: [0, 0.025, 0] })
      .box([0.3, 0.2, 0.025], COLOR.denim, { at: [0, 0.14, -0.11], turn: [-0.2, 0, 0] })
      .box([0.1, 0.03, 0.07], COLOR.cream, { at: [0.08, 0.06, 0.03] })
      .box([0.07, 0.004, 0.04], COLOR.spruce, { at: [0.08, 0.077, 0.03] })
    for (let i = 0; i < 4; i++)
      kit.cylinder(
        0.011,
        0.07,
        [COLOR.coral, COLOR.brass, COLOR.leaf, COLOR.plum][i]!,
        { at: [-0.11 + i * 0.035, 0.08, 0] },
        8,
      )
    return kit
  }),
  'kick-net': flat((kit) => {
    kit.cylinder(0.012, 0.42, COLOR.oak, { at: [0, 0.06, 0] }, 7)
    kit.box([0.24, 0.015, 0.015], COLOR.iron, { at: [0, -0.15, 0] })
    kit.box([0.22, 0.16, 0.05], COLOR.paper, { at: [0, -0.235, 0.01] })
    for (let i = 0; i < 4; i++)
      kit.box([0.222, 0.006, 0.052], COLOR.steel, { at: [0, -0.18 - i * 0.035, 0.01] })
    return kit
  }),
  'soil-auger': flat((kit) => {
    kit
      .cylinder(0.012, 0.6, COLOR.steel, { at: [0, 0, 0], finish: 'metal' }, 8)
      .cylinder(0.016, 0.28, COLOR.rubber, { at: [0, 0.3, 0], turn: [0, 0, PI / 2] }, 8)
    for (let i = 0; i < 4; i++)
      kit.cylinder(0.035, 0.012, COLOR.steel, {
        at: [0, -0.14 - i * 0.045, 0],
        turn: [0.35, 0, 0],
        finish: 'metal',
      })
    return kit.cone(0.02, 0.05, COLOR.steel, { at: [0, -0.32, 0], turn: [PI, 0, 0], finish: 'metal' })
  }),
  'survey-peg': standing((kit) =>
    kit
      .box([0.04, 0.2, 0.04], COLOR.pine, { at: [0, 0.1, 0] })
      .box([0.045, 0.04, 0.045], SAFETY.stop, { at: [0, 0.2, 0] })
      .cylinder(0.05, 0.02, EARTH, { at: [0, 0.01, 0] }),
  ),
  'prism-pole': flat((kit) => {
    for (let i = 0; i < 6; i++)
      kit.cylinder(0.013, 0.1, i % 2 ? COLOR.paper : SAFETY.stop, { at: [0, -0.3 + i * 0.1, 0] }, 8)
    return kit
      .ring(0.045, 0.01, COLOR.rubber, { at: [0, 0.29, 0] })
      .cylinder(0.036, 0.03, COLOR.daylight, { at: [0, 0.29, 0], turn: [PI / 2, 0, 0], finish: 'metal' }, 6)
  }),
  'hand-lens': flat((kit) =>
    kit
      .ring(0.04, 0.009, COLOR.iron)
      .cylinder(0.038, 0.008, COLOR.daylight, { turn: [PI / 2, 0, 0], finish: 'glass' })
      .box([0.03, 0.09, 0.02], COLOR.iron, { at: [0, -0.085, 0] }),
  ),
  'compass-clinometer': flat((kit) =>
    kit
      .box([0.1, 0.17, 0.018], COLOR.daylight)
      .cylinder(0.044, 0.022, COLOR.paper, { at: [0, 0.02, 0.004], turn: [PI / 2, 0, 0] }, 20)
      .box([0.008, 0.036, 0.006], SAFETY.stop, { at: [0, 0.036, 0.018] })
      .box([0.008, 0.036, 0.006], COLOR.iron, { at: [0, 0.002, 0.018] })
      .cylinder(0.007, 0.04, SAFETY.safe, { at: [0, -0.06, 0.01], turn: [0, 0, PI / 2] }, 8),
  ),
  'long-tape': standing((kit) =>
    kit
      .box([0.1, 0.09, 0.045], SAFETY.caution, { at: [0, 0.045, 0] })
      .box([0.07, 0.004, 0.025], COLOR.paper, { at: [0.08, 0.006, 0] }),
  ),
  'acid-dropper': standing((kit) =>
    kit
      .cylinder(0.026, 0.07, 0x8a5a2a, { at: [0, 0.035, 0] })
      .cone(0.014, 0.05, COLOR.rubber, { at: [0, 0.095, 0] })
      .cylinder(0.027, 0.03, SAFETY.caution, { at: [0, 0.035, 0] }),
  ),
}
const MODEL_SET = new ModelSet(MODELS)

// --- What changes ---

const BRING: Record<string, Bring> = {
  'meadow-plot'(object, { world, id, values, slots }) {
    const meadow = meadowOf(values)
    const [wide, deep] = [PLOT.along * SCALE, PLOT.across * SCALE]
    const ground = plate(wide, deep, 1024, (context, scale) => {
      const px = SCALE * scale
      context.fillStyle = ['#8fb35c', '#a3ad5b', '#7f9f5a'][meadow - 1]!
      context.fillRect((-wide / 2) * scale, (-deep / 2) * scale, wide * scale, deep * scale)
      for (let along = 0; along < PLOT.along; along++)
        for (let across = 0; across < PLOT.across; across++) {
          const [x, y] = plotAt(along, across).map((meters) => meters * scale) as [number, number]
          const counts = plantsAt(meadow, along, across)
          let n = 0
          for (const { id: kind, color } of SPECIES)
            for (let i = 0; i < counts[kind]!; i++) {
              n++
              const [dx, dy] = [1, 2].map((part) => (chance(along, across, n, part) - 0.5) * 0.92 * px) as [
                number,
                number,
              ]
              blob(context, [x + dx, y + dy, px * 0.055, px * 0.055], color)
            }
        }
      context.strokeStyle = 'rgba(255, 255, 255, 0.35)'
      context.lineWidth = 1
      for (let along = 5; along < PLOT.along; along += 5) {
        context.beginPath()
        context.moveTo((along - PLOT.along / 2) * px, (-deep / 2) * scale)
        context.lineTo((along - PLOT.along / 2) * px, (deep / 2) * scale)
        context.stroke()
      }
    })
    ground.position.y = 0.0285
    object.add(ground)
    return () => {
      for (const { id: on, equipment } of world.things) {
        const place = world.placeOf(on)
        if (place.at !== 'on' || place.id !== id) continue
        const across = Number(world.value(on, 'across'))
        const [x, z] =
          equipment === 'quadrat'
            ? plotAt(Number(world.value(on, 'along')), across)
            : [-wide / 2 - 0.06, plotAt(0, across)[1]]
        slots[place.slot]!.position.set(x, 0.03, z)
      }
    }
  },
  'transect-tape'(object, { world, id }) {
    const length = PLOT.along * SCALE
    const tape = new Kit().box([length, 0.002, 0.016], COLOR.paper, { at: [length / 2 + 0.06, 0.004, 0] })
    for (let i = 0; i <= PLOT.along; i++)
      tape.box([0.004, 0.003, i % 5 ? 0.016 : 0.03], SAFETY.stop, { at: [0.06 + i * SCALE, 0.0045, 0] })
    const line = tape.build()
    line.traverse((part) => (part.userData.resizes = true))
    return {
      move() {
        const isOut = world.placeOf(id).at === 'on'
        if (isOut && !line.parent) object.add(line)
        else if (!isOut && line.parent) object.remove(line)
      },
    }
  },
  'beetle-traps'(object, { number }) {
    const beetles = [1, 2].map((night) => {
      const kit = new Kit()
      for (let i = 0; i < 12; i++)
        kit.ball(
          0.011,
          night === 2 && i % 3 === 0 ? COLOR.coral : COLOR.rubber,
          {
            at: [(((i * 7) % 10) - 4.5) * 0.14 + 0.008 * night, 0.03, i % 2 ? 0.08 : -0.08],
          },
          0,
        )
      const group = kit.build()
      object.add(group)
      return group
    })
    return () => beetles.forEach((group, i) => (group.visible = number('night') === i + 1))
  },
  stream(object, { read, values }) {
    const cause = causeOf(values)
    const water = plate(5.9, 1.36, 768, (context, scale) => {
      const [w, h] = [5.9 * scale, 1.36 * scale]
      const flow = context.createLinearGradient(-w / 2, 0, w / 2, 0)
      const [dirty, stain] = [
        ['#7fb4c0', '#7fb4c0'],
        ['#8d8f88', '#8a9a98'],
        ['#a08f62', '#8ba283'],
        ['#d08a45', '#b9a07a'],
      ][cause] as [string, string]
      flow.addColorStop(0, '#7fb4c0')
      flow.addColorStop(0.47, '#7fb4c0')
      flow.addColorStop(0.53, dirty)
      flow.addColorStop(1, stain)
      context.fillStyle = flow
      context.fillRect(-w / 2, -h / 2, w, h)
      for (let i = 0; i < 40; i++) {
        const [x, y, long] = [
          (chance(11, i) - 0.5) * w,
          (chance(12, i) - 0.5) * h,
          (0.1 + 0.2 * chance(13, i)) * scale,
        ]
        line(
          context,
          [
            [x, y],
            [x + long, y + 2],
          ],
          'rgba(255, 255, 255, 0.4)',
          2,
        )
      }
    })
    // Clear water shows the stones below it.
    water.material = Object.assign(water.material, { transparent: true, opacity: 0.72 })
    water.position.y = 0.055
    const ring = new Kit().ring(0.17, 0.014, COLOR.coral, { turn: [PI / 2, 0, 0] }).build()
    ring.position.set(0, 0.07, 0.1)
    object.add(water, ring)
    return () => void (ring.position.x = FLAGS[placeAt(String(read('place')))]!)
  },
  'sample-bottle'(object, { read }) {
    const water = new Kit().cylinder(0.037, 0.115, 0x7fb4c0, { at: [0, 0.064, 0] }).build()
    object.add(water)
    return () => void (water.visible = read('from') !== 'none')
  },
  'soil-plot'(object, { number, values }) {
    const { layers } = soilOf(values)
    const { width, height } = CORE
    const core = screen(object, [width + 0.2, height], [0, 0.82, 0], (context, scale) => {
      const y = (cm: number) => (cm / 120 - 0.5) * height * scale
      const reached = number('reached')
      let from = 0
      for (const { to, color } of layers) {
        const end = Math.min(to, reached)
        if (end > from) {
          context.fillStyle = color
          context.fillRect((-width / 2 + 0.05) * scale, y(from), width * scale, y(end) - y(from))
        }
        from = to
      }
      for (let cm = 0; cm <= 120; cm += 20)
        text(
          context,
          String(cm),
          (-width / 2 - 0.035) * scale,
          Math.min(y(120) - 9, Math.max(y(0) + 9, y(cm))),
          0.045 * scale,
          COLOR.iron,
        )
      const depth = number('depth')
      if (depth)
        line(
          context,
          [
            [(-width / 2 + 0.03) * scale, y(depth)],
            [(width / 2 + 0.07) * scale, y(depth)],
          ],
          COLOR.coral,
          4,
        )
    })
    return () => core.write()
  },
  'rock-face'(object, { number, values }) {
    const { beds } = faceOf(values)
    const { width, height } = FACE
    const face = screen(object, [width, height], [0, height / 2, 0.005], (context, scale) => {
      const [w, h] = [width * scale, height * scale]
      const cuts = beds.at(-1)!.dip > 80
      const layers = cuts ? beds.slice(0, -1) : beds
      const slope = Math.tan((layers[0]!.dip * PI) / 180)
      const sum = layers.reduce((all, { thickness }) => all + thickness, 0)
      /** Room for all layers in the middle of the face. The lowest and the highest one go on past the edge. */
      const meter = (h * 0.92) / sum
      context.fillStyle = layers[0]!.color
      context.fillRect(-w / 2, -h / 2, w, h)
      const mark = (n: number, x: number, y: number) => {
        const here = number('layer') === n
        blob(context, [x, y, 0.085 * scale, 0.085 * scale], here ? hex(COLOR.coral) : hex(COLOR.paper))
        text(context, String(n), x, y, 0.1 * scale, here ? '#ffffff' : COLOR.iron)
      }
      let bottom = h * 0.46
      const middles: number[] = []
      for (const [i, { thickness, color, rock }] of layers.entries()) {
        const top = bottom - thickness * meter
        middles.push((top + bottom) / 2)
        const up = i === layers.length - 1 ? -h * 3 : top
        const low = i ? bottom : h * 3
        context.fillStyle = color
        context.beginPath()
        for (const [x, y] of [
          [-w / 2, up],
          [w / 2, up],
          [w / 2, low],
          [-w / 2, low],
        ] as const)
          context.lineTo(x, y + x * slope)
        context.fill()
        // What each rock looks like from a few steps away
        for (let n = 0; n < 90; n++) {
          const x = (chance(21, i, n) - 0.5) * w
          const y = top + chance(22, i, n) * (bottom - top) + x * slope
          const size = scale * (0.008 + 0.012 * chance(23, i, n))
          if (rock === 'conglomerate')
            blob(context, [x, y, size * 2.2, size * 1.7], ['#7d6a58', '#c3b19a', '#94604a'][n % 3]!)
          else if (rock === 'shale')
            line(
              context,
              [
                [x, y],
                [x + 0.2 * scale, y + 0.2 * scale * slope],
              ],
              'rgba(20, 24, 30, 0.35)',
              1.5,
            )
          else if (rock === 'limestone' && n % 3 === 0)
            blob(context, [x, y, size, size * 0.6, n], '#a9a18a')
          else if (rock === 'sandstone')
            blob(context, [x, y, size * 0.3, size * 0.3], 'rgba(90, 50, 20, 0.5)')
        }
        line(
          context,
          [
            [-w / 2, bottom - (w / 2) * slope],
            [w / 2, bottom + (w / 2) * slope],
          ],
          'rgba(40, 34, 28, 0.6)',
          3,
        )
        bottom = top
      }
      if (cuts) {
        const half = 0.14 * scale
        context.fillStyle = beds.at(-1)!.color
        context.beginPath()
        for (const [x, y] of [
          [0.1, 0.5],
          [0.24, 0],
          [0.18, -0.5],
        ] as const)
          context.lineTo(x * w - half, y * h)
        for (const [x, y] of [
          [0.18, -0.5],
          [0.24, 0],
          [0.1, 0.5],
        ] as const)
          context.lineTo(x * w + half, y * h)
        context.fill()
      }
      // On the left a steep layer lies higher.
      const at = cuts ? -0.08 * w : -0.3 * w
      middles.forEach((y, i) => mark(i + 1, at, Math.max(y + at * slope, -h / 2 + 0.1 * scale)))
      if (cuts) mark(BEDS, 0.24 * w, 0)
    })
    return () => face.write()
  },
}

const hill = (size: number) => new SphereGeometry(size * 1.7, 10, 6).scale(1, 0.36, 0.6)

/** Hills and trees behind the station */
function land(kit: Kit, length: number) {
  for (let i = 0; i < 9; i++)
    kit.add(hill(3.4 + 2.2 * chance(31, i)), i % 2 ? 0x7f9f63 : 0x93ad74, {
      at: [-length / 2 - 8 + ((length + 16) * i) / 8, -0.4, -13 - 3 * chance(32, i)],
    })
  for (let i = 0; i < 12; i++)
    tree(
      kit,
      -length / 2 - 4 + ((length + 8) * i) / 11,
      -7.5 - 3 * chance(33, i),
      0.9 + 0.5 * chance(34, i),
      i % 3 === 0,
    )
}

export const create = siteScene({
  bays: {
    meadow,
    'stream-bank': streamBank,
    shelter,
    'field-edge': fieldEdge,
    outcrop,
  },
  models: MODEL_SET,
  bring: BRING,
  ends: COLOR.sky,
  floor: GRASS,
  post: COLOR.walnut,
  outdoors: land,
})
