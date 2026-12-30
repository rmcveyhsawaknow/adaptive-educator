import type { Object3D } from 'three'
import type { World } from '../interaction/world'
import { COLOR, Kit, type Vec3 } from '../look'
import type { BoardModel } from './board-models'
import { BACK, base, figure, FLOOR, moving, scene } from './scene-kit'
import { drawn, slide, withParts } from './scene-parts'
import type { StoryPlace } from './scenes'

// How the scenes for stories, plays and films look.

const { PI, max, sin } = Math
const UP = [PI / 2, 0, 0] as const
const GRASS = 0x6f9450
const WATER = 0x5b93ad
const SHELL = 0x7a8a45
const GOOSE = 0xe9e4d6
const ROCK = 0x7f766a

function book(kit: Kit, x: number, z: number, size = 1, cover: number = COLOR.coral): Kit {
  for (const side of [-1, 1])
    kit
      .box([0.075 * size, 0.006, 0.1 * size], cover, {
        at: [x + side * 0.037 * size, FLOOR + 0.008, z],
        turn: [0, 0, side * 0.12],
      })
      .box([0.07 * size, 0.008, 0.092 * size], COLOR.paper, {
        at: [x + side * 0.036 * size, FLOOR + 0.015, z],
        turn: [0, 0, side * 0.12],
      })
  return kit
}

function tortoise(kit: Kit, [x, y, z]: Vec3): Kit {
  kit.spin(
    [
      [0.028, 0],
      [0.024, 0.012],
      [0.012, 0.021],
      [0.001, 0.023],
    ],
    SHELL,
    { at: [x, y + 0.006, z] },
    10,
  )
  kit.ball(0.009, GRASS, { at: [x + 0.034, y + 0.013, z] })
  for (const dx of [-0.016, 0.016])
    for (const dz of [-0.017, 0.017]) kit.ball(0.008, GRASS, { at: [x + dx, y + 0.005, z + dz] }, 0)
  return kit
}

function goose(kit: Kit, x: number, z: number, facing = 1): Kit {
  return kit
    .ball(0.017, GOOSE, { at: [x, FLOOR + 0.022, z] })
    .ball(0.012, GOOSE, { at: [x - facing * 0.014, FLOOR + 0.024, z] })
    .cylinder(0.0045, 0.034, GOOSE, { at: [x + facing * 0.014, FLOOR + 0.045, z] }, 7)
    .ball(0.008, GOOSE, { at: [x + facing * 0.015, FLOOR + 0.063, z] })
    .cone(0.004, 0.014, COLOR.terracotta, {
      at: [x + facing * 0.027, FLOOR + 0.063, z],
      turn: [0, 0, (-facing * PI) / 2],
    })
    .box([0.004, 0.012, 0.004], COLOR.terracotta, { at: [x, FLOOR + 0.006, z] })
}

/** A light that grows from nothing. */
const glow = (at: Vec3, size: number, color: number = COLOR.lamplight): Object3D =>
  moving(new Kit().ball(size, color, { finish: 'glow' }, 2), (part, t) => {
    part.position.set(...at)
    part.scale.setScalar(max(0.001, t))
  })

