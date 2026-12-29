// A gearbox with two steps. The three shafts lie along x, one above the other, so that the cut in front of them opens the
// housing and leaves shafts and gears whole. The teeth lean, and their flanks are real involutes. The numbers are in
// two-stage-gearbox-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import {
  ballTurns,
  DROPS,
  FRAMES,
  halfTooth,
  OIL,
  ROOM,
  SHAFTS,
  STAGES,
  TURNS,
  type ShaftId,
} from './two-stage-gearbox-motion.ts'
import { turned as turn } from './parts.ts'

const { PI, cos, sin } = Math
/** One millimeter of the gearbox, in meters of the model. */
const S = 0.00095
const COLORS = {
  housing: 0x4c6f91,
  cover: 0x38536e,
  fast: 0x5fa8d8,
  middle: 0xe0a13c,
  slow: 0x7fb069,
  key: 0x23292f,
  ring: 0xd7dce0,
  ball: 0xf4f6f8,
  cage: 0xb08a3c,
  seal: 0x23292f,
  oil: 0xd99a1e,
  drop: 0xc47a08,
  push: 0xd9304f,
  weak: 0xff3b1f,
  bolt: 0x2b333b,
}
type Line = [number, number][]
const NAMES = ['fast', 'middle', 'slow'] as const

