import { Group, type Object3D } from 'three'
import { spotsOn, type METAL } from '../equipment/metal'
import type { Model } from '../equipment/models'
import { remade } from '../equipment/rig-parts'
import { placed, WALL, type Bay } from '../equipment/shop'
import { COLOR, Kit, SAFETY, SIZE, type Vec3 } from '../look'
import { table } from './furniture'
import { loose, tools, type Look, type View } from './workshop-trades'

// How the metal shop and the cutting bay look. The rules are in equipment/metal.ts.

type EquipmentId = keyof typeof METAL
const { PI } = Math
const LYING: Vec3 = [0, 0, PI / 2]
const FACING: Vec3 = [PI / 2, 0, 0]
const BENCH = SIZE.benchHeight

/** The plate is drawn at twice its size, so that the marks can be seen. */
const INCH = 0.05
const PLATE = { wide: 4 * INCH, deep: 3 * INCH, thick: 0.25 * INCH }
const OXYGEN = COLOR.leaf
const ACETYLENE = 0x9a3b33

export const METAL_MODELS: Partial<Record<EquipmentId, Model>> = {
  'metal-plate': {
    pose: 'standing',
    draw: (kit) =>
      kit.box([PLATE.wide, PLATE.thick, PLATE.deep], COLOR.steel, {
        at: [0, PLATE.thick / 2, 0],
        finish: 'metal',
      }),
  },
  scriber: {
    pose: 'flat',
    draw: (kit) =>
      kit
        .cylinder(0.008, 0.11, COLOR.coral, { at: [0, 0.03, 0] }, 8)
        .cylinder([0.004, 0.001], 0.07, COLOR.steel, { at: [0, -0.06, 0], finish: 'metal' }, 6),
  },
  'center-punch': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .cylinder(0.012, 0.1, COLOR.iron, { at: [0, 0.02, 0], finish: 'metal' }, 8)
        .cylinder([0.012, 0.002], 0.035, COLOR.steel, { at: [0, -0.047, 0], finish: 'metal' }, 8),
  },
  'hand-tap': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .cylinder(0.009, 0.24, COLOR.steel, { at: [0, 0.05, 0], turn: LYING, finish: 'metal' }, 8)
        .box([0.045, 0.04, 0.03], COLOR.iron, { at: [0, 0.05, 0] })
        .cylinder(0.01, 0.1, COLOR.brass, { at: [0, -0.02, 0], finish: 'metal' }, 6),
  },
  'metal-file': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.03, 0.2, 0.008], COLOR.iron, { at: [0, 0.03, 0], finish: 'metal' })
        .cylinder([0.012, 0.016], 0.1, COLOR.oak, { at: [0, -0.115, 0] }),
  },
  'leak-spray': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .cylinder(0.04, 0.14, COLOR.daylight, { at: [0, -0.04, 0] })
        .box([0.045, 0.05, 0.006], COLOR.denim, { at: [0, -0.04, 0.04] })
        .cylinder([0.014, 0.04], 0.04, COLOR.daylight, { at: [0, 0.05, 0] })
        .box([0.07, 0.03, 0.026], COLOR.denim, { at: [-0.016, 0.085, 0] }),
  },
  'spark-lighter': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .tube(
          [
            [-0.025, -0.07, 0],
            [-0.035, 0.02, 0],
            [0, 0.06, 0],
            [0.035, 0.02, 0],
            [0.025, -0.07, 0],
          ],
          0.005,
          COLOR.steel,
          { finish: 'metal' },
        )
        .cylinder(0.022, 0.025, COLOR.iron, { at: [-0.02, -0.08, 0] }),
  },
}

const DRILL = { table: 0.95, rest: 1.18, down: 0.225 }
const MILL = { table: 0.95, travel: 0.22 }
const GRINDER = { middle: [0, 1.05, 0] as Vec3, radius: 0.12 }

