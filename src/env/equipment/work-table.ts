import { Box3, Group, Object3D, Scene, Vector3 } from 'three'
import { keepWithoutRoom } from '../interaction/backdrop'
import type { World } from '../interaction/world'
import { COLOR, contactShadows, Kit, type Vec3 } from '../look'
import { table } from '../rooms/furniture'
import { isMuseumPiece } from './museum-table'
import { isTown } from './town'
import { isArranged, isLarge } from './arranging'
import { buildBoard, buildMath, isBoard, type Frame } from './board-models'
import { isMath, MAT } from './math-table'
import { buildPaper, CARD_SCALE, isPaper, layCards, ON_CHART } from './paper-models'
import { pack } from './shop'
import { WORK_TABLE } from './order'
import { lengthOf, stripsOn } from './tabletop'
import { drawSized, isSized, TABLE, TABLETOP_MODELS, widthOf } from './tabletop-models'

export { loadBoards } from './board-models'

interface Setup {
  objects: Record<string, Object3D>
  views: Record<string, { eye: Vector3; target: Vector3 }>
  slots?: Record<string, Object3D[]>
  steady?: readonly string[]
  settle?: Record<string, (piece: string, at: Vector3) => [property: string, value: number][]>
}

/**
 * Puts a table with a lab's materials into a room, when the room's world has one. It stands in the open floor
 * and only shows while the learner is at it. Call the returned function for each frame.
 */
