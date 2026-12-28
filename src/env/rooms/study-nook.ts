import { Group, Light, PerspectiveCamera, Scene, Vector3, type Object3D } from 'three'
import { disposeTree } from '../core/resources'
import { isOpenFloor } from '../equipment/order'
import { setTableIn } from '../equipment/set-table'
import type { World } from '../interaction/world'
import type { InteractionSetup } from '../interaction/view'
import { COLOR, contactShadows, Kit, lightRoom, SIZE } from '../look'
import type { SceneModule } from '../registry'
import { Surface } from '../surface'
import { books, chair, plant, shell, table, window } from './furniture'
import type { NOOK_THEMES, NOOK_TIMES } from './study-nook.world'

type Theme = (typeof NOOK_THEMES)[number]
type Time = (typeof NOOK_TIMES)[number]

const THEMES: Record<Theme, { wall: number; fabric: number; cushion: number; rug: number }> = {
  spruce: { wall: COLOR.spruce, fabric: COLOR.coral, cushion: 0xea8066, rug: COLOR.plum },
  clay: { wall: COLOR.terracotta, fabric: COLOR.teal, cushion: 0x5aa7a3, rug: COLOR.denim },
  plum: { wall: COLOR.plum, fabric: COLOR.brass, cushion: 0xe3b55c, rug: COLOR.spruce },
}

const SKY: Record<Time, number> = { day: COLOR.daylight, evening: 0xe9a06a, night: 0x24384f }

const DESK = { x: -0.9, z: -2.05, width: 2.1 }
const LAMP_X = 0
const TABLE_AT = [-0.7, 0, 0.1] as const
const WINDOW = { x: -1.65, y: 1.75, width: 0.95, height: 1.1 }

