// A hollow wing section on the balance of a wind tunnel, with threads of smoke. The cut runs with the wind through the
// middle of the wing. The skin has a back and a front half with a face of its own, a little on each side of the cut.
// The flow, the angles and the times are in wing-in-the-wind-motion.ts.
import {
  BoxGeometry,
  CylinderGeometry,
  ConeGeometry,
  ExtrudeGeometry,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, turned, workshop } from './parts.ts'
import {
  angleAt,
  ANGLES,
  ARROW,
  arrowsAt,
  FRAMES,
  heightAt,
  JUMPS,
  MEASURED,
  outline,
  pressureAt,
  showsPressure,
  smokeAt,
  smokeLine,
  stalledLine,
  WHIRLS,
  type Angle,
  type Spot,
} from './wing-in-the-wind-motion.ts'

const { cos, max, PI, sin } = Math
/** Half the width of the wing, the thickness of its skin, and the floor of the tunnel */
const WIDE = 0.085
const SKIN = 0.0013
const FLOOR = -0.105
const COLORS = {
  skin: 0xe3a857,
  spar: 0x8b97a3,
  tubeTop: 0x2f6fb0,
  tubeBelow: 0xb8401f,
  hole: 0x20262c,
  post: 0x6f7b86,
  floor: 0x46525d,
  balance: 0xe0b23c,
  smoke: 0x3f6fae,
  whirl: 0xe2574c,
  lift: 0x1f8f4a,
  drag: 0x8a4fc0,
  low: 0x3d8fe0,
  high: 0xf08a24,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, bar } = workshop(tier)
  const flat = (spots: readonly Spot[]) => spots.map(([x, y]) => new Vector2(x, y))
  /** A shape, made thick from the cut to the ends of the wing, in two halves */
  const halves = (
    add: (geometry: BufferGeometry) => void,
    line: readonly Spot[],
    hole?: readonly Spot[],
    end = WIDE,
  ) => {
    for (const [side, from] of [
      [-1, 0.0004],
      [1, -0.0003],
    ] as const) {
      const shape = new Shape(flat(line))
      if (hole) shape.holes.push(new Path(flat(hole)))
      add(
        new ExtrudeGeometry(shape, { depth: end - from, bevelEnabled: false }).translate(
          0,
          0,
          side < 0 ? -end : from,
        ),
      )
    }
  }

  // --- The wing. It turns as one piece: skin, spar, holes and tubes ---
  const skin = body('skin', 'skin', true)
  // The hollow ends where the two sides of the skin meet.
  const steps = by(12, 24, 40)
  const [front, back] = [-0.0352, 0.082]
  const xs = Array.from(
    { length: steps + 1 },
    (_, i) => front + ((back - front) * (1 - cos((PI * i) / steps))) / 2,
  )
  const hollow: Spot[] = [
    ...xs.map((x): Spot => [x, heightAt(x, 1) - SKIN * (x < -0.033 ? 1.6 : 1)]),
    ...xs.toReversed().map((x): Spot => [x, heightAt(x, -1) + SKIN * (x < -0.033 ? 1.6 : 1)]),
  ]
  halves((geometry) => skin(geometry, 'plastic', COLORS.skin), outline(by(60, 120, 200)), hollow)
  const spar = body('spar', 'spar', true)
  for (const x of [-0.004, 0.034])
    halves(
      (geometry) => spar(geometry, 'dark-steel', COLORS.spar),
      [
        [x, heightAt(x, -1) + SKIN],
        [x + 0.0025, heightAt(x + 0.0025, -1) + SKIN],
        [x + 0.0025, heightAt(x + 0.0025, 1) - SKIN],
        [x, heightAt(x, 1) - SKIN],
      ],
    )
  const [holes, tubes] = [body('holes'), body('tubes')]
  const HOLES = [
    ...[-0.03, -0.018, 0.012, 0.027, 0.052, 0.07].map((x) => ({ x, side: 1 as const })),
    ...[-0.026, 0.016, 0.044, 0.062].map((x) => ({ x, side: -1 as const })),
  ]
  const AT = -0.006
  HOLES.forEach(({ x, side }, i) => {
    const y = heightAt(x, side)
    const slope = (heightAt(x + 0.001, side) - heightAt(x - 0.001, side)) / 0.002
    const lean = turned('z', Math.atan(slope))
    // Dark dots mark the holes on both halves. The tubes start at those in the back half.
    holes(
      new CylinderGeometry(0.0011, 0.0011, 0.0005, by(6, 10, 16))
        .applyQuaternion(lean)
        .translate(x, y + side * 0.0001, AT),
      'rubber',
      COLORS.hole,
    )
    const inner = y - side * 0.0048
    const color = side > 0 ? COLORS.tubeTop : COLORS.tubeBelow
    const r = 0.0009
    tubes(bar([x, y - side * SKIN * 0.5, AT], [x, inner, AT], r, r, by(5, 8, 12)), 'plastic', color)
    tubes(
      bar([x, inner, AT], [x, inner, -WIDE - 0.022 - (i % 5) * 0.003], r, r, by(5, 8, 12)),
      'plastic',
      color,
    )
  })

  // --- What holds it ---
  const floor = body('floor', 'floor', true)
  floor(new BoxGeometry(0.38, 0.006, 0.2).translate(0.06, FLOOR - 0.003, 0), 'paint', COLORS.floor)
  const posts = body('posts')
  const Z = [-0.055, 0.055]
  for (const z of Z)
    posts(
      new CylinderGeometry(1, 1, -FLOOR + 0.002, by(10, 18, 30))
        .scale(0.007, 1, 0.0026)
        .translate(0, (FLOOR - 0.01) / 2, z),
      'dark-steel',
      COLORS.post,
    )
  const balance = body('balance')
  balance(new BoxGeometry(0.09, 0.03, 0.15).translate(0, FLOOR - 0.021, 0), 'paint', COLORS.balance)
  for (const x of [-0.1, 0.22])
    for (const z of [-0.08, 0.08])
      balance(new BoxGeometry(0.014, 0.03, 0.014).translate(x, FLOOR - 0.021, z), 'paint', COLORS.floor)

  // --- Smoke ---
  /** Puffs in rows. In one lap, each of them moves to the place of the next. */
  const row = (
    part: string,
    name: string,
    lines: readonly (readonly Spot[])[],
    radius: number,
    color: number,
  ) => {
    const add = body(part, name, true)
    const made = bodies.at(-1)!
    const spots: { from: Vector3; way: Vector3 }[] = []
    // One sheet lies right behind the cut, and one in front of the wing. The second is cut away with the front.
    for (const z of [-0.0024, WIDE + 0.004])
      for (const line of lines)
        line.slice(0, -1).forEach(([x, y], i) => {
          const [x2, y2] = line[i + 1]!
          spots.push({ from: new Vector3(x, y, z), way: new Vector3(x2 - x, y2 - y, 0) })
          add(new SphereGeometry(radius, by(4, 5, 8), by(2, 3, 6)).translate(x, y, z), 'plastic', color, {
            smooth: true,
          })
        })
    made.laps = 75
    made.morphs = [
      (point) => {
        let near = spots[0]!
        for (const spot of spots)
          if (point.distanceToSquared(spot.from) < point.distanceToSquared(near.from)) near = spot
        return point.clone().add(near.way)
      },
    ]
  }
  const gap = by(0.0205, 0.015, 0.0115)
  const heights = Array.from({ length: Math.floor(0.168 / gap) }, (_, i) => -0.078 + i * gap)
  const thin = (line: readonly Spot[]) => (tier === 'low' ? line.filter((_, i) => i % 2 === 0) : line)
  for (const name of ['small', 'large', 'steep'] as const)
    row(
      'smoke',
      `smoke-${name}`,
      heights.map((height) =>
        thin(name === 'steep' ? stalledLine(height) : smokeLine(height, ANGLES[name])),
      ),
      0.0018,
      COLORS.smoke,
    )
  row(
    'whirls',
    'whirls',
    WHIRLS.flatMap(({ x, y, wide, high, sense }) =>
      [1, 0.5].map((size) => {
        const count = Math.round((wide * size * 5.4) / by(0.0085, 0.008, 0.007))
        return Array.from({ length: max(4, count) + 1 }, (_, i): Spot => {
          const a = (sense * 2 * PI * i) / max(4, count)
          return [x + wide * size * cos(a), y + high * size * sin(a)]
        })
      }),
    ),
    0.0019,
    COLORS.whirl,
  )

  // --- Arrows ---
  const arrow = (
    add: ReturnType<typeof body>,
    from: Vector3,
    to: Vector3,
    radius: number,
    color: number,
  ) => {
    const way = to.clone().sub(from)
    const head = Math.min(radius * 4.5, way.length() * 0.55)
    const spin = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize())
    const long = way.length() - head
    add(
      new CylinderGeometry(radius, radius, long, by(6, 10, 16))
        .translate(0, long / 2, 0)
        .applyQuaternion(spin)
        .translate(...from.toArray()),
      'paint',
      color,
    )
    add(
      new ConeGeometry(radius * 2.3, head, by(7, 12, 20))
        .translate(0, long + head / 2, 0)
        .applyQuaternion(spin)
        .translate(...from.toArray()),
      'paint',
      color,
    )
  }
  for (const name of ['small', 'large', 'steep'] as const) {
    const { lift, drag } = MEASURED[name]
    arrow(
      body('lift', `lift-${name}`),
      new Vector3(0, 0.014, 0),
      new Vector3(0, 0.014 + lift * ARROW.lift, 0),
      0.0024,
      COLORS.lift,
    )
    arrow(
      body('drag', `drag-${name}`),
      new Vector3(0.112, 0, 0),
      new Vector3(0.112 + drag * ARROW.drag, 0, 0),
      0.0024,
      COLORS.drag,
    )
  }
  // Pressure on the skin at 10 degrees. Below that of the still air the arrows point away from the skin.
  const pressures = body('pressures')
  const lean = (-ANGLES.large * PI) / 180
  const turn = (x: number, y: number) =>
    new Vector3(x * cos(lean) - y * sin(lean), x * sin(lean) + y * cos(lean), 0)
  for (const side of [1, -1] as const)
    for (const x of [-0.035, -0.029, -0.019, -0.006, 0.01, 0.028, 0.048, 0.07]) {
      const push = pressureAt(x, side, ANGLES.large)
      const size = Math.abs(push) * 0.0125
      if (size < 0.003) continue
      const y = heightAt(x, side)
      const slope = (heightAt(x + 0.0005, side) - heightAt(x - 0.0005, side)) / 0.001
      const out = turn(-slope * side, side).normalize()
      const skinAt = turn(x, y).addScaledVector(out, 0.0012)
      const far = skinAt.clone().addScaledVector(out, size)
      if (push < 0) arrow(pressures, skinAt, far, 0.0011, COLORS.low)
      else arrow(pressures, far, skinAt, 0.0011, COLORS.high)
    }

  const when = (shown: boolean, pose: Pose = {}): Pose => (shown ? pose : { ...pose, ...HIDDEN })
  const pose = (phase: number): Record<string, Pose> => {
    const wing: Pose = { rotation: turned('z', (-angleAt(phase) * PI) / 180) }
    const [smoke, arrows] = [smokeAt(phase), arrowsAt(phase)]
    const poses: Record<string, Pose> = {
      skin: wing,
      spar: wing,
      holes: wing,
      tubes: wing,
      whirls: when(smoke === 'steep'),
      pressures: when(showsPressure(phase)),
    }
    for (const name of Object.keys(ANGLES) as Angle[]) {
      poses[`smoke-${name}`] = when(smoke === name)
      poses[`lift-${name}`] = when(arrows === name && !showsPressure(phase))
      poses[`drag-${name}`] = when(arrows === name && !showsPressure(phase))
    }
    return poses
  }
  return { bodies: bodies as Body[], pose, frames: FRAMES, jumps: JUMPS }
}
