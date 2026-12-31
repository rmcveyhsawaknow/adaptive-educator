import {
  Box3,
  Group,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  Vector3,
} from 'three'
import { insteadOfRoom } from '../interaction/backdrop'
import type { World } from '../interaction/world'
import { COLOR, contactShadows, Kit, lightRoom, SIZE, type Vec3 } from '../look'
import type { ModelSet } from './models'
import { isOpenFloor, STUDY_STAND, WORK_TABLE } from './order'

// One long room of bays, such as the workshop or the science lab. Each bay is 6 meters wide and draws itself
// around its own middle, so bays can be added or moved.

const BAY_WIDTH = 6
/** Where the back wall is. */
export const WALL = -2.6
/** From the middle of its bay. It stands in the open floor, behind someone who looks at the bench. */
const TABLE_AT: Vec3 = [0, 0, 0.9]
const { PI } = Math

type Spot = { at: Vec3; turn?: Vec3 }

export interface Bay {
  /** Its wall, unless the place is outdoors */
  wall?: number
  /** Its floor or ground, unless it is that of the whole place */
  ground?: number
  /** Parts that never move. */
  build(kit: Kit): void
  /** Machines and gear that stay here, by equipment id. More than one, where a lab can bring a second one. */
  fixed: Record<string, Object3D | Object3D[]>
  /** Where a thing goes that is placed on or connected to one of them. */
  slots?: Record<string, Spot[]>
  /** The middle of the tool board and of the bench top, for the tools that are set out. */
  board?: Spot['at']
  bench: { at: Vec3; width: number; depth: number }
  shadows: { at: Vec3; size: readonly [number, number] }[]
  /** The lamp that shows where to look. */
  lamp: Vec3
  /** Where the learner stands and looks. Far enough back for the whole bay, unless set. */
  view?: { eye: Vec3; target: Vec3 }
}

export function placed(kit: Kit, [x, y, z]: Vec3): Group {
  const object = kit.build()
  object.position.set(x, y, z)
  return object
}

const GAP = 0.05

/**
 * Finds places for boxes in rows, so that none overlap and all stay inside the area. Returns the middle of each
 * one, measured from the middle of the area, or null for one that does not fit any more.
 */
export function pack(sizes: { w: number; h: number }[], width: number, height: number, gap = GAP) {
  const rows: { w: number; h: number; items: number[] }[] = []
  sizes.forEach(({ w, h }, i) => {
    let row = rows.at(-1)
    if (!row || row.w + gap + w > width) {
      row = { w: -gap, h: 0, items: [] }
      rows.push(row)
    }
    row.w += gap + w
    row.h = Math.max(row.h, h)
    row.items.push(i)
  })
  const places: ({ x: number; y: number } | null)[] = sizes.map(() => null)
  let used = -gap
  const fitting = rows.filter(({ w, h }) => {
    if (w > width || used + gap + h > height) return false
    used += gap + h
    return true
  })
  let y = -used / 2
  for (const { w, h, items } of fitting) {
    // Room to spare goes between them, which makes small tools easier to tap.
    const spare = Math.min(0.15, (width - w) / items.length)
    let x = -(w + spare * (items.length - 1)) / 2
    for (const i of items) {
      places[i] = { x: x + sizes[i].w / 2, y: y + h / 2 }
      x += sizes[i].w + gap + spare
    }
    y += h + gap
  }
  return places
}

/** Hangs flat tools on the board and lays the rest on the bench. What does not fit stands on the floor in front. */
function setOut(tools: { object: Object3D; flat: boolean }[], { board, bench }: Bay) {
  const arrange = (
    list: typeof tools,
    size: [number, number],
    put: (o: Object3D, x: number, y: number) => void,
  ) => {
    const boxes = list.map(({ object }) => new Box3().setFromObject(object))
    const upright = put === hang
    const places = pack(
      boxes.map(({ min, max }) => ({ w: max.x - min.x, h: upright ? max.y - min.y : max.z - min.z })),
      ...size,
    )
    return list.filter(({ object }, i) => {
      const [place, middle] = [places[i], boxes[i].getCenter(new Vector3())]
      if (place) put(object, place.x - middle.x, place.y - (upright ? middle.y : middle.z))
      return !place
    })
  }
  const hang = (object: Object3D, x: number, y: number) =>
    object.position.set(board![0] + x, board![1] + y, board![2] + 0.04)
  const flat = tools.filter((tool) => tool.flat)
  const left = board ? arrange(flat, [1.3, 0.86], hang) : flat
  for (const { object } of left) object.rotation.x = -PI / 2
  const [x, y, z] = bench.at
  const lay = (at: Vec3) => (object: Object3D, dx: number, dz: number) => {
    const { min } = new Box3().setFromObject(object)
    object.position.set(at[0] + dx, at[1] + 0.001 - min.y, at[2] + dz)
  }
  const extra = arrange(
    tools.filter((tool) => !tool.flat || left.includes(tool)),
    [bench.width, bench.depth],
    lay([x, y, z]),
  )
  arrange(extra, [3, 0.9], lay([x, 0, -0.6]))
}