/** Everything whose color follows the learner's choices. It is built again when they change. */
function buildRoom(theme: Theme): Group {
  const { wall, fabric, cushion, rug } = THEMES[theme]
  const kit = new Kit()
  shell(kit, wall, COLOR.oak, { planks: true })
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = WINDOW.x + side * (WINDOW.width / 2 + 0.09 + i * 0.07)
      kit.cylinder(0.05, 1.5, fabric, { at: [x, 1.68, -2.48 + (i % 2) * 0.03] }, 8)
    }
  }
  kit.cylinder(0.018, 1.7, COLOR.brass, { at: [WINDOW.x, 2.46, -2.47], turn: [0, 0, Math.PI / 2] }, 8)

  table(kit, [DESK.x, 0, DESK.z], [DESK.width, SIZE.deskHeight, 0.7], COLOR.walnut, COLOR.walnut)
  const top = SIZE.deskHeight
  kit.box([1.24, 0.84, 0.04], COLOR.walnut, { at: [-0.25, 1.72, -2.57] }) // frame of the board
  kit.cylinder(0.04, 0.09, COLOR.brass, { at: [-1.65, top + 0.045, -2.15] })
  for (const [i, color] of [COLOR.coral, COLOR.teal, COLOR.brass].entries()) {
    const turn = [0.1 * i, 0, 0.12 * (i - 1)] as const
    kit.cylinder(0.006, 0.17, color, { at: [-1.66 + i * 0.015, top + 0.12, -2.15], turn }, 6)
  }
  chair(kit, DESK.x, -1.35, COLOR.brass)

  // Shelves
  kit.box([1.5, 2.2, 0.03], COLOR.walnut, { at: [1.75, 1.1, -2.57] })
  for (const x of [1.01, 2.49]) kit.box([0.04, 2.2, 0.3], COLOR.walnut, { at: [x, 1.1, -2.44] })
  for (let i = 0; i < 6; i++) {
    kit.box([1.46, 0.035, 0.3], COLOR.walnut, { at: [1.75, 0.05 + i * 0.425, -2.44] })
  }
  for (const [i, [x, count]] of [
    [1.05, 21],
    [1.05, 21],
    [1.5, 16],
    [1.05, 17],
    [1.35, 19],
  ].entries()) {
    books(kit, x, 0.075 + i * 0.425, -2.42, count, i + 1)
  }
  plant(kit, [1.25, 0.92, -2.42], 0.5)

  // Reading corner
  kit.cylinder(1.15, 0.02, rug, { at: [1.2, 0.012, -0.7] }, 28)
  kit.cylinder(0.95, 0.022, COLOR.cream, { at: [1.2, 0.014, -0.7] }, 28)
  kit.cylinder(0.85, 0.024, rug, { at: [1.2, 0.016, -0.7] }, 28)
  kit
    .cylinder(0.24, 0.03, COLOR.walnut, { at: [0.55, 0.5, -0.95] }, 18)
    .cylinder(0.025, 0.5, COLOR.walnut, { at: [0.55, 0.25, -0.95] }, 8)
    .cylinder(0.13, 0.02, COLOR.walnut, { at: [0.55, 0.03, -0.95] })
  plant(kit, [-2.75, 0, -2.1], 1.7)
  const room = kit.build()

  const seat = new Kit()
  seat.box([0.78, 0.26, 0.72], fabric, { at: [0, 0.27, 0] })
  seat.box([0.62, 0.13, 0.62], cushion, { at: [0, 0.45, 0.04] })
  seat.box([0.78, 0.75, 0.18], fabric, { at: [0, 0.68, -0.33], turn: [-0.14, 0, 0] })
  for (const side of [-1, 1]) {
    seat.box([0.15, 0.36, 0.74], fabric, { at: [side * 0.4, 0.46, 0] })
    for (const z of [-0.3, 0.3]) {
      seat.cylinder([0.03, 0.02], 0.15, COLOR.walnut, { at: [side * 0.33, 0.075, z] }, 8)
    }
  }
  const armchair = seat.build()
  armchair.position.set(1.4, 0.02, -0.95)
  armchair.rotation.y = -0.55

  const shadows = contactShadows([
    { at: [DESK.x, 0, DESK.z], size: [DESK.width + 0.2, 0.9] },
    { at: [DESK.x, 0, -1.3], size: [0.55, 0.6] },
    { at: [1.4, 0.03, -0.95], size: [1.1, 1.1] },
    { at: [1.75, 0, -2.4], size: [1.6, 0.6] },
    { at: [-2.75, 0, -2.1], size: [0.55, 0.55] },
    { at: [0.55, 0.03, -0.95], size: [0.4, 0.4] },
  ])
  return new Group().add(room, armchair, shadows)
}

function buildWindow(time: Time): Object3D {
  const kit = new Kit()
  window(kit, WINDOW.x, WINDOW.y, WINDOW.width, WINDOW.height, SKY[time])
  const hills = { day: 0x7fae6a, evening: 0x6b5a5e, night: 0x182635 }[time]
  kit.box([WINDOW.width, 0.28, 0.01], hills, {
    at: [WINDOW.x, WINDOW.y - WINDOW.height / 2 + 0.14, -2.532],
    finish: 'glow',
  })
  if (time === 'night') {
    for (const [x, y] of [
      [-0.3, 0.35],
      [0.12, 0.42],
      [-0.12, 0.12],
      [0.32, 0.2],
    ]) {
      kit.ball(0.01, COLOR.cream, { at: [WINDOW.x + x, WINDOW.y + y, -2.525], finish: 'glow' }, 0)
    }
  }
  return kit.build()
}

function buildLamp(on: boolean): Object3D {
  const lamp = new Kit()
    .cylinder(0.08, 0.025, COLOR.iron, { at: [0, 0.012, 0] })
    .cylinder(0.012, 0.36, COLOR.brass, { at: [0, 0.19, 0] }, 8)
    .cylinder([0.07, 0.15], 0.17, on ? COLOR.lamplight : COLOR.cream, {
      at: [0, 0.42, 0],
      finish: on ? 'glow' : 'matte',
    })
    .build()
  lamp.position.set(LAMP_X, SIZE.deskHeight, -2.15)
  return lamp
}

