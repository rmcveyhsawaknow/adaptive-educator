import { Object3D } from 'three'
import { boardLength, sidesOf } from '../equipment/shop-work'
import type { World } from '../interaction/world'
import { COLOR, Kit } from '../look'

// Shows what work has changed: how long a board is, its pencil line, the rust on plates and the bead.

/** The model of a board is 24 inches long, and a real inch is 0.0254 meters. */
const BOARD = { inches: 24, meters: 0.6, thickness: 0.02 }
const METERS_PER_INCH = BOARD.meters / BOARD.inches
const PLATE_WIDTH = 0.4
/** A little wider than in real life, so that a thin bead can be told from a wide one. */
const BEAD_SCALE = 1.6 * 0.0254

function beadModel(): Object3D {
  const kit = new Kit()
  const count = 22
  for (let i = 0; i < count; i++)
    kit.ball(0.5, COLOR.iron, { at: [(i + 0.5) * 0.9, 0, 0], finish: 'metal' }, 1)
  // From 0 to 1 along the joint, and 1 wide
  const bead = kit.build()
  bead.scale.set(1 / (count * 0.9), 0.006, 1)
  return new Object3D().add(bead)
}

function rustModel(): Object3D {
  const kit = new Kit()
  for (const [x, width] of [
    [-0.15, 0.07],
    [-0.04, 0.05],
    [0.05, 0.08],
    [0.15, 0.06],
  ])
    for (const z of [-0.012, 0.014])
      kit.box([width, 0.001, 0.014], COLOR.terracotta, { at: [x + z, 0.0125, z] })
  return kit.build()
}

export interface WorkView {
  /** Call it for each new tool, before it is set out. */
  shape(id: string, object: Object3D): void
  /** Marks the places on each box base. Call it once everything is built, with the places on the machines. */
  slots(objects: Record<string, Object3D>, fixed: Record<string, Object3D[]>): Record<string, Object3D[]>
  /** `welding` is the plate being welded, and how far along it the gun is, from 0 to 1. */
  update(welding: { id: string; done: number } | null): void
}

export function viewWork(world: World): WorkView {
  const boards: { id: string; wood: Object3D; line: Object3D }[] = []
  const plates: { id: string; rust: Object3D; bead: Object3D }[] = []
  const jaws: Object3D[] = []
  const bases: { id: string; places: Object3D[] }[] = []

  const measure = (id: string, wood: Object3D, line: Object3D) => {
    const length = boardLength(world, id)
    wood.scale.x = length / BOARD.inches
    line.visible = world.value(id, 'marked') === true
    line.position.x = (Number(world.value(id, 'marked-at') ?? 0) / length - 0.5) * BOARD.meters
  }

  return {
    shape(id, object) {
      const { equipment } = world.thing(id)
      if (equipment === 'pine-board') {
        const line = new Kit().box([0.004, 0.001, 0.14], COLOR.iron, { at: [0, 0.0212, 0] }).build()
        // The interaction sets the scale of the object itself, so what changes is one level further in.
        const wood = new Object3D().add(...object.children, line)
        object.add(wood)
        boards.push({ id, wood, line })
        measure(id, wood, line)
      } else if (equipment === 'steel-plate') {
        const [rust, bead] = [rustModel(), beadModel()]
        bead.position.set(-PLATE_WIDTH / 2, 0.012, 0)
        bead.scale.set(PLATE_WIDTH, 1, 0.01)
        bead.visible = false
        for (const part of [rust, bead]) part.traverse((mesh) => (mesh.userData.resizes = true))
        object.add(rust, bead)
        plates.push({ id, rust, bead })
      }
    },
    slots(objects, fixed) {
      const found = { ...fixed }
      jaws.push(...world.things.flatMap(({ id, equipment }) => (equipment === 'vise' && found[id]) || []))
      for (const { id, equipment } of world.things) {
        if (equipment !== 'box-base' || !objects[id]) continue
        const places = Array.from({ length: 4 }, () => new Object3D())
        objects[id].add(...places)
        found[id] = places
        bases.push({ id, places })
      }
      return found
    },
    update(welding) {
      for (const { id, wood, line } of boards) measure(id, wood, line)
      for (const { id } of boards) {
        const place = world.placeOf(id)
        // The jaws hold the left end, which stays there when the rest is sawn off.
        if (place.at === 'on' && world.thing(place.id).equipment === 'vise')
          for (const jaw of jaws) jaw.position.x = (boardLength(world, id) * METERS_PER_INCH) / 2 - 0.1
      }
      for (const { id, places } of bases) {
        // The two longest are the front and the back, and the others go between them.
        const sides = sidesOf(world, id)
        const meters = sides.map((side) => boardLength(world, side) * METERS_PER_INCH)
        const [front = 0, , side = 0.15] = meters
        const depth = side + BOARD.thickness
        sides.forEach((board, i) => {
          const place = world.placeOf(board)
          if (place.at !== 'on') return
          const slot = places[place.slot]
          const sign = i % 2 ? -1 : 1
          // Standing on its long edge
          if (i < 2) slot.position.set(0, 0.082, (sign * depth) / 2 - BOARD.thickness / 2)
          else slot.position.set((sign * (front - BOARD.thickness)) / 2 - BOARD.thickness / 2, 0.082, 0)
          slot.rotation.set(Math.PI / 2, 0, i < 2 ? 0 : -Math.PI / 2)
        })
      }
      for (const { id, rust, bead } of plates) {
        rust.visible = world.value(id, 'clean') !== true
        bead.visible = world.value(id, 'welded') === true
        const done = welding?.id === id ? Math.max(0.02, welding.done) : 1
        bead.scale.set(PLATE_WIDTH * done, 1, Number(world.value(id, 'bead-width') ?? 0.25) * BEAD_SCALE)
      }
    },
  }
}
