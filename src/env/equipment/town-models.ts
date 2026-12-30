import { Group, Object3D } from 'three'
import type { World } from '../interaction/world'
import { arrow, blob, text } from '../lab/drawing'
import { COLOR, Kit } from '../look'
import type { BoardModel } from './board-models'
import { TOWN, TOWN_MAP } from './order'
import { inCells } from './cells'
import { hex, plate } from './plate'
import { isTownPiece, riverOf, type TownPiece } from './town'

// How the town map and its buildings look.

/** One square with its half of the streets, in meters. */
export const CELL = 0.125
const [WIDE, DEEP] = [TOWN.columns * CELL + 0.09, TOWN.rows * CELL + 0.09]
const GRASS = 0xb9cd93
const STREET = 0x8f979b
const WATER = 0x5b9dbb

const windows = (kit: Kit, width: number, height: number, z: number, columns: number, rows: number) => {
  for (let i = 0; i < columns; i++)
    for (let j = 0; j < rows; j++)
      kit.box([width / columns / 2, height / rows / 2, 0.002], COLOR.lamplight, {
        at: [((i + 0.5) / columns - 0.5) * width, ((j + 0.55) / rows) * height + 0.004, z],
      })
  return kit
}
const tree = (kit: Kit, x: number, z: number, high: number, pointed = false) => {
  kit.cylinder(0.003, high * 0.4, COLOR.walnut, { at: [x, high * 0.2, z] }, 6)
  if (pointed) kit.cone(high * 0.32, high * 0.75, COLOR.spruce, { at: [x, high * 0.62, z] }, 7)
  else kit.ball(high * 0.32, COLOR.leaf, { at: [x, high * 0.65, z] })
}
/** Two sloping halves over a building. */
const roof = (kit: Kit, width: number, depth: number, y: number, color: number) => {
  for (const s of [-1, 1])
    kit.box([width + 0.008, 0.005, depth * 0.68], color, {
      at: [0, y + depth * 0.2, s * depth * 0.24],
      turn: [s * 0.72, 0, 0],
    })
}
const lot = (color: number) => new Kit().box([0.088, 0.004, 0.088], color, { at: [0, 0.002, 0] })

