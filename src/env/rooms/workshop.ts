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
import { Particles, SAWDUST, SPARKS } from '../effects'
import { COLOR, contactShadows, Kit, lightRoom, SAFETY, SIZE, type Vec3 } from '../look'
import type { SceneModule } from '../registry'
import { table } from './furniture'
import { buildTool, firstAidKit, poseOf } from './workshop-tools'

// One long shop. Each bay is 6 meters wide and draws itself around its own middle, so bays can be added or moved.

const BAY_WIDTH = 6
const WALL = -2.6
const BENCH = SIZE.benchHeight
const { PI } = Math

type Spot = { at: Vec3; turn?: Vec3 }

interface Bay {
  wall: number
  /** Parts that never move. */
  build(kit: Kit): void
  /** Machines and gear that stay here, by equipment id. */
  fixed: Record<string, Object3D>
  /** Where a thing goes that is placed on or connected to one of them. */
  slots?: Record<string, Spot[]>
  /** The middle of the tool board and of the bench top, for the tools that are set out. */
  board?: Spot['at']
  bench: { at: Vec3; width: number; depth: number }
  shadows: { at: Vec3; size: readonly [number, number] }[]
  /** The lamp that shows where to look. */
  lamp: Vec3
}

function placed(kit: Kit, [x, y, z]: Vec3): Group {
  const object = kit.build()
  object.position.set(x, y, z)
  return object
}

function hazardStripes(kit: Kit, x: number, z: number, length: number) {
  const count = Math.round(length / 0.12)
  for (let i = 0; i < count; i++)
    kit.box([0.118, 0.008, 0.08], i % 2 ? COLOR.rubber : SAFETY.caution, {
      at: [x - length / 2 + (i + 0.5) * 0.12, 0.005, z],
    })
}

function gearWall(): Bay {
  const hang = (equipment: string, x: number, y: number) => {
    const object = buildTool(equipment)
    object.position.set(x, y, WALL + 0.16)
    return object
  }
  const aid = firstAidKit()
  aid.position.set(1.75, 1.75, WALL + 0.06)
  return {
    wall: COLOR.plaster,
    build(kit) {
      for (const y of [2.08, 1.42]) kit.box([2.6, 0.08, 0.05], COLOR.oak, { at: [-0.1, y, WALL + 0.03] })
      for (const [x, y] of [
        [-1.05, 2.08],
        [-0.1, 2.08],
        [0.85, 2.08],
        [-1.05, 1.42],
        [-0.1, 1.42],
        [0.85, 1.42],
      ])
        kit.cylinder(
          0.012,
          0.12,
          COLOR.steel,
          {
            at: [x, y, WALL + 0.09],
            turn: [PI / 2, 0, 0],
            finish: 'metal',
          },
          6,
        )
      // Lockers with a bench in front
      for (let i = 0; i < 5; i++) {
        const x = -1.3 + i * 0.6
        kit.box([0.58, 0.95, 0.4], i % 2 ? COLOR.denim : COLOR.teal, { at: [x, 0.5, WALL + 0.22] })
        kit.box([0.02, 0.12, 0.02], COLOR.steel, { at: [x + 0.2, 0.6, WALL + 0.43], finish: 'metal' })
      }
      kit.box([2.6, 0.05, 0.34], COLOR.oak, { at: [-0.1, SIZE.seatHeight, -1.65] })
      for (const x of [-1.2, 1]) kit.box([0.08, SIZE.seatHeight, 0.3], COLOR.iron, { at: [x, 0.22, -1.65] })
    },
    fixed: {
      'welding-helmet': hang('welding-helmet', -1.05, 1.88),
      'welding-jacket': hang('welding-jacket', -0.1, 1.8),
      'welding-gloves': hang('welding-gloves', 0.85, 1.9),
      'safety-glasses': hang('safety-glasses', -1.05, 1.3),
      'ear-defenders': hang('ear-defenders', -0.1, 1.3),
      'work-gloves': hang('work-gloves', 0.85, 1.28),
      'first-aid-kit': aid,
    },
    bench: { at: [-0.1, SIZE.seatHeight + 0.025, -1.65], width: 2.5, depth: 0.32 },
    shadows: [
      { at: [-0.1, 0, WALL + 0.25], size: [3, 0.5] },
      { at: [-0.1, 0, -1.65], size: [2.7, 0.4] },
    ],
    lamp: [-0.1, 2.3, -1.2],
  }
}

