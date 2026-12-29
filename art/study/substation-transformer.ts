// A substation transformer at a switchyard: the steel tank, the core and its coils, the radiators, the bushings and
// the conservator. The cut takes the front wall of the tank and the front half of the core and the coils away.
// What moves, and when, is in substation-transformer-motion.ts.
import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import type { Place } from './shapes.ts'
import {
  COILS,
  CONSERVATOR,
  CORE,
  EACH,
  flagAt,
  type Flow,
  flowAt,
  HV_BUSHING,
  LV_BUSHING,
  RADIATOR,
  RELAY,
  TANK,
  TAP,
  TAP_SHAFT,
  tapAt,
  WAYS,
} from './substation-transformer-motion.ts'

const { PI, max } = Math
const MM = 0.001
const COLORS = {
  tank: 0x9aa6ae,
  lid: 0x8b959d,
  steel: 0xb6bcc2,
  dark: 0x4f565c,
  core: 0x6f7780,
  hv: 0xb9742f,
  lv: 0xc99a52,
  oil: 0x3d3524,
  porcelain: 0xdcd8cf,
  radiator: 0x8f99a1,
  tap: 0x6a7076,
  flag: 0xd2452f,
  current: 0xf5d442,
  field: 0x6fb2e8,
  hot: 0xd4713a,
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
  /** A block, by its middle and its sizes. */
  const block = (at: readonly number[], w: number, h: number, d: number) =>
    new BoxGeometry(w * MM, h * MM, d * MM).translate(...m(at))
  /** A pipe that stands up, by its middle. */
  const pipe = (at: readonly number[], r: number, h: number, sides = by(8, 14, 24), r2 = r) =>
    new CylinderGeometry(r * MM, r2 * MM, h * MM, sides).translate(...m(at))
  /** A pipe that lies along x. */
  const lying = (at: readonly number[], r: number, h: number, sides = by(8, 14, 24)) =>
    new CylinderGeometry(r * MM, r * MM, h * MM, sides).rotateZ(PI / 2).translate(...m(at))
  /** A ring of conductor: thin from the middle outwards, stretched upright so that the turns fill the coil. */
  const ring = (at: readonly number[], r: number, thick: number) =>
    new TorusGeometry(r * MM, 2.2 * MM, by(4, 7, 10), by(10, 18, 30))
      .rotateX(PI / 2)
      .scale(1, thick / 2.2, 1)
      .translate(...m(at))
  const ball = (at: readonly number[], r: number) =>
    new SphereGeometry(r * MM, by(7, 12, 20), by(5, 9, 14)).translate(...m(at))

  // --- The tank: a closed steel box. The cut at z = 0 takes its front half away ---
  const { wide, deep, tall, wall } = TANK
  const tank = body('tank', 'tank')
  tank(block([0, -wall / 2, 0], 2 * wide, wall, 2 * deep), 'paint', COLORS.tank) // floor
  for (const z of [-deep + wall / 2, deep - wall / 2])
    tank(block([0, tall / 2, z], 2 * wide, tall, wall), 'paint', COLORS.tank)
  for (const x of [-wide + wall / 2, wide - wall / 2])
    tank(block([x, tall / 2, 0], wall, tall, 2 * deep), 'paint', COLORS.tank)
  tank(block([0, tall + wall / 2, 0], 2 * wide + 4, wall, 2 * deep + 4), 'paint', COLORS.lid)
  for (const x of [-wide + 10, wide - 10])
    for (const z of [-deep + 6, deep - 6]) tank(block([x, -4, z], 10, 6, 8), 'dark-steel', COLORS.dark)

  // --- The core: three limbs and the yokes that join them, cut down the middle ---
  const core = body('core', 'core')
  for (const x of CORE.at) core(block([x, (CORE.from + CORE.to) / 2, 0], CORE.wide, CORE.to - CORE.from, CORE.wide), 'machined', COLORS.core) // prettier-ignore
  for (const y of [CORE.from, CORE.to])
    core(
      block([0, y, 0], CORE.at[2]! - CORE.at[0]! + CORE.wide, CORE.wide, CORE.wide),
      'machined',
      COLORS.core,
    )

  // --- The two coils on each limb ---
  const lv = body('lv-winding', 'lv-winding')
  const hv = body('hv-winding', 'hv-winding')
  for (const x of CORE.at) {
    for (let n = 0; n < by(3, 5, 7); n++) {
      const y = COILS.at - COILS.high / 2 + (COILS.high * (n + 0.5)) / by(3, 5, 7)
      lv(ring([x, y, 0], COILS.lv - 2, COILS.high / by(7, 11, 15)), 'machined', COLORS.lv, { smooth: true })
      hv(ring([x, y, 0], COILS.hv - 2, COILS.high / by(7, 11, 15)), 'machined', COLORS.hv, { smooth: true })
    }
  }

  // --- The oil that fills the tank, and the tap changer in it ---
  const oil = body('oil', 'oil')
  oil(block([0, (tall - 2) / 2, 0], 2 * wide - 2 * wall, tall - 2, 2 * deep - 2 * wall), 'oil', COLORS.oil, { crease: 90 }) // prettier-ignore
  const tap = body('tap-changer', 'tap-changer')
  tap(pipe([0, 0, 0], 7, 14, by(8, 14, 22)), 'dark-steel', COLORS.tap)
  tap(block([0, 9, 0], 3, 6, 3), 'machined', COLORS.steel)
  for (let n = 0; n < by(4, 6, 8); n++) {
    const t = (2 * PI * n) / by(4, 6, 8)
    tap(block([8 * Math.cos(t), 0, 8 * Math.sin(t)], 3, 4, 3), 'brass', 0xc8a24a)
  }
  const shaft = body('tap-changer', 'tap-shaft')
  shaft(pipe([TAP_SHAFT[0], TAP_SHAFT[1], TAP_SHAFT[2]], 2, 2 * (tall - TAP_SHAFT[1]) + 6, by(6, 10, 14)), 'machined', COLORS.steel) // prettier-ignore
  shaft(lying([(TAP[0] + TAP_SHAFT[0]) / 2, TAP[1] + 10, TAP_SHAFT[2]], 1.6, TAP_SHAFT[0] - TAP[0] + 4), 'machined', COLORS.steel) // prettier-ignore
  shaft(block([TAP_SHAFT[0], tall + 8, TAP_SHAFT[2]], 12, 12, 12), 'paint', COLORS.tap)

  // --- Bushings on the lid: three tall ones for the high voltage, three short ones for the low ---
  const bushings = body('bushings', 'bushings')
  for (const [at, z, high, r] of [
    [HV_BUSHING.at, HV_BUSHING.z, HV_BUSHING.high, 5.6] as const,
    [LV_BUSHING.at, LV_BUSHING.z, LV_BUSHING.high, 4.4] as const,
  ])
    for (const x of at) {
      bushings(pipe([x, tall + 3 + high / 2, z], r * 0.5, high, by(8, 14, 22)), 'ceramic', COLORS.porcelain)
      for (let n = 0; n < by(3, 5, 7); n++)
        bushings(pipe([x, tall + 6 + (high * n) / by(3, 5, 7), z], r, 2.4, by(8, 14, 22), r * 0.7), 'ceramic', COLORS.porcelain) // prettier-ignore
      bushings(pipe([x, tall + 3, z], r * 1.3, 3, by(8, 14, 22)), 'machined', COLORS.steel)
    }

  // --- A radiator on each side, with a fan under it ---
  const radiators = body('radiators', 'radiators')
  for (const side of [-1, 1]) {
    for (let n = 0; n < by(4, 7, 10); n++) {
      const z = -deep + 3 + ((2 * deep - 6) * n) / by(4, 7, 10)
      radiators(block([side * RADIATOR.x, (RADIATOR.from + RADIATOR.to) / 2, z], 12, RADIATOR.to - RADIATOR.from, 1.6), 'paint', COLORS.radiator) // prettier-ignore
    }
    for (const y of [RADIATOR.from, RADIATOR.to])
      radiators(lying([side * (RADIATOR.x - 4), y, 17], 2.6, 16), 'machined', COLORS.steel)
    radiators(pipe([side * RADIATOR.x, RADIATOR.from - 6, 0], 7, 4, by(8, 14, 22)), 'dark-steel', COLORS.dark) // prettier-ignore
  }

  // --- The conservator over the lid, its pipe and the relay in it ---
  const conservator = body('conservator', 'conservator')
  conservator(lying([CONSERVATOR[0], CONSERVATOR[1], CONSERVATOR[2]], 6, 22), 'paint', COLORS.lid)
  for (const x of [CONSERVATOR[0] - 8, CONSERVATOR[0] + 8])
    conservator(block([x, (CONSERVATOR[1] + tall + wall) / 2, CONSERVATOR[2]], 3, CONSERVATOR[1] - tall - wall + 2, 3), 'machined', COLORS.steel) // prettier-ignore
  conservator(
    pipe(
      [CONSERVATOR[0] + 2, (CONSERVATOR[1] + tall + wall) / 2, CONSERVATOR[2]],
      2.4,
      CONSERVATOR[1] - tall - wall + 2,
      by(8, 14, 22),
    ),
    'machined',
    COLORS.steel,
  ) // the pipe down into the tank // prettier-ignore
  conservator(
    pipe([CONSERVATOR[0] - 13, CONSERVATOR[1] - 2, CONSERVATOR[2]], 3.4, 9, by(8, 14, 22)),
    'plastic',
    0xe0c86a,
  ) // the breather // prettier-ignore
  const relay = body('relay', 'relay')
  relay(pipe([RELAY[0], (RELAY[1] + tall + wall) / 2, RELAY[2]], 2.6, RELAY[1] - tall - wall, by(8, 14, 22)), 'machined', COLORS.steel) // prettier-ignore
  relay(block([RELAY[0], RELAY[1] + 3, RELAY[2]], 7, 7, 7), 'paint', COLORS.tap)

  // The flag stands up out of the relay, so it is built on its floor and only stretched upward.
  const flag = body('relay', 'relay-flag', { unshaded: false })
  flag(block([0, 2.5, 0], 7, 5, 5), 'paint', COLORS.flag)

  // --- What moves ---
  const PARTS: Record<Flow, readonly [string, number, number]> = {
    in: ['current', COLORS.current, 3],
    out: ['current', COLORS.current, 3],
    field: ['field', COLORS.field, 3],
    oil: ['warm-oil', COLORS.hot, 3],
  }
  const each = (tell: (flow: Flow, way: number, nth: number, name: string) => void) => {
    for (const flow of Object.keys(PARTS) as Flow[])
      WAYS[flow].forEach((_, way) => {
        for (let nth = 0; nth < EACH[flow]; nth++) tell(flow, way, nth, `${flow}-${way}-${nth}`)
      })
  }
  each((flow, _way, _nth, name) => {
    const [part, color, r] = PARTS[flow]
    body(part, name, { unshaded: true })(ball([0, 0, 0], r), 'ceramic', color, { smooth: true })
  })

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const sized = (size: number) => (size > 0.001 ? new Vector3(size, size, size) : none)
  const up = new Vector3(0, 1, 0)
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {
      'tap-changer': {
        position: new Vector3(...m(TAP)),
        rotation: new Quaternion().setFromAxisAngle(up, 2 * PI * tapAt(phase)),
      },
      'relay-flag': {
        position: new Vector3(...m([RELAY[0], RELAY[1] + 6.5, RELAY[2]])),
        scale: new Vector3(1, max(0.001, flagAt(phase)), 1),
      },
    }
    each((flow, way, nth, name) => {
      const { at, size } = flowAt(flow, way, nth, phase)
      made[name] = { position: new Vector3(...m(at)), scale: sized(size) }
    })
    return made
  }
  return { bodies, pose, frames: 140 }
}
