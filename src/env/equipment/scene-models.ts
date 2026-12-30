import type { Group } from 'three'
import type { World } from '../interaction/world'
import { COLOR, Kit, SKIN } from '../look'
import { blob, line } from '../lab/drawing'
import { card } from './arranging-models'
import type { BoardModel } from './board-models'
// Types only: the words of all scenes would count as a part of this download.
import type { Plant, Scene } from './scenes'
import { BACK, base, columns, dome, flag, FLOOR, scene, spots, STAIR, stairHeight } from './scene-kit'
import { nameFor } from './sign'
import { writing } from './writing'

// How the first scenes on the work table and the things for them look. The parts they share are in `scene-kit.ts`.

const { PI, cos, sin } = Math
const LETTER = { width: 0.185, depth: 0.12, height: 0.01 }

const DRAW: Record<Scene, (values: Record<string, number>) => Kit> = {
  'scene-nursery'() {
    const kit = base(COLOR.denim)
    // The wall with a window, and a rug
    kit
      .box([0.5, 0.17, 0.008], COLOR.sky, { at: [0, FLOOR + 0.085, -0.168] })
      .cylinder(
        0.022,
        0.004,
        COLOR.lamplight,
        { at: [0.17, FLOOR + 0.13, -0.162], turn: [PI / 2, 0, 0] },
        16,
      )
      .cylinder(0.12, 0.003, COLOR.plum, { at: [0, FLOOR + 0.002, BACK] }, 20)
    // The cradle on its two bent feet
    for (const x of [-0.085, 0.085]) {
      kit.tube(
        [
          [x, FLOOR + 0.022, BACK - 0.055],
          [x, FLOOR + 0.006, BACK],
          [x, FLOOR + 0.022, BACK + 0.055],
        ],
        0.005,
        COLOR.walnut,
      )
      kit.box([0.01, 0.075, 0.09], COLOR.oak, { at: [x, FLOOR + 0.055, BACK] })
    }
    return kit
      .box([0.17, 0.012, 0.085], COLOR.oak, { at: [0, FLOOR + 0.025, BACK] })
      .box([0.17, 0.04, 0.008], COLOR.oak, { at: [0, FLOOR + 0.042, BACK - 0.042] })
      .box([0.17, 0.03, 0.008], COLOR.oak, { at: [0, FLOOR + 0.037, BACK + 0.042] })
      .box([0.045, 0.02, 0.06], COLOR.paper, { at: [-0.055, FLOOR + 0.042, BACK] })
      .ball(0.02, SKIN[2], { at: [-0.052, FLOOR + 0.064, BACK] }, 2)
      .box([0.1, 0.03, 0.07], COLOR.coral, { at: [0.03, FLOOR + 0.047, BACK] })
  },
  'scene-parade'() {
    const kit = base(COLOR.concrete)
    const y = FLOOR + 0.062
    kit
      .cylinder(0.06, 0.07, COLOR.coral, { at: [0, y, BACK], turn: [PI / 2, 0, 0] }, 20)
      .ring(0.06, 0.006, COLOR.brass, { at: [0, y, BACK + 0.034] })
      .ring(0.06, 0.006, COLOR.brass, { at: [0, y, BACK - 0.034] })
      .cylinder(0.056, 0.002, COLOR.paper, { at: [0, y, BACK + 0.037], turn: [PI / 2, 0, 0] }, 20)
    for (const s of [-1, 1])
      kit
        .cylinder(
          0.004,
          0.09,
          COLOR.pine,
          { at: [s * 0.035, y + 0.045, BACK + 0.055], turn: [0.5, 0, s * 0.6] },
          6,
        )
        .ball(0.01, COLOR.cream, { at: [s * 0.012, y + 0.012, BACK + 0.048] })
        .cylinder(0.004, 0.17, COLOR.walnut, { at: [s * 0.24, FLOOR + 0.085, BACK - 0.05] }, 6)
    // Small flags on a string between two poles
    const colors = [COLOR.teal, COLOR.brass, COLOR.plum, COLOR.leaf]
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 0.053
      const hang = FLOOR + 0.13 + (x * x) / 0.0576 / 28
      kit.cone(0.017, 0.034, colors[i % 4]!, { at: [x, hang, BACK - 0.05], turn: [PI, 0, 0] }, 3)
    }
    return kit
  },
  'scene-town-hall'() {
    const kit = base(COLOR.leaf)
      .box([0.15, 0.07, 0.09], COLOR.brick, { at: [-0.06, FLOOR + 0.035, BACK] })
      .box([0.165, 0.012, 0.105], COLOR.slate, { at: [-0.06, FLOOR + 0.076, BACK] })
      .box([0.045, 0.135, 0.045], COLOR.brick, { at: [-0.06, FLOOR + 0.067, BACK + 0.03] })
      .cone(0.038, 0.04, COLOR.slate, { at: [-0.06, FLOOR + 0.154, BACK + 0.03], turn: [0, PI / 4, 0] }, 4)
      .cylinder(
        0.015,
        0.003,
        COLOR.paper,
        { at: [-0.06, FLOOR + 0.115, BACK + 0.053], turn: [PI / 2, 0, 0] },
        14,
      )
      .box([0.022, 0.035, 0.003], COLOR.walnut, { at: [-0.06, FLOOR + 0.018, BACK + 0.054] })
    // A tree and a bench in the park
    return kit
      .cylinder(0.007, 0.05, COLOR.walnut, { at: [0.12, FLOOR + 0.025, BACK - 0.02] }, 7)
      .ball(0.038, 0x47703a, { at: [0.12, FLOOR + 0.075, BACK - 0.02] })
      .box([0.07, 0.005, 0.022], COLOR.oak, { at: [0.19, FLOOR + 0.018, BACK + 0.03] })
      .box([0.07, 0.018, 0.004], COLOR.oak, { at: [0.19, FLOOR + 0.032, BACK + 0.019] })
      .box([0.004, 0.018, 0.018], COLOR.iron, { at: [0.165, FLOOR + 0.009, BACK + 0.03] })
      .box([0.004, 0.018, 0.018], COLOR.iron, { at: [0.215, FLOOR + 0.009, BACK + 0.03] })
  },
  'scene-state-house'() {
    const kit = base(COLOR.leaf)
      .box([0.34, 0.06, 0.08], COLOR.terracotta, { at: [0, FLOOR + 0.03, BACK] })
      .box([0.35, 0.008, 0.09], COLOR.paper, { at: [0, FLOOR + 0.064, BACK] })
      .cylinder(0.045, 0.025, COLOR.paper, { at: [0, FLOOR + 0.08, BACK] }, 14)
    dome(kit, 0.043, COLOR.brass, FLOOR + 0.092)
    return columns(kit, 6, 0.13, 0.06, BACK + 0.05).box([0.15, 0.01, 0.03], COLOR.paper, {
      at: [0, FLOOR + 0.064, BACK + 0.048],
    })
  },
  'scene-capitol'() {
    const kit = base(COLOR.leaf)
      .box([0.46, 0.014, 0.13], COLOR.concrete, { at: [0, FLOOR + 0.007, BACK] })
      .box([0.14, 0.066, 0.1], COLOR.paper, { at: [0, FLOOR + 0.047, BACK] })
      .cylinder(0.05, 0.02, COLOR.cream, { at: [0, FLOOR + 0.09, BACK] }, 16)
      .cylinder(0.041, 0.03, COLOR.paper, { at: [0, FLOOR + 0.115, BACK] }, 16)
    for (const s of [-1, 1])
      kit
        .box([0.13, 0.054, 0.08], COLOR.paper, { at: [s * 0.15, FLOOR + 0.041, BACK] })
        .box([0.135, 0.006, 0.085], COLOR.cream, { at: [s * 0.15, FLOOR + 0.071, BACK] })
    dome(kit, 0.041, COLOR.paper, FLOOR + 0.13)
    kit.cylinder(0.008, 0.02, COLOR.cream, { at: [0, FLOOR + 0.184, BACK] }, 8)
    columns(kit, 8, 0.12, 0.05, BACK + 0.056, FLOOR + 0.014)
    return flag(kit, 0.235, FLOOR, 0.15, COLOR.coral)
  },
  'scene-stair'({ step = 1 }) {
    // Stairs one to four stand beside each other, so together they are one flight.
    const height = stairHeight(step)
    return new Kit().box([STAIR.width, height, STAIR.depth], COLOR.sandstone, { at: [0, height / 2, 0] })
  },
  'land-rainforest'() {
    const kit = base(0x4a3626).tube(
      [
        [-0.26, FLOOR + 0.001, BACK - 0.03],
        [-0.08, FLOOR + 0.001, BACK + 0.02],
        [0.1, FLOOR + 0.001, BACK - 0.02],
        [0.26, FLOOR + 0.001, BACK + 0.03],
      ],
      0.012,
      0x7c6a48,
    )
    for (const [x, z] of spots(14, 3))
      kit.cylinder(0.008, 0.002, 0x7f6a35, { at: [x, FLOOR + 0.001, z] }, 5)
    return kit
  },
  'land-desert'() {
    const kit = base(COLOR.sandstone)
    for (const [i, [x, z]] of spots(5, 8).entries())
      kit.spin(
        [
          [0.07, 0],
          [0.04, 0.006 + i * 0.001],
          [0.001, 0.01 + i * 0.002],
        ],
        0xe3c58f,
        { at: [x * 0.8, FLOOR, z] },
        14,
      )
    for (const [x, z] of spots(7, 21)) kit.ball(0.008, COLOR.terracotta, { at: [x, FLOOR + 0.004, z] }, 0)
    return kit
  },
  'land-grassland'() {
    const kit = base(0x8a6f45)
    for (const [x, z] of spots(16, 5))
      kit.box([0.05, 0.002, 0.004], 0x7a6039, { at: [x, FLOOR + 0.001, z] })
    return kit
  },
  'land-tundra'() {
    const kit = base(0x8d8570).cylinder(0.05, 0.003, COLOR.sky, { at: [0.12, FLOOR + 0.001, BACK] }, 9)
    for (const [i, [x, z]] of spots(7, 13).entries())
      kit.cylinder(0.018 + (i % 3) * 0.01, 0.005, 0xf4f8fa, { at: [x, FLOOR + 0.002, z] }, 7)
    return kit
  },
}