export function build(tier: Tier): StudySource {
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const round = by(12, 40, 64)
  const bodies: Body[] = []
  const body = (part: string, name = part, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, crease = 35) =>
      void made.pieces.push({
        geometry: toCreasedNormals(geometry, (crease * PI) / 180).scale(S, S, S),
        surface,
        color,
        smooth: true,
      })
  }
  /** Turned around x. The outline is a list of places along the shaft and radii. */
  const turned = (line: Line, sides = round) =>
    new LatheGeometry(
      line.map(([x, r]) => new Vector2(r, x)),
      sides,
    ).rotateZ(-PI / 2)
  const tube = (inner: number, outer: number, x1: number, x2: number, sides = round) =>
    turned(
      inner
        ? [
            [x1, inner],
            [x1, outer],
            [x2, outer],
            [x2, inner],
            [x1, inner],
          ]
        : [
            [x1, 0],
            [x1, outer],
            [x2, outer],
            [x2, 0],
          ],
      sides,
    )
  const box = (x1: number, x2: number, y1: number, y2: number, z1: number, z2: number) =>
    new BoxGeometry(x2 - x1, y2 - y1, z2 - z1).translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2)

  /** A gear around x with its middle at 0. A tooth points up when `up` is 1, and a gap points down when it is 0. */
  const gear = (teeth: number, module: number, wide: number, hand: number, up: number, bore: number) => {
    const pitch = (teeth * module) / 2
    const base = pitch * cos(PI / 9)
    const [root, tip] = [pitch - 1.2 * module, pitch + module]
    const steps = by(1, 3, 6)
    const each = (2 * PI) / teeth
    // Without this, a gear with an odd number of teeth has a tooth below when one points up
    const start = up ? PI / 2 : -PI / 2 + each / 2
    const shape = new Shape()
    let begun = false
    const add = (r: number, angle: number) => {
      const [x, y] = [r * cos(angle), r * sin(angle)]
      if (begun) shape.lineTo(x, y)
      else shape.moveTo(x, y)
      begun = true
    }
    for (let i = 0; i < teeth; i++) {
      const middle = start + i * each
      const low = Math.max(base, root)
      const flank = Array.from({ length: steps + 1 }, (_, k) => low + ((tip - low) * k) / steps)
      if (root < low - 0.1) add(root, middle - halfTooth(teeth, module, low) * 1.1)
      for (const r of flank) add(r, middle - halfTooth(teeth, module, r))
      for (const r of flank.toReversed()) add(r, middle + halfTooth(teeth, module, r))
      if (root < low - 0.1) add(root, middle + halfTooth(teeth, module, low) * 1.1)
    }
    shape.closePath()
    shape.holes.push(new Path().absarc(0, 0, bore, 0, 2 * PI, true))
    const slices = by(1, 5, 10)
    const made = new ExtrudeGeometry(shape, {
      depth: wide,
      steps: slices,
      bevelEnabled: false,
      curveSegments: round / 2,
    }).translate(0, 0, -wide / 2)
    // The teeth lean by 12 degrees. Those of the other gear lean the other way, so that they fit.
    const place = made.getAttribute('position')
    for (let i = 0; i < place.count; i++) {
      const [x, y, z] = [place.getX(i), place.getY(i), place.getZ(i)]
      const a = (hand * z * Math.tan(PI / 15)) / pitch
      place.setXY(i, x * cos(a) - y * sin(a), x * sin(a) + y * cos(a))
    }
    return made.rotateY(PI / 2)
  }

  // --- The housing. Its side walls have a round seat for each bearing ---
  const WALL = 10
  const { x: X, low, high, z: Z } = ROOM
  const OUT = X + WALL
  const housing = body('housing')
  const wall = new Shape()
  const [d, h1, h2] = [Z + WALL, low - WALL, high + WALL]
  const curve = 16
  wall.moveTo(-d + curve, h1)
  wall.absarc(d - curve, h1 + curve, curve, -PI / 2, 0)
  wall.absarc(d - curve, h2 - curve, curve, 0, PI / 2)
  wall.absarc(-d + curve, h2 - curve, curve, PI / 2, PI)
  wall.absarc(-d + curve, h1 + curve, curve, PI, 1.5 * PI)
  const ring = wall.clone()
  const inner = new Path()
  inner.moveTo(-Z, low)
  inner.lineTo(-Z, high)
  inner.lineTo(Z, high)
  inner.lineTo(Z, low)
  inner.closePath()
  ring.holes.push(inner)
  for (const id of NAMES) {
    const { y, bearing } = SHAFTS[id]
    wall.holes.push(new Path().absarc(0, y, bearing.outer + 0.3, 0, 2 * PI, true))
  }
  const sheet = (shape: Shape, x1: number, x2: number) =>
    new ExtrudeGeometry(shape, { depth: x2 - x1, bevelEnabled: false, curveSegments: round / 2 })
      .rotateY(PI / 2)
      .translate(x1, 0, 0)
  housing(sheet(ring, -X, X), 'paint', COLORS.housing)
  for (const side of [-1, 1]) {
    housing(
      sheet(wall, ...((side < 0 ? [-OUT, -X - 0.1] : [X + 0.1, OUT]) as [number, number])),
      'paint',
      COLORS.housing,
    )
    for (const id of NAMES) {
      const { y, bearing } = SHAFTS[id]
      const [a, b] = [OUT + 0.1, OUT + 17]
      housing(
        tube(bearing.outer + 0.3, bearing.outer + 8, side < 0 ? -b : a, side < 0 ? -a : b).translate(
          0,
          y,
          0,
        ),
        'paint',
        COLORS.housing,
      )
    }
  }
  for (const z of [-74, 74])
    housing(box(-OUT - 16, OUT + 16, h1 - 12, h1 - 0.1, z - 20, z + 20), 'paint', COLORS.housing)

  // --- Covers over the bearings. Two of them let a shaft out, through a seal ---
  const covers = body('covers')
  const bolts = body('bolts')
  const seals = body('seals')
  const SIDES = [-1, 1] as const
  const goesOut = (id: ShaftId, side: number) => (id === 'fast' && side < 0) || (id === 'slow' && side > 0)
  for (const id of NAMES)
    for (const side of SIDES) {
      const { y, r, bearing } = SHAFTS[id]
      const [a, b] = [OUT + 17.2, OUT + 24]
      const end = goesOut(id, side)
      covers(
        tube(end ? r + 5 : 0, bearing.outer + 8, side < 0 ? -b : a, side < 0 ? -a : b).translate(0, y, 0),
        'paint',
        COLORS.cover,
      )
      for (let i = 0; i < 6; i++) {
        const at = (i * PI) / 3 + PI / 6
        bolts(
          new CylinderGeometry(3, 3, 3.4, by(5, 6, 6))
            .rotateZ(PI / 2)
            .translate(
              side * (b + 1.8),
              y + (bearing.outer + 3.5) * sin(at),
              (bearing.outer + 3.5) * cos(at),
            ),
          'dark-steel',
          COLORS.bolt,
        )
      }
      if (end)
        for (const [z1, z2] of [[a + 0.6, b - 0.6]] as const)
          seals(
            tube(bearing.inner + 0.2, r + 4.8, side < 0 ? -z2 : z1, side < 0 ? -z1 : z2).translate(0, y, 0),
            'rubber',
            COLORS.seal,
          )
    }

  // --- Shafts with their gears. Each one turns as a whole ---
  const SEAT = X + 1
  /** Between the shoulder and the bearing, so that the weak corner can be seen */
  const GAP = 3.4
  const ends = { fast: [-134, 84], middle: [-84, 84], slow: [-84, 150] } as const
  const STRIPES = { fast: [-12, 56], middle: [-14, 1], slow: [-56, 2] } as const
  const [first, second] = STAGES
  const shaftOf = (id: ShaftId) => {
    const { r, bearing } = SHAFTS[id]
    const [from, to] = ends[id]
    const shaft = body(`${id}-shaft`)
    const color = COLORS[id]
    // Thinner where the bearings sit. The step is the shoulder that they lean on.
    const line: Line = [
      [from, 0],
      [from, bearing.inner - (from < -100 ? 1.5 : 0)],
      ...(from < -100
        ? ([
            [-SEAT - 36, bearing.inner - 1.5],
            [-SEAT - 36, bearing.inner],
          ] as Line)
        : []),
      [-SEAT, bearing.inner],
      [-SEAT, r + 3],
      [SEAT, r + 3],
      [SEAT, bearing.inner],
      ...(to > 100
        ? ([
            [SEAT + 36, bearing.inner],
            [SEAT + 36, bearing.inner - 1.5],
          ] as Line)
        : []),
      [to, bearing.inner - (to > 100 ? 1.5 : 0)],
      [to, 0],
    ]
    shaft(turned(line), 'paint', color)
    // A white line along the shaft, to count its turns
    const [x1, x2] = STRIPES[id]
    shaft(box(x1, x2, -1.6, 1.6, r + 2.5, r + 3.6), 'paint', 0xffffff)
  }
  for (const id of NAMES) shaftOf(id)
  const keys = body('keys', 'key-fast')
  keys(
    box(-130, -106, SHAFTS.fast.bearing.inner - 5, SHAFTS.fast.bearing.inner + 2, -3.5, 3.5),
    'dark-steel',
    COLORS.key,
  )
  body('keys', 'key-slow')(
    box(108, 146, SHAFTS.slow.bearing.inner - 6, SHAFTS.slow.bearing.inner + 3.5, -6, 6),
    'dark-steel',
    COLORS.key,
  )
  const hub = (id: ShaftId) => SHAFTS[id].r + 3.05
  const gears = [
    ['first-pinion', 'fast', first, 0],
    ['first-gear', 'middle', first, 1],
    ['second-pinion', 'middle', second, 0],
    ['second-gear', 'slow', second, 1],
  ] as const
  for (const [part, id, stage, which] of gears) {
    const add = body(part)
    add(
      gear(
        stage.teeth[which],
        stage.module,
        stage.wide - which * 2,
        which ? -stage.hand : stage.hand,
        which,
        hub(id),
      ).translate(stage.x, 0, 0),
      'paint',
      COLORS[id],
      28,
    )
    // A white mark on each large gear, to count the turns
    if (which)
      add(
        new CylinderGeometry(5, 5, stage.wide - 1, by(6, 16, 24))
          .rotateZ(PI / 2)
          .translate(stage.x, 0, ((stage.teeth[which] * stage.module) / 2) * 0.78),
        'paint',
        0xffffff,
      )
  }

  // --- Bearings: the outer ring stands, the inner ring turns with the shaft, and the balls roll between them ---
  for (const id of NAMES) {
    const { y, bearing } = SHAFTS[id]
    const { inner: r1, outer: r2, wide, balls } = bearing
    const mid = (r1 + r2) / 2
    const size = (r2 - r1) * 0.29
    const at = (side: number) => side * (SEAT + GAP + wide / 2)
    const still = body('bearings', `${id}-outer`)
    const inside = body('bearings', `${id}-inner`)
    const rolling = body('balls', `${id}-balls`)
    for (const side of SIDES) {
      const [a, b] = [at(side) - wide / 2, at(side) + wide / 2]
      still(tube(mid + size * 0.62, r2, a, b).translate(0, y, 0), 'machined', COLORS.ring)
      inside(tube(r1 + 0.1, mid - size * 0.62, a, b), 'machined', COLORS.ring)
      for (let i = 0; i < balls; i++) {
        const angle = (i / balls) * 2 * PI
        rolling(
          new SphereGeometry(size, by(5, 14, 20), by(4, 9, 14)).translate(
            at(side),
            mid * sin(angle),
            mid * cos(angle),
          ),
          'machined',
          COLORS.ball,
        )
      }
      if (tier !== 'low')
        for (const x of [-1, 1])
          rolling(
            tube(mid - 1.4, mid + 1.4, at(side) + x * size * 0.86 - 0.6, at(side) + x * size * 0.86 + 0.6),
            'brass',
            COLORS.cage,
          )
    }
  }

  // --- Oil: it stands low, and the large gear carries it up ---
  const oil = body('oil', 'oil', { unshaded: true })
  const G = 0.4
  oil(box(-X + G, X - G, low + G, OIL, -Z + G, -0.5), 'glass', COLORS.oil)
  oil(box(-X + G, X - G, low + G, OIL, -0.35, Z - G), 'glass', COLORS.oil)
  const drops = body('drops', 'drops', { unshaded: true })
  for (const { angle, r, x } of DROPS.filter((_, i) => i % by(3, 1, 1) === 0))
    drops(
      new SphereGeometry(2.6, by(5, 8, 12), by(3, 6, 8)).translate(x, r * sin(angle), r * cos(angle)),
      'plastic',
      COLORS.drop,
    )

  // --- What nobody can see: how the teeth push, and where cracks start ---
  const arrow = (from: Vector3, way: Vector3, length: number, thick: number) => {
    const head = thick * 3.4
    return [
      new CylinderGeometry(thick, thick, length - head, by(8, 12, 18)).translate(0, (length - head) / 2, 0),
      new ConeGeometry(thick * 2.2, head, by(10, 16, 24)).translate(0, length - head / 2, 0),
    ].map((piece) => {
      const up = new Vector3(0, 1, 0)
      const angle = up.angleTo(way)
      const axis = up.clone().cross(way).normalize()
      return piece
        .applyQuaternion(new Quaternion().setFromAxisAngle(axis, angle))
        .translate(from.x, from.y, from.z)
    })
  }
  const push = body('push', 'push', { unshaded: true })
  for (const [i, stage] of STAGES.entries()) {
    const driver = SHAFTS[i ? 'middle' : 'fast'].y
    const meet = driver - (stage.teeth[0] * stage.module) / 2
    // The driving gear pushes the driven one along with its own turning. At its lowest point, that is -z when it turns
    // in the positive direction. An arrow to the back ends where the gears meet, and one to the front begins there.
    const way = -Math.sign(TURNS[i ? 'middle' : 'fast'])
    const [long, thick] = i ? [82, 4.4] : [52, 3.2]
    const beside = stage.x + (i ? 1 : -1) * (stage.wide / 2 + (i ? 5 : 7))
    for (const piece of arrow(
      new Vector3(beside, meet, way < 0 ? long : 0),
      new Vector3(0, 0, way),
      long,
      thick,
    ))
      push(piece, 'paint', COLORS.push)
  }
  const spots = {
    fast: body('weak-spots', 'weak-fast', { unshaded: true }),
    middle: body('weak-spots', 'weak-middle', { unshaded: true }),
    slow: body('weak-spots', 'weak-slow', { unshaded: true }),
  }
  const mark = (id: ShaftId, x: number, r: number, thick = 1.8) =>
    spots[id](
      new TorusGeometry(r, thick, by(3, 10, 14), round).rotateY(PI / 2).translate(x, 0, 0),
      'paint',
      COLORS.weak,
    )
  for (const id of NAMES)
    for (const side of SIDES) mark(id, side * (SEAT + 1.7), SHAFTS[id].bearing.inner + 1.3, 1.7)
  mark('fast', -SEAT - 36, SHAFTS.fast.bearing.inner - 0.4)
  mark('slow', SEAT + 36, SHAFTS.slow.bearing.inner - 0.4)

  const at = (id: ShaftId) => new Vector3(0, SHAFTS[id].y * S, 0)
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {}
    const put = (id: ShaftId, names: readonly string[], turns = TURNS[id]) => {
      for (const name of names)
        made[name] = { position: at(id), rotation: turn('x', phase * turns * 2 * PI) }
    }
    put('fast', ['fast-shaft', 'key-fast', 'first-pinion', 'fast-inner', 'weak-fast'])
    put('middle', ['middle-shaft', 'first-gear', 'second-pinion', 'middle-inner', 'weak-middle'])
    put('slow', ['slow-shaft', 'key-slow', 'second-gear', 'slow-inner', 'weak-slow', 'drops'])
    for (const id of NAMES) put(id, [`${id}-balls`], ballTurns(id))
    return made
  }
  return { bodies, pose, frames: FRAMES }
}
