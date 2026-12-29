// A vertical milling machine with a knee. Left and right are x, and the front is toward z. One inch of the real machine
// is 0.0044 m here. The cut takes away the front half through the middle of the spindle. How it moves is in
// knee-mill-motion.ts.
import { BoxGeometry, CylinderGeometry, SphereGeometry, Vector3, type BufferGeometry } from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  cutterAt,
  CUTTER,
  DEEP,
  kneeAt,
  PITCH,
  RISE,
  saddleAt,
  screwAt,
  stripAt,
  tableAt,
  WORK,
} from './knee-mill-motion.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { smoothPath, turned, workshop, type Point } from './parts.ts'

const { PI, cos, sin } = Math
/** Meters for one inch. */
const S = 0.0044
/** Half of the gap between the two halves of what crosses the cut. */
const GAP = 0.02
/** Heights: the top of the knee, the lower side of the table, and its top. */
const KNEE = 30
const TABLE = KNEE + 3.1
const TOP = TABLE + 3
const WORK_TOP = TOP + 3.4
/** The lowest point of the cutter. */
const TIP = WORK_TOP + RISE - DEEP

const COLORS = {
  body: 0x4d7688,
  head: 0x5b8a9d,
  motor: 0x3d4c57,
  coil: 0xc9703a,
  steel: 0xc3c9ce,
  spindle: 0xe3e6e8,
  quill: 0x9aa7b0,
  tool: 0xd9b13b,
  work: 0x86a9dc,
  vise: 0x8a5a9c,
  table: 0xaeb7bd,
  saddle: 0xd98f3c,
  knee: 0x5f9a72,
  nut: 0xe0a82e,
  grip: 0x23292e,
}
type Range = readonly [number, number]

