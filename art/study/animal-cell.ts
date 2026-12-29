// An animal cell that builds a protein and sends it out. The cut takes away the front half of the cell and of its sacs.
// What moves is in animal-cell-motion.ts.
import {
  ExtrudeGeometry,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import {
  CELL,
  cargoAt,
  copyAt,
  copyScale,
  copyTurn,
  ER,
  erAt,
  finishedAt,
  firstVesicle,
  GATE,
  GOLGI,
  grownAt,
  LEAVE,
  NUCLEUS,
  RIBOSOME_OUT,
  SEAT,
  secondAt,
  secondVesicle,
  staysAt,
  VESICLE,
  type Spot,
} from './animal-cell-motion.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, workshop, type Point } from './parts.ts'
import { insideOut } from './shapes.ts'

const { cos, PI, sin, sqrt } = Math
const COLORS = {
  cell: 0xeccdb6,
  nucleus: 0xb9a3d8,
  pore: 0x6f55a0,
  nucleolus: 0x7a5fae,
  dna: 0x5d6f86,
  copy: 0xe58a2e,
  er: 0x6fa8d8,
  smooth: 0x9cc6e6,
  ribosome: 0x2f7f78,
  golgi: 0xe3b23c,
  mito: 0xd9694a,
  fold: 0xf0a58c,
  lysosome: 0x7cab4b,
  enzyme: 0x4b6f28,
  track: 0x9aa3ab,
  pump: 0x4f63b8,
  vesicle: 0xf2dc9a,
  protein: 0xd03f78,
  tag: 0x3fa652,
}
const RAD = PI / 180

export function build(tier: Tier): StudySource {
  const { by, bodies, body, lathe, bar, tube } = workshop(tier)
  const sphere = (r: number, w = by(8, 18, 28), h = by(6, 12, 20)) => new SphereGeometry(r, w, h)
  const shellOf = (r: number, wall: number, w?: number, h?: number) => [
    sphere(r, w, h),
    insideOut(sphere(r - wall, w, h)),
  ]

  // --- Cell membrane
  const cell = body('cell-membrane')
  const round = [by(20, 56, 96), by(12, 34, 60)] as const
  for (const inner of [false, true]) {
    const less = inner ? 0.0018 : 0
    const wall = new SphereGeometry(1, ...round).scale(CELL.x - less, CELL.y - less, CELL.z - less)
    cell((inner ? insideOut(wall) : wall).translate(0, CELL.at, 0), 'membrane', COLORS.cell, {
      smooth: true,
    })
  }

  // --- Nucleus
  const envelope = body('nuclear-envelope')
  for (const wall of shellOf(NUCLEUS.r, 0.0016, by(14, 40, 64), by(10, 28, 44)))
    envelope(wall.translate(NUCLEUS.x, NUCLEUS.y, 0), 'membrane', COLORS.nucleus, { smooth: true })
  const pores = by(12, 26, 34)
  for (let i = 0; i <= pores; i++) {
    const up = 1 - (2 * (i + 0.5)) / pores
    const turn = i * PI * (3 - sqrt(5))
    const out = sqrt(Math.max(0, 1 - up * up))
    // The last one is the pore that the copy of the gene goes through.
    const way = i === pores ? new Vector3(1, 0, 0) : new Vector3(out * cos(turn), up, out * sin(turn))
    if (i < pores && (Math.abs(way.z) < 0.12 || way.x > 0.93)) continue
    const ring = new TorusGeometry(i === pores ? 0.0036 : 0.0024, 0.0011, by(3, 6, 8), by(7, 14, 22))
    ring.lookAt(way)
    const at = way.clone().multiplyScalar(NUCLEUS.r - 0.0006)
    envelope(ring.translate(NUCLEUS.x + at.x, NUCLEUS.y + at.y, at.z), 'membrane', COLORS.pore)
  }
  body('nucleolus')(
    sphere(0.0095).translate(NUCLEUS.x - 0.012, NUCLEUS.y - 0.011, -0.011),
    'muscle',
    COLORS.nucleolus,
  )
  const thread: Point[] = Array.from({ length: by(24, 40, 60) }, (_, i, all = by(24, 40, 60)) => {
    const t = i / (all - 1)
    return [
      NUCLEUS.x + 0.023 * sin(2 * PI * 2.3 * t + 0.4) * (0.55 + 0.45 * cos(2 * PI * 1.1 * t)),
      NUCLEUS.y + 0.023 * cos(2 * PI * 3.1 * t),
      -0.008 - 0.012 * (0.5 + 0.5 * sin(2 * PI * 1.7 * t)),
    ]
  })
  body('dna')(tube(smoothPath(thread), 0.0011, by(50, 130, 220)), 'plastic', COLORS.dna)

  // --- Flat, hollow sacs, bent around a point
  const outline = (r: number, a0: number, a1: number, half: number, Kind: typeof Shape | typeof Path) => {
    const made = new Kind()
    const n = by(6, 20, 36)
    const at = (a: number, d: number, s = 0): [number, number] => [
      (r + d) * cos(a) - s * sin(a),
      (r + d) * sin(a) + s * cos(a),
    ]
    const spots: [number, number][] = []
    for (let i = 0; i <= n; i++) spots.push(at(a0 + ((a1 - a0) * i) / n, half))
    const ends = by(2, 6, 10)
    for (let i = 1; i < ends; i++)
      spots.push(at(a1, half * cos((PI * i) / ends), half * sin((PI * i) / ends)))
    for (let i = n; i >= 0; i--) spots.push(at(a0 + ((a1 - a0) * i) / n, -half))
    for (let i = 1; i < ends; i++)
      spots.push(at(a0, -half * cos((PI * i) / ends), -half * sin((PI * i) / ends)))
    made.moveTo(...spots[0]!)
    for (const spot of spots.slice(1)) made.lineTo(...spot)
    made.closePath()
    return made
  }
  const sac = (
    x: number,
    y: number,
    r: number,
    a0: number,
    a1: number,
    thick: number,
    wall: number,
    deep: number,
  ) => {
    const parts: BufferGeometry[] = []
    const ring = outline(r, a0, a1, thick / 2, Shape) as Shape
    ring.holes.push(outline(r, a0, a1, thick / 2 - wall, Path))
    const extrude = (shape: Shape, depth: number, z: number) =>
      parts.push(
        new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 4 }).translate(x, y, z),
      )
    extrude(ring, 2 * deep, -deep)
    extrude(outline(r, a0, a1, thick / 2, Shape) as Shape, wall, -deep - wall)
    extrude(outline(r, a0, a1, thick / 2, Shape) as Shape, wall, deep)
    return parts
  }
  const rough = body('rough-er')
  const ribosomes = body('ribosomes')
  const grain = by(0.0017, 0.0015, 0.0014)
  ER.radii.forEach((r, k) => {
    for (const side of [1, -1]) {
      const [a0, a1] = side > 0 ? [ER.from, ER.to] : [-ER.to, -ER.from]
      const deep = 0.034 - 0.003 * k
      for (const part of sac(NUCLEUS.x, NUCLEUS.y, r, a0 * RAD, a1 * RAD, ER.thick, ER.wall, deep))
        rough(part, 'membrane', COLORS.er)
      const [across, rows] = [by(4, 8, 11), by(2, 4, 6)]
      for (let i = 0; i < across; i++)
        for (let j = 0; j < rows; j++) {
          const a = a0 + ((i + 0.5 + (j % 2 ? 0.25 : -0.25)) / across) * (a1 - a0)
          if (k === 2 && side > 0 && j === 0 && Math.abs(a - SEAT) < 9) continue
          const [px, py] = erAt(a, r + ER.thick / 2 + grain * 0.7)
          ribosomes(
            sphere(grain, by(5, 7, 9), by(3, 5, 6)).translate(px, py, -0.003 - (j * deep) / rows),
            'muscle',
            COLORS.ribosome,
          )
        }
    }
  })
  // The ribosome of this story: a small and a large part, on the outer sac
  const [sx, sy] = erAt(SEAT, RIBOSOME_OUT)
  const active = body('ribosomes', 'active')
  const lean = (geometry: BufferGeometry) => geometry.rotateZ(SEAT * RAD).translate(sx, sy, 0)
  active(lean(sphere(1).scale(0.0034, 0.0056, 0.0052)), 'muscle', COLORS.ribosome)
  active(lean(sphere(1).scale(0.0022, 0.0044, 0.0042).translate(0.0056, 0, 0)), 'muscle', COLORS.ribosome)

  const net = body('smooth-er')
  const pipe = (...way: Point[]) =>
    net(tube(smoothPath(way), 0.0034, by(8, 20, 32)), 'membrane', COLORS.smooth)
  const [low] = [erAt(-ER.to, ER.radii[1]!)]
  pipe(
    [low[0], low[1] + 0.001, -0.006],
    [-0.052, 0.049, -0.008],
    [-0.066, 0.043, -0.01],
    [-0.082, 0.047, -0.012],
  )
  pipe([-0.066, 0.043, -0.01], [-0.058, 0.034, -0.014], [-0.043, 0.031, -0.018], [-0.03, 0.036, -0.02])
  pipe([-0.052, 0.049, -0.008], [-0.045, 0.04, -0.016], [-0.036, 0.036, -0.02], [-0.03, 0.036, -0.02])
  pipe([-0.082, 0.047, -0.012], [-0.08, 0.037, -0.018], [-0.069, 0.032, -0.02], [-0.058, 0.034, -0.014])

  const stack = body('golgi')
  GOLGI.radii.forEach((r, i) => {
    const half = GOLGI.half + 2 * i
    for (const part of sac(
      GOLGI.x,
      GOLGI.y,
      r,
      (180 - half) * RAD,
      (180 + half) * RAD,
      GOLGI.thick,
      GOLGI.wall,
      0.028 - 0.001 * i,
    ))
      stack(part, 'membrane', COLORS.golgi)
  })

  // --- Mitochondria: a smooth skin, and inside it a second one with deep folds
  const mito = body('mitochondria')
  const folds = body('mitochondria', 'folds')
  const [LONG, WIDE] = [0.026, 0.0115]
  const put = (g: BufferGeometry, [x, y, z]: Point, lean: number) => g.rotateZ(lean).translate(x, y, z)
  const skin = (long: number, wide: number, n = by(6, 16, 24)) =>
    Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const a = -PI / 2 + (PI * i) / n
      return [
        Math.max(0, wide * cos(a)),
        Math.sign(sin(a)) * (long - wide) * (i === n / 2 ? 0 : 1) + wide * sin(a),
      ]
    })
  const cristae: [number, number][] = [[0, -LONG + 0.0024]]
  const many = by(4, 7, 7)
  for (let i = 0; i < many; i++) {
    const at = (v: number) => -LONG + 0.006 + ((i + v) / many) * (2 * LONG - 0.012)
    cristae.push(
      [WIDE - 0.0022, at(0.08)],
      [WIDE - 0.0022, at(0.42)],
      [0.0034, at(0.46)],
      [0.0034, at(0.62)],
      [WIDE - 0.0022, at(0.66)],
    )
  }
  cristae.push([WIDE - 0.0022, LONG - 0.0062], [0, LONG - 0.0024])
  const places: [Point, number][] = [
    [[0.032, 0.047, 0], 0.25],
    [[0.012, 0.176, -0.012], -0.7],
    [[0.074, 0.161, -0.016], -0.65],
  ]
  for (const [at, turn] of places) {
    mito(put(lathe(skin(LONG, WIDE), by(8, 24, 40)).rotateZ(PI / 2), at, turn), 'membrane', COLORS.mito, {
      smooth: true,
    })
    mito(
      put(insideOut(lathe(skin(LONG - 0.001, WIDE - 0.001), by(8, 24, 40)).rotateZ(PI / 2)), at, turn),
      'membrane',
      COLORS.mito,
      { smooth: true },
    )
    folds(put(lathe(cristae, by(8, 22, 36)).rotateZ(PI / 2), at, turn), 'membrane', COLORS.fold)
  }

  // --- Lysosomes
  const lysosomes = body('lysosomes')
  const enzymes = body('lysosomes', 'enzymes')
  for (const [x, y, z, r] of [
    [0.076, 0.052, 0, 0.0105],
    [-0.106, 0.075, -0.012, 0.0085],
  ] as const) {
    for (const wall of shellOf(r, 0.0011))
      lysosomes(wall.translate(x, y, z), 'membrane', COLORS.lysosome, { smooth: true })
    for (let i = 0; i < 7; i++)
      enzymes(
        sphere(0.0016, by(5, 8, 12), by(4, 6, 8)).translate(
          x + r * 0.55 * cos(i * 2.4) * (i ? 1 : 0),
          y + r * 0.55 * sin(i * 2.4) * (i ? 1 : 0),
          z - 0.0025,
        ),
        'muscle',
        COLORS.enzyme,
      )
  }

  // --- Tracks: long, stiff fibers behind the way of the vesicles, and some to the edge
  const tracks = body('tracks')
  const fiber = (a: Point, b: Point) =>
    tracks(bar(a, b, 0.0009, 0.0009, by(4, 7, 10)), 'plastic', COLORS.track)
  const behind = -VESICLE - 0.0012
  fiber([LEAVE[0] - 0.002, LEAVE[1] - 0.001, behind], [CELL.x - 0.004, GOLGI.y - 0.001, behind])
  fiber([0.014, 0.112, behind], [GATE[0] + 0.002, GATE[1], behind])
  fiber([0.02, 0.1, -0.03], [-0.02, 0.022, -0.028])
  fiber([0.03, 0.1, -0.034], [0.05, 0.024, -0.03])
  fiber([0.02, 0.12, -0.034], [0.036, 0.187, -0.03])

  // --- Pumps in the cell membrane
  const pumps = body('pumps')
  for (const x of [0.045, 0.062, -0.085]) {
    const y = CELL.at + CELL.y * sqrt(1 - (x / CELL.x) ** 2 - (0.005 / CELL.z) ** 2)
    const tilt = Math.atan2((CELL.y ** 2 * x) / CELL.x ** 2, y - CELL.at)
    for (const side of [-1, 1])
      pumps(
        sphere(1, by(6, 14, 20), by(4, 10, 14))
          .scale(0.0028, 0.0062, 0.0036)
          .translate(side * 0.0024, 0, 0)
          .rotateZ(-tilt)
          .translate(x, y - 0.0008, -0.005),
        'muscle',
        COLORS.pump,
      )
  }

  // --- What travels: the copy, the protein and the vesicles
  const wave: Point[] = Array.from({ length: 13 }, (_, i) => [
    0.0009 * sin(i * 1.9),
    -0.0075 + i * 0.00125,
    0.0009 * cos(i * 1.9),
  ])
  body('copy', 'copy', true)(tube(smoothPath(wave), 0.0011, by(14, 30, 48)), 'plastic', COLORS.copy)
  const cargo = body('protein', 'protein', true)
  const tags = body('protein', 'tags', true)
  const trio: Point[] = [
    [0, 0.0026, -0.0004],
    [-0.0021, -0.0012, 0.0006],
    [0.0021, -0.0012, -0.0006],
  ]
  for (const [x, y, z] of trio) {
    cargo(sphere(0.0021, by(8, 14, 20), by(6, 10, 14)).translate(x, y, z), 'ceramic', COLORS.protein)
    const out = 1.95
    tags(sphere(0.001, by(6, 10, 14), by(4, 7, 10)).translate(x * out, y * out, z), 'ceramic', COLORS.tag)
  }
  for (const name of ['first', 'second'])
    for (const wall of shellOf(VESICLE, 0.0009))
      body('vesicles', name, true)(wall, 'membrane', COLORS.vesicle, { smooth: true })

  const at = ([x, y, z]: Spot) => new Vector3(x, y, z)
  const turned = (degrees: number) => new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), degrees * RAD)
  const size = (s: number) => new Vector3(s, s, s)
  const pose = (phase: number) => {
    const where = at(cargoAt(phase))
    const grown = grownAt(phase)
    const done = finishedAt(phase)
    const stays = staysAt(phase)
    const [one, two] = [firstVesicle(phase), secondVesicle(phase)]
    // Inside a flat sac, the protein lies close together. In a vesicle, it has room.
    const room = 0.55 + 0.45 * Math.max(one, two, phase > 0.88 ? 1 : 0)
    const poses: Record<string, Pose> = {
      copy: {
        position: at(copyAt(phase)),
        rotation: turned(copyTurn(phase)),
        scale: size(copyScale(phase)),
      },
      protein: grown * stays > 0.02 ? { position: where, scale: size(grown * room * stays) } : HIDDEN,
      tags:
        done * stays > 0.02 ? { position: where, scale: size(room * (0.7 + 0.3 * done) * stays) } : HIDDEN,
      first: one > 0.02 ? { position: where, scale: size(one) } : HIDDEN,
      second: two > 0.02 ? { position: at(secondAt(phase)), scale: size(two) } : HIDDEN,
    }
    return poses
  }
  return { bodies, pose, frames: by(90, 140, 200) }
}
