// An air quality station at the roadside: the hut, the pipe on its roof and the instrument that weighs the dust. The
// cut takes the front wall and the front half of the instrument away. What moves, and when, is in
// air-monitor-motion.ts.
import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import type { Place } from './shapes.ts'
import {
  CYCLONE,
  DETECTOR,
  dustAt,
  EACH,
  type Flow,
  flowAt,
  HEAD,
  HUT,
  PUMP,
  REELS,
  SOURCE,
  SPOT,
  spotAt,
  WAYS,
} from './air-monitor-motion.ts'

const { PI, max } = Math
const MM = 0.001
const COLORS = {
  hut: 0xb9c2c9,
  roof: 0x8d969d,
  shelf: 0x9aa3ab,
  steel: 0xb6bcc2,
  dark: 0x5a6168,
  tape: 0xf1efe6,
  dust: 0x4a4038,
  source: 0xe0b44a,
  detector: 0x3f6f9e,
  pump: 0x6a7076,
  logger: 0x3b434a,
  screen: 0x7fd4a8,
  sensor: 0xe8e4da,
  air: 0x8fc4ef,
  coarse: 0x8b8278,
  fine: 0x2f2a26,
  beta: 0xf5d442,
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
  const pipe = (at: readonly number[], r: number, h: number, sides = by(8, 14, 24), r2 = r) =>
    new CylinderGeometry(r * MM, r2 * MM, h * MM, sides).translate(...m(at))
  /** A roll that lies on its side, its axis along z. */
  const roll = (at: readonly number[], r: number, h: number, sides = by(10, 18, 28)) =>
    new CylinderGeometry(r * MM, r * MM, h * MM, sides).rotateX(PI / 2).translate(...m(at))
  const ball = (at: readonly number[], r: number) =>
    new SphereGeometry(r * MM, by(7, 12, 20), by(5, 9, 14)).translate(...m(at))

  // --- The hut: a closed box. The cut at z = 0 takes its front half away ---
  const { wide, deep, tall, wall } = HUT
  const hut = body('hut', 'hut')
  const back = -deep
  hut(block([0, -wall / 2, 0], 2 * wide, wall, 2 * deep), 'paint', COLORS.hut) // floor
  hut(block([0, tall / 2, back + wall / 2], 2 * wide, tall, wall), 'paint', COLORS.hut) // back wall
  hut(block([0, tall / 2, deep - wall / 2], 2 * wide, tall, wall), 'paint', COLORS.hut) // front wall
  for (const x of [-wide + wall / 2, wide - wall / 2])
    hut(block([x, tall / 2, 0], wall, tall, 2 * deep), 'paint', COLORS.hut)
  hut(block([0, tall + wall / 2, 0], 2 * wide + 6, wall, 2 * deep + 6), 'paint', COLORS.roof) // roof
  // A shelf for the instrument, and feet under the hut
  hut(block([21, 42, (back + 2) / 2], 76, 2, deep - 4), 'machined', COLORS.shelf)
  // The plate that holds the reels of the tape, standing on the shelf behind them
  hut(block([21, 56.5, SPOT[2] - 7], 74, 27, 2), 'machined', COLORS.shelf)
  for (const x of [-wide + 8, wide - 8])
    hut(block([x, -4, back / 2], 8, 6, deep - 6), 'dark-steel', COLORS.dark)

  // --- The pipe on the roof: head, tube, cyclone ---
  const head = body('head', 'head')
  head(pipe([HEAD[0], HEAD[1] + 3, HEAD[2]], 11, 4, by(10, 18, 30), 3), 'machined', COLORS.steel)
  head(pipe([HEAD[0], HEAD[1] - 1.5, HEAD[2]], 10, 5), 'machined', COLORS.steel)
  head(new TorusGeometry(10 * MM, 1.4 * MM, by(4, 7, 10), by(10, 18, 30)).rotateX(PI / 2).translate(...m([HEAD[0], HEAD[1] - 4.5, HEAD[2]]))  , 'machined', COLORS.steel) // prettier-ignore
  const tube = body('tube', 'tube')
  const top = HEAD[1] - 5
  tube(pipe([HEAD[0], (top + CYCLONE.at[1] + CYCLONE.high / 2) / 2, HEAD[2]], 3.2, top - CYCLONE.at[1] - CYCLONE.high / 2), 'machined', COLORS.steel) // prettier-ignore
  // The heater: a sleeve around the tube below the roof
  tube(pipe([HEAD[0], tall - 4, HEAD[2]], 5.4, 18), 'paint', 0xd8b48a)
  tube(pipe([HEAD[0], (CYCLONE.at[1] - CYCLONE.high / 2 + SPOT[1] + 7) / 2, HEAD[2]], 3.2, CYCLONE.at[1] - CYCLONE.high / 2 - SPOT[1] - 7), 'machined', COLORS.steel) // prettier-ignore
  const cyclone = body('cyclone', 'cyclone')
  cyclone(pipe([CYCLONE.at[0], CYCLONE.at[1] + 3, CYCLONE.at[2]], CYCLONE.wide, CYCLONE.high - 8, by(10, 18, 30)), 'machined', COLORS.steel) // prettier-ignore
  cyclone(pipe([CYCLONE.at[0], CYCLONE.at[1] - 7, CYCLONE.at[2]], CYCLONE.wide, 6, by(10, 18, 30), 2.6), 'machined', COLORS.steel) // prettier-ignore

  // --- The instrument: tape, nozzle, source, detector ---
  const tape = body('tape', 'tape')
  for (const reel of REELS) {
    tape(roll([reel[0], reel[1], reel[2]], 7, 5), 'plastic', COLORS.dark)
    tape(roll([reel[0], reel[1], reel[2] + 0.3], 5.6, 4.8), 'paint', COLORS.tape)
  }
  tape(block([(REELS[0]![0] + REELS[1]![0]) / 2, SPOT[1], SPOT[2]], REELS[1]![0] - REELS[0]![0], 0.7, 9), 'paint', COLORS.tape) // prettier-ignore
  const dust = body('tape', 'dust')
  dust(block([SPOT[0], SPOT[1] + 0.6, SPOT[2]], 5, 0.55, 5), 'paint', COLORS.dust)
  const nozzle = body('nozzle', 'nozzle')
  nozzle(pipe([SPOT[0], SPOT[1] + 3.4, SPOT[2]], 2.6, 5.4, by(8, 14, 22), 4.4), 'machined', COLORS.steel)
  nozzle(pipe([SPOT[0], SPOT[1] + 8, SPOT[2]], 2.6, 4), 'machined', COLORS.steel)
  const source = body('source', 'source')
  source(block([SOURCE[0], SOURCE[1] + 2.5, SOURCE[2]], 12, 8, 11), 'dark-steel', COLORS.dark)
  source(pipe([SOURCE[0], SOURCE[1] - 2, SOURCE[2]], 3, 3, by(8, 14, 22)), 'brass', COLORS.source)
  // The arm that holds it over the tape, back to the wall of the hut
  source(block([SOURCE[0], SOURCE[1] + 2.5, (SOURCE[2] + back + wall) / 2], 5, 4, SOURCE[2] - back - wall), 'machined', COLORS.steel) // prettier-ignore
  const detector = body('detector', 'detector')
  detector(block([DETECTOR[0], DETECTOR[1] - 3, DETECTOR[2]], 14, 10, 13), 'paint', COLORS.detector)
  detector(pipe([DETECTOR[0], DETECTOR[1] + 2.6, DETECTOR[2]], 4, 2, by(8, 14, 22)), 'glass', 0xdfeaf2, { smooth: true }) // prettier-ignore

  // --- Pump, logger and the small sensor outside ---
  const pump = body('pump', 'pump')
  pump(block([PUMP[0], PUMP[1], PUMP[2]], 20, 16, 14), 'paint', COLORS.pump)
  pump(pipe([PUMP[0] - 4, PUMP[1] + 10, PUMP[2]], 5, 6, by(8, 14, 22)), 'dark-steel', COLORS.dark)
  const logger = body('logger', 'logger')
  logger(block([-34, 70, back + 6], 26, 20, 9), 'plastic', COLORS.logger)
  logger(block([-34, 73, back + 10.6], 18, 9, 0.6), 'glass', COLORS.screen, { smooth: true })
  const sensor = body('sensor', 'sensor', { unshaded: false })
  sensor(block([-wide - 3.4, 74, -14], 7, 9, 7), 'plastic', COLORS.sensor)
  sensor(pipe([-wide - 3.4, 69, -14], 2, 2, by(8, 12, 18)), 'dark-steel', COLORS.dark)

  // --- What moves ---
  const PARTS: Record<Flow, readonly [string, number, number]> = {
    'beta-clean': ['beta', COLORS.beta, 2],
    'beta-dust': ['beta', COLORS.beta, 2],
    fine: ['fine', COLORS.fine, 1.1],
    air: ['clean-air', COLORS.air, 1.5],
    'coarse-top': ['coarse', COLORS.coarse, 2.3],
    'coarse-spun': ['coarse', COLORS.coarse, 2.3],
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
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {
      dust: {
        scale: sized(max(0.001, dustAt(phase))),
        position: new Vector3((spotAt(phase) - SPOT[0]) * MM, 0, 0),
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
