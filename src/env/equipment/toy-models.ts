import { Group } from 'three'
import type { World } from '../interaction/world'
import { COLOR, Kit } from '../look'
import type { BoardModel } from './board-models'
import { toyOf, type Toy } from './toys'

// How the toys look. Each is about 10 cm wide, and shows its best side to somebody who looks down at a table.

const { PI, cos, sin } = Math
const UP = [PI / 2, 0, 0] as const
const SIDE = [0, 0, PI / 2] as const
/** Things that stand upright lean back a little. */
const LEAN = -0.6
const GREEN = 0x5d8f45
const PINK = 0xe3a0a0
const ORANGE = 0xe0843a
const WATER = 0x5b93ad

const stand = (kit = new Kit()) =>
  kit
    .cylinder(0.02, 0.005, COLOR.oak, { at: [0, 0.0025, 0] }, 14)
    .cylinder(0.003, 0.05, COLOR.oak, { at: [0, 0.026, 0] }, 6)
const cloud = (kit: Kit, y: number, color: number) => {
  for (const [x, r] of [
    [-0.03, 0.017],
    [-0.006, 0.026],
    [0.022, 0.021],
    [0.04, 0.013],
  ] as const)
    kit.ball(r, color, { at: [x, y, 0] }, 2)
  return kit
}
const ground = (kit = new Kit()) =>
  kit
    .cylinder([0.034, 0.028], 0.022, COLOR.terracotta, { at: [0, 0.011, 0] }, 16)
    .cylinder(0.03, 0.002, COLOR.walnut, { at: [0, 0.0225, 0] }, 16)

