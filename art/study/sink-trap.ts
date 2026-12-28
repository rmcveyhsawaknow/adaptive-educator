// The drain under a sink with its trap, in its real size. The wall is on the right, and the cut runs through the middle
// of all pipes. How it moves is in sink-trap-motion.ts.
import { BoxGeometry, IcosahedronGeometry, Path, Shape, Vector3 } from 'three'
import { HIDDEN, workshop } from './parts.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import {
  bowlAt,
  frostAt,
  leakAt,
  looseAt,
  loweredAt,
  missingAt,
  runningAt,
  spiltAt,
} from './sink-trap-motion.ts'

const { PI, cos, sin, sqrt, min, max, abs } = Math
const COLORS = {
  steel: 0xb9c0c5,
  pipe: 0xf1efe8,
  nut: 0xd9d6cc,
  washer: 0x3b3f44,
  wall: 0xd8cfbf,
  shelf: 0xb98d5c,
  stack: 0xdedbd2,
  frost: 0xe9f6ff,
  water: 0x3f8fd6,
  gas: 0xb7c23a,
  dirt: 0x4d4030,
  bucket: 0xc8503a,
}
/** Inside and outside radius of the pipes under the sink, and of the pipe in the wall. */
const IN = 0.016
const OUT = 0.0185
const WIDE = { in: 0.0255, out: 0.029 }
/** The far leg of the bend, the middle of its curve, and the turn into the wall. */
const FAR = 0.1
const MID = { x: 0.05, y: -0.03, r: 0.05 }
const TURN = { y: 0.012, r: 0.026 }
const ARM = TURN.y + TURN.r
const STACK = 0.36
/** The arm falls a quarter of an inch on each foot. */
const FALL = 0.25 / 12
/** The water stands as high as the lowest point of the arm, and the seal breaks below the inner curve. */
export const LEVEL = { full: ARM - IN, dip: MID.y - MID.r + IN, low: MID.y - MID.r + IN - 0.008 }
const DOWN = 0.062

type Spot = readonly [number, number]

