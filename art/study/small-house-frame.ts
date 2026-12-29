// The wooden frame of a small house, 16 by 10 feet. The cut takes away its front half. One inch of the real house is
// 0.0025 m here. How it opens is in small-house-frame-motion.ts.
import { BoxGeometry, ExtrudeGeometry, Shape, Vector3, type BufferGeometry } from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  coverAt,
  deckAt,
  FLOOR,
  marksAt,
  panelsAt,
  PLATE,
  RISE,
  RISER,
  RISERS,
  roofAt,
  RUN,
  SLOPE,
  TREAD,
  wallsAt,
  type Shown,
} from './small-house-frame-motion.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, workshop } from './parts.ts'

/** Meters for one inch. */
const S = 0.0025

const COLORS = {
  ground: 0x9aa58c,
  concrete: 0xb4b8ba,
  treated: 0x9c8f5a,
  joist: 0xd9ab68,
  beam: 0xb67b3f,
  frame: 0xc9853d,
  deck: 0xe6cd9f,
  stud: 0xe3bd84,
  header: 0xb8702f,
  rafter: 0xd49a55,
  ridge: 0xa9632b,
  tie: 0x8fae5d,
  roof: 0x77808a,
  step: 0xcf9a5a,
  rail: 0x4b6a86,
  cover: 0xe8762d,
  rise: 0xd2452f,
  run: 0x2f6fb5,
}

type Range = readonly [number, number]

