// A ball in a can of water, a dish that catches what runs over, and a cone as wide and as high as the can. How they move
// is in ball-in-can-motion.ts.
import { ConeGeometry, Shape, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import {
  BOTTOM,
  CAN,
  CONE,
  coneLevelAt,
  DISH,
  dishAt,
  filmAt,
  HIGH,
  levelAt,
  liftAt,
  R,
} from './ball-in-can-motion.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, workshop, type Point } from './parts.ts'

const { PI } = Math
const COLORS = {
  wood: 0x9a6b3c,
  can: 0xe9e4d6,
  mark: 0x3b3a38,
  water: 0x3f97d8,
  dish: 0xe6f3f7,
  ball: 0xf2b22e,
  steel: 0x9aa2a9,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, lathe, bar, block } = workshop(tier)
  const round = by(24, 56, 96)
  /** The back and the front half of a ring or a disk, 1 high, with a small gap at the cut. */
  const halves = (outer: number, inner = 0) =>
    [0, PI].map((turn) => {
      const shape = new Shape()
      shape.absarc(0, 0, outer, 0, PI, false)
      if (inner > 0) shape.absarc(0, 0, inner, PI, 0, true)
      shape.closePath()
      return extruded(shape, 1, 0, round / 2)
        .rotateX(-PI / 2)
        .translate(0, 0.5, -0.0002)
        .rotateY(turn)
    })

  body('board')(block(0.292, 0.0095, 0.168, 0.002).translate(-0.006, 0.00475, 0), 'wood', COLORS.wood)

  // --- Dish and can, each one closed solid that the cut opens ---
  const { r, floor, wall } = DISH
  body('dish')(
    lathe(
      [
        [0, 0.0098],
        [r + 0.0016, 0.0098],
        [r + 0.0016, wall + floor],
        [r, wall + floor],
        [r, floor - 0.0003],
        [0, floor - 0.0003],
      ],
      round,
    ).translate(CAN.x, 0, 0),
    'glass',
    COLORS.dish,
  )
  body('can', 'can', true)(
    lathe(
      [
        [0, floor + 0.0002],
        [CAN.outside, floor + 0.0002],
        [CAN.outside, BOTTOM + HIGH],
        [R, BOTTOM + HIGH],
        [R, BOTTOM - 0.0003],
        [0, BOTTOM - 0.0003],
      ],
      round,
    ).translate(CAN.x, 0, 0),
    'ceramic',
    COLORS.can,
  )
  const marks = body('marks')
  for (const third of [1, 2])
    marks(
      new TorusGeometry(R - 0.0012, 0.0005, by(4, 6, 8), round)
        .rotateX(PI / 2)
        .translate(CAN.x, BOTTOM + (third * HIGH) / 3, 0),
      'paint',
      COLORS.mark,
    )

  // --- Water in the can, in the dish and on the outside of the can ---
  const water = body('water', 'water', true)
  for (const half of halves(R - 0.0009)) water(half, 'glass', COLORS.water)
  const spill = body('spill', 'spill', true)
  for (const half of halves(r - 0.0003, CAN.outside + 0.0003)) spill(half, 'glass', COLORS.water)
  const film = body('spill', 'film', true)
  for (const half of halves(CAN.outside + 0.0014, CAN.outside + 0.0004))
    film(half.translate(0, -1, 0), 'glass', COLORS.water)

  // --- Ball with its rod. Its 0 is the middle of the ball ---
  body('ball')(new SphereGeometry(R - 0.0003, by(28, 56, 96), by(16, 32, 56)), 'paint', COLORS.ball, {
    smooth: true,
  })
  const rod = body('rod')
  rod(bar([0, R - 0.001, 0], [0, R + 0.042, 0], 0.0016), 'machined', COLORS.steel)
  rod(
    new TorusGeometry(0.007, 0.0014, by(5, 8, 12), by(14, 28, 44)).translate(0, R + 0.049, 0),
    'machined',
    COLORS.steel,
  )

  // --- Cone with its point down, on a stand ---
  const slope = 0.0012
  body('cone')(
    lathe(
      [
        [0, BOTTOM - 2.4 * slope],
        [R + slope, BOTTOM + HIGH],
        [R, BOTTOM + HIGH],
        [0, BOTTOM],
      ],
      round,
    ).translate(CONE.x, 0, 0),
    'glass',
    COLORS.dish,
  )
  body('cone-water', 'cone-water', true)(
    new ConeGeometry(R - 0.0003, HIGH, round).rotateX(PI).translate(0, HIGH / 2, 0),
    'glass',
    COLORS.water,
  )
  const stand = body('stand')
  const [ringAt, ring] = [BOTTOM + 0.05, 0.0285]
  stand(
    new TorusGeometry(ring, 0.0017, by(5, 8, 12), by(20, 40, 64))
      .rotateX(PI / 2)
      .translate(CONE.x, ringAt, 0),
    'dark-steel',
    0x4a5056,
  )
  for (const turn of [0.5, 0.5 + (2 * PI) / 3, 0.5 + (4 * PI) / 3]) {
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    const foot: Point = [CONE.x + c * 0.037, 0.0095, s * 0.037]
    stand(bar([CONE.x + c * ring, ringAt, s * ring], foot, 0.0016), 'dark-steel', 0x4a5056)
  }

  const at = (...p: Point) => new Vector3(...p)
  const pose = (phase: number): Record<string, Pose> => {
    const [level, dish, film, cone] = [levelAt(phase), dishAt(phase), filmAt(phase), coneLevelAt(phase)]
    const ball = { position: at(CAN.x, BOTTOM + R + liftAt(phase), 0) }
    return {
      ball,
      rod: ball,
      water: level < 0.0004 ? HIDDEN : { position: at(CAN.x, BOTTOM, 0), scale: at(1, level - 0.0001, 1) },
      spill: dish < 0.0003 ? HIDDEN : { position: at(CAN.x, floor, 0), scale: at(1, dish, 1) },
      film:
        film < 0.02
          ? HIDDEN
          : {
              position: at(CAN.x, BOTTOM + HIGH, 0),
              scale: at(1, film * (BOTTOM + HIGH - floor - dish), 1),
            },
      'cone-water':
        cone < 0.001
          ? HIDDEN
          : { position: at(CONE.x, BOTTOM + 0.0004, 0), scale: at(cone / HIGH, cone / HIGH, cone / HIGH) },
    }
  }
  return { bodies, pose, frames: 320 }
}