function metalShop(): Bay {
  const drill = new Kit()
    .box([0.42, 0.06, 0.55], COLOR.iron, { at: [0, 0.03, 0] })
    .cylinder(0.045, 1.72, COLOR.steel, { at: [0, 0.9, -0.2], finish: 'metal' })
    .box([0.4, 0.035, 0.34], COLOR.iron, { at: [0, DRILL.table - 0.018, 0.02] })
    .box([0.1, 0.08, 0.2], COLOR.iron, { at: [0, DRILL.table - 0.07, -0.12] })
    .box([0.26, 0.26, 0.52], COLOR.teal, { at: [0, 1.6, -0.06] })
    .box([0.1, 0.06, 0.012], COLOR.iron, { at: [0.04, 1.66, 0.205] })
    .cylinder(0.035, 0.1, COLOR.steel, { at: [0, 1.44, 0.06], finish: 'metal' })
  const grinder = new Kit()
    .box([0.32, 0.04, 0.32], COLOR.iron, { at: [0, 0.02, 0] })
    .cylinder(0.05, 0.85, COLOR.iron, { at: [0, 0.45, 0] })
    .box([0.28, 0.05, 0.22], COLOR.iron, { at: [0, 0.89, 0] })
    .cylinder(0.075, 0.18, COLOR.teal, { at: [-0.07, GRINDER.middle[1], 0], turn: LYING }, 18)
    .box([0.012, 0.3, 0.24], COLOR.iron, { at: [0.15, GRINDER.middle[1], -0.05] })
    .box([0.075, 0.02, 0.2], COLOR.iron, { at: [0.115, GRINDER.middle[1] + 0.15, -0.07] })
    .box([0.075, 0.3, 0.02], COLOR.iron, { at: [0.115, GRINDER.middle[1], -0.16] })
  const mill = new Kit()
    .box([0.6, 0.12, 0.7], COLOR.iron, { at: [0, 0.06, 0] })
    .box([0.36, 1.5, 0.3], COLOR.teal, { at: [0, 0.85, -0.2] })
    .box([0.28, 0.34, 0.62], COLOR.teal, { at: [0, 1.62, 0.02] })
    .box([0.3, 0.5, 0.3], COLOR.teal, { at: [0, 0.6, 0.08] })
    .cylinder(0.05, 0.14, COLOR.steel, { at: [0, 1.4, 0.16], finish: 'metal' })
    .box([0.1, 0.06, 0.012], COLOR.iron, { at: [0.04, 1.7, 0.335] })
  return {
    wall: COLOR.slate,
    build(kit) {
      table(kit, [-1.5, 0, -2.05], [1.5, BENCH, 0.8], COLOR.steel, COLOR.iron)
      kit.box([1.35, 0.03, 0.6], COLOR.iron, { at: [-1.5, 0.3, -2.05] })
      for (let i = 0; i < 4; i++)
        kit.box([0.5 - i * 0.07, 0.03, 0.4], COLOR.steel, {
          at: [-1.5, 0.33 + i * 0.032, -2.05],
          finish: 'metal',
        })
    },
    fixed: {
      'drill-press': placed(drill, [-0.4, 0, -1.95]),
      'bench-grinder': placed(grinder, [0.3, 0, -1.95]),
      mill: placed(mill, [1.25, 0, -1.95]),
    },
    slots: { 'drill-press': [{ at: [0, DRILL.table, 0.06] }], mill: [{ at: [0, MILL.table, 0.16] }] },
    ...tools(-1.5),
    shadows: [
      { at: [-1.5, 0, -2.05], size: [1.8, 1] },
      { at: [-0.4, 0, -1.95], size: [0.6, 0.75] },
      { at: [0.3, 0, -1.95], size: [0.5, 0.5] },
      { at: [1.25, 0, -1.95], size: [0.8, 0.9] },
    ],
    lamp: [0.4, 2.3, -1],
  }
}

