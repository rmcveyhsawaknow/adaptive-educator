import { Group, PerspectiveCamera, Scene, Vector3, type Object3D } from 'three'
import { COLOR, contactShadows, Kit, lightRoom, SIZE } from '../look'
import { buildForm } from '../museum/forms'
import { EMPTY_WING, wallIds, type WingRoom } from '../museum/wing'
import { setTableIn } from '../equipment/set-table'
import type { InteractionSetup } from '../interaction/view'
import type { SceneModule } from '../registry'
import { Surface } from '../surface'

// Galleries in a row. Low walls between them leave a way through at the front, where the learner walks.

const ROOM_WIDTH = 6.4
const WALL = -2.6
/** The exhibits stand to the right of the wall panel. */
const MIDDLE = 0.35

/** Up to four in one row, and up to eight in two, with the front row lower so it hides nothing. */
export function places(count: number): { x: number; z: number; height: number }[] {
  const row = (n: number, z: number, height: number, gap: number, middle: number) =>
    Array.from({ length: n }, (_, i) => ({ x: middle + (i - (n - 1) / 2) * gap, z, height }))
  if (count <= 4) return row(count, -1.75, 0.95, 0.85, MIDDLE)
  const front = Math.floor(count / 2)
  return [...row(count - front, -2.05, 1.05, 0.85, MIDDLE), ...row(front, -0.75, 0.62, 0.72, 0)]
}

function buildGallery({ panel, timeline = [], exhibits }: WingRoom) {
  const kit = new Kit()
  const h = SIZE.wallHeight
  kit.box([ROOM_WIDTH, 0.1, 5.4], 0x8f6a55, { at: [0, -0.05, 0] })
  kit.box([ROOM_WIDTH, h, 0.12], COLOR.aubergine, { at: [0, h / 2, WALL - 0.06] })
  for (let i = 0; i < 6; i++) kit.box([0.012, 0.004, 5.3], 0x7a5846, { at: [-2.5 + i, 0.002, 0] })
  kit.box([ROOM_WIDTH, 0.26, 0.03], COLOR.sandstone, { at: [0, 2.6, WALL + 0.015] })
  for (let i = 0; i < 26; i++)
    kit.cone(
      0.07,
      0.16,
      [COLOR.teal, COLOR.coral, COLOR.brass][i % 3],
      { at: [-3.05 + i * 0.244, 2.6, WALL + 0.03] },
      4,
    )
  kit.box([0.5, 0.42, 1.3], COLOR.walnut, { at: [2.65, 0.21, -1.2] })
  kit.box([0.52, 0.07, 1.32], COLOR.coral, { at: [2.65, 0.44, -1.2] })

  const spots = places(exhibits.length)
  for (const { x, z, height } of spots) {
    kit.box([0.5, height - 0.03, 0.5], COLOR.plaster, { at: [x, (height - 0.03) / 2, z] })
    kit.box([0.53, 0.03, 0.53], COLOR.brass, { at: [x, height - 0.015, z] })
    kit.box([0.26, 0.012, 0.12], COLOR.paper, { at: [x, height - 0.1, z + 0.29], turn: [0.9, 0, 0] })
  }
  const group = new Group().add(
    kit.build(),
    contactShadows([
      { at: [2.65, 0, -1.2], size: [0.7, 1.5] },
      ...spots.map(({ x, z }) => ({ at: [x, 0, z] as const, size: [0.62, 0.62] as const })),
    ]),
  )

  let board: Object3D | null = null
  if (panel) {
    const lines = new Kit()
      .box([0.78, 1.15, 0.04], COLOR.paper)
      .box([0.5, 0.05, 0.01], COLOR.aubergine, { at: [-0.06, 0.44, 0.022] })
    for (let i = 0; i < 9; i++)
      lines.box([i % 4 === 3 ? 0.36 : 0.6, 0.02, 0.006], COLOR.concrete, {
        at: [i % 4 === 3 ? -0.12 : 0, 0.3 - i * 0.085, 0.021],
      })
    board = lines.build()
    board.position.set(-1.7, 1.6, WALL + 0.02)
  }
  let line: Object3D | null = null
  if (timeline.length) {
    const years = timeline.map(({ year }) => year)
    const [first, last] = [Math.min(...years), Math.max(...years)]
    const marks = new Kit().box([3, 0.03, 0.03], COLOR.brass)
    for (const [i, year] of years.entries())
      marks.ball(0.05, [COLOR.coral, COLOR.teal, COLOR.brass][i % 3], {
        at: [last === first ? 0 : ((year - first) / (last - first) - 0.5) * 2.8, 0, 0.03],
      })
    line = marks.build()
    line.position.set(MIDDLE, 2.25, WALL + 0.03)
  }
  for (const object of [board, line]) if (object) group.add(object)
  return { group, board, line, spots }
}

