import { firstAidKit, gloves, ModelSet, type Model } from '../equipment/models'
import { casing, rigTable } from '../equipment/rig-parts'
import { placed, WALL, type Bay } from '../equipment/shop'
import { siteScene } from '../equipment/site-scene'
import { COLOR, Kit } from '../look'
import {
  BRING,
  BURETTE,
  COIL,
  CUP,
  CYCLER,
  GEL_BOX,
  HALF,
  KEY_BENCH,
  PENDULUM,
  PHOTON,
  PHOTO,
  PLATE,
  RAIL,
  SCOPE,
  TRACK,
} from './research-lab-rigs'
import type { RESEARCH_EQUIPMENT } from './research-lab.world'

// The research lab: long benches with instruments for chemistry, light, motion, DNA and microbes. What can be
// done there is in research-lab.world.ts, and what the instruments show is in research-lab-rigs.ts.

const { PI } = Math
const TOP = 0.9
const Z = -2.05
const SHADOW = { at: [0, 0.01, Z], size: [5.4, 1] } as const

/** A bench along the wall with cupboards below, and a low table in front of it for what a learner takes */
function benches(kit: Kit, tools: { x: number; width: number }, width = 5.2) {
  kit
    .box([width, 0.05, 0.84], COLOR.slate, { at: [0, TOP - 0.025, Z] })
    .box([width - 0.1, TOP - 0.13, 0.7], COLOR.paper, { at: [0, (TOP - 0.05) / 2 + 0.03, Z - 0.02] })
  const count = Math.round(width / 0.65)
  const step = (width - 0.1) / count
  for (let i = 0; i < count; i++) {
    const x = -(width - 0.1) / 2 + (i + 0.5) * step
    kit
      .box([step - 0.04, 0.68, 0.02], COLOR.denim, { at: [x, 0.45, Z + 0.34] })
      .box([0.14, 0.02, 0.03], COLOR.steel, { at: [x, 0.7, Z + 0.355] })
  }
  rigTable(kit, [tools.x, 0.66, -0.85], tools.width, 0.5)
}
const shelf = (kit: Kit, x: number, width: number, colors: readonly number[]) => {
  kit.box([width, 0.04, 0.26], COLOR.oak, { at: [x, 1.95, WALL + 0.14] })
  colors.forEach((color, i) => {
    const at = x + (i - (colors.length - 1) / 2) * 0.22
    kit
      .cylinder(0.05, 0.17, color, { at: [at, 2.055, WALL + 0.14] })
      .cylinder(0.028, 0.04, COLOR.iron, { at: [at, 2.16, WALL + 0.14] })
  })
}
const benchOf = (x: number, width: number) => ({
  at: [x, 0.66, -0.85] as const,
  width: width - 0.1,
  depth: 0.44,
})
const VIEW: Bay['view'] = { eye: [0, 1.75, 2.4], target: [0, 1.2, -2] }

function entrance(): Bay {
  const hang = (equipment: string, x: number) => {
    const object = MODEL_SET.build(equipment)
    object.position.set(x, 1.62, WALL + 0.13)
    return object
  }
  const aid = firstAidKit()
  aid.position.set(1.25, 1.62, WALL + 0.06)
  return {
    wall: COLOR.paper,
    build(kit) {
      for (const x of [-1.5, -0.95, -0.4])
        kit.box([0.4, 0.05, 0.05], COLOR.oak, { at: [x, 1.76, WALL + 0.03] })
      // A poster of the instruments in this room
      kit.box([0.9, 0.7, 0.03], COLOR.mint, { at: [0.4, 1.7, WALL + 0.02] })
      ;[COLOR.coral, COLOR.brass, COLOR.leaf, COLOR.denim, COLOR.plum].forEach((color, i) =>
        kit.box([0.1, 0.12 + 0.07 * i, 0.012], color, {
          at: [0.12 + i * 0.14, 1.5 + 0.035 * i, WALL + 0.04],
        }),
      )
      rigTable(kit, [0, 0.85, -2.1], 2.4, 0.7)
    },
    fixed: {
      'safety-goggles': hang('safety-goggles', -0.95),
      'lab-gloves': hang('lab-gloves', -0.4),
      'laser-goggles': hang('laser-goggles', -1.5),
      'first-aid-kit': aid,
    },
    bench: { at: [0, 0.85, -2.1], width: 2.2, depth: 0.6 },
    shadows: [{ at: [0, 0.01, -2.1], size: [2.6, 0.9] }],
    lamp: [0, 2.2, -1],
  }
}