/** The strip of metal that the torches cut, and how high it lies. */
const STRIP = { long: 0.42, high: 0.88 }
const GAS = { oxygen: -0.42, fuel: -0.16, top: 1.28, strip: 0.42 }
const strip = (kit: Kit, x: number, z: number) => {
  for (const side of [-1, 1])
    kit.box([0.03, STRIP.high, 0.3], COLOR.iron, { at: [x + side * 0.19, STRIP.high / 2, z] })
  return kit
    .box([STRIP.long, 0.014, 0.1], COLOR.steel, { at: [x, STRIP.high + 0.007, z - 0.053], finish: 'metal' })
    .box([STRIP.long, 0.014, 0.1], COLOR.steel, { at: [x, STRIP.high + 0.007, z + 0.053], finish: 'metal' })
}

function cuttingBay(): Bay {
  const gas = new Kit()
  for (const [x, color, radius] of [
    [GAS.oxygen, OXYGEN, 0.105],
    [GAS.fuel, ACETYLENE, 0.12],
  ] as const)
    gas
      .cylinder(radius, GAS.top - 0.18, color, { at: [x, (GAS.top - 0.18) / 2, -0.1] }, 18)
      .cylinder([0.04, radius], 0.1, color, { at: [x, GAS.top - 0.13, -0.1] }, 18)
      .cylinder(0.02, 0.1, COLOR.brass, { at: [x, GAS.top - 0.04, -0.1], finish: 'metal' })
      .box([0.05, 0.04, 0.09], COLOR.brass, { at: [x, GAS.top - 0.04, -0.03], finish: 'metal' })
  strip(gas, GAS.strip, 0)
  const plasma = strip(new Kit(), 0.42, 0)
    .box([0.34, 0.42, 0.45], COLOR.denim, { at: [-0.1, 0.62, -0.05] })
    .box([0.3, 0.2, 0.02], COLOR.iron, { at: [-0.1, 0.7, 0.18] })
    .box([0.5, 0.41, 0.5], COLOR.iron, { at: [-0.1, 0.2, -0.05] })
  const goggles = new Kit().box([0.21, 0.018, 0.03], COLOR.rubber, { at: [0, 0.03, -0.01] })
  for (const x of [-0.05, 0.05])
    goggles
      .cylinder(0.042, 0.04, COLOR.rubber, { at: [x, 0, 0], turn: FACING }, 16)
      .cylinder(0.034, 0.008, 0x1f3d2c, { at: [x, 0, 0.022], turn: FACING }, 16)
  return {
    wall: COLOR.concrete,
    build(kit) {
      table(kit, [-1.6, 0, -2.05], [1, BENCH, 0.7], COLOR.steel, COLOR.iron)
      kit
        .box([0.14, 0.14, 0.03], COLOR.oak, { at: [-0.5, 1.87, WALL + 0.02] })
        .box([0.9, 0.06, 0.04], COLOR.iron, { at: [-0.45, 0.95, WALL + 0.02] })
        // Fire bricks under the strips, where the drops fall
        .box([0.5, 0.05, 0.5], COLOR.brick, { at: [0.22, 0.025, -1.95] })
        .box([0.5, 0.05, 0.5], COLOR.brick, { at: [1.62, 0.025, -1.95] })
    },
    fixed: {
      'gas-cutting-set': placed(gas, [-0.2, 0, -1.95]),
      'plasma-cutter': placed(plasma, [1.2, 0, -1.95]),
      'cutting-goggles': placed(goggles, [-0.5, 1.8, WALL + 0.08]),
    },
    board: [-1.5, 1.7, WALL + 0.03],
    bench: { at: [-1.6, BENCH, -2.05], width: 0.9, depth: 0.6 },
    shadows: [
      { at: [-1.6, 0, -2.05], size: [1.3, 0.9] },
      { at: [-0.2, 0, -1.95], size: [1.5, 0.7] },
      { at: [1.3, 0, -1.95], size: [1.1, 0.7] },
    ],
    lamp: [0.4, 2.3, -0.9],
  }
}

export const METAL_BAYS: Record<string, () => Bay> = { 'metal-shop': metalShop, 'cutting-bay': cuttingBay }
export const METAL_INDICATORS: Record<string, Vec3> = {
  'drill-press': [-0.07, 1.66, 0.21],
  'bench-grinder': [-0.07, 0.9, 0.12],
  mill: [-0.07, 1.7, 0.34],
  'plasma-cutter': [-0.2, 0.74, 0.2],
}