export interface ShopPlan {
  /** From left to right, by station id. Put the one that all others need in the middle. */
  bays: Record<string, () => Bay>
  models: ModelSet
  /** Finishes a tool before it is set out, such as a board of a length of its own. */
  shape?(id: string, object: Object3D): void
  /** The small light on a machine that is switched on, by equipment id. */
  indicators: Record<string, Vec3>
  /** The walls at both ends. */
  ends: number
  floor: number
  /** The posts between bays. */
  post: number
  /** For a place without walls: draws what lies behind and around all bays, which are `length` meters long. */
  outdoors?(kit: Kit, length: number): void
  /** The bay in front of which the table for cards and charts stands, or a study model. */
  tableBay: string
}

/** The bench top and the tool board of a bay by themselves, for when the room is hidden. */
function standIn({ bench, board }: Bay): Object3D {
  const [x, y, z] = bench.at
  const kit = new Kit().box([bench.width + 0.1, 0.04, bench.depth + 0.1], COLOR.oak, {
    at: [x, y - 0.022, z],
  })
  if (board) kit.box([1.36, 0.92, 0.04], COLOR.pine, { at: [board[0], board[1], board[2] - 0.01] })
  return kit.build()
}

export interface Shop {
  scene: Scene
  camera: PerspectiveCamera
  objects: Record<string, Object3D>
  views: Record<string, { eye: Vector3; target: Vector3 }>
  slots: Record<string, Object3D[]>
  /** Where the table for cards and charts stands, or a study model. */
  tableAt: Vec3
  /** Call it for each frame. */
  update(): void
}

