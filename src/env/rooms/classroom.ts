import { Group, PerspectiveCamera, Scene, Vector3 } from 'three'
import { setTableIn } from '../equipment/set-table'
import type { GradeBand } from '../../schema/content'
import { COLOR, contactShadows, Kit, lightRoom, SIZE } from '../look'
import type { InteractionSetup } from '../interaction/view'
import type { SceneModule } from '../registry'
import { Surface } from '../surface'
import { books, chair, person, plant, shell, table, window } from './furniture'
import type { COMPANY } from './classroom.world'

interface Age {
  /** Standing height of the classmates in meters. */
  height: number
  desk: number
  seat: number
  /** Bright cubbies and a rug for young children, plain shelves later. */
  young: boolean
}

const AGES: Record<GradeBand, Age> = {
  'k-2': { height: 1.12, desk: 0.6, seat: 0.34, young: true },
  '3-5': { height: 1.25, desk: 0.66, seat: 0.38, young: true },
  '6-8': { height: 1.45, desk: 0.72, seat: 0.43, young: false },
  '9-12': { height: 1.62, desk: SIZE.deskHeight, seat: SIZE.seatHeight, young: false },
  adult: { height: SIZE.adult, desk: SIZE.deskHeight, seat: SIZE.seatHeight, young: false },
  'college-career': { height: SIZE.adult, desk: SIZE.deskHeight, seat: SIZE.seatHeight, young: false },
}

/** Chair positions. The learner has the one at the back, so classmates are seen from behind. */
/** Where the table with a lab's materials stands, or a study model. */
const TABLE_AT = [0.2, 0, 1.6] as const
const LEARNER = { x: 0.15, z: 0.75 }
const CLASSMATES: { x: number; z: number; look: Parameters<typeof person>[0] }[] = [
  { x: -1.1, z: -0.85, look: { skin: 3, hair: 0, shirt: COLOR.brass, style: 'bun' } },
  { x: 1.4, z: -0.85, look: { skin: 0, hair: 2, shirt: COLOR.teal, wheelchair: true } },
  { x: 0.15, z: -0.85, look: { skin: 1, shirt: COLOR.plum, style: 'wrap' } },
  { x: -1.1, z: 0.75, look: { skin: 4, hair: 0, shirt: COLOR.coral } },
  { x: 1.4, z: 0.75, look: { skin: 2, hair: 1, shirt: COLOR.denim, style: 'long' } },
]
const PRESENT: Record<(typeof COMPANY)[number], number> = { full: CLASSMATES.length, few: 2, none: 0 }

const SHELF = { x: -2.95, z: -1.1 }

function buildRoom({ desk, seat, young }: Age): Group {
  const kit = new Kit()
  shell(kit, COLOR.plaster, COLOR.pine, { side: COLOR.sky })
  kit.box([6.3, 0.9, 0.02], COLOR.sky, { at: [0, 0.57, -2.585] })
  kit.box([2.9, 0.04, 0.12], COLOR.oak, { at: [0.35, 1.06, -2.5] })
  window(kit, -2.25, 1.75, 0.95, 1.2, COLOR.daylight)

  kit.box([0.34, 0.9, 2.2], COLOR.oak, { at: [SHELF.x, 0.45, SHELF.z] })
  const bins = young
    ? [COLOR.coral, COLOR.brass, COLOR.teal, COLOR.plum]
    : [COLOR.walnut, COLOR.denim, COLOR.walnut, COLOR.denim]
  for (let i = 0; i < 8; i++) {
    const row = Math.floor(i / 4)
    kit.box([0.02, 0.32, 0.46], bins[(i + row * 2) % 4], {
      at: [SHELF.x + 0.175, 0.64 - row * 0.4, SHELF.z - 0.82 + (i % 4) * 0.545],
    })
  }
  const pile = new Kit()
  books(pile, 0, 0, 0, 12, 3)
  const row = pile.build()
  row.position.set(SHELF.x, 0.9, -1.32)
  row.rotation.y = -Math.PI / 2
  if (young) {
    kit.cylinder(0.7, 0.012, COLOR.teal, { at: [-2.15, 0.008, -1.6] }, 24)
    kit.cylinder(0.5, 0.014, COLOR.cream, { at: [-2.15, 0.009, -1.6] }, 24)
  }

  const seats = [...CLASSMATES, { ...LEARNER, look: null }]
  for (const [i, { x, z, look }] of seats.entries()) {
    table(kit, [x, 0, z - 0.45], [0.75, desk, 0.5], COLOR.pine, COLOR.iron)
    if (!look?.wheelchair) chair(kit, x, z + 0.1, i % 2 ? COLOR.teal : COLOR.coral, seat)
    if (!look) continue
    kit.box([0.21, 0.012, 0.28], COLOR.paper, {
      at: [x - 0.05, desk + 0.007, z - 0.45],
      turn: [0, 0.12 * (i % 3) - 0.1, 0],
    })
    kit.cylinder(
      0.007,
      0.16,
      COLOR.brass,
      { at: [x + 0.18, desk + 0.008, z - 0.42], turn: [Math.PI / 2, 0, 0.4] },
      6,
    )
  }
  return new Group().add(
    kit.build(),
    row,
    contactShadows([
      { at: [SHELF.x + 0.05, 0, SHELF.z], size: [0.6, 2.4] },
      ...seats.map(({ x, z }) => ({ at: [x, 0, z - 0.2] as const, size: [0.95, 1.15] as const })),
    ]),
  )
}

