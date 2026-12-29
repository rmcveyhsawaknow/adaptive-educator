// A fiber optic cable with one fiber, stripped back layer by layer, between a light source and a light detector. Its
// axis is x. The cut takes away the front half. How the light moves is in fiber-cable-motion.ts.
import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  BITS,
  DETECTOR,
  END,
  FLASH,
  flashAt,
  flashOn,
  LASER,
  LOST,
  lostAt,
  lostOn,
  lostWide,
  pieces,
  type Point,
  R,
  RAY,
  receivedAt,
  START,
  TRAPPED,
  trappedAt,
  trappedOn,
  trappedWide,
} from './fiber-cable-motion.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import { crisp, dice, hose, limb, type Place, turned } from './shapes.ts'

const { PI, atan2, cos, hypot, sin } = Math
const MM = 0.001
const COLORS = {
  jacket: 0xf2c230,
  yarn: 0xe8d27a,
  buffer: 0xf4f4f0,
  coating: 0x7a9cc6,
  cladding: 0x7fd3ea,
  core: 0xffcf4a,
  can: 0xb9bec4,
  chip: 0x3a3f46,
  leg: 0xd9b45a,
  light: 0x00c853,
  signal: 0x2f5fd0,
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
  const roll = dice(7)
  const m = ([x, y, z]: readonly number[]): Place => [x! * MM, y! * MM, z! * MM]
  const sides = by(20, 48, 96)
  /** A tube along the cable, with a few rings, so that its shading has places to change. */
  const tube = (from: number, to: number, [inner, outer]: readonly number[]) => {
    const rings = by(3, 8, 16)
    const line = Array.from({ length: rings + 1 }, (_, i) => m([from + ((to - from) * i) / rings, 0, 0]))
    return crisp(hose(line, outer! * MM, inner! * MM, sides))
  }

  body('jacket', 'jacket')(tube(START, END.jacket, R.jacket), 'plastic', COLORS.jacket, { smooth: true })
  body('buffer', 'buffer')(tube(START, END.buffer, R.buffer), 'plastic', COLORS.buffer, { smooth: true })
  body('coating', 'coating')(tube(START, END.coating, R.coating), 'plastic', COLORS.coating, {
    smooth: true,
  })
  body('cladding', 'cladding')(tube(START, END.glass, R.cladding), 'glass', COLORS.cladding, {
    smooth: true,
  })
  body('core', 'core')(
    crisp(
      new CylinderGeometry(R.core * MM, R.core * MM, (END.glass - START) * MM, sides, by(3, 8, 16)).rotateZ(
        -PI / 2,
      ),
    ),
    'glass',
    COLORS.core,
    { smooth: true },
  )

  const yarn = body('yarn', 'yarn')
  const strands = by(12, 22, 34)
  for (let i = 0; i < strands; i++) {
    const turn = (i / strands) * 2 * PI
    const count = by(8, 18, 30)
    const [swing, start, more] = [0.08 + 0.05 * roll(), roll() * 6, roll()]
    yarn(
      limb(
        Array.from({ length: count }, (_, k) => {
          const x = START + ((END.yarn - 5 * more - START) * k) / (count - 1)
          // Outside the jacket the ends stand off a little
          const loose = Math.max(0, x - END.jacket) / (END.yarn - END.jacket)
          const [r, a] = [R.yarn + loose * loose * (4 + 5 * more), turn + swing * sin(x / 13 + start)]
          return m([x, r * cos(a), r * sin(a)])
        }),
        by(1.9, 1.5, 1.2) * MM,
        by(4, 6, 8),
      ),
      'fat',
      COLORS.yarn,
    )
  }

  // --- The two ends: round metal cans with a hole for the cable ---
  const can = (part: string, back: number, front: number, hole: number) => {
    const put = body(part, part)
    const way = front > back ? 1 : -1
    const outline: [number, number][] = [
      [0.01, 0],
      [34, 0],
      [34, Math.abs(front - back)],
      [hole, Math.abs(front - back)],
      [hole, Math.abs(front - back) - 3],
      [31, Math.abs(front - back) - 3],
      [31, 3],
      [0.01, 3],
    ]
    put(
      crisp(
        turned(outline, by(24, 48, 96))
          .rotateZ((-way * PI) / 2)
          .scale(MM, MM, MM)
          .translate(back * MM, 0, 0),
      ),
      'machined',
      COLORS.can,
      { smooth: true },
    )
    const face = way > 0 ? LASER : DETECTOR
    const foot = back + way * 3.3
    put(
      new BoxGeometry(Math.abs(face - foot) * MM, 11 * MM, 11 * MM).translate(
        ((face + foot) / 2) * MM,
        0,
        0,
      ),
      'dark-steel',
      COLORS.chip,
    )
    for (const y of [-14, 14])
      put(
        new CylinderGeometry(1.4 * MM, 1.4 * MM, 14 * MM, by(6, 12, 20))
          .rotateZ(PI / 2)
          .translate(...m([back - way * 7.3, y, 0])),
        'brass',
        COLORS.leg,
      )
  }
  can('light-source', -112, -78, 28.4)
  can('light-detector', 112, 78, 10.4)

  // --- Light ---
  BITS.forEach((bit, i) => {
    if (!bit) return
    body('flash', `flash-${i}`, { unshaded: true })(
      new SphereGeometry(1, by(10, 20, 36), by(8, 14, 24)).scale((FLASH / 2) * MM, 3.4 * MM, 3.4 * MM),
      'spark',
      COLORS.light,
      { smooth: true },
    )
  })
  const rays: { name: string; from: Point; to: Point; ray: 'trapped' | 'lost'; index: number }[] = []
  const ray = (kind: 'trapped' | 'lost', line: readonly Point[]) =>
    line.slice(1).forEach((to, i) => {
      const from = line[i]!
      const name = `${kind}-${i}`
      rays.push({ name, from, to, ray: kind, index: i })
      const long = hypot(to[0] - from[0], to[1] - from[1])
      const put = body(`${kind}-ray`, name, { unshaded: true })
      put(
        new CylinderGeometry(RAY * MM, RAY * MM, long * MM, by(6, 10, 16))
          .rotateZ(-PI / 2)
          .translate((long / 2) * MM, 0, 0),
        'spark',
        COLORS.light,
        { smooth: true },
      )
    })
  ray('trapped', TRAPPED)
  ray('lost', LOST)

  // --- The electric signal: one block for each bit, over the detector ---
  BITS.forEach((bit, i) =>
    body('signal', `signal-${i}`, { unshaded: true })(
      new BoxGeometry(7.6 * MM, (bit ? 16 : 2) * MM, 5 * MM).translate(0, (bit ? 8 : 1) * MM, 0),
      'paint',
      COLORS.signal,
    ),
  )

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const FRONT = new Vector3(0, 0, 1)
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {}
    BITS.forEach((bit, i) => {
      if (bit)
        made[`flash-${i}`] = {
          position: new Vector3(flashAt(i, phase) * MM, 0, 0),
          scale: flashOn(i, phase) ? undefined : none,
        }
      const up = receivedAt(i, phase)
      // The first bit stands on the left, so that the signal reads like a line of text
      made[`signal-${i}`] = {
        position: new Vector3((83 + i * 8) * MM, 38 * MM, 0),
        scale: up > 0 ? new Vector3(1, up, 1) : none,
      }
    })
    const parts = {
      trapped: trappedOn(phase) ? pieces(TRAPPED, trappedAt(phase)) : undefined,
      lost: lostOn(phase) ? pieces(LOST, lostAt(phase)) : undefined,
    }
    for (const { name, from, to, ray: kind, index } of rays) {
      const share = parts[kind]?.[index] ?? 0
      const wide = kind === 'lost' ? lostWide(phase) : trappedWide(phase)
      made[name] = {
        position: new Vector3(from[0] * MM, from[1] * MM, 0),
        rotation: new Quaternion().setFromAxisAngle(FRONT, atan2(to[1] - from[1], to[0] - from[0])),
        scale: share > 0 ? new Vector3(share, wide, wide) : none,
      }
    }
    return made
  }
  return { bodies, pose, frames: 100, jumps: [] }
}
