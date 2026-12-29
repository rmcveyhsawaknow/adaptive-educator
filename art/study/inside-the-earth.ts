// The Earth cut open: crust, plates, mantle and core, with the waves of an earthquake and the slow flow of the mantle.
// What goes where is in inside-the-earth-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Path,
  Shape,
  SphereGeometry,
} from 'three'
import { flow } from './flow-shapes.ts'
import { FRAMES, JUMPS, weightsAt } from './flow.ts'
import { holds, outlines, skin } from './globe.ts'
import {
  CORE,
  FACE,
  INNER,
  point,
  QUAKE,
  R,
  RIDGE,
  SHADOW,
  shown,
  SLAB,
  spot,
  STATIONS,
  THICK,
  VOLCANO,
  WAYS,
} from './inside-the-earth-motion.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, workshop } from './parts.ts'

const { PI, abs, min } = Math
const COLORS = {
  sea: 0x3f87b5,
  land: 0x8fae6b,
  crust: 0x5d4a3c,
  plates: 0x8f9aa3,
  slab: 0x54667a,
  mantle: 0xc8643c,
  outer: 0xf0a832,
  inner: 0xfbe9a6,
  ridge: 0xffd23f,
  volcano: 0x6b5a50,
  quake: 0xfff3c4,
  station: 0x24303a,
  shadow: 0x7b4fb0,
}
const FLOWS = { 'p-waves': 0x14335c, 's-waves': 0xf3e3a0, 'mantle-flow': 0x5c1420 } as const
const RAD = PI / 180