const DRAW: Record<Toy, () => Kit> = {
  bed: () => {
    const kit = new Kit()
      .box([0.1, 0.012, 0.062], COLOR.oak, { at: [0, 0.02, 0] })
      .box([0.094, 0.01, 0.056], COLOR.paper, { at: [0, 0.03, 0] })
      .box([0.066, 0.012, 0.06], COLOR.denim, { at: [0.016, 0.031, 0] })
      .box([0.02, 0.01, 0.04], COLOR.cream, { at: [-0.034, 0.039, 0] })
      .box([0.006, 0.05, 0.062], COLOR.walnut, { at: [-0.05, 0.025, 0] })
      .box([0.006, 0.034, 0.062], COLOR.walnut, { at: [0.05, 0.017, 0] })
    return kit
  },
  bee: () => {
    const kit = new Kit()
    for (let i = 0; i < 5; i++)
      kit.cylinder(
        0.02 - Math.abs(i - 2) * 0.0035,
        0.012,
        i % 2 ? COLOR.iron : COLOR.brass,
        {
          at: [(i - 2) * 0.012 + 0.006, 0.026, 0],
          turn: SIDE,
        },
        14,
      )
    kit.ball(0.013, COLOR.iron, { at: [-0.032, 0.026, 0] }, 2)
    for (const side of [-1, 1])
      kit
        .cylinder(
          0.016,
          0.002,
          COLOR.sky,
          { at: [0.004, 0.046, side * 0.02], turn: [side * -0.4, 0, 0] },
          14,
        )
        .cylinder(0.001, 0.02, COLOR.iron, { at: [-0.044, 0.038, side * 0.006], turn: [0, 0, 0.6] }, 4)
    return kit
  },
  bell: () =>
    new Kit()
      .spin(
        [
          [0.036, 0],
          [0.03, 0.008],
          [0.022, 0.03],
          [0.017, 0.05],
          [0.001, 0.06],
        ],
        COLOR.brass,
        { at: [0, 0.008, 0] },
        18,
      )
      .ball(0.009, COLOR.iron, { at: [0, 0.007, 0] }, 1)
      .ring(0.008, 0.003, COLOR.brass, { at: [0, 0.074, 0] }),
  bird: () => {
    const kit = new Kit()
      .ball(0.024, COLOR.denim, { at: [0.004, 0.028, 0] }, 2)
      .ball(0.016, COLOR.denim, { at: [-0.018, 0.048, 0] }, 2)
      .cone(0.006, 0.016, COLOR.brass, { at: [-0.038, 0.047, 0], turn: SIDE }, 6)
      .box([0.034, 0.004, 0.018], COLOR.denim, { at: [0.036, 0.034, 0], turn: [0, 0, 0.3] })
    for (const side of [-1, 1])
      kit
        .box([0.03, 0.004, 0.014], COLOR.sky, {
          at: [0.008, 0.036, side * 0.022],
          turn: [side * 0.6, 0, 0],
        })
        .ball(0.0025, COLOR.rubber, { at: [-0.027, 0.054, side * 0.009] }, 1)
        .cylinder(0.0015, 0.012, COLOR.brass, { at: [0, 0.005, side * 0.008] }, 4)
    return kit
  },
  box: () =>
    new Kit()
      .box([0.08, 0.05, 0.06], COLOR.sandstone, { at: [0, 0.025, 0] })
      .box([0.081, 0.051, 0.012], COLOR.cream, { at: [0, 0.0255, 0] }),
  bus: () => {
    const kit = new Kit()
      .box([0.11, 0.044, 0.05], COLOR.brass, { at: [0, 0.034, 0] })
      .box([0.1, 0.005, 0.044], COLOR.cream, { at: [0, 0.058, 0] })
      .box([0.112, 0.004, 0.051], COLOR.iron, { at: [0, 0.026, 0] })
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++) {
        kit.box([0.017, 0.015, 0.002], COLOR.sky, { at: [(i - 1.5) * 0.024, 0.042, side * 0.025] })
        if (i % 3 === 0)
          kit.cylinder(
            0.012,
            0.01,
            COLOR.rubber,
            {
              at: [(i - 1.5) * 0.024, 0.012, side * 0.021],
              turn: UP,
            },
            14,
          )
      }
    return kit
  },
  cloud: () => cloud(stand(), 0.056, COLOR.steel),
  cup: () =>
    new Kit()
      .cylinder([0.03, 0.023], 0.045, COLOR.teal, { at: [0, 0.0225, 0] }, 18)
      .cylinder(0.026, 0.002, COLOR.walnut, { at: [0, 0.045, 0] }, 18)
      .ring(0.014, 0.004, COLOR.teal, { at: [0.036, 0.024, 0] }),
  duck: () => {
    const kit = new Kit()
      .ball(0.026, COLOR.brass, { at: [0.008, 0.022, 0] }, 2)
      .ball(0.021, COLOR.brass, { at: [0.024, 0.024, 0] }, 2)
      .ball(0.018, COLOR.brass, { at: [-0.018, 0.05, 0] }, 2)
      .box([0.02, 0.005, 0.016], ORANGE, { at: [-0.04, 0.047, 0] })
      .cone(0.01, 0.02, COLOR.brass, { at: [0.046, 0.034, 0], turn: [0, 0, -0.9] }, 6)
    for (const side of [-1, 1]) kit.ball(0.003, COLOR.rubber, { at: [-0.028, 0.056, side * 0.011] }, 1)
    return kit
  },
  key: () =>
    new Kit()
      .ring(0.018, 0.005, COLOR.brass, { at: [-0.034, 0.006, 0], turn: UP })
      .box([0.066, 0.008, 0.008], COLOR.brass, { at: [0.016, 0.006, 0] })
      .box([0.007, 0.008, 0.018], COLOR.brass, { at: [0.044, 0.006, 0.01] })
      .box([0.007, 0.008, 0.013], COLOR.brass, { at: [0.03, 0.006, 0.008] }),
  leaf: () => {
    const kit = new Kit()
    // Widest near its stem
    for (const [i, half] of [0.006, 0.017, 0.024, 0.026, 0.023, 0.017, 0.009].entries())
      kit.box([0.0125, 0.004, half * 2], GREEN, { at: [-0.032 + i * 0.012, 0.004, 0] })
    kit.box([0.108, 0.003, 0.003], COLOR.leaf, { at: [-0.006, 0.0065, 0] })
    for (let i = 0; i < 4; i++)
      for (const side of [-1, 1])
        kit.box([0.022, 0.002, 0.002], COLOR.leaf, {
          at: [-0.014 + i * 0.013, 0.0066, side * 0.007],
          turn: [0, side * -0.8, 0],
        })
    return kit
  },
  pig: () => {
    const kit = new Kit()
      .ball(0.026, PINK, { at: [0.012, 0.034, 0] }, 2)
      .ball(0.024, PINK, { at: [-0.006, 0.034, 0] }, 2)
      .ball(0.019, PINK, { at: [-0.032, 0.04, 0] }, 2)
      .cylinder(0.0095, 0.009, 0xc97f83, { at: [-0.052, 0.038, 0], turn: SIDE }, 12)
      .ring(0.006, 0.002, PINK, { at: [0.041, 0.042, 0] })
    for (const side of [-1, 1]) {
      kit
        .cone(0.008, 0.014, 0xc97f83, { at: [-0.03, 0.06, side * 0.011], turn: [side * 0.4, 0, 0.2] }, 4)
        .ball(0.0025, COLOR.rubber, { at: [-0.046, 0.048, side * 0.008] }, 1)
      for (const x of [-0.012, 0.024])
        kit.cylinder(0.0055, 0.018, 0xc97f83, { at: [x, 0.009, side * 0.012] }, 8)
    }
    return kit
  },
  rain: () => {
    const kit = cloud(stand(), 0.06, COLOR.steel)
    for (let i = 0; i < 7; i++)
      kit.cone(
        0.0045,
        0.014,
        WATER,
        {
          at: [-0.036 + i * 0.012, 0.018 + (i % 3) * 0.008, 0.022 - (i % 2) * 0.01],
        },
        6,
      )
    return kit
  },
  seed: () => {
    const kit = new Kit()
    for (const [x, r] of [
      [-0.018, 0.011],
      [-0.006, 0.016],
      [0.008, 0.017],
      [0.02, 0.013],
    ] as const)
      kit.ball(r, COLOR.walnut, { at: [x, 0.015, 0] }, 2)
    return kit.cone(0.007, 0.018, COLOR.walnut, { at: [0.035, 0.015, 0], turn: [0, 0, -PI / 2] }, 8)
  },
  snake: () =>
    new Kit()
      .tube(
        Array.from({ length: 9 }, (_, i) => [0.055 - i * 0.012, 0.008, sin(i * 1.4) * 0.018] as const),
        0.0075,
        GREEN,
      )
      .ball(0.012, GREEN, { at: [-0.05, 0.012, sin(11.4) * 0.018] }, 2)
      .box([0.016, 0.001, 0.003], COLOR.coral, { at: [-0.066, 0.011, sin(11.4) * 0.018] })
      .ball(0.0025, COLOR.rubber, { at: [-0.054, 0.022, sin(11.4) * 0.018 - 0.005] }, 1)
      .ball(0.0025, COLOR.rubber, { at: [-0.054, 0.022, sin(11.4) * 0.018 + 0.005] }, 1),
  snow: () => {
    const kit = new Kit()
      .cylinder(0.046, 0.004, COLOR.denim, { at: [0, 0.002, 0] }, 18)
      .ball(0.022, COLOR.daylight, { at: [-0.012, 0.008, 0.004] }, 2)
      .ball(0.017, COLOR.daylight, { at: [0.016, 0.008, 0.006] }, 2)
    for (const [x, y, z] of [
      [-0.026, 0.054, -0.01],
      [0.004, 0.066, -0.014],
      [0.03, 0.048, -0.01],
    ] as const) {
      kit.cylinder(0.0008, y, COLOR.steel, { at: [x, y / 2, z] }, 4)
      for (let i = 0; i < 3; i++)
        kit.box([0.022, 0.003, 0.003], COLOR.daylight, { at: [x, y, z], turn: [LEAN, 0, (i * PI) / 3] })
    }
    return kit
  },
  sock: () => {
    const kit = new Kit()
    for (let i = 0; i < 5; i++)
      kit.box([0.03, 0.014, 0.0125], i % 2 ? COLOR.paper : COLOR.coral, {
        at: [0.016, 0.008, -0.036 + i * 0.0125],
      })
    return kit
      .box([0.052, 0.014, 0.026], COLOR.coral, { at: [0.002, 0.008, 0.032] })
      .cylinder(0.013, 0.0142, COLOR.paper, { at: [-0.026, 0.008, 0.032] }, 14)
      .box([0.034, 0.016, 0.008], COLOR.denim, { at: [0.016, 0.009, -0.044] })
  },
  sprout: () => {
    const kit = ground().cylinder(0.0028, 0.036, GREEN, { at: [0, 0.04, 0] }, 6)
    for (const side of [-1, 1])
      kit
        .box([0.026, 0.003, 0.015], GREEN, { at: [side * 0.014, 0.062, 0], turn: [0, 0, side * 0.45] })
        .cylinder(0.0074, 0.003, GREEN, { at: [side * 0.0255, 0.0675, 0], turn: [0, 0, side * 0.45] }, 10)
    return kit
  },
  sun: () => {
    const kit = stand().cylinder(
      0.024,
      0.008,
      COLOR.brass,
      {
        at: [0, 0.052, 0],
        turn: [PI / 2 + LEAN, 0, 0],
        finish: 'glow',
      },
      20,
    )
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * PI * 2
      // Around the disc, which leans back
      const [x, y] = [cos(angle) * 0.035, sin(angle) * 0.035]
      kit.box([0.014, 0.004, 0.006], COLOR.brass, {
        at: [x, 0.052 + y * cos(LEAN), y * sin(LEAN)],
        turn: [LEAN, 0, angle],
        finish: 'glow',
      })
    }
    return kit
  },
  tree: () =>
    new Kit()
      .cylinder(0.034, 0.003, GREEN, { at: [0, 0.0015, 0] }, 16)
      .cylinder([0.006, 0.009], 0.04, COLOR.walnut, { at: [0, 0.022, 0] }, 8)
      .ball(0.03, GREEN, { at: [0, 0.066, 0] }, 2)
      .ball(0.021, COLOR.leaf, { at: [-0.022, 0.056, 0.006] }, 2)
      .ball(0.021, COLOR.leaf, { at: [0.022, 0.058, 0.004] }, 2),
  umbrella: () => {
    const kit = new Kit()
      .cylinder(0.02, 0.005, COLOR.oak, { at: [0, 0.0025, 0] }, 14)
      .cylinder(0.0025, 0.07, COLOR.walnut, { at: [0, 0.037, 0] }, 6)
      .cone(0.05, 0.026, COLOR.coral, { at: [0, 0.07, 0] }, 8)
      .ball(0.004, COLOR.brass, { at: [0, 0.085, 0] }, 1)
    return kit
  },
}

export function buildToy(_world: World, _id: string, equipment: string): BoardModel {
  const toy = toyOf(equipment)!
  const model = DRAW[toy]().build()
  // Seen from above these would only be a round spot.
  if (toy === 'bell' || toy === 'umbrella') {
    model.rotation.x = -0.95
    model.position.set(0, toy === 'bell' ? 0.032 : 0.02, 0.02)
  }
  return { object: new Group().add(model), update() {} }
}
