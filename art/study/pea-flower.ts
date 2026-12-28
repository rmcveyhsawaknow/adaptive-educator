// A pea flower on a wooden foot, about six times as large as a real one. It is the same on its left and on its right,
// and the cut runs through its middle. How the pollen, the cells and the pod move is in pea-flower-motion.ts.
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Matrix3,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  NEW,
  OVARY,
  PEA,
  PEAS,
  PIECES,
  STIGMA,
  WAY,
  antherAt,
  cellAt,
  fallAt,
  foldAt,
  grainAt,
  inPod,
  isRound,
  openAt,
  peaAt,
  pieceAt,
  podSize,
  seedAt,
  stamenAt,
  type Point,
} from './pea-flower-motion.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const { PI, abs, cos, max, min, sin, sqrt } = Math

const COLORS = {
  stalk: 0x7ea653,
  sepal: 0x86b05a,
  banner: 0xe9c6de,
  wing: 0xbf74ab,
  keel: 0xeaf0d4,
  filament: 0xf3f1da,
  anther: 0xe9c84a,
  style: 0x93bd58,
  stigma: 0xf4efc0,
  ovary: 0x8fbf55,
  ovule: 0xe4efc4,
  tube: 0xfff6d8,
  R: 0xe07a18,
  r: 0x5a3aa6,
  pea: 0x9fc750,
  wrinkled: 0xa9bf62,
  wood: 0x9a7650,
}