function chemistry(): Bay {
  const { x, low, high, flask } = BURETTE
  const titrator = new Kit()
    // The stirrer, the stand with its clamp, and the flask
    .box([0.24, 0.08, 0.24], COLOR.paper, { at: [x, TOP + 0.04, 0.02] })
    .cylinder(0.015, 1.18, COLOR.steel, { at: [x - 0.16, TOP + 0.59, -0.06], finish: 'metal' })
    .box([0.32, 0.03, 0.22], COLOR.iron, { at: [x - 0.12, TOP + 0.015, -0.1] })
    .box([0.17, 0.03, 0.03], COLOR.iron, { at: [x - 0.08, 1.72, -0.02] })
    .cylinder([0.026, 0.085], 0.17, COLOR.daylight, { at: [x, flask + 0.085, 0.02], finish: 'glass' })
    .cylinder(0.026, 0.05, COLOR.daylight, { at: [x, flask + 0.19, 0.02], finish: 'glass' })
    .cylinder(0.016, high - low + 0.12, COLOR.daylight, {
      at: [x, (high + low) / 2, 0.02],
      finish: 'glass',
    })
    .cylinder(0.006, 0.1, COLOR.daylight, { at: [x, low - 0.11, 0.02] })
    .box([0.07, 0.016, 0.02], COLOR.coral, { at: [x, low - 0.05, 0.035] })
    // The probe of the pH meter with its lead
    .cylinder(0.009, 0.2, COLOR.teal, { at: [x + 0.015, flask + 0.17, 0.02] }, 8)
    .tube(
      [
        [x + 0.015, flask + 0.27, 0.02],
        [x + 0.14, 1.38, 0],
        [0.2, 1.3, -0.12],
      ],
      0.005,
      COLOR.rubber,
    )
    .box([0.06, 0.4, 0.05], COLOR.slate, { at: [0.42, TOP + 0.18, -0.2] })
  for (let i = 0; i <= 10; i++)
    titrator.box([i % 5 ? 0.012 : 0.022, 0.002, 0.003], COLOR.iron, {
      at: [x, high - (i / 10) * (high - low), 0.036],
    })
  casing(titrator, BURETTE.screen.at, BURETTE.screen.size)

  const cup = new Kit()
    .cylinder([0.12, 0.105], 0.22, COLOR.daylight, { at: [0, CUP.y + 0.11, 0.05], finish: 'glass' })
    .cylinder(0.12, 0.02, COLOR.cream, { at: [0, CUP.y - 0.01, 0.05] })
    .cylinder(0.006, 0.34, COLOR.steel, { at: [0.06, CUP.y + 0.21, 0.05], finish: 'metal' }, 8)
    .cylinder(0.012, 0.6, COLOR.steel, { at: [-0.18, TOP + 0.3, -0.05], finish: 'metal' })
    .box([0.2, 0.012, 0.012], COLOR.iron, { at: [-0.09, CUP.y + 0.42, -0.02] })
    .box([0.06, 0.5, 0.05], COLOR.slate, { at: [0, TOP + 0.24, -0.24] })
  casing(cup, CUP.screen.at, CUP.screen.size)

  const cells = new Kit().box([0.06, 0.55, 0.05], COLOR.slate, { at: [0, TOP + 0.27, -0.24] })
  for (const s of [-1, 1])
    cells
      .cylinder(0.095, 0.17, COLOR.daylight, { at: [s * HALF.x, TOP + 0.09, 0.05], finish: 'glass' })
      .tube(
        [
          [s * HALF.x, 1.15, 0.05],
          [s * (HALF.x + 0.05), 1.3, 0],
          [s * 0.14, 1.46, -0.16],
        ],
        0.006,
        s < 0 ? COLOR.rubber : COLOR.coral,
      )
  casing(cells, HALF.screen.at, HALF.screen.size)
  return {
    wall: COLOR.mint,
    build: (kit) => benches(kit, { x: 0, width: 1.5 }),
    fixed: {
      titrator: placed(titrator, [-1.55, 0, Z]),
      calorimeter: placed(cup, [0.1, 0, Z]),
      'half-cells': placed(cells, [1.55, 0, Z]),
    },
    slots: { calorimeter: [{ at: [0, CUP.y + 0.26, 0.05] }] },
    bench: benchOf(0, 1.5),
    shadows: [SHADOW],
    lamp: [0, 2.3, -1],
    view: VIEW,
  }
}

