// A protein with a deep pocket and a drug that fits into it. The protein is made of a half behind the cut and a half in
// front of it. The guests and what lies in the pocket are whole in every view. What moves, and when, is in
// drug-pocket-motion.ts.
import { type BufferGeometry, Color, Quaternion, SphereGeometry, Vector3 } from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import { limb, type Place, smooth as curve, solidOf } from './shapes.ts'
import {
  type Atom,
  BALLS,
  BICARBONATE,
  bondAt,
  CARBON_DIOXIDE,
  DOTS,
  DRUG,
  type Element,
  type Guest,
  guestAt,
  mix,
  type Molecule,
  POCKET,
  radiusAt,
  TALL,
  WATER,
  WIDE,
  ZINC,
} from './drug-pocket-motion.ts'

const { PI, cos, floor, hypot, max, min, sin, sqrt } = Math
const MM = 0.001
const COLORS = {
  outside: 0x9aa9c4,
  face: 0xcdd5e3,
  greasy: 0xe3b04b,
  polar: 0x4f9fd6,
  chain: 0xf3ead6,
  zinc: 0x7d8794,
  holder: 0x8a6fc0,
  stick: 0xb9bec6,
}
const ELEMENTS: Record<Element, number> = {
  carbon: 0x3a3d42,
  oxygen: 0xd8392f,
  nitrogen: 0x2f5fd0,
  sulfur: 0xf0c419,
  hydrogen: 0xf4f4f0,
}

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
  const m = ([x, y, z]: readonly number[]): Place => [x! * MM, y! * MM, z! * MM]

  // --- The bumps: round caps around points that are spread out unevenly ---
  const chance = (a: number, b: number, c: number, seed: number) => {
    const n = sin(a * 127.1 + b * 311.7 + c * 74.7 + seed * 19.3) * 43758.5453
    return n - floor(n)
  }
  const CELL = 9.5
  /** How far a place is from the middle of its bump, from 0 to about 1. */
  const cell = (x: number, y: number, z: number) => {
    const at = [floor(x / CELL), floor(y / CELL), floor(z / CELL)] as const
    let near = 9
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++) {
          const [a, b, c] = [at[0] + i, at[1] + j, at[2] + k]
          const d = hypot(
            x / CELL - a - 0.15 - 0.7 * chance(a, b, c, 1),
            y / CELL - b - 0.15 - 0.7 * chance(a, b, c, 2),
            z / CELL - c - 0.15 - 0.7 * chance(a, b, c, 3),
          )
          near = min(near, d)
        }
    return near
  }
  const bump = (x: number, y: number, z: number, high: number) =>
    high * (sqrt(max(0, 1 - min(1, cell(x, y, z)) ** 2)) - 0.75)

  // --- The outline of one side: r and y, from the bottom around to the rim, and from the bottom up through the pocket ---
  const [outs, ups, downs] = [by(18, 44, 92), by(6, 14, 30), by(12, 30, 62)]
  type Point = { r: number; y: number; nr: number; ny: number; high: number }
  const RIM = 24
  const outer: Point[] = Array.from({ length: outs + 1 }, (_, i) => {
    const last = Math.asin(RIM / WIDE)
    const turn = mix(0, PI - last, i / outs)
    return { r: WIDE * sin(turn), y: -TALL * cos(turn), nr: sin(turn), ny: -cos(turn), high: 5 }
  })
  const top = outer.at(-1)!
  top.high = 2
  const pocket: Point[] = Array.from({ length: downs + 1 }, (_, i) => {
    const share = i / downs
    // From the middle of the floor to the wall, up the wall, and round to the rim
    if (share < 0.15) return { r: (POCKET.narrow * share) / 0.15, y: POCKET.floor, nr: 0, ny: 1, high: 0 }
    if (share < 0.86) {
      const y = mix(POCKET.floor, POCKET.mouth - 5, (share - 0.15) / 0.71)
      return { r: radiusAt(y), y, nr: -1, ny: 0.3, high: 1.6 }
    }
    const t = (share - 0.86) / 0.14
    const y = POCKET.mouth - 5
    return {
      r: mix(radiusAt(y), top.r, t * t),
      y: mix(y, top.y, sqrt(t * (2 - t))),
      nr: 0,
      ny: 1,
      high: 2 * t,
    }
  })
  /** A point of the outline, turned round the axis and moved out or in by its bump. */
  const placed = (p: Point, turn: number, front: 1 | -1): Place => {
    const [c, s] = [cos(turn), sin(turn)]
    const lift = p.high ? bump(p.r * c, p.y, front * p.r * s, p.high) : 0
    const r = p.r < 1e-6 ? 0 : max(0, p.r + p.nr * lift)
    return [r * c, p.y + p.ny * lift, front * r * s]
  }
  const around = by(14, 40, 84)
  const strip = (
    line: readonly Point[],
    front: 1 | -1,
    from: number,
    to: number,
    steps: number,
    flip: boolean,
    shift = 0,
  ) => {
    const places: number[] = []
    const index: number[] = []
    line.forEach((p) => {
      for (let k = 0; k <= steps; k++) {
        const [x, y, z] = placed(p, mix(from, to, k / steps), front)
        places.push(...m([x, y, z + shift]))
      }
    })
    const row = steps + 1
    for (let i = 0; i < line.length - 1; i++)
      for (let k = 0; k < steps; k++) {
        const [a, b, c, d] = [i * row + k, i * row + k + 1, (i + 1) * row + k, (i + 1) * row + k + 1]
        if ((front === 1) === flip) index.push(a, c, b, b, c, d)
        else index.push(a, b, c, b, d, c)
      }
    return solidOf(places, index)
  }
  /** The flat face of a half: between the way up the middle and the pocket, and the way round the outside. */
  const face = (front: 1 | -1, z: number) => {
    const places: number[] = []
    const index: number[] = []
    const inner: Point[] = [
      ...Array.from({ length: ups }, (_, i) => ({ r: 0, y: mix(outer[0]!.y, POCKET.floor, i / ups), nr: 0, ny: 0, high: 0 })), // prettier-ignore
      ...pocket,
    ]
    const wide = by(5, 26, 60)
    for (const turn of [0, PI]) {
      const start = places.length / 3
      inner.forEach((p, i) => {
        const a = placed(p, turn, front)
        // The two ways have a different number of points
        const at = (i / (inner.length - 1)) * outs
        const [low, t] = [min(outs - 1, floor(at)), at - min(outs - 1, floor(at))]
        const [b, c] = [placed(outer[low]!, turn, front), placed(outer[low + 1]!, turn, front)]
        const o = [mix(b[0], c[0], t), mix(b[1], c[1], t)] as const
        for (let k = 0; k <= wide; k++)
          places.push(...m([mix(a[0], o[0], k / wide), mix(a[1], o[1], k / wide), z]))
      })
      const row = wide + 1
      for (let i = 0; i < inner.length - 1; i++)
        for (let k = 0; k < wide; k++) {
          const [a, b, c, d] = [0, 1, row, row + 1].map((n) => start + i * row + k + n) as [number, number, number, number] // prettier-ignore
          if ((turn === 0) === (front === -1)) index.push(a, b, c, b, d, c)
          else index.push(a, c, b, b, c, d)
        }
    }
    return solidOf(places, index)
  }
  const [GREASY, POLAR] = [new Color(COLORS.greasy), new Color(COLORS.polar)]
  /** On the face of the cut, the cells look like atoms that lie close together. */
  const packed = (point: Vector3, target: Color) =>
    target.multiplyScalar(
      1.1 - 0.3 * min(1, cell((point.x / MM) * 1.7, (point.y / MM) * 1.7, 3) * 1.15) ** 3,
    )
  const lumpy = (point: Vector3, target: Color) =>
    target.multiplyScalar(1.12 - 0.42 * min(1, cell(point.x / MM, point.y / MM, point.z / MM)) ** 2)
  const walls = (point: Vector3, target: Color) => lumpy(point, target.copy(point.x < 0 ? GREASY : POLAR))
  const protein = body('protein', 'protein')
  for (const front of [-1, 1] as const) {
    const shift = front === -1 ? -0.05 : 0.3
    protein(strip(outer, front, 0, PI, around, true, shift), 'plastic', COLORS.outside, {
      tint: lumpy,
      smooth: true,
    })
    protein(strip(pocket, front, 0, PI, around, false, shift), 'plastic', COLORS.face, {
      tint: walls,
      smooth: true,
    })
    protein(face(front, shift), 'bone', COLORS.face, { tint: packed, smooth: true })
  }

  // --- The two walls of the pocket, as linings with a thickness that shows on the cut ---
  const wall = pocket.filter((p) => p.y > POCKET.floor + 0.5 && p.y < POCKET.mouth - 3 && p.high === 1.6)
  const lining = (part: string, from: number, to: number, color: number) => {
    const put = body(part, part)
    const steps = by(5, 16, 34)
    const inner = wall.map((p) => ({ ...p, r: p.r - 1.3 }))
    const [a, b] = [
      strip(inner, -1, from, to, steps, false, -0.02),
      strip(wall, -1, from, to, steps, true, -0.02),
    ]
    for (const g of [a, b]) put(g, 'plastic', color, { tint: lumpy, smooth: true })
    // The edge on the cut
    const edge = from === 0 ? 0 : PI
    const places = wall.flatMap((p, i) => [...m([...placed(inner[i]!, edge, -1).slice(0, 2), 0.06]), ...m([...placed(p, edge, -1).slice(0, 2), 0.06])]) // prettier-ignore
    const index: number[] = []
    for (let i = 0; i < wall.length - 1; i++) {
      const [p, q, r, s] = [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 3]
      if (edge === 0) index.push(p, q, r, q, s, r)
      else index.push(p, r, q, q, r, s)
    }
    put(solidOf(places, index), 'plastic', color, { smooth: true })
  }
  lining('greasy-wall', PI / 2, PI, COLORS.greasy)
  lining('polar-wall', 0, PI / 2, COLORS.polar)

  // --- The folded chain, behind the face of the cut, in the half that stays ---
  // Coils and straight pieces take turns, as in real proteins
  const chain = body('chain', 'chain', { unshaded: true })
  const corners: readonly (readonly [number, number])[] = [
    [-21, 39], [-42, 24], [-20, 18], [-49, 4], [-20, -3], [-46, -19], [-14, -17], [-25, -39], [0, -25], [6, -43],
    [17, -22], [36, -34], [20, -7], [49, -13], [21, 7], [49, 12], [21, 21], [39, 28], [21, 40],
  ] // prettier-ignore
  const thread: Place[] = []
  corners.slice(1).forEach((b, i) => {
    const a = corners[i]!
    const long = hypot(b[0] - a[0], b[1] - a[1])
    const [ux, uy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    const coil = i % 2 === 1
    const count = coil ? by(10, 22, 40) : 3
    for (let k = 0; k < count; k++) {
      const share = k / count
      const wide = coil ? 3 * min(1, share * 6, (1 - share) * 6) : 0
      const turn = (share * long * 2 * PI) / 7.5
      const side = wide * cos(turn)
      thread.push([
        a[0] + ux * long * share - uy * side,
        a[1] + uy * long * share + ux * side,
        -4.4 - wide * sin(turn),
      ])
    }
  })
  chain(limb(curve(thread, by(1, 2, 3)).map(m), 0.95 * MM, by(4, 7, 12)), 'bone', COLORS.chain, {
    smooth: true,
  })

  // --- The zinc and its three holders ---
  const ball = (r: number) => new SphereGeometry(r * MM, by(9, 18, 32), by(6, 12, 22))
  body('zinc', 'zinc')(ball(3.7).translate(...m(ZINC)), 'machined', COLORS.zinc, { smooth: true })
  const holders = body('holders', 'holders', { unshaded: true })
  for (const turn of [-PI / 2 - 1.05, -PI / 2, -PI / 2 + 1.05]) {
    // A ring with five corners, one of them at the zinc
    const [cx, cy] = [ZINC[0] + 8 * cos(turn), ZINC[1] + 8 * sin(turn)]
    const corner = (k: number): Place => [cx + 3.1 * cos(turn + PI + (k * 2 * PI) / 5), cy + 3.1 * sin(turn + PI + (k * 2 * PI) / 5), -1] // prettier-ignore
    for (let k = 0; k < 5; k++) {
      holders(limb([m(corner(k)), m(corner(k + 1))], 0.75 * MM, by(5, 8, 14)), 'ceramic', COLORS.holder, {
        smooth: true,
      })
      holders(ball(k === 0 ? 1.5 : 1.15).translate(...m(corner(k))), 'ceramic', k === 0 ? ELEMENTS.nitrogen : COLORS.holder, { smooth: true }) // prettier-ignore
    }
    const to = corner(2.5)
    holders(
      limb([m(to), m([to[0] + 4 * cos(turn), to[1] + 4 * sin(turn), -1.6])], 0.75 * MM, by(5, 8, 14)),
      'ceramic',
      COLORS.holder,
      { smooth: true },
    )
  }

  // --- Molecules: balls and sticks ---
  const molecule = (part: string, name: string, { atoms, bonds }: Molecule) => {
    const put = body(part, name, { unshaded: true })
    for (const [element, at] of atoms as readonly Atom[])
      put(ball(BALLS[element]).translate(...m(at)), 'ceramic', ELEMENTS[element], { smooth: true })
    for (const [a, b] of bonds)
      put(limb([m(atoms[a]![1]), m(atoms[b]![1])], 0.8 * MM, by(5, 8, 14)), 'ceramic', COLORS.stick, {
        smooth: true,
      })
  }
  molecule('carbon-dioxide', 'in', CARBON_DIOXIDE)
  molecule('carbon-dioxide', 'blocked', CARBON_DIOXIDE)
  molecule('bicarbonate', 'out', BICARBONATE)
  molecule('water', 'water', WATER)
  molecule('drug', 'drug', DRUG)
  const dots = body('hydrogen-bond', 'dots', { unshaded: true })
  const middle = DOTS[1]!
  for (const [x, y, z] of DOTS)
    dots(ball(0.55).translate(...m([x - middle[0], y - middle[1], z - middle[2]])), 'ceramic', 0xffffff, {
      smooth: true,
    })

  const sized = (size: number) => new Vector3(1, 1, 1).multiplyScalar(max(1e-5, size))
  const axis = new Vector3(0, 0, 1)
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {
      dots: { position: new Vector3(...m(middle)), scale: sized(bondAt(phase)) },
    }
    for (const guest of ['in', 'out', 'drug', 'blocked', 'water'] as Guest[]) {
      const { at, size, turn } = guestAt(guest, phase)
      made[guest] = {
        position: new Vector3(...m(at)),
        scale: sized(size),
        rotation: new Quaternion().setFromAxisAngle(axis, turn),
      }
    }
    return made
  }
  return { bodies, pose, frames: 160 }
}