/** The base of the flower in the room. The foot of the model stands at 0. */
const BASE = new Vector3(-52, 74, 0)

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const mm = 0.001
  const bodies: Body[] = []
  const body = (part: string, name: string, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, how: Partial<Piece> = {}) =>
      void made.pieces.push({ geometry: geometry.scale(mm, mm, mm), surface, color, ...how })
  }
  const place = ([x, y, z]: Point) => new Vector3(x, y, z).add(BASE).multiplyScalar(mm)

  type Skin = (s: number, t: number) => Point
  /**
   * A thin closed sheet: `skin` gives its middle for `s` and `t` from 0 to 1. `round` joins the sides where t is 0
   * and 1 to a pipe.
   */
  function sheet(
    skin: Skin,
    ns: number,
    nt: number,
    thick: number,
    round = false,
    frames: Matrix3[] = [],
  ): BufferGeometry {
    const places: number[] = []
    const index: number[] = []
    const e = 1e-3
    const [ds, dt, way] = [new Vector3(), new Vector3(), new Vector3()]
    const v = (s: number, t: number) => new Vector3(...skin(s, t))
    for (const side of [1, -1])
      for (let i = 0; i <= ns; i++)
        for (let k = 0; k <= nt; k++) {
          const [s, t] = [i / ns, k / nt]
          ds.subVectors(v(min(1, s + e), t), v(max(0, s - e), t))
          const [t0, t1] = round ? [t - e, t + e] : [max(0, t - e), min(1, t + e)]
          dt.subVectors(v(s, t1), v(s, t0))
          way.crossVectors(ds, dt).normalize()
          frames.push(new Matrix3().setFromMatrix4(new Matrix4().makeBasis(ds, dt, way)))
          const at = v(s, t).addScaledVector(way, (side * thick) / 2)
          places.push(at.x, at.y, at.z)
        }
    const row = nt + 1
    const half = (ns + 1) * row
    const quad = (a: number, b: number, c: number, d: number) => index.push(a, b, c, a, c, d)
    for (let i = 0; i < ns; i++)
      for (let k = 0; k < nt; k++) {
        const a = i * row + k
        quad(a, a + row, a + row + 1, a + 1)
        quad(half + a, half + a + 1, half + a + row + 1, half + a + row)
      }
    for (let k = 0; k < nt; k++) {
      quad(k, k + 1, half + k + 1, half + k)
      const a = ns * row + k
      quad(a, half + a, half + a + 1, a + 1)
    }
    if (!round)
      for (let i = 0; i < ns; i++) {
        const a = i * row
        quad(a, half + a, half + a + row, a + row)
        const b = a + nt
        quad(b, b + row, half + b + row, half + b)
      }
    const made = new BufferGeometry()
    made.setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
    made.setIndex(index)
    made.computeVertexNormals()
    return made
  }
  /** A sheet that goes from one shape to another. */
  function changing(
    part: string,
    pieces: { from: Skin; to: Skin; round?: boolean }[],
    size: [number, number],
    thick: number,
    color: number,
    surface: Surface,
  ) {
    const key = (x: number, y: number, z: number) =>
      [x, y, z].map((n) => Math.round((n / mm) * 200)).join(' ')
    /** For each point: where it goes, and how what lies close to it turns and stretches. */
    const goes = new Map<string, { to: Vector3; turn: Matrix3 }>()
    /** Finds a point again. Numbers are rounded on the way, so it may have the key of a place right beside it. */
    const near = ({ x, y, z }: Vector3) => {
      const e = mm / 250
      for (const a of [0, -e, e])
        for (const b of [0, -e, e])
          for (const c of [0, -e, e]) {
            const found = goes.get(key(x + a, y + b, z + c))
            if (found) return found
          }
      return undefined
    }
    // The kit asks for a point of the sheet, and then for two that lie close beside it
    let last = { at: new Vector3(), to: new Vector3(), turn: new Matrix3() }
    const add = body(part, part, {
      // Shade baked into a closed flower would stay on its petals when they open
      unshaded: true,
      morphs: [
        (point) => {
          const found = near(point)
          if (found) last = { at: point.clone(), ...found }
          return point.clone().sub(last.at).applyMatrix3(last.turn).add(last.to)
        },
      ],
    })
    for (const { from, to, round } of pieces) {
      const [f, g]: [Matrix3[], Matrix3[]] = [[], []]
      const [a, b] = [sheet(from, ...size, thick, round, f), sheet(to, ...size, thick, round, g)]
      const [p, q] = [a.attributes.position!, b.attributes.position!]
      for (let i = 0; i < p.count; i++)
        goes.set(key(p.getX(i) * mm, p.getY(i) * mm, p.getZ(i) * mm), {
          to: new Vector3().fromBufferAttribute(q as BufferAttribute, i).multiplyScalar(mm),
          turn: g[i]!.clone().multiply(f[i]!.clone().invert()),
        })
      add(a, surface, color, { smooth: true })
    }
  }
  const curve = (points: readonly Point[]) =>
    new CatmullRomCurve3(
      points.map((p) => new Vector3(...p)),
      false,
      'centripetal',
    )
  const ball = (r: number, a: number, b: number) => new SphereGeometry(r, a, b)

  // --- Foot and stalk. These stand in the room, and all else hangs on the base of the flower ---
  const stalk = body('stalk', 'stalk')
  stalk(new CylinderGeometry(34, 37, 10, by(18, 44, 72)).translate(0, 5, 0), 'leaf', COLORS.wood)
  stalk(
    new TubeGeometry(
      curve([
        [0, 8, 0],
        [-20, 26, 0],
        [-58, 42, 0],
        [-76, 58, 0],
        [-70, 74, 0],
        [-48, 74, 0],
      ]),
      by(16, 40, 70),
      4,
      by(7, 14, 22),
    ),
    'leaf',
    COLORS.stalk,
  )

  // --- Sepals: a green cup with five points ---
  const cup =
    (open: number): Skin =>
    (s, t) => {
      const turn = t * 2 * PI
      const [up, side] = [cos(turn), sin(turn)]
      const rim = 0.45
      const lobe = abs(cos((turn * 5) / 2)) ** 0.8
      const near = min(1, s / rim)
      // The cup itself, round and a little wider at its rim
      const x = 1 + 19 * near
      const r = 4 + 16.5 * sin((near * PI) / 2) ** 0.8
      const far = max(0, (s - rim) / (1 - rim)) * (3 + 25 * lobe)
      const top = max(0, up)
      const lean = 0.38 + 0.5 * top + open * (0.35 + 1.15 * top * top)
      const out = r + far * sin(lean)
      return [x + far * cos(lean), out * up, out * side]
    }
  changing(
    'sepals',
    [{ from: cup(0), to: cup(1), round: true }],
    [by(6, 16, 30), by(25, 60, 110)],
    1.3,
    COLORS.sepal,
    'leaf',
  )

  // --- Banner: one large petal, folded over the others, and later standing up behind them ---
  const spine = (points: readonly Point[]) => {
    const line = curve(points)
    return (s: number) => line.getPoint(s)
  }
  const folded = spine([
    [3, 5, 0],
    [22, 20, 0],
    [48, 47, 0],
    [84, 73, 0],
    [115, 68, 0],
    [131, 43, 0],
    [130, 16, 0],
  ])
  const standing = spine([
    [3, 5, 0],
    [16, 18, 0],
    [25, 40, 0],
    [27, 68, 0],
    [19, 95, 0],
    [4, 116, 0],
  ])
  /** From 0 to 1 while `n` runs from 0 to `to`: petals begin narrow, inside the cup of the sepals. */
  const widen = (n: number, to: number) => {
    const near = min(1, n / to)
    return near * near * (3 - 2 * near)
  }
  const broad = (s: number) => 4 + 66 * widen(s, 0.42) * sqrt(max(0, 1 - max(0, (s - 0.6) / 0.4) ** 2.2))
  const banner =
    (open: boolean): Skin =>
    (s, t) => {
      const across = (t * 2 - 1) * broad(s)
      const far = abs(across)
      const way = across < 0 ? -1 : 1
      if (open) {
        const { x, y } = standing(s)
        const notch = s > 0.8 ? ((s - 0.8) / 0.2) ** 2 * 7 * max(0, 1 - far / 16) : 0
        return [x - 0.0045 * across * across * s, y - notch, across]
      }
      const { x, y } = folded(s)
      const r = min(23.5, 3 + 60 * s)
      const bend = min(PI / 2, far / r)
      return [
        x - 0.05 * far * s,
        y - r * (1 - cos(bend)) - max(0, far - (r * PI) / 2),
        way * r * sin(bend) * (1 - 0.35 * max(0, s - 0.75) * 4 * min(1, far / 20)),
      ]
    }
  changing(
    'banner',
    [{ from: banner(false), to: banner(true) }],
    [by(11, 32, 60), by(10, 30, 56)],
    1.2,
    COLORS.banner,
    'membrane',
  )

  // --- Wings: one petal on each side ---
  const wing =
    (side: 1 | -1, open: number): Skin =>
    (s, t) => {
      const h = 2.5 + 25 * widen(s, 0.52) * sqrt(max(0, 1 - max(0, (s - 0.55) / 0.45) ** 2.2))
      const v = t * 2 - 1
      const x = 5 + 107 * s
      const y = 2 + 22 * s * s + v * h - open * 10 * s
      const bulge = 4 + 15.5 * min(1, s * 3) ** 0.7 - 3.5 * s * v * v - 7 * max(0, s - 0.7)
      const spread = open * (sin(s * 1.5) * 24 + 7 * s * v)
      return [x - open * 5 * s, y, side * (bulge + spread)]
    }
  changing(
    'wings',
    ([1, -1] as const).map((side) => ({ from: wing(side, 0), to: wing(side, 1) })),
    [by(9, 26, 48), by(6, 16, 30)],
    1.1,
    COLORS.wing,
    'membrane',
  )

  // --- Keel: a boat of two petals grown together, closed around the pistil and the stamens ---
  const boat = curve([
    [6, 0, 0],
    [30, -1, 0],
    [62, -1, 0],
    [84, 6, 0],
    [95, 26, 0],
    [97, 48, 0],
    [97, 68, 0],
  ])
  const keel: Skin = (s, t) => {
    const at = boat.getPoint(s)
    const ahead = boat.getTangent(s)
    const turn = (t * 2 - 1) * PI * 0.94
    const tip = sqrt(max(0, 1 - max(0, (s - 0.72) / 0.28) ** 2.4))
    const start = 0.42 + 0.58 * widen(s, 0.12)
    const tall = 1 + 17 * start * tip * (1 - 0.12 * s)
    const wide = 1 + 14.4 * start * tip
    // From the side that is down or in front, around to a narrow slit
    const [nx, ny] = [ahead.y, -ahead.x]
    return [at.x + nx * tall * cos(turn), at.y + ny * tall * cos(turn), wide * sin(turn)]
  }
  body('keel', 'keel')(sheet(keel, by(13, 38, 70), by(11, 30, 54), 1.1), 'membrane', COLORS.keel, {
    crease: 60,
  })

  // --- Stamens: nine have grown together below, and one is free ---
  const stamens = body('stamens', 'stamens')
  const trough: Skin = (s, t) => {
    const turn = (t * 2 - 1) * PI * 0.82
    const x = 10 + 63 * s
    // Close around the ovary, which is thinner at its base
    const fit = sqrt(max(0, 1 - max(0, 1 - (2 * (x - OVARY.from)) / OVARY.long) ** 3.2))
    return [x, -(OVARY.tall * fit + 1.6) * cos(turn) + s * 1.5, (OVARY.wide * fit + 1.8) * sin(turn)]
  }
  stamens(sheet(trough, by(4, 10, 16), by(14, 30, 50), 0.9), 'membrane', COLORS.filament, { crease: 60 })
  const anthers = body('anthers', 'anthers')
  for (let i = 0; i < 10; i++) {
    const at = antherAt(i)
    const turn = stamenAt(i)
    const [down, aside] = [-13 * cos(turn * 0.8) + 1.5, 10.8 * sin(turn * 0.8)]
    // The free one lies over the slit of the others
    const line: Point[] = i
      ? [[72, down, aside], [84, down + 6, aside], [mix(at[0], 95, 0.2), 27 + down * 0.35, at[2]], at]
      : [[12, 9.4, -1], [28, 13.4, -1], [70, 14.5, -1], [83, 27, -1], at]
    stamens(new TubeGeometry(curve(line), by(6, 18, 34), 0.75, by(3, 7, 10)), 'membrane', COLORS.filament)
    for (const half of [-1, 1])
      anthers(
        ball(1, by(6, 13, 22), by(4, 9, 16))
          .scale(1.45, 3.4, 1.45)
          .translate(half * 1.15, 0, 0)
          .rotateY(-turn)
          .translate(...at),
        'fat',
        COLORS.anther,
      )
  }

  // --- Pistil ---
  const { from, long, tall, wide, wall } = OVARY
  const hull =
    (inset: number): Skin =>
    (s, t) => {
      const turn = t * 2 * PI
      const fat = max(0.02, sqrt(max(0, 1 - abs(2 * s - 1) ** 3.2)))
      const [a, b] = [max(0.05, tall * fat - inset), max(0.05, wide * fat - inset)]
      return [inset + s * (long - 2 * inset), a * cos(turn), -b * sin(turn)]
    }
  // The ovary is drawn from the place where it grows on, so that it can become a pod
  const skins = (outer: Skin, inner: Skin, ns: number, nt: number) => {
    const made = sheet((s, t) => outer(s, t), ns, nt, 0, true)
    const p = made.attributes.position as BufferAttribute
    const half = (ns + 1) * (nt + 1)
    for (let i = 0; i <= ns; i++)
      for (let k = 0; k <= nt; k++) {
        p.setXYZ(i * (nt + 1) + k, ...outer(i / ns, k / nt))
        p.setXYZ(half + i * (nt + 1) + k, ...inner(i / ns, k / nt))
      }
    made.computeVertexNormals()
    return made
  }
  body('ovary', 'ovary')(skins(hull(0), hull(wall), by(14, 36, 60), by(16, 36, 60)), 'leaf', COLORS.ovary, {
    crease: 60,
  })
  const ovules = body('ovules', 'ovules')
  for (let i = 0; i < PEAS.length; i++) {
    const [x, y] = seedAt(i)
    const shell =
      (r: number): Skin =>
      (s, t) => {
        const [up, turn] = [-PI / 2 + s * PI, t * 2 * PI]
        const c = max(0.002, cos(up))
        return [x - from + r * c * cos(turn), y + r * 1.12 * sin(up), r * 0.95 * c * sin(turn)]
      }
    ovules(skins(shell(4.7), shell(3.9), by(6, 15, 26), by(8, 20, 36)), 'fat', COLORS.ovule, {
      crease: 60,
    })
    ovules(
      new CylinderGeometry(0.8, 1, 4, by(5, 9, 14)).rotateZ(0.5).translate(x - from - 1.8, y + 6.6, -0.6),
      'fat',
      COLORS.ovule,
    )
  }
  const style = body('style', 'style')
  style(
    new TubeGeometry(
      curve([...WAY.slice(0, 5), [69, 5, 0]] as Point[]),
      by(12, 30, 50),
      2.9,
      by(7, 14, 22),
    ).translate(-STIGMA[0], -STIGMA[1], 0),
    'leaf',
    COLORS.style,
  )
  body('stigma', 'stigma')(
    ball(4.2, by(9, 20, 32), by(6, 14, 22))
      .scale(1, 0.8, 1)
      .translate(0, 0.6, 0),
    'fat',
    COLORS.stigma,
  )

  // --- Pollen, tubes and the cells that meet ---
  PEAS.forEach(([, pollen], i) => {
    body('pollen', `grain-${i}`, { unshaded: true })(
      ball(1.9, by(7, 14, 22), by(5, 10, 16)),
      'fat',
      COLORS[pollen],
      { smooth: true },
    )
    body('pollen-cells', `cell-${i}`, { unshaded: true })(
      ball(1.75, by(7, 14, 22), by(5, 10, 16)),
      'ceramic',
      COLORS[pollen],
      { smooth: true },
    )
  })
  PIECES.forEach(({ lines, tubes }, which) => {
    const add = body('pollen-tubes', `tube-${which}`, { unshaded: true })
    const [x, y, z] = lines[0]![0]!
    lines.forEach((line, branch) => {
      // Side by side on the way that they share, and one alone into each young seed
      const many = lines.length > 1 && branch === 0 ? tubes : lines.length === 1 && which < 2 ? tubes : 1
      for (let k = 0; k < many; k++)
        add(
          new TubeGeometry(curve(line), by(3, 8, 18), 0.42, by(3, 6, 10)).translate(
            (k - (many - 1) / 2) * (which < 2 ? 0.75 : 0) - x,
            (k - (many - 1) / 2) * (which < 2 ? 0.2 : 0.7) - y,
            0.3 - z,
          ),
          'plastic',
          COLORS.tube,
        )
    })
  })
  for (const letter of ['R', 'r'] as const) {
    const eggs = body('egg-cells', `eggs-${letter}`)
    PEAS.forEach(([egg], i) => {
      const [x, y] = seedAt(i)
      if (egg === letter)
        eggs(
          ball(1.9, by(7, 14, 22), by(5, 10, 16)).translate(x - from - 1.5, y - 1.2, 0),
          'ceramic',
          COLORS[letter],
          { smooth: true },
        )
    })
  }

  // --- Peas ---
  PEAS.forEach((_, i) => {
    const round = isRound(i)
    const folds = (point: Vector3) => {
      const { x, y, z } = point.clone().divideScalar(PEA * mm)
      const fold =
        abs(sin(5.2 * x + 2.4 * sin(3.1 * y) + 1.3 * z)) * 0.5 +
        abs(sin(4.6 * y - 2.1 * sin(2.7 * z) + 1.7 * x)) * 0.5
      return point.multiplyScalar(0.58 + 0.42 * fold ** 0.6)
    }
    body(round ? 'round-peas' : 'wrinkled-pea', `pea-${i}`, {
      unshaded: true,
      morphs: round ? undefined : [folds],
    })(
      ball(PEA, by(round ? 12 : 22, 28, 48), by(round ? 8 : 16, 20, 34)),
      'plastic',
      round ? COLORS.pea : COLORS.wrinkled,
      { smooth: true },
    )
  })

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {}
    const base = place([0, 0, 0])
    const open = openAt(phase)
    const fall = fallAt(phase)
    // Petals and stamens dry up, and sink to the foot
    const dry = (share: number): Pose =>
      share >= 1
        ? { position: base, scale: none }
        : {
            position: base.clone().add(new Vector3(0.03 * share, -0.05 * share * share, 0)),
            scale: new Vector3(1, 1, 1).multiplyScalar(1 - 0.75 * share),
          }
    made['sepals'] = { position: base, morphs: [open] }
    made['banner'] = { ...dry(fall), morphs: [open] }
    made['wings'] = { ...dry(fall), morphs: [open] }
    for (const name of ['keel', 'stamens', 'anthers']) made[name] = dry(fall)
    const size = new Vector3(...podSize(phase))
    const root = place([from, 0, 0])
    made['ovary'] = { position: root, scale: size }
    const young = phase >= NEW || phase < 0.72 ? size : none
    made['ovules'] = { position: root, scale: young }
    const eggs = phase >= NEW || phase < 0.64 ? size : none
    for (const letter of ['R', 'r']) made[`eggs-${letter}`] = { position: root, scale: eggs }
    // The style dries up at the tip of the pod
    const beak = max(1e-5, 1 - fall)
    const tip = inPod([from + long, 0, 0], phase)
    const start = inPod([from + long, 0, 0], 0)
    const styleAt = new Vector3(...STIGMA).sub(new Vector3(...start)).multiplyScalar(beak)
    const at = place([tip[0] + styleAt.x, tip[1] + styleAt.y, 0])
    for (const name of ['style', 'stigma'])
      made[name] = { position: at, scale: new Vector3(beak, beak, beak) }
    PIECES.forEach(({ lines }, i) => {
      const grown = phase < 0.57 ? pieceAt(i, phase) : 0
      made[`tube-${i}`] = {
        position: place(lines[0]![0]!),
        scale: grown > 0.01 ? new Vector3(grown, grown, grown) : none,
      }
    })
    PEAS.forEach((_, i) => {
      const grain = grainAt(i, phase)
      made[`grain-${i}`] = { position: place(grain.at), scale: grain.there ? new Vector3(1, 1, 1) : none }
      const cell = cellAt(i, phase)
      const [x, y, z] = phase > 0.56 ? inPod(cell.at, phase) : cell.at
      made[`cell-${i}`] = {
        position: place([x, y, z + 2.2 * (phase < 0.5 ? 1 : 0)]),
        scale: cell.there ? new Vector3(1, 1, 1) : none,
      }
      const r = peaAt(phase) / PEA
      const [px, , pz] = inPod(seedAt(i), phase)
      made[`pea-${i}`] = {
        position: place([px, 0, pz]),
        rotation: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), i * 0.7),
        scale: r > 0.01 ? new Vector3(r, r, r) : none,
        ...(isRound(i) ? {} : { morphs: [foldAt(phase)] }),
      }
    })
    return made
  }
  return { bodies, pose, frames: by(66, 100, 200), jumps: [NEW] }
}
