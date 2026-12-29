// A gearbox with one pair of wheels. A small wheel on the upper shaft drives a large one on the lower shaft. The cut goes
// through the middle of both shafts. How they turn is in gear-reducer-motion.ts.
import { CylinderGeometry, DodecahedronGeometry, IcosahedronGeometry, Path, Shape, SphereGeometry, TorusGeometry, Vector3 } from 'three' // prettier-ignore
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, turned, workshop } from './parts.ts'
import {
  BALLS,
  BREATHER,
  cageAt,
  FLOOR,
  FRAMES,
  HIGH,
  largeAt,
  lengthOf,
  LOW,
  MODULE,
  OIL,
  PITCH,
  PLACE,
  PLUG,
  pointAt,
  RING,
  rounded,
  SHAFT,
  smallAt,
  stateAt,
  TEETH,
  WAYS,
  WHEN,
  type Spot,
} from './gear-reducer-motion.ts'

const { PI, sin, cos } = Math
const COLORS = {
  housing: 0x4f7f94,
  cover: 0x5d8fa5,
  bolt: 0x5f686f,
  steel: 0xb9bfc4,
  small: 0xc9a13e,
  large: 0x9aa7b1,
  ring: 0xd5dade,
  ball: 0xf0f2f3,
  cage: 0xc9a13e,
  rubber: 0x2b2f33,
  spring: 0xe3e6e8,
  oil: 0xd9a62e,
  drop: 0xe8b93a,
  glass: 0xcfe3ea,
  brass: 0xc9a13e,
  grime: 0x5a4632,
  magnet: 0xb23a34,
  flake: 0x3f464c,
  key: 0x4a525c,
  base: 0x8b9197,
}
/** The housing: half its inside length, height and depth, and its wall. */
const BOX = { x: 0.07, top: 0.166, floor: -0.156, z: 0.128, wall: 0.014 }