const DRAW: Record<StoryPlace, (values: Record<string, number>) => Kit | Object3D> = {
  'scene-stage'({ dagger = 0, actor = 0 }) {
    const z = BACK - 0.01
    const kit = base(COLOR.aubergine)
      .box([0.36, 0.022, 0.13], COLOR.oak, { at: [0, FLOOR + 0.011, z] })
      .box([0.36, 0.14, 0.006], COLOR.plum, { at: [0, FLOOR + 0.09, z - 0.06] })
      .box([0.39, 0.026, 0.02], COLOR.brass, { at: [0, FLOOR + 0.17, z - 0.01] })
    for (const side of [-1, 1])
      kit.box([0.016, 0.17, 0.02], COLOR.brass, { at: [side * 0.187, FLOOR + 0.085, z - 0.01] })
    if (actor) figure(kit, [-0.03, FLOOR + 0.022, z], COLOR.iron, 1, 1.3)
    if (dagger)
      kit
        .cone(
          0.007,
          0.05,
          COLOR.daylight,
          { at: [0.05, FLOOR + 0.1, z], turn: [0, 0, -PI / 2], finish: 'glass' },
          4,
        )
        .box([0.005, 0.024, 0.006], COLOR.steel, { at: [0.024, FLOOR + 0.1, z] })
        .cylinder(0.004, 0.022, COLOR.steel, { at: [0.012, FLOOR + 0.1, z], turn: [0, 0, PI / 2] }, 7)
    const curtains = [-1, 1].map((side) => {
      const cloth = new Kit()
      for (let i = 0; i < 6; i++)
        cloth.cylinder(0.0085, 0.135, COLOR.coral, { at: [side * (0.008 + i * 0.015), 0, 0] }, 7)
      return moving(cloth, (part, t) => {
        // Half open at first, so that what is on the stage can be seen
        part.position.set(side * (0.085 + t * 0.06), FLOOR + 0.09, z - 0.004)
        part.scale.x = 1 - t * 0.62
      })
    })
    return withParts(kit, ...curtains, glow([0, FLOOR + 0.152, z + 0.012], 0.013))
  },
  'scene-hourglass'() {
    const glass = new Kit()
    for (const side of [-1, 1])
      glass
        .cylinder(0.045, 0.008, COLOR.walnut, { at: [0, side * 0.062, 0] }, 14)
        .cylinder(side > 0 ? [0.034, 0.004] : [0.004, 0.034], 0.056, COLOR.daylight, {
          at: [0, side * 0.029, 0],
          finish: 'glass',
        })
    for (let i = 0; i < 3; i++)
      glass.cylinder(
        0.003,
        0.12,
        COLOR.brass,
        { at: [sin(i * 2.1) * 0.038, 0, Math.cos(i * 2.1) * 0.038] },
        6,
      )
    glass.cone(0.028, 0.036, COLOR.sandstone, { at: [0, -0.038, 0] }, 12)
    return withParts(
      base(COLOR.denim),
      // It is turned around, back to the start.
      moving(glass, (part, t) => {
        part.position.set(0, FLOOR + 0.067 + sin(t * PI) * 0.03, BACK)
        part.rotation.z = t * PI
      }),
    )
  },
  'scene-bell-tower'() {
    const kit = base(COLOR.slate)
    for (const x of [-0.034, 0.034])
      for (const z of [-0.034, 0.034])
        kit.box([0.012, 0.07, 0.012], COLOR.concrete, { at: [x, FLOOR + 0.115, BACK + z] })
    kit
      .box([0.085, 0.08, 0.085], COLOR.concrete, { at: [0, FLOOR + 0.04, BACK] })
      .cone(0.068, 0.045, COLOR.brick, { at: [0, FLOOR + 0.172, BACK], turn: [0, PI / 4, 0] }, 4)
      .box([0.022, 0.04, 0.004], COLOR.walnut, { at: [0, FLOOR + 0.02, BACK + 0.043] })
    for (const [x, h] of [
      [-0.2, 0.05],
      [-0.13, 0.035],
      [0.12, 0.04],
      [0.19, 0.055],
    ] as const)
      kit
        .box([0.055, h, 0.05], COLOR.terracotta, { at: [x, FLOOR + h / 2, BACK] })
        .cone(0.043, 0.025, COLOR.iron, { at: [x, FLOOR + h + 0.012, BACK], turn: [0, PI / 4, 0] }, 4)
    const bell = new Kit()
      .spin(
        [
          [0.024, -0.038],
          [0.017, -0.026],
          [0.013, -0.008],
          [0.001, 0],
        ],
        COLOR.brass,
        {},
        12,
      )
      .ball(0.005, COLOR.iron, { at: [0, -0.04, 0] })
    const windows = [-0.2, -0.13, 0.12, 0.19].map((x) => glow([x, FLOOR + 0.02, BACK + 0.026], 0.008))
    return withParts(
      kit,
      moving(bell, (part, t) => {
        part.position.set(0, FLOOR + 0.145, BACK)
        part.rotation.z = sin(t * PI * 6) * 0.7
      }),
      ...windows,
    )
  },
  'scene-open-book': () =>
    withParts(
      book(base(COLOR.spruce), 0, BACK, 1.25),
      ...[-0.03, 0, 0.032].map((x, i) =>
        moving(new Kit().ball(0.011, COLOR.lamplight, { finish: 'glow' }, 2), (part, t) => {
          part.position.set(x, FLOOR + 0.02 + t * (0.055 + (i % 2) * 0.03), BACK)
          part.scale.setScalar(max(0.001, t))
        }),
      ),
    ),
  'scene-gorge'() {
    const kit = base(WATER)
    for (const side of [-1, 1])
      kit
        .box([0.15, 0.08, 0.16], ROCK, { at: [side * 0.2, FLOOR + 0.04, BACK] })
        .box([0.15, 0.006, 0.16], GRASS, { at: [side * 0.2, FLOOR + 0.083, BACK] })
        .cylinder(0.004, 0.035, COLOR.walnut, { at: [side * 0.13, FLOOR + 0.1, BACK - 0.018] }, 6)
        .cylinder(0.004, 0.035, COLOR.walnut, { at: [side * 0.13, FLOOR + 0.1, BACK + 0.018] }, 6)
    const bridge = new Kit()
    const low = (x: number) => (x * x) / 0.7
    for (let i = 0; i < 11; i++) {
      const x = (i - 5) * 0.024
      bridge.box([0.016, 0.004, 0.034], COLOR.oak, { at: [x, low(x) - 0.024, 0] })
    }
    for (const z of [-0.018, 0.018])
      bridge.tube(
        [-0.13, -0.065, 0, 0.065, 0.13].map((x) => [x, low(x) + 0.005, z] as const),
        0.0016,
        COLOR.sandstone,
      )
    return withParts(
      kit,
      moving(bridge, (part, t) => {
        part.position.set(0, FLOOR + 0.088, BACK)
        part.rotation.x = sin(t * PI * 5) * 0.5
      }),
    )
  },
  'scene-film-camera'() {
    const kit = base(COLOR.iron)
      .box([0.07, 0.045, 0.04], COLOR.slate, { at: [-0.08, FLOOR + 0.095, BACK] })
      .cylinder(
        [0.016, 0.012],
        0.03,
        COLOR.steel,
        { at: [-0.032, FLOOR + 0.095, BACK], turn: [0, 0, PI / 2] },
        12,
      )
    for (const x of [-0.1, -0.062])
      kit.cylinder(0.018, 0.012, COLOR.steel, { at: [x, FLOOR + 0.133, BACK], turn: UP }, 14)
    for (let i = 0; i < 3; i++)
      kit.cylinder(
        0.0035,
        0.085,
        COLOR.walnut,
        {
          at: [-0.08 + sin(i * 2.1) * 0.02, FLOOR + 0.036, BACK + Math.cos(i * 2.1) * 0.02],
          turn: [Math.cos(i * 2.1) * -0.4, 0, sin(i * 2.1) * 0.4],
        },
        6,
      )
    kit.box([0.085, 0.055, 0.006], COLOR.paper, { at: [0.1, FLOOR + 0.045, BACK], turn: [-0.2, 0, 0] })
    const clap = new Kit()
    for (let i = 0; i < 5; i++)
      clap.box([0.017, 0.012, 0.007], i % 2 ? COLOR.paper : COLOR.rubber, {
        at: [0.0085 + i * 0.017, 0, 0],
      })
    return withParts(
      kit,
      moving(clap, (part, t) => {
        part.position.set(0.0575, FLOOR + 0.079, BACK - 0.006)
        part.rotation.z = 0.6 * (1 - t)
      }),
      glow([-0.112, FLOOR + 0.11, BACK + 0.022], 0.006, COLOR.coral),
    )
  },
  'scene-checklist'() {
    const kit = base(COLOR.teal)
      .box([0.14, 0.005, 0.16], COLOR.walnut, { at: [0, FLOOR + 0.004, BACK + 0.005] })
      .box([0.12, 0.003, 0.135], COLOR.paper, { at: [0, FLOOR + 0.008, BACK + 0.012] })
      .box([0.05, 0.008, 0.016], COLOR.steel, { at: [0, FLOOR + 0.011, BACK - 0.063] })
    const ticks = [-0.03, 0.005, 0.04].map((z, i) => {
      kit
        .box([0.016, 0.001, 0.016], COLOR.steel, { at: [-0.042, FLOOR + 0.0102, BACK + z] })
        .box([0.06, 0.001, 0.004], COLOR.concrete, { at: [0.012, FLOOR + 0.0102, BACK + z] })
      const tick = new Kit()
        .box([0.005, 0.002, 0.012], COLOR.spruce, { at: [-0.005, 0, 0], turn: [0, 0.7, 0] })
        .box([0.005, 0.002, 0.024], COLOR.spruce, { at: [0.005, 0, -0.004], turn: [0, -0.6, 0] })
      return moving(tick, (part, t) => {
        part.position.set(-0.042, FLOOR + 0.0125, BACK + z)
        part.scale.setScalar(max(0.001, Math.min(1, t * 3 - i)))
      })
    })
    return withParts(kit, ...ticks)
  },
  'scene-helper': () =>
    withParts(
      figure(base(COLOR.sandstone), [0.05, FLOOR, BACK], COLOR.brass, 1, 0.95),
      moving(
        figure(new Kit(), [0, 0, 0], COLOR.teal, 3, 1.4).box([0.03, 0.022, 0.022], COLOR.coral, {
          at: [0.024, 0.042, 0.012],
        }),
        (part, t) => part.position.set(-0.11 + t * 0.095, FLOOR, BACK),
      ),
    ),
  'scene-masks'() {
    const mask = (color: number, isSad: boolean) => {
      const kit = new Kit().cylinder(0.05, 0.01, color, { turn: UP }, 18)
      for (const side of [-1, 1]) kit.ball(0.0075, COLOR.rubber, { at: [side * 0.018, 0.012, 0.004] }, 1)
      kit.tube(
        [
          [-0.022, isSad ? -0.026 : -0.012, 0.006],
          [0, isSad ? -0.014 : -0.026, 0.007],
          [0.022, isSad ? -0.026 : -0.012, 0.006],
        ],
        0.0032,
        COLOR.rubber,
      )
      return kit
    }
    const still = base(COLOR.plum).cylinder(
      0.004,
      0.07,
      COLOR.walnut,
      { at: [0, FLOOR + 0.03, BACK - 0.01] },
      6,
    )
    return withParts(
      still,
      moving(mask(COLOR.sky, true), (part) => part.position.set(0, FLOOR + 0.095, BACK - 0.01)),
      moving(mask(COLOR.brass, false), (part, t) =>
        part.position.set(t * 0.11, FLOOR + 0.095, BACK + 0.008),
      ),
    )
  },
  'scene-shadow'() {
    const kit = base(COLOR.sandstone)
      .box([0.34, 0.15, 0.008], COLOR.plaster, { at: [0.03, FLOOR + 0.075, BACK - 0.06] })
      .spin(
        [
          [0.012, 0],
          [0.026, 0.02],
          [0.022, 0.042],
          [0.009, 0.056],
          [0.013, 0.066],
        ],
        COLOR.denim,
        { at: [-0.05, FLOOR, BACK + 0.03] },
        14,
      )
      .cylinder(0.02, 0.012, COLOR.iron, { at: [-0.2, FLOOR + 0.006, BACK + 0.05] }, 10)
      .cone(0.018, 0.03, COLOR.brass, {
        at: [-0.19, FLOOR + 0.04, BACK + 0.045],
        turn: [0, 0, PI / 2 + 0.3],
      })
    // The vase throws the shadow of a sailing ship.
    const shade = new Kit()
      .box([0.075, 0.014, 0.001], COLOR.slate, { at: [0, 0, 0] })
      .box([0.004, 0.075, 0.001], COLOR.slate, { at: [0, 0.04, 0] })
      .cone(0.04, 0.055, COLOR.slate, { at: [0.012, 0.045, 0] }, 3)
    return withParts(
      kit,
      moving(shade, (part, t) => {
        part.position.set(0.06, FLOOR + 0.03, BACK - 0.054)
        part.scale.set(max(0.001, t), max(0.001, t), 0.02)
      }),
    )
  },
  'scene-greece'() {
    const kit = base(COLOR.sandstone)
      .box([0.2, 0.012, 0.1], COLOR.paper, { at: [-0.05, FLOOR + 0.006, BACK] })
      .box([0.17, 0.012, 0.08], COLOR.paper, { at: [-0.05, FLOOR + 0.088, BACK] })
      .box([0.092, 0.006, 0.084], COLOR.cream, { at: [-0.093, FLOOR + 0.106, BACK], turn: [0, 0, 0.26] })
      .box([0.092, 0.006, 0.084], COLOR.cream, { at: [-0.007, FLOOR + 0.106, BACK], turn: [0, 0, -0.26] })
    for (const z of [-0.03, 0.03])
      for (let i = 0; i < 5; i++)
        kit.cylinder(
          0.006,
          0.07,
          COLOR.paper,
          { at: [-0.05 + (i - 2) * 0.036, FLOOR + 0.047, BACK + z] },
          9,
        )
    // An olive tree
    kit
      .cylinder(0.006, 0.045, COLOR.walnut, { at: [0.13, FLOOR + 0.022, BACK] }, 6)
      .ball(0.03, 0x7d8a5c, { at: [0.13, FLOOR + 0.062, BACK] })
      .ball(0.02, 0x7d8a5c, { at: [0.153, FLOOR + 0.052, BACK + 0.012] })
    return withParts(kit, slide(tortoise(new Kit(), [0.02, FLOOR, BACK + 0.055]), 0.13))
  },
  'scene-india'() {
    const kit = base(GRASS)
      .cylinder(0.11, 0.003, WATER, { at: [0.1, FLOOR + 0.001, BACK + 0.01] }, 18)
      .box([0.12, 0.055, 0.08], COLOR.terracotta, { at: [-0.13, FLOOR + 0.028, BACK] })
      .box([0.032, 0.036, 0.004], COLOR.walnut, { at: [-0.13, FLOOR + 0.018, BACK + 0.041] })
    for (const [x, r] of [
      [-0.13, 0.03],
      [-0.18, 0.014],
      [-0.08, 0.014],
    ] as const)
      kit
        .ball(r, COLOR.cream, { at: [x, FLOOR + 0.058 + r * 0.4, BACK] }, 2)
        .cone(0.003, 0.018, COLOR.brass, { at: [x, FLOOR + 0.066 + r * 1.4, BACK] }, 6)
    // Lotus flowers on the pond
    for (const [x, z] of [
      [0.07, -0.05],
      [0.15, -0.02],
      [0.11, 0.05],
    ] as const)
      kit
        .cylinder(0.014, 0.002, 0x47703a, { at: [x, FLOOR + 0.004, BACK + z] }, 9)
        .cone(0.007, 0.012, COLOR.coral, { at: [x, FLOOR + 0.01, BACK + z], turn: [PI, 0, 0] }, 6)
    return withParts(kit, slide(tortoise(new Kit(), [-0.03, FLOOR, BACK + 0.055]), 0.1))
  },
  'scene-tortoise': () =>
    withParts(
      base(COLOR.sky).cylinder(0.05, 0.004, GRASS, { at: [0, FLOOR + 0.002, BACK] }, 14),
      moving(
        tortoise(new Kit(), [0, 0, 0]).cylinder(
          0.0035,
          0.17,
          COLOR.walnut,
          {
            at: [0.034, 0.018, 0],
            turn: [PI / 2, 0, 0.35],
          },
          6,
        ),
        (part, t) => part.position.set(0, FLOOR + 0.004 + t * 0.075, BACK),
      ),
    ),
  'scene-crown'() {
    const crown = new Kit()
      .cylinder(0.034, 0.016, COLOR.brass, { at: [0, 0.008, 0] }, 14)
      .cylinder(0.029, 0.018, COLOR.coral, { at: [0, 0.009, 0] }, 14)
    for (let i = 0; i < 7; i++) {
      const [x, z] = [sin((i * PI * 2) / 7) * 0.031, Math.cos((i * PI * 2) / 7) * 0.031]
      crown
        .cone(0.008, 0.024, COLOR.brass, { at: [x, 0.027, z] }, 5)
        .ball(0.004, COLOR.paper, { at: [x, 0.04, z] })
    }
    return withParts(
      base(COLOR.aubergine)
        .cylinder(0.05, 0.05, COLOR.concrete, { at: [0, FLOOR + 0.025, BACK] }, 14)
        .box([0.085, 0.016, 0.085], COLOR.plum, { at: [0, FLOOR + 0.058, BACK] }),
      moving(crown, (part, t) => {
        part.position.set(0, FLOOR + 0.066 + sin(t * PI) * 0.03, BACK)
        part.rotation.y = t * PI * 2
      }),
    )
  },
  'scene-geese'() {
    const kit = tortoise(
      base(GRASS).cylinder(0.09, 0.003, WATER, { at: [0.16, FLOOR + 0.001, BACK] }, 16),
      [0, FLOOR, BACK],
    )
    return withParts(
      kit,
      slide(goose(new Kit(), -0.13, BACK), 0.05),
      slide(goose(new Kit(), 0.14, BACK, -1), -0.05),
    )
  },
  'scene-chapel'() {
    const kit = base(GRASS)
      .box([0.1, 0.06, 0.08], COLOR.paper, { at: [0.05, FLOOR + 0.03, BACK - 0.01] })
      .box([0.06, 0.005, 0.09], COLOR.slate, { at: [0.024, FLOOR + 0.075, BACK - 0.01], turn: [0, 0, 0.6] })
      .box([0.06, 0.005, 0.09], COLOR.slate, {
        at: [0.076, FLOOR + 0.075, BACK - 0.01],
        turn: [0, 0, -0.6],
      })
      .box([0.036, 0.1, 0.036], COLOR.paper, { at: [0.13, FLOOR + 0.05, BACK - 0.01] })
      .cone(0.028, 0.06, COLOR.slate, { at: [0.13, FLOOR + 0.13, BACK - 0.01], turn: [0, PI / 4, 0] }, 4)
    const minister = figure(new Kit(), [-0.1, FLOOR, BACK + 0.02], COLOR.rubber, 0, 1.4).box(
      [0.036, 0.034, 0.004],
      COLOR.rubber,
      { at: [-0.1, FLOOR + 0.092, BACK + 0.043] },
    )
    return withParts(kit, slide(minister, 0.06))
  },
  'scene-window'() {
    const z = BACK - 0.05
    const kit = base(COLOR.plum)
      .box([0.3, 0.16, 0.008], COLOR.plaster, { at: [0, FLOOR + 0.08, z] })
      .box([0.11, 0.1, 0.004], COLOR.sky, { at: [0, FLOOR + 0.09, z + 0.005] })
      .box([0.12, 0.006, 0.018], COLOR.paper, { at: [0, FLOOR + 0.037, z + 0.01] })
      .box([0.004, 0.1, 0.008], COLOR.paper, { at: [0, FLOOR + 0.09, z + 0.006] })
      // An armchair in front of it
      .box([0.055, 0.024, 0.05], COLOR.teal, { at: [0.1, FLOOR + 0.02, BACK + 0.02] })
      .box([0.012, 0.055, 0.05], COLOR.teal, { at: [0.13, FLOOR + 0.04, BACK + 0.02] })
    const curtains = [-1, 1].map((side) =>
      moving(
        new Kit().box([0.03, 0.115, 0.004], COLOR.cream, { at: [side * 0.015, -0.057, 0] }),
        (part, t) => {
          // The wind comes in.
          part.position.set(side * 0.034, FLOOR + 0.148, z + 0.014)
          part.rotation.x = -t * 0.6 - sin(t * PI * 4) * 0.15
        },
      ),
    )
    return withParts(kit, ...curtains, glow([0.03, FLOOR + 0.115, z + 0.008], 0.013))
  },
  'scene-two-books'({ open = 0 }) {
    const kit = base(COLOR.walnut)
    for (const [i, x] of [-0.1, 0.1].entries()) {
      const cover = i ? COLOR.teal : COLOR.plum
      if (!open || open === i + 1) book(kit, x, BACK, 1, cover)
      else
        kit
          .box([0.075, 0.022, 0.1], cover, { at: [x, FLOOR + 0.011, BACK] })
          .box([0.071, 0.016, 0.101], COLOR.paper, { at: [x + 0.003, FLOOR + 0.011, BACK] })
    }
    const lights = [-0.1, 0.1].filter((_, i) => !open || open === i + 1)
    return withParts(kit, ...lights.map((x) => glow([x, FLOOR + 0.045, BACK], 0.014)))
  },
  'scene-scales'() {
    const kit = base(COLOR.spruce)
      .cylinder([0.02, 0.04], 0.012, COLOR.brass, { at: [0, FLOOR + 0.006, BACK] }, 14)
      .cylinder(0.005, 0.12, COLOR.brass, { at: [0, FLOOR + 0.066, BACK] }, 8)
    const beam = new Kit()
      .box([0.18, 0.006, 0.008], COLOR.brass)
      .ball(0.008, COLOR.brass, { at: [0, 0.004, 0] })
    const pans = [-1, 1].map((side) =>
      moving(
        new Kit()
          .cylinder([0.034, 0.022], 0.008, COLOR.brass, { at: [0, -0.06, 0] }, 14)
          .cylinder(0.0012, 0.058, COLOR.iron, { at: [-0.013, -0.028, 0], turn: [0, 0, -0.45] }, 5)
          .cylinder(0.0012, 0.058, COLOR.iron, { at: [0.013, -0.028, 0], turn: [0, 0, 0.45] }, 5),
        // Crooked at first, and level in the end
        (part, t) => part.position.set(side * 0.088, FLOOR + 0.125 + side * 0.024 * (1 - t), BACK),
      ),
    )
    return withParts(
      kit,
      moving(beam, (part, t) => {
        part.position.set(0, FLOOR + 0.125, BACK)
        part.rotation.z = 0.27 * (1 - t)
      }),
      ...pans,
    )
  },
}

export const buildStory = (world: World, id: string, equipment: string): BoardModel =>
  scene(world, id, (values) => drawn(DRAW[equipment as StoryPlace](values)))