export function build(tier: Tier): StudySource {
  const shop = workshop(tier)
  const { by, bodies, body, extruded } = shop
  const sides = by(48, 96, 180)

  // --- The globe, which the cut opens ---
  body('sea', 'globe', true)(
    new SphereGeometry(R - 0.0006, by(28, 64, 110), by(16, 40, 70)),
    'paint',
    COLORS.sea,
    { smooth: true },
  )
  const all = outlines()
  const land = all.filter((a) => !all.some((b) => a !== b && holds(b, a[0]!)))
  body('land', 'land', true)(
    skin(land, by(15, 10, 5), R + 0.0004, by(60, 12, 3), point),
    'paint',
    COLORS.land,
    { smooth: true },
  )

  // --- The slice, from the outside to the middle. Each layer lies a little in front of the one around it ---
  const isLand = (angle: number) => {
    const turn = ((angle + 540) % 360) - 180
    const right = abs(turn) <= 90
    const latitude = right ? turn : Math.sign(turn) * 180 - turn
    const place = [right ? FACE : FACE + 180, latitude] as const
    return latitude < -78 || all.some((outline) => holds(outline, place))
  }
  const count = by(120, 240, 480)
  /** Where a layer ends below the ground, with a slope between land and sea. */
  const below = (sea: (far: number) => number, ground: number) =>
    Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * 360
      const share = [-3, -2, -1, 0, 1, 2, 3].filter((k) => isLand(angle + k)).length / 7
      const far = min(angle, 360 - angle)
      return spot(angle, R - (1 - share) * sea(far) - share * ground)
    })
  const ring = (inside: readonly (readonly [number, number])[], front: number, outside: number) => {
    const shape = new Shape().absarc(0, 0, outside, 0, 2 * PI)
    const hole = new Path()
    ;[...inside].reverse().forEach(([x, y], i) => hole[i ? 'lineTo' : 'moveTo'](x, y))
    hole.closePath()
    shape.holes.push(hole)
    return new ExtrudeGeometry(shape, {
      depth: 0.004,
      bevelEnabled: false,
      curveSegments: sides / 2,
    }).translate(0, 0, front - 0.004)
  }
  const disk = (radius: number, front: number) =>
    new CylinderGeometry(radius, radius, 0.004, sides / 2 + 12)
      .rotateX(PI / 2)
      .translate(0, 0, front - 0.002)
  body('mantle', 'mantle', true)(disk(R - 0.001, -0.0012), 'ceramic', COLORS.mantle)
  // A plate is thin where it is young, and gets thicker on its way from the ridge
  body('plates', 'plates', true)(
    ring(
      below((far) => 0.0014 + 2 * THICK * min(1, far / 70) ** 0.5, 0.0095),
      -0.0006,
      R - 0.0007,
    ),
    'paint',
    COLORS.plates,
  )
  body('crust', 'crust', true)(
    ring(
      below(() => 0.0011, 0.0032),
      0,
      R - 0.0002,
    ),
    'paint',
    COLORS.crust,
  )
  body('outer-core', 'outer-core', true)(disk(CORE, -0.0006), 'paint', COLORS.outer)
  body('inner-core', 'inner-core', true)(disk(INNER, 0), 'paint', COLORS.inner)

  // --- The plate that sinks ---
  const slab = new Shape()
  const faces = SLAB.map(([x, y], i) => {
    const [a, b] = [SLAB[Math.max(i - 1, 0)]!, SLAB[min(i + 1, SLAB.length - 1)]!]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const half = THICK * 1.05
    const [nx, ny] = [(-(b[1] - a[1]) / long) * half, ((b[0] - a[0]) / long) * half]
    return { left: [x + nx, y + ny] as const, right: [x - nx, y - ny] as const }
  })
  faces.forEach(({ left }, i) => slab[i ? 'lineTo' : 'moveTo'](...left))
  ;[...faces].reverse().forEach(({ right }) => slab.lineTo(...right))
  slab.closePath()
  body('slab', 'slab', true)(extruded(slab, 0.004).translate(0, 0, -0.0016), 'paint', COLORS.slab)

  // --- New floor at the ridge: a wedge of melted rock ---
  const wedge = new Shape()
  ;[
    spot(RIDGE - 6.5, R * 0.9),
    spot(RIDGE - 0.8, R + 0.0006),
    spot(RIDGE + 0.8, R + 0.0006),
    spot(RIDGE + 6.5, R * 0.9),
  ].forEach(([x, y], i) => wedge[i ? 'lineTo' : 'moveTo'](x, y))
  wedge.closePath()
  body('ridge', 'ridge', true)(extruded(wedge, 0.004).translate(0, 0, -0.0014), 'paint', COLORS.ridge)

  // --- On the ground: a volcano, the stations, and the shadow zone ---
  const stand = (angle: number, height: number) => {
    const [x, y] = spot(angle, R + height)
    return { x, y, turn: angle * RAD - PI / 2 }
  }
  const peak = stand(VOLCANO, 0.0042)
  body('volcano', 'volcano', true)(
    new CylinderGeometry(0.0014, 0.0062, 0.0092, by(8, 20, 32))
      .rotateZ(peak.turn)
      .translate(peak.x, peak.y, -0.0022),
    'ceramic',
    COLORS.volcano,
  )
  const stations = body('stations', 'stations', true)
  for (const angle of [
    ...STATIONS.up.map((far) => QUAKE.angle - far),
    ...STATIONS.down.map((far) => QUAKE.angle + far),
  ]) {
    const { x, y, turn } = stand(angle, 0.0058)
    stations(
      new BoxGeometry(0.0052, 0.0044, 0.0044).rotateZ(turn).translate(x, y, 0.001),
      'paint',
      COLORS.station,
    )
    const foot = stand(angle, 0.0018)
    stations(
      new ConeGeometry(0.0016, 0.0044, by(5, 10, 16)).rotateZ(turn + PI).translate(foot.x, foot.y, 0.001),
      'paint',
      COLORS.station,
    )
  }
  const arc = new Shape()
  const [start, end] = [QUAKE.angle - SHADOW[1], QUAKE.angle - SHADOW[0]]
  arc.absarc(0, 0, R + 0.0132, start * RAD, end * RAD, false)
  arc.absarc(0, 0, R + 0.0105, end * RAD, start * RAD, true)
  body('shadow', 'shadow', true)(
    new ExtrudeGeometry(arc, { depth: 0.003, bevelEnabled: false, curveSegments: by(10, 20, 36) }),
    'paint',
    COLORS.shadow,
  )

  // --- The earthquake, and what moves ---
  body('quake', 'quake', true)(
    new IcosahedronGeometry(0.0036, by(0, 1, 1)).translate(QUAKE.at[0], QUAKE.at[1], 0.0042),
    'paint',
    COLORS.quake,
  )
  // The loops need more corners than `flow` gives a line on the low tier
  const round = {
    ...shop,
    by: (low: number, medium: number, high: number) => by(low === 14 ? 44 : low, medium, high),
  }
  for (const [part, color] of Object.entries(FLOWS))
    flow(part === 'mantle-flow' ? round : shop, part, WAYS[part]!, color, 0.0085)

  const pose = (phase: number): Record<string, Pose> =>
    Object.fromEntries(
      Object.keys(FLOWS).flatMap((part): [string, Pose][] =>
        shown(part, phase)
          ? [
              [`${part}-line`, {}],
              [`${part}-heads`, { morphs: weightsAt(phase) }],
            ]
          : [
              [`${part}-line`, HIDDEN],
              [`${part}-heads`, { ...HIDDEN, morphs: weightsAt(phase) }],
            ],
      ),
    )
  return { bodies, pose, frames: FRAMES, jumps: JUMPS }
}