export function addWorkTable(
  scene: Scene,
  world: World,
  setup: Setup,
  [x, y, z]: Vec3,
): (frame: Frame) => void {
  if (!world.stations.some(({ id }) => id === WORK_TABLE)) return () => {}
  const top = y + TABLE.height
  const kit = new Kit()
  table(kit, [0, 0, 0], [TABLE.width, TABLE.height, TABLE.depth], COLOR.oak, COLOR.walnut)
  const furniture = keepWithoutRoom(new Group()).add(
    kit.build(),
    contactShadows([{ at: [0, 0.01, 0], size: [TABLE.width + 0.1, TABLE.depth + 0.1] }]),
  )
  furniture.position.set(x, y, z)
  scene.add(furniture)
  setup.views[WORK_TABLE] = {
    eye: new Vector3(x, top + 1.25, z + 0.7),
    target: new Vector3(x, top, z - 0.01),
  }
  setup.slots ??= {}
  setup.settle ??= {}
  setup.steady = [...(setup.steady ?? []), WORK_TABLE]

  const colors = [
    ...new Set(world.things.filter(({ equipment }) => isSized(equipment)).map((t) => t.material)),
  ]
  const items = world.things
    .filter(({ station }) => station === WORK_TABLE)
    .map(({ id, equipment, material, values }) => {
      const board = isBoard(equipment) ? buildBoard(world, id, equipment!) : undefined
      const { object, follow } = board
        ? { object: board.object, follow: undefined }
        : equipment !== undefined && isMath(equipment)
          ? buildMath(equipment, values)
          : {
              object: isSized(equipment)
                ? drawSized(new Kit(), equipment, lengthOf(world, id), colors.indexOf(material)).build()
                : isPaper(equipment)
                  ? buildPaper(world, id, equipment!)
                  : TABLETOP_MODELS.build(equipment),
            }
      const box = new Box3().setFromObject(object)
      // Shown once the learner marks the card
      const mark =
        equipment === 'card'
          ? new Kit().box([0.185, 0.002, 0.012], COLOR.brass, { at: [0, 0.0092, 0.053] }).build()
          : undefined
      if (mark) object.add(mark)
      follow?.((property) => (property === 'fold' ? 100 : 0))
      // A net is laid out with room to unfold, and goes on a mat as the closed solid.
      const closed = follow ? new Box3().setFromObject(object) : box
      const math = follow !== undefined || isMath(equipment)
      // Read or looked at by the learner before it is put somewhere
      const isRead = isLarge({ equipment, values })
      return { id, equipment, isRead, object, box, closed, math, follow, board, mark, seen: '' }
    })
  // When there is too much for the table, everything becomes a little smaller.
  let scale = 1
  /** Cards and the things for scenes are larger than the rest, as far as there is room. */
  let extra = CARD_SCALE
  const sizeOf = ({ isRead }: { isRead: boolean }) => (isRead ? Math.min(1, scale * extra) : scale)
  const arrange = () =>
    pack(
      items.map(({ isRead, box: { min, max } }) => ({
        w: (max.x - min.x) * sizeOf({ isRead }),
        h: (max.z - min.z) * sizeOf({ isRead }),
      })),
      TABLE.width - 0.2,
      TABLE.depth - 0.1,
    )
  let places = arrange()
  while (places.includes(null) && scale > 0.2) {
    if (extra > 1.05) extra -= 0.1
    else [scale, extra] = [scale - 0.05, CARD_SCALE]
    places = arrange()
  }
  const holders = items.map(({ id, equipment, isRead, object, box, board }, i) => {
    const place = places[i] ?? { x: 0, y: 0 }
    object.scale.setScalar(sizeOf({ isRead }))
    board?.fit?.(sizeOf({ isRead: true }) / scale)
    // A sign stands behind its chart, so the middle is not where the model begins.
    const middle = box.getCenter(new Vector3()).multiplyScalar(object.scale.x)
    object.position.set(x + place.x - middle.x, top + 0.001, z + place.y - middle.z)
    object.traverse((part) => (part.castShadow = false))
    const holder = new Group().add(object)
    scene.add(holder)
    setup.objects[id] = object
    const slots = slotsFor(equipment)
    if (slots.length) {
      object.add(...slots)
      setup.slots![id] = slots
    }
    if (board?.slots) setup.slots![id] = board.slots
    if (board?.settle)
      setup.settle![id] = (piece, at) => board.settle!(piece, object.worldToLocal(at.clone()))
    return { id, holder }
  })
  const holding = items.flatMap(({ id, equipment }) =>
    equipment === 'fraction-strip' || equipment === 'paper-card' ? [{ id, equipment }] : [],
  )

  // Blocks and money come in many sizes, so they are laid side by side. A tray of counters keeps its rows.
  const pieces = items.some(
    ({ equipment, math }) =>
      (math && equipment !== 'mat') ||
      isArranged(equipment) ||
      isMuseumPiece(equipment) ||
      isTown(equipment),
  )
  const mats = items
    .filter(({ equipment }) => equipment === 'mat' || (pieces && equipment === 'tray'))
    .map(({ id, equipment }) => ({
      id,
      seen: '',
      ...(equipment === 'mat'
        ? { width: MAT.width - 0.04, depth: MAT.depth - 0.04, floor: 0.007 }
        : { width: 0.35, depth: 0.23, floor: 0.011 }),
    }))
  const layMat = (mat: (typeof mats)[number]) => {
    const on = items.flatMap(({ id, closed }) => {
      const place = world.placeOf(id)
      if (place.at !== 'on' || place.id !== mat.id) return []
      const [size, middle] = [closed.getSize(new Vector3()), closed.getCenter(new Vector3())]
      return [{ id, slot: place.slot, w: size.x, h: size.z, high: size.y, middle }]
    })
    const seen = on.map(({ id, slot }) => `${id}:${slot}`).join()
    if (seen === mat.seen) return
    mat.seen = seen
    // What does not fit any more goes on top of the others.
    for (let left = on, floor = mat.floor; left.length;) {
      const places = pack(left, mat.width, mat.depth, 0.008)
      if (!places.some(Boolean)) places[0] = { x: 0, y: 0 }
      for (const [i, { slot, middle }] of left.entries()) {
        const place = places[i]
        if (place) setup.slots![mat.id][slot].position.set(place.x - middle.x, floor, place.y - middle.z)
      }
      floor += Math.max(...left.map(({ high }, i) => (places[i] ? high : 0)))
      left = left.filter((_, i) => !places[i])
    }
  }

  const charts = items.filter(({ equipment }) => equipment === 'chart').map(({ id }) => ({ id, seen: '' }))
  const layChart = (chart: (typeof charts)[number]) => {
    const taken = items
      .flatMap(({ id }) => {
        const place = world.placeOf(id)
        return place.at === 'on' && place.id === chart.id ? [place.slot] : []
      })
      .sort((a, b) => a - b)
    if (taken.join() === chart.seen) return
    chart.seen = taken.join()
    layCards(setup.slots![chart.id]!, taken)
  }

  return (frame) => {
    for (const item of items) {
      item.board?.update(frame)
      if (item.mark) item.mark.visible = world.value(item.id, 'marked') === true
      if (!item.follow) continue
      const { controls = [] } = world.thing(item.id)
      const seen = controls.map(({ property }) => world.value(item.id, property)).join()
      if (seen === item.seen) continue
      item.seen = seen
      item.follow((property) => Number(world.value(item.id, property) ?? 0))
    }
    mats.forEach(layMat)
    charts.forEach(layChart)
    const here = world.station === WORK_TABLE
    furniture.visible = here
    for (const { id, holder } of holders) holder.visible = here || world.stationOf(id) === null // in the hand, or on what is in the hand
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
    case 'mat':
      return grid(6, 4, MAT.width, MAT.depth, 0.007)
    case 'tray':
      return grid(6, 4, 0.33, 0.21, 0.011)
    case 'chart':
      return Array.from({ length: ON_CHART }, () => new Object3D())
    default:
      return []
  }
}
