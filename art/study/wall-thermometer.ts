// A thermometer for the garden, about 26 cm high: a glass tube with a bulb of red liquid, on a board with a scale. The
// tube stands on the y axis, and the cut goes through its middle. How the liquid moves is in wall-thermometer-motion.ts.
import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  PlaneGeometry,
  Shape,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import { numberBars } from './digits.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { FOOT, heightOf, lengthAt, SCALE } from './wall-thermometer-motion.ts'

const { PI, asin, cos, sin } = Math

const COLORS = {
  board: 0xf2ecdc,
  ink: 0x22262b,
  glass: 0xdcebf2,
  liquid: 0xc8322b,
  metal: 0xa9b0b5,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name = part) => {
    const made: Body = { part, name, pieces: [] }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number) =>
      void made.pieces.push({ geometry, surface, color })
  }
  const around = by(20, 40, 72)
  /** Turns a closed outline of points (distance from the middle, height) into a solid. */
  const turned = (outline: readonly (readonly [number, number])[]) =>
    new LatheGeometry(
      [...outline, outline[0]!].map(([r, y]) => new Vector2(r, y)),
      around,
    )
  /** Points on a ball around the axis, from one angle to another. -90 degrees is its lowest point. */
  const arc = (radius: number, y: number, from: number, to: number, count = by(8, 14, 24)) =>
    Array.from({ length: count + 1 }, (_, i) => {
      const at = from + ((to - from) * i) / count
      return [Math.max(0, radius * cos(at)), y + radius * sin(at)] as const
    })

  // --- Glass: a bulb below, and a tube with a narrow hole ---
  const BULB = { y: -0.0915, outer: 0.0145, inner: 0.0122 }
  const TUBE = { outer: 0.0068, inner: 0.0036, top: 0.121 }
  const SEAM = -0.0785
  const angle = (radius: number, reach: number) => PI / 2 - asin(reach / radius)
  body('bulb')(
    turned([
      ...arc(BULB.outer, BULB.y, -PI / 2, angle(BULB.outer, TUBE.outer)),
      [TUBE.outer, SEAM - 0.0002],
      [TUBE.inner, SEAM - 0.0002],
      ...arc(BULB.inner, BULB.y, angle(BULB.inner, TUBE.inner), -PI / 2),
    ]),
    'glass',
    COLORS.glass,
  )
  body('tube')(
    turned([
      [TUBE.inner, SEAM + 0.0002],
      [TUBE.outer, SEAM + 0.0002],
      ...arc(TUBE.outer, TUBE.top, 0, PI / 2, by(4, 8, 12)),
      [0, TUBE.top - 0.004],
      [TUBE.inner, TUBE.top - 0.006],
    ]),
    'glass',
    COLORS.glass,
  )

  // --- Liquid: the store in the bulb, and the thread in the tube ---
  const reach = TUBE.inner - 0.0003
  body('store')(
    turned([
      ...arc(BULB.inner - 0.0003, BULB.y, -PI / 2, angle(BULB.inner - 0.0003, reach)),
      [reach, FOOT - 0.0001],
      [0, FOOT - 0.0001],
    ]),
    'paint',
    COLORS.liquid,
  )
  // One meter long here. The pose makes it as long as the liquid stands.
  body('thread')(
    new CylinderGeometry(reach, reach, 1, by(10, 20, 32)).translate(0, 0.5, 0),
    'paint',
    COLORS.liquid,
  )

  // --- A metal cup that guards the bulb ---
  const CUP = { outer: 0.0205, wall: 0.0014, low: -0.1125, high: -0.0765 }
  body('guard')(
    turned([
      [0, CUP.low],
      [CUP.outer - 0.005, CUP.low],
      [CUP.outer, CUP.low + 0.005],
      [CUP.outer, CUP.high],
      [CUP.outer - CUP.wall, CUP.high],
      [CUP.outer - CUP.wall, CUP.low + 0.0055],
      [CUP.outer - 0.0055, CUP.low + CUP.wall],
      [0, CUP.low + CUP.wall],
    ]),
    'machined',
    COLORS.metal,
  )

  // --- The board close behind the tube, with a hole to hang it up. It ends above the cup ---
  const [BACK, FACE] = [-0.0156, -0.0078]
  const plate = new Shape()
  const [wide, low, high, round] = [0.044, -0.07, 0.15, 0.012]
  plate.moveTo(-wide + round, low)
  plate.lineTo(wide - round, low)
  plate.absarc(wide - round, low + round, round, -PI / 2, 0)
  plate.lineTo(wide, high - round)
  plate.absarc(wide - round, high - round, round, 0, PI / 2)
  plate.lineTo(-wide + round, high)
  plate.absarc(-wide + round, high - round, round, PI / 2, PI)
  plate.lineTo(-wide, low + round)
  plate.absarc(-wide + round, low + round, round, PI, 1.5 * PI)
  plate.holes.push(new Path().absarc(0, 0.139, 0.0035, 0, 2 * PI, true) as Path)
  const board = body('board')
  board(
    new ExtrudeGeometry(plate, {
      depth: FACE - BACK,
      bevelEnabled: false,
      curveSegments: by(5, 10, 18),
    }).translate(0, 0, BACK),
    'paint',
    COLORS.board,
  )

  // --- Two holders for the tube, and an arm for the cup ---
  const holders = body('holders')
  for (const y of [-0.063, 0.108]) {
    holders(
      turned([
        [TUBE.outer + 0.0002, y],
        [TUBE.outer + 0.0016, y],
        [TUBE.outer + 0.0016, y + 0.005],
        [TUBE.outer + 0.0002, y + 0.005],
      ]),
      'machined',
      COLORS.metal,
    )
    const deep = -(TUBE.outer + 0.001) - FACE
    holders(
      new BoxGeometry(0.0055, 0.005, deep).translate(0, y + 0.0025, FACE + deep / 2),
      'machined',
      COLORS.metal,
    )
  }
  // A strip behind the board goes down to the cup.
  const behind = -CUP.outer - 0.0002
  holders(
    new BoxGeometry(0.012, 0.056, 0.0012).translate(0, -0.072, behind - 0.0006),
    'machined',
    COLORS.metal,
  )
  holders(
    new BoxGeometry(0.012, 0.02, BACK - behind).translate(0, -0.055, (BACK + behind) / 2),
    'machined',
    COLORS.metal,
  )

  // --- The scale ---
  const scale = body('scale')
  const line = (long: number, thick: number) =>
    tier === 'low' ? new PlaneGeometry(long, thick) : new BoxGeometry(long, thick, 0.0006)
  const Z = FACE + 0.0004
  for (let degrees = SCALE.from; degrees <= SCALE.to; degrees += 2) {
    const long = degrees % 20 === 0 ? 0.013 : degrees % 10 === 0 ? 0.0095 : 0.0055
    const thick = degrees % 10 === 0 ? 0.0011 : 0.0006
    for (const side of [-1, 1])
      scale(
        line(long, thick).translate(side * (0.0085 + long / 2), heightOf(degrees), Z),
        'paint',
        COLORS.ink,
      )
    if (degrees % 20) continue
    const text = String(degrees)
    const tall = 0.0125
    for (const bar of numberBars(tier, text, {
      x: 0.0235,
      y: heightOf(degrees),
      z: Z,
      tall: text.length > 2 ? 0.0095 : tall,
      thick: 0.0016,
    }))
      scale(bar, 'paint', COLORS.ink)
  }

  const pose = (phase: number): Record<string, Pose> => ({
    thread: { position: new Vector3(0, FOOT, 0), scale: new Vector3(1, lengthAt(phase), 1) },
  })
  return { bodies, pose, frames: 48 }
}