export function build(tier: Tier): StudySource {
  const { by, bodies, body } = workshop(tier)
  const layer = (part: string, name = part) => {
    const add = body(part, name)
    return (geometry: BufferGeometry, color: number, surface: Surface = 'wood') =>
      add(geometry.scale(S, S, S), surface, color)
  }
  const box = (x: Range, y: Range, z: Range) =>
    new BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]).translate(
      (x[0] + x[1]) / 2,
      (y[0] + y[1]) / 2,
      (z[0] + z[1]) / 2,
    )
  /** A board seen from the front: its outline in x and y, and its thickness along z. */
  const board = (points: readonly (readonly [number, number])[], z: Range, mirror = false) => {
    const list = mirror ? points.map(([x, y]) => [-x, y] as const).reverse() : points
    const shape = new Shape()
    list.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)))
    shape.closePath()
    return new ExtrudeGeometry(shape, { depth: z[1] - z[0], bevelEnabled: false }).translate(0, 0, z[0])
  }
  const END = 60
  const long: Range = [-END, END]

  // --- The ground, the foundation and the sill ---
  layer('ground')(box([-118, 158], [-8, -0.2], [-72, 72]), COLORS.ground, 'cast')
  const foundation = layer('foundation')
  const sill = layer('sill')
  for (const side of [-1, 1]) {
    const across = (a: number, b: number): Range => (side < 0 ? [-b, -a] : [a, b])
    foundation(box(across(88, 96), [0, 25.4], long), COLORS.concrete, 'cast')
    sill(box(across(90.5, 96), [25.6, 27], long), COLORS.treated)
  }

  // --- The floor: a beam on posts, joists, and the frame around the opening ---
  const beam = layer('beam')
  beam(box([-2.2, 2.2], [17.8, 27], long), COLORS.beam)
  for (const z of [-46, 46]) {
    beam(box([-2.7, 2.7], [3.2, 17.7], [z - 2.7, z + 2.7]), COLORS.beam)
    foundation(box([-8, 8], [0, 3], [z - 8, z + 8]), COLORS.concrete, 'cast')
  }
  const joists = layer('joists')
  const deep: Range = [27.1, 34.2]
  /** The opening, between two joists. */
  const HOLE = { x: [-72, -24], z: [-43.2, -12.8] } as const
  for (const z of [-59.2, -44, -28, -12, 4, 20, 36, 52, 59.2]) {
    const thick: Range = [z - 0.75, z + 0.75]
    joists(box([0.1, 94.3], deep, thick), COLORS.joist)
    if (z === -28) {
      joists(box([-94.3, HOLE.x[0] - 1.7], deep, thick), COLORS.joist)
      joists(box([HOLE.x[1] + 1.7, -0.1], deep, thick), COLORS.joist)
    } else joists(box([-94.3, -0.1], deep, thick), COLORS.joist)
  }
  for (const side of [-1, 1]) joists(box(side < 0 ? [-96, -94.5] : [94.5, 96], deep, long), COLORS.joist)
  const opening = layer('opening-frame')
  opening(box([HOLE.x[0] - 1.5, HOLE.x[0]], deep, HOLE.z), COLORS.frame)
  opening(box([HOLE.x[1], HOLE.x[1] + 1.5], deep, HOLE.z), COLORS.frame)

  // --- The panels on the joists, with the opening left free ---
  const deck = layer('floor-panels')
  const top: Range = [34.35, FLOOR]
  deck(box([-96, 96], top, [-END, HOLE.z[0]]), COLORS.deck)
  deck(box([-96, 96], top, [HOLE.z[1], END]), COLORS.deck)
  deck(box([-96, HOLE.x[0]], top, [HOLE.z[0] + 0.05, HOLE.z[1] - 0.05]), COLORS.deck)
  deck(box([HOLE.x[1], 96], top, [HOLE.z[0] + 0.05, HOLE.z[1] - 0.05]), COLORS.deck)
  const cover = layer('hole-cover')
  cover(box([-77, -19], [FLOOR + 0.1, FLOOR + 1.1], [-47, -9]), COLORS.cover)
  // The word HOLE, made of flat bars: from x and z, to x and z, on a grid of 4 by 6
  const strokes = [
    [0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3],
    [7, 0, 11, 0], [7, 6, 11, 6], [7, 0, 7, 6], [11, 0, 11, 6],
    [14, 0, 14, 6], [14, 6, 18, 6],
    [21, 0, 21, 6], [21, 0, 25, 0], [21, 3, 24, 3], [21, 6, 25, 6],
  ] as const // prettier-ignore
  strokes.forEach(([x0, z0, x1, z1], i) => {
    const at = (x: number) => -48 + (x - 12.5) * 2
    const level = FLOOR + 1.3 + (i % 3) * 0.02
    cover(box([at(x0) - 0.9, at(x1) + 0.9], [FLOOR + 1.15, level], [-28 + (z0 - 3) * 3 - 0.9, -28 + (z1 - 3) * 3 + 0.9]), 0xffffff, 'paint') // prettier-ignore
  })

  // --- Two side walls that carry the roof. The right one has a doorway ---
  const walls = layer('walls')
  const header = layer('door-header')
  const DOOR: Range = [-47, -9]
  const studs: Range = [FLOOR + 1.7, FLOOR + 94]
  for (const side of [-1, 1]) {
    const across: Range = side < 0 ? [-96, -92.5] : [92.5, 96]
    const right = side > 0
    if (right) {
      walls(box(across, [FLOOR + 0.1, FLOOR + 1.6], [-END, DOOR[0] - 3.1]), COLORS.stud)
      walls(box(across, [FLOOR + 0.1, FLOOR + 1.6], [DOOR[1] + 3.1, END]), COLORS.stud)
    } else walls(box(across, [FLOOR + 0.1, FLOOR + 1.6], long), COLORS.stud)
    walls(box(across, [FLOOR + 94.1, FLOOR + 95.5], long), COLORS.stud)
    walls(box(across, [FLOOR + 95.6, PLATE], long), COLORS.stud)
    for (const z of [-59.2, -44, -28, -12, 4, 20, 36, 52, 59.2]) {
      if (right && z > DOOR[0] - 4 && z < DOOR[1] + 4) {
        walls(box(across, [FLOOR + 90, FLOOR + 94], [z - 0.75, z + 0.75]), COLORS.stud)
        continue
      }
      walls(box(across, studs, [z - 0.75, z + 0.75]), COLORS.stud)
    }
    if (!right) continue
    for (const [z, out] of [
      [DOOR[0], -1],
      [DOOR[1], 1],
    ] as const) {
      const at = (a: number, b: number): Range => (out < 0 ? [z - b, z - a] : [z + a, z + b])
      header(box(across, [FLOOR + 0.1, FLOOR + 82.4], at(0, 1.45)), COLORS.header)
      walls(box(across, [FLOOR + 0.1, FLOOR + 94], at(1.55, 3)), COLORS.stud)
    }
    header(box(across, [FLOOR + 82.5, FLOOR + 89.8], [DOOR[0] - 1.45, DOOR[1] + 1.45]), COLORS.header)
  }

  // --- The roof: rafters in pairs, the ridge between them, and the joists that tie the walls ---
  // Two tones, so that boards behind one another can be told apart
  const DARK: Record<number, number> = { [COLORS.rafter]: 0x9a6430, [COLORS.tie]: 0x64803c }
  const tone = (color: number, i: number) => (i % 2 ? color : DARK[color]!)
  const PAIRS = [-59.2, -36, -12, 12, 36, 59.2]
  const HIGH = 6.15
  const under = (x: number) => PLATE + 0.1 + (92.5 - x) * SLOPE
  const outline = [
    [0.8, under(0.8)],
    [92.5, under(92.5)],
    [96.1, under(92.5)],
    [96.1, under(96.1)],
    [108, under(108)],
    [108, under(108) + HIGH],
    [0.8, under(0.8) + HIGH],
  ] as const
  const rafters = layer('rafters')
  const ties = layer('ceiling-joists')
  for (const [i, z] of PAIRS.entries()) {
    const thick: Range = [z - 0.75, z + 0.75]
    for (const mirror of [false, true]) rafters(board(outline, thick, mirror), tone(COLORS.rafter, i))
    const beside: Range = z < 0 ? [z + 0.85, z + 2.35] : [z - 2.35, z - 0.85]
    ties(box([-93.5, 93.5], [PLATE + 0.1, PLATE + 5.6], beside), tone(COLORS.tie, i))
  }
  layer('ridge')(box([-0.7, 0.7], [under(0) + HIGH - 7.6, under(0) + HIGH], [-62, 62]), COLORS.ridge)
  const roof = layer('roof-panels')
  const skin = [
    [0.9, under(0.9) + HIGH + 0.2],
    [109, under(109) + HIGH + 0.2],
    [109, under(109) + HIGH + 1.4],
    [0.9, under(0.9) + HIGH + 1.4],
  ] as const
  for (const mirror of [false, true]) roof(board(skin, [-62, 62], mirror), COLORS.roof, 'ceramic')

  // --- Rise and run, drawn in front of a pair of rafters on the side that stays ---
  const AT: Range = [-9.4, -8.4]
  layer('rise-mark')(box([-1.2, 1.2], [PLATE, PLATE + RISE], AT), COLORS.rise, 'paint')
  layer('run-mark')(box([1.3, RUN], [PLATE - 1.2, PLATE + 1.2], AT), COLORS.run, 'paint')

  // --- Steps to the doorway: three saw-toothed boards, four treads, and a rail on each side ---
  const stairs = layer('stringers')
  const treads = layer('treads')
  const rail = layer('handrail')
  const teeth: (readonly [number, number])[] = [[97.8, FLOOR - RISER - 1.6]]
  for (let k = 0; k < RISERS - 1; k++) {
    const y = FLOOR - RISER * (k + 1)
    const x = RUN + TREAD * k
    teeth.push([x + TREAD, y - 1.6])
    teeth.push([x + TREAD, k < RISERS - 2 ? y - RISER - 1.6 : 0])
    treads(box([x + 0.2, x + TREAD + 1], [y - 1.5, y], [-47, -9]), COLORS.step)
  }
  teeth.push([124, 0], [97.8, 18])
  // The outline has to run counterclockwise
  teeth.reverse()
  for (const z of [-45, -28, -11]) stairs(board(teeth, [z - 0.75, z + 0.75]), COLORS.beam)
  // A board on the foundation holds the upper ends of the stringers
  stairs(box([96.05, 97.7], [17.5, FLOOR - RISER - 1.6], [-47, -9]), COLORS.joist)
  for (const z of [-47.8, -8.2]) {
    const thick: Range = [z - 0.7, z + 0.7]
    rail(box([98, 100.5], [0, 68], thick), COLORS.rail)
    rail(box([131.5, 134], [0, 44.5], thick), COLORS.rail)
    for (const [low, high] of [[68.1, 71.5], [48, 49.6]] as const)
      rail(board([[97, low], [135, low - 26.4], [135, high - 26.4], [97, high]], [z - 1.2, z + 1.2]), COLORS.rail) // prettier-ignore
  }

  const lifted = ({ up, size }: Shown, middle: number): Pose =>
    size < 0.002
      ? { position: new Vector3(0, (up + middle) * S, 0), ...HIDDEN }
      : {
          position: new Vector3(0, (up + middle * (1 - size)) * S, 0),
          scale: new Vector3(size, size, size),
        }
  const mark = (size: number): Pose => lifted({ up: 0, size }, PLATE)
  const pose = (phase: number): Record<string, Pose> => {
    const [panels, frame, wall, floor] = [panelsAt, roofAt, wallsAt, deckAt].map((at) => at(phase))
    return {
      'roof-panels': lifted(panels!, PLATE + 30),
      rafters: lifted(frame!, PLATE + 30),
      ridge: lifted(frame!, PLATE + 30),
      'ceiling-joists': lifted(frame!, PLATE + 30),
      walls: lifted(wall!, FLOOR + 48),
      'door-header': lifted(wall!, FLOOR + 48),
      'floor-panels': lifted(floor!, FLOOR),
      'hole-cover': { position: new Vector3(0, coverAt(phase) * S, 0) },
      'rise-mark': mark(marksAt(phase)),
      'run-mark': mark(marksAt(phase)),
    }
  }
  return { bodies, pose, frames: by(100, 160, 200) }
}
