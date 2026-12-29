// A stirred-tank bioreactor: the tank and its jacket, the shaft with two sets of blades, the baffles, the ring of air
// holes, the three probes and the two lines. The cut takes the front of the tank and of the jacket away, so that one
// run can be followed from the front. What moves, and when, is in bioreactor-motion.ts.
import { BoxGeometry, type BufferGeometry, CylinderGeometry, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three' // prettier-ignore
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import type { Place } from './shapes.ts'
import {
  BLADES,
  BUBBLES,
  bubbleAt,
  CELLS,
  cellAt,
  levelAt,
  ringAt,
  SPARGER,
  stirAt,
  VESSEL,
} from './bioreactor-motion.ts'

const { PI } = Math
const CM = 0.01
const WALL = 1.2
const COLORS = {
  steel: 0xa9b1b8,
  bright: 0xdfe4e8,
  dark: 0x3d434a,
  skid: 0x6b7680,
  cabinet: 0x4b5a66,
  glass: 0xd6e4ec,
  water: 0x6fa8d8,
  broth: 0xd9c98a,
  cell: 0x8fbf6a,
  air: 0xeaf4fb,
  pipe: 0x8f989f,
  bottle: 0xc8d4da,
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
  const m = ([x, y, z]: readonly number[]): Place => [x! * CM, y! * CM, z! * CM]
  /** A block, by its middle and its sizes. */
  const block = (at: readonly number[], w: number, h: number, d: number) =>
    new BoxGeometry(w * CM, h * CM, d * CM).translate(...m(at))
  /** A standing cylinder, by its middle. */
  const pipe = (at: readonly number[], r: number, h: number, sides = by(12, 20, 30), r2 = r) =>
    new CylinderGeometry(r * CM, r2 * CM, h * CM, sides).translate(...m(at))
  /** A standing wall with no top and no bottom, by its middle. */
  const tube = (at: readonly number[], r: number, h: number) =>
    new CylinderGeometry(r * CM, r * CM, h * CM, by(12, 20, 30), 1, true).translate(...m(at))
  /** A ring that lies flat, by its middle. */
  const ring = (at: readonly number[], r: number, thick: number, sides = by(10, 18, 28)) =>
    new TorusGeometry(r * CM, thick * CM, by(4, 7, 10), sides).rotateX(PI / 2).translate(...m(at))
  const ball = (at: readonly number[], r: number) =>
    new SphereGeometry(r * CM, by(7, 11, 16), by(5, 8, 12)).translate(...m(at))
  /** A blade standing out from the shaft at this angle, flat against the turn. */
  const blade = (
    deg: number,
    y: number,
    long: number,
    high: number,
    thick: number,
    from: number,
    pitch = 0,
  ) =>
    new BoxGeometry(long * CM, high * CM, thick * CM)
      .rotateX((pitch * PI) / 180)
      .rotateY((-deg * PI) / 180)
      .translate(...m(ringAt(deg, y, from + long / 2)))

  // --- The skid the tank stands on, and the control cabinet beside it ---
  const skid = body('skid', 'skid')
  for (const x of [-26, 26])
    for (const z of [-26, 26]) skid(block([x, 11, z], 4, 22, 4), 'machined', COLORS.skid) // the legs
  skid(block([0, 23, 0], 60, 2.5, 60), 'machined', COLORS.skid) // the deck the tank sits on
  for (const x of [-26, 26])
    for (const z of [-26, 26]) skid(block([x, 0.9, z], 7, 1.8, 7), 'machined', COLORS.dark) // the feet
  for (const x of [-15, 15])
    for (const z of [-15, 15]) skid(block([x, 28.2, z], 5, 8, 5), 'machined', COLORS.skid) // the columns under the tank
  skid(block([-42, 39, -14], 16, 78, 22), 'paint', COLORS.cabinet) // the control cabinet
  skid(block([-33.6, 62, -14], 1, 20, 14), 'glass', COLORS.glass, { smooth: true }) // its screen

  // --- The tank: a clear wall with a jacket round it, a dished floor and a lid ---
  const vessel = body('vessel', 'tank wall')
  vessel(tube([0, (VESSEL.floor + VESSEL.rim) / 2, 0], VESSEL.r, VESSEL.rim - VESSEL.floor), 'glass', COLORS.glass, { smooth: true }) // prettier-ignore
  vessel(pipe([0, VESSEL.floor - 1, 0], VESSEL.r, 2), 'machined', COLORS.steel) // the floor
  vessel(pipe([0, VESSEL.rim + 1, 0], VESSEL.r, 2, by(12, 20, 30), VESSEL.r), 'machined', COLORS.steel) // the rim it bolts to

  const jacket = body('jacket', 'jacket')
  jacket(tube([0, 80, 0], VESSEL.r + 3, 80), 'glass', COLORS.water, { smooth: true })
  jacket(ring([0, 44, 0], VESSEL.r + 2.2, 1.4), 'machined', COLORS.pipe) // the water in at the bottom
  jacket(ring([0, 116, 0], VESSEL.r + 2.2, 1.4), 'machined', COLORS.pipe) // and out at the top
  for (const y of [44, 116]) jacket(block([-VESSEL.r - 6, y, 0], 8, 2.4, 2.4), 'machined', COLORS.pipe)

  const lid = body('lid', 'lid')
  lid(pipe([0, VESSEL.rim + 3.5, 0], VESSEL.r + 1, 3), 'machined', COLORS.bright)
  for (const deg of [110, 200, 250, 300, 320])
    lid(pipe([...ringAt(deg, VESSEL.rim + 6.5, 15)], 2.2, 4), 'machined', COLORS.steel) // the ports

  // --- The motor on top ---
  const motor = body('motor', 'motor')
  motor(pipe([0, VESSEL.rim + 13, 0], 7, 16), 'paint', COLORS.dark)
  motor(pipe([0, VESSEL.rim + 22.5, 0], 4.5, 4), 'machined', COLORS.steel)

  // --- The shaft and its two sets of blades, which turn through the run ---
  const shaft = body('shaft', 'shaft')
  shaft(pipe([0, 101, 0], 2, 90), 'machined', COLORS.steel)
  const impeller = body('impeller', 'impeller')
  for (const y of [BLADES.lower, BLADES.upper]) {
    impeller(pipe([0, y, 0], 3.2, 2.4), 'machined', COLORS.bright) // the hub
    for (let i = 0; i < BLADES.count; i++)
      impeller(
        blade((360 / BLADES.count) * i, y, BLADES.r * 0.62, 4.4, 1, BLADES.r * 0.28, BLADES.pitch),
        'machined',
        COLORS.bright,
      )
  }

  // --- The baffles against the wall, which stop the broth from only swirling ---
  const baffles = body('baffles', 'baffles')
  for (const deg of [45, 135, 225, 315])
    baffles(blade(deg, 86, 4.6, 76, 1.2, VESSEL.r - WALL - 5.2), 'machined', COLORS.steel)

  // --- The ring of air holes under the blades, and the pipe that feeds it ---
  const sparger = body('sparger', 'sparger')
  sparger(ring([0, SPARGER.y, 0], SPARGER.r, 1.1), 'machined', COLORS.pipe)
  sparger(block([0, SPARGER.y, -23], 1.8, 1.8, 22), 'machined', COLORS.pipe)
  for (let i = 0; i < by(6, 10, 14); i++)
    sparger(
      ball([...ringAt((360 / by(6, 10, 14)) * i, SPARGER.y + 1.1, SPARGER.r)], 0.55),
      'machined',
      COLORS.dark,
    )

  // --- The three probes, reaching down through the lid into the broth ---
  const probes = body('probes', 'probes')
  for (const [n, deg] of [200, 250, 300].entries()) {
    const at = ringAt(deg, 0, 15)
    const deep = [68, 60, 76][n] ?? 68
    probes(pipe([at[0], VESSEL.rim + 3 - (VESSEL.rim + 3 - deep) / 2, at[2]], 1.3, VESSEL.rim + 3 - deep), 'machined', COLORS.bright) // prettier-ignore
    probes(pipe([at[0], deep - 1, at[2]], 1.6, 2.4), 'machined', COLORS.dark) // the tip that reads
    probes(block([at[0], VESSEL.rim + 9, at[2]], 3.4, 4, 3.4), 'paint', COLORS.dark) // the head above the lid
  }

  // --- The feed line with its pump and bottle, and the harvest line with its valve ---
  const feed = body('feed-line', 'feed line')
  feed(block([28, 73.6, -9.6], 3, 98.75, 3), 'machined', COLORS.pipe) // the mast it hangs on
  feed(block([36, 122, -9.6], 18, 2, 2), 'machined', COLORS.pipe) // the shelf under the bottle
  feed(pipe([40, 131, -9.6], 6, 16), 'glass', COLORS.bottle, { smooth: true }) // the feed bottle
  feed(block([40, 145.5, -9.6], 1.4, 13, 1.4), 'machined', COLORS.pipe)
  feed(block([25.8, 151.3, -9.6], 29, 1.4, 1.4), 'machined', COLORS.pipe) // across to the lid
  feed(block([30, 151.3, -9.6], 5, 5, 5), 'paint', COLORS.dark) // the pump
  feed(block([11.5, 143.5, -9.6], 1.4, 17, 1.4), 'machined', COLORS.pipe) // down through the port at 320 degrees

  const harvest = body('harvest-line', 'harvest line')
  harvest(pipe([0, VESSEL.floor - 3, 0], 1.8, 5), 'machined', COLORS.pipe)
  harvest(block([0, VESSEL.floor - 7, 0], 4.4, 4.4, 4.4), 'paint', COLORS.dark) // the valve
  harvest(block([18, VESSEL.floor - 7, 0], 32, 1.6, 1.6), 'machined', COLORS.pipe)
  harvest(block([34, 18, 0], 1.6, 20, 1.6), 'machined', COLORS.pipe)
  harvest(pipe([34, 7, 0], 7, 14, by(10, 16, 24)), 'glass', COLORS.bottle, { smooth: true }) // the harvest bottle

  // --- What is in the broth: the liquid itself, the cells and the bubbles ---
  const broth = body('broth', 'broth')
  broth(pipe([0, 0, 0], VESSEL.r - WALL - 0.3, 50), 'glass', COLORS.broth, { smooth: true })

  for (let n = 0; n < CELLS; n++)
    body('cells', `cell-${n}`, { unshaded: true })(ball([0, 0, 0], 1.5), 'ceramic', COLORS.cell, {
      smooth: true,
    })
  for (let n = 0; n < BUBBLES; n++)
    body('bubbles', `bubble-${n}`)(ball([0, 0, 0], 1.4), 'glass', COLORS.air, { smooth: true })

  // --- Where everything stands through the run ---
  const none = new Vector3(0, 0, 0)
  const sized = (size: number) => (size > 0.001 ? new Vector3(size, size, size) : none)
  const axis = new Vector3(0, 1, 0)
  const pose = (phase: number): Record<string, Pose> => {
    const spin = new Quaternion().setFromAxisAngle(axis, (-stirAt(phase) * PI) / 180)
    const high = Math.max(levelAt(phase), 0.001)
    const made: Record<string, Pose> = {
      shaft: { rotation: spin },
      impeller: { rotation: spin },
      broth: {
        position: new Vector3(0, (VESSEL.floor + high / 2) * CM, 0),
        scale: new Vector3(1, high / 50, 1),
      },
    }
    for (let n = 0; n < CELLS; n++) {
      const cell = cellAt(n, phase)
      made[`cell-${n}`] = { position: new Vector3(...m(cell.at)), scale: sized(cell.size) }
    }
    for (let n = 0; n < BUBBLES; n++) {
      const bubble = bubbleAt(n, phase)
      made[`bubble-${n}`] = { position: new Vector3(...m(bubble.at)), scale: sized(bubble.size) }
    }
    return made
  }

  return { bodies, pose, frames: 150 }
}