const DRAW: Record<TownPiece, () => Kit> = {
  'town-house': () => {
    const kit = lot(COLOR.leaf).box([0.044, 0.028, 0.036], COLOR.cream, { at: [0, 0.018, 0] })
    roof(kit, 0.044, 0.036, 0.03, COLOR.coral)
    return kit.box([0.009, 0.016, 0.002], COLOR.walnut, { at: [0, 0.012, 0.019] })
  },
  'town-apartments': () =>
    windows(
      lot(COLOR.concrete)
        .box([0.056, 0.082, 0.04], COLOR.terracotta, { at: [0, 0.045, 0] })
        .box([0.06, 0.005, 0.044], COLOR.iron, { at: [0, 0.088, 0] }),
      0.054,
      0.08,
      0.021,
      4,
      5,
    ),
  'town-school': () =>
    windows(
      lot(COLOR.leaf)
        .box([0.078, 0.03, 0.034], COLOR.brass, { at: [0, 0.019, -0.012] })
        .box([0.082, 0.004, 0.038], COLOR.walnut, { at: [0, 0.036, -0.012] })
        .cylinder(0.0015, 0.07, COLOR.iron, { at: [0.03, 0.037, 0.028] }, 6)
        .box([0.02, 0.012, 0.002], COLOR.coral, { at: [0.019, 0.064, 0.028] }),
      0.07,
      0.028,
      0.006,
      5,
      1,
    ),
  'town-shop': () => {
    const kit = lot(COLOR.concrete)
      .box([0.066, 0.034, 0.04], COLOR.teal, { at: [0, 0.021, -0.008] })
      .box([0.05, 0.016, 0.002], COLOR.daylight, { at: [0, 0.014, 0.013] })
    for (let i = 0; i < 6; i++)
      kit.box([0.011, 0.004, 0.02], i % 2 ? COLOR.paper : COLOR.coral, {
        at: [(i - 2.5) * 0.011, 0.031, 0.02],
        turn: [0.4, 0, 0],
      })
    return kit
  },
  'town-park': () => {
    const kit = lot(0x9cc46f).cylinder(0.018, 0.002, WATER, { at: [0.014, 0.005, 0.014] }, 14)
    for (const [x, z] of [
      [-0.028, -0.026],
      [0.022, -0.026],
      [-0.026, 0.024],
    ] as const)
      tree(kit, x, z, 0.036)
    return kit
  },
  'town-forest': () => {
    const kit = lot(0x4f7a44)
    for (let i = 0; i < 9; i++)
      tree(
        kit,
        ((i % 3) - 1) * 0.028 + (i % 2) * 0.004,
        (Math.floor(i / 3) - 1) * 0.028,
        0.04 + (i % 4) * 0.005,
        true,
      )
    return kit
  },
  'town-farm': () => {
    const kit = lot(COLOR.walnut).box([0.032, 0.026, 0.028], COLOR.brick, { at: [-0.022, 0.017, -0.024] })
    for (let i = 0; i < 4; i++)
      kit.box([0.08, 0.006, 0.006], COLOR.leaf, { at: [0, 0.006, i * 0.012 + 0.002] })
    return kit.box([0.036, 0.004, 0.032], COLOR.iron, { at: [-0.022, 0.032, -0.024] })
  },
  'town-factory': () =>
    windows(
      lot(COLOR.concrete)
        .box([0.078, 0.034, 0.046], COLOR.slate, { at: [0, 0.021, 0] })
        .cylinder([0.005, 0.007], 0.06, COLOR.brick, { at: [-0.02, 0.066, -0.01] }, 10)
        .cylinder([0.005, 0.007], 0.05, COLOR.brick, { at: [0.004, 0.061, -0.01] }, 10),
      0.07,
      0.03,
      0.024,
      6,
      1,
    ),
  'town-hospital': () =>
    windows(
      lot(COLOR.concrete)
        .box([0.066, 0.05, 0.05], COLOR.paper, { at: [0, 0.029, 0] })
        // An H to be seen from above
        .box([0.005, 0.003, 0.028], COLOR.denim, { at: [-0.009, 0.0555, 0] })
        .box([0.005, 0.003, 0.028], COLOR.denim, { at: [0.009, 0.0555, 0] })
        .box([0.018, 0.003, 0.005], COLOR.denim, { at: [0, 0.0555, 0] }),
      0.06,
      0.048,
      0.026,
      5,
      3,
    ),
  'town-library': () => {
    const kit = lot(COLOR.sandstone).box([0.064, 0.034, 0.036], COLOR.cream, { at: [0, 0.021, -0.008] })
    for (let i = 0; i < 5; i++)
      kit.cylinder(0.0035, 0.032, COLOR.paper, { at: [(i - 2) * 0.014, 0.02, 0.018] }, 8)
    kit.box([0.07, 0.006, 0.056], COLOR.plum, { at: [0, 0.04, 0] })
    for (const s of [-1, 1])
      kit.box([0.017, 0.003, 0.024], COLOR.paper, { at: [s * 0.0085, 0.048, 0], turn: [0, 0, s * 0.25] })
    return kit
  },
  'town-fire-station': () => {
    const kit = lot(COLOR.concrete)
      .box([0.056, 0.034, 0.042], COLOR.brick, { at: [-0.01, 0.021, 0] })
      .box([0.018, 0.066, 0.022], COLOR.brick, { at: [0.028, 0.037, -0.008] })
      .box([0.022, 0.004, 0.026], COLOR.iron, { at: [0.028, 0.072, -0.008] })
    for (const x of [-0.023, 0.003]) kit.box([0.02, 0.022, 0.002], COLOR.paper, { at: [x, 0.015, 0.022] })
    return kit
  },
  'town-station': () => {
    const kit = lot(COLOR.concrete)
      .box([0.07, 0.026, 0.026], COLOR.denim, { at: [0, 0.017, -0.024] })
      .box([0.08, 0.004, 0.04], COLOR.iron, { at: [0, 0.032, -0.02] })
    for (let i = 0; i < 7; i++)
      kit.box([0.006, 0.003, 0.028], COLOR.walnut, { at: [(i - 3) * 0.0135, 0.005, 0.02] })
    for (const z of [0.012, 0.028]) kit.box([0.088, 0.004, 0.003], COLOR.steel, { at: [0, 0.0075, z] })
    return kit
  },
}