async function loadPicture(src: string, signal: AbortSignal): Promise<HTMLImageElement | null> {
  const image = new Image()
  image.src = src
  try {
    await image.decode()
    return signal.aborted ? null : image
  } catch {
    return null // the frame stays empty, and the label still describes the picture
  }
}

export const create: SceneModule['create'] = async (
  { signal },
  { bay, wing = EMPTY_WING, media },
  world,
) => {
  const scene = new Scene()
  const objects: Record<string, Object3D> = {}
  const views: Record<string, { eye: Vector3; target: Vector3 }> = {}
  const galleries = new Map<string, { x: number; group: Group }>()

  for (const [i, room] of wing.rooms.entries()) {
    const x = i * ROOM_WIDTH
    const { group, board, line, spots } = buildGallery(room)
    const ids = wallIds(wing, room)
    if (board) objects[ids.panel] = board
    if (line) objects[ids.timeline] = line
    for (const [n, { id, form, image }] of room.exhibits.entries()) {
      const object = buildForm(form)
      const { x: left, z, height } = spots[n]
      object.position.set(left, height, z)
      group.add(object)
      objects[id] = object
      if (form === 'picture' && image && media) {
        const picture = new Surface(0.4, 0.32)
        picture.object.position.set(0, 0.242, 0.017)
        picture.object.rotation.x = -0.12
        object.add(picture.object)
        void loadPicture(media(image.src), signal).then((loaded) => loaded && picture.show(loaded))
      }
    }
    group.position.x = x
    scene.add(group)
    galleries.set(room.id, { x, group })
    views[room.id] = { eye: new Vector3(x, 1.7, 2.25), target: new Vector3(x, 1.25, -1.9) }
  }
  // The walls between rooms belong to both, so they are always there.
  const h = SIZE.wallHeight
  const walls = new Kit()
  for (let i = 0; i < wing.rooms.length; i++) {
    const x = (i - 0.5) * ROOM_WIDTH
    walls.box([0.16, h, 3.2], COLOR.aubergine, { at: [x, h / 2, -1] })
    walls.box([0.24, h, 0.24], COLOR.sandstone, { at: [x, h / 2, 0.62] })
  }
  walls.box([0.12, h, 5.4], COLOR.aubergine, { at: [(wing.rooms.length - 0.5) * ROOM_WIDTH, h / 2, 0] })
  scene.add(walls.build())

  const { key, lamps } = lightRoom(scene, 'gallery', {
    shadows: true,
    lamps: [
      { at: [0.35, 2.4, -0.6], strength: 9 },
      { at: [-1.7, 2.3, -1.6], strength: 3 },
    ],
  })
  const lights = [key, key.target, ...lamps].map((light) => ({ light, home: light.position.x }))
  const interaction: InteractionSetup = { world, objects, views }
  // The table for a lab stands in the room that the course names.
  const start = galleries.get(bay ?? '')?.x ?? 0
  const tableAt = [start, 0, 1] as const
  const setTable = await setTableIn(scene, world, interaction, tableAt)
  const xOf = (id: string) => galleries.get(id)?.x ?? start
  let station = ''
  const camera = new PerspectiveCamera(46, 1, 0.1, 40)
  return {
    scene,
    camera,
    update(frame) {
      setTable(frame)
      for (const { x, group } of galleries.values()) {
        const near = (from: number) => Math.abs(x - from) < ROOM_WIDTH * 0.7
        // Walls hide the rooms next door, except from the way between them.
        group.visible = near(camera.position.x) || near(xOf(world.station))
      }
      if (world.station === station) return
      station = world.station
      for (const { light, home } of lights) light.position.x = xOf(station) + home
    },
    studyAt: tableAt,
    stand: 'plinth',
    interaction,
  }
}
