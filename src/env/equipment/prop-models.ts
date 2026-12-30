import { Group, Object3D } from 'three'
import type { World } from '../interaction/world'
import { chamferBox, COLOR, Kit, type Finish, type Vec3 } from '../look'
import type { BoardModel } from './board-models'
import { plate } from './plate'
import { isPropThing, ON_PLACE, type PlaceOf, type PropGroup, type ThingOf } from './props'
import { nameFor, sign, SIGN_DEPTH } from './sign'
import { writing } from './writing'

// Puts the small models of the work table together: a thing with its words on a plate, and a place with its sign.

type Turn = { turn?: Vec3; finish?: Finish }

/** Draws in centimeters, with y as the height of the lower side, which keeps the models short to write. */
export class Pen {
  readonly kit = new Kit()
  box(w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0, more: Turn = {}): this {
    this.kit.add(chamferBox(w / 100, h / 100, d / 100, 0.0025), color, {
      at: [x / 100, (y + h / 2) / 100, z / 100],
      ...more,
    })
    return this
  }
  /** A post, a wheel or a cone, when `r` holds the upper and lower radius. */
  post(r: number | [number, number], h: number, color: number, x = 0, y = 0, z = 0, more: Turn = {}): this {
    const radius = typeof r === 'number' ? r / 100 : ([r[0] / 100, r[1] / 100] as const)
    const at: Vec3 = [x / 100, (y + h / 2) / 100, z / 100]
    this.kit.cylinder(radius, h / 100, color, { at, ...more }, 12)
    return this
  }
  /** `y` is its middle. */
  ball(r: number, color: number, x = 0, y = 0, z = 0, more: Turn = {}): this {
    this.kit.ball(r / 100, color, { at: [x / 100, y / 100, z / 100], ...more })
    return this
  }
  /** `y` is its middle. */
  ring(r: number, thick: number, color: number, x = 0, y = 0, z = 0, more: Turn = {}): this {
    this.kit.ring(r / 100, thick / 100, color, { at: [x / 100, y / 100, z / 100], ...more })
    return this
  }
  rope(r: number, color: number, ...points: [number, number, number][]): this {
    this.kit.tube(
      points.map(([x, y, z]) => [x / 100, y / 100, z / 100] as const),
      r / 100,
      color,
    )
    return this
  }
  /** A person as tall as `h`. */
  person(color: number, skin: number, x: number, y: number, z: number, h = 6): this {
    return this.post([h * 0.11, h * 0.17], h * 0.72, color, x, y, z).ball(
      h * 0.14,
      skin,
      x,
      y + h * 0.86,
      z,
    )
  }
  tree(r: number, h: number, color: number, x: number, y: number, z: number): this {
    return this.post(r * 0.18, h, COLOR.walnut, x, y, z).ball(r, color, x, y + h + r * 0.5, z)
  }
}

/** What stands on the plate has its middle at 0 and is up to 16 cm wide, 6 deep and 9 high. */
type Thing = (pen: Pen) => unknown
/** Up to 54 cm wide. The floor is at 0, and the scene goes from z = -8 to z = 6. `values` come from the lab. */
interface Place {
  ground: number
  draw: (pen: Pen, values: Record<string, number>) => unknown
  /** How high above the ground the things lie. */
  height?: (values: Record<string, number>) => number
}
export type Drawings<G extends PropGroup> = {
  things: Record<ThingOf<G>, Thing>
  places: Record<PlaceOf<G>, Place>
}

const THING = { width: 0.185, depth: 0.15, height: 0.008 }
/** The part of it with the words. */
const PLATE = 0.082
/** Smaller than a chart, so that more of the table is left for the things. */
const BASE = { width: 0.43, depth: 0.31, height: 0.014 }
/** The scenes are drawn for a base of 56 cm. */
const SCENE = 0.77
/** The middle of the scene, and of what is brought to it. */
const BACK = -0.093
const FRONT = 0.072

/** Box “Pumps, 60 pounds each” says what stands in the quotation marks, because the box can be seen. */
function wordsFor(world: World, id: string): string {
  const name = nameFor(world, id)
  return /^[^“”]{1,30}“([^“”]+)”$/u.exec(name)?.[1] ?? name
}

function thing(world: World, id: string, draw: Thing): BoardModel {
  const { width, depth, height } = THING
  const pen = new Pen()
  draw(pen)
  const model = pen.kit.build()
  model.position.set(0, height, -depth / 2 + 0.034)
  const board = new Kit().box([width, height, depth], COLOR.oak, { at: [0, height / 2, 0] }).build()
  const face = plate(width - 0.008, PLATE - 0.008, 460, (context, scale) =>
    writing(context, wordsFor(world, id), [width - 0.018, PLATE - 0.014], scale, 0.026),
  )
  face.position.set(0, height + 0.0008, depth / 2 - PLATE / 2)
  return { object: new Group().add(board, model, face), update() {} }
}

function place(world: World, id: string, { ground, draw, height }: Place): BoardModel {
  const { values = {} } = world.thing(id)
  const slots = Array.from({ length: ON_PLACE }, () => new Object3D())
  const pen = new Pen()
  draw(pen, values)
  const scene = pen.kit.build()
  scene.position.set(0, BASE.height, BACK)
  scene.scale.setScalar(SCENE)
  const base = new Kit()
    .box([BASE.width, BASE.height - 0.002, BASE.depth], COLOR.walnut, {
      at: [0, BASE.height / 2 - 0.001, 0],
    })
    .box([BASE.width - 0.016, 0.004, BASE.depth - 0.016], ground, { at: [0, BASE.height - 0.002, 0] })
    .build()
  const board = sign(wordsFor(world, id), BASE.width, 0)
  // The scene is high, so its sign is at the front.
  board.position.z = BASE.depth / 2 + SIGN_DEPTH / 2 + 0.012
  const floor = BASE.height + ((height?.(values) ?? 0) / 100) * SCENE
  let seen: string | undefined
  return {
    object: new Group().add(base, scene, board, ...slots),
    slots,
    update() {
      const on = world.things.flatMap(({ id: one }) => {
        const at = world.placeOf(one)
        return at.at === 'on' && at.id === id ? [at.slot] : []
      })
      const now = on.join()
      if (now === seen) return
      seen = now
      const scale = Math.min(1, 2.2 / Math.max(1, on.length))
      for (const [i, slot] of on.entries()) {
        slots[slot]!.position.set(
          ((i + 0.5) / on.length - 0.5) * (BASE.width - 0.02),
          floor + 0.001,
          FRONT + (floor > 0.03 ? -0.04 : 0),
        )
        slots[slot]!.scale.setScalar(scale)
      }
    },
  }
}

export const build =
  <G extends PropGroup>({ things, places }: Drawings<G>) =>
  (world: World, id: string, equipment: string): BoardModel =>
    isPropThing(equipment)
      ? thing(world, id, (things as Record<string, Thing>)[equipment]!)
      : place(world, id, (places as Record<string, Place>)[equipment]!)