function townMap(world: World, id: string): BoardModel {
  const slots = Array.from({ length: world.thing(id).holds?.capacity ?? 0 }, () => new Object3D())
  const river = riverOf(world.thing(id).values)
  const at = (column: number, row: number) =>
    [(column - (TOWN.columns + 1) / 2) * CELL, (row - (TOWN.rows + 1) / 2) * CELL] as const
  const face = plate(WIDE, DEEP, 1100, (context, scale) => {
    const [w, d] = [TOWN.columns * CELL * scale, TOWN.rows * CELL * scale]
    context.fillStyle = hex(STREET)
    context.fillRect(-w / 2, -d / 2, w, d)
    for (let column = 1; column <= TOWN.columns; column++)
      for (let row = 1; row <= TOWN.rows; row++) {
        const [x, z] = at(column, row)
        const size = 0.1 * scale
        context.fillStyle = hex(GRASS)
        if (column !== river) context.fillRect(x * scale - size / 2, z * scale - size / 2, size, size)
      }
    if (river) {
      const [x] = at(river, 1)
      context.fillStyle = hex(WATER)
      context.fillRect((x - 0.045) * scale, -d / 2, 0.09 * scale, d)
      // A bridge for each street
      for (let row = 1; row < TOWN.rows; row++) {
        context.fillStyle = hex(STREET)
        context.fillRect(
          (x - 0.06) * scale,
          (at(1, row)[1] + CELL / 2 - 0.0125) * scale,
          0.12 * scale,
          0.025 * scale,
        )
      }
      text(context, 'river', x * scale, at(1, 1)[1] * scale, 0.024 * scale, '#ffffff')
    }
    for (let column = 1; column <= TOWN.columns; column++)
      text(
        context,
        String.fromCharCode(64 + column),
        at(column, 1)[0] * scale,
        (-DEEP / 2 + 0.024) * scale,
        0.028 * scale,
        COLOR.iron,
      )
    for (let row = 1; row <= TOWN.rows; row++)
      text(
        context,
        String(row),
        (-WIDE / 2 + 0.024) * scale,
        at(1, row)[1] * scale,
        0.028 * scale,
        COLOR.iron,
      )
    // North is at the top.
    const x = (WIDE / 2 - 0.022) * scale
    blob(context, [x, (-DEEP / 2 + 0.03) * scale, 0.016 * scale, 0.016 * scale], COLOR.plum)
    text(context, 'N', x, (-DEEP / 2 + 0.031) * scale, 0.022 * scale, '#ffffff')
    arrow(
      context,
      [x, (-DEEP / 2 + 0.12) * scale],
      [x, (-DEEP / 2 + 0.055) * scale],
      COLOR.plum,
      0.005 * scale,
    )
  })
  face.position.y = 0.0085
  return {
    object: new Group().add(
      new Kit().box([WIDE + 0.02, 0.008, DEEP + 0.02], COLOR.walnut, { at: [0, 0.004, 0] }).build(),
      face,
      ...slots,
    ),
    slots,
    settle: inCells(world, id, ['across', 'down'], { ...TOWN, without: river }, (point) => [
      point.x / CELL + (TOWN.columns + 1) / 2,
      point.z / CELL + (TOWN.rows + 1) / 2,
    ]),
    update() {
      for (const thing of world.things) {
        const place = world.placeOf(thing.id)
        if (place.at !== 'on' || place.id !== id) continue
        const [x, z] = at(
          Number(world.value(thing.id, 'across')) || 1,
          Number(world.value(thing.id, 'down')) || 1,
        )
        slots[place.slot]!.position.set(x, 0.009, z)
      }
    },
  }
}

export const isTown = (equipment = ''): boolean => equipment === TOWN_MAP || isTownPiece(equipment)

export const buildTown = (world: World, id: string, equipment: string): BoardModel =>
  isTownPiece(equipment) ? { object: DRAW[equipment]().build(), update() {} } : townMap(world, id)