function buildSmallThings() {
  const book = new Kit().box([0.6, 0.012, 0.4], COLOR.teal, { at: [0, 0.006, 0] }).build()
  book.position.set(DESK.x, SIZE.deskHeight, -1.95)
  const globe = new Kit()
    .ball(0.12, COLOR.teal, { at: [0, 0.18, 0] }, 2)
    .ring(0.14, 0.008, COLOR.brass, { at: [0, 0.18, 0], turn: [0, 0.4, 0.4] })
    .cylinder([0.02, 0.07], 0.05, COLOR.brass, { at: [0, 0.025, 0] })
    .build()
  globe.position.set(0.47, 0.515, -1.03)
  const paint = new Kit()
  for (const [i, { wall }] of Object.values(THEMES).entries()) {
    paint.box([0.07, 0.004, 0.17], wall, {
      at: [(i - 1) * 0.05, 0.004 + i * 0.004, 0],
      turn: [0, -0.25 * (i - 1), 0],
    })
  }
  const cards = paint.build()
  cards.position.set(0.66, 0.515, -0.84)
  return { book, globe, paint: cards }
}

export const create: SceneModule['create'] = async (_context, _request, world) => {
  const scene = new Scene()
  const small = buildSmallThings()
  const wall = new Surface(1.16, 0.76)
  wall.object.position.set(-0.25, 1.72, -2.545)
  const desk = new Surface(0.56, 0.36)
  desk.object.rotation.x = -Math.PI / 2
  desk.object.position.y = 0.014
  small.book.add(desk.object)
  scene.add(small.book, small.globe, small.paint, wall.object)

  // These holders stay while what is in them is built again, so the interaction view can keep pointing at them.
  const room = new Group()
  const window = new Group()
  const lamp = new Group()
  scene.add(room, window, lamp)

  let shown = ''
  const dress = (): void => {
    const { theme, time, lampOn } = choices(world)
    const atTable = isOpenFloor(world.station)
    const key = `${theme} ${time} ${lampOn} ${atTable}`
    if (key === shown) return
    shown = key
    for (const [holder, object] of [
      [room, buildRoom(theme)],
      [window, buildWindow(time)],
      [lamp, buildLamp(lampOn)],
    ] as const) {
      disposeTree(holder)
      holder.clear().add(object)
    }
    for (const light of scene.children.filter((child) => child instanceof Light)) {
      light.removeFromParent()
      light.dispose()
    }
    lightRoom(scene, time === 'day' ? 'day' : 'evening', {
      shadows: true,
      lamps: [
        ...(lampOn ? [{ at: [LAMP_X, 1.25, -1.85] as const, strength: time === 'day' ? 1.5 : 5 }] : []),
        // The second light goes where the learner is.
        atTable
          ? { at: [TABLE_AT[0], 2, TABLE_AT[2] + 0.3], strength: 5 }
          : { at: [2.1, 1.9, -0.6], strength: time === 'day' ? 1 : 4 },
      ],
    })
    if (time === 'night') {
      for (const child of scene.children) if (child instanceof Light) child.intensity *= 0.75
    }
  }
  dress()

  const interaction: InteractionSetup = {
    world,
    objects: { ...small, window, lamp },
    views: {
      desk: { eye: new Vector3(-0.75, 1.65, 0.75), target: new Vector3(-0.75, 1.2, -2.2) },
      chair: { eye: new Vector3(0.75, 1.55, 1.35), target: new Vector3(1.0, 0.7, -1.2) },
    },
  }
  const setTable = await setTableIn(scene, world, interaction, TABLE_AT)
  return {
    scene,
    camera: new PerspectiveCamera(42, 1, 0.1, 40),
    update(frame) {
      dress()
      setTable(frame)
    },
    surfaces: { wall, desk },
    studyAt: TABLE_AT,
    stand: 'table',
    interaction,
  }
}

function choices(world: World): { theme: Theme; time: Time; lampOn: boolean } {
  return {
    theme: world.value('paint', 'theme') as Theme,
    time: world.value('window', 'time') as Time,
    lampOn: world.value('lamp', 'on') as boolean,
  }
}
