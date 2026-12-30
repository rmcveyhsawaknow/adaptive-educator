import { Group, type Object3D } from 'three'
import type { World } from '../interaction/world'
import { COLOR, Kit } from '../look'
import type { BoardModel } from './board-models'
import { BACK, base, BASE, figure, FLOOR, hull, moving, scene, spots } from './scene-kit'
import { isPlace, isThing, type Place, type Thing } from './scenes'

// How the places of the labs on geography, history, health and media look, and the things for them.

const { PI } = Math
const CRAB = 0xb8402c
const GRASS = 0x6f9450
const WATER = 0x5b93ad
const GLASS = 0x86b3c4
const ROOF = 0xa8553f
const UP = [PI / 2, 0, 0] as const

function crab(kit: Kit, x: number, z: number, y = FLOOR, size = 1): Kit {
  const s = size * 0.016
  kit.ball(s, CRAB, { at: [x, y + s * 0.6, z] })
  for (const side of [-1, 1]) {
    kit.ball(s * 0.45, CRAB, { at: [x + side * s * 1.4, y + s * 0.6, z + s * 1.1] }, 0)
    for (const leg of [-0.6, 0, 0.6])
      kit.box([s * 1.1, s * 0.25, s * 0.25], CRAB, { at: [x + side * s * 1.3, y + s * 0.3, z + leg * s] })
  }
  return kit
}

function wheels(
  kit: Kit,
  xs: readonly number[],
  z: number,
  radius: number,
  color: number = COLOR.rubber,
): Kit {
  for (const x of xs)
    for (const side of [-1, 1])
      kit.cylinder(radius, 0.008, color, { at: [x, radius, side * z], turn: UP }, 12)
  return kit
}

function car(kit: Kit, x: number, z: number, color: number): Kit {
  kit
    .box([0.1, 0.022, 0.05], color, { at: [x, FLOOR + 0.02, z] })
    .box([0.055, 0.02, 0.044], GLASS, { at: [x - 0.006, FLOOR + 0.041, z] })
  for (const dx of [-0.03, 0.03])
    for (const side of [-1, 1])
      kit.cylinder(
        0.011,
        0.007,
        COLOR.rubber,
        { at: [x + dx, FLOOR + 0.011, z + side * 0.025], turn: UP },
        10,
      )
  return kit
}

const road = (kit: Kit, z = BACK) => {
  kit.box([BASE.width - 0.02, 0.003, 0.09], COLOR.slate, { at: [0, FLOOR + 0.001, z] })
  for (let i = 0; i < 7; i++)
    kit.box([0.04, 0.002, 0.005], COLOR.paper, { at: [(i - 3) * 0.075, FLOOR + 0.003, z] })
  return kit
}

function tower(kit: Kit, x: number, z: number, height: number): Kit {
  kit.box([0.06, height, 0.06], GLASS, { at: [x, FLOOR + height / 2, z] })
  for (let y = 0.02; y < height; y += 0.022)
    kit.box([0.062, 0.004, 0.062], COLOR.slate, { at: [x, FLOOR + y, z] })
  return kit
}

const well = (kit: Kit, x: number, z: number) =>
  kit
    .cylinder(0.03, 0.03, COLOR.concrete, { at: [x, FLOOR + 0.015, z] }, 10)
    .cylinder(0.022, 0.002, COLOR.iron, { at: [x, FLOOR + 0.031, z] }, 10)
    .box([0.006, 0.07, 0.006], COLOR.walnut, { at: [x - 0.028, FLOOR + 0.035, z] })
    .box([0.006, 0.07, 0.006], COLOR.walnut, { at: [x + 0.028, FLOOR + 0.035, z] })
    .box([0.08, 0.006, 0.05], COLOR.walnut, { at: [x, FLOOR + 0.073, z] })

function bed(kit: Kit, x: number, z: number): Kit {
  kit
    .box([0.15, 0.012, 0.07], COLOR.steel, { at: [x, FLOOR + 0.03, z] })
    .box([0.09, 0.014, 0.064], COLOR.paper, { at: [x + 0.028, FLOOR + 0.042, z] })
    .box([0.062, 0.014, 0.064], COLOR.paper, { at: [x - 0.046, FLOOR + 0.058, z], turn: [0, 0, -0.55] })
    .box([0.085, 0.008, 0.066], COLOR.teal, { at: [x + 0.032, FLOOR + 0.052, z] })
  for (const dx of [-0.07, 0.07])
    kit.box([0.006, 0.03, 0.06], COLOR.steel, { at: [x + dx, FLOOR + 0.015, z] })
  return kit
}

const desk = (kit: Kit, x: number, z: number, wide = 0.18) => {
  kit.box([wide, 0.008, 0.08], COLOR.oak, { at: [x, FLOOR + 0.045, z] })
  for (const side of [-1, 1])
    kit.box([0.008, 0.042, 0.07], COLOR.walnut, { at: [x + side * (wide / 2 - 0.01), FLOOR + 0.021, z] })
  return kit
}

