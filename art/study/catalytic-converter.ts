// A catalytic converter from the exhaust of a car, built from its measurements. The gas flows along x, from left to
// right. The cut takes away the front half, where z is above 0, and runs through the middle of a row of channels.
// Lengths are in meters: it is about 33 centimeters long. How the gases move is in catalytic-converter-motion.ts.
import {
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Quaternion,
  Shape,
  ShapeUtils,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  CELL,
  ENDS,
  FRONT,
  placeOf,
  REACTIONS,
  REAR,
  type Atom,
  type Molecule,
} from './catalytic-converter-motion.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'

const { PI, cos, sin, hypot } = Math
const BRICK = 0.0535
const WALL = 0.0011
const PIPE = 0.025

const COLORS = {
  steel: 0xb9bdc0,
  dark: 0x6d7275,
  mat: 0x8d8a83,
  honeycomb: 0xd9c9a6,
  metal: 0xf2f4f6,
  wire: 0x33383c,
}
// The usual colors of the elements in models of molecules
const ATOMS: Record<Atom, { color: number; radius: number }> = {
  C: { color: 0x2f3336, radius: 0.0021 },
  H: { color: 0xf4f4f0, radius: 0.0014 },
  N: { color: 0x3565c4, radius: 0.0021 },
  O: { color: 0xcf3b2e, radius: 0.002 },
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const fine = tier !== 'low'
  const round = by(24, 64, 128)

  const bodies: Body[] = []
  const body = (part: string, name: string) => {
    const made: Body = { part, name, pieces: [] }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number) =>
      void made.pieces.push({ geometry, surface, color })
  }
  /** A closed outline of [x, radius], turned around x. */
  const turned = (outline: readonly (readonly [number, number])[], segments = round) => {
    const points = outline.map(([x, radius]) => new Vector2(radius, x))
    if (ShapeUtils.area(points) < 0) points.reverse()
    return new LatheGeometry([...points, points[0]!.clone()], segments).rotateZ(-PI / 2)
  }

  // --- Shell ---
  // The steel case with its two cones is one closed solid, so its cut face is filled.
  const steel = 0.0022
  const outer = BRICK + 0.0062
  const line: [number, number][] = [
    [ENDS.from, PIPE],
    [-0.13, PIPE],
    [-0.122, PIPE + 0.003],
    [-0.1, outer - 0.004],
    [-0.093, outer],
    [0.095, outer],
    [0.102, outer - 0.004],
    [0.124, PIPE + 0.003],
    [0.132, PIPE],
    [ENDS.to, PIPE],
  ]
  const shell = body('case', 'case')
  // turned() turns y into x, so the outline is given from left to right.
  shell(
    turned([...line, ...line.map(([x, r]): [number, number] => [x, r - steel]).reverse()]),
    'machined',
    COLORS.steel,
  )
  // Raised bands that make the thin steel stiff
  for (const x of fine ? [-0.07, -0.02, 0.022, 0.072] : [])
    shell(
      turned([
        [x - 0.004, outer + 0.0002],
        [x - 0.0025, outer + 0.0018],
        [x + 0.0025, outer + 0.0018],
        [x + 0.004, outer + 0.0002],
      ]),
      'machined',
      COLORS.steel,
    )
  // Flanges, where it is bolted to the pipes of the car
  for (const [x, side] of [
    [ENDS.from, 1],
    [ENDS.to, -1],
  ] as const) {
    const flange = new Shape().absarc(0, 0, 0.04, 0, 2 * PI, false) as Shape
    flange.holes.push(new Path().absarc(0, 0, PIPE + 0.0003, 0, 2 * PI, false) as Path)
    for (let i = 0; i < (fine ? 4 : 0); i++) {
      const a = (i + 0.5) * (PI / 2)
      flange.holes.push(
        new Path().absarc(0.0335 * cos(a), 0.0335 * sin(a), 0.0032, 0, 2 * PI, false) as Path,
      )
    }
    shell(
      new ExtrudeGeometry(flange, { depth: 0.006, bevelEnabled: false, curveSegments: by(12, 24, 48) })
        .rotateY(PI / 2)
        .translate(side > 0 ? x : x - 0.006, 0, 0),
      'dark-steel',
      COLORS.dark,
    )
  }
  const mat = body('mat', 'mat')
  for (const { from, to } of [FRONT, REAR])
    mat(
      turned([
        [from + 0.003, BRICK + 0.0003],
        [from + 0.003, BRICK + 0.0037],
        [to - 0.003, BRICK + 0.0037],
        [to - 0.003, BRICK + 0.0003],
      ]),
      'rubber',
      COLORS.mat,
    )

  // --- Inside ---
  // A round block with square channels from end to end. A row of channels has its middle in the cut.
  const many = Math.ceil(BRICK / CELL)
  const half = (CELL - WALL) / 2
  const channels: [number, number][] = []
  for (let i = -many; i <= many; i++)
    for (let j = -many; j <= many; j++) {
      const [u, v] = [i * CELL, j * CELL]
      if (hypot(Math.abs(u) + half, Math.abs(v) + half) < BRICK - WALL) channels.push([u, v])
    }
  for (const [name, { from, to }] of [
    ['front-honeycomb', FRONT],
    ['rear-honeycomb', REAR],
  ] as const) {
    const face = new Shape().absarc(0, 0, BRICK, 0, 2 * PI, false) as Shape
    for (const [u, v] of channels) {
      const hole = new Path()
      hole
        .moveTo(u - half, v - half)
        .lineTo(u - half, v + half)
        .lineTo(u + half, v + half)
        .lineTo(u + half, v - half)
        .closePath()
      face.holes.push(hole)
    }
    body(name, name)(
      new ExtrudeGeometry(face, { depth: to - from, bevelEnabled: false, curveSegments: by(16, 40, 80) })
        .rotateY(PI / 2)
        .translate(from, 0, 0),
      'rubber',
      COLORS.honeycomb,
    )
  }
  // Grains of metal on the back wall of the channels that the cut opens, in a fixed pattern that looks scattered
  const metals = body('metals', 'metals')
  const rows = channels.filter(([u]) => u === 0).map(([, v]) => v)
  const each = by(5, 9, 14)
  for (const { from, to } of [FRONT, REAR])
    rows.forEach((y, row) => {
      for (let i = 0; i < each; i++) {
        const shift = ((row * 7 + i * 5) % 11) / 11
        const x = from + 0.004 + ((i + shift * 0.8) / each) * (to - from - 0.008)
        const up = (((row * 5 + i * 3) % 7) / 6 - 0.5) * (2 * half - 0.0016)
        metals(
          new SphereGeometry(0.00075 + 0.0003 * shift, by(4, 6, 10), by(3, 4, 6)).translate(
            x,
            y + up,
            -half,
          ),
          'machined',
          COLORS.metal,
        )
      }
    })

  // --- Outside ---
  const sensor = body('sensor', 'sensor')
  const at = -0.142
  for (const [radius, from, to, sides, surface, color] of [
    [0.0052, PIPE - 0.006, PIPE + 0.004, 16, 'dark-steel', COLORS.dark],
    [0.0085, PIPE + 0.004, PIPE + 0.0105, 6, 'machined', COLORS.steel],
    [0.0058, PIPE + 0.0105, PIPE + 0.029, 16, 'machined', COLORS.steel],
    [0.0045, PIPE + 0.029, PIPE + 0.036, 12, 'rubber', COLORS.wire],
  ] as const)
    sensor(
      new CylinderGeometry(
        radius,
        radius,
        to - from,
        fine ? sides * by(1, 1, sides > 6 ? 2 : 1) : 6,
      ).translate(at, (from + to) / 2, 0),
      surface,
      color,
    )
  sensor(
    new TubeGeometry(
      new CatmullRomCurve3([
        new Vector3(at, PIPE + 0.035, 0),
        new Vector3(at + 0.002, PIPE + 0.05, 0),
        new Vector3(at + 0.02, PIPE + 0.062, -0.006),
        new Vector3(at + 0.045, PIPE + 0.058, -0.02),
      ]),
      by(6, 20, 40),
      0.0021,
      by(5, 8, 14),
    ),
    'rubber',
    COLORS.wire,
  )

  // --- The gases ---
  const ball = (atom: Atom, x: number, y: number) =>
    new SphereGeometry(ATOMS[atom].radius, by(6, 14, 24), by(5, 10, 16))
      .translate(x, y, 0)
      .scale(1.3, 1.3, 1.3)
  const molecule = (part: string, { name, atoms }: Molecule) => {
    const add = body(part, name)
    const put = (atom: Atom, x: number, y: number) => add(ball(atom, x, y), 'paint', ATOMS[atom].color)
    if (atoms.length === 2) {
      put(atoms[0]!, -0.0016, 0)
      put(atoms[1]!, 0.0016, 0)
    } else if (atoms.length === 6) {
      // Ethene, one of the small molecules in unburnt fuel
      put('C', -0.0016, 0)
      put('C', 0.0016, 0)
      for (const side of [-1, 1]) for (const up of [-1, 1]) put('H', side * 0.0031, up * 0.0022)
    } else {
      const bent = atoms[1] === 'O'
      put(atoms[1]!, 0, bent ? 0.0006 : 0)
      const [x, y] = bent ? [0.002, -0.0012] : [0.0031, 0]
      put(atoms[0]!, -x, y)
      put(atoms[2]!, x, y)
    }
  }
  for (const { before, after } of REACTIONS) {
    for (const one of before) molecule('exhaust-gas', one)
    for (const one of after) molecule('cleaned-gas', one)
  }

  const pose = (phase: number): Record<string, Pose> => {
    const poses: Record<string, Pose> = {}
    for (const reaction of REACTIONS)
      for (const side of ['before', 'after'] as const)
        reaction[side].forEach((one, i) => {
          const place = placeOf(reaction, one, side, phase)
          // They tumble a little, each in its own way.
          const turn = 0.5 * sin(2 * PI * phase * (1 + (i % 2)) + i * 1.7)
          poses[one.name] = {
            position: new Vector3(place?.x ?? 0, place?.y ?? 0, 0),
            rotation: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), turn),
            scale: place ? new Vector3(1, 1, 1) : new Vector3(1e-5, 1e-5, 1e-5),
          }
        })
    return poses
  }
  return { bodies, pose, frames: by(50, 100, 100), jumps: REACTIONS.map(({ at }) => at) }
}