function light(): Bay {
  const photo = new Kit()
    .box([0.8, 0.16, 0.5], COLOR.paper, { at: [0, TOP + 0.09, 0] })
    .box([0.74, 0.2, 0.36], COLOR.paper, { at: [0, TOP + 0.24, -0.05] })
    .box([0.12, 0.02, 0.12], COLOR.iron, { at: [-0.24, TOP + 0.345, 0] })
    .box([0.24, 0.05, 0.012], COLOR.denim, { at: [-0.22, TOP + 0.09, 0.252] })
    .box([0.05, 0.12, 0.09], COLOR.slate, { at: [0.12, TOP + 0.19, 0.2] })
  casing(photo, PHOTO.screen.at, PHOTO.screen.size)

  const rail = new Kit()
    .box([0.16, 0.05, 0.8], COLOR.iron, { at: [0, TOP + 0.025, 0.05] })
    .cylinder(0.012, RAIL.y - TOP - 0.04, COLOR.steel, { at: [0, (RAIL.y + TOP) / 2, RAIL.slide] })
    .cylinder(0.012, RAIL.y - TOP - 0.05, COLOR.steel, { at: [0, (RAIL.y + TOP) / 2, RAIL.lamp] })
    .cylinder(0.045, 0.012, COLOR.iron, { at: [0, RAIL.y, RAIL.lamp] })
  casing(rail, RAIL.wall.at, RAIL.wall.size)
  return {
    wall: COLOR.slate,
    build: (kit) => benches(kit, { x: -0.9, width: 1.5 }),
    fixed: {
      spectrophotometer: placed(photo, [-1.65, 0, Z]),
      'optical-bench': placed(rail, [0.85, 0, Z]),
    },
    slots: {
      spectrophotometer: [{ at: [-0.24, TOP + 0.335, 0] }],
      'optical-bench': [{ at: [0, RAIL.y + 0.006, RAIL.lamp] }],
    },
    bench: benchOf(-0.9, 1.5),
    shadows: [SHADOW],
    lamp: [0, 2.3, -1],
    view: VIEW,
  }
}

function motion(): Bay {
  const track = new Kit()
    .box([TRACK.long, 0.09, 0.1], COLOR.steel, { at: [0, TRACK.y - 0.05, 0], finish: 'metal' })
    .cylinder(0.1, 0.16, COLOR.slate, { at: [TRACK.long / 2 - 0.3, TOP + 0.08, -0.26] })
  for (const s of [-1, 1])
    track
      .box([0.1, 0.11, 0.18], COLOR.iron, { at: [s * (TRACK.long / 2 - 0.25), TOP + 0.055, 0] })
      .box([0.04, 0.1, 0.12], COLOR.brass, { at: [s * (TRACK.long / 2 - 0.01), TRACK.y + 0.04, 0] })
      // A light gate: an arch over the track
      .box([0.03, 0.26, 0.03], COLOR.teal, { at: [s * 0.55, TRACK.y + 0.06, -0.1] })
      .box([0.03, 0.26, 0.03], COLOR.teal, { at: [s * 0.55, TRACK.y + 0.06, 0.1] })
      .box([0.03, 0.03, 0.23], COLOR.teal, { at: [s * 0.55, TRACK.y + 0.2, 0] })
  for (let i = 0; i < 24; i++)
    track.cylinder(
      0.005,
      0.004,
      COLOR.iron,
      { at: [((i + 0.5) / 24 - 0.5) * TRACK.long, TRACK.y - 0.004, 0] },
      5,
    )
  casing(track, TRACK.screen.at, TRACK.screen.size)

  const scope = new Kit()
    .box([0.94, 0.52, 0.34], COLOR.cream, { at: [0, TOP + 0.27, 0] })
    .cylinder(0.028, 0.03, COLOR.iron, { at: [0.25, TOP + 0.4, 0.175], turn: [PI / 2, 0, 0] })
    .cylinder(0.028, 0.03, COLOR.iron, { at: [0.36, TOP + 0.4, 0.175], turn: [PI / 2, 0, 0] })
    .cylinder(0.018, 0.03, COLOR.brass, { at: [0.3, TOP + 0.12, 0.175], turn: [PI / 2, 0, 0] })
    .box([0.2, 0.012, 0.14], COLOR.rubber, { at: [0.3, TOP + 0.006, 0.28] })
  casing(scope, SCOPE.at, SCOPE.size)
  return {
    wall: COLOR.sky,
    build: (kit) => benches(kit, { x: 1.2, width: 1.2 }),
    fixed: { 'air-track': placed(track, [-0.95, 0, Z]), oscilloscope: placed(scope, [1.75, 0, Z]) },
    slots: { oscilloscope: [{ at: [0.3, TOP + 0.012, 0.28] }] },
    bench: benchOf(1.2, 1.2),
    shadows: [SHADOW],
    lamp: [0, 2.3, -1],
    view: VIEW,
  }
}

