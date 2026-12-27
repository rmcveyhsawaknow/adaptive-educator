import { Box3, Group, Object3D, Scene, Vector3 } from 'three'
import type { World } from '../interaction/world'
import { COLOR, contactShadows, Kit, type Vec3 } from '../look'
import { table } from '../rooms/furniture'
import { pack } from './shop'
import { lengthOf, stripsOn, WORK_TABLE } from './tabletop'
import { drawSized, isSized, TABLE, TABLETOP_MODELS, widthOf } from './tabletop-models'

interface Setup {
  objects: Record<string, Object3D>
  views: Record<string, { eye: Vector3; target: Vector3 }>
  slots?: Record<string, Object3D[]>
}

/**
 * Puts a table with a lab's materials into a room, when the room's world has one. It stands in the open floor
 * and only shows while the learner is at it. Call the returned function for each frame.
 */
export function addWorkTable(scene: Scene, world: World, setup: Setup, [x, y, z]: Vec3): () => void {
  if (!world.stations.some(({ id }) => id === WORK_TABLE)) return () => {}
  const top = y + TABLE.height
  const kit = new Kit()
  table(kit, [0, 0, 0], [TABLE.width, TABLE.height, TABLE.depth], COLOR.oak, COLOR.walnut)
  const furniture = new Group().add(
    kit.build(),
    contactShadows([{ at: [0, 0.01, 0], size: [TABLE.width + 0.1, TABLE.depth + 0.1] }]),
  )
  furniture.position.set(x, y, z)
  scene.add(furniture)
  setup.views[WORK_TABLE] = {
    eye: new Vector3(x, top + 1.05, z + 1),
    target: new Vector3(x, top, z - 0.06),
  }
  setup.slots ??= {}

  const colors = [
    ...new Set(world.things.filter(({ equipment }) => isSized(equipment)).map((t) => t.material)),
  ]
  const items = world.things
    .filter(({ station }) => station === WORK_TABLE)
    .map(({ id, equipment, material }) => {
      const object = isSized(equipment)
        ? drawSized(new Kit(), equipment, lengthOf(world, id), colors.indexOf(material)).build()
        : TABLETOP_MODELS.build(equipment)
      const box = new Box3().setFromObject(object)
      return { id, equipment, object, box }
    })
  // When there is too much for the table, everything becomes a little smaller.
  let scale = 1
  const arrange = () =>
    pack(
      items.map(({ box: { min, max } }) => ({ w: (max.x - min.x) * scale, h: (max.z - min.z) * scale })),
      TABLE.width - 0.2,
      TABLE.depth - 0.1,
    )
  let places = arrange()
  while (places.includes(null) && scale > 0.4) {
    scale -= 0.1
    places = arrange()
  }
  const holders = items.map(({ id, equipment, object }, i) => {
    const place = places[i] ?? { x: 0, y: 0 }
    object.scale.setScalar(scale)
    object.position.set(x + place.x, top + 0.001, z + place.y)
    object.traverse((part) => (part.castShadow = false))
    const holder = new Group().add(object)
    scene.add(holder)
    setup.objects[id] = object
    const slots = slotsFor(equipment)
    if (slots.length) {
      object.add(...slots)
      setup.slots![id] = slots
    }
    return { id, holder }
  })
  const holding = items.flatMap(({ id, equipment }) =>
    equipment === 'fraction-strip' || equipment === 'paper-card' ? [{ id, equipment }] : [],
  )

  return () => {
    const here = world.station === WORK_TABLE
    furniture.visible = here
    for (const { id, holder } of holders) holder.visible = here || world.placeOf(id).at === 'hand'
    // Strips lie end to end, however long each one is.
    for (const { id, equipment } of holding) {
      let from = -widthOf(equipment, lengthOf(world, id)) / 2
      for (const { slot, length } of stripsOn(world, id)) {
        const width = widthOf(equipment, length)
        setup.slots![id][slot].position.x = from + width / 2
        from += width
      }
    }
  }
}

function slotsFor(equipment = ''): Object3D[] {
  const grid = (columns: number, rows: number, width: number, depth: number, height: number) =>
    Array.from({ length: columns * rows }, (_, i) => {
      const slot = new Object3D()
      slot.position.set(
        (((i % columns) + 0.5) / columns - 0.5) * width,
        height,
        ((Math.floor(i / columns) + 0.5) / rows - 0.5) * depth,
      )
      return slot
    })
  switch (equipment) {
    case 'fraction-strip':
      return grid(24, 1, 0, 0, 0.013)
    case 'paper-card': {
      const slots = grid(8, 1, 0, 0, 0.007)
      for (const slot of slots) slot.position.z = 0.08
      return slots
    }
    case 'tray':
      return grid(6, 4, 0.33, 0.21, 0.011)
    case 'chart':
      return grid(3, 4, 0.66, 0.34, 0.007)
    default:
      return []
  }
}