function weldingBooth(): Bay {
  const welder = new Kit()
    .box([0.5, 0.62, 0.66], COLOR.teal, { at: [0, 0.47, 0] })
    .box([0.44, 0.22, 0.02], COLOR.iron, { at: [0, 0.62, 0.335] })
    .box([0.4, 0.05, 0.03], COLOR.steel, { at: [0, 0.84, 0.32], finish: 'metal' })
  for (const [i, x] of [-0.12, 0.12].entries())
    welder.cylinder(0.04, 0.03, i ? COLOR.brass : COLOR.cream, {
      at: [x, 0.66, 0.35],
      turn: [PI / 2, 0, 0],
    })
  for (const x of [-0.22, 0.22])
    welder.cylinder(0.09, 0.05, COLOR.rubber, { at: [x, 0.09, 0.25], turn: [0, 0, PI / 2] })
  const hood = new Kit()
    .cylinder([0.1, 0.34], 0.28, COLOR.steel, { finish: 'metal' })
    .cylinder(0.1, 0.8, COLOR.steel, { at: [0, 0.53, 0], finish: 'metal' })
    .box([0.12, 0.08, 0.03], COLOR.iron, { at: [0, 0.02, 0.24] })
  const extinguisher = new Kit()
    .cylinder(0.075, 0.38, SAFETY.stop)
    .cylinder([0.03, 0.07], 0.07, SAFETY.stop, { at: [0, 0.22, 0] })
    .box([0.05, 0.05, 0.12], COLOR.rubber, { at: [0, 0.29, 0.02] })
    .box([0.3, 0.3, 0.02], SAFETY.stop, { at: [0, 0.65, -0.1] })
    .cone(0.07, 0.15, COLOR.paper, { at: [0, 0.65, -0.08] }, 6)
  return {
    wall: COLOR.slate,
    build(kit) {
      // A curtain in the amber that welding screens use, so nobody outside looks at the arc
      kit.cylinder(
        0.02,
        3.2,
        COLOR.steel,
        { at: [-2.4, 2.25, -1], turn: [PI / 2, 0, 0], finish: 'metal' },
        8,
      )
      for (let i = 0; i < 13; i++)
        kit.box([0.03, 1.95, 0.235], i % 2 ? 0xb5562a : 0xc4662f, {
          at: [-2.4 + (i % 2) * 0.035, 1.22, -2.4 + i * 0.235],
        })
      table(kit, [-0.45, 0, -1.6], [1.7, BENCH, 0.85], COLOR.iron, COLOR.iron)
      kit
        .cylinder(0.125, 1.15, COLOR.denim, { at: [1.42, 0.62, -2.2] })
        .cylinder([0.05, 0.12], 0.13, COLOR.denim, { at: [1.42, 1.26, -2.2] })
        .cylinder(0.035, 0.12, COLOR.brass, { at: [1.42, 1.38, -2.2], finish: 'metal' })
        .box([0.35, 0.03, 0.03], COLOR.steel, { at: [1.42, 0.95, -2.06], finish: 'metal' })
      hazardStripes(kit, -0.3, -0.5, 4.08)
    },
    fixed: {
      welder: placed(welder, [0.9, 0, -1.75]),
      'fume-hood': placed(hood, [-1.4, 1.75, -1.75]),
      'fire-extinguisher': placed(extinguisher, [1.85, 1, WALL + 0.12]),
    },
    board: [-0.3, 1.75, WALL + 0.03],
    bench: { at: [-0.45, BENCH, -1.6], width: 1.5, depth: 0.75 },
    shadows: [
      { at: [-0.45, 0, -1.6], size: [1.9, 1.05] },
      { at: [0.9, 0, -1.75], size: [0.7, 0.85] },
      { at: [1.42, 0, -2.2], size: [0.4, 0.4] },
      { at: [-2.38, 0, -1], size: [0.3, 3.2] },
    ],
    lamp: [-0.45, 2.2, -0.9],
  }
}