function fields(): Bay {
  const [, hook, front] = PENDULUM.hook
  const pendulum = new Kit()
    // A bracket on the wall, so that the thread hangs free in front of the bench
    .box([0.06, 0.06, front + 0.42], COLOR.iron, { at: [0, hook + 0.03, (front - 0.42) / 2] })
    .box([0.2, 0.3, 0.04], COLOR.iron, { at: [0, hook, -0.42] })
    .box([0.06, 0.3, 0.05], COLOR.slate, { at: [0.42, TOP + 0.15, -0.05] })
  casing(pendulum, PENDULUM.screen.at, PENDULUM.screen.size)
  const coil = new Kit()
    .box([1.2, 0.03, 0.2], COLOR.oak, { at: [0, TOP + 0.015, 0] })
    .box([1.1, 0.012, 0.03], COLOR.steel, { at: [0, COIL.y - 0.032, 0], finish: 'metal' })
    .tube(
      [
        [0.04, COIL.y - 0.09, 0],
        [0.2, TOP + 0.05, -0.12],
        [0.1, 1.4, -0.24],
      ],
      0.006,
      COLOR.copper,
    )
  for (const s of [-1, 1])
    coil.box([0.03, COIL.y - TOP - 0.03, 0.06], COLOR.iron, {
      at: [s * 0.54, (COIL.y + TOP - 0.03) / 2, 0],
    })
  casing(coil, COIL.screen.at, COIL.screen.size)
  return {
    wall: COLOR.mint,
    build: (kit) => benches(kit, { x: 1.2, width: 1.2 }),
    fixed: {
      'pendulum-timer': placed(pendulum, [-1.3, 0, Z]),
      'magnet-coil': placed(coil, [0.95, 0, Z]),
    },
    bench: benchOf(1.2, 1.2),
    shadows: [SHADOW],
    lamp: [0, 2.3, -1],
    view: VIEW,
  }
}

function dna(): Bay {
  const cycler = new Kit()
    .box([0.72, 0.2, 0.5], COLOR.paper, { at: [0, TOP + 0.1, 0] })
    .box([0.42, 0.03, 0.26], COLOR.steel, { at: [-0.04, TOP + 0.215, -0.02], finish: 'metal' })
  for (let i = 0; i < 10; i++)
    cycler.cylinder(
      0.013,
      0.004,
      COLOR.iron,
      { at: [-0.2 + (i % 5) * 0.08, TOP + 0.232, i < 5 ? -0.07 : 0.03] },
      8,
    )
  casing(cycler, CYCLER.screen.at, CYCLER.screen.size)

  const gel = new Kit()
    .box([0.62, 0.14, 0.36], COLOR.daylight, { at: [0, TOP + 0.08, 0.02], finish: 'glass' })
    .box([0.62, 0.01, 0.36], COLOR.slate, { at: [0, TOP + 0.006, 0.02] })
    .box([0.42, 0.05, 0.3], 0xc9dfe8, { at: [0, TOP + 0.05, 0.02] })
    // The supply with its two leads
    .box([0.24, 0.16, 0.24], COLOR.denim, { at: [0.6, TOP + 0.08, 0] })
    .tube(
      [
        [0.5, TOP + 0.06, 0.13],
        [0.4, TOP + 0.03, 0.22],
        [0.29, TOP + 0.09, 0.2],
      ],
      0.007,
      COLOR.coral,
    )
    .tube(
      [
        [0.5, TOP + 0.12, 0.13],
        [0.38, TOP + 0.2, 0.1],
        [0.29, TOP + 0.1, -0.12],
      ],
      0.007,
      COLOR.rubber,
    )
  for (let i = 0; i < 5; i++)
    gel.box([0.05, 0.003, 0.014], COLOR.plum, { at: [-0.16 + i * 0.08, TOP + 0.076, -0.09] })
  casing(gel, GEL_BOX.screen.at, GEL_BOX.screen.size)
  return {
    wall: COLOR.sky,
    build(kit) {
      benches(kit, { x: 0, width: 1.6 })
      shelf(kit, -1.4, 1.4, [COLOR.coral, COLOR.teal, COLOR.brass, COLOR.plum, COLOR.leaf])
    },
    fixed: { 'thermal-cycler': placed(cycler, [-1.4, 0, Z]), 'gel-box': placed(gel, [0.95, 0, Z]) },
    slots: {
      'thermal-cycler': Array.from({ length: 5 }, (_, i) => ({
        at: [-0.2 + i * 0.08, TOP + 0.215, 0.03] as const,
      })),
      'gel-box': Array.from({ length: 5 }, (_, i) => ({
        at: [-0.16 + i * 0.08, TOP + 0.078, -0.09] as const,
      })),
    },
    bench: benchOf(0, 1.6),
    shadows: [SHADOW],
    lamp: [0, 2.3, -1],
    view: VIEW,
  }
}