function door(kit: Kit, isOpen: boolean): Object3D {
  const at = BACK - 0.043
  kit
    .box([0.3, 0.16, 0.012], COLOR.plaster, { at: [0, FLOOR + 0.08, BACK - 0.05] })
    .box([0.1, 0.14, 0.006], isOpen ? COLOR.lamplight : COLOR.walnut, { at: [0, FLOOR + 0.07, at] })
  if (isOpen) {
    const leaf = new Kit()
      .box([0.1, 0.136, 0.008], COLOR.walnut, { at: [0.05, 0.068, 0] })
      .ball(0.006, COLOR.brass, { at: [0.09, 0.066, 0.008] })
    return withParts(
      kit,
      moving(leaf, (part, t) => {
        part.position.set(-0.05, FLOOR, at + 0.006)
        part.rotation.y = -1 - t * 1.2
      }),
    )
  }
  kit
    .ball(0.006, COLOR.brass, { at: [0.036, FLOOR + 0.066, at + 0.008] })
    .box([0.03, 0.026, 0.012], COLOR.brass, { at: [0.03, FLOOR + 0.09, at + 0.009] })
  // The lock snaps shut.
  return withParts(
    kit,
    moving(new Kit().ring(0.01, 0.003, COLOR.steel), (part, t) =>
      part.position.set(0.03, FLOOR + 0.116 - t * 0.011, at + 0.009),
    ),
  )
}

const withParts = (still: Kit, ...parts: Object3D[]) => new Group().add(still.build(), ...parts)
const slide = (kit: Kit, by: number) => moving(kit, (part, t) => part.position.setX(t * by))
/** Goes up and down a few times. */
const hop = (kit: Kit, height = 0.02) =>
  moving(kit, (part, t) => part.position.setY(Math.abs(Math.sin(t * PI * 3)) * height))

