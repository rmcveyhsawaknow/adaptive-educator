// A rotary tablet press: the turret with its dies and punches, the feed frame, the rollers and the cams that lift the
// punches. The cut takes the front of the housing and of the guard away, so that one turn of the turret can be
// followed from the front. What moves, and when, is in rotary-press-motion.ts.
import { BoxGeometry, type BufferGeometry, CylinderGeometry, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three' // prettier-ignore
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import type { Place } from './shapes.ts'
import {
  DIES,
  feedAt,
  FEED_PIPE,
  lowerAt,
  powderAt,
  PUNCH,
  ringAt,
  START,
  STATION,
  tabletAt,
  TOP,
  TURRET,
  upperAt,
} from './rotary-press-motion.ts'

const { PI } = Math
const MM = 0.001
const COLORS = {
  housing: 0x7f8891,
  panel: 0x4b535b,
  steel: 0xa9b1b8,
  bright: 0xe2e7ea,
  dark: 0x3d434a,
  frame: 0x6f8ba0,
  glass: 0xd8e6ee,
  powder: 0xd9b96a,
  tablet: 0xfbf8f2,
  hopper: 0x97a0a8,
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
  /** A standing cylinder, by its middle. */
  const pipe = (at: readonly number[], r: number, h: number, sides = by(10, 16, 26), r2 = r) =>
    new CylinderGeometry(r * MM, r2 * MM, h * MM, sides).translate(...m(at))
  /** A ring that lies flat, by its middle. */
  const ring = (at: readonly number[], r: number, thick: number, sides = by(10, 18, 28)) =>
    new TorusGeometry(r * MM, thick * MM, by(4, 7, 10), sides).rotateX(PI / 2).translate(...m(at))
  /**
   * A wedge of a flat disc, by its middle, from one angle to another of ringAt, in degrees. Three.js counts its own
   * angle from the z axis towards x, so the start is turned round.
   */
  const wedge = (at: readonly number[], r: number, h: number, from: number, wide: number) =>
    new CylinderGeometry(r * MM, r * MM, h * MM, by(6, 10, 16), 1, false, ((90 - from - wide) * PI) / 180, (wide * PI) / 180) // prettier-ignore
      .translate(...m(at))
  const ball = (at: readonly number[], r: number) =>
    new SphereGeometry(r * MM, by(7, 11, 18), by(5, 8, 13)).translate(...m(at))
  /** A disc that stands on its edge, turned so that it rolls along the ring of dies at this angle. */
  const roller = (deg: number, y: number, r: number, thick: number) => {
    const at = ringAt(deg, y)
    return new CylinderGeometry(r * MM, r * MM, thick * MM, by(10, 16, 26))
      .rotateZ(PI / 2)
      .rotateY((-deg * PI) / 180)
      .translate(...m(at))
  }

  // --- The housing: a base cabinet, panels round the chamber and a top plate. The cut takes its front away ---
  const back = -90
  const front = 4
  const deep = front - back
  const wide = 96
  const housing = body('housing', 'housing')
  housing(block([0, 11, (back + front) / 2], wide, 22, deep), 'paint', COLORS.housing) // the base cabinet
  housing(block([0, 98, (back + front) / 2], wide, 4, deep), 'paint', COLORS.panel) // the top plate
  housing(block([0, 59, back + 1.5], wide, 74, 3), 'paint', COLORS.panel) // the back panel
  for (const x of [-46.5, 46.5])
    housing(block([x, 59, (back + front) / 2], 3, 74, deep), 'paint', COLORS.housing) // the sides
  for (const x of [-38, 38])
    for (const z of [back + 8, -8]) housing(block([x, 1.5, z], 12, 3, 12), 'dark-steel', COLORS.dark) // the feet

  // --- The clear door in front of the chamber, which the cut takes away ---
  const guard = body('guard', 'guard')
  guard(block([0, 59, front - 1.5], wide - 6, 74, 1.5), 'glass', COLORS.glass, { smooth: true })

  // --- The turret: the die table, drawn as six wedges with a gap at each die ---
  const spokes = body('die-table', 'die-table')
  for (let i = 0; i < DIES; i++)
    spokes(wedge(TURRET.at, TURRET.table, TURRET.thick, START + 60 * i + 8, 44), 'machined', COLORS.steel)
  spokes(pipe([TURRET.at[0], 58, TURRET.at[2]], 11, TURRET.thick + 12), 'machined', COLORS.steel) // the hub
  spokes(pipe([TURRET.at[0], 36, TURRET.at[2]], 7, 32), 'dark-steel', COLORS.dark) // the shaft down into the base

  // --- The dies: steel rings, drawn clear so that the powder and the tablet in the bore can be seen ---
  const dies = body('die', 'dies')
  for (let i = 0; i < DIES; i++) {
    const at = ringAt(START + 60 * i, TURRET.at[1])
    dies(ring(at, 9, 3), 'dark-steel', COLORS.dark, { smooth: true })
  }

  // --- The punches: one body for each, because each rides its own height on the cams ---
  for (let i = 0; i < DIES; i++) {
    const deg = START + 60 * i
    const low = ringAt(deg, 0)
    const lower = body('lower-punch', `lower-${i}`)
    lower(pipe([low[0], lowerAt(deg) - 12, low[2]], PUNCH, 24), 'machined', COLORS.bright)
    lower(pipe([low[0], lowerAt(deg) - 25.5, low[2]], 9, 3), 'machined', COLORS.bright) // the head on the cam
    const upper = body('upper-punch', `upper-${i}`)
    upper(pipe([low[0], upperAt(deg) + 7, low[2]], PUNCH, 14), 'machined', COLORS.bright)
    upper(pipe([low[0], upperAt(deg) + 15.5, low[2]], 9, 3), 'machined', COLORS.bright) // the head on the cam
  }

  // --- The cam tracks that the punch heads ride, above and below the turret ---
  const cams = body('cams', 'cams')
  cams(ring([TURRET.at[0], 29, TURRET.at[2]], TURRET.ring, 1.8), 'dark-steel', COLORS.dark)
  cams(ring([TURRET.at[0], 93, TURRET.at[2]], TURRET.ring, 1.8), 'dark-steel', COLORS.dark)
  // The two cams that do the work: the fill cam under the feed frame, and the ejection cam after the rollers
  cams(wedge([TURRET.at[0], 30, TURRET.at[2]], TURRET.ring + 6, 4, 272, 66), 'dark-steel', 0x6d747b)
  cams(wedge([TURRET.at[0], 34, TURRET.at[2]], TURRET.ring + 6, 5, 126, 34), 'dark-steel', 0x6d747b)

  // --- The rollers: a small pair before the big pair ---
  const rollers = body('rollers', 'rollers')
  for (const [deg, r, up, down] of [
    [STATION.pre, 5.5, 86.1, 27.3],
    [STATION.main, 7, 87, 26],
  ] as const) {
    rollers(roller(deg, up, r, 6), 'machined', COLORS.steel)
    rollers(roller(deg, down, r, 6), 'machined', COLORS.steel)
  }

  // --- The feed frame, and the hopper that fills it through a pipe ---
  const feed = body('feed-frame', 'feed-frame')
  feed(wedge([TURRET.at[0], TOP + 3.5, TURRET.at[2]], TURRET.table - 2, 7, STATION.feed[0], STATION.feed[1] - STATION.feed[0]), 'paint', COLORS.frame) // prettier-ignore
  const hopper = body('hopper', 'hopper')
  const pipeAt = ringAt(305, 0, FEED_PIPE)
  hopper(pipe([pipeAt[0], 110, pipeAt[2]], 16, 20, by(10, 16, 26), 5), 'machined', COLORS.hopper)
  hopper(pipe([pipeAt[0], 85, pipeAt[2]], 2.6, 32), 'machined', COLORS.hopper)

  // --- The scraper that strikes the dose off, and the blade and chute that take the tablet away ---
  const scraper = body('scraper', 'scraper')
  const edge = ringAt(STATION.scraper, TOP + 2.5)
  scraper(block([edge[0], edge[1], edge[2]], 4, 5, 24), 'machined', COLORS.dark)
  const chute = body('chute', 'chute')
  const blade = ringAt(STATION.take, TOP + 2.5)
  chute(block([blade[0] + 2, blade[1], blade[2]], 3, 5, 22), 'machined', COLORS.dark)
  chute(
    block([0, 0, 0], 15, 1.6, 22)
      .rotateZ(1.2)
      .translate(...m([-40, 57, TURRET.at[2]])),
    'machined',
    COLORS.steel,
  )
  chute(block([-37, 42, TURRET.at[2]], 11, 12, 22), 'plastic', COLORS.frame)

  // --- What moves: the powder, and the tablet ---
  for (let n = 0; n < 3; n++) {
    body('powder', `grain-${n}`, { unshaded: true })(ball([0, 0, 0], 1.7), 'ceramic', COLORS.powder, {
      smooth: true,
    })
    body('powder', `feed-${n}`, { unshaded: true })(ball([0, 0, 0], 1.5), 'ceramic', COLORS.powder, {
      smooth: true,
    })
  }
  body('tablet', 'tablet')(pipe([0, 0, 0], 6.4, 2.2, by(10, 16, 26)), 'ceramic', COLORS.tablet, {
    smooth: true,
  })

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const sized = (size: number) => (size > 0.001 ? new Vector3(size, size, size) : none)
  const axis = new Vector3(0, 1, 0)
  const pose = (phase: number): Record<string, Pose> => {
    const angle = 2 * PI * phase
    const spin = new Quaternion().setFromAxisAngle(axis, angle)
    // The turret turns about its own axis, not about the middle of the model
    const pivot = new Vector3(TURRET.at[0] * MM, 0, TURRET.at[2] * MM)
    const shift = pivot.clone().sub(pivot.clone().applyQuaternion(spin))
    const made: Record<string, Pose> = {
      'die-table': { rotation: spin, position: shift },
      dies: { rotation: spin, position: shift },
    }
    for (let i = 0; i < DIES; i++) {
      const deg = START + 60 * i
      const low = lowerAt(deg + 360 * phase) - lowerAt(deg)
      const high = upperAt(deg + 360 * phase) - upperAt(deg)
      made[`lower-${i}`] = { rotation: spin, position: shift.clone().add(new Vector3(0, low * MM, 0)) }
      made[`upper-${i}`] = { rotation: spin, position: shift.clone().add(new Vector3(0, high * MM, 0)) }
    }
    for (let n = 0; n < 3; n++) {
      const grain = powderAt(n, phase)
      made[`grain-${n}`] = { position: new Vector3(...m(grain.at)), scale: sized(grain.size) }
      const fed = feedAt(n, phase)
      made[`feed-${n}`] = { position: new Vector3(...m(fed.at)), scale: sized(fed.size) }
    }
    const tablet = tabletAt(phase)
    made['tablet'] = { position: new Vector3(...m(tablet.at)), scale: sized(tablet.size) }
    return made
  }
  return { bodies, pose, frames: 150 }
}
