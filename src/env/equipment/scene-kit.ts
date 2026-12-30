import { BoxGeometry, Group, Mesh, Object3D } from 'three'
import type { Thing, World } from '../interaction/world'
import { COLOR, HAIR, Kit, SKIN, type Vec3 } from '../look'
import type { BoardModel } from './board-models'
import { nameFor, sign, SIGN_DEPTH } from './sign'

// What all small scenes on the work table are made with.

const { PI, cos, sin } = Math
/** The scene stands at the back, and what is brought to it lies in front. */
export const BASE = { width: 0.56, depth: 0.36, height: 0.014 }
export const FLOOR = BASE.height
/** The middle of the part with the scene, and of the part in front of it. */
export const BACK = -0.085
export const FRONT = 0.07

export function base(ground: number): Kit {
  return new Kit()
    .box([BASE.width, BASE.height - 0.002, BASE.depth], COLOR.walnut, {
      at: [0, BASE.height / 2 - 0.001, 0],
    })
    .box([BASE.width - 0.016, 0.004, BASE.depth - 0.016], ground, { at: [0, FLOOR - 0.002, 0] })
}

export const columns = (kit: Kit, count: number, wide: number, height: number, z: number, y = FLOOR) => {
  for (let i = 0; i < count; i++)
    kit.cylinder(0.006, height, COLOR.paper, { at: [(i / (count - 1) - 0.5) * wide, y + height / 2, z] }, 8)
  return kit
}
export function dome(kit: Kit, radius: number, color: number, y: number) {
  const outline = Array.from({ length: 7 }, (_, i) => {
    const angle = (i / 6) * (PI / 2)
    return [Math.max(0.0005, cos(angle) * radius), sin(angle) * radius * 1.1] as const
  })
  return kit.spin(outline, color, { at: [0, y, BACK] }, 14)
}
export function flag(kit: Kit, x: number, y: number, height: number, color: number) {
  return kit
    .cylinder(0.0025, height, COLOR.steel, { at: [x, y + height / 2, BACK] }, 6)
    .box([0.04, 0.024, 0.003], color, { at: [x + 0.021, y + height - 0.013, BACK] })
}
export const STAIR = { width: 0.25, depth: 0.2 }
export const stairHeight = (step = 1) => 0.03 * Math.min(4, Math.max(1, Math.round(step)))
/** The same scatter every time. */
export const spots = (count: number, seed: number) =>
  Array.from({ length: count }, (_, i) => {
    const a = Math.abs(sin((i + 1) * 12.9898 + seed) * 43758.5453) % 1
    const b = Math.abs(sin((i + 1) * 78.233 + seed) * 12543.123) % 1
    return [(a - 0.5) * 0.48, BACK + (b - 0.5) * 0.13] as const
  })

const PAPER = ['card', 'letter', 'word-card', 'thing-photo', 'thing-poster', 'thing-recorder']
const isPaper = (equipment = '') => PAPER.includes(equipment)

/** A small person, never a likeness of a real one. `at` is where the feet are. */
export function figure(kit: Kit, [x, y, z]: Vec3, shirt: number, look = 0, size = 1): Kit {
  const s = size * 0.075
  return kit
    .cylinder([0.13 * s, 0.17 * s], 0.42 * s, COLOR.denim, { at: [x, y + 0.21 * s, z] }, 8)
    .cylinder([0.14 * s, 0.22 * s], 0.4 * s, shirt, { at: [x, y + 0.55 * s, z] }, 8)
    .ball(0.19 * s, SKIN[look % SKIN.length]!, { at: [x, y + 0.9 * s, z] }, 2)
    .spin(
      [
        [0.21 * s, 0],
        [0.17 * s, 0.12 * s],
        [0.001, 0.2 * s],
      ],
      HAIR[look % HAIR.length]!,
      { at: [x, y + 0.92 * s, z - 0.02 * s] },
      10,
    )
}

/** A ship or a boat, seen from the side it points to. */
export function hull(kit: Kit, long: number, wide: number, color: number, y = 0): Kit {
  return kit
    .box([long, 0.022, wide], color, { at: [0, y + 0.012, 0] })
    .cone(wide * 0.62, 0.035, color, { at: [long / 2 + 0.01, y + 0.012, 0], turn: [PI / 4, 0, -PI / 2] }, 4)
}

/** A part of a scene that moves when something right is put there. `act` gets 0 for before and 1 for after. */
export function moving(kit: Kit, act: (part: Object3D, t: number) => void): Object3D {
  const part = kit.build()
  part.userData.act = (t: number) => act(part, t)
  act(part, 0)
  // Its outline would grow with it.
  part.traverse(({ userData }) => (userData.resizes = true))
  return part
}
/** For scenes in which nothing moves: a small lamp that lights up. */
const lantern = (): Object3D =>
  new Group().add(
    new Kit()
      .cylinder(0.003, 0.05, COLOR.iron, { at: [-0.255, FLOOR + 0.025, BACK - 0.07] }, 6)
      .box([0.014, 0.018, 0.014], COLOR.iron, { at: [-0.255, FLOOR + 0.058, BACK - 0.07] })
      .build(),
    moving(new Kit().ball(0.014, COLOR.lamplight, { finish: 'glow' }, 2), (part, t) => {
      part.position.set(-0.255, FLOOR + 0.06, BACK - 0.066)
      part.scale.setScalar(Math.max(0.001, t))
    }),
  )

