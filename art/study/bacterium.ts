// A bacterium shaped like a rod, such as E. coli. The cut takes away the front half of its three skins.
// What moves is in bacterium-motion.ts.
import { BufferGeometry, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import {
  above,
  ANCHORS,
  HOOK,
  pointsTo,
  ROD,
  SCREW,
  screwAt,
  SKINS,
  turnsAt,
  type Spot,
} from './bacterium-motion.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { smoothPath, workshop, type Point } from './parts.ts'
import { dice, insideOut } from './shapes.ts'

const { cos, PI, sin, sqrt } = Math
const COLORS = {
  outer: 0xd9b36c,
  pore: 0x8a6420,
  wall: 0x3a9a34,
  inner: 0xe08f78,
  dna: 0x4d5f86,
  plasmid: 0xd03f78,
  ribosome: 0x2f7f78,
  rotor: 0x5b6fc4,
  stator: 0xe58a2e,
  hook: 0x37424f,
  filament: 0x8f7fc0,
  pilus: 0xb9a78a,
}
const Z = new Vector3(0, 0, 1)

export function build(tier: Tier): StudySource {
  const { by, bodies, body, lathe, bar, tube } = workshop(tier)
  const sphere = (r: number, w = by(6, 14, 20), h = by(4, 10, 14)) => new SphereGeometry(r, w, h)
  const roll = dice(7)
  const vector = ([x, y, z]: Spot) => new Vector3(x, y, z)

  // --- Three skins, one in the other
  const capsule = (r: number) => {
    const n = by(5, 12, 20)
    const outline: [number, number][] = []
    for (let i = 0; i <= n; i++) {
      const a = -PI / 2 + ((PI / 2) * i) / n
      outline.push([r * cos(a), -ROD.half + r * sin(a)])
    }
    for (let i = 0; i <= n; i++) {
      const a = ((PI / 2) * i) / n
      outline.push([r * cos(a), ROD.half + r * sin(a)])
    }
    return lathe(outline, by(16, 48, 80))
      .rotateZ(-PI / 2)
      .translate(ROD.x, ROD.y, 0)
  }
  const skin = (part: string, { from, thick }: { from: number; thick: number }, color: number) => {
    const put = body(part)
    put(capsule(ROD.r - from), 'membrane', color, { smooth: true })
    put(insideOut(capsule(ROD.r - from - thick)), 'membrane', color, { smooth: true })
  }
  skin('outer-membrane', SKINS.outer, COLORS.outer)
  skin('cell-wall', SKINS.wall, COLORS.wall)
  skin('inner-membrane', SKINS.inner, COLORS.inner)

  /** A spot on the outside of the cell, and the way straight out of it */
  const outside = (along: number, turn: number): [Vector3, Vector3] => {
    const full = ROD.half + ROD.r
    const x = -full + 2 * full * along
    const past = Math.max(0, Math.abs(x) - ROD.half) * Math.sign(x)
    const wide = sqrt(Math.max(0, ROD.r ** 2 - past ** 2))
    const at = new Vector3(ROD.x + x, ROD.y + wide * cos(turn), wide * sin(turn))
    const out = new Vector3(past, wide * cos(turn), wide * sin(turn)).normalize()
    return [at, out]
  }
  const facing = (geometry: BufferGeometry, way: Vector3, at: Vector3, from = Z) =>
    geometry.applyQuaternion(new Quaternion().setFromUnitVectors(from, way)).translate(...at.toArray())

  // --- Pores in the outer membrane, and hairs on it
  const pores = body('pores')
  const hairs = body('pili')
  const many = by(22, 56, 90)
  for (let i = 0; i < many; i++) {
    const [at, out] = outside(0.16 + (0.8 * (i + 0.5)) / many, i * PI * (3 - sqrt(5)))
    pores(
      facing(new TorusGeometry(0.0017, 0.0008, by(3, 5, 7), by(5, 11, 16)), out, at),
      'muscle',
      COLORS.pore,
    )
  }
  const hairy = by(16, 34, 44)
  for (let i = 0; i < hairy; i++) {
    const [at, out] = outside(0.24 + (0.74 * (i + 0.5)) / hairy, 1 + i * PI * (3 - sqrt(5)))
    const end = at
      .clone()
      .addScaledVector(out, 0.015 + 0.007 * roll())
      .add(new Vector3(0.004 * (roll() - 0.5), 0.004 * (roll() - 0.5), 0.004 * (roll() - 0.5)))
    hairs(
      bar(at.clone().addScaledVector(out, -0.0006).toArray(), end.toArray(), 0.0006, 0.0005, by(4, 6, 8)),
      'plastic',
      COLORS.pilus,
    )
  }

  // --- Inside: one ring of DNA, two small rings, and ribosomes
  const loop: Point[] = Array.from({ length: by(70, 130, 170) }, (_, i, all = by(70, 130, 170)) => {
    const t = (2 * PI * i) / all
    return [
      ROD.x + 0.004 + 0.046 * cos(t) + 0.009 * cos(9 * t) + 0.004 * sin(17 * t),
      ROD.y + 0.011 * sin(t) + 0.0095 * sin(9 * t + 0.7) + 0.003 * cos(16 * t),
      -0.0125 + 0.0095 * sin(5 * t) + 0.002 * cos(13 * t),
    ]
  })
  body('dna')(tube(smoothPath(loop, true), 0.0011, by(120, 330, 560), by(3, 6, 9)), 'plastic', COLORS.dna)
  const plasmid = body('plasmids')
  const small: [Point, number][] = [
    [[ROD.x - 0.063, ROD.y + 0.012, -0.004], 0.3],
    [[ROD.x + 0.066, ROD.y - 0.009, -0.005], -0.5],
  ]
  for (const [at, lean] of small)
    plasmid(
      new TorusGeometry(0.0062, 0.0011, by(5, 8, 12), by(16, 36, 56)).rotateX(lean).translate(...at),
      'plastic',
      COLORS.plasmid,
    )
  const ribosomes = body('ribosomes')
  const thread = smoothPath(loop, true).getPoints(700)
  const kept: Vector3[] = []
  const room = ROD.r - SKINS.inner.from - SKINS.inner.thick - 0.0028
  let placed = 0
  for (let i = 0; i < 9000 && placed < by(46, 130, 220); i++) {
    const [x, y, z] = [
      (2 * roll() - 1) * (ROD.half + room),
      (2 * roll() - 1) * room,
      -0.003 - roll() * room,
    ]
    const past = Math.max(0, Math.abs(x) - ROD.half)
    if (past ** 2 + y ** 2 + z ** 2 > room ** 2) continue
    // The DNA has the middle of the cell for itself.
    if ((x / 0.066) ** 2 + (y / 0.026) ** 2 < 1) continue
    if (small.some(([at]) => Math.hypot(ROD.x + x - at[0], ROD.y + y - at[1]) < 0.0105)) continue
    const spot = new Vector3(ROD.x + x, ROD.y + y, z)
    if (thread.some((point) => point.distanceTo(spot) < 0.0034)) continue
    if (kept.some((other) => other.distanceTo(spot) < 0.0036)) continue
    if (ANCHORS.some((anchor) => vector(above(anchor, -0.013)).distanceTo(spot) < 0.0115)) continue
    kept.push(spot)
    ribosomes(
      sphere(0.0019, by(5, 7, 9), by(3, 5, 6)).translate(ROD.x + x, ROD.y + y, z),
      'muscle',
      COLORS.ribosome,
    )
    placed++
  }

  // --- Four flagella: the motor in the skins, the hook, and the long filament
  const stators = body('stators')
  const bearing = body('motor', 'bearing')
  const inner = -SKINS.inner.from
  ANCHORS.forEach((anchor, k) => {
    const way = vector(anchor)
    const disk = (r: number, low: number, high: number) =>
      bar([0, 0, low], [0, 0, high], r, r, by(9, 24, 40))
    // Shapes of the motor stand on z, with 0 at the outside of the cell.
    const motor = body('motor', `motor-${k}`, true)
    motor(disk(0.0017, inner - 0.004, 0.0024), 'plastic', COLORS.rotor)
    // The two outer rings hold the rod, and do not turn.
    for (const [low, high] of [
      [-SKINS.outer.thick - 0.0002, 0.0005],
      [-SKINS.wall.from - SKINS.wall.thick - 0.0004, -SKINS.wall.from + 0.0004],
    ] as const)
      bearing(facing(disk(0.0042, low, high), way, vector(above(anchor, 0))), 'plastic', COLORS.rotor)
    motor(disk(0.0052, inner - 0.0012, inner + 0.0006), 'plastic', COLORS.rotor)
    motor(disk(0.0058, inner - 0.0058, inner - 0.0032), 'plastic', COLORS.rotor)
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3
      motor(
        sphere(0.0011).translate(0.0056 * cos(a), 0.0056 * sin(a), inner - 0.0046),
        'plastic',
        COLORS.rotor,
      )
    }
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * PI) / 4
      const post = sphere(1)
        .scale(0.0014, 0.0014, 0.0032)
        .translate(0.0082 * cos(a), 0.0082 * sin(a), inner - 0.0012)
      stators(facing(post, way, vector(above(anchor, 0))), 'muscle', COLORS.stator)
    }
    const hook = body('hooks', `hook-${k}`, true)
    hook(sphere(0.0027), 'plastic', COLORS.hook)
    body('hooks', `neck-${k}`)(
      bar(above(anchor, 0.0006), above(anchor, HOOK), 0.0021, 0.0024, by(7, 14, 20)),
      'plastic',
      COLORS.hook,
    )
    const [base] = above(anchor, HOOK)
    const start = (2 * PI * SCREW.turns * -base) / SCREW.long
    const line = Array.from({ length: by(40, 70, 100) }, (_, i, all = by(40, 70, 100)) =>
      screwAt((SCREW.long * i) / (all - 1), start),
    )
    body('flagella', `flagellum-${k}`, true)(
      tube(smoothPath(line), SCREW.thick, by(46, 104, 170), by(4, 9, 12)),
      'plastic',
      COLORS.filament,
    )
  })

  const pose = (phase: number) => {
    const spin = new Quaternion().setFromAxisAngle(Z, 2 * PI * turnsAt(phase))
    const poses: Record<string, Pose> = {}
    ANCHORS.forEach((anchor, k) => {
      const lean = (way: Vector3) => new Quaternion().setFromUnitVectors(Z, way).multiply(spin)
      const position = vector(above(anchor, HOOK))
      const way = vector(pointsTo(anchor, phase))
      poses[`motor-${k}`] = { position: vector(above(anchor, 0)), rotation: lean(vector(anchor)) }
      poses[`hook-${k}`] = { position, rotation: lean(way) }
      poses[`flagellum-${k}`] = { position, rotation: lean(way) }
    })
    return poses
  }
  return { bodies, pose, frames: by(100, 180, 240) }
}