function photons(): Bay {
  const { top, spots } = PHOTON
  const bench = new Kit()
    // A metal table on the bench, with rows of holes
    .box([1.9, 0.1, 0.9], COLOR.iron, { at: [0, top - 0.05, 0.06] })
    .box([1.86, 0.004, 0.86], COLOR.steel, { at: [0, top + 0.002, 0.06] })
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 5; j++)
      bench.cylinder(
        0.006,
        0.002,
        COLOR.rubber,
        { at: [-0.85 + i * 0.154, top + 0.005, -0.28 + j * 0.17] },
        6,
      )
  const post = ([x, z]: readonly [number, number], color: number) =>
    bench
      .cylinder(0.022, 0.012, COLOR.iron, { at: [x, top + 0.01, z] })
      .cylinder(0.009, 0.08, color, { at: [x, top + 0.05, z], finish: 'metal' })
  bench
    .box([0.26, 0.12, 0.13], COLOR.denim, { at: [spots.source[0] - 0.12, top + 0.08, spots.source[1]] })
    .cylinder(0.014, 0.05, COLOR.steel, {
      at: [spots.source[0] + 0.03, top + 0.09, spots.source[1]],
      turn: [0, 0, PI / 2],
    })
  for (const at of [spots.upper, spots.lower]) post(at, COLOR.steel)
  for (const [x, z] of [spots.upper, spots.lower])
    bench.box([0.1, 0.09, 0.012], COLOR.daylight, {
      at: [x, top + 0.1, z],
      turn: [0, PI / 4, 0],
      finish: 'metal',
    })
  // The fine screw behind the upper mirror
  bench.cylinder(0.012, 0.08, COLOR.brass, {
    at: [spots.upper[0] - 0.04, top + 0.1, spots.upper[1] - 0.05],
    turn: [PI / 2, 0, 0],
  })
  casing(bench, PHOTON.screen.at, PHOTON.screen.size)

  const link = new Kit()
  for (const [x, color] of [
    [-0.42, COLOR.teal],
    [0.42, COLOR.plum],
  ] as const)
    link
      .box([0.3, 0.2, 0.3], color, { at: [x, TOP + 0.1, 0] })
      .box([0.2, 0.05, 0.01], COLOR.slate, { at: [x, TOP + 0.12, 0.152] })
  for (let i = 0; i < 3; i++)
    link.ring(0.12, 0.008, COLOR.brass, { at: [0, TOP + 0.03 + i * 0.018, 0.02], turn: [PI / 2, 0, 0] })
  link
    .cylinder(0.008, 0.2, COLOR.brass, { at: [-0.19, TOP + 0.05, 0.02], turn: [0, 0, PI / 2] })
    .cylinder(0.008, 0.2, COLOR.brass, { at: [0.19, TOP + 0.05, 0.02], turn: [0, 0, PI / 2] })
  casing(link, KEY_BENCH.screen.at, KEY_BENCH.screen.size)
  return {
    wall: COLOR.slate,
    build(kit) {
      benches(kit, { x: 0.1, width: 1.2 })
    },
    fixed: { 'photon-bench': placed(bench, [-0.8, 0, Z]), 'key-bench': placed(link, [1.2, 0, Z]) },
    bench: benchOf(0.1, 1.2),
    shadows: [SHADOW],
    lamp: [0, 2.3, -1],
    view: { eye: [0, 2.05, 2], target: [0, 1.2, -2] },
  }
}