// --- What changes ---

const moving = (object: Object3D, build: (kit: Kit) => void): Group => {
  const kit = new Kit()
  build(kit)
  const part = new Group().add(loose(kit.build()))
  object.add(part)
  return part
}
const needle = (kit: Kit, [x, y, z]: Vec3, share: number) => {
  const angle = 2.2 - 4.4 * share
  kit
    .cylinder(0.042, 0.02, COLOR.brass, { at: [x, y, z], turn: FACING })
    .cylinder(0.036, 0.004, COLOR.paper, { at: [x, y, z + 0.011], turn: FACING })
    .box([0.005, 0.028, 0.003], COLOR.iron, {
      at: [x - Math.sin(angle) * 0.012, y + Math.cos(angle) * 0.012, z + 0.015],
      turn: [0, 0, angle],
    })
}
/** The cut in the strip. A narrow one lies between the two halves and needs nothing. */
const cut = ({ object, read }: Look, x: number) => {
  const part = remade(object)
  return () => {
    const quality = String(read('cut-quality'))
    part(quality, (kit) => {
      const y = STRIP.high + 0.0145
      if (quality === 'no-cut' || quality === 'untried')
        kit.box([STRIP.long, 0.0145, 0.012], COLOR.steel, { at: [x, y - 0.007, 0], finish: 'metal' })
      else if (quality === 'not-through')
        kit.box([STRIP.long, 0.01, 0.012], COLOR.iron, { at: [x, y - 0.01, 0] })
      else if (quality !== 'clean')
        for (let i = 0; i < 14; i++) {
          const at = x - STRIP.long / 2 + ((i + 0.5) * STRIP.long) / 14
          const wide = quality === 'wide' ? 0.024 : 0.01 + (i % 3) * 0.009
          kit.box([STRIP.long / 14, 0.003, wide], COLOR.iron, { at: [at, y, 0] })
          if (quality === 'slag') kit.ball(0.009, COLOR.iron, { at: [at, STRIP.high - 0.005, 0] })
        }
    })
  }
}

/** The color and length of the outer flame, and the length and width of the cone inside. */
const FLAMES: Record<string, readonly [number, number, number, number]> = {
  sooty: [COLOR.lamplight, 0.075, 0.03, 0.008],
  neutral: [0x7fa8e0, 0.06, 0.026, 0.008],
  sharp: [0x7fa8e0, 0.05, 0.014, 0.004],
}