export function build(tier: Tier): StudySource {
  const { by, body, bodies, extruded, lathe, pipe: along } = workshop(tier)
  const SIDES = by(14, 32, 52)
  const pipe = (line: readonly Spot[], inner: number, outer: number, sides = SIDES) =>
    along(line, inner, outer, sides)

  const arc = (x: number, y: number, r: number, from: number, to: number, count: number): Spot[] =>
    Array.from({ length: count + 1 }, (_, i) => {
      const at = from + ((to - from) * i) / count
      return [x + r * cos(at), y + r * sin(at)]
    })
  const line = (from: Spot, to: Spot, count: number): Spot[] =>
    Array.from({ length: count + 1 }, (_, i) => [
      from[0] + ((to[0] - from[0]) * i) / count,
      from[1] + ((to[1] - from[1]) * i) / count,
    ])
  const CURVE = by(12, 28, 44)
  const under = arc(MID.x, MID.y, MID.r, PI, 2 * PI, CURVE)
  const turn = arc(FAR + TURN.r, TURN.y, TURN.r, PI, PI / 2, by(5, 10, 16))
  const armEnd: Spot = [STACK - WIDE.in - 0.001, ARM - (STACK - WIDE.in - FAR - TURN.r) * FALL]

  // --- The sink and the pipe that hangs below it ---
  const bowl = body('bowl')
  bowl(lathe([[0.0195, 0.163], [0.03, 0.166], [0.034, 0.176], [0.09, 0.181], [0.112, 0.197], [0.118, 0.235], [0.116, 0.235], [0.11, 0.199], [0.089, 0.1835], [0.033, 0.1785], [0.0285, 0.1685], [0.0195, 0.1655], [0.0195, 0.163]]), 'machined', COLORS.steel) // prettier-ignore
  bowl(lathe([[0.0192, 0.146], [0.026, 0.146], [0.026, 0.162], [0.0192, 0.162], [0.0192, 0.146]]), 'machined', COLORS.steel) // prettier-ignore
  const tailpiece = body('tailpiece')
  tailpiece(pipe([[0, 0.176], [0, 0.03]], IN, OUT), 'plastic', COLORS.pipe) // prettier-ignore

  // --- The bend, with a wider end on each side for the pipe that goes in ---
  const bend = body('bend')
  const HUB = { in: OUT + 0.0008, out: 0.0232 }
  const TOP = { near: 0.056, far: -0.004 }
  bend(pipe([[0, 0.022], [0, 0], ...under, [FAR, -0.026]], IN, OUT + 0.0005), 'plastic', COLORS.pipe) // prettier-ignore
  const hub = (x: number, from: number, to: number) => {
    bend(pipe([[x, to], [x, from]], HUB.in, HUB.out), 'plastic', COLORS.pipe) // prettier-ignore
    bend(pipe([[x, from], [x, from - 0.004]], IN + 0.0002, HUB.out), 'plastic', COLORS.pipe) // prettier-ignore
  }
  hub(0, 0.0265, TOP.near)
  hub(FAR, -0.0215, TOP.far)

  // --- The arm into the wall ---
  const arm = body('arm')
  arm(pipe([[FAR, -0.02], [FAR, 0], ...turn, armEnd], IN, OUT), 'plastic', COLORS.pipe) // prettier-ignore

  // --- Two nuts with their washers ---
  const ribs = by(8, 16, 20)
  const joints = [
    { x: 0, y: TOP.near, up: 0.034 },
    { x: FAR, y: TOP.far, up: 0.0135 },
  ]
  joints.forEach(({ x, y }, i) => {
    const nut = body('nuts', `nut-${i + 1}`)
    const [low, high] = [y - 0.011, y + 0.0055]
    nut(lathe([[HUB.out + 0.0004, low], [0.0275, low], [0.0275, high], [OUT + 0.0006, high], [OUT + 0.0006, high - 0.002], [HUB.out + 0.0004, high - 0.0025], [HUB.out + 0.0004, low]]).translate(x, 0, 0), 'plastic', COLORS.nut) // prettier-ignore
    for (let k = 0; k < ribs; k++)
      nut(new BoxGeometry(0.0035, high - low - 0.001, 0.0045).translate(0.0285, (low + high) / 2, 0).rotateY((k / ribs) * 2 * PI + 0.13).translate(x, 0, 0), 'plastic', COLORS.nut) // prettier-ignore
    const washer = body('washers', `washer-${i + 1}`)
    washer(lathe([[OUT + 0.0002, y + 0.0002], [HUB.out - 0.0006, y + 0.0002], [HUB.out - 0.0006, y + 0.0028], [OUT + 0.0002, y + 0.0028], [OUT + 0.0002, y + 0.0002]]).translate(x, 0, 0), 'rubber', COLORS.washer) // prettier-ignore
  })

  // --- Wall, shelf, and the pipe in the wall ---
  const wall = body('wall')
  const board = new Shape()
  board.moveTo(-0.13, -0.29)
  board.lineTo(0.13, -0.29)
  board.lineTo(0.13, 0.24)
  board.lineTo(-0.13, 0.24)
  board.closePath()
  board.holes.push(new Path().absarc(0, ARM - 0.0034, 0.022, 0, 2 * PI, true))
  wall(
    extruded(board, 0.012)
      .rotateY(PI / 2)
      .translate(0.28, 0, 0),
    'paint',
    COLORS.wall,
  )
  wall(new BoxGeometry(0.4, 0.014, 0.26).translate(0.0725, -0.283, 0), 'wood', COLORS.shelf)
  const stack = body('stack')
  const [low, high] = [-0.29, 0.085]
  const joint = armEnd[1]
  // The front and back of the pipe stay whole. The arm enters through a hole in its left side.
  const side = (from: number, to: number) =>
    pipe([[STACK, to], [STACK, from]], WIDE.in, WIDE.out) // prettier-ignore
  stack(side(low, joint - 0.0215), 'plastic', COLORS.stack)
  stack(side(joint + 0.0215, high), 'plastic', COLORS.stack)
  const open = 0.86
  const round = new Shape()
  round.absarc(0, 0, WIDE.out, -PI + open, PI - open, false)
  round.absarc(0, 0, WIDE.in, PI - open, -PI + open, true)
  round.closePath()
  stack(extruded(round, 0.043, 0, by(8, 18, 28)).rotateX(-PI / 2).translate(STACK, joint, 0), 'plastic', COLORS.stack) // prettier-ignore
  stack(pipe([[STACK - 0.043, joint + 0.0004], [STACK - 0.0245, joint]], OUT + 0.0006, 0.0213), 'plastic', COLORS.stack) // prettier-ignore
  const vent = body('vent')
  vent(side(high + 0.0004, 0.335), 'plastic', COLORS.pipe)

  // --- Frost near the end of the vent, drawn around 0 so that it can grow ---
  const plug = body('plug')
  const lumps = by(5, 10, 14)
  for (let i = 0; i < lumps; i++) {
    const at = i * 2.4
    const away = 0.0145 * sqrt(i / lumps)
    plug(new IcosahedronGeometry(0.0105, by(0, 1, 2)).translate(away * cos(at), 0.007 * sin(i * 1.7), away * sin(at)), 'ceramic', COLORS.frost) // prettier-ignore
  }

  // --- Water ---
  const FIT = IN - 0.0004
  const water = (name: string) => body('water', name, true)
  /** Pushes a point down to a level, and keeps it inside the curve of the bend. */
  const sunk = (level: number) => (point: Vector3) => {
    if (point.y <= level) return point.clone()
    const half = sqrt(max(0, (MID.r + FIT) ** 2 - (level - MID.y) ** 2)) * 0.985
    const x = min(max(point.x, MID.x - half), MID.x + half)
    const edge = min(1, (half - abs(x - MID.x)) / 0.012)
    return new Vector3(x, level, point.z * sqrt(max(edge, 0)) * 0.98)
  }
  const pool = water('pool')
  const wet: Spot[] = [...line([0, LEVEL.full + 0.001], [0, MID.y], by(5, 10, 16)), ...under.slice(1), ...line([FAR, MID.y], [FAR, TURN.y], by(5, 9, 14)).slice(1), ...turn.slice(1)] // prettier-ignore
  const still = pipe(wet, 0, FIT)
  const spots = still.attributes.position!
  for (let i = 0; i < spots.count; i++) spots.setY(i, min(spots.getY(i), LEVEL.full))
  still.computeVertexNormals()
  pool(still, 'oil', COLORS.water)
  bodies.at(-1)!.morphs = [sunk(LEVEL.low)]
  const sinkful = water('sinkful')
  sinkful(lathe([[0, 0], [0.0325, 0], [0.088, 0.005], [0.1085, 0.0195], [0.111, 0.033], [0, 0.033]]), 'oil', COLORS.water) // prettier-ignore
  const column = water('column')
  column(pipe([[0, 0], [0, -(0.1785 - LEVEL.full - 0.0004)]], 0, FIT), 'oil', COLORS.water) // prettier-ignore
  /** The lower half of the arm, from the bend to the drain pipe, and then down along its wall. */
  const [shallow, steep] = [water('shallow'), water('falling')]
  const flat = pipe([[FAR + 0.012, ARM], [FAR + TURN.r, ARM], armEnd], 0, FIT) // prettier-ignore
  const flow = flat.attributes.position!
  for (let i = 0; i < flow.count; i++) {
    const middle = ARM - max(0, flow.getX(i) - FAR - TURN.r) * FALL
    flow.setY(i, min(flow.getY(i), middle - 0.004))
  }
  flat.computeVertexNormals()
  shallow(flat, 'oil', COLORS.water)
  steep(pipe([[STACK - 0.0265, joint - 0.0105], [STACK - 0.018, joint - 0.0125], [STACK - 0.011, joint - 0.024], [STACK - 0.009, joint - 0.05], [STACK - 0.009, low + 0.004]], 0, 0.0052, by(8, 14, 20)), 'oil', COLORS.water) // prettier-ignore
  const caught = water('caught')
  caught(
    lathe([
      [0, 0],
      [0.0655, 0],
      [0.0695, 0.03],
      [0, 0.03],
    ]),
    'oil',
    COLORS.water,
  )

  // --- Gas: always in the drain pipe and the upper half of the arm. It comes through the bend when the seal is gone. ---
  const gas = (name: string) => body('gas', name, true)
  gas('gas')(pipe([[STACK, 0.29], [STACK, low + 0.003]], 0, WIDE.in - 0.0006), 'gas', COLORS.gas) // prettier-ignore
  const above = pipe([[FAR + 0.016, ARM], [FAR + TURN.r, ARM], armEnd], 0, FIT) // prettier-ignore
  const airy = above.attributes.position!
  for (let i = 0; i < airy.count; i++) {
    const middle = ARM - max(0, airy.getX(i) - FAR - TURN.r) * FALL
    airy.setY(i, max(airy.getY(i), middle - 0.0032))
  }
  above.computeVertexNormals()
  gas('gas-arm')(above, 'gas', COLORS.gas)
  const through = pipe([[0, 0.176], ...line([0, 0.03], [0, MID.y], 4), ...under.slice(1), [FAR, 0], ...turn.slice(0, 3)], 0, FIT) // prettier-ignore
  const parted = through.attributes.position!
  // It lies over the water that is left.
  for (let i = 0; i < parted.count; i++) parted.setY(i, max(parted.getY(i), LEVEL.low + 0.0006))
  through.computeVertexNormals()
  gas('gas-bend')(through, 'gas', COLORS.gas)
  const cloud = gas('gas-room')
  for (const [x, y, z, r] of [
    [0, 0, 0, 0.022],
    [0.018, 0.022, 0.008, 0.02],
    [-0.02, 0.026, -0.006, 0.022],
    [0.004, 0.05, 0.002, 0.024],
  ] as const)
    // prettier-ignore
    cloud(new IcosahedronGeometry(r, by(1, 2, 3)).translate(x, y, z), 'gas', COLORS.gas, { smooth: true })

  // --- Dirt at the bottom of the bend ---
  const scraps = body('scraps')
  const crumbs = by(7, 16, 24)
  for (let i = 0; i < crumbs; i++) {
    const at = 1.5 * PI + ((i + 0.5) / crumbs - 0.5) * 1.05
    const r = MID.r + IN - 0.0044 - 0.0025 * ((i * 7) % 3) * 0.5
    const z = 0.0055 * sin(i * 2.3)
    scraps(new IcosahedronGeometry(0.0034, by(0, 0, 1)).scale(1.3, 0.8, 1).rotateZ(i).translate(MID.x + r * cos(at), MID.y + r * sin(at) + abs(z) * 0.3, z), 'rubber', COLORS.dirt) // prettier-ignore
  }

  // --- Bucket ---
  const bucket = body('bucket')
  bucket(lathe([[0, -0.275], [0.067, -0.275], [0.0865, -0.158], [0.0895, -0.158], [0.0895, -0.155], [0.0845, -0.155], [0.0655, -0.272], [0, -0.272]]).translate(MID.x, 0, 0), 'plastic', COLORS.bucket) // prettier-ignore

  // The number of morphs has to be the same in every frame.
  const shown = (on: boolean, pose: Pose = {}) => (on ? pose : { ...HIDDEN, morphs: pose.morphs })
  const pose = (phase: number): Record<string, Pose> => {
    const [runs, spilt, loose] = [runningAt(phase), spiltAt(phase), looseAt(phase)]
    const down = -loweredAt(phase) * DOWN
    const [left, frost, leak] = [bowlAt(phase), frostAt(phase), leakAt(phase)]
    const poses: Record<string, Pose> = {
      bend: { position: new Vector3(0, down, 0) },
      pool: shown(spilt < 0.99, {
        // What is left runs out while the nuts come loose.
        position: new Vector3(0, (MID.y - MID.r - IN) * spilt, 0),
        scale: new Vector3(1, 1 - spilt, 1),
        morphs: [missingAt(phase)],
      }),
      sinkful: shown(left > 0.01, {
        position: new Vector3(0, 0.1795, 0),
        scale: new Vector3(0.75 + 0.25 * left, left, 0.75 + 0.25 * left),
      }),
      column: shown(runs > 0.01, { position: new Vector3(0, 0.1785, 0), scale: new Vector3(1, runs, 1) }),
      shallow: shown(runs > 0.5),
      falling: shown(runs > 0.5),
      caught: shown(spilt > 0.01, {
        position: new Vector3(MID.x, -0.2715, 0),
        scale: new Vector3(1, max(spilt, 0.02), 1),
      }),
      scraps: { position: new Vector3(0, spilt * -0.158, 0) },
      plug: shown(frost > 0.01, {
        position: new Vector3(STACK, 0.312, 0),
        scale: new Vector3(frost, frost, frost),
      }),
      'gas-bend': shown(leak > 0.5),
      'gas-room': shown(leak > 0.05, {
        position: new Vector3(0, 0.2 + 0.03 * leak, 0),
        scale: new Vector3(leak, leak, leak),
      }),
    }
    joints.forEach(({ up }, i) => {
      poses[`nut-${i + 1}`] = { position: new Vector3(0, loose * up, 0) }
      poses[`washer-${i + 1}`] = { position: new Vector3(0, loose * up, 0) }
    })
    return poses
  }
  return { bodies, pose, frames: 200 }
}
