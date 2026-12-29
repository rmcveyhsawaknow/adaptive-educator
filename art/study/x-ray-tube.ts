// An X-ray tube of the kind that William Coolidge made in 1913, in its lead case, over a test block and a plate. The
// numbers and the motion are in x-ray-tube-motion.ts.
import { CatmullRomCurve3, CylinderGeometry, Shape, SphereGeometry, Vector3 } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, workshop } from './parts.ts'
import {
  BAR,
  BARS,
  BLOCK,
  electronAt,
  ELECTRONS,
  hasPicture,
  HIT,
  isHot,
  LEAD,
  LOST,
  lostAt,
  PLATE,
  rayAt,
  RAYS,
  spotGlows,
  STOPPED,
  type Spot,
} from './x-ray-tube-motion.ts'

const { PI, cos, sin } = Math
const COLORS = {
  lead: 0x7b838b,
  glass: 0xe4f1f5,
  window: 0x9fc3b2,
  steel: 0xb9c0c6,
  dark: 0x4a5056,
  cold: 0x8d8f92,
  hot: 0xff8a2b,
  copper: 0xc0723f,
  tungsten: 0x7d8790,
  spot: 0xff5a1f,
  water: 0x3f86c9,
  cable: 0x2c3035,
  electron: 0x2f6fd0,
  ray: 0xf4c21f,
  gel: 0xf0c9b4,
  bone: 0xf4eedd,
  plate: 0xdfe4e8,
  picture: 0x33383e,
  base: 0x5b6670,
}
const AXIS = 0.13

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, lathe, bar, tube, block } = workshop(tier)
  const round = by(20, 48, 90)

  // --- The lead case: six plates, with an opening below the target ---
  const lead = body('case')
  const [wide, thick, long] = [0.078, 0.005, 0.17]
  const [left, right] = [-0.065, 0.105]
  const slot = [0.0085, 0.0405] as const
  const middle = (left + right) / 2
  lead(
    block(long, thick, wide, 0.001).translate(middle, LEAD.top + thick / 2, 0),
    'dark-steel',
    COLORS.lead,
  )
  for (const z of [-1, 1])
    lead(
      block(long, LEAD.top - LEAD.bottom - 0.0006, thick, 0.001).translate(
        middle,
        (LEAD.top + LEAD.bottom) / 2,
        z * (wide / 2 - thick / 2),
      ),
      'dark-steel',
      COLORS.lead,
    )
  for (const x of [left + thick / 2, right - thick / 2])
    lead(ringPlate(0.0135).translate(x, AXIS, 0), 'dark-steel', COLORS.lead)
  for (const [a, b] of [
    [left, slot[0]],
    [slot[1], right],
  ] as const)
    lead(
      block(b - a, thick, wide, 0.001).translate((a + b) / 2, LEAD.bottom - thick / 2, 0),
      'dark-steel',
      COLORS.lead,
    )
  for (const z of [-1, 1])
    lead(
      block(slot[1] - slot[0] - 0.0006, thick, 0.022, 0.001).translate(
        (slot[0] + slot[1]) / 2,
        LEAD.bottom - thick / 2,
        z * (wide / 2 - 0.011),
      ),
      'dark-steel',
      COLORS.lead,
    )

  function ringPlate(hole: number) {
    const [w, h] = [wide / 2 - thick - 0.0004, (LEAD.top - LEAD.bottom) / 2 - 0.0004]
    const shape = new Shape()
    shape.moveTo(-w, -h)
    shape.lineTo(w, -h)
    shape.lineTo(w, h)
    shape.lineTo(-w, h)
    shape.lineTo(-w, -h)
    const gap = new Shape()
    gap.absarc(0, 0, hole, 0, 2 * PI, true)
    shape.holes.push(gap)
    return extruded(shape, thick, 0, by(10, 20, 30)).rotateY(PI / 2)
  }

  // --- The glass, turned around x, with narrow ends ---
  const outline: [number, number][] = []
  const inside: [number, number][] = []
  const steps = by(6, 12, 20)
  const ends = [-0.058, 0.074] as const
  const [neck, belly, glass] = [0.0105, 0.025, 0.0013]
  for (const end of [0, 1] as const)
    for (let i = 0; i <= steps; i++) {
      const t = end === 0 ? i / steps : 1 - i / steps
      const grow = (1 - cos(t * PI)) / 2
      const along = end === 0 ? ends[0] + t * 0.022 : ends[1] - t * 0.022
      outline.push([neck + (belly - neck) * grow, along])
      inside.push([neck - glass + (belly - neck) * grow, along])
    }
  body('glass', 'glass', true)(
    lathe([...outline, ...inside.reverse(), outline[0]!], round)
      .rotateZ(-PI / 2)
      .translate(0, AXIS, 0),
    'glass',
    COLORS.glass,
  )
  body('window')(
    new CylinderGeometry(0.0095, 0.0095, 0.0014, by(16, 32, 52)).translate(HIT[0], AXIS - belly - 0.001, 0),
    'machined',
    COLORS.window,
  )

  // --- The side that gives electrons: a cup with a coiled wire ---
  const cup = body('cup')
  cup(
    lathe(
      [
        [0, -0.05],
        [0.0062, -0.05],
        [0.0098, -0.043],
        [0.0098, -0.0285],
        [0.0078, -0.0285],
        [0.0062, -0.035],
        [0, -0.035],
      ],
      by(18, 40, 64),
    )
      .rotateZ(-PI / 2)
      .translate(0, AXIS, 0),
    'machined',
    COLORS.steel,
  )
  cup(
    new CylinderGeometry(0.0088, 0.0088, 0.0075, by(16, 32, 52))
      .rotateZ(PI / 2)
      .translate(-0.0545, AXIS, 0),
    'machined',
    COLORS.steel,
  )
  for (const z of [-1, 1])
    cup(bar([-0.0352, AXIS, z * 0.0052], [-0.0302, AXIS, z * 0.0052], 0.0005), 'machined', COLORS.steel)
  const turns = 7
  const coil = new CatmullRomCurve3(
    Array.from({ length: turns * 6 + 1 }, (_, i) => {
      const a = (i / 6) * 2 * PI
      return new Vector3(
        -0.0302 + 0.0015 * cos(a),
        AXIS + 0.0015 * sin(a),
        -0.0052 + (0.0104 * i) / (turns * 6),
      )
    }),
  )
  const wire = () => tube(coil, 0.00042, by(42, 110, 220), by(4, 6, 9))
  body('filament', 'filament-cold')(wire(), 'machined', COLORS.cold)
  body('filament', 'filament-hot')(wire(), 'paint', COLORS.hot)
  const cable = body('cable')
  cable(
    tube(
      new CatmullRomCurve3([
        new Vector3(-0.0585, AXIS, 0),
        new Vector3(-0.075, AXIS, 0),
        new Vector3(-0.091, AXIS - 0.012, -0.006),
        new Vector3(-0.096, AXIS - 0.05, -0.02),
        new Vector3(-0.096, 0.012, -0.03),
      ]),
      0.0056,
      by(18, 40, 70),
      by(8, 14, 22),
    ),
    'rubber',
    COLORS.cable,
  )

  // --- The side that stops them: copper with a slanted face, a target plate, and water behind it ---
  const face: readonly [number, number][] = [
    [0.0175, 0.0125],
    [0.0325, -0.0125],
  ]
  const slab = new Shape()
  slab.moveTo(...face[0]!)
  slab.lineTo(...face[1]!)
  slab.lineTo(0.062, -0.0125)
  slab.lineTo(0.062, 0.0125)
  slab.lineTo(...face[0]!)
  const copper = body('copper')
  copper(extruded(slab, 0.019, 0.001).translate(0, AXIS, 0), 'machined', COLORS.copper)
  copper(bar([0.062, AXIS, 0], [0.112, AXIS, 0], 0.0082, 0.0082, by(14, 30, 48)), 'machined', COLORS.copper)
  const tilt = Math.atan2(face[1]![1] - face[0]![1], face[1]![0] - face[0]![0])
  // The plate is wider than the copper, so that its edge and the glowing spot can be seen from the front
  const [outX, outY] = [-sin(-tilt) * 0.0012, -cos(tilt) * 0.0012]
  body('target')(
    block(0.018, 0.0026, 0.0245, 0.0003)
      .rotateZ(tilt)
      .translate(0.025 + outX, AXIS + outY, 0),
    'machined',
    COLORS.tungsten,
  )
  body('target', 'spot')(
    block(0.0066, 0.0031, 0.0251, 0.0003)
      .rotateZ(tilt)
      .translate(0.025 + outX, AXIS + outY, 0),
    'paint',
    COLORS.spot,
  )
  const water = body('water')
  water(
    new CylinderGeometry(0.0125, 0.0125, 0.012, by(16, 34, 54)).rotateZ(PI / 2).translate(0.118, AXIS, 0),
    'brass',
    0xc9a24a,
  )
  for (const z of [-1, 1]) {
    water(bar([0.118, AXIS, z * 0.006], [0.118, AXIS + 0.034, z * 0.006], 0.0032), 'rubber', COLORS.water)
  }

  // --- What the X-rays are for: a block with two bars, over a plate ---
  body('soft')(
    block(0.082, BLOCK.top - BLOCK.bottom, 0.05, 0.004).translate(
      0.0245,
      (BLOCK.top + BLOCK.bottom) / 2,
      0,
    ),
    'rubber',
    COLORS.gel,
  )
  const hard = body('hard')
  for (const x of BARS)
    hard(
      bar([x, BAR.y, -0.0225], [x, BAR.y, 0.0225], BAR.radius, BAR.radius, by(14, 28, 44)),
      'bone',
      COLORS.bone,
    )
  body('plate')(
    block(0.13, 0.005, 0.064, 0.001).translate(0.0245, PLATE - 0.0033, 0),
    'paint',
    COLORS.plate,
  )
  const image = body('picture')
  const shadow = (x: number, side: number) => {
    const edge = x + side * BAR.radius
    return HIT[0] + ((edge - HIT[0]) * (HIT[1] - PLATE)) / (HIT[1] - BAR.y)
  }
  const [from, to] = [-0.034, 0.083]
  const stripes = [
    [from, shadow(BARS[0], -1)],
    [shadow(BARS[0], 1), shadow(BARS[1], -1)],
    [shadow(BARS[1], 1), to],
  ] as const
  for (const [a, b] of stripes)
    image(
      block(b - a, 0.0006, 0.058, 0.0001).translate((a + b) / 2, PLATE - 0.0003, 0),
      'paint',
      COLORS.picture,
    )

  const stand = body('stand')
  stand(block(0.24, 0.008, 0.11, 0.003).translate(0.012, 0.004, 0), 'paint', COLORS.base)
  for (const x of [-0.05, 0.094])
    stand(bar([x, 0.008, -0.03], [x, LEAD.bottom - 0.0054, -0.03], 0.004), 'dark-steel', COLORS.dark)
  for (const x of [-0.013, 0.062])
    for (const z of [-0.021, 0.021])
      stand(bar([x, 0.0162, z], [x, BLOCK.bottom - 0.0004, z], 0.0013), 'dark-steel', COLORS.dark)

  // --- What moves ---
  ELECTRONS.forEach((_, i) =>
    body('electrons', `electron-${i}`, true)(
      new SphereGeometry(0.0015, by(7, 14, 24), by(5, 10, 16)),
      'paint',
      COLORS.electron,
    ),
  )
  const goals = [
    ...RAYS.map((x) => [x, PLATE + 0.0018] as const),
    ...STOPPED.map((x) => [x, BAR.y + BAR.radius] as const),
  ]
  const ray = (name: string) =>
    body('rays', name, true)(new SphereGeometry(0.0021, by(7, 14, 24), by(5, 10, 16)), 'paint', COLORS.ray)
  goals.forEach((_, i) => ray(`ray-${i}`))
  LOST.forEach((_, i) => ray(`lost-${i}`))

  const shown = (yes: boolean): Pose => (yes ? { scale: new Vector3(1, 1, 1) } : HIDDEN)
  const placed = (spot: Spot | null): Pose =>
    spot ? { position: new Vector3(...spot), scale: new Vector3(1, 1, 1) } : HIDDEN
  const pose = (phase: number): Record<string, Pose> => {
    const poses: Record<string, Pose> = {
      'filament-cold': shown(!isHot(phase)),
      'filament-hot': shown(isHot(phase)),
      spot: shown(spotGlows(phase)),
      picture: shown(hasPicture(phase)),
    }
    ELECTRONS.forEach((_, i) => (poses[`electron-${i}`] = placed(electronAt(phase, i))))
    goals.forEach(([x, end], i) => (poses[`ray-${i}`] = placed(rayAt(phase, x, end))))
    LOST.forEach((_, i) => (poses[`lost-${i}`] = placed(lostAt(phase, i))))
    return poses
  }
  return { bodies, pose, frames: 200, jumps: [0.05, 0.07, 0.36, 0.4, 0.72, 0.94] }
}