function electricalBench(): Bay {
  const practice = new Kit()
    .box([0.95, 0.75, 0.03], COLOR.pine)
    .cylinder(0.05, 0.05, COLOR.paper, { at: [0, 0.22, 0.04], turn: [PI / 2, 0, 0] })
    .ball(0.05, COLOR.cream, { at: [0, 0.22, 0.1] }, 2)
  for (const x of [-0.3, 0.3]) {
    practice.box([0.12, 0.17, 0.03], COLOR.denim, { at: [x, -0.08, 0.025] })
    practice.box([0.09, 0.14, 0.01], COLOR.iron, { at: [x, -0.08, 0.037] })
  }
  const breaker = new Kit()
    .box([0.36, 0.52, 0.1], COLOR.steel, { finish: 'metal' })
    .box([0.26, 0.38, 0.01], COLOR.iron, { at: [0, -0.01, 0.052] })
  for (let i = 0; i < 6; i++)
    breaker.box([0.09, 0.03, 0.02], COLOR.rubber, {
      at: [i % 2 ? 0.055 : -0.055, 0.11 - Math.floor(i / 2) * 0.08, 0.062],
    })
  return {
    wall: COLOR.slate,
    build(kit) {
      table(kit, [-0.2, 0, -1.95], [2.6, BENCH, 0.8], COLOR.pine, COLOR.iron)
      kit.box([2.4, 0.03, 0.6], COLOR.steel, { at: [-0.2, 0.28, -1.95], finish: 'metal' })
      for (const [i, color] of [COLOR.coral, COLOR.teal, COLOR.brass].entries())
        kit.cylinder(0.14, 0.12, color, { at: [-1 + i * 0.5, 0.44, -1.95], turn: [PI / 2, 0, 0] })
      kit.cylinder(0.02, 0.95, COLOR.steel, { at: [1.75, 2.3, WALL + 0.04], finish: 'metal' }, 8)
      kit.box([1.5, 0.012, 1], COLOR.rubber, { at: [-0.2, 0.006, -1] }) // insulating mat
    },
    fixed: {
      'practice-board': placed(practice, [0.65, 1.62, WALL + 0.04]),
      breaker: placed(breaker, [1.75, 1.6, WALL + 0.07]),
    },
    slots: {
      'practice-board': [
        { at: [-0.3, -0.08, 0.045], turn: [PI / 2, 0, 0] },
        { at: [0.3, -0.08, 0.045], turn: [PI / 2, 0, 0] },
        { at: [0, -0.2, 0.03], turn: [PI / 2, 0, 0] },
      ],
    },
    board: [-0.85, 1.65, WALL + 0.03],
    bench: { at: [-0.2, BENCH, -1.95], width: 2.3, depth: 0.7 },
    shadows: [{ at: [-0.2, 0, -1.95], size: [2.8, 1] }],
    lamp: [0, 2.3, -1.3],
  }
}

function woodworkingBench(): Bay {
  const vise = new Kit()
    .box([0.28, 0.16, 0.09], COLOR.iron, { at: [0, 0, -0.07], finish: 'metal' })
    .box([0.28, 0.16, 0.05], COLOR.iron, { at: [0, 0, 0.06], finish: 'metal' })
    .cylinder(0.015, 0.24, COLOR.steel, { at: [0, -0.01, 0.13], turn: [0, 0, 1.2], finish: 'metal' }, 8)
  const saw = new Kit()
    .box([0.6, 0.6, 0.5], COLOR.teal, { at: [0, 0.3, 0] })
    .box([0.75, 0.04, 0.62], COLOR.steel, { at: [0, 0.98, 0.05], finish: 'metal' })
    .box([0.3, 0.36, 0.3], COLOR.teal, { at: [-0.05, 0.78, 0] })
    .box([0.16, 1.1, 0.24], COLOR.teal, { at: [-0.32, 1.35, -0.05] })
    .box([0.72, 0.48, 0.26], COLOR.teal, { at: [-0.02, 1.86, -0.05] })
    .box([0.012, 0.75, 0.02], COLOR.steel, { at: [0.12, 1.3, 0.02], finish: 'metal' })
    .box([0.05, 0.3, 0.05], SAFETY.caution, { at: [0.12, 1.52, 0.05] })
    .cylinder(0.035, 0.03, SAFETY.stop, { at: [0.18, 1.86, 0.09], turn: [PI / 2, 0, 0] })
  return {
    wall: COLOR.brick,
    build(kit) {
      for (let row = 0; row < 14; row++)
        kit.box([5.9, 0.008, 0.01], 0x8c4535, { at: [0, 0.2 + row * 0.19, WALL + 0.002] })
      table(kit, [-0.6, 0, -1.85], [2.3, BENCH, 0.8], COLOR.oak, COLOR.oak)
      kit.box([2.1, 0.04, 0.6], COLOR.pine, { at: [-0.6, 0.24, -1.85] })
      kit.box([0.44, 0.24, 0.4], COLOR.teal, { at: [-1.2, 0.38, -1.85] })
      for (let i = 0; i < 4; i++)
        kit.box([0.75, 0.035, 0.12], i % 2 ? COLOR.pine : COLOR.oak, {
          at: [-0.2, 0.28 + i * 0.037, -1.8],
          turn: [0, i * 0.03, 0],
        })
      hazardStripes(kit, 1.35, -1.2, 1.2)
    },
    fixed: { vise: placed(vise, [-1.3, BENCH - 0.06, -1.38]), 'band-saw': placed(saw, [1.35, 0, -1.95]) },
    slots: { vise: [{ at: [0.2, 0.075, -0.03] }] },
    board: [-0.6, 1.75, WALL + 0.03],
    bench: { at: [-0.6, BENCH, -1.85], width: 2, depth: 0.7 },
    shadows: [
      { at: [-0.6, 0, -1.85], size: [2.5, 1] },
      { at: [1.35, 0, -1.95], size: [0.8, 0.7] },
    ],
    lamp: [-0.4, 2.3, -1.2],
  }
}