const DRAW: Record<Place, () => Kit | Object3D> = {
  'land-snow'() {
    const kit = base(0xeef4f7).cylinder(0.06, 0.003, COLOR.sky, { at: [0.12, FLOOR + 0.001, BACK] }, 9)
    for (const x of [-0.235, -0.2, 0.235])
      kit
        .cone(0.018, 0.05, 0x3f6652, { at: [x, FLOOR + 0.035, BACK - 0.06] }, 7)
        .cone(0.011, 0.02, COLOR.paper, { at: [x, FLOOR + 0.054, BACK - 0.06] }, 7)
    return kit
  },
  'land-lake'() {
    const kit = base(GRASS).cylinder(0.12, 0.003, WATER, { at: [0.06, FLOOR + 0.001, BACK] }, 20)
    kit.cylinder(0.105, 0.003, WATER, { at: [-0.1, FLOOR + 0.0014, BACK] }, 20)
    for (const [x, z] of spots(10, 4))
      if (Math.abs(x) > 0.19) kit.cone(0.004, 0.035, 0x47703a, { at: [x, FLOOR + 0.017, z] }, 5)
    return kit
  },
  'scene-station'() {
    const kit = base(COLOR.concrete)
    for (const z of [-0.15, -0.125])
      kit.box([0.53, 0.004, 0.005], COLOR.steel, { at: [0, FLOOR + 0.004, z] })
    for (let i = 0; i < 12; i++)
      kit.box([0.012, 0.003, 0.045], COLOR.walnut, { at: [(i - 5.5) * 0.045, FLOOR + 0.001, -0.137] })
    kit
      .box([0.1, 0.006, 0.026], COLOR.oak, { at: [-0.12, FLOOR + 0.02, BACK + 0.02] })
      .box([0.1, 0.022, 0.005], COLOR.oak, { at: [-0.12, FLOOR + 0.034, BACK + 0.006] })
      .box([0.008, 0.018, 0.02], COLOR.iron, { at: [-0.16, FLOOR + 0.009, BACK + 0.02] })
      .box([0.008, 0.018, 0.02], COLOR.iron, { at: [-0.08, FLOOR + 0.009, BACK + 0.02] })
      .cylinder(0.004, 0.12, COLOR.iron, { at: [0.12, FLOOR + 0.06, BACK] }, 8)
      .cylinder(0.026, 0.01, COLOR.iron, { at: [0.12, FLOOR + 0.13, BACK], turn: UP }, 16)
      .cylinder(0.022, 0.012, COLOR.paper, { at: [0.12, FLOOR + 0.13, BACK], turn: UP }, 16)
    const still = kit
    return withParts(
      still,
      moving(
        new Kit()
          .box([0.13, 0.04, 0.034], COLOR.coral, { at: [0, FLOOR + 0.028, -0.137] })
          .box([0.12, 0.014, 0.036], GLASS, { at: [0, FLOOR + 0.036, -0.137] }),
        (part, t) => {
          part.visible = t > 0
          part.position.setX(-0.19 + t * 0.2)
        },
      ),
    )
  },
  'scene-market'() {
    const kit = desk(base(COLOR.sandstone), 0, BACK, 0.3)
    for (let i = 0; i < 8; i++)
      kit.box([0.04, 0.006, 0.085], i % 2 ? COLOR.paper : COLOR.coral, {
        at: [(i - 3.5) * 0.04, FLOOR + 0.125, BACK - 0.02],
        turn: [0.35, 0, 0],
      })
    for (const s of [-1, 1])
      kit.cylinder(0.004, 0.13, COLOR.walnut, { at: [s * 0.15, FLOOR + 0.065, BACK - 0.045] }, 6)
    for (const [i, color] of [COLOR.coral, COLOR.brass, COLOR.leaf].entries()) {
      const x = (i - 1) * 0.09
      kit.box([0.075, 0.016, 0.04], COLOR.pine, { at: [x, FLOOR + 0.057, BACK + 0.022] })
      for (let j = 0; j < 6; j++)
        kit.ball(0.009, color, {
          at: [x + ((j % 3) - 1) * 0.021, FLOOR + 0.068, BACK + 0.013 + Math.floor(j / 3) * 0.018],
        })
    }
    return kit
  },
  'scene-post-box'() {
    const kit = base(COLOR.concrete)
      .box([0.07, 0.08, 0.06], COLOR.denim, { at: [-0.1, FLOOR + 0.055, BACK] })
      .cylinder(0.03, 0.07, COLOR.denim, { at: [-0.1, FLOOR + 0.095, BACK], turn: [0, 0, PI / 2] }, 14)
      .box([0.045, 0.006, 0.004], COLOR.iron, { at: [-0.1, FLOOR + 0.085, BACK + 0.031] })
      .box([0.14, 0.09, 0.02], COLOR.walnut, { at: [0.1, FLOOR + 0.045, BACK - 0.02] })
    for (let i = 0; i < 6; i++)
      kit.box([0.038, 0.034, 0.004], COLOR.paper, {
        at: [0.056 + (i % 3) * 0.044, FLOOR + 0.028 + Math.floor(i / 3) * 0.04, BACK - 0.006],
        turn: [-0.3, 0, 0],
      })
    const still = kit
    return withParts(
      still,
      moving(new Kit().box([0.008, 0.06, 0.022], COLOR.coral, { at: [0, 0.03, 0] }), (part, t) => {
        part.position.set(-0.058, FLOOR + 0.08, BACK)
        part.rotation.x = (1 - t) * 1.5
      }),
    )
  },
  'scene-old-town'() {
    const kit = base(COLOR.sandstone)
    for (const [x, z] of spots(16, 9))
      kit.cylinder(0.014, 0.002, COLOR.concrete, { at: [x, FLOOR + 0.001, z] }, 6)
    well(kit, -0.13, BACK)
    const cart = new Kit()
      .box([0.1, 0.03, 0.05], COLOR.oak, { at: [0.09, FLOOR + 0.045, BACK] })
      .box([0.08, 0.005, 0.005], COLOR.oak, { at: [0.17, FLOOR + 0.03, BACK + 0.02], turn: [0, 0, -0.3] })
      .box([0.08, 0.005, 0.005], COLOR.oak, { at: [0.17, FLOOR + 0.03, BACK - 0.02], turn: [0, 0, -0.3] })
    for (const s of [-1, 1])
      cart
        .ring(0.03, 0.004, COLOR.walnut, { at: [0.09, FLOOR + 0.034, BACK + s * 0.034] })
        .box([0.055, 0.004, 0.004], COLOR.walnut, { at: [0.09, FLOOR + 0.034, BACK + s * 0.034] })
        .box([0.004, 0.055, 0.004], COLOR.walnut, { at: [0.09, FLOOR + 0.034, BACK + s * 0.034] })
    return withParts(kit, slide(cart, -0.07))
  },
  'scene-new-town'() {
    const kit = road(base(COLOR.concrete), BACK + 0.045)
    tower(kit, -0.16, BACK - 0.045, 0.13)
    tower(kit, -0.07, BACK - 0.045, 0.09)
    tower(kit, 0.17, BACK - 0.045, 0.11)
    const drive = slide(car(new Kit(), -0.1, BACK + 0.045, COLOR.coral), 0.24)
    kit
      .cylinder(0.003, 0.1, COLOR.iron, { at: [0.06, FLOOR + 0.05, BACK - 0.03] }, 6)
      .box([0.03, 0.005, 0.01], COLOR.lamplight, { at: [0.072, FLOOR + 0.1, BACK - 0.03], finish: 'glow' })
    return withParts(kit, drive)
  },
  'scene-old-and-new'() {
    const kit = base(GRASS).box([0.14, 0.003, 0.17], WATER, { at: [0, FLOOR + 0.001, BACK] })
    well(kit, -0.19, BACK)
    tower(kit, 0.19, BACK, 0.12)
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 0.028
      const y = 0.036 - (x * x) / 0.42
      kit
        .box([0.027, 0.006, 0.055], COLOR.oak, { at: [x, FLOOR + y, BACK] })
        .box([0.027, 0.005, 0.004], COLOR.walnut, { at: [x, FLOOR + y + 0.024, BACK + 0.027] })
        .box([0.004, 0.024, 0.004], COLOR.walnut, { at: [x, FLOOR + y + 0.012, BACK + 0.027] })
    }
    return withParts(
      kit,
      moving(figure(new Kit(), [0, 0, 0], COLOR.brass, 2, 0.8), (part, t) => {
        const x = (t - 0.5) * 0.27
        part.position.set(x, FLOOR + Math.max(0, 0.04 - (x * x) / 0.42), BACK)
      }),
    )
  },
  'scene-crab-coast'() {
    const kit = base(COLOR.sandstone).box([0.13, 0.003, 0.33], WATER, { at: [0.205, FLOOR + 0.001, 0] })
    for (const [i, [x, z]] of spots(8, 6).entries())
      kit
        .cylinder(0.004, 0.04, COLOR.walnut, { at: [-0.225 + (i % 3) * 0.02, FLOOR + 0.02, z] }, 5)
        .ball(0.02, i % 2 ? 0x3c7038 : 0x47703a, {
          at: [-0.225 + (i % 3) * 0.02 + x * 0.05, FLOOR + 0.05, z],
        })
    const crabs = new Kit()
    for (const [x, z] of spots(14, 17)) crab(crabs, x * 0.5 - 0.01, z)
    return withParts(kit, slide(crabs, 0.09))
  },
  'scene-crab-danger'() {
    const kit = base(COLOR.sandstone)
    for (const [x, z] of spots(7, 17)) crab(kit, 0.08 + x * 0.6, z)
    const sign = new Kit()
      .cylinder(0.004, 0.1, COLOR.steel, { at: [0, FLOOR + 0.05, 0] }, 8)
      .cylinder(0.048, 0.006, COLOR.iron, { at: [0, FLOOR + 0.12, 0], turn: [PI / 2, PI, 0] }, 3)
      .cylinder(0.038, 0.008, COLOR.brass, { at: [0, FLOOR + 0.12, 0], turn: [PI / 2, PI, 0] }, 3)
      .box([0.007, 0.026, 0.004], COLOR.iron, { at: [0, FLOOR + 0.125, 0.006] })
      .box([0.007, 0.007, 0.004], COLOR.iron, { at: [0, FLOOR + 0.104, 0.006] })
    return withParts(
      kit,
      moving(sign, (part, t) => {
        part.position.set(-0.13, 0, BACK)
        part.rotation.y = Math.sin(t * PI * 4) * 0.5
      }),
    )
  },
  'scene-crab-help'() {
    const kit = base(GRASS)
    figure(kit, [-0.15, FLOOR, BACK - 0.02], COLOR.brass, 1, 1.4)
    figure(kit, [-0.09, FLOOR, BACK - 0.03], COLOR.teal, 3, 1.3)
    const crabs = new Kit()
    for (const [x, z] of spots(8, 17)) crab(crabs, 0.08 + x * 0.6, z)
    return withParts(kit, slide(crabs, 0.03))
  },
  'scene-writer'() {
    const kit = desk(base(COLOR.plum), 0, BACK + 0.01)
    figure(kit, [0, FLOOR, BACK - 0.055], COLOR.teal, 2, 1.25)
    const lines = new Kit()
    for (let i = 0; i < 5; i++) lines.box([0.032, 0.001, 0.003], COLOR.denim, { at: [0.016, 0, i * 0.009] })
    kit
      .box([0.045, 0.002, 0.055], COLOR.paper, { at: [0, FLOOR + 0.05, BACK + 0.016], turn: [0, 0.2, 0] })
      .cylinder(
        0.002,
        0.045,
        COLOR.brass,
        { at: [0.035, FLOOR + 0.053, BACK + 0.016], turn: [0.3, 0, PI / 2] },
        6,
      )
      .box([0.03, 0.02, 0.04], COLOR.coral, { at: [-0.065, FLOOR + 0.059, BACK] })
    return withParts(
      kit,
      moving(lines, (part, t) => {
        part.position.set(-0.016, FLOOR + 0.0518, BACK - 0.002)
        part.scale.x = Math.max(0.001, t)
      }),
    )
  },
  'scene-dominoes'() {
    const row = Array.from({ length: 8 }, (_, i) =>
      moving(
        new Kit().box([0.01, 0.07, 0.036], i ? COLOR.cream : COLOR.coral, { at: [0.005, 0.035, 0] }),
        (part, t) => {
          // The first ones lean against each other, and the push goes on through the row.
          const pushed = i < 3 ? 1.1 - i * 0.35 : 0
          part.position.set((i - 3.5) * 0.048, FLOOR, BACK)
          part.rotation.z = -(pushed + (1.15 - pushed) * Math.min(1, Math.max(0, t * 9 - i)))
        },
      ),
    )
    return withParts(base(COLOR.slate), ...row)
  },
  'scene-magnifier'() {
    const kit = base(COLOR.spruce).box([0.24, 0.003, 0.15], COLOR.paper, {
      at: [0, FLOOR + 0.001, BACK],
      turn: [0, 0.08, 0],
    })
    for (let i = 0; i < 6; i++)
      kit.box([0.17, 0.001, 0.004], COLOR.concrete, {
        at: [-0.01, FLOOR + 0.0035, BACK - 0.05 + i * 0.02],
        turn: [0, 0.08, 0],
      })
    const glass = new Kit()
      .ring(0.045, 0.006, COLOR.brass, { at: [0.03, FLOOR + 0.02, BACK - 0.01], turn: UP })
      .cylinder(
        0.042,
        0.003,
        COLOR.daylight,
        { at: [0.03, FLOOR + 0.02, BACK - 0.01], finish: 'glass' },
        20,
      )
      .cylinder(
        0.007,
        0.08,
        COLOR.walnut,
        { at: [0.095, FLOOR + 0.014, BACK + 0.043], turn: [PI / 2, 0, -0.9] },
        8,
      )
    return withParts(kit, slide(glass, -0.07))
  },
  'scene-old-chest'() {
    const kit = base(COLOR.aubergine)
      .box([0.2, 0.006, 0.1], COLOR.walnut, { at: [0, FLOOR + 0.004, BACK] })
      .box([0.2, 0.06, 0.008], COLOR.walnut, { at: [0, FLOOR + 0.03, BACK + 0.046] })
      .box([0.2, 0.06, 0.008], COLOR.walnut, { at: [0, FLOOR + 0.03, BACK - 0.046] })
    for (const s of [-1, 1])
      kit
        .box([0.008, 0.06, 0.1], COLOR.walnut, { at: [s * 0.098, FLOOR + 0.03, BACK] })
        .box([0.014, 0.062, 0.003], COLOR.brass, { at: [s * 0.06, FLOOR + 0.031, BACK + 0.051] })
    for (let i = 0; i < 5; i++)
      kit.cylinder(
        0.011,
        0.075,
        COLOR.cream,
        {
          at: [(i - 2) * 0.034, FLOOR + 0.05 + (i % 2) * 0.008, BACK],
          turn: [PI / 2, 0, (i % 3) * 0.2 - 0.2],
        },
        9,
      )
    const lid = new Kit().box([0.2, 0.09, 0.012], COLOR.walnut, { at: [0, 0.045, 0] })
    return withParts(
      kit,
      moving(lid, (part, t) => {
        part.position.set(0, FLOOR + 0.058, BACK - 0.048)
        part.rotation.x = 0.35 - t * 1.1
      }),
    )
  },
  'scene-weak-wall'() {
    const kit = base(COLOR.leaf)
    for (let row = 0; row < 5; row++)
      for (let i = 0; i < 6 - (row % 2); i++)
        if (row !== 3 || i !== 3)
          kit.box([0.055, 0.02, 0.032], COLOR.brick, {
            at: [(i - 2.5 + (row % 2) / 2) * 0.058, FLOOR + 0.011 + row * 0.022, BACK - 0.03],
          })
    const loose = moving(new Kit().box([0.055, 0.02, 0.032], COLOR.pine), (part, t) => {
      part.position.set(0.058, FLOOR + 0.077 - t * t * 0.066, BACK + t * 0.05)
      part.rotation.set(0, 0.35 + t * 0.4, -0.12 * (1 - t))
    })
    return withParts(kit, loose)
  },
  'scene-nurse'() {
    const kit = bed(base(COLOR.mint), 0.1, BACK)
    const person = figure(new Kit(), [-0.06, FLOOR, BACK], COLOR.denim, 1, 1.5)
    person
      .ring(0.012, 0.002, COLOR.iron, { at: [-0.06, FLOOR + 0.078, BACK + 0.016] })
      .ball(0.005, COLOR.steel, { at: [-0.06, FLOOR + 0.064, BACK + 0.021] })
    return withParts(kit, hop(person))
  },
  'scene-social-worker'() {
    const kit = desk(base(COLOR.sandstone), 0, BACK + 0.015, 0.24)
    const person = figure(new Kit(), [0, FLOOR, BACK - 0.055], COLOR.plum, 3, 1.4)
    kit
      .box([0.035, 0.012, 0.028], COLOR.iron, { at: [-0.075, FLOOR + 0.055, BACK + 0.015] })
      .box([0.045, 0.007, 0.009], COLOR.iron, { at: [-0.075, FLOOR + 0.066, BACK + 0.01] })
      .box([0.04, 0.012, 0.05], COLOR.paper, { at: [0.07, FLOOR + 0.055, BACK + 0.015] })
    return withParts(kit, hop(person))
  },
  'scene-therapist'() {
    const kit = base(COLOR.sky)
    figure(kit, [-0.1, FLOOR, BACK], COLOR.leaf, 0, 1.5)
    kit
      .box([0.17, 0.004, 0.08], COLOR.teal, { at: [0.08, FLOOR + 0.002, BACK + 0.01] })
      .ball(0.012, COLOR.brass, { at: [0.05, FLOOR + 0.015, BACK + 0.02] }, 2)
    return withParts(
      kit,
      hop(new Kit().ball(0.034, COLOR.coral, { at: [0.12, FLOOR + 0.037, BACK] }, 3), 0.06),
    )
  },
  'scene-open-door': () => door(base(COLOR.leaf), true),
  'scene-closed-door': () => door(base(COLOR.slate), false),
  'scene-bedside'() {
    const kit = base(COLOR.mint)
      .box([0.15, 0.012, 0.07], COLOR.steel, { at: [0, FLOOR + 0.03, BACK] })
      .box([0.09, 0.014, 0.064], COLOR.paper, { at: [0.028, FLOOR + 0.042, BACK] })
      .box([0.085, 0.008, 0.066], COLOR.teal, { at: [0.032, FLOOR + 0.052, BACK] })
      .box([0.04, 0.045, 0.04], COLOR.oak, { at: [-0.12, FLOOR + 0.022, BACK] })
      .cylinder(0.009, 0.02, COLOR.daylight, { at: [-0.12, FLOOR + 0.055, BACK], finish: 'glass' }, 10)
    for (const x of [-0.07, 0.07])
      kit.box([0.006, 0.03, 0.06], COLOR.steel, { at: [x, FLOOR + 0.015, BACK] })
    const head = new Kit()
      .box([0.062, 0.014, 0.064], COLOR.paper, { at: [-0.031, 0, 0] })
      .ball(0.016, 0xd9a273, { at: [-0.042, 0.02, 0] }, 2)
    return withParts(
      kit,
      moving(head, (part, t) => {
        part.position.set(-0.017, FLOOR + 0.042, BACK)
        part.rotation.z = -0.1 - t * 0.7
      }),
    )
  },
  'scene-microphone'() {
    const kit = desk(base(COLOR.aubergine), 0, BACK, 0.3)
    kit
      .cylinder(0.026, 0.006, COLOR.iron, { at: [-0.03, FLOOR + 0.052, BACK] }, 14)
      .cylinder(0.004, 0.06, COLOR.steel, { at: [-0.03, FLOOR + 0.08, BACK] }, 8)
      .cylinder(
        0.017,
        0.04,
        COLOR.steel,
        { at: [-0.03, FLOOR + 0.125, BACK + 0.008], turn: [0.6, 0, 0] },
        12,
      )
      .ball(0.018, COLOR.iron, { at: [-0.03, FLOOR + 0.142, BACK + 0.02] }, 2)
      .tube(
        [
          [0.055, FLOOR + 0.054, BACK + 0.01],
          [0.07, FLOOR + 0.056, BACK - 0.03],
          [0.105, FLOOR + 0.056, BACK - 0.03],
          [0.12, FLOOR + 0.054, BACK + 0.01],
        ],
        0.004,
        COLOR.iron,
      )
    for (const x of [0.055, 0.12]) kit.ball(0.013, COLOR.coral, { at: [x, FLOOR + 0.058, BACK + 0.012] })
    kit.box([0.075, 0.03, 0.01], COLOR.iron, { at: [-0.1, FLOOR + 0.125, BACK - 0.05] })
    kit.cylinder(0.003, 0.11, COLOR.iron, { at: [-0.1, FLOOR + 0.055, BACK - 0.052] }, 6)
    const light = new Kit().box([0.065, 0.02, 0.004], COLOR.coral, { finish: 'glow' })
    return withParts(
      kit,
      moving(light, (part, t) => {
        part.position.set(-0.1, FLOOR + 0.125, BACK - 0.044)
        part.scale.x = Math.max(0.001, t)
      }),
    )
  },
}