export function build(tier: Tier): StudySource {
  const { by, bodies, body: start, extruded, lathe, block } = workshop(tier)
  /** On the low tier, a body has one surface only, the one of its first piece. That saves draw calls. */
  const body = (...named: Parameters<typeof start>): ReturnType<typeof start> => {
    const add = start(...named)
    let only: Parameters<typeof add>[1] | undefined
    return (geometry, surface, color, more) =>
      add(geometry, tier === 'low' ? (only ??= surface) : surface, color, more)
  }
  const ROUND = by(13, 40, 64)
  /**
   * A solid turned around a line along x. Its outline is a list of place and radius, and closes itself. It may run either
   * way around, because one for the left side is the mirror picture of one for the right side.
   */
  const around = (outline: readonly (readonly [number, number])[], y = 0, sides = ROUND) => {
    const area = outline.reduce((sum, [x, r], i) => {
      const [toX, toR] = outline[(i + 1) % outline.length]!
      return sum + x * toR - toX * r
    }, 0)
    const line = area < 0 ? outline : [...outline].reverse()
    return lathe(
      [...line, line[0]!].map(([x, r]) => [r, x] as const),
      sides,
    )
      .rotateZ(-PI / 2)
      .translate(0, y, 0)
  }
  const ends = { high: HIGH, low: LOW }
  const rows = ['high', 'low'] as const

  // --- Housing: a frame around, a wall at the left and a cover at the right ---
  const { x: IN, top, floor, z: DEEP, wall } = BOX
  const middle = (top + floor) / 2
  const plate = (w: number, h: number, round: number) => {
    const [a, b] = [w / 2, h / 2]
    const shape = new Shape()
    shape.moveTo(-a + round, -b)
    shape.absarc(a - round, -b + round, round, -PI / 2, 0)
    shape.absarc(a - round, b - round, round, 0, PI / 2)
    shape.absarc(-a + round, b - round, round, PI / 2, PI)
    shape.absarc(-a + round, -b + round, round, PI, 1.5 * PI)
    return shape
  }
  const hole = (y: number, r: number) => {
    const path = new Path()
    path.absarc(0, y - middle, r, 0, 2 * PI, true)
    return path
  }
  const CURVE = by(3, 8, 14)
  const housing = body('housing')
  const frame = plate(2 * (DEEP + wall), top - floor + 2 * wall, 0.024)
  frame.holes.push(plate(2 * DEEP, top - floor, 0.012))
  housing(extruded(frame, 2 * IN, 0, CURVE).rotateY(PI / 2).translate(0, middle, 0), 'paint', COLORS.housing) // prettier-ignore
  const side = (add: ReturnType<typeof start>, way: 1 | -1, color: number) => {
    const shape = plate(2 * (DEEP + wall), top - floor + 2 * wall, 0.024)
    for (const row of rows) shape.holes.push(hole(ends[row], RING[row]))
    add(extruded(shape, wall, 0, by(4, 10, 16)).rotateY(PI / 2).translate(way * (IN + wall / 2), middle, 0), 'paint', color) // prettier-ignore
    for (const row of rows) {
      const r = RING[row]
      const [a, b] = [IN + wall, PLACE.end]
      add(around([[a, r], [a, r + 0.012], [b - 0.003, r + 0.01], [b, r + 0.007], [b, r]].map(([x, s]) => [way * x!, s!] as const), ends[row]), 'paint', color) // prettier-ignore
    }
  }
  side(housing, -1, COLORS.housing)
  const cover = body('cover')
  side(cover, 1, COLORS.cover)
  // The openings without a shaft are closed with a cap
  const caps = { left: 'low', right: 'high' } as const
  for (const [at, way] of [
    ['left', -1],
    ['right', 1],
  ] as const) {
    const row = caps[at]
    const add = at === 'left' ? housing : cover
    add(around([[way * 0.094, 0], [way * 0.094, RING[row]], [way * 0.104, RING[row]], [way * 0.106, RING[row] - 0.004], [way * 0.106, 0]], ends[row]), 'paint', at === 'left' ? COLORS.housing : COLORS.cover) // prettier-ignore
  }
  for (const z of [-1, 1])
    housing(block(2 * IN + 0.05, 0.03, 0.05, 0.004).translate(0, FLOOR + 0.0152, z * (DEEP - 0.012)), 'paint', COLORS.housing) // prettier-ignore
  const bolts = body('cover-bolts')
  for (const y of (tier === 'low' ? [-0.13, 0.14] : [-0.13, 0, 0.14]))
    for (const z of [-1, 1])
      bolts(new CylinderGeometry(0.0075, 0.0075, 0.007, 6).rotateZ(PI / 2).translate(IN + wall + 0.0034, y, z * (DEEP + 0.001)), 'dark-steel', COLORS.bolt) // prettier-ignore
  body('base')(block(0.4, 0.012, 0.36, 0.003).translate(0, FLOOR - 0.0062, 0), 'cast', COLORS.base)

  // --- Wheels: each tooth is a flat shape that gets narrower ---
  const wheel = (teeth: number, pitch: number, width: number, bore: number) => {
    const shape = new Shape()
    const step = (2 * PI) / teeth
    const [root, tip] = [pitch - 1.25 * MODULE, pitch + MODULE]
    const profile: [number, number][] = [[-0.36, root], [-0.235, pitch], [-0.12, tip], [0.12, tip], [0.235, pitch], [0.36, root]] // prettier-ignore
    for (let i = 0; i < teeth; i++)
      for (const [side, r] of tier === 'low' ? profile.filter((_, k) => k !== 1 && k !== 4) : profile) {
        const turn = (i + side) * step
        const to = [r * cos(turn), r * sin(turn)] as const
        if (i === 0 && side === -0.36) shape.moveTo(...to)
        else shape.lineTo(...to)
      }
    shape.closePath()
    const open = new Path()
    open.absarc(0, 0, bore, 0, 2 * PI, true)
    shape.holes.push(open)
    // The shape lies in x and y. After the turn, its x points up and its y to the front.
    return extruded(shape, width, 0, by(8, 20, 32)).rotateZ(PI / 2).rotateY(PI / 2).rotateX(PI) // prettier-ignore
  }
  const small = body('small-gear')
  small(wheel(TEETH.small, PITCH.small, 0.056, 0.0179), 'machined', COLORS.small)
  const large = body('large-gear')
  large(wheel(TEETH.large, PITCH.large, 0.05, 0.0259), 'machined', COLORS.large)
  // A white mark shows how fast the large wheel turns
  const mark = body('large-gear', 'mark-large')
  mark(block(0.0515, 0.02, 0.008, 0.001).translate(0, PITCH.large - 0.02, 0), 'paint', 0xf6f5ef)
  // --- Shafts, thicker in the middle ---
  const step = (part: string, r: number, thick: number, way: 1 | -1) => {
    const add = body(part)
    const far = 0.198
    const line = [[-0.092, 0], [-0.092, r], [-0.0685, r], [-0.0685, thick], [0.0685, thick], [0.0685, r], [far - 0.003, r], [far, r - 0.003], [far, 0]] as const // prettier-ignore
    add(around(line.map(([x, s]) => [way * x, s] as const)), 'machined', COLORS.steel)
    add(block(0.05, 0.007, 0.008, 0.001).translate(way * 0.165, r + 0.0015, 0), 'dark-steel', COLORS.key) // prettier-ignore
  }
  step('input-shaft', SHAFT.high, 0.018, -1)
  step('output-shaft', SHAFT.low, 0.026, 1)

  // --- Four ball bearings ---
  const HALF = 0.0098
  const insideRings = body('inner-rings')
  const bearing = (row: (typeof rows)[number], way: 1 | -1) => {
    const [inner, outer, y] = [SHAFT[row], RING[row] - 0.0002, ends[row]]
    const mid = (inner + outer) / 2
    const ball = (outer - inner) * 0.29
    const at = way * PLACE.bearing
    const name = `${row}-${way > 0 ? 'right' : 'left'}`
    const groove = (lip: number, sign: 1 | -1) => {
      const points = by(3, 7, 11)
      const reach = Math.sqrt(ball ** 2 - (mid - lip) ** 2)
      return Array.from({ length: points + 1 }, (_, i): [number, number] => {
        const x = -reach + (2 * reach * i) / points
        return [at + x, mid + sign * Math.sqrt(Math.max((ball * 1.02) ** 2 - x * x, 0))]
      })
    }
    const lip = (outer - inner) * 0.3
    const rings = body('outer-rings', `outer-${name}`)
    rings(around([[at - HALF, outer], [at - HALF, outer - lip], ...groove(outer - lip, 1), [at + HALF, outer - lip], [at + HALF, outer]], y), 'machined', COLORS.ring) // prettier-ignore
    insideRings(around([[at - HALF, inner + 0.0002], [at - HALF, inner + lip], ...groove(inner + lip, -1), [at + HALF, inner + lip], [at + HALF, inner + 0.0002]], y), 'machined', COLORS.ring) // prettier-ignore
    const balls = body('balls', `balls-${name}`)
    for (let i = 0; i < BALLS; i++) {
      const turn = ((i + 0.5) / BALLS) * 2 * PI
      const shape = new SphereGeometry(ball, by(7, 16, 24), by(5, 12, 18)) // prettier-ignore
      balls(shape.translate(at, mid * cos(turn), mid * sin(turn)), 'machined', COLORS.ball, { smooth: true }) // prettier-ignore
    }
    if (tier !== 'low')
      for (const x of [-1, 1])
        balls(around([[at + x * 0.0075, mid - 0.0014], [at + x * 0.0075, mid + 0.0014], [at + x * 0.0091, mid + 0.0014], [at + x * 0.0091, mid - 0.0014]]), 'brass', COLORS.cage) // prettier-ignore
    return { mid, ball, at, y }
  }
  for (const row of rows) for (const way of [-1, 1] as const) bearing(row, way)
  // Pits in the track of the inner ring of the lower right bearing. In the last step, they are at the front.
  {
    const mid = (SHAFT.low + RING.low) / 2
    const ball = (RING.low - SHAFT.low) * 0.29
    const front = PI / 2 + 0.85 * 2 * PI
    const pits = body('pits')
    for (const [turn, x, size] of [
      [-0.62, 0.001, 0.0021],
      [-0.36, -0.0012, 0.0028],
      [-0.1, 0.0014, 0.0023],
      [0.2, -0.0004, 0.003],
      [0.5, 0.0012, 0.0022],
    ] as const) {
      // prettier-ignore
      const r = mid - Math.sqrt(ball ** 2 - x ** 2)
      pits(new DodecahedronGeometry(size).translate(PLACE.bearing + x, r * cos(front + turn), r * sin(front + turn)), 'cast', COLORS.flake) // prettier-ignore
    }
  }

  // --- Seals: a steel ring with a rubber lip, and a spring around the lip ---
  for (const [row, way] of [
    ['high', -1],
    ['low', 1],
  ] as const) {
    const [s, r, y] = [SHAFT[row], RING[row] - 0.0002, ends[row]]
    const line = [[0, r], [0.012, r], [0.012, s + 0.007], [0.0085, s + 0.003], [0.006, s + 0.0002], [0.0025, s + 0.0035], [0.0025, s + 0.0065], [0.0065, s + 0.006], [0.009, s + 0.0095], [0.009, r - 0.003], [0, r - 0.003]] as const // prettier-ignore
    const seal = body('seals', `seal-${row}`)
    seal(around(line.map(([x, q]) => [way * (PLACE.seal + x), q] as const), y), 'rubber', COLORS.rubber) // prettier-ignore
    seal(new TorusGeometry(s + 0.0079, 0.0014, by(4, 8, 12), ROUND).rotateY(PI / 2).translate(way * (PLACE.seal + 0.0045), y, 0), 'machined', COLORS.spring) // prettier-ignore
  }

  // --- Oil, its window, the breather and the plug ---
  const oil = body('oil', 'oil', true)
  oil(block(2 * IN - 0.001, OIL - floor - 0.0006, 2 * DEEP - 0.001, 0.0005).translate(0, (OIL + floor) / 2, 0), 'oil', COLORS.oil) // prettier-ignore
  const glass = body('sight-glass')
  const front = DEEP + wall
  glass(lathe([[0.0125, 0], [0.019, 0], [0.019, 0.007], [0.0125, 0.009], [0.0125, 0]], ROUND).rotateX(PI / 2).translate(0.03, OIL, front), 'brass', COLORS.brass) // prettier-ignore
  glass(new CylinderGeometry(0.0124, 0.0124, 0.003, ROUND).rotateX(PI / 2).translate(0.03, OIL, front + 0.0052), 'glass', COLORS.glass) // prettier-ignore
  const air = body('breather')
  const high = top + wall
  air(lathe([[0.004, high], [0.0095, high], [0.0095, high + 0.008], [0.017, high + 0.008], [0.017, high + 0.024], [0.012, high + 0.03], [0.004, high + 0.03], [0.004, high]], by(12, 28, 44)).translate(BREATHER.x, 0, 0), 'brass', COLORS.brass) // prettier-ignore
  const grime = body('grime')
  for (const [x, y, z, size] of [[0, 0.03, 0, 0.011], [0.01, 0.026, 0.006, 0.008], [-0.011, 0.025, 0.004, 0.008], [0.004, 0.025, -0.011, 0.008], [-0.006, 0.02, 0.013, 0.007], [0.013, 0.016, 0.009, 0.006]] as const) // prettier-ignore
    grime(new DodecahedronGeometry(size, by(0, 1, 1)).translate(BREATHER.x + x, high + y, z), 'cast', COLORS.grime) // prettier-ignore
  const plug = body('drain-plug')
  plug(new CylinderGeometry(0.0135, 0.0135, 0.009, 6).translate(PLUG.x, PLUG.y - 0.0047, 0), 'dark-steel', COLORS.bolt) // prettier-ignore
  plug(new CylinderGeometry(0.008, 0.008, 0.012, by(8, 20, 32)).translate(PLUG.x, floor + 0.0062, 0), 'paint', COLORS.magnet) // prettier-ignore
  const flakes = body('flakes')
  const count = by(7, 16, 24)
  for (let i = 0; i < count; i++) {
    const turn = i * 2.4
    const r = 0.0085 + 0.0022 * ((i * 0.37) % 1)
    flakes(new DodecahedronGeometry(0.0021 + 0.0009 * ((i * 0.61) % 1)).scale(1, 0.55, 1).translate(PLUG.x + r * cos(turn), floor + 0.004 + 0.01 * ((i * 0.53) % 1), r * sin(turn)), 'machined', COLORS.flake) // prettier-ignore
  }

  // --- Oil that moves. The balls go on by one place, again and again. ---
  const moving = (name: string, list: readonly Spot[][], laps: number, r: number, gap: number) => {
    const made = body(name === 'leak' ? 'leak' : 'splash', name, true)
    const all = list.map((way) => {
      const line = rounded(way, 0.004, 4)
      const n = Math.max(2, Math.round(lengthOf(line) / gap))
      return Array.from(
        { length: n + 1 },
        (_, i) => new Vector3(...pointAt(line, (lengthOf(line) * i) / n)),
      )
    })
    for (const spots of all)
      for (const spot of spots.slice(0, -1))
        made(new IcosahedronGeometry(r, by(0, 1, 2)).translate(...spot.toArray()), 'plastic', COLORS.drop, { smooth: tier !== 'low' }) // prettier-ignore
    const one: Body = bodies.at(-1)!
    one.laps = laps
    one.morphs = [
      (point) => {
        let [best, go] = [Infinity, new Vector3()]
        for (const spots of all)
          for (let i = 0; i + 1 < spots.length; i++) {
            const away = point.distanceTo(spots[i]!)
            if (away < best) [best, go] = [away, spots[i + 1]!.clone().sub(spots[i]!)]
          }
        return point.clone().add(go)
      },
    ]
  }
  moving('splash', WAYS.splash, 40, 0.0038, by(0.024, 0.0165, 0.0165))
  moving('leak', WAYS.leak, 40, 0.0045, 0.03)

  const seen = (on: boolean): Pose => (on ? {} : { ...HIDDEN })
  const pose = (phase: number): Record<string, Pose> => {
    const state = stateAt(phase)
    const [slow, fast, cage] = [largeAt(phase), smallAt(phase), cageAt(phase)]
    const on = (y: number, turns: number): Pose => ({
      position: new Vector3(0, y, 0),
      rotation: turned('x', turns * 2 * PI),
    })
    return {
      'small-gear': on(HIGH, fast),
      'input-shaft': on(HIGH, fast),
      'large-gear': on(LOW, slow),
      'mark-large': on(LOW, slow),
      'output-shaft': on(LOW, slow),
      'balls-high-left': on(HIGH, cage.high),
      'balls-high-right': on(HIGH, cage.high),
      'balls-low-left': on(LOW, cage.low),
      'balls-low-right': on(LOW, cage.low),
      splash: { morphs: [0] },
      leak: { ...seen(state === 'clogged'), morphs: [0] },
      grime: seen(state === 'clogged'),
      pits: state === 'worn' ? on(LOW, slow) : { ...HIDDEN },
      flakes: seen(state === 'worn'),
    }
  }
  return { bodies, pose, frames: FRAMES, jumps: Object.values(WHEN) }
}