function buildThings({ desk }: Age) {
  const top = desk + 0.001
  const notebook = new Kit().box([0.31, 0.012, 0.23], COLOR.denim, { at: [0, 0.006, 0] }).build()
  notebook.position.set(LEARNER.x - 0.1, top, LEARNER.z - 0.45)

  const seating = new Kit().box([0.16, 0.13, 0.008], COLOR.paper, { turn: [-0.35, 0, 0] })
  for (let i = 0; i < 6; i++) {
    const [column, row] = [i % 3, Math.floor(i / 3)]
    seating.box([0.034, 0.03, 0.006], i === 4 ? COLOR.coral : COLOR.teal, {
      at: [(column - 1) * 0.046, 0.024 - row * 0.046, 0.002 + row * 0.016],
      turn: [-0.35, 0, 0],
    })
  }
  const chart = seating.build()
  chart.position.set(LEARNER.x + 0.24, top + 0.063, LEARNER.z - 0.5)

  const globe = new Kit()
    .ball(0.16, COLOR.teal, { at: [0, 0.23, 0] }, 2)
    .ring(0.185, 0.01, COLOR.brass, { at: [0, 0.23, 0], turn: [0, 0.4, 0.4] })
    .cylinder([0.03, 0.1], 0.06, COLOR.brass, { at: [0, 0.03, 0] })
    .build()
  globe.position.set(SHELF.x, 0.9, -1.6)

  const leaves = new Kit()
  plant(leaves, [0, 0, 0], 0.7)
  const pot = leaves.build()
  pot.position.set(SHELF.x, 0.9, -0.5)
  return { notebook, seating: chart, globe, plant: pot }
}

export const create: SceneModule['create'] = async (_context, { gradeBand = '3-5' }, world) => {
  const age = AGES[gradeBand]
  const scene = new Scene()
  const things = buildThings(age)
  // The outline that shows focus needs a solid shape, so the frame carries the flat picture.
  const board = new Kit().box([2.9, 1.3, 0.05], COLOR.oak).build()
  board.position.set(0.35, 1.72, -2.56)
  const wall = new Surface(2.76, 1.16)
  wall.object.position.z = 0.03
  board.add(wall.object)
  const page = new Surface(0.29, 0.21)
  page.object.rotation.x = -Math.PI / 2
  page.object.position.y = 0.014
  things.notebook.add(page.object)
  const classmates = CLASSMATES.map(({ x, z, look }) => {
    const classmate = person({ ...look, ...age })
    classmate.object.position.set(x, 0, z + 0.06)
    return classmate
  })
  scene.add(buildRoom(age), ...Object.values(things), board, ...classmates.map(({ object }) => object))
  lightRoom(scene, 'day', { shadows: true })
  const interaction: InteractionSetup = {
    world,
    objects: { ...things, board },
    views: {
      seat: { eye: new Vector3(0.2, 1.7, 2.35), target: new Vector3(0.2, 1.1, -1.6) },
      library: { eye: new Vector3(-1.7, 1.55, 0.45), target: new Vector3(-2.95, 0.8, -1.35) },
    },
  }
  const setTable = await setTableIn(scene, world, interaction, TABLE_AT)

  return {
    scene,
    camera: new PerspectiveCamera(46, 1, 0.1, 40),
    update({ delta, elapsed, reducedMotion }) {
      setTable({ delta, reducedMotion })
      const present = PRESENT[world.value('seating', 'company') as (typeof COMPANY)[number]]
      for (const [i, { object, upper }] of classmates.entries()) {
        object.visible = i < present
        // They lean over their work a little and back, each at their own slow pace.
        const phase = elapsed / (2.6 + i * 0.4) + i * 1.7
        upper.rotation.x = reducedMotion ? 0 : -0.0175 + Math.sin(phase) * 0.0175
        upper.rotation.y = reducedMotion ? 0 : Math.sin(phase * 0.6) * 0.04
      }
    },
    surfaces: { wall, desk: page },
    studyAt: TABLE_AT,
    stand: 'table',
    interaction,
  }
}