const house = (kit: Kit, y: number) =>
  kit
    .box([0.07, 0.04, 0.055], COLOR.pine, { at: [0, y + 0.02, 0] })
    .box([0.016, 0.028, 0.003], COLOR.walnut, { at: [0, y + 0.015, 0.028] })
    .box([0.048, 0.005, 0.07], COLOR.walnut, { at: [-0.02, y + 0.052, 0], turn: [0, 0, 0.6] })
    .box([0.048, 0.005, 0.07], COLOR.walnut, { at: [0.02, y + 0.052, 0], turn: [0, 0, -0.6] })

const phone = (kit: Kit, at: readonly [number, number, number], size: number, turn = 0) =>
  kit
    .box([0.05 * size, 0.006 * size, 0.095 * size], COLOR.iron, { at, turn: [0, turn, 0] })
    .box([0.043 * size, 0.002, 0.08 * size], COLOR.sky, {
      at: [at[0], at[1] + 0.0035 * size, at[2]],
      turn: [0, turn, 0],
      finish: 'glow',
    })

const THINGS: Record<Thing, () => Kit> = {
  'thing-boots'() {
    const kit = new Kit()
    for (const s of [-1, 1])
      kit
        .box([0.03, 0.02, 0.07], COLOR.rubber, { at: [s * 0.022, 0.01, 0.01] })
        .cylinder(0.016, 0.045, COLOR.brick, { at: [s * 0.022, 0.04, -0.012] }, 10)
        .cylinder(0.02, 0.014, COLOR.cream, { at: [s * 0.022, 0.064, -0.012] }, 10)
    return kit
  },
  'thing-mud-house': () =>
    new Kit()
      .cylinder([0.036, 0.042], 0.045, COLOR.terracotta, { at: [0, 0.022, 0] }, 14)
      .cone(0.052, 0.036, COLOR.brass, { at: [0, 0.062, 0] }, 14)
      .box([0.018, 0.03, 0.006], COLOR.walnut, { at: [0, 0.015, 0.041] }),
  'thing-pole-house'() {
    const kit = house(new Kit(), 0.06)
    for (const x of [-0.028, 0.028])
      for (const z of [-0.02, 0.02]) kit.cylinder(0.003, 0.062, COLOR.walnut, { at: [x, 0.031, z] }, 6)
    return kit.box([0.012, 0.075, 0.003], COLOR.oak, { at: [0.03, 0.032, 0.045], turn: [-0.5, 0, 0] })
  },
  'thing-sun-clothes': () =>
    new Kit()
      .cylinder(0.034, 0.003, COLOR.pine, { at: [-0.035, 0.002, 0] }, 18)
      .ball(0.018, COLOR.pine, { at: [-0.035, 0.006, 0] }, 2)
      .ring(0.018, 0.003, COLOR.coral, { at: [-0.035, 0.006, 0], turn: UP })
      .box([0.04, 0.004, 0.06], COLOR.paper, { at: [0.035, 0.002, 0.006] })
      .box([0.075, 0.004, 0.02], COLOR.paper, { at: [0.035, 0.0025, -0.018] }),
  'thing-rowboat'() {
    const kit = hull(new Kit(), 0.085, 0.042, COLOR.brick)
    kit.box([0.075, 0.003, 0.033], COLOR.pine, { at: [0, 0.024, 0] })
    figure(kit, [-0.02, 0.016, 0], COLOR.brass, 1, 0.65)
    figure(kit, [0.018, 0.016, 0], COLOR.teal, 3, 0.65)
    return kit.box([0.014, 0.018, 0.012], COLOR.denim, { at: [-0.038, 0.034, 0] })
  },
  'thing-family'() {
    const kit = figure(new Kit(), [-0.032, 0, 0], COLOR.coral, 2, 1.05)
    figure(kit, [0.004, 0, -0.004], COLOR.teal, 3, 1.15)
    figure(kit, [0.034, 0, 0.006], COLOR.brass, 2, 0.7)
    return kit
      .box([0.026, 0.02, 0.01], COLOR.walnut, { at: [-0.036, 0.01, 0.027] })
      .box([0.022, 0.018, 0.01], COLOR.plum, { at: [0, 0.009, 0.027] })
  },
  'thing-traveler': () =>
    figure(new Kit(), [0, 0, 0], COLOR.coral, 4, 1.1).box([0.022, 0.03, 0.014], COLOR.denim, {
      at: [0, 0.048, -0.02],
    }),
  'thing-banana-ship'() {
    const kit = hull(new Kit(), 0.11, 0.05, COLOR.denim)
    kit.box([0.02, 0.035, 0.036], COLOR.paper, { at: [-0.042, 0.04, 0] })
    for (const x of [-0.012, 0.02]) kit.box([0.028, 0.014, 0.038], COLOR.oak, { at: [x, 0.03, 0] })
    for (let i = 0; i < 6; i++)
      kit.tube(
        [
          [-0.018 + (i % 2) * 0.032, 0.039, -0.012 + Math.floor(i / 2) * 0.011],
          [-0.012 + (i % 2) * 0.032, 0.042, -0.01 + Math.floor(i / 2) * 0.011],
          [-0.004 + (i % 2) * 0.032, 0.039, -0.012 + Math.floor(i / 2) * 0.011],
        ],
        0.003,
        0xe8c33c,
      )
    return kit
  },
  'thing-shoe-truck'() {
    const kit = wheels(new Kit(), [-0.035, 0.036], 0.022, 0.012)
      .box([0.035, 0.04, 0.045], COLOR.coral, { at: [0.042, 0.032, 0] })
      .box([0.004, 0.016, 0.036], GLASS, { at: [0.06, 0.04, 0] })
      .box([0.08, 0.006, 0.048], COLOR.iron, { at: [-0.018, 0.018, 0] })
    for (let i = 0; i < 6; i++)
      kit.box([0.022, 0.016, 0.02], i % 2 ? COLOR.paper : COLOR.brass, {
        at: [-0.044 + (i % 3) * 0.025, 0.03, i < 3 ? -0.012 : 0.012],
      })
    // One pair on top, so that it can be seen what the boxes hold
    for (const s of [-1, 1]) kit.box([0.018, 0.008, 0.007], COLOR.rubber, { at: [-0.02, 0.043, s * 0.006] })
    return kit
  },
  'thing-roman-house'() {
    const kit = new Kit()
      .box([0.085, 0.036, 0.05], COLOR.paper, { at: [0, 0.018, -0.012] })
      .box([0.1, 0.005, 0.045], ROOF, { at: [0, 0.052, 0.012], turn: [0.45, 0, 0] })
      .box([0.1, 0.005, 0.045], ROOF, { at: [0, 0.052, -0.026], turn: [-0.45, 0, 0] })
    for (let i = 0; i < 4; i++)
      kit.cylinder(0.004, 0.04, COLOR.cream, { at: [(i - 1.5) * 0.026, 0.02, 0.028] }, 8)
    return kit
      .cylinder(0.007, 0.005, COLOR.terracotta, { at: [0, 0.003, 0.045] }, 8)
      .cone(0.004, 0.01, COLOR.lamplight, { at: [0, 0.011, 0.045], finish: 'glow' }, 6)
  },
  'thing-tag'() {
    const kit = new Kit().cylinder(0.055, 0.004, GRASS, { at: [0, 0.002, 0] }, 16)
    figure(kit, [-0.03, 0.004, 0.012], COLOR.coral, 1, 0.75)
    figure(kit, [0.012, 0.004, -0.018], COLOR.teal, 4, 0.75)
    figure(kit, [0.034, 0.004, 0.02], COLOR.brass, 2, 0.75)
    return kit.cylinder(0.003, 0.026, 0xd9a273, { at: [-0.014, 0.038, 0.002], turn: [0.5, 0, PI / 2] }, 6)
  },
  'thing-jump-rope'() {
    const kit = figure(
      new Kit().cylinder(0.045, 0.004, COLOR.concrete, { at: [0, 0.002, 0] }, 16),
      [0, 0.016, 0],
      COLOR.plum,
      0,
      0.9,
    )
    return kit.tube(
      [
        [-0.02, 0.05, 0],
        [-0.045, 0.045, 0.012],
        [-0.03, 0.009, 0.034],
        [0.03, 0.009, 0.034],
        [0.045, 0.045, 0.012],
        [0.02, 0.05, 0],
      ],
      0.0022,
      COLOR.brass,
    )
  },
  'thing-cell-phone'() {
    const kit = phone(new Kit(), [0, 0.003, 0], 1)
    for (const [x, z, color] of [
      [-0.01, -0.022, COLOR.coral],
      [0.01, -0.006, COLOR.brass],
      [-0.006, 0.014, COLOR.leaf],
    ] as const)
      kit.box([0.011, 0.002, 0.011], color, { at: [x, 0.0078, z] })
    return kit
  },
  'thing-first-phone': () =>
    new Kit()
      .box([0.075, 0.014, 0.055], COLOR.walnut, { at: [0, 0.007, 0] })
      .box([0.03, 0.035, 0.03], COLOR.oak, { at: [-0.012, 0.03, 0] })
      .cylinder([0.02, 0.008], 0.03, COLOR.brass, { at: [-0.012, 0.045, 0.026], turn: UP }, 14)
      .tube(
        [
          [0.01, 0.03, 0],
          [0.03, 0.03, 0.008],
          [0.045, 0.006, 0.012],
          [0.065, 0.003, 0.02],
        ],
        0.002,
        COLOR.copper,
      ),
  'thing-walk-phone'() {
    const kit = figure(new Kit(), [0, 0, 0], COLOR.teal, 1, 1.2)
    return kit
      .cylinder(0.0035, 0.032, COLOR.teal, { at: [0.021, 0.06, 0.002], turn: [0, 0, 0.35] }, 6)
      .box([0.005, 0.02, 0.01], COLOR.rubber, { at: [0.02, 0.083, 0.003] })
  },
  'thing-photo'() {
    const kit = new Kit()
      .box([0.12, 0.005, 0.085], COLOR.walnut, { at: [0, 0.0025, 0] })
      .box([0.106, 0.002, 0.071], COLOR.plaster, { at: [0, 0.006, 0] })
      .box([0.106, 0.001, 0.03], COLOR.pine, { at: [0, 0.0072, 0.02] })
    for (const x of [-0.03, 0.03])
      kit
        .box([0.034, 0.001, 0.008], COLOR.walnut, { at: [x, 0.0084, 0.012] })
        .box([0.003, 0.001, 0.014], COLOR.walnut, { at: [x - 0.013, 0.0084, 0.02] })
        .box([0.003, 0.001, 0.014], COLOR.walnut, { at: [x + 0.013, 0.0084, 0.02] })
        .box([0.022, 0.001, 0.014], COLOR.sky, { at: [x, 0.0074, -0.018] })
    return kit
  },
  'thing-recorder'() {
    const kit = new Kit().box([0.11, 0.022, 0.075], COLOR.iron, { at: [0, 0.011, 0] })
    for (const s of [-1, 1])
      kit
        .cylinder(0.02, 0.003, COLOR.cream, { at: [s * 0.026, 0.0235, -0.01] }, 16)
        .cylinder(0.007, 0.004, COLOR.iron, { at: [s * 0.026, 0.0242, -0.01] }, 8)
    return kit
      .box([0.016, 0.005, 0.01], COLOR.coral, { at: [-0.02, 0.0235, 0.026] })
      .box([0.016, 0.005, 0.01], COLOR.steel, { at: [0.004, 0.0235, 0.026] })
      .box([0.016, 0.005, 0.01], COLOR.steel, { at: [0.028, 0.0235, 0.026] })
  },
  'thing-poster'() {
    const kit = new Kit().box([0.12, 0.004, 0.09], COLOR.paper, { at: [0, 0.002, 0] })
    for (const [i, color] of [COLOR.coral, COLOR.brass, COLOR.leaf, COLOR.denim].entries()) {
      const high = [0.03, 0.055, 0.042, 0.066][i]!
      kit.box([0.016, 0.002, high], color, { at: [(i - 1.5) * 0.025, 0.005, 0.034 - high / 2] })
    }
    return kit.box([0.104, 0.002, 0.002], COLOR.iron, { at: [0, 0.005, 0.036] })
  },
}

/** Papers and devices that lie on the table are large enough as they are. */
const isFlat = (thing: Thing) => ['thing-photo', 'thing-poster', 'thing-recorder'].includes(thing)

const drawn = (scene: Kit | Object3D) => (scene instanceof Kit ? scene.build() : scene)

export function buildPlace(world: World, id: string, equipment: string): BoardModel {
  if (isPlace(equipment)) return scene(world, id, () => drawn(DRAW[equipment]()))
  if (!isThing(equipment)) throw new Error(`No model for ${equipment}`)
  const thing = THINGS[equipment]().build()
  thing.scale.setScalar(isFlat(equipment) ? 1 : 1.5)
  return { object: new Group().add(thing), update() {} }
}