function automotiveBay(): Bay {
  const wheel = new Kit()
    .cylinder(0.32, 0.2, COLOR.rubber, { turn: [PI / 2, 0, 0] }, 24)
    .cylinder(0.2, 0.02, COLOR.steel, { at: [0, 0, 0.1], turn: [PI / 2, 0, 0], finish: 'metal' }, 20)
    .cylinder(0.05, 0.02, COLOR.iron, { at: [0, 0, 0.115], turn: [PI / 2, 0, 0] })
  for (let i = 0; i < 5; i++) {
    const angle = (i * 2 * PI) / 5 + PI / 2
    wheel.cylinder(
      0.014,
      0.03,
      COLOR.brass,
      {
        at: [Math.cos(angle) * 0.09, Math.sin(angle) * 0.09, 0.12],
        turn: [PI / 2, 0, 0],
        finish: 'metal',
      },
      6,
    )
  }
  // The front of a small car, seen from its side. The rest of it runs on past the edge of the view.
  const car = new Kit()
    .box([3.3, 0.42, 1.4], COLOR.coral, { at: [1.1, 0.3, 0] })
    .box([1.9, 0.5, 1.25], COLOR.coral, { at: [1.75, 0.72, 0] })
    .box([0.72, 0.34, 1.27], COLOR.daylight, { at: [1.35, 0.74, 0] })
    .box([0.78, 0.34, 1.27], COLOR.daylight, { at: [2.2, 0.74, 0] })
    .box([0.05, 0.46, 1.2], COLOR.daylight, { at: [0.78, 0.7, 0], turn: [0, 0, -0.5] })
    .box([0.12, 0.14, 1.42], COLOR.iron, { at: [-0.55, 0.16, 0] })
    .box([0.03, 0.1, 0.2], COLOR.lamplight, { at: [-0.55, 0.38, 0.52] })
    .box([0.16, 0.03, 0.02], COLOR.iron, { at: [1.2, 0.44, 0.71] })
    .cylinder(0.37, 1.42, COLOR.rubber, { at: [0, 0.12, 0], turn: [PI / 2, 0, 0] }, 20)
    .cylinder(0.32, 1.44, COLOR.rubber, { at: [2.2, 0.05, 0], turn: [PI / 2, 0, 0] }, 20)
  return {
    wall: COLOR.concrete,
    build(kit) {
      table(kit, [-1.3, 0, -2.1], [1.4, BENCH, 0.7], COLOR.steel, COLOR.iron)
      for (let i = 0; i < 3; i++)
        kit.box([0.6, 0.16, 0.6], i % 2 ? COLOR.denim : COLOR.teal, { at: [-1.5, 0.2 + i * 0.18, -2.1] })
      // Lift: two posts with arms under the car
      for (const x of [0.75, 2.85]) {
        kit.box([0.2, 2.6, 0.2], COLOR.denim, { at: [x, 1.3, -2.45] })
        kit.box([0.12, 0.08, 1.4], COLOR.iron, { at: [x, 0.62, -1.75] })
        kit.box([0.4, 0.02, 0.4], COLOR.iron, { at: [x, 0.01, -2.4] })
      }
      hazardStripes(kit, 1.3, -0.65, 3.12)
    },
    fixed: {
      'car-wheel': placed(wheel, [0.1, 0.78, -0.92]),
      car: placed(car, [0.1, 0.68, -1.7]),
    },
    board: [-1.3, 1.7, WALL + 0.03],
    bench: { at: [-1.3, BENCH, -2.1], width: 1.3, depth: 0.6 },
    shadows: [
      { at: [-1.3, 0, -2.1], size: [1.7, 0.9] },
      { at: [1.4, 0, -1.7], size: [3.4, 1.5] },
    ],
    lamp: [-0.3, 2.3, -0.7],
  }
}

