// A pipe that gets narrow and wide again, with three glass tubes that show the pressure. Slices of water run through
// it. Each has the same volume, so it gets long and thin in the throat. The numbers are in venturi-meter-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  LatheGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import {
  FRAMES,
  levels,
  radiusAt,
  SHAPE,
  SLICES,
  sliceAt,
  speedAt,
  STILL,
  TAPS,
} from './venturi-meter-motion.ts'

const { PI, cos, sin, min } = Math
/** One millimeter of the meter, in meters of the model. */
const S = 0.0009
const WALL = 6
const COLORS = {
  pipe: 0x9aa7b3,
  narrow: 0x7f95ab,
  throat: 0xc07a3a,
  wide: 0x8fa58f,
  chamber: 0x5d6b78,
  hole: 0x1f2a36,
  bolt: 0x4a535d,
  glass: 0xdfeaf2,
  water: 0x2f7fd0,
  slice: 0x3f9be0,
  board: 0xf2efe6,
  tick: 0x2b333c,
  foot: 0x4d5a66,
  arrow: 0xc4453a,
}
type Line = [x: number, y: number][]

export function build(tier: Tier): StudySource {
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const round = by(20, 44, 72)
  const bodies: Body[] = []
  const body = (part: string, name = part, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, crease = 35) =>
      // The edges are found in millimeters. In meters, points that are close would count as one
      void made.pieces.push({
        geometry: toCreasedNormals(geometry, (crease * PI) / 180).scale(S, S, S),
        surface,
        color,
        smooth: true,
      })
  }
  /** Turned around the pipe. The outline is a list of places along the pipe and radii. */
  const turned = (line: Line) =>
    new LatheGeometry(
      line.map(([x, r]) => new Vector2(r, x)),
      round,
    ).rotateZ(-PI / 2)
  /** A piece of the wall, with the radius of the bore at both ends. */
  const wall = (from: number, to: number) => {
    const [a, b] = [radiusAt(from), radiusAt(to)]
    return turned([
      [from, a],
      [from, a + WALL],
      [to, b + WALL],
      [to, b],
      [from, a],
    ])
  }
  /** Pieces that touch leave a gap that nobody sees. */
  const GAP = 0.15
  const box = (x: number, y1: number, y2: number, z: number, wide: number, deep: number) =>
    new BoxGeometry(wide, y2 - y1, deep).translate(x, (y1 + y2) / 2, z)
  const rod = (radius: number, y1: number, y2: number, x: number, z = 0, sides = by(10, 18, 28)) =>
    new CylinderGeometry(radius, radius, y2 - y1, sides).translate(x, (y1 + y2) / 2, z)

  // --- The pipe, from left to right ---
  const { pipe, start, narrow, neck, wide, full, end } = SHAPE
  const FLANGE = { out: 54, thick: 12 }
  const ends = body('pipe-ends')
  const flange = (from: number, to: number, x1: number, x2: number) =>
    turned([
      [from, pipe],
      [from, x1 < x2 ? FLANGE.out : pipe + WALL],
      [x1, x1 < x2 ? FLANGE.out : pipe + WALL],
      [x1, x1 < x2 ? pipe + WALL : FLANGE.out],
      [to, x1 < x2 ? pipe + WALL : FLANGE.out],
      [to, pipe],
      [from, pipe],
    ])
  ends(flange(start, narrow - GAP, start + FLANGE.thick, narrow), 'machined', COLORS.pipe)
  ends(flange(full + GAP, end, end - FLANGE.thick, full), 'machined', COLORS.pipe)
  body('narrowing-cone')(wall(narrow, neck - GAP), 'machined', COLORS.narrow)
  body('throat')(wall(neck, wide - GAP), 'brass', COLORS.throat)
  body('widening-cone')(wall(wide, full - GAP), 'machined', COLORS.wide)
  const bolts = body('bolts')
  for (const x of [start + FLANGE.thick / 2, end - FLANGE.thick / 2])
    for (let i = 0; i < 6; i++) {
      const a = (PI * (2 * i + 1)) / 6
      bolts(
        new CylinderGeometry(4, 4, FLANGE.thick + 12, 6)
          .rotateZ(PI / 2)
          .translate(x, 43 * cos(a), 43 * sin(a)),
        'dark-steel',
        COLORS.bolt,
      )
    }

  // --- Where the pressure is taken: small holes in the wall, a ring chamber around them, and a glass tube ---
  const chambers = body('ring-chambers')
  const holes = body('small-holes', 'small-holes', { unshaded: true })
  const glass = body('glass-tubes', 'glass-tubes', { unshaded: true })
  const foot: Record<string, number> = {}
  for (const [name, x] of Object.entries(TAPS)) {
    const r = radiusAt(x) + WALL + 0.3
    const [out, half] = [r + 13, 9]
    chambers(
      turned([
        [x - half, r],
        [x - half, out],
        [x + half, out],
        [x + half, r],
        [x + half - 3, r],
        [x + half - 3, out - 3],
        [x - half + 3, out - 3],
        [x - half + 3, r],
        [x - half, r],
      ]),
      'machined',
      COLORS.chamber,
    )
    const count = by(4, 8, 8)
    for (let i = 0; i < count; i++) {
      const a = (2 * PI * i) / count
      // Those in the front half would hang in the air when the wall is cut away
      if (sin(a) > 0.01) continue
      holes(
        new CylinderGeometry(1.7, 1.7, WALL + 1, 10)
          .translate(0, radiusAt(x) + WALL / 2, 0)
          .rotateX(a)
          .translate(x, 0, 0),
        'dark-steel',
        COLORS.hole,
      )
    }
    foot[name] = out
    const tube = new LatheGeometry(
      [
        [5.2, out + 0.3],
        [6.6, out + 0.3],
        [6.6, STILL + 30],
        [5.2, STILL + 30],
        [5.2, out + 0.3],
      ].map(([a, b]) => new Vector2(a, b)),
      by(12, 20, 32),
    ).translate(x, 0, 0)
    glass(tube, 'glass', COLORS.glass)
    // One millimeter tall at the start. The motion makes it as tall as the pressure asks for
    body('water-columns', `water-${name}`, { unshaded: true })(rod(4.6, 0, 100, 0), 'paint', COLORS.water)
  }

  // --- A board behind the tubes, with a line for every 20 mm ---
  const board = body('board')
  board(box((TAPS.inlet + TAPS.outlet) / 2, 52, STILL + 24, -13, 296, 4), 'paint', COLORS.board)
  for (let y = 62; y <= STILL + 10; y += 20) {
    const isLong = (STILL - y) % 100 === 0
    board(
      box((TAPS.inlet + TAPS.outlet) / 2, y - 0.6, y + 0.6, -10.8, isLong ? 284 : 270, 0.5),
      'dark-steel',
      COLORS.tick,
    )
  }
  // Two brackets carry it, from the rings to its lower edge
  for (const x of [TAPS.inlet, TAPS.outlet]) board(box(x, 40, 51.8, -13, 12, 4), 'dark-steel', COLORS.foot)

  // --- Feet under the pipe ends ---
  const feet = body('feet')
  for (const x of [start + 24, end - 24]) {
    feet(box(x, -78, -pipe - WALL - 0.4, 0, 14, 40), 'paint', COLORS.foot)
    feet(box(x, -84, -78.2, 0, 34, 84), 'paint', COLORS.foot)
  }

  // --- Slices of water, stored 1 mm long and 1 mm in radius ---
  for (let i = 0; i < SLICES; i++)
    body('water-slices', `slice-${i}`, { unshaded: true })(
      new CylinderGeometry(1, 1, 1, round).rotateZ(PI / 2),
      'paint',
      COLORS.slice,
    )

  const arrow = body('flow-arrow', 'flow-arrow', { unshaded: true })
  arrow(
    new CylinderGeometry(4, 4, 34, by(8, 16, 24)).rotateZ(PI / 2).translate(start - 45, 0, 0),
    'paint',
    COLORS.arrow,
  )
  arrow(
    new ConeGeometry(10, 18, by(10, 20, 32)).rotateZ(-PI / 2).translate(start - 19, 0, 0),
    'paint',
    COLORS.arrow,
  )

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const all = new Vector3(1, 1, 1)
  const pose = (phase: number): Record<string, Pose> => {
    const speed = speedAt(phase)
    const heights = levels(speed)
    const poses: Record<string, Pose> = { 'flow-arrow': { scale: speed > 0.02 ? all : none } }
    for (const name of Object.keys(TAPS) as (keyof typeof TAPS)[]) {
      const from = foot[name]! + 0.6
      poses[`water-${name}`] = {
        position: new Vector3(TAPS[name], from, 0).multiplyScalar(S),
        scale: new Vector3(1, (heights[name] - from) / 100, 1),
      }
    }
    for (let i = 0; i < SLICES; i++) {
      const slice = sliceAt(i, phase)
      if (!slice) {
        poses[`slice-${i}`] = { scale: none, position: new Vector3((phase < 0.5 ? start : end) * S, 0, 0) }
        continue
      }
      const { from, to } = slice
      // It must not stick through the wall at its narrow end
      const radius = min(radiusAt(from), radiusAt(to)) - 0.6
      poses[`slice-${i}`] = {
        position: new Vector3(((from + to) / 2) * S, 0, 0),
        scale: new Vector3(to - from, radius, radius),
      }
    }
    return poses
  }
  return { bodies, pose, frames: FRAMES }
}
