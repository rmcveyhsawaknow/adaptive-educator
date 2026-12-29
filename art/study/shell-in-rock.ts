// A block of the ground with fossils in it: a sea, a swamp and a river plain left one layer each. Later a river cut into
// them. Each layer has a back and a front half with a face of its own, a little on each side of the cut, so that the
// section keeps the real colors. Sizes, history and motion are in shell-in-rock-motion.ts.
import {
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  SphereGeometry,
  Vector3,
} from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, workshop, type Point } from './parts.ts'
import {
  DEEP,
  fernsAt,
  FRAMES,
  groundAt,
  grownAt,
  isStone,
  JUMPS,
  LAYERS,
  printsAt,
  RADIUS,
  RIVER,
  SEA,
  seaAt,
  shellAt,
  SHELLS,
  softAt,
  todayAt,
  WIDE,
  wornAt,
  wornTo,
} from './shell-in-rock-motion.ts'

const { cos, exp, max, PI, sin } = Math
const MM = 0.001
/** Where the back half ends and the front half starts. */
const [BACK, FRONT] = [-0.5, -0.15]
const COLORS = {
  'old-rock': 0x85818c,
  'sea-low': 0x7391a3,
  'sea-high': 0x7391a3,
  swamp: 0x5d4a3c,
  sand: 0xe0b568,
  sea: 0x3f8fd0,
  shell: 0xe9d9bb,
  band: 0xb5673f,
  soft: 0xd98a7a,
  eye: 0x1d1d22,
  stone: 0x9c5a2e,
  groove: 0x6a3a1c,
  print: 0x17120f,
  fern: 0x4f9a35,
  stem: 0x6a7d35,
  grass: 0x86a24a,
  trunk: 0x6b4a30,
  leaves: 0x3f7436,
  river: 0x3f9be6,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, tube, bar } = workshop(tier)
  const chance = (() => {
    let seed = 31
    return () => (seed = (seed * 16807) % 2147483647) / 2147483647
  })()

  // --- The layers ---
  const count = by(26, 60, 110)
  /** Half a layer, from end to end, in strips that can sink one by one when it is worn. */
  const slab = (low: number, high: number, from: number, to: number) => {
    const places: number[] = []
    const quad = (...corners: Point[]) => {
      const [a, b, c, d] = corners.map((corner) => corner.map((value) => value * MM))
      places.push(...a!, ...b!, ...c!, ...a!, ...c!, ...d!)
    }
    // Rows across the top keep the bands of the front face where they are
    const rows = by(2, 4, 6)
    const heights = Array.from({ length: rows + 1 }, (_, i) => low + ((high - low) * i) / rows)
    for (let i = 0; i < count; i++) {
      const [x1, x2] = [i, i + 1].map((n) => -WIDE + (2 * WIDE * n) / count) as [number, number]
      for (let r = 0; r < rows; r++) {
        const [y1, y2] = [heights[r]!, heights[r + 1]!]
        quad([x1, y1, to], [x2, y1, to], [x2, y2, to], [x1, y2, to])
        quad([x2, y1, from], [x1, y1, from], [x1, y2, from], [x2, y2, from])
      }
      quad([x1, high, to], [x2, high, to], [x2, high, from], [x1, high, from])
      quad([x1, low, from], [x2, low, from], [x2, low, to], [x1, low, to])
    }
    for (let r = 0; r < rows; r++) {
      const [y1, y2] = [heights[r]!, heights[r + 1]!]
      quad([-WIDE, y1, from], [-WIDE, y1, to], [-WIDE, y2, to], [-WIDE, y2, from])
      quad([WIDE, y1, to], [WIDE, y1, from], [WIDE, y2, from], [WIDE, y2, to])
    }
    const made = new BufferGeometry()
    made.setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
    made.computeVertexNormals()
    return made
  }
  LAYERS.forEach(({ part, name, from, to }, i) => {
    const add = body(part, name, true)
    bodies.at(-1)!.morphs = [(point) => point.setY(wornTo(point.x / MM, point.y / MM, i) * MM)]
    for (const [back, front] of [
      [-DEEP, BACK],
      [FRONT, DEEP],
    ] as const)
      add(slab(from, to, back, front), 'bone', COLORS[name], {
        crease: 20,
        tint: (point, target) =>
          target.multiplyScalar(0.95 + 0.07 * sin((point.y / MM) * 1.7 + sin((point.x / MM) * 0.06))),
      })
  })

  // --- A coiled shell. It grows wider with each turn, and its ribs run across ---
  const TURNS = 2.6
  const GROWS = 0.17
  const coil = (color: number, dark: number, ribs: number) => {
    const [along, around] = [by(36, 110, 200), by(6, 11, 18)]
    const end = 2 * PI * TURNS
    const places: number[] = []
    const point = (i: number, k: number): Point => {
      const angle = (end * i) / along
      const size = exp(GROWS * (angle - end))
      const middle = 0.68 * RADIUS * size
      const thick = 0.36 * RADIUS * size * (1 + ribs * sin(angle * 14))
      const turn = (2 * PI * k) / around
      const r = middle + thick * cos(turn)
      return [r * cos(angle), r * sin(angle), 0.85 * thick * sin(turn)]
    }
    const add = (...corners: Point[]) => {
      for (const corner of corners) places.push(...corner.map((value) => value * MM))
    }
    for (let i = 0; i < along; i++)
      for (let k = 0; k < around; k++) {
        const [a, b, c, d] = [point(i, k), point(i, k + 1), point(i + 1, k + 1), point(i + 1, k)]
        add(a, c, b, a, d, c)
      }
    // Both ends are closed
    for (const i of [0, along]) {
      const middle: Point = [0, 1, 2].map(
        (n) =>
          Array.from({ length: around }, (_, k) => point(i, k)[n]!).reduce((a, b) => a + b, 0) / around,
      ) as unknown as Point
      for (let k = 0; k < around; k++)
        if (i) add(middle, point(i, k), point(i, k + 1))
        else add(middle, point(i, k + 1), point(i, k))
    }
    const made = new BufferGeometry()
    made.setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
    made.computeVertexNormals()
    return {
      geometry: made,
      tint: (at: Vector3, target: { lerp(color: never, share: number): unknown }) => {
        const stripe = sin(Math.atan2(at.y, at.x) * 14)
        return target.lerp(darkColor(dark) as never, max(0, stripe) * 0.7) as never
      },
    }
  }
  const darkColor = (hex: number) => ({
    r: ((hex >> 16) & 255) / 255,
    g: ((hex >> 8) & 255) / 255,
    b: (hex & 255) / 255,
  })
  /** How far behind the cut the shells lie. They stand out from the cut face, as a fossil does that was dug free. */
  const Z = -1.2
  SHELLS.forEach((_, i) => {
    const alive = coil(COLORS.shell, COLORS.band, 0.05)
    body('shell', `shell-${i}`)(alive.geometry, 'ceramic', COLORS.shell, { tint: alive.tint, crease: 60 })
    const stone = coil(COLORS.stone, COLORS.groove, 0.08)
    body('fossil', `fossil-${i}`)(stone.geometry, 'bone', COLORS.stone, { tint: stone.tint, crease: 60 })
    // The opening of the shell is at angle 2.6 turns. The head and the arms look out of it
    const soft = body('animal', `animal-${i}`)
    const angle = 2 * PI * TURNS
    const [mx, my] = [0.68 * RADIUS * cos(angle), 0.68 * RADIUS * sin(angle)]
    const [wx, wy] = [-sin(angle), cos(angle)]
    const at = (out: number, side: number, z: number): Point => [
      (mx + wx * out + cos(angle) * side) * MM,
      (my + wy * out + sin(angle) * side) * MM,
      z * MM,
    ]
    soft(
      new SphereGeometry(2.7 * MM, by(10, 18, 28), by(8, 14, 20)).translate(...at(1.2, 0, 0)),
      'bone',
      COLORS.soft,
      { smooth: true },
    )
    for (const side of [-1, 1])
      soft(
        new SphereGeometry(0.75 * MM, by(6, 12, 18), by(5, 9, 14)).translate(...at(2.2, 0.6, side * 2.3)),
        'ceramic',
        COLORS.eye,
        { smooth: true },
      )
    for (let n = 0; n < 8; n++) {
      const turn = (2 * PI * n) / 8
      const [s, z] = [1.5 * cos(turn), 1.5 * sin(turn)]
      soft(
        tube(
          smoothPath([
            at(2.6, s, z),
            at(5.5, s * 1.9, z * 1.9),
            at(9, s * 2.4 + 0.8 * sin(n * 2), z * 2.6),
          ]),
          0.45 * MM,
          by(3, 9, 14),
          by(4, 7, 10),
        ),
        'bone',
        COLORS.soft,
      )
    }
  })

  // --- The sea ---
  for (const [name, from, to] of [
    ['sea-back', -DEEP, BACK],
    ['sea-front', FRONT, DEEP],
  ] as const) {
    const water = new CylinderGeometry(1, 1, 1, 4, 1).rotateY(PI / 4)
    const size = Math.SQRT2 / 2
    body('sea', name, true)(
      water
        .scale(size * 2 * (WIDE - 0.4) * MM, (SEA - 34.4) * MM, size * (to - from - 0.6) * MM)
        .translate(0, ((SEA - 34.4) / 2) * MM, ((from + to) / 2) * MM),
      'glass',
      COLORS.sea,
    )
  }

  // --- The ferns of the swamp, and what is left of them ---
  /** A leaf of a fern: a stem with small leaves on both sides that get shorter to the tip. */
  const frond = (
    long: number,
    lay: (geometry: BufferGeometry) => BufferGeometry,
    add: ReturnType<typeof body>,
    colors: [number, number],
  ) => {
    add(
      lay(bar([0, 0, 0], [0, long * MM, 0], 0.028 * long * MM, 0.01 * long * MM, by(3, 6, 8))),
      'leaf',
      colors[1],
    )
    const pairs = by(4, 6, 7)
    for (let n = 1; n < pairs; n++) {
      const share = n / pairs
      const reach = long * 0.36 * (1 - share * 0.85)
      for (const side of [-1, 1])
        add(
          lay(
            new SphereGeometry(1, by(5, 8, 12), by(3, 5, 8))
              .scale((reach / 2) * MM, 0.05 * long * MM, 0.016 * long * MM)
              .translate((side * reach * MM) / 2, 0, 0)
              .rotateZ(side * 0.45)
              .translate(0, share * long * MM, 0),
          ),
          'leaf',
          colors[0],
          { smooth: true },
        )
    }
  }
  const ferns = body('ferns')
  const swampTop = LAYERS[3].to
  for (const [x, z] of [
    [-80, -17],
    [-52, 21],
    [-26, -18],
    [2, 20],
    [26, -17],
    [55, 21],
    [78, -17],
  ] as const) {
    const leaves = by(3, 5, 6)
    for (let n = 0; n < leaves; n++) {
      const turn = (2 * PI * n) / leaves + x
      frond(
        13 + 4 * chance(),
        (geometry) =>
          geometry
            .rotateX(0.75)
            .rotateY(turn)
            .translate(x * MM, 0, z * MM),
        ferns,
        [COLORS.fern, COLORS.stem],
      )
    }
  }
  const prints = body('leaf-prints')
  for (const [x, y, turn] of [
    [-88, 62, -1.25],
    [-58, 73, 1.75],
    [-44, 62, -1.4],
    [-12, 69, 1.4],
  ] as const)
    frond(
      17,
      // Nearly flat, and a little out of the face of the cut
      (geometry) =>
        geometry
          .scale(1, 1, 0.5)
          .rotateZ(turn)
          .translate(x * MM, y * MM, (BACK + 0.1) * MM),
      prints,
      [COLORS.print, COLORS.print],
    )

  // --- The place today ---
  const today = body('today')
  const tree = (x: number, z: number, size: number) => {
    const y = groundAt(x) - 1.2
    today(bar([x * MM, y * MM, z * MM], [x * MM, (y + 5) * MM, z * MM], 0.8 * MM), 'bone', COLORS.trunk)
    for (const n of [0, 1, 2])
      today(
        new ConeGeometry((size - n * 1.1) * MM, 6 * MM, by(7, 14, 22)).translate(
          x * MM,
          (y + 7 + n * 3.6) * MM,
          z * MM,
        ),
        'leaf',
        COLORS.leaves,
      )
  }
  for (const [x, z, size] of [
    [-86, -20, 5],
    [-70, 14, 4.4],
    [-60, -24, 5.2],
    [-40, -14, 4.6],
    [-28, 20, 4.8],
  ] as const)
    tree(x, z, size)
  for (let i = 0; i < by(50, 160, 300); i++) {
    const [x, z] = [-97 + chance() * 80, (chance() * 2 - 1) * (DEEP - 2)]
    today(
      new ConeGeometry(0.35 * MM, 2.6 * MM, 3, 1, true)
        .rotateZ((chance() - 0.5) * 0.8)
        .translate(x * MM, (groundAt(x) - 0.4) * MM, z * MM),
      'leaf',
      COLORS.grass,
    )
  }
  for (let i = 0; i < by(8, 18, 30); i++) {
    const [x, z] = [64 + chance() * 16, (chance() * 2 - 1) * (DEEP - 3)]
    today(
      new IcosahedronGeometry((0.7 + chance() * 1.1) * MM, by(0, 1, 1)).translate(
        x * MM,
        (groundAt(x) + 0.2) * MM,
        z * MM,
      ),
      'bone',
      COLORS['old-rock'],
    )
  }
  for (const [name, from, to] of [
    ['river-back', -DEEP, BACK],
    ['river-front', FRONT, DEEP],
  ] as const) {
    const [long, deep] = [RIVER.to - RIVER.from, to - from]
    body('river', name, true)(
      new CylinderGeometry(1, 1, 1, 4, 1)
        .rotateY(PI / 4)
        .scale(Math.SQRT1_2 * long * MM, 4 * MM, Math.SQRT1_2 * deep * MM)
        .translate(((RIVER.from + RIVER.to) / 2 - 0.2) * MM, (RIVER.high - 2) * MM, ((from + to) / 2) * MM),
      'ceramic',
      COLORS.river,
    )
  }

  const pose = (phase: number): Record<string, Pose> => {
    const worn = wornAt(phase)
    const made: Record<string, Pose> = {}
    LAYERS.forEach(({ name, from }, i) => {
      const share = grownAt(i, phase)
      made[name] = {
        ...(share > 0.001
          ? { position: new Vector3(0, from * (1 - share) * MM, 0), scale: new Vector3(1, share, 1) }
          : { ...HIDDEN, position: new Vector3(0, from * MM, 0) }),
        morphs: [worn],
      }
    })
    SHELLS.forEach((_, i) => {
      const { x, y } = shellAt(i, phase)
      const position = new Vector3(x * MM, y * MM, Z * MM)
      const stone = isStone(phase)
      made[`shell-${i}`] = stone ? { ...HIDDEN, position } : { position }
      made[`fossil-${i}`] = stone ? { position } : { ...HIDDEN, position }
      const soft = max(softAt(phase), 1e-5)
      made[`animal-${i}`] = { position, scale: new Vector3(soft, soft, soft) }
    })
    // The sea gets lower as it goes
    const sea = seaAt(phase)
    for (const name of ['sea-back', 'sea-front'])
      made[name] = {
        ...(sea > 0.001 ? { scale: new Vector3(1, sea, 1) } : HIDDEN),
        position: new Vector3(0, 34.2 * MM, 0),
      }
    const ferns = max(fernsAt(phase), 1e-5)
    made.ferns = {
      position: new Vector3(0, (swampTop - 0.5) * MM, 0),
      scale: new Vector3(ferns, ferns, ferns),
    }
    made['leaf-prints'] = printsAt(phase) ? {} : HIDDEN
    const now = max(todayAt(phase), 1e-5)
    // Trees and grass come up out of the ground
    made.today = now > 0.5 ? {} : HIDDEN
    for (const name of ['river-back', 'river-front']) made[name] = now > 0.5 ? {} : HIDDEN
    return made
  }
  return { bodies, pose, frames: FRAMES, jumps: JUMPS }
}