export const METAL_VIEWS: Partial<Record<EquipmentId, View>> = {
  'metal-plate'({ object, read }, world) {
    const slab = new Group().add(...object.children)
    object.add(slab)
    const marks = remade(object)
    return () => {
      const share = Number(read('thickness') ?? 0.25) / 0.25
      slab.scale.y = share
      const top = PLATE.thick * share
      const spots = spotsOn(world, object.userData.thing as string)
      const burrs = read('burrs') === true
      const face = String(read('face') ?? 'none')
      const rough = !['none', 'smooth'].includes(face)
      const part = marks(JSON.stringify([spots, burrs, rough && face]), (kit) => {
        for (const { x, holeX = x, y, punched, hole, tapped } of spots) {
          const [px, hx, pz] = [(x - 2) * INCH, (holeX - 2) * INCH, (1.5 - y) * INCH]
          for (const size of [[0.05, 0.001, 0.0012] as Vec3, [0.0012, 0.001, 0.05] as Vec3])
            kit.box(size, COLOR.paper, { at: [px, 0.0003, pz] })
          if (hole) {
            const radius = (hole / 2) * INCH
            kit.cylinder(radius, 0.002, COLOR.rubber, { at: [hx, 0.0008, pz] }, 16)
            if (burrs) kit.ring(radius, 0.0012, COLOR.coral, { at: [hx, 0.0015, pz], turn: FACING })
            if (tapped) kit.ring(radius * 0.8, 0.001, COLOR.brass, { at: [hx, 0.002, pz], turn: FACING })
          } else if (punched) kit.cylinder(0.002, 0.002, COLOR.rubber, { at: [px, 0.0008, pz] }, 8)
        }
        if (rough)
          for (let i = 0; i < 9; i++)
            kit.box([0.004, 0.001, PLATE.deep], face === 'burned' ? COLOR.denim : COLOR.iron, {
              at: [-0.088 + i * 0.022, 0.0002, 0],
            })
      })
      part.position.y = top
    }
  },
  'drill-press'({ object, read, slots, parts }, world) {
    const quill = moving(object, (kit) =>
      kit
        .cylinder(0.02, 0.24, COLOR.steel, { at: [0, 0.14, 0], finish: 'metal' })
        .cylinder([0.028, 0.02], 0.05, COLOR.iron, { at: [0, 0.03, 0] }),
    )
    const bit = moving(quill, (kit) =>
      kit
        .cylinder(1, 0.13, COLOR.brass, { at: [0, -0.06, 0], finish: 'metal' }, 6)
        .box([2.3, 0.01, 0.5], COLOR.iron, { at: [0, -0.05, 0] })
        .box([0.5, 0.01, 2.3], COLOR.iron, { at: [0, -0.085, 0] }),
    )
    const guard = moving(object, (kit) =>
      kit
        .box([0.13, 0.16, 0.008], COLOR.daylight, { at: [0, -0.08, 0.06], finish: 'glass' })
        .box([0.008, 0.16, 0.06], COLOR.daylight, { at: [-0.065, -0.08, 0.03], finish: 'glass' })
        .box([0.008, 0.16, 0.06], COLOR.daylight, { at: [0.065, -0.08, 0.03], finish: 'glass' })
        .box([0.14, 0.012, 0.012], SAFETY.caution, { at: [0, 0, 0.06] }),
    )
    guard.position.set(0, 1.4, 0.09)
    const handle = moving(object, (kit) => {
      for (let i = 0; i < 3; i++)
        kit.box([0.012, 0.16, 0.012], COLOR.steel, {
          at: [0, Math.cos((i * 2 * PI) / 3) * 0.08, Math.sin((i * 2 * PI) / 3) * 0.08],
          turn: [(i * 2 * PI) / 3, 0, 0],
          finish: 'metal',
        })
    })
    handle.position.set(0.16, 1.55, 0.03)
    const jaws = [-1, 1].map((side) => {
      const jaw = moving(object, (kit) => kit.box([0.24, 0.035, 0.03], COLOR.denim))
      return { side, jaw }
    })
    return ({ delta, still }) => {
      const down = read('lever') === 'down'
      quill.position.set(0, DRILL.rest - (down ? DRILL.down : 0) + 0.12, 0.06)
      handle.rotation.x = down ? 1.6 : 0
      const wide = { small: 0.125, 'for-thread': 0.201, 'quarter-inch': 0.25 }[String(read('bit'))] ?? 0.25
      const radius = (wide / 2) * INCH
      bit.scale.set(radius, 1, radius)
      if (read('on') === true && !still) bit.rotation.y += delta * 6
      guard.rotation.x = read('guard') === 'down' ? 0 : -1.4
      const [plate] = parts()
      let deep = 0
      if (plate && slots[0]) {
        const at = (name: string) => Number(world.value(plate.id, name))
        // The table is moved until the mark is under the bit.
        deep = (at('mark-y') - 1.5) * INCH
        slots[0].position.set(-(at('mark-x') - 2) * INCH, DRILL.table, 0.06 + deep)
      }
      const open = read('held') === 'in-vise' ? 0.016 : 0.05
      for (const { side, jaw } of jaws)
        jaw.position.set(0, DRILL.table + 0.018, 0.06 + deep + side * (PLATE.deep / 2 + open))
    }
  },
  'bench-grinder'({ object, read }) {
    const [, y] = GRINDER.middle
    const wheel = moving(object, (kit) =>
      kit
        .cylinder(GRINDER.radius, 0.05, COLOR.concrete, { turn: LYING }, 24)
        .cylinder(0.025, 0.054, COLOR.iron, { turn: LYING })
        .box([0.056, 0.008, 0.05], COLOR.iron, { at: [0, 0.06, 0] }),
    )
    wheel.position.set(0.115, y, 0)
    const rest = moving(object, (kit) =>
      kit.box([0.11, 0.014, 0.07], COLOR.steel, { at: [0, 0, 0.035], finish: 'metal' }),
    )
    const tongue = moving(object, (kit) =>
      kit.box([0.07, 0.012, 0.06], SAFETY.caution, { at: [0, 0.006, 0] }),
    )
    return ({ delta, still }) => {
      // Drawn at twice the size, like the plate.
      rest.position.set(0.115, y - 0.01, GRINDER.radius + Number(read('rest-gap')) * INCH)
      tongue.position.set(0.115, y + GRINDER.radius + Number(read('tongue-gap')) * INCH * 0.6, 0.02)
      if (read('on') === true && !still) wheel.rotation.x += delta * 6
    }
  },
  mill({ object, read, slots, parts }, world) {
    const top = moving(object, (kit) => {
      kit.box([0.72, 0.05, 0.24], COLOR.steel, { at: [0, -0.025, 0], finish: 'metal' })
      for (const z of [-0.06, 0, 0.06]) kit.box([0.71, 0.004, 0.012], COLOR.iron, { at: [0, 0, z] })
    })
    const clamps = [-1, 1].map((side) => {
      const clamp = moving(top, (kit) => kit.box([0.05, 0.022, 0.05], COLOR.denim, { at: [0, 0.013, 0] }))
      clamp.position.x = side * (PLATE.wide / 2 + 0.022)
      return clamp
    })
    const cutter = moving(object, (kit) => {
      kit.cylinder(0.0125 * 1.6, 0.2, COLOR.brass, { at: [0, 0.1, 0], finish: 'metal' }, 10)
      kit.cylinder(0.035, 0.22, COLOR.steel, { at: [0, 0.3, 0], finish: 'metal' })
      for (let i = 0; i < 4; i++)
        kit.box([0.008, 0.07, 0.046], COLOR.iron, { at: [0, 0.035, 0], turn: [0, (i * PI) / 4, 0] })
    })
    return ({ delta, still }) => {
      const past = read('table') === 'past-the-cutter'
      const x = past ? -MILL.travel : MILL.travel
      top.position.set(x, MILL.table, 0.16)
      slots[0]?.position.set(x, MILL.table + 0.002, 0.16)
      for (const clamp of clamps) clamp.visible = read('clamped') === 'yes' && parts().length > 0
      const [plate] = parts()
      const thick = plate ? Number(world.value(plate.id, 'thickness')) : 0.25
      // After the pass, the plate is as thin as the cutter is low.
      const low = thick - (past ? 0 : Number(read('depth')))
      cutter.position.set(0, MILL.table + 0.002 + low * INCH, 0.16)
      if (read('on') === true && !still) cutter.rotation.y += delta * 6
    }
  },
  'gas-cutting-set'(look) {
    const { object, read } = look
    const changing = remade(object)
    const slit = cut(look, GAS.strip)
    const torch = moving(object, (kit) =>
      kit
        .cylinder(0.012, 0.2, COLOR.brass, {
          at: [0.06, 0.16, 0.04],
          turn: [0.35, 0, -0.45],
          finish: 'metal',
        })
        .cylinder([0.016, 0.008], 0.07, COLOR.copper, { at: [0, 0.045, 0], finish: 'metal' }),
    )
    const burning = remade(torch)
    return () => {
      const [flame, chained] = [String(read('flame')), read('cylinders') === 'chained']
      const pressed = read('cutting-lever') === 'pressed'
      const at = GAS.strip + (pressed ? 0.17 : -0.17)
      const now = ['oxygen-valve', 'fuel-valve', 'oxygen-pressure', 'fuel-pressure', 'joints', 'leak'].map(
        read,
      )
      changing(JSON.stringify([now, chained, pressed]), (kit) => {
        for (const [i, x] of [GAS.oxygen, GAS.fuel].entries()) {
          kit.tube(
            [
              [x, GAS.top - 0.08, 0.02],
              [x + 0.05, 0.7, 0.13],
              [0.2, 0.45, 0.2],
              [0.75, 0.6, 0.22],
              [at + 0.16 + i * 0.012, STRIP.high + 0.4, 0.13],
              [at + 0.1 + i * 0.012, STRIP.high + 0.3, 0.07],
            ],
            0.009,
            i ? ACETYLENE : OXYGEN,
          )
          const open = now[i] === 'open'
          kit
            .cylinder(0.035, 0.014, i ? ACETYLENE : OXYGEN, { at: [x, GAS.top + 0.02, -0.1] })
            .box([0.085, 0.012, 0.014], COLOR.steel, {
              at: [x, GAS.top + 0.034, -0.1],
              turn: [0, open ? 0 : PI / 2, 0],
            })
          needle(kit, [x + 0.055, GAS.top + 0.01, 0.0], open ? Number(now[2 + i]) / (i ? 20 : 60) : 0)
        }
        if (chained)
          kit.tube(
            [
              [GAS.oxygen - 0.13, 0.95, -0.6],
              [GAS.oxygen - 0.12, 0.95, -0.02],
              [(GAS.oxygen + GAS.fuel) / 2, 0.93, 0.045],
              [GAS.fuel + 0.14, 0.95, -0.02],
              [GAS.fuel + 0.15, 0.95, -0.6],
            ],
            0.012,
            COLOR.steel,
            { finish: 'metal' },
          )
        if (now[5] === 'found')
          for (let i = 0; i < 7; i++)
            kit.ball(0.009 + (i % 3) * 0.005, COLOR.daylight, {
              at: [
                GAS.fuel + 0.02 + (i % 4) * 0.012,
                GAS.top - 0.12 + (i % 3) * 0.014,
                0.045 + (i % 2) * 0.012,
              ],
            })
      })
      torch.position.set(at, STRIP.high + 0.055, 0)
      burning(flame, (kit) => {
        const shape = FLAMES[flame]
        if (!shape) return
        const [outer, long, inner, tip] = shape
        kit
          .cone(0.014, long, outer, { at: [0, -long / 2 + 0.01, 0], turn: [PI, 0, 0], finish: 'glow' })
          .cone(tip, inner, COLOR.arc, {
            at: [0, -inner / 2 + 0.012, 0.008],
            turn: [PI, 0, 0],
            finish: 'glow',
          })
      })
      slit()
    }
  },
  'plasma-cutter'(look) {
    const { object, read } = look
    const slit = cut(look, 0.42)
    const hose = remade(object)
    const torch = moving(object, (kit) =>
      kit
        .cylinder(0.02, 0.17, COLOR.iron, { at: [0.04, 0.14, 0.03], turn: [0.3, 0, -0.4] })
        .cylinder([0.02, 0.01], 0.07, COLOR.copper, { at: [0, 0.035, 0], finish: 'metal' })
        .box([0.012, 0.05, 0.02], SAFETY.caution, { at: [0.07, 0.16, 0.055], turn: [0.3, 0, -0.4] }),
    )
    return () => {
      const at = 0.42 + (read('trigger') === 'pressed' ? 0.17 : -0.17)
      torch.position.set(at, STRIP.high + 0.016, 0)
      hose(String(at), (kit) =>
        kit.tube(
          [
            [0.02, 0.55, 0.19],
            [0.15, 0.4, 0.3],
            [0.65, 0.6, 0.3],
            [at + 0.14, STRIP.high + 0.34, 0.14],
            [at + 0.075, STRIP.high + 0.235, 0.06],
          ],
          0.013,
          COLOR.rubber,
        ),
      )
      slit()
    }
  },
}
