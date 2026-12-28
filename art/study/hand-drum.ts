// A West African hand drum on a stand, about 60 cm high: a hollow cup of wood, a skin on top, rings and a rope. The cut
// goes through the middle. How the skin and the air shake is in hand-drum-motion.ts.
import {
  CatmullRomCurve3,
  CylinderGeometry,
  LatheGeometry,
  Quaternion,
  SplineCurve,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import { pushAt, waveAt, WAVES } from './hand-drum-motion.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'

const { PI, abs, cos, max, sin } = Math

const COLORS = {
  wood: 0x8c5128,
  skin: 0xe9d9b8,
  rope: 0x2f5fa8,
  ring: 0x3b3f44,
  stand: 0x5b6268,
  inside: 0xffd24a,
  outside: 0x2f7fb8,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name = part, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number) =>
      void made.pieces.push({ geometry, surface, color })
  }
  const around = by(26, 56, 96)
  const turned = (outline: readonly Vector2[]) => new LatheGeometry([...outline, outline[0]!], around)

  // --- The wooden body: a cup on a hollow foot ---
  const TOP = 0.6
  const side = new SplineCurve(
    (
      [
        [0.108, 0],
        [0.088, 0.09],
        [0.074, 0.2],
        [0.092, 0.28],
        [0.142, 0.38],
        [0.165, 0.49],
        [0.166, TOP],
      ] as const
    ).map(([r, y]) => new Vector2(r, y)),
  )
  const outer = side.getPoints(by(16, 36, 60))
  const WALL = 0.014
  const inner = outer.map(({ x, y }) => new Vector2(x - WALL, y)).reverse()
  body('shell')(turned([...outer, ...inner]), 'wood', COLORS.wood)
  /** How far the wood is from the middle at a height. */
  const reachAt = (y: number) => {
    const i = max(
      1,
      outer.findIndex((p) => p.y >= y),
    )
    const [a, b] = [outer[i - 1]!, outer[i]!]
    return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y)
  }

  // --- The skin, folded down over the edge. It bends in the middle ---
  const EDGE = 0.15
  const bend = (by_: number) => (point: Vector3) => {
    const r = Math.hypot(point.x, point.z)
    return r < EDGE && point.y > TOP ? point.clone().setY(point.y + by_ * (1 - (r / EDGE) ** 2)) : point
  }
  const steps = by(6, 12, 20)
  const flat = (y: number, out: boolean) =>
    Array.from({ length: steps + 1 }, (_, i) => new Vector2((EDGE * (out ? i : steps - i)) / steps, y))
  body('skin', 'skin', { morphs: [bend(-0.026), bend(0.026)] })(
    turned(
      [
        ...flat(TOP + 0.0042, true),
        new Vector2(0.167, TOP + 0.0036),
        new Vector2(0.1705, TOP),
        new Vector2(0.1705, 0.535),
        new Vector2(0.1676, 0.535),
        new Vector2(0.1676, TOP + 0.0006),
        ...flat(TOP + 0.0006, false),
      ].reverse(),
    ),
    'skin',
    COLORS.skin,
  )

  // --- Rings and rope ---
  const [HIGH, LOW] = [0.55, 0.335]
  const rings = body('rings')
  for (const y of [HIGH, LOW])
    rings(
      new TorusGeometry(reachAt(y) + (y === HIGH ? 0.0102 : 0.0095), 0.0045, by(5, 10, 16), around)
        .rotateX(PI / 2)
        .translate(0, y, 0),
      'dark-steel',
      COLORS.ring,
    )
  const rope = body('rope')
  const turns = by(12, 16, 18)
  const place = (y: number, at: number) => {
    const r = reachAt(y) + 0.0068
    return new Vector3(r * sin(at), y, r * cos(at))
  }
  for (let i = 0; i < turns; i++)
    for (const way of [0, 1]) {
      const [from, to] = [(i / turns) * 2 * PI, ((i + 0.5) / turns) * 2 * PI]
      const points = [0, 0.25, 0.5, 0.75, 1].map((t) =>
        place(
          HIGH - 0.006 - t * (HIGH - LOW - 0.012),
          (way ? 2 * to - from : from) + t * (way ? from - to : to - from),
        ),
      )
      rope(
        new TubeGeometry(new CatmullRomCurve3(points), by(4, 10, 16), 0.0032, by(4, 7, 10)),
        'paint',
        COLORS.rope,
      )
    }

  // --- A stand, so that the hole at the bottom stays open ---
  const stand = body('stand')
  const hold = 0.268
  stand(
    new TorusGeometry(reachAt(hold) + 0.007, 0.006, by(5, 10, 16), around)
      .rotateX(PI / 2)
      .translate(0, hold, 0),
    'dark-steel',
    COLORS.stand,
  )
  for (let i = 0; i < 3; i++) {
    const at = PI / 6 + (i / 3) * 2 * PI
    const top = new Vector3((reachAt(hold) + 0.007) * sin(at), hold, (reachAt(hold) + 0.007) * cos(at))
    const foot = new Vector3(0.22 * sin(at), -0.12, 0.22 * cos(at))
    const way = foot.clone().sub(top)
    stand(
      new CylinderGeometry(0.0055, 0.0055, way.length(), by(6, 12, 20))
        .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize()))
        .translate(...top.clone().add(foot).multiplyScalar(0.5).toArray()),
      'dark-steel',
      COLORS.stand,
    )
  }

  // --- Moving air: rings that travel. They are 1 meter wide here, and the pose gives them their size ---
  const wave = (part: string, color: number) => {
    for (let i = 0; i < WAVES; i++)
      body(part, `${part}-${i + 1}`, { unshaded: true })(
        new TorusGeometry(1, 0.05, by(5, 8, 12), by(22, 44, 72)).rotateX(PI / 2),
        'gas',
        color,
      )
  }
  wave('air-inside', COLORS.inside)
  wave('sound', COLORS.outside)

  const pose = (phase: number): Record<string, Pose> => {
    const push = pushAt(phase)
    const poses: Record<string, Pose> = { skin: { morphs: [max(0, push), max(0, -push)] } }
    for (let i = 0; i < WAVES; i++) {
      const way = waveAt(phase, i)
      const at = (y: number, size: number): Pose => ({
        position: new Vector3(0, y, 0),
        scale: new Vector3(size, size, size),
      })
      const y = TOP - 0.05 - (way ?? 0) * 0.62
      const inside = (y > 0 ? reachAt(y) - WALL : 0.094 + abs(y) * 0.5) * 0.72
      poses[`air-inside-${i + 1}`] = at(way === undefined ? TOP / 2 : y, way === undefined ? 1e-4 : inside)
      poses[`sound-${i + 1}`] = at(
        TOP + (way === undefined ? -0.02 : 0.03 + way * 0.24),
        way === undefined ? 1e-4 : 0.08 + way * 0.2,
      )
    }
    return poses
  }
  return { bodies, pose, frames: 180 }
}