/** From left to right. The gear wall is in the middle, so no bay is far from it. */
const BAYS: Record<string, () => Bay> = {
  'welding-booth': weldingBooth,
  'electrical-bench': electricalBench,
  'gear-wall': gearWall,
  'woodworking-bench': woodworkingBench,
  'automotive-bay': automotiveBay,
}
const bayX = (station: string) => (Object.keys(BAYS).indexOf(station) - 2) * BAY_WIDTH

const GAP = 0.05

/**
 * Finds places for boxes in rows, so that none overlap and all stay inside the area. Returns the middle of each
 * one, measured from the middle of the area, or null for one that does not fit any more.
 */
export function pack(sizes: { w: number; h: number }[], width: number, height: number) {
  const rows: { w: number; h: number; items: number[] }[] = []
  sizes.forEach(({ w, h }, i) => {
    let row = rows.at(-1)
    if (!row || row.w + GAP + w > width) {
      row = { w: -GAP, h: 0, items: [] }
      rows.push(row)
    }
    row.w += GAP + w
    row.h = Math.max(row.h, h)
    row.items.push(i)
  })
  const places: ({ x: number; y: number } | null)[] = sizes.map(() => null)
  let used = -GAP
  const fitting = rows.filter(({ w, h }) => {
    if (w > width || used + GAP + h > height) return false
    used += GAP + h
    return true
  })
  let y = -used / 2
  for (const { w, h, items } of fitting) {
    // Room to spare goes between them, which makes small tools easier to tap.
    const spare = Math.min(0.15, (width - w) / items.length)
    let x = -(w + spare * (items.length - 1)) / 2
    for (const i of items) {
      places[i] = { x: x + sizes[i].w / 2, y: y + h / 2 }
      x += sizes[i].w + GAP + spare
    }
    y += h + GAP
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

export const create: SceneModule['create'] = (_context, _request, world) => {
  const scene = new Scene()
  const objects: Record<string, Object3D> = {}
  const slots: Record<string, Object3D[]> = {}
  const views: Record<string, { eye: Vector3; target: Vector3 }> = {}
  const lamps: Record<string, Vec3> = {}
  const bays: Group[] = []
  const holders: { id: string; holder: Group }[] = []
  /** Small lights on machines that are switched on. */
  const running: { id: string; light: Object3D }[] = []

  const building = new Kit()
  const length = BAY_WIDTH * Object.keys(BAYS).length
  for (const x of [-length / 2, length / 2])
    building.box([0.12, SIZE.wallHeight, 5.4], COLOR.slate, { at: [x, SIZE.wallHeight / 2, 0] })
  scene.add(building.build())

  for (const [station, make] of Object.entries(BAYS)) {
    const x = bayX(station)
    const bay = make()
    const kit = new Kit()
      .box([BAY_WIDTH, 0.1, 5.4], COLOR.concrete, { at: [0, -0.05, 0] })
      .box([BAY_WIDTH, SIZE.wallHeight, 0.12], bay.wall, { at: [0, SIZE.wallHeight / 2, WALL - 0.06] })
      .box([0.14, SIZE.wallHeight, 0.1], COLOR.iron, {
        at: [-BAY_WIDTH / 2, SIZE.wallHeight / 2, WALL + 0.05],
      })
    if (bay.board) {
      const [boardX, boardY, boardZ] = bay.board
      kit.box([1.36, 0.92, 0.04], COLOR.pine, { at: [boardX, boardY, boardZ - 0.01] })
    }
    bay.build(kit)
    const group = new Group().add(kit.build(), contactShadows(bay.shadows))
    group.position.x = x
    scene.add(group)

    const here = world.things.filter((thing) => thing.station === station)
    const tools: { id: string; object: Object3D; flat: boolean }[] = []
    for (const { id, equipment } of here) {
      const machine = bay.fixed[equipment!]
      // A lab can bring a second one of something that is fixed here. It is set out like a tool.
      if (machine && !machine.parent) {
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
          light.position.set(...(INDICATOR[equipment!] ?? [0, 0, 0]))
          machine.add(light)
          running.push({ id, light })
        }
        continue
      }
      const object = buildTool(equipment)
      tools.push({ id, object, flat: poseOf(equipment) === 'flat' })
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
    views[station] = { eye: new Vector3(x + 0.1, 1.7, 2.1), target: new Vector3(x, 1.2, -1.9) }
    lamps[station] = bay.lamp
  }

  const {
    key,
    lamps: [lamp],
  } = lightRoom(scene, 'workshop', {
    shadows: true,
    lamps: [{ at: [0, 2.3, -1], strength: 4 }],
  })
  const keyFrom = key.position.clone()

  const particles = new Particles()
  const arc = new Mesh(new SphereGeometry(0.022, 12, 8), new MeshBasicMaterial({ color: COLOR.arc }))
  arc.visible = false
  arc.raycast = () => {}
  arc.name = 'arc'
  particles.object.name = 'particles'
  scene.add(particles.object, arc)
  let arcLeft = 0
  const point = new Vector3()
  const equipmentOf = (id: string) => world.thing(id).equipment
  const unsubscribe = world.subscribe((outcome) => {
    if (!outcome?.done || outcome.deed.action !== 'use') return
    const { target, with: tool } = outcome.deed
    const object = objects[target]
    if (!object || !tool) return
    object.getWorldPosition(point)
    if (equipmentOf(tool) === 'welding-gun') {
      // Steady for as long as it burns. Welding again before it ends only makes it last, so it cannot flash.
      arcLeft = WELD_SECONDS
      arc.position.copy(point).add(new Vector3(0, 0.03, 0))
      particles.start(SPARKS, point.x, point.y + 0.03, point.z, WELD_SECONDS)
    } else if (equipmentOf(tool) === 'hand-saw') {
      particles.start(SAWDUST, point.x, point.y + 0.03, point.z, 0.8)
    }
  })

  const camera = new PerspectiveCamera(46, 1, 0.1, 40)
  camera.position.x = bayX(world.station)
  return {
    scene,
    camera,
    update({ delta, reducedMotion }) {
      const x = bayX(world.station)
      // The bays the learner cannot see now are left out.
      for (const bay of bays) {
        const near = (from: number) => Math.abs(bay.position.x - from) < BAY_WIDTH * 1.2
        bay.visible = near(x) || near(camera.position.x)
      }
      // Tools are drawn one by one, so those of a bay show only when the learner is about there.
      for (const { id, holder } of holders) {
        const at = world.stationOf(id)
        holder.visible = at === null || Math.abs(bayX(at) - camera.position.x) < BAY_WIDTH * 0.7
      }
      key.position.set(keyFrom.x + x, keyFrom.y, keyFrom.z)
      key.target.position.set(x, 0, 0)
      const [lampX, lampY, lampZ] = lamps[world.station]
      lamp.position.set(x + lampX, lampY, lampZ)
      for (const { id, light } of running) light.visible = world.value(id, 'on') === true
      arcLeft = Math.max(0, arcLeft - delta)
      arc.visible = arcLeft > 0
      particles.update(delta)
      if (reducedMotion) particles.object.visible = false
    },
    dispose: unsubscribe,
    interaction: { world, objects, views, slots },
  }
}

const WELD_SECONDS = 2
/** Where the light sits on each machine. */
const INDICATOR: Record<string, Vec3> = {
  welder: [0, 0.57, 0.35],
  'fume-hood': [0, 0.02, 0.26],
  breaker: [0, -0.15, 0.065],
  'band-saw': [0.08, 1.86, 0.09],
}
