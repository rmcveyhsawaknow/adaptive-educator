// A cell that copies a gene and builds a protein, many times larger than real. The cut takes away the front half of the
// cell and of its nucleus. What moves in them stays whole. When it moves is in gene-to-protein-motion.ts.
import {
  Box3,
  BoxGeometry,
  CircleGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  aminoAt,
  antiOf,
  baseX,
  carrierAt,
  CELL,
  clamp,
  closedAt,
  CODING,
  codonAt,
  codonX,
  CODONS,
  copiedAt,
  DNA,
  enzymeAt,
  GENE_X,
  MESSAGE,
  messageAt,
  NUCLEUS,
  openAt,
  PITCH,
  PORE,
  ROAD,
  TEMPLATE,
  TOP,
} from './gene-to-protein-motion.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import { along, ballAt, insideOut, limb, smooth, thin, type Place } from './shapes.ts'
import { ball, both, cone, melt, egg, surfaceOf, without, type Solid } from './solid.ts'

const { PI, cos, sin, sqrt } = Math

const COLORS = {
  cell: 0xe9c9b4,
  nucleus: 0xb9a3d8,
  pore: 0x7d62ad,
  hole: 0x4a3a6b,
  strand: 0x6f7f93,
  template: 0x4d5a6b,
  thread: 0x6f7f93,
  spool: 0xd3b98c,
  enzyme: 0x9a6bbd,
  message: 0xe58a2e,
  small: 0x4f9a94,
  large: 0x74bdb2,
  carrier: 0x9fb545,
  protein: 0xd4557f,
  Met: 0xd4557f,
  Glu: 0xf09ab4,
  Pro: 0xa63260,
}
const LETTERS: Record<string, number> = { A: 0x3fa652, T: 0xd8433b, U: 0xd8433b, G: 0xf0c63a, C: 0x3b78d0 }

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name: string, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, piece: Partial<Piece> = {}) =>
      void made.pieces.push({ geometry, surface, color, ...piece })
  }

  // --- The two walls ---
  const cell = body('cell-membrane', 'cell-membrane')
  const wall = 0.0016
  const round = [by(24, 52, 100), by(14, 32, 62)] as const
  cell(new SphereGeometry(1, ...round).scale(CELL.x, CELL.y, CELL.z), 'membrane', COLORS.cell, {
    smooth: true,
  })
  cell(
    insideOut(new SphereGeometry(1, ...round).scale(CELL.x - wall, CELL.y - wall, CELL.z - wall)),
    'membrane',
    COLORS.cell,
    { smooth: true },
  )

  const middle: Place = [NUCLEUS.x, NUCLEUS.y, 0]
  const pores: Place[] = [PORE]
  // Other pores, spread evenly
  for (let i = 0; i < 22; i++) {
    const up = 1 - (2 * (i + 0.5)) / 22
    const turn = i * PI * (3 - sqrt(5)) + 0.4
    const out = sqrt(1 - up * up)
    const at: Place = [
      NUCLEUS.x + NUCLEUS.r * out * cos(turn),
      NUCLEUS.y + NUCLEUS.r * up,
      NUCLEUS.r * out * sin(turn),
    ]
    if (Math.abs(at[2]) > 0.009 && Math.hypot(at[0] - PORE[0], at[1] - PORE[1], at[2]) > 0.02)
      pores.push(at)
  }
  const holes = pores.map((at, i): Solid => {
    const way = [0, 1, 2].map((n) => (at[n]! - middle[n]!) / NUCLEUS.r)
    const beside = (by: number) => at.map((n, k) => n + way[k]! * by) as unknown as Place
    const r = i ? 0.0036 : 0.0078
    return cone(beside(-0.006), r, beside(0.006), r)
  })
  const envelope = body('nuclear-envelope', 'nuclear-envelope')
  const size = NUCLEUS.r + 0.003
  if (tier === 'low') {
    // The fine walls get lost in a coarse grid, so here they are two spheres that are open at the pore of the copy
    const toPore = new Quaternion().setFromUnitVectors(
      new Vector3(0, 1, 0),
      new Vector3(...PORE).sub(new Vector3(...middle)).normalize(),
    )
    const hole = Math.asin(0.0078 / NUCLEUS.r)
    const side = (r: number) =>
      new SphereGeometry(r, 24, 12, 0, 2 * PI, hole, PI - hole)
        .applyQuaternion(toPore)
        .translate(NUCLEUS.x, NUCLEUS.y, 0)
    envelope(side(NUCLEUS.r), 'membrane', COLORS.nucleus, { smooth: true })
    envelope(insideOut(side(NUCLEUS.r - NUCLEUS.wall)), 'membrane', COLORS.nucleus, { smooth: true })
  } else
    envelope(
      surfaceOf(
        without(
          both(ball(middle, NUCLEUS.r), (x, y, z) => -ball(middle, NUCLEUS.r - NUCLEUS.wall)(x, y, z)),
          0,
          ...holes,
        ),
        new Box3(
          new Vector3(NUCLEUS.x - size, NUCLEUS.y - size, -size),
          new Vector3(NUCLEUS.x + size, NUCLEUS.y + size, size),
        ),
        by(0, 0.0009, 0.0007),
        by(0, 11500, 42000),
      ),
      'membrane',
      COLORS.nucleus,
      { smooth: true },
    )
  pores.forEach((at, i) => {
    const way = new Vector3(...at).sub(new Vector3(...middle)).normalize()
    const r = i ? 0.0036 : 0.0078
    envelope(
      new TorusGeometry(r, 0.0015, by(3, 7, 10), by(6, 20, 32))
        .translate(0, 0, -NUCLEUS.wall / 2)
        .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), way))
        .translate(...(at as [number, number, number])),
      'membrane',
      COLORS.pore,
    )
    if (tier === 'low' && i)
      for (const face of [0, PI])
        envelope(
          new CircleGeometry(r, 6)
            .rotateX(face)
            .translate(0, 0, face ? -NUCLEUS.wall - 0.0014 : 0.0003)
            .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), way))
            .translate(...(at as [number, number, number])),
          'membrane',
          COLORS.hole,
        )
  })

  // --- DNA. It is drawn wound up. The shape at weight 1 is flat and open in the gene ---
  const [g0, g1] = GENE_X
  const count = CODING.length
  const ends = [DNA.from, DNA.from + count * PITCH] as const
  const turnAt = (x: number) => (2 * PI * (x - g0)) / (12 * PITCH)
  const strandAt = (x: number, side: number): Place => {
    // Past the drawn bases the two strands come together and run on as the packed thread
    const past = clamp(Math.max(ends[0] - x, x - ends[1]) / (NUCLEUS.x - 0.047 - ends[0]) / -1)
    const r = DNA.r * (1 - 0.88 * past * past * (3 - 2 * past))
    return [x, DNA.y + side * r * cos(turnAt(x)), side * r * sin(turnAt(x))]
  }
  const opened = (p: Vector3) => {
    if (p.x <= g0 || p.x >= g1) return p
    const back = -turnAt(p.x)
    const [y, z] = [p.y - DNA.y, p.z]
    const flat = y * cos(back) - z * sin(back)
    const share = (p.x - g0) / (g1 - g0)
    const apart = DNA.open * clamp(Math.min(share, 1 - share) / 0.09) ** 0.7
    p.y = DNA.y + flat + Math.sign(flat) * apart
    p.z = y * sin(back) + z * cos(back)
    return p
  }
  const dna = body('dna', 'dna', { morphs: [opened] })
  const joints = by(32, 84, 160)
  for (const side of [1, -1])
    dna(
      limb(
        Array.from({ length: joints + 1 }, (_, i) =>
          strandAt(NUCLEUS.x - 0.0472 + (0.0944 * i) / joints, side),
        ),
        0.0017,
        by(4, 9, 16),
      ),
      'plastic',
      side > 0 ? COLORS.strand : COLORS.template,
    )
  for (let i = 0; i < count; i++)
    for (const [side, letter] of [
      [1, CODING[i]!],
      [-1, TEMPLATE[i]!],
    ] as const)
      dna(
        new BoxGeometry(0.0023, DNA.r - 0.0007, 0.0034, 1, 1, 1)
          .translate(0, side * (DNA.r / 2 + 0.0003), 0)
          .rotateX(turnAt(baseX(i)))
          .translate(baseX(i), DNA.y, 0),
        'plastic',
        LETTERS[letter]!,
      )

  // --- The rest of the thread, wound around proteins ---
  const thread = smooth(
    (
      [
        [-0.047, 0.01, 0],
        [-0.0455, 0.0125, -0.008],
        [-0.038, 0.02, -0.019],
        [-0.027, 0.029, -0.024],
        [-0.018, 0.018, -0.029],
        [-0.009, 0.031, -0.027],
        [0, 0.018, -0.031],
        [0.009, 0.031, -0.027],
        [0.018, 0.018, -0.029],
        [0.027, 0.029, -0.024],
        [0.038, 0.02, -0.019],
        [0.0455, 0.0125, -0.008],
        [0.047, 0.01, 0],
      ] as const
    ).map(([x, y, z]): Place => [NUCLEUS.x + x, y, z]),
    12,
  )
  const packed = body('packed-dna', 'packed-dna')
  packed(limb(thin(thread, by(40, 90, 145)), 0.002, by(4, 9, 16)), 'plastic', COLORS.thread)
  for (let i = 0; i < 7; i++) {
    const at = along(thread, 0.27 + (i / 6) * 0.46)
    packed(ballAt(at, 0.0045, by(8, 20, 32), by(6, 14, 24)), 'ceramic', COLORS.spool)
    for (const lean of [-0.0017, 0.0017])
      packed(
        new TorusGeometry(0.0048, 0.0014, by(4, 8, 12), by(10, 26, 40))
          .rotateY(PI / 2)
          .translate(at[0] + lean, at[1], at[2]),
        'plastic',
        COLORS.thread,
      )
  }

  // --- The enzyme: a body behind the strands, with an arm above and one below ---
  const enzyme = body('polymerase', 'polymerase')
  const far = 0.019
  enzyme(
    surfaceOf(
      melt(
        0.006,
        egg([0, 0, -0.0142], [0.0115, 0.021, 0.0045]),
        egg([0, far + 0.0035, -0.005], [0.0105, 0.005, 0.0095]),
        egg([0, -far - 0.0035, -0.005], [0.0105, 0.005, 0.0095]),
      ),
      new Box3(new Vector3(-0.018, -0.034, -0.026), new Vector3(0.018, 0.034, 0.01)),
      by(0.0016, 0.0009, 0.0007),
      by(380, 2600, 9000),
    ),
    'muscle',
    COLORS.enzyme,
    { smooth: true },
  )

  // --- The copy, letter by letter ---
  ;[...MESSAGE].forEach((letter, i) => {
    const base = body('messenger-rna', `letter-${i}`)
    base(
      limb(
        [
          [-PITCH / 2, 0, 0],
          [PITCH / 2, 0, 0],
        ],
        0.0016,
        by(6, 12, 18),
      ),
      'plastic',
      COLORS.message,
    )
    base(new BoxGeometry(0.0023, 0.0078, 0.0034).translate(0, -0.0045, 0), 'plastic', LETTERS[letter]!)
  })

  // --- The ribosome: a small part below the copy and a large part behind and above it ---
  const box = new Box3(new Vector3(-0.026, -0.028, -0.034), new Vector3(0.026, 0.03, 0.022))
  body('ribosome', 'small-part')(
    surfaceOf(
      melt(
        0.004,
        egg([-0.002, -0.0118, -0.004], [0.0165, 0.0088, 0.0125]),
        egg([0.011, -0.01, -0.006], [0.009, 0.007, 0.009]),
      ),
      box,
      by(0.0018, 0.001, 0.0008),
      by(300, 2000, 7000),
    ),
    'muscle',
    COLORS.small,
    { smooth: true },
  )
  body('ribosome', 'large-part')(
    surfaceOf(
      melt(
        0.005,
        egg([0, 0.0125, -0.0165], [0.0195, 0.0165, 0.0115]),
        egg([-0.013, 0.021, -0.013], [0.008, 0.008, 0.007]),
        egg([0.014, 0.019, -0.014], [0.008, 0.008, 0.007]),
      ),
      box,
      by(0.0018, 0.001, 0.0008),
      by(300, 2800, 9000),
    ),
    'muscle',
    COLORS.large,
    { smooth: true },
  )

  // --- Carriers and amino acids ---
  const chain = CODONS.slice(0, 3)
  chain.forEach((codon, i) => {
    const carrier = body('carrier', `carrier-${i}`)
    ;[...antiOf(codon)].forEach((letter, k) =>
      carrier(
        new BoxGeometry(0.0023, 0.0058, 0.0034).translate((k - 1) * PITCH, 0.0111, 0),
        'plastic',
        LETTERS[letter]!,
      ),
    )
    carrier(
      limb(
        [
          [-1.5 * PITCH, 0.0152, 0],
          [1.5 * PITCH, 0.0152, 0],
        ],
        0.0016,
        by(6, 12, 18),
      ),
      'plastic',
      COLORS.carrier,
    )
    carrier(
      limb(
        smooth(
          [
            [0, 0.0155, 0],
            [0.001, 0.021, 0],
            [-0.001, 0.027, 0],
            [0, TOP - 0.0032, 0],
          ],
          by(3, 6, 10),
        ),
        0.002,
        by(6, 12, 18),
      ),
      'plastic',
      COLORS.carrier,
    )
    for (const side of [-1, 1])
      carrier(
        limb(
          smooth(
            [
              [0, 0.022, 0],
              [side * 0.0045, 0.0235, 0],
              [side * 0.005, 0.0265, 0],
              [side * 0.0006, 0.0262, 0],
            ],
            by(3, 6, 10),
          ),
          0.0011,
          by(5, 10, 14),
        ),
        'plastic',
        COLORS.carrier,
      )
  })
  const NAMES = ['Met', 'Glu', 'Pro'] as const
  NAMES.forEach((name, i) =>
    body('amino-acids', `amino-${i}`)(
      new SphereGeometry(0.0037, by(10, 22, 36), by(7, 16, 26)),
      'ceramic',
      COLORS[name],
    ),
  )

  // --- A protein that was finished before ---
  const folded = Array.from({ length: 70 }, (_, i): Place => {
    const t = (i / 69) * 2 * PI * 0.94
    const r = 0.0078 + 0.0036 * cos(3 * t)
    return [0.03 + r * cos(2 * t), -0.052 + r * sin(2 * t) * 0.75, -0.014 + 0.0068 * sin(3 * t)]
  })
  const protein = body('protein', 'protein')
  protein(limb(thin(folded, by(36, 70, 70)), 0.0012, by(4, 8, 12)), 'ceramic', COLORS.protein)
  const beads = by(12, 22, 27)
  for (let i = 0; i < beads; i++)
    protein(
      ballAt(along(folded, i / (beads - 1)), 0.0024, by(6, 14, 22), by(4, 10, 16)),
      'ceramic',
      [COLORS.Met, COLORS.Glu, COLORS.Pro, COLORS.Glu][(i * 7) % 4]!,
    )

  const Xaxis = new Vector3(1, 0, 0)
  const sized = (at: Place, scale: number): Pose => ({
    position: new Vector3(...at),
    scale: new Vector3(1, 1, 1).multiplyScalar(Math.max(scale, 1e-3)),
  })
  const pose = (phase: number): Record<string, Pose> => {
    const helper = enzymeAt(phase)
    const made: Record<string, Pose> = {
      dna: { morphs: [openAt(phase)] },
      polymerase: sized(helper.at, helper.size),
    }
    const { x, y, z, turn, size: whole } = messageAt(phase)
    const rotation = new Quaternion().setFromAxisAngle(Xaxis, turn)
    for (let i = 0; i < MESSAGE.length; i++)
      made[`letter-${i}`] = {
        ...sized([x + i * PITCH, y, z], whole * clamp(copiedAt(phase) - i)),
        rotation,
      }
    const at = codonX(codonAt(phase))
    const apart = 1 - closedAt(phase)
    made['small-part'] = { position: new Vector3(at, ROAD - 0.004 * apart, 0) }
    made['large-part'] = { position: new Vector3(at, ROAD + 0.015 * apart, -0.004 * apart) }
    chain.forEach((_, i) => {
      const carrier = carrierAt(i, phase)
      made[`carrier-${i}`] = sized(carrier.at, carrier.size)
      const amino = aminoAt(i, phase)
      made[`amino-${i}`] = sized(amino.at, amino.size)
    })
    return made
  }
  return { bodies, pose, frames: by(90, 150, 200) }
}
