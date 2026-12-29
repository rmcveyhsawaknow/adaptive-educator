// What can stand at an outdoor site. Each is drawn from the ground up, one meter high, and scaled to its height.
import { BufferGeometry, ConeGeometry, Euler, Quaternion, Vector3, type Group } from 'three'
import { COLOR, Kit } from '../look'

const { PI } = Math

interface Form {
  /** The usual height, in meters. */
  height: number
  draw(kit: Kit): Kit
}

const WOOD = COLOR.walnut
const STONE = COLOR.sandstone

/** Leaves around the top of a trunk. */
function fronds(kit: Kit, y: number): Kit {
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 2 * PI
    kit.add(new ConeGeometry(0.05, 0.42, 4).translate(0, 0.21, 0), i % 2 ? COLOR.leaf : 0x47713a, {
      at: [0, y, 0],
      turn: [1.75 * Math.cos(a), 0, 1.75 * Math.sin(a)],
    })
  }
  return kit
}

/** A straight rope. */
function rope(kit: Kit, from: Vector3, to: Vector3): void {
  const line = to.clone().sub(from)
  const up = new Vector3(0, 1, 0)
  const { x, y, z } = new Euler().setFromQuaternion(
    new Quaternion().setFromUnitVectors(up, line.clone().normalize()),
  )
  const middle = from.clone().add(to).multiplyScalar(0.5)
  kit.cylinder(0.01, line.length(), WOOD, { at: middle.toArray(), turn: [x, y, z] }, 4)
}

/** The skin of a narrow hull along x, open at the top. The inside has the same rim and faces the other way. */
function hull(long: number, wide: number, keel: number, inside = false): BufferGeometry {
  const parts = 14
  const ribs = Array.from({ length: parts + 1 }, (_, i) => {
    const t = (i / parts) * 2 - 1
    const x = (t * long) / 2
    const half = (wide / 2) * Math.sqrt(1 - t * t)
    const top = 0.42 + 0.48 * t ** 4
    const low = keel + (top - keel) * 0.8 * t ** 6
    return [
      [top, -half],
      [low, -half * 0.55],
      [low, half * 0.55],
      [top, half],
    ].map(([y, z]) => new Vector3(x, y, z))
  })
  const points: Vector3[] = []
  for (let i = 0; i < parts; i++)
    for (let j = 0; j < 3; j++) {
      const [a, b, c, d] = [ribs[i]![j]!, ribs[i + 1]![j]!, ribs[i + 1]![j + 1]!, ribs[i]![j + 1]!]
      points.push(...(inside ? [a, c, b, a, d, c] : [a, b, c, a, c, d]))
    }
  return new BufferGeometry().setFromPoints(points)
}

