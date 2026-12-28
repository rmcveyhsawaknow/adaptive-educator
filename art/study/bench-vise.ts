// A woodworker's vise at the front of a bench, in its real size. The cut takes away the near half of the bench and the
// vise, so the screw and its nut can be seen. How it moves is in bench-vise-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Color,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import { BOARD, boardAt, FACE, gapAt, pathAt, PITCH, pushAt, REACH, turnAt } from './bench-vise-motion.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { crisp, limb, type Place } from './shapes.ts'

const { PI, cos, sin, floor } = Math

const COLORS = {
  bench: 0xcf9d63,
  iron: 0x3c6a86,
  steel: 0xb9c0c6,
  nut: 0xc99a3a,
  lining: 0xe0bc85,
  pine: 0xf0d49a,
  handle: 0x8f5a34,
  path: 0x2f6fb5,
  push: 0xd23b2a,
}
type Range = readonly [number, number]

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const round = by(14, 26, 40)
  const bodies: Body[] = []
  const body = (part: string, name = part, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, grain = false) =>
      void made.pieces.push({
        geometry: crisp(geometry),
        surface,
        color,
        smooth: true,
        tint: grain ? streaks : undefined,
      })
  }
  const streaks = (p: Vector3, target: Color) => {
    const n = sin(floor((p.y + 0.4 * p.x) * 260) * 12.9898) * 43758.5453
    return target.multiplyScalar(0.94 + 0.08 * (n - floor(n)))
  }
  const block = (x: Range, y: Range, z: Range, parts: [number, number, number] = [1, 1, 1]) =>
    new BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0], ...parts).translate(
      (x[0] + x[1]) / 2,
      (y[0] + y[1]) / 2,
      (z[0] + z[1]) / 2,
    )
  /** A round bar along x. */
  const bar = (x: Range, radius: number, y: number, z = 0, sides = round) =>
    new CylinderGeometry(radius, radius, x[1] - x[0], sides)
      .rotateZ(PI / 2)
      .translate((x[0] + x[1]) / 2, y, z)
  /** A plate from x to x with round holes for bars along x. */
  const plate = (
    x: Range,
    y: Range,
    z: Range,
    holes: readonly (readonly [y: number, z: number, r: number])[],
  ) => {
    const shape = new Shape()
    shape.moveTo(-z[1], y[0]).lineTo(-z[0], y[0]).lineTo(-z[0], y[1]).lineTo(-z[1], y[1]).closePath()
    for (const [hy, hz, r] of holes) shape.holes.push(new Path().absarc(-hz, hy, r, 0, 2 * PI, true))
    return new ExtrudeGeometry(shape, { depth: x[1] - x[0], bevelEnabled: false, curveSegments: round / 2 })
      .rotateY(PI / 2)
      .translate(x[0], 0, 0)
  }

  /** The height of the screw, under the top of the bench. */
  const LEVEL = -0.115
  const RODS = 0.075
  const holes = [
    [LEVEL, 0, 0.0165],
    [LEVEL, -RODS, 0.0088],
    [LEVEL, RODS, 0.0088],
  ] as const

  // --- What stays: the bench, the frame with the fixed jaw, and the nut ---
  const bench = body('bench')
  const fine: [number, number, number] = [by(4, 14, 24), by(3, 10, 16), 1]
  bench(block([-0.33, -0.0005], [-0.055, 0], [-0.19, 0.19], fine), 'wood', COLORS.bench, true)
  bench(
    block([-0.33, -0.27], [-0.3, -0.0555], [-0.19, -0.12], [4, by(4, 20, 34), 1]),
    'wood',
    COLORS.bench,
    true,
  )
  const frame = body('fixed-jaw')
  frame(plate([0, 0.004], [-0.17, -0.004], [-0.115, 0.115], holes), 'paint', COLORS.iron)
  frame(plate([-0.014, -0.0006], [-0.17, -0.056], [-0.115, 0.115], holes), 'paint', COLORS.iron)
  frame(block([-0.2, -0.0145], [-0.066, -0.0555], [-0.05, 0.05]), 'paint', COLORS.iron)
  for (const z of [-1, 1])
    frame(
      block([-0.2, -0.0145], [-0.145, -0.0665], z < 0 ? [-0.05, -0.04] : [0.04, 0.05]),
      'paint',
      COLORS.iron,
    )
  const lining = body('fixed-jaw', 'lining')
  lining(plate([0.0045, FACE], [-0.165, -0.002], [-0.11, 0.11], holes), 'wood', COLORS.lining, true)
  body('nut')(
    plate([-0.19, -0.14], [LEVEL - 0.027, LEVEL + 0.027], [-0.0395, 0.0395], [[LEVEL, 0, 0.0128]]),
    'brass',
    COLORS.nut,
  )

  // --- What slides: the other jaw with its two rods. Drawn with the face of its lining at x = 0 ---
  const jaw = body('moving-jaw')
  jaw(
    plate([0, 0.0115], [-0.165, -0.002], [-0.11, 0.11], [[LEVEL, 0, 0.0145]]),
    'wood',
    COLORS.lining,
    true,
  )
  jaw(plate([0.012, 0.034], [-0.17, -0.004], [-0.115, 0.115], [[LEVEL, 0, 0.0145]]), 'paint', COLORS.iron)
  const rods = body('rods')
  for (const z of [-RODS, RODS]) rods(bar([-0.27, 0.02], 0.0082, LEVEL, z), 'machined', COLORS.steel)

  // --- What turns: the screw and the handle. Drawn around x at the height of the screw ---
  const screw = body('screw')
  screw(bar([-0.275, -0.004], 0.0098, 0), 'machined', COLORS.steel)
  screw(bar([-0.0045, 0.0345], 0.0138, 0), 'machined', COLORS.steel)
  const each = by(9, 16, 24)
  const count = Math.round((0.262 / PITCH) * each)
  const ridge = Array.from({ length: count + 1 }, (_, i): Place => {
    const turn = (i / each) * 2 * PI
    return [-0.27 + (i / each) * PITCH, 0.0102 * cos(turn), 0.0102 * sin(turn)]
  })
  screw(limb(ridge, 0.0023, by(4, 5, 7)), 'machined', COLORS.steel)
  const HUB = 0.054
  screw(bar([0.035, HUB - 0.0125], 0.0205, 0), 'machined', COLORS.steel)
  screw(bar([HUB + 0.0125, HUB + 0.018], 0.0205, 0), 'machined', COLORS.steel)
  for (const y of [-1, 1])
    screw(block([HUB - 0.013, HUB + 0.013], [-0.02, 0.02], y < 0 ? [-0.019, -0.0085] : [0.0085, 0.019]), 'machined', COLORS.steel) // prettier-ignore
  const handle = body('handle')
  handle(new CylinderGeometry(0.0078, 0.0078, 2 * REACH, round).translate(HUB, 0, 0), 'wood', COLORS.handle)
  for (const y of [-REACH, REACH])
    handle(new SphereGeometry(0.0135, round, by(8, 14, 22)).translate(HUB, y, 0), 'wood', COLORS.handle)

  // --- The board, the path of the hand and the arrows ---
  body('board')(
    block(
      [FACE + 0.0004, FACE + BOARD.thick - 0.0004],
      [BOARD.low, BOARD.high],
      [-BOARD.wide / 2, BOARD.wide / 2],
      [1, by(6, 26, 44), 1],
    ),
    'wood',
    COLORS.pine,
    true,
  )
  const path = body('hand-path', 'hand-path', { unshaded: true })
  path(
    new TorusGeometry(REACH + 0.02, 0.0022, by(5, 7, 10), by(30, 54, 80)).rotateY(PI / 2),
    'paint',
    COLORS.path,
  )
  // An arrowhead on the ring, at its top, that points the way the hand goes
  path(
    new ConeGeometry(0.009, 0.024, round).rotateX(PI / 2).translate(0, REACH + 0.02, 0.012),
    'paint',
    COLORS.path,
  )
  /** An arrow along x that ends at 0. */
  const arrow = (part: string) => {
    const add = body('push', part, { unshaded: true })
    const way = part === 'push-left' ? 1 : -1
    add(new ConeGeometry(0.013, 0.026, round).rotateZ(-way * (PI / 2)).translate(-way * 0.013, 0, 0), 'paint', COLORS.push) // prettier-ignore
    add(bar(way > 0 ? [-0.06, -0.0265] : [0.0265, 0.06], 0.0055, 0), 'paint', COLORS.push)
  }
  arrow('push-left')
  arrow('push-right')

  const X = new Vector3(1, 0, 0)
  const size = (n: number) => new Vector3(Math.max(n, 1e-3), Math.max(n, 1e-3), Math.max(n, 1e-3))
  const pose = (phase: number): Record<string, Pose> => {
    const face = FACE + gapAt(phase)
    const slide = { position: new Vector3(face, 0, 0) }
    const turning = {
      position: new Vector3(face, LEVEL, 0),
      // Seen from the handle, against x, it goes with the clock
      rotation: new Quaternion().setFromAxisAngle(X, 0.42 - (turnAt(phase) % (2 * PI))),
    }
    return {
      'moving-jaw': slide,
      rods: slide,
      screw: turning,
      handle: turning,
      board: { position: new Vector3(0, boardAt(phase), 0) },
      'hand-path': { position: new Vector3(face + HUB, LEVEL, 0), scale: size(pathAt(phase)) },
      'push-left': { position: new Vector3(FACE - 0.001, 0.03, 0), scale: size(pushAt(phase)) },
      'push-right': {
        position: new Vector3(FACE + BOARD.thick + 0.001, 0.03, 0),
        scale: size(pushAt(phase)),
      },
    }
  }
  return { bodies, pose, frames: by(120, 180, 240) }
}