function microbes(): Bay {
  const incubator = new Kit()
    .box([1, 0.05, 0.6], COLOR.steel, { at: [0, TOP + 0.03, 0] })
    .box([1, 0.05, 0.6], COLOR.steel, { at: [0, TOP + 0.95, 0] })
    .box([1, 0.9, 0.04], COLOR.cream, { at: [0, TOP + 0.5, -0.28] })
    .box([0.94, 0.02, 0.5], COLOR.steel, { at: [0, TOP + 0.47, 0], finish: 'metal' })
    .box([0.03, 0.3, 0.03], COLOR.iron, { at: [0.4, TOP + 0.5, 0.32] })
  for (const s of [-1, 1]) incubator.box([0.05, 0.92, 0.6], COLOR.steel, { at: [s * 0.48, TOP + 0.49, 0] })
  const burner = new Kit()
    .cylinder([0.05, 0.07], 0.025, COLOR.iron, { at: [0, 0.0125, 0] })
    .cylinder(0.013, 0.18, COLOR.brass, { at: [0, 0.115, 0], finish: 'metal' })
    .tube(
      [
        [0, 0.035, 0],
        [0.12, 0.02, -0.04],
        [0.2, 0.012, -0.22],
      ],
      0.009,
      COLOR.coral,
    )
  return {
    wall: COLOR.mint,
    build(kit) {
      benches(kit, { x: 0.3, width: 2 })
      shelf(kit, 1.3, 1.6, [COLOR.daylight, COLOR.brass, COLOR.cream, COLOR.daylight, COLOR.copper])
      kit.box([0.5, 0.012, 0.5], COLOR.concrete, { at: [0.5, TOP + 0.006, Z + 0.1] })
    },
    fixed: {
      incubator: placed(incubator, [-1.6, 0, Z]),
      'gas-burner': placed(burner, [0.5, TOP + 0.012, Z + 0.1]),
    },
    slots: {
      incubator: Array.from({ length: 6 }, (_, i) => ({
        at: [((i % 3) - 1) * 0.28, TOP + (i < 3 ? 0.58 : 0.15), 0.08] as const,
        // Leaning back, so that the jelly can be seen through the door
        turn: [1.05, 0, 0] as const,
      })),
    },
    bench: benchOf(0.3, 2),
    shadows: [SHADOW],
    lamp: [0, 2.3, -1],
    view: VIEW,
  }
}

// --- Tools ---

const standing = (draw: Model['draw']): Model => ({ pose: 'standing', draw })
const tube = (cap: number) =>
  standing((kit) =>
    kit
      .cone(0.016, 0.05, COLOR.daylight, { at: [0, 0.028, 0], turn: [PI, 0, 0] })
      .cylinder(0.018, 0.014, cap, { at: [0, 0.058, 0] }, 10),
  )