export function build(tier: Tier): StudySource {
  const { by, bodies, body, tube, lathe } = workshop(tier)
  const round = by(14, 28, 44)
  const part = (id: string, name = id) => {
    const add = body(id, name)
    return (geometry: BufferGeometry, color: number, surface: Surface = 'paint') =>
      add(geometry.scale(S, S, S), surface, color)
  }
  const box = (x: Range, y: Range, z: Range) =>
    new BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]).translate(
      (x[0] + x[1]) / 2,
      (y[0] + y[1]) / 2,
      (z[0] + z[1]) / 2,
    )
  /** What crosses the cut comes in two halves, so that the cut face keeps its color. */
  const halves = (x: Range, y: Range, z: Range) => [box(x, y, [z[0], -GAP]), box(x, y, [GAP, z[1]])]
  const upright = (r: number, y: Range, x = 0, z = 0) =>
    new CylinderGeometry(r, r, y[1] - y[0], round).translate(x, (y[0] + y[1]) / 2, z)
  const ring = (inner: number, outer: number, y: Range) =>
    lathe([[inner, y[0]], [outer, y[0]], [outer, y[1]], [inner, y[1]], [inner, y[0]]], round) // prettier-ignore
  const all = (add: ReturnType<typeof part>, shapes: BufferGeometry[], color: number, s?: Surface) =>
    shapes.forEach((shape) => add(shape, color, s))
  /** A screw along y around 0, with its thread. */
  const screw = (r: number, y: Range) => {
    const each = by(7, 10, 16)
    const count = Math.round(((y[1] - y[0] - 1) / PITCH) * each)
    const ridge = Array.from({ length: count + 1 }, (_, i): Point => {
      const turn = (i / each) * 2 * PI
      return [r * cos(turn), y[0] + 0.5 + (i / each) * PITCH, r * sin(turn)]
    })
    return [
      new CylinderGeometry(r, r, y[1] - y[0], round).translate(0, (y[0] + y[1]) / 2, 0),
      tube(smoothPath(ridge), 0.2, count, by(4, 5, 6)),
    ]
  }

  // --- What stands still: the column, the arm on it, the head and the motor ---
  const column = part('column')
  all(column, halves([-15, 15], [0, 4], [-27, 17]), COLORS.body, 'cast')
  column(box([-7.5, 7.5], [4.05, 50], [-26, -10.5]), COLORS.body, 'cast')
  column(box([-4.6, 4.6], [13, 49], [-10.4, -8.7]), COLORS.steel, 'machined')
  column(box([-5, 5], [50.1, 61], [-27, -6.1]), COLORS.head, 'cast')
  const head = part('head')
  for (const side of [-1, 1]) head(box(side < 0 ? [-4.6, -3.2] : [3.2, 4.6], [50, 65], [-6, 4.6]), COLORS.head, 'cast') // prettier-ignore
  head(box([-3.1, 3.1], [50, 65], [3.2, 4.6]), COLORS.head, 'cast')
  head(box([-3.1, 3.1], [50, 65], [-6, -4.6]), COLORS.head, 'cast')
  const motor = part('motor')
  motor(ring(4.6, 5.3, [65.2, 78]), COLORS.motor)
  motor(ring(0, 5.3, [78.1, 79.2]), COLORS.motor)
  part('coils')(ring(3, 4.4, [67, 76]), COLORS.coil, 'machined')
  part('quill')(ring(1.35, 2.2, [47.6, 60]), COLORS.quill, 'machined')

  // --- What turns: the core of the motor, the spindle and the cutter. Around x = 0 and z = 0 ---
  const spindle = part('spindle')
  spindle(upright(1.2, [48, 66.8]), COLORS.spindle, 'machined')
  spindle(upright(2.7, [67, 76]), COLORS.spindle, 'machined')
  spindle(box([-0.25, 0.25], [68, 75.6], [2.5, 2.85]), COLORS.motor)
  const holder = part('holder')
  holder(upright(1.6, [45.2, 47.9]), COLORS.motor, 'machined')
  holder(box([-1.62, 1.62], [46, 47], [-0.35, 0.35]), COLORS.steel, 'machined')
  const cutter = part('cutter')
  cutter(upright(0.45, [TIP, 45.1]), COLORS.tool, 'machined')
  for (let i = 0; i < 4; i++) {
    const count = by(10, 18, 30)
    const edge = Array.from({ length: count + 1 }, (_, k): Point => {
      const turn = (i / 4 + (k / count) * 0.6) * 2 * PI
      return [0.62 * cos(turn), TIP + 0.18 + (k / count) * 2.4, 0.62 * sin(turn)]
    })
    cutter(tube(smoothPath(edge), 0.18, count, by(4, 6, 8)), COLORS.tool, 'machined')
  }

  // --- The work in the vise, and the table with its screw. They go left and right ---
  const vise = part('vise')
  all(vise, halves([-4, 4], [TOP + 0.02, TOP + 1], [-5, 6]), COLORS.vise)
  vise(box([-4, 4], [TOP + 1.05, TOP + 3], [-4.2, -2.15]), COLORS.vise)
  vise(box([-4, 4], [TOP + 1.05, TOP + 3], [2.15, 4]), COLORS.vise)
  const work = part('work')
  all(work, halves([-WORK, WORK], [TOP + 1.05, WORK_TOP - DEEP], [-2.1, 2.1]), COLORS.work)
  for (const z of [[-2.1, -CUTTER], [CUTTER, 2.1]] as const)
    work(box([-WORK, WORK], [WORK_TOP - DEEP, WORK_TOP], z), COLORS.work) // prettier-ignore
  // The strip that becomes the slot. Drawn from its right end, so that it gets shorter toward it
  all(part('work', 'strip'), halves([-2 * WORK, 0], [0, DEEP], [-CUTTER, CUTTER]), COLORS.work)
  const table = part('table')
  all(table, halves([-22, 22], [TABLE, TABLE + 1.7], [-5.5, 5.5]), COLORS.table)
  table(box([-22, 22], [TABLE + 1.7, TOP], [-5.5, -3.3]), COLORS.table)
  all(table, halves([-22, 22], [TABLE + 1.7, TOP], [-2.5, 2.5]), COLORS.table)
  table(box([-22, 22], [TABLE + 1.7, TOP], [3.3, 5.5]), COLORS.table)
  for (const x of [[-23.4, -22.05], [22.05, 23.4]] as const)
    all(table, halves(x, [TABLE - 2.4, TOP - 0.4], [-4, 4]), COLORS.table) // prettier-ignore
  const tableScrew = part('table-screw')
  all(tableScrew, screw(0.5, [-24.6, 24.6]), COLORS.steel, 'machined')
  /** A hand wheel around y with its grip upward. */
  const wheel = (add: ReturnType<typeof part>, y: number, way: 1 | -1, r = 3.2) => {
    add(upright(r, [y - 0.35, y + 0.35]), COLORS.steel, 'machined')
    add(upright(0.9, [y - 0.8, y + 0.8]), COLORS.grip)
    add(upright(0.42, way > 0 ? [y + 0.35, y + 3] : [y - 3, y - 0.35], r - 0.7), COLORS.grip)
    add(new SphereGeometry(0.55, round, by(8, 12, 18)).translate(r - 0.7, y + way * 3, 0), COLORS.grip)
  }
  const tableWheels = part('wheels', 'table-wheels')
  wheel(tableWheels, 24.8, 1)
  wheel(tableWheels, -24.8, -1)

  // --- The saddle with the nut of the table screw. It goes to the front and to the back ---
  const saddle = part('saddle')
  all(saddle, halves([-8, 8], [KNEE + 0.1, KNEE + 1.1], [-7.5, 7.5]), COLORS.saddle, 'cast')
  saddle(box([-8, 8], [KNEE + 1.12, TABLE - 0.05], [-7.5, -1.6]), COLORS.saddle, 'cast')
  saddle(box([-8, 8], [KNEE + 1.12, TABLE - 0.05], [1.6, 7.5]), COLORS.saddle, 'cast')
  /** A square nut around y, open for its screw. */
  const nut = (r: number, y: Range) => ring(r, r + 0.75, y)
  part('nuts', 'table-nut')(
    nut(0.72, [-1.6, 1.6]).rotateZ(PI / 2).translate(0, KNEE + 2.1, 0), COLORS.nut, 'brass') // prettier-ignore
  const saddleNut = part('nuts', 'saddle-nut')
  saddleNut(
    nut(0.72, [-1.1, 1.1])
      .rotateX(PI / 2)
      .translate(3, KNEE - 2.4, -4.4),
    COLORS.nut,
    'brass',
  )
  saddleNut(box([2.5, 3.5], [KNEE - 1.1, KNEE + 0.1], [-5.3, -3.6]), COLORS.nut, 'brass')

  // --- The knee with two screws. It goes up and down ---
  const knee = part('knee')
  knee(box([-7, -5.8], [KNEE - 13, KNEE], [-8.5, 10]), COLORS.knee, 'cast')
  knee(box([5.8, 7], [KNEE - 13, KNEE], [-8.5, 10]), COLORS.knee, 'cast')
  knee(box([-5.8, 5.8], [KNEE - 13, KNEE], [8.8, 10]), COLORS.knee, 'cast')
  knee(box([-5.8, 1.6], [KNEE - 1, KNEE], [-8.5, 8.8]), COLORS.knee, 'cast')
  knee(box([4.4, 5.8], [KNEE - 1, KNEE], [-8.5, 8.8]), COLORS.knee, 'cast')
  all(knee, halves([-5.8, 1.6], [KNEE - 5.4, KNEE - 4.4], [-8.5, 8.8]), COLORS.knee, 'cast')
  const saddleScrew = part('saddle-screw')
  all(saddleScrew, screw(0.5, [-8, 11.4]), COLORS.steel, 'machined')
  wheel(part('wheels', 'saddle-wheel'), 11.6, 1, 2.7)
  wheel(part('wheels', 'knee-crank'), 11.6, 1, 2.2)
  const kneeScrew = part('knee-screw')
  all(kneeScrew, screw(0.8, [KNEE - 22, KNEE - 5.5]), COLORS.steel, 'machined')
  // The nut of the knee stands on the foot of the machine, on a pipe
  const post = part('nuts', 'knee-nut')
  post(ring(1.3, 2, [4.05, 12.6]).translate(-2, 0, 0), COLORS.body, 'cast')
  post(nut(1.05, [12.7, 15]).translate(-2, 0, 0), COLORS.nut, 'brass')

  const at = (x: number, y: number, z: number) => new Vector3(x * S, y * S, z * S)
  const pose = (phase: number): Record<string, Pose> => {
    const [x, y, z] = [tableAt(phase), kneeAt(phase), saddleAt(phase)]
    const onTable = { position: at(x, y, z) }
    const spin = { rotation: turned('y', -cutterAt(phase) % (2 * PI)) }
    const alongX = turned('z', -PI / 2).multiply(turned('y', screwAt(x) % (2 * PI)))
    const alongZ = turned('x', PI / 2).multiply(turned('y', screwAt(z) % (2 * PI)))
    const across = { position: at(x, KNEE + 2.1 + y, z), rotation: alongX }
    const forward = { position: at(3, KNEE - 2.4 + y, 0), rotation: alongZ }
    const strip = Math.max(stripAt(phase), 1e-4)
    return {
      spindle: spin,
      holder: spin,
      cutter: spin,
      vise: onTable,
      work: onTable,
      strip: {
        position: at(x + WORK, WORK_TOP - DEEP + y, z),
        scale: new Vector3(strip, 1, 1),
      },
      table: onTable,
      'table-screw': across,
      'table-wheels': across,
      saddle: { position: at(0, y, z) },
      'table-nut': { position: at(0, y, z) },
      'saddle-nut': { position: at(0, y, z) },
      'saddle-screw': forward,
      'saddle-wheel': forward,
      knee: { position: at(0, y, 0) },
      'knee-crank': {
        position: at(-3.4, KNEE - 8.5 + y, 0),
        rotation: turned('x', PI / 2).multiply(turned('y', screwAt(y) % (2 * PI))),
      },
      'knee-screw': { position: at(-2, y, 0), rotation: turned('y', screwAt(y) % (2 * PI)) },
    }
  }
  return { bodies, pose, frames: by(200, 240, 280) }
}