const FORMS = {
  pyramid: {
    height: 30,
    draw(kit) {
      // Courses of stone, so it does not look like a plain tent.
      const count = 14
      for (let i = 0; i < count; i++) {
        const width = 1.56 * (1 - i / count)
        kit.box([width, 1 / count, width], i % 2 ? STONE : 0xcfa870, { at: [0, (i + 0.5) / count, 0] })
      }
      return kit
    },
  },
  temple: {
    height: 8,
    draw(kit) {
      kit.box([1.9, 0.08, 1.2], STONE, { at: [0, 0.04, 0] })
      for (const z of [-0.45, 0.45])
        for (let i = 0; i < 6; i++)
          kit.cylinder([0.055, 0.065], 0.62, COLOR.cream, { at: [-0.78 + i * 0.312, 0.39, z] }, 10)
      return kit
        .box([1.8, 0.1, 1.1], STONE, { at: [0, 0.75, 0] })
        .cone(0.98, 0.2, STONE, { at: [0, 0.9, 0], turn: [0, PI / 4, 0] }, 4)
        .box([1.1, 0.62, 0.5], 0xcfa870, { at: [0, 0.39, 0] })
    },
  },
  gate: {
    height: 9,
    draw(kit) {
      for (const s of [-1, 1])
        kit.box([0.7, 1, 0.3], STONE, { at: [s * 0.52, 0.5, 0] }).box([0.76, 0.05, 0.36], COLOR.cream, {
          at: [s * 0.52, 0.98, 0],
        })
      return kit.box([0.36, 0.12, 0.28], STONE, { at: [0, 0.7, 0] })
    },
  },
  obelisk: {
    height: 12,
    draw: (kit) =>
      kit
        .cylinder([0.05, 0.08], 0.9, COLOR.terracotta, { at: [0, 0.49, 0], turn: [0, PI / 4, 0] }, 4)
        .cone(0.05, 0.06, COLOR.brass, { at: [0, 0.97, 0], turn: [0, PI / 4, 0] }, 4)
        .box([0.22, 0.05, 0.22], STONE, { at: [0, 0.025, 0] }),
  },
  statue: {
    height: 6,
    draw: (kit) =>
      kit
        .box([0.4, 0.2, 0.5], STONE, { at: [0, 0.1, 0] })
        .box([0.28, 0.3, 0.3], 0xcfa870, { at: [0, 0.35, 0] })
        .box([0.3, 0.3, 0.2], 0xcfa870, { at: [0, 0.64, -0.04] })
        .ball(0.1, 0xcfa870, { at: [0, 0.88, -0.02] }, 2),
  },
  column: {
    height: 5,
    draw: (kit) =>
      kit
        .cylinder([0.07, 0.085], 0.84, COLOR.cream, { at: [0, 0.47, 0] }, 12)
        .box([0.24, 0.06, 0.24], COLOR.cream, { at: [0, 0.03, 0] })
        .box([0.24, 0.1, 0.24], COLOR.cream, { at: [0, 0.94, 0] }),
  },
  wall: {
    height: 3,
    draw(kit) {
      kit.box([3, 0.86, 0.3], COLOR.sandstone, { at: [0, 0.43, 0] })
      for (let i = 0; i < 6; i++) kit.box([0.28, 0.14, 0.3], 0xcfa870, { at: [-1.35 + i * 0.54, 0.93, 0] })
      return kit
    },
  },
  tower: {
    height: 15,
    draw(kit) {
      kit
        .cylinder([0.16, 0.2], 0.84, COLOR.concrete, { at: [0, 0.42, 0] }, 12)
        .cylinder(0.2, 0.08, COLOR.concrete, { at: [0, 0.88, 0] }, 12)
      for (let i = 0; i < 3; i++) kit.box([0.04, 0.09, 0.03], COLOR.iron, { at: [0, 0.3 + i * 0.2, 0.185] })
      return kit.cone(0.21, 0.12, COLOR.terracotta, { at: [0, 0.96, 0] }, 12)
    },
  },
  house: {
    height: 4,
    draw: (kit) =>
      kit
        .box([1.3, 0.62, 1], COLOR.cream, { at: [0, 0.31, 0] })
        .cone(1.08, 0.4, COLOR.terracotta, { at: [0, 0.8, 0], turn: [0, PI / 4, 0] }, 4)
        .box([0.22, 0.42, 0.03], WOOD, { at: [0, 0.21, 0.51] })
        .box([0.2, 0.18, 0.03], COLOR.denim, { at: [-0.42, 0.36, 0.51] })
        .box([0.2, 0.18, 0.03], COLOR.denim, { at: [0.42, 0.36, 0.51] }),
  },
  'mud-house': {
    height: 3,
    draw: (kit) =>
      kit
        .box([1.4, 0.92, 1.2], COLOR.sandstone, { at: [0, 0.46, 0] })
        .box([1.46, 0.1, 1.26], 0xcfa870, { at: [0, 0.95, 0] })
        .box([0.3, 0.62, 0.03], WOOD, { at: [0.2, 0.31, 0.61] })
        .box([0.18, 0.16, 0.03], COLOR.iron, { at: [-0.35, 0.62, 0.61] }),
  },
  tent: {
    height: 2.5,
    draw: (kit) =>
      kit
        .cone(0.6, 0.94, COLOR.cream, { at: [0, 0.47, 0] }, 8)
        .cylinder(0.015, 0.2, WOOD, { at: [0, 0.94, 0] }, 6)
        .box([0.2, 0.4, 0.03], WOOD, { at: [0, 0.2, 0.47], turn: [-0.45, 0, 0] }),
  },
  ger: {
    height: 2.5,
    draw(kit) {
      const [wall, eaves, crown] = [1.15, 0.6, 0.93]
      kit
        .cylinder(wall, eaves, COLOR.cream, { at: [0, eaves / 2, 0] }, 20)
        .cylinder([0.2, wall + 0.05], crown - eaves, COLOR.paper, { at: [0, (eaves + crown) / 2, 0] }, 20)
        // The wooden ring in the middle of the roof, with the pipe of the stove
        .cylinder(0.2, 0.04, WOOD, { at: [0, crown + 0.01, 0] }, 12)
        .cylinder(0.035, 0.12, COLOR.iron, { at: [0.08, 0.98, 0] }, 8)
      // Ropes around the wall and over the roof
      for (const y of [0.2, 0.42]) kit.cylinder(wall + 0.012, 0.02, WOOD, { at: [0, y, 0] }, 20)
      for (let i = 0; i < 10; i++) {
        const a = ((i + 0.5) / 10) * 2 * PI
        const at = (radius: number, y: number) => new Vector3(radius * Math.sin(a), y, radius * Math.cos(a))
        const edge = at(wall + 0.055, eaves + 0.005)
        rope(kit, at(0.2, crown + 0.005), edge)
        rope(kit, edge, at(wall + 0.012, 0.42))
      }
      return kit
        .box([0.46, 0.56, 0.08], WOOD, { at: [0, 0.28, wall] })
        .box([0.34, 0.48, 0.03], COLOR.terracotta, { at: [0, 0.27, wall + 0.045] })
    },
  },
  'stilt-house': {
    height: 5,
    draw(kit) {
      const floor = 0.36
      for (const x of [-0.5, 0, 0.5])
        for (const z of [-0.42, 0.1, 0.6])
          kit.cylinder(0.025, floor + 0.05, WOOD, { at: [x, floor / 2 - 0.025, z] }, 7)
      kit
        .box([1.16, 0.04, 1.2], COLOR.oak, { at: [0, floor, 0.1] })
        .box([0.92, 0.34, 0.8], 0xc2a26c, { at: [0, floor + 0.19, -0.05] })
        .box([0.2, 0.28, 0.02], COLOR.iron, { at: [0, floor + 0.16, 0.355] })
      // Bamboo canes along the front
      for (const x of [-0.45, -0.34, -0.23, -0.12, 0.12, 0.23, 0.34, 0.45])
        kit.cylinder(0.012, 0.33, COLOR.oak, { at: [x, floor + 0.185, 0.355] }, 6)
      // Straw in three layers, each a small step in from the one below
      for (const [i, half] of [0.6, 0.44, 0.26].entries())
        kit.cylinder(
          [i < 2 ? (half - 0.2) * Math.SQRT2 : 0.03, half * Math.SQRT2],
          0.14,
          i % 2 ? 0xb59a5a : 0xa58a4c,
          { at: [0, 0.73 + i * 0.1, -0.05], turn: [0, PI / 4, 0] },
          4,
        )
      // The ladder leans on the edge of the floor.
      const lean = 0.35
      const step = (up: number) => [0, up, 0.72 + (floor - up) * Math.tan(lean)] as const
      for (const x of [-0.1, 0.1]) {
        const [, y, z] = step(0.2)
        kit.box([0.022, 0.46, 0.022], WOOD, { at: [x, y, z], turn: [-lean, 0, 0] })
      }
      for (const up of [0.06, 0.15, 0.24, 0.33]) kit.box([0.2, 0.018, 0.022], WOOD, { at: step(up) })
      return kit
    },
  },
  canoe: {
    height: 1,
    draw: (kit) =>
      // The bottom lies a little under the water, or in the sand.
      kit
        .add(hull(5.6, 0.86, -0.15), WOOD)
        .add(hull(5.6, 0.86, 0.06, true), 0x8a5a36)
        .box([0.16, 0.04, 0.66], COLOR.oak, { at: [-1.1, 0.36, 0] })
        .box([0.16, 0.04, 0.66], COLOR.oak, { at: [1.1, 0.36, 0] })
        // A paddle across the seat
        .cylinder(0.02, 1.6, COLOR.oak, { at: [0.5, 0.4, 0.1], turn: [0, 0, PI / 2] }, 6)
        .box([0.45, 0.03, 0.17], COLOR.oak, { at: [-0.5, 0.4, 0.1] }),
  },
  boat: {
    height: 4,
    draw(kit) {
      kit
        .box([0.9, 0.12, 0.26], WOOD, { at: [0, 0.08, 0] })
        .box([0.26, 0.05, 0.2], WOOD, { at: [0.53, 0.16, 0], turn: [0, 0, 0.6] })
        .box([0.26, 0.05, 0.2], WOOD, { at: [-0.53, 0.16, 0], turn: [0, 0, -0.6] })
        .cylinder(0.015, 0.84, WOOD, { at: [0, 0.56, 0] }, 6)
      return kit.box([0.5, 0.52, 0.012], COLOR.cream, { at: [0, 0.68, 0.02] })
    },
  },
  palm: {
    height: 7,
    draw: (kit) => fronds(kit.cylinder([0.025, 0.045], 0.86, WOOD, { at: [0, 0.43, 0] }, 7), 0.85),
  },
  tree: {
    height: 7,
    draw: (kit) =>
      kit
        .cylinder([0.035, 0.05], 0.45, WOOD, { at: [0, 0.22, 0] }, 7)
        .ball(0.26, COLOR.leaf, { at: [0, 0.62, 0] })
        .ball(0.2, 0x47713a, { at: [0.12, 0.79, 0.05] }),
  },
  pine: {
    height: 9,
    draw(kit) {
      kit.cylinder(0.03, 0.25, WOOD, { at: [0, 0.12, 0] }, 7)
      for (let i = 0; i < 3; i++)
        kit.cone(0.22 - i * 0.05, 0.38, i % 2 ? COLOR.leaf : 0x47713a, { at: [0, 0.37 + i * 0.22, 0] }, 8)
      return kit
    },
  },
  cactus: {
    height: 3,
    draw(kit) {
      kit
        .cylinder(0.08, 0.94, COLOR.leaf, { at: [0, 0.47, 0] }, 9)
        .ball(0.08, COLOR.leaf, { at: [0, 0.93, 0] })
      for (const s of [-1, 1])
        kit
          .cylinder(0.05, 0.2, COLOR.leaf, { at: [s * 0.14, 0.45 + s * 0.06, 0], turn: [0, 0, PI / 2] }, 8)
          .cylinder(0.05, 0.28, COLOR.leaf, { at: [s * 0.24, 0.57 + s * 0.06, 0] }, 8)
      return kit
    },
  },
  bush: {
    height: 1,
    draw(kit) {
      // Thin branches with a few small leaves, as in a dry place.
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4
        const lean = 0.25 + (i % 3) * 0.25
        const long = 0.95 - (i % 3) * 0.12
        const [dx, dy, dz] = [Math.sin(lean) * Math.cos(a), Math.cos(lean), Math.sin(lean) * Math.sin(a)]
        const turn: [number, number, number] = [Math.atan2(dz, dy), 0, -Math.asin(dx)]
        kit.cylinder(
          [0.008, 0.016],
          long,
          WOOD,
          { at: [(dx * long) / 2, (dy * long) / 2, (dz * long) / 2], turn },
          5,
        )
        for (const at of [0.7, 0.98]) {
          const s = long * at
          kit.ball(0.045, i % 2 ? 0x8a9a5b : 0x74854a, { at: [dx * s, dy * s, dz * s] }, 0)
        }
      }
      return kit
    },
  },
  grass: {
    height: 0.6,
    draw(kit) {
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4
        const [r, lean] = [0.03 + (i % 5) * 0.03, 0.1 + (i % 4) * 0.13]
        kit.add(
          new ConeGeometry(0.025, 0.74 + (i % 4) * 0.1, 3).translate(0, 0.37 + (i % 4) * 0.05, 0),
          i % 3 ? 0x9aa84f : 0xc2b45e,
          {
            at: [r * Math.cos(a), 0, r * Math.sin(a)],
            turn: [lean * Math.sin(a), 0, -lean * Math.cos(a)],
          },
        )
      }
      return kit
    },
  },
  rock: {
    height: 1.5,
    draw: (kit) =>
      kit
        .ball(0.55, COLOR.concrete, { at: [0, 0.35, 0], turn: [0.4, 0.3, 0] })
        .ball(0.35, 0x86867f, { at: [0.5, 0.2, 0.2], turn: [0, 1, 0.5] }),
  },
  mountain: {
    height: 40,
    draw: (kit) =>
      kit
        .cone(1.1, 1, 0x7d7f78, { at: [0, 0.5, 0] }, 7)
        .cone(0.9, 0.7, 0x8b8c84, { at: [0.8, 0.35, 0.2], turn: [0, 0.6, 0] }, 6)
        .cone(0.33, 0.3, COLOR.paper, { at: [0, 0.856, 0] }, 7),
  },
  iceberg: {
    height: 6,
    draw: (kit) =>
      kit
        .cone(0.8, 1, 0xe6f3f7, { at: [0, 0.5, 0], turn: [0, 0.4, 0] }, 5)
        .cone(0.6, 0.6, 0xcfe6ee, { at: [0.6, 0.3, 0.1] }, 5),
  },
  sign: {
    height: 1.5,
    draw: (kit) =>
      kit
        .cylinder(0.03, 0.7, WOOD, { at: [0, 0.35, 0] }, 6)
        .box([0.7, 0.36, 0.05], COLOR.oak, { at: [0, 0.8, 0] })
        .box([0.5, 0.03, 0.01], COLOR.paper, { at: [0, 0.86, 0.03] })
        .box([0.4, 0.03, 0.01], COLOR.paper, { at: [-0.05, 0.76, 0.03] }),
  },
} satisfies Record<string, Form>

export const SITE_FORM_IDS: readonly string[] = Object.keys(FORMS)

/** For a form that is not built yet. */
const COVERED: Form = {
  height: 2,
  draw: (kit) =>
    kit
      .box([0.6, 0.7, 0.6], COLOR.cream, { at: [0, 0.35, 0] })
      .cone(0.48, 0.3, COLOR.cream, { at: [0, 0.85, 0] }, 4),
}

const find = (form: string): Form =>
  Object.hasOwn(FORMS, form) ? FORMS[form as keyof typeof FORMS] : COVERED

export const usualHeight = (form: string): number => find(form).height

/** In meters. Anything taller would not fit into the view, so it is drawn this tall. */
export const TALLEST = 45

/** How far from the middle of the view a thing stands, in meters. Large ones never block it. */
export const clearOf = (z: number, height: number): number => Math.max(z, height * 1.5 - 4)

export function buildSiteForm(form: string, height = usualHeight(form)): Group {
  const object = find(form).draw(new Kit()).build()
  object.scale.setScalar(height)
  return object
}