/** Builds the bays, sets out what the world has in them, and lights them. */
export function buildShop(
  world: World,
  { bays: plans, models, shape, indicators, ends, floor, post, outdoors, tableBay }: ShopPlan,
): Shop {
  const stations = Object.keys(plans)
  const bayX = (station: string) =>
    (stations.indexOf(isOpenFloor(station) ? tableBay : station) - (stations.length - 1) / 2) * BAY_WIDTH
  const scene = new Scene()
  const objects: Record<string, Object3D> = {}
  const slots: Record<string, Object3D[]> = {}
  const views: Record<string, { eye: Vector3; target: Vector3 }> = {}
  const lamps: Record<string, Vec3> = {
    [WORK_TABLE]: [TABLE_AT[0], 2.1, TABLE_AT[2] + 0.3],
    [STUDY_STAND]: [TABLE_AT[0] + 0.5, 2.2, TABLE_AT[2] + 0.6],
  }
  const bays: Group[] = []
  const holders: { id: string; holder: Group }[] = []
  /** Small lights on machines that are switched on. */
  const running: { id: string; light: Object3D }[] = []

  const building = new Kit()
  const length = BAY_WIDTH * stations.length
  if (outdoors) {
    building.box([length + 60, 0.1, 60], floor, { at: [0, -0.07, -12] })
    outdoors(building, length)
  } else
    for (const x of [-length / 2, length / 2])
      building.box([0.12, SIZE.wallHeight, 5.4], ends, { at: [x, SIZE.wallHeight / 2, 0] })
  scene.add(building.build())

  for (const [station, make] of Object.entries(plans)) {
    const x = bayX(station)
    const bay = make()
    const kit = new Kit()
    if (!outdoors || bay.ground !== undefined)
      kit.box([BAY_WIDTH, 0.1, 5.4], bay.ground ?? floor, { at: [0, -0.05, 0] })
    if (!outdoors)
      kit
        .box([BAY_WIDTH, SIZE.wallHeight, 0.12], bay.wall ?? ends, {
          at: [0, SIZE.wallHeight / 2, WALL - 0.06],
        })
        .box([0.14, SIZE.wallHeight, 0.1], post, {
          at: [-BAY_WIDTH / 2, SIZE.wallHeight / 2, WALL + 0.05],
        })
    if (bay.board) {
      const [boardX, boardY, boardZ] = bay.board
      kit.box([1.36, 0.92, 0.04], COLOR.pine, { at: [boardX, boardY, boardZ - 0.01] })
    }
    bay.build(kit)
    const group = new Group().add(kit.build(), contactShadows(bay.shadows))
    group.add(insteadOfRoom(standIn(bay), station))
    group.position.x = x
    scene.add(group)

    const here = world.things.filter((thing) => thing.station === station)
    const tools: { id: string; object: Object3D; flat: boolean }[] = []
    for (const { id, equipment } of here) {
      const machine = [bay.fixed[equipment!] ?? []].flat().find((one) => !one.parent)
      // When there is no place for another one of something that is fixed here, it is set out like a tool.
      if (machine) {
        objects[id] = machine
        group.add(machine)
        slots[id] = (bay.slots?.[equipment!] ?? []).map(({ at, turn = [0, 0, 0] }) => {
          const slot = new Object3D()
          slot.position.set(...at)
          slot.rotation.set(...turn)
          machine.add(slot)
          return slot
        })
        if (!slots[id].length) delete slots[id]
        if (world.value(id, 'on') !== undefined) {
          const light = new Mesh(
            new SphereGeometry(0.02, 10, 8),
            new MeshBasicMaterial({ color: COLOR.lamplight }),
          )
          light.position.set(...(indicators[equipment!] ?? [0, 0, 0]))
          machine.add(light)
          running.push({ id, light })
        }
        continue
      }
      const object = models.build(equipment)
      shape?.(id, object)
      tools.push({ id, object, flat: models.poseOf(equipment) === 'flat' })
      objects[id] = object
    }
    setOut(tools, bay)
    // In the scene itself and not in the bay, because the learner can carry them to another one.
    for (const { id, object } of tools) {
      object.position.x += x
      // Too small for their shadows to be missed, and each one would double what a tool costs to draw.
      object.traverse((part) => (part.castShadow = false))
      const holder = new Group().add(object)
      scene.add(holder)
      holders.push({ id, holder })
    }
    bays.push(group)
    const { eye, target } = bay.view ?? { eye: [0.1, 1.7, 2.1], target: [0, 1.2, -1.9] }
    views[station] = {
      eye: new Vector3(x + eye[0], eye[1], eye[2]),
      target: new Vector3(x + target[0], target[1], target[2]),
    }
    lamps[station] = bay.lamp
  }

  const {
    key,
    lamps: [lamp],
  } = lightRoom(scene, outdoors ? 'day' : 'workshop', {
    shadows: true,
    // Outdoors the sun is enough.
    lamps: [{ at: [0, 2.3, -1], strength: outdoors ? 0 : 4 }],
  })
  const keyFrom = key.position.clone()

  const camera = new PerspectiveCamera(46, 1, 0.1, 40)
  camera.position.x = bayX(world.station)
  return {
    scene,
    camera,
    objects,
    views,
    slots,
    tableAt: [bayX(WORK_TABLE) + TABLE_AT[0], TABLE_AT[1], TABLE_AT[2]],
    update() {
      const x = bayX(world.station)
      // The bays the learner cannot see now are left out.
      for (const bay of bays) {
        const near = (from: number) => Math.abs(bay.position.x - from) < BAY_WIDTH * 1.2
        bay.visible = near(x) || near(camera.position.x)
      }
      // Tools are drawn one by one, so those of a bay show only when the learner is about there.
      for (const { id, holder } of holders) {
        const at = world.stationOf(id)
        // The table and what lies on it show only to someone who is there.
        holder.visible =
          at === null ||
          (at === WORK_TABLE
            ? world.station === at
            : Math.abs(bayX(at) - camera.position.x) < BAY_WIDTH * 0.7)
      }
      key.position.set(keyFrom.x + x, keyFrom.y, keyFrom.z)
      key.target.position.set(x, 0, 0)
      const [lampX, lampY, lampZ] = lamps[world.station]
      lamp.position.set(x + lampX, lampY, lampZ)
      for (const { id, light } of running) light.visible = world.value(id, 'on') === true
    },
  }
}