/**
 * The highlight goes around the base and the sign. Around the parts it would hide a leaning sheet of paper.
 */
export function outlineBase(drawn: Object3D, { width, height, depth } = BASE) {
  const meshes: Mesh[] = []
  drawn.traverse((node) => {
    if (node instanceof Mesh) meshes.push(node)
  })
  for (const mesh of meshes) mesh.userData.resizes = true
  const [first] = meshes
  if (!first) return
  first.userData.resizes = false
  first.userData.rim = new BoxGeometry(width, height, depth).translate(0, height / 2, 0)
}

/** Where a thing stands on a scene that keeps a place for it, such as a town on a map. */
export type Spot = (thing: Thing) => readonly [x: number, z: number] | undefined
export type Draw = (values: Record<string, number>) => Object3D

export function scene(world: World, id: string, draw: Draw, spotFor?: Spot): BoardModel {
  const { values = {}, equipment = '', holds } = world.thing(id)
  const slots = Array.from({ length: holds?.capacity ?? 0 }, () => new Object3D())
  const isStair = equipment === 'scene-stair'
  const { width, depth } = isStair ? STAIR : BASE
  const [floor, front] = isStair ? [stairHeight(values.step), -0.012] : [FLOOR, FRONT]
  // A place such as Old chest “From that time” shows only what it stands for.
  const name = nameFor(world, id)
  const board = sign(/“([^“”]+)”$/u.exec(name)?.[1] ?? name, width, 0)
  // The scene is high, so its sign is at the front.
  board.position.z = depth / 2 + SIGN_DEPTH / 2 + 0.012
  const drawn = draw(values)
  if (!isStair && !spotFor) outlineBase(drawn)
  const object = new Group().add(drawn, board, ...slots)
  // Bare land leaves room at the back for what stands on it.
  const isLand = equipment.startsWith('land-')
  const acts: ((t: number) => void)[] = []
  const collect = () => object.traverse(({ userData }) => userData.act && acts.push(userData.act))
  collect()
  if (!acts.length && !isStair && !isLand && !spotFor) {
    const lamp = lantern()
    lamp.traverse(({ userData }) => (userData.resizes = true))
    object.add(lamp)
    collect()
  }
  let [goal, now] = [0, 0]
  let seen: string | undefined
  return {
    object,
    slots,
    update({ delta, reducedMotion }) {
      const on = world.things.flatMap((thing) => {
        const at = world.placeOf(thing.id)
        return at.at === 'on' && at.id === id
          ? [
              {
                slot: at.slot,
                spot: spotFor?.(thing),
                paper: isPaper(thing.equipment),
                plant: thing.equipment?.startsWith('plant-') ?? false,
                right: world.belongs(thing.id, id),
              },
            ]
          : []
      })
      if (now !== goal) {
        now = reducedMotion
          ? goal
          : goal > now
            ? Math.min(1, now + delta / 1.2)
            : Math.max(0, now - delta / 0.4)
        // Slow at the start and at the end
        for (const act of acts) act(now * now * (3 - 2 * now))
      }
      const state = JSON.stringify(on)
      if (state === seen) return
      seen = state
      goal = on.some(({ right }) => right) ? 1 : 0
      // A plant in the wrong place falls over, other things lean, and a card lies askew. On a map the place itself tells it.
      for (const { slot, spot, paper, plant, right } of on) {
        const isWrong = right === false && !spot
        slots[slot]!.rotation.set(
          0,
          isWrong && paper ? 0.3 : 0,
          isWrong && !paper ? (plant ? 1.2 : 0.45) : 0,
        )
      }
      for (const { slot, spot } of on) if (spot) slots[slot]!.position.set(spot[0], floor, spot[1])
      const free = on.filter(({ spot }) => !spot)
      const [plants, papers] = [
        free.filter(({ paper }) => isLand && !paper),
        free.filter(({ paper }) => !isLand || paper),
      ]
      for (const [i, { slot }] of plants.entries())
        slots[slot]!.position.set(
          ((i + 0.5) / plants.length - 0.5) * (width - 0.1),
          floor,
          isStair ? 0 : BACK,
        )
      // Cards and things are up to 1.3 times as large as the scene, and the sign must not hide their last line.
      const scale = Math.min(isStair ? 1 : 0.88, (isStair ? 1 : 2.2) / Math.max(1, papers.length))
      for (const [i, { slot }] of papers.entries()) {
        slots[slot]!.position.set(((i + 0.5) / papers.length - 0.5) * (width - 0.02), floor + 0.001, front)
        slots[slot]!.scale.setScalar(scale)
      }
    },
  }
}
