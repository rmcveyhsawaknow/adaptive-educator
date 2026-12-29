// A backflow preventer with two check valves and a relief valve, and behind it a pump that lifts the water. The pipes lie
// in the plane of the cut. How it moves is in backflow-pump-motion.ts.
import { BoxGeometry, DodecahedronGeometry, IcosahedronGeometry, Shape, Vector3 } from 'three'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, turned, vector, workshop, type Point } from './parts.ts'
import {
  FRAMES,
  gaugesAt,
  lengthOf,
  LIFT,
  oneAt,
  PIPE,
  pointAt,
  PUMP,
  RELIEF,
  reliefAt,
  rounded,
  SEAT,
  stateAt,
  twoAt,
  WAYS,
  WHEN,
  wheelAt,
  Y,
  type Spot,
} from './backflow-pump-motion.ts'

const { PI, sin, cos, floor, min } = Math
const COLORS = {
  pipe: 0xc97b4a,
  body: 0x8f9aa3,
  bolt: 0x5f686f,
  seat: 0xc9a13e,
  disc: 0x2b2f33,
  back: 0xd8dde1,
  spring: 0xe3e6e8,
  relief: 0x6f7b86,
  rubber: 0x3a3f45,
  tube: 0xc9a13e,
  handle: 0x2f6fb5,
  dial: 0xf6f5ef,
  rim: 0x3a3f45,
  needle: 0xc8372c,
  pump: 0x3d6b57,
  wheel: 0xc9a13e,
  motor: 0x44525e,
  steel: 0xb4babf,
  base: 0x6d747a,
  street: 0x2f86e0,
  house: 0x20b39a,
  grit: 0x6b4a2b,
  drain: 0x7e868c,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body: start, extruded, lathe, bar, tube, block, pipe } = workshop(tier)
  /** On the low tier, a body has one surface only, the one of its first piece. That saves draw calls. */
  const body = (...named: Parameters<typeof start>): ReturnType<typeof start> => {
    const add = start(...named)
    let only: Parameters<typeof add>[1] | undefined
    return (geometry, surface, color, more) =>
      add(geometry, tier === 'low' ? (only ??= surface) : surface, color, more)
  }
  const ROUND = by(10, 36, 56)
  const SMALL = by(6, 18, 28)
  /** A solid turned around the line of the pipes. Its outline is a list of place and radius, and closes itself. */
  const around = (outline: readonly (readonly [number, number])[], y = Y, sides = ROUND) =>
    lathe([...outline, outline[0]!].map(([x, r]) => [r, x] as const), sides) // prettier-ignore
      .rotateZ(-PI / 2)
      .translate(0, y, 0)
  const sleeve = (from: number, to: number, inner: number, outer: number, sides = ROUND) =>
    around([[from, inner], [from, outer], [to, outer], [to, inner]], Y, sides) // prettier-ignore
  /** A ring around the line of the pipes that leaves an opening at `middle`, half as wide as `half`. */
  const open = (from: number, to: number, inner: number, outer: number, middle: number, half: number) => {
    const ring = new Shape()
    ring.absarc(0, 0, outer, middle + half, middle - half + 2 * PI, false)
    ring.absarc(0, 0, inner, middle - half + 2 * PI, middle + half, true)
    ring.closePath()
    return extruded(ring, to - from, 0, ROUND)
      .rotateY(PI / 2)
      .translate((from + to) / 2, Y, 0)
  }
  /** An upright turned solid. Its outline is a list of radius and height, and closes itself. */
  const upright = (x: number, outline: readonly (readonly [number, number])[], sides = ROUND) =>
    lathe([...outline, outline[0]!], sides).translate(x, 0, 0)

  // --- Pipes ---
  const street = body('street-pipe')
  street(sleeve(-0.46, -0.41, PIPE.in, PIPE.out), 'brass', COLORS.pipe)
  const join = body('join-pipe')
  join(sleeve(0.064, 0.17, PIPE.in, PIPE.out), 'brass', COLORS.pipe)
  const riser = body('riser')
  riser(pipe([[PUMP.x, Y + 0.1], [PUMP.x, 0.47]], PIPE.in, PIPE.out, ROUND), 'brass', COLORS.pipe) // prettier-ignore

  // --- Two valves that a person can close, with a lever ---
  const lever = (part: string, x: number) => {
    const made = body(part)
    made(around([[x - 0.028, PIPE.in], [x - 0.028, 0.028], [x - 0.016, 0.034], [x + 0.016, 0.034], [x + 0.028, 0.028], [x + 0.028, PIPE.in]]), 'brass', COLORS.seat) // prettier-ignore
    made(bar([x, Y + 0.0345, 0], [x, Y + 0.054, 0], 0.006, 0.006, SMALL), 'machined', COLORS.steel)
    made(block(0.07, 0.006, 0.014, 0.002).translate(x + 0.026, Y + 0.0575, 0), 'paint', COLORS.handle)
  }
  lever('valve-one', -0.382)
  lever('valve-two', 0.036)

  // --- Housing. The zone is the wide room between the two seats. ---
  const housing = body('housing')
  const [WIDE, WALL] = [0.039, 0.0045]
  const flange = (x: number) => {
    housing(sleeve(x - 0.004, x + 0.004, WIDE + WALL + 0.0002, 0.058), 'cast', COLORS.body)
    const bolts = by(4, 8, 8)
    for (let i = 0; i < bolts; i++) {
      const turn = ((i + 0.5) / bolts) * 2 * PI
      const [y, z] = [Y + 0.051 * sin(turn), 0.051 * cos(turn)]
      housing(bar([x - 0.008, y, z], [x + 0.008, y, z], 0.0036, 0.0036, 6), 'machined', COLORS.bolt)
    }
  }
  const half = 0.6
  const [neckFrom, neckTo] = [RELIEF.x - 0.026, RELIEF.x + 0.026]
  housing(around([[-0.354, PIPE.in], [-0.354, 0.028], [-0.335, 0.03], [-0.318, WIDE + WALL], [SEAT.one - 0.006, WIDE + WALL], [SEAT.one - 0.006, WIDE], [-0.314, WIDE], [-0.332, 0.024], [-0.332, PIPE.in]]), 'cast', COLORS.body) // prettier-ignore
  housing(sleeve(SEAT.one - 0.0058, neckFrom - 0.0002, WIDE, WIDE + WALL), 'cast', COLORS.body)
  housing(open(neckFrom, neckTo, WIDE, WIDE + WALL, -PI / 2, half), 'cast', COLORS.body)
  housing(sleeve(neckTo + 0.0002, SEAT.two - 0.0002, WIDE, WIDE + WALL), 'cast', COLORS.body)
  housing(around([[SEAT.two, WIDE], [SEAT.two, WIDE + WALL], [-0.028, WIDE + WALL], [-0.01, 0.03], [0.008, 0.028], [0.008, PIPE.in], [-0.012, PIPE.in], [-0.012, 0.024], [-0.032, WIDE]]), 'cast', COLORS.body) // prettier-ignore
  for (const x of [SEAT.one + 0.002, SEAT.two + 0.002]) flange(x)

  // --- Check valves: a seat, a disc with rubber, and a spring that pushes the disc back ---
  const REACH = 0.05
  const coils = (length: number) => {
    const rounds = 5
    const n = rounds * by(7, 12, 16)
    const points = Array.from({ length: n + 1 }, (_, i): Point => {
      const turn = (i / n) * rounds * 2 * PI
      return [(i / n) * length, 0.0085 * sin(turn), 0.0085 * cos(turn)]
    })
    return tube(smoothPath(points), 0.0013, n, by(4, 6, 9))
  }
  for (const [part, x] of [
    ['check-one', SEAT.one],
    ['check-two', SEAT.two],
  ] as const) {
    const still = body(part)
    still(around([[x - 0.0055, 0.0155], [x - 0.0055, WIDE - 0.0002], [x - 0.0005, WIDE - 0.0002], [x - 0.0005, 0.0155]]), 'brass', COLORS.seat) // prettier-ignore
    // A bridge with open sides holds the far end of the spring and guides the rod.
    for (const turn of [PI / 4, (3 * PI) / 4])
      still(new BoxGeometry(0.004, 2 * WIDE - 0.001, 0.007).rotateX(turn).translate(x + REACH + 0.004, Y, 0), 'machined', COLORS.back) // prettier-ignore
    const disc = body(part, `${part}-disc`)
    disc(lathe([[0, 0], [0.0195, 0], [0.0195, 0.0035], [0, 0.0035]], ROUND).rotateZ(-PI / 2), 'rubber', COLORS.disc) // prettier-ignore
    disc(lathe([[0, 0.0037], [0.021, 0.0037], [0.021, 0.0062], [0, 0.0062]], ROUND).rotateZ(-PI / 2), 'machined', COLORS.back) // prettier-ignore
    disc(bar([0.0064, 0, 0], [0.032, 0, 0], 0.003, 0.003, SMALL), 'machined', COLORS.back)
    body(part, `${part}-spring`)(coils(1 / 20), 'machined', COLORS.spring)
  }

  // --- Relief valve: a neck with a seat, a disc that closes from below, and a diaphragm under it ---
  const { x: rx, seat: ry, diaphragm: dy } = RELIEF
  const relief = body('relief')
  relief(upright(rx, [[0.0185, ry + 0.004], [0.026, ry + 0.004], [0.026, Y - 0.0365], [0.0185, Y - 0.0365]]), 'cast', COLORS.relief) // prettier-ignore
  relief(upright(rx, [[0.0135, ry], [0.029, ry], [0.029, ry + 0.0038], [0.0135, ry + 0.0038]]), 'brass', COLORS.seat) // prettier-ignore
  const posts = by(4, 4, 4)
  for (let i = 0; i < posts; i++) {
    const turn = ((i + 0.5) / posts) * 2 * PI
    const [px, pz] = [rx + 0.0255 * cos(turn), 0.0255 * sin(turn)]
    relief(bar([px, dy + 0.0125, pz], [px, ry - 0.0002, pz], 0.0028, 0.0028, SMALL), 'cast', COLORS.relief)
  }
  relief(upright(rx, [[0.0045, dy + 0.0125], [0.0045, dy + 0.0085], [0.03, dy + 0.0085], [0.03, dy + 0.0008], [0.036, dy + 0.0008], [0.036, dy + 0.0125]]), 'cast', COLORS.relief) // prettier-ignore
  relief(upright(rx, [[0.0036, dy - 0.0215], [0.036, dy - 0.0215], [0.036, dy - 0.0008], [0.03, dy - 0.0008], [0.03, dy - 0.0175], [0.0036, dy - 0.0175]]), 'cast', COLORS.relief) // prettier-ignore
  const plug = body('relief', 'relief-disc')
  plug(
    lathe(
      [
        [0, -0.0035],
        [0.0172, -0.0035],
        [0.0172, 0],
        [0, 0],
      ],
      ROUND,
    ),
    'rubber',
    COLORS.disc,
  )
  plug(bar([0, dy - ry + 0.0014, 0], [0, -0.0037, 0], 0.003, 0.003, SMALL), 'machined', COLORS.back)
  const skin = body('diaphragm')
  skin(upright(rx, [[0.0225, dy - 0.0006], [0.036, dy - 0.0006], [0.036, dy + 0.0006], [0.0225, dy + 0.0006]]), 'rubber', COLORS.rubber) // prettier-ignore
  const middle = body('diaphragm', 'diaphragm-plate')
  middle(lathe([[0, -0.0014], [0.0215, -0.0014], [0.0215, 0.0012], [0, 0.0012]], ROUND), 'rubber', COLORS.rubber) // prettier-ignore
  const line = body('sensing-line')
  line(pipe(rounded([[-0.3, Y - WIDE + 0.001, 0], [-0.3, 0.046, 0], [rx, 0.046, 0], [rx, dy - 0.0178, 0]], 0.012, by(3, 6, 8)).map(([x, y]) => [x, y] as const), 0.0022, 0.0035, SMALL), 'brass', COLORS.tube) // prettier-ignore

  // --- Four small taps for the tester ---
  const cocks = body('test-taps')
  for (const x of [-0.428, -0.297, -0.225, -0.04]) {
    const low = x < -0.41 ? PIPE.out : WIDE + WALL
    cocks(bar([x, Y + low * 0.7, -low * 0.7], [x, Y + low * 0.7 + 0.014, -low * 0.7 - 0.014], 0.004, 0.004, SMALL), 'brass', COLORS.seat) // prettier-ignore
    cocks(new BoxGeometry(0.012, 0.003, 0.004).translate(x, Y + low * 0.7 + 0.017, -low * 0.7 - 0.014), 'machined', COLORS.steel) // prettier-ignore
  }

  // --- Gauges: before the first check valve, on the zone, and behind the second one ---
  const gauges = body('gauges')
  const HAND = { y: Y + 0.095, z: -0.004 }
  const places = [-0.313, RELIEF.x, -0.055]
  for (const x of places) {
    gauges(bar([x, Y + WIDE + WALL - 0.0015, -0.014], [x, HAND.y - 0.024, -0.014], 0.0035, 0.0035, SMALL), 'plastic', COLORS.seat) // prettier-ignore
    gauges(bar([x, HAND.y, -0.022], [x, HAND.y, HAND.z - 0.0035], 0.0245, 0.0245, ROUND), 'dark-steel', COLORS.rim) // prettier-ignore
    gauges(bar([x, HAND.y, HAND.z - 0.0033], [x, HAND.y, HAND.z - 0.0018], 0.0222, 0.0222, ROUND), 'plastic', COLORS.dial) // prettier-ignore
    for (let i = 0; i <= 5; i++) {
      const turn = turnOf(i * 20)
      gauges(new BoxGeometry(0.0014, 0.0045, 0.0008).translate(0, 0.0185, 0).rotateZ(turn).translate(x, HAND.y, HAND.z - 0.0012), 'plastic', COLORS.rim) // prettier-ignore
    }
  }
  for (const i of places.keys()) {
    const hand = body('gauges', `hand-${i}`)
    hand(new BoxGeometry(0.0022, 0.019, 0.0012).translate(0, 0.0065, 0), 'paint', COLORS.needle)
    hand(bar([0, 0, -0.0008], [0, 0, 0.0014], 0.003, 0.003, SMALL), 'dark-steel', COLORS.rim)
  }

  // --- Pump: the wheel turns around the line of the pipe, and the water leaves at the top ---
  const { x: px, wheel: R, inside: IN } = PUMP
  const shell = body('pump-case')
  shell(around([[0.1702, PIPE.in], [0.1702, 0.03], [px - 0.027, 0.034], [px - 0.027, IN + 0.006], [px - 0.0202, IN + 0.006], [px - 0.0202, PIPE.in]]), 'cast', COLORS.pump) // prettier-ignore
  shell(open(px - 0.02, px + 0.02, IN, IN + 0.006, PI / 2, 0.33), 'cast', COLORS.pump)
  shell(around([[px + 0.0202, 0.0078], [px + 0.0202, IN + 0.006], [px + 0.027, IN + 0.006], [px + 0.027, 0.026], [px + 0.046, 0.022], [px + 0.046, 0.0078]]), 'cast', COLORS.pump) // prettier-ignore
  shell(
    pipe(
      [
        [px, Y + IN - 0.002],
        [px, Y + 0.0998],
      ],
      PIPE.in,
      0.0265,
      ROUND,
    ),
    'cast',
    COLORS.pump,
  )
  const wheel = body('impeller')
  wheel(
    lathe(
      [
        [0, 0.009],
        [R, 0.009],
        [R, 0.012],
        [0, 0.012],
      ],
      ROUND,
    ).rotateZ(-PI / 2),
    'brass',
    COLORS.wheel,
  )
  wheel(lathe([[0.022, -0.012], [R, -0.012], [R, -0.0095], [0.022, -0.0095], [0.022, -0.012]], ROUND).rotateZ(-PI / 2), 'brass', COLORS.wheel) // prettier-ignore
  const blades = by(5, 6, 6)
  for (let i = 0; i < blades; i++) {
    const vane = new Shape()
    const steps = by(4, 10, 14)
    const at = (t: number, wide: number) => {
      const [r, turn] = [0.017 + (R - 0.018) * t, -1.1 * t + wide / (0.017 + (R - 0.018) * t)]
      return [r * cos(turn), r * sin(turn)] as const
    }
    vane.moveTo(...at(0, 0.0012))
    for (let k = 1; k <= steps; k++) vane.lineTo(...at(k / steps, 0.0012))
    for (let k = steps; k >= 0; k--) vane.lineTo(...at(k / steps, -0.0012))
    vane.closePath()
    wheel(
      extruded(vane, 0.018)
        .rotateZ((i / blades) * 2 * PI)
        .rotateY(PI / 2),
      'brass',
      COLORS.wheel,
    )
  }
  const shaft = body('impeller', 'shaft')
  shaft(bar([0.0122, 0, 0], [0.075, 0, 0], 0.007, 0.007, SMALL), 'machined', COLORS.steel)
  const motor = body('motor')
  const [m0, m1] = [px + 0.0755, px + 0.21]
  motor(around([[m0, 0], [m0, 0.04], [m0 + 0.006, 0.045], [m1 - 0.008, 0.045], [m1, 0.036], [m1, 0]]), 'paint', COLORS.motor) // prettier-ignore
  const fins = by(8, 18, 24)
  for (let i = 0; i < fins; i++)
    motor(new BoxGeometry(0.11, 0.008, 0.0025).translate(0, 0.048, 0).rotateX((i / fins) * 2 * PI).translate((m0 + m1) / 2 - 0.002, Y, 0), 'paint', COLORS.motor) // prettier-ignore
  motor(block(0.05, 0.026, 0.05, 0.003).translate((m0 + m1) / 2, Y + 0.063, 0), 'paint', COLORS.motor)

  // --- What carries it, and the drain in the floor ---
  const stand = body('stand')
  stand(block(0.29, 0.014, 0.13, 0.003).translate(px + 0.09, 0.007, 0), 'paint', COLORS.base)
  stand(block(0.02, Y - IN - 0.0215, 0.07, 0.002).translate(px, (Y - IN + 0.007) / 2, 0), 'paint', COLORS.base) // prettier-ignore
  stand(block(0.07, Y - 0.063, 0.06, 0.002).translate((m0 + m1) / 2, (Y - 0.035) / 2, 0), 'paint', COLORS.base) // prettier-ignore
  for (const x of [-0.435, 0.095]) {
    stand(
      bar([x, 0.005, 0], [x, Y - PIPE.out - 0.0005, 0], 0.0055, 0.0055, SMALL),
      'machined',
      COLORS.steel,
    )
    stand(bar([x, 0, 0], [x, 0.0048, 0], 0.026, 0.026, ROUND), 'machined', COLORS.steel)
  }
  const drain = body('drain')
  drain(upright(rx, [[0.05, 0], [0.078, 0], [0.078, 0.008], [0.072, 0.008], [0.05, 0.0035]]), 'machined', COLORS.drain) // prettier-ignore
  for (let i = -3; i <= 3; i++)
    drain(new BoxGeometry(0.004, 0.0028, 2 * Math.sqrt(0.05 ** 2 - (i * 0.0135) ** 2)).translate(rx + i * 0.0135, 0.0016, 0), 'machined', COLORS.drain) // prettier-ignore

  // --- Grit that holds the second disc open ---
  const grit = body('grit')
  grit(new DodecahedronGeometry(0.0042).translate(SEAT.two + 0.0018, Y + 0.0165, 0), 'cast', COLORS.grit)

  // --- Water, drawn as balls. In a chain, every ball moves on to the place of the next. ---
  const lines = (list: readonly (readonly Spot[])[]) => list.map((one) => rounded(one, 0.012, by(3, 5, 7)))
  const spotsOn = (one: readonly Spot[], pitch: number) => {
    const full = lengthOf(one)
    const count = floor(full / pitch)
    return Array.from({ length: count + 1 }, (_, i) => vector(pointAt(one, min((i * full) / count, full - 1e-6)))) // prettier-ignore
  }
  const water = (
    name: string,
    list: readonly (readonly Spot[])[],
    color: number | ((spot: Vector3) => number),
    laps = 0,
    keep: (spot: Vector3) => boolean = () => true,
    r = 0.0055,
  ) => {
    const made = body('water', name, true)
    const all = lines(list).map((one) => spotsOn(one, by(laps && r < 0.005 ? 0.02 : 0.034, 0.0165, 0.0165)))
    for (const spots of all)
      for (const spot of spots.slice(0, -1))
        if (keep(spot))
          made(new IcosahedronGeometry(r, by(0, 1, 2)).translate(...spot.toArray()), 'plastic', typeof color === 'number' ? color : color(spot), { smooth: tier !== 'low' }) // prettier-ignore
    if (!laps) return
    const one: Body = bodies.at(-1)!
    one.laps = laps
    one.morphs = [
      (point) => {
        let [best, step] = [Infinity, new Vector3()]
        for (const spots of all)
          for (let i = 0; i + 1 < spots.length; i++) {
            const far = point.distanceTo(spots[i]!)
            if (far < best) [best, step] = [far, spots[i + 1]!.clone().sub(spots[i]!)]
          }
        return point.clone().add(step)
      },
    ]
  }
  const both = [...WAYS.street, ...WAYS.house]
  water('flow-street', WAYS.street, COLORS.street, 110)
  water('flow-house', WAYS.house, ({ x }) => (x < SEAT.two ? COLORS.street : COLORS.house), 110)
  water('still-street', both, COLORS.street, 0, ({ x }) => x < SEAT.one - 0.004)
  water('still-zone', both, COLORS.street, 0, ({ x }) => x > SEAT.one + 0.006 && x < SEAT.two - 0.004)
  water('still-house', both, COLORS.house, 0, ({ x }) => x > SEAT.two + 0.012)
  water('back', WAYS.back, COLORS.street, 110)
  water('drain-out', WAYS.drain, COLORS.street, 110, undefined, 0.0045)
  water('leak', WAYS.leak, COLORS.house, 90, undefined, 0.0042)

  const pose = (phase: number): Record<string, Pose> => {
    const state = stateAt(phase)
    const [one, two, up] = [oneAt(phase) * LIFT, twoAt(phase) * LIFT, reliefAt(phase) * RELIEF.lift]
    const seen = (on: boolean): Pose => (on ? {} : { ...HIDDEN })
    const spring = (seat: number, open: number): Pose => ({
      position: new Vector3(seat + open + 0.0066, Y, 0),
      scale: new Vector3((REACH + 0.0015 - open - 0.0066) * 20, 1, 1),
    })
    const psi = gaugesAt(phase)
    const spin = turned('x', wheelAt(phase) * 2 * PI)
    return {
      'check-one-disc': { position: new Vector3(SEAT.one + one, Y, 0) },
      'check-two-disc': { position: new Vector3(SEAT.two + two, Y, 0) },
      'check-one-spring': spring(SEAT.one, one),
      'check-two-spring': spring(SEAT.two, two),
      'relief-disc': { position: new Vector3(rx, ry - 0.0002 - up, 0) },
      'diaphragm-plate': { position: new Vector3(rx, dy - up, 0) },
      ...Object.fromEntries(
        places.map((x, i) => [
          `hand-${i}`,
          { position: new Vector3(x, HAND.y, HAND.z), rotation: turned('z', turnOf(psi[i]!)) },
        ]),
      ),
      impeller: { position: new Vector3(px, Y, 0), rotation: spin },
      shaft: { position: new Vector3(px, Y, 0), rotation: spin },
      grit: seen(state === 'leak'),
      'flow-street': { ...seen(state === 'flow'), morphs: [0] },
      'flow-house': { ...seen(state === 'flow'), morphs: [0] },
      'still-street': seen(state === 'rest' || state === 'leak'),
      'still-zone': seen(state === 'rest'),
      'still-house': seen(state !== 'flow'),
      back: { ...seen(state === 'burst'), morphs: [0] },
      'drain-out': { ...seen(state === 'burst'), morphs: [0] },
      leak: { ...seen(state === 'leak'), morphs: [0] },
    }
  }
  return { bodies, pose, frames: FRAMES, jumps: Object.values(WHEN) }
}

/** Which way a hand points at so many psi: from the lower left at 0 to the lower right at 100. */
function turnOf(psi: number) {
  return ((130 - 2.6 * psi) * PI) / 180
}