const MODELS: Partial<Record<keyof typeof RESEARCH_EQUIPMENT, Model>> = {
  'safety-goggles': standing((kit) =>
    kit
      .box([0.2, 0.09, 0.05], COLOR.teal)
      .box([0.175, 0.066, 0.02], COLOR.daylight, { at: [0, 0, 0.022] })
      .ring(0.1, 0.008, COLOR.rubber, { at: [0, 0, -0.05], turn: [PI / 2, 0, 0] }),
  ),
  'laser-goggles': standing((kit) =>
    kit
      .box([0.2, 0.08, 0.05], COLOR.rubber)
      .box([0.175, 0.056, 0.02], COLOR.leaf, { at: [0, 0, 0.022] })
      .ring(0.1, 0.008, COLOR.coral, { at: [0, 0, -0.05], turn: [PI / 2, 0, 0] }),
  ),
  'lab-gloves': standing((kit) => gloves(kit, 0x5b8fc9, 0.03)),
  'data-logger': standing((kit) => {
    kit
      .box([0.2, 0.025, 0.14], COLOR.slate, { at: [0, 0.0125, 0] })
      .box([0.16, 0.004, 0.1], COLOR.daylight, { at: [0, 0.026, 0] })
      .cylinder(0.012, 0.06, COLOR.brass, { at: [0.15, 0.012, 0.03], turn: [0, 0, PI / 2] })
    for (let i = 0; i < 4; i++)
      kit.box([0.02, 0.003, 0.015 + 0.016 * i], COLOR.teal, { at: [-0.05 + i * 0.032, 0.029, 0.02] })
    return kit
  }),
  'salt-jar': standing((kit) =>
    kit
      .cylinder(0.045, 0.07, 0xfbf9f3, { at: [0, 0.04, 0] })
      .cylinder(0.05, 0.1, COLOR.daylight, { at: [0, 0.052, 0], finish: 'glass' })
      .cylinder(0.052, 0.022, COLOR.coral, { at: [0, 0.113, 0] }),
  ),
  'metal-block': standing((kit) => kit.box([0.09, 0.006, 0.09], COLOR.oak, { at: [0, 0.003, 0] })),
  cuvette: standing((kit) =>
    kit.box([0.032, 0.09, 0.032], COLOR.daylight, { at: [0, 0.045, 0], finish: 'glass' }),
  ),
  'light-source': standing((kit) =>
    kit
      .cylinder(0.04, 0.012, COLOR.iron, { at: [0, 0.006, 0] })
      .cylinder(0.008, 0.05, COLOR.steel, { at: [0, 0.03, 0] })
      .box([0.05, 0.02, 0.04], COLOR.slate, { at: [0, 0.052, 0] }),
  ),
  sensor: standing((kit) =>
    kit
      .box([0.1, 0.04, 0.07], COLOR.leaf, { at: [0, 0.02, 0] })
      .cylinder(0.016, 0.05, COLOR.iron, { at: [-0.02, 0.06, 0] })
      .cylinder(0.008, 0.06, COLOR.brass, { at: [0.075, 0.02, 0], turn: [0, 0, PI / 2] }),
  ),
  'sample-tube': tube(COLOR.coral),
  'dna-ladder': tube(COLOR.denim),
  'wire-loop': standing((kit) =>
    kit
      .cylinder(0.008, 0.14, COLOR.iron, { at: [-0.05, 0.01, 0], turn: [0, 0, PI / 2] })
      .cylinder(0.003, 0.08, COLOR.steel, { at: [0.055, 0.01, 0], turn: [0, 0, PI / 2] }, 6)
      .ring(0.012, 0.003, COLOR.steel, { at: [0.107, 0.01, 0], turn: [PI / 2, 0, 0] }),
  ),
  pipette: standing((kit) =>
    kit
      .cylinder(0.016, 0.13, COLOR.denim, { at: [-0.03, 0.018, 0], turn: [0, 0, PI / 2] })
      .cylinder(0.01, 0.03, COLOR.coral, { at: [-0.11, 0.018, 0], turn: [0, 0, PI / 2] })
      .cone(0.01, 0.09, COLOR.cream, { at: [0.08, 0.018, 0], turn: [0, 0, -PI / 2] }),
  ),
  'culture-bottle': standing((kit) =>
    kit
      .cylinder(0.034, 0.06, 0xeae0b8, { at: [0, 0.034, 0] })
      .cylinder(0.038, 0.1, COLOR.daylight, { at: [0, 0.052, 0], finish: 'glass' })
      .cylinder(0.026, 0.03, COLOR.denim, { at: [0, 0.117, 0] }),
  ),
  'culture-plate': standing((kit) =>
    kit
      .cylinder(PLATE + 0.004, 0.018, COLOR.cream, { at: [0, 0.01, 0] }, 24)
      .cylinder(PLATE + 0.008, 0.022, COLOR.daylight, { at: [0, 0.013, 0], finish: 'glass' }, 24),
  ),
}
const MODEL_SET = new ModelSet(MODELS)

export const create = siteScene({
  bays: { chemistry, light, photons, entrance, motion, fields, dna, microbes },
  models: MODEL_SET,
  bring: BRING,
  indicators: {
    'air-track': [TRACK.long / 2 - 0.3, TOP + 0.1, -0.15],
    'thermal-cycler': [-0.3, TOP + 0.1, 0.255],
    'gas-burner': [0, 0.035, 0.062],
  },
  closeUps: ['light', 'photons', 'motion', 'fields', 'dna', 'microbes'],
  ends: COLOR.paper,
  floor: 0xc9ccc8,
  post: COLOR.paper,
})