const GROW: Record<Plant, () => Kit> = {
  'plant-moss'() {
    const kit = new Kit()
    for (const [i, [x, z]] of spots(9, 2).entries())
      kit.spin(
        [
          [0.022, 0],
          [0.018, 0.008],
          [0.001, 0.012],
        ],
        i % 2 ? 0x7d9a4e : 0x9aa05a,
        { at: [x * 0.24, 0, (z - BACK) * 0.6] },
        8,
      )
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++)
        kit.ball(
          0.009,
          0x9c5a3c,
          { at: [s * 0.035 + (i % 2) * 0.012, 0.012 + i * 0.002, (i - 1.5) * 0.009] },
          0,
        )
    return kit
  },
  'plant-cactus'() {
    const kit = new Kit()
    const green = 0x4f8354
    kit
      .cylinder([0.014, 0.017], 0.11, green, { at: [0, 0.055, 0] }, 9)
      .ball(0.014, green, { at: [0, 0.11, 0] })
    for (const [s, low] of [
      [-1, 0.045],
      [1, 0.06],
    ] as const)
      kit.tube(
        [
          [0, low, 0],
          [s * 0.03, low, 0],
          [s * 0.036, low + 0.018, 0],
          [s * 0.036, low + 0.042, 0],
        ],
        0.0085,
        green,
      )
    return kit
  },
  'plant-tall-grass'() {
    const kit = new Kit()
    for (let i = 0; i < 34; i++) {
      const angle = i * 2.4
      const far = Math.sqrt(i / 34) * 0.042
      const height = 0.075 + ((i * 7) % 5) * 0.008
      kit.cone(
        0.0035,
        height,
        i % 3 ? 0xb59a4a : 0x8c9a4a,
        {
          at: [cos(angle) * far, height / 2, sin(angle) * far],
          turn: [sin(angle) * 0.16, 0, -cos(angle) * 0.16],
        },
        4,
      )
    }
    return kit
  },
  'plant-tall-tree'() {
    const kit = new Kit().cylinder([0.006, 0.013], 0.15, COLOR.walnut, { at: [0, 0.075, 0] }, 8)
    for (const [x, y, z, r] of [
      [0, 0.17, 0, 0.036],
      [-0.034, 0.158, 0.008, 0.027],
      [0.034, 0.16, -0.006, 0.028],
      [0.004, 0.16, 0.03, 0.024],
    ] as const)
      kit.ball(r, 0x3c7038, { at: [x, y, z] })
    for (const s of [-1, 1])
      kit.tube(
        [
          [s * 0.03, 0.15, 0.014],
          [s * 0.034, 0.1, 0.018],
          [s * 0.026, 0.055, 0.02],
        ],
        0.002,
        0x6b8a3f,
      )
    return kit
  },
}

function letter(words: string): Group {
  return card([LETTER.width, LETTER.depth, LETTER.height], COLOR.cream, 512, (context, scale) => {
    const [w, d] = [(LETTER.width / 2 - 0.008) * scale, (LETTER.depth / 2 - 0.008) * scale]
    // The flap of the envelope, and a stamp
    line(
      context,
      [
        [-w, -d],
        [0, -d * 0.35],
        [w, -d],
      ],
      COLOR.sandstone,
      0.0018 * scale,
    )
    blob(context, [w * 0.86, -d * 0.78, 0.009 * scale, 0.009 * scale], COLOR.coral)
    context.translate(0, 0.008 * scale)
    writing(context, words, [LETTER.width - 0.016, LETTER.depth - 0.026], scale, 0.024)
  })
}

export function buildScene(world: World, id: string, equipment: string): BoardModel {
  if (Object.hasOwn(DRAW, equipment))
    return scene(world, id, (values) => DRAW[equipment as Scene](values).build())
  if (Object.hasOwn(GROW, equipment)) return { object: GROW[equipment as Plant]().build(), update() {} }
  return { object: letter(nameFor(world, id)), update() {} }
}
