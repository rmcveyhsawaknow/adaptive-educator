// A steel bottle with two walls and an empty gap between them, about 24 cm high. It stands on the y axis, and the cut
// goes through its middle. When the lid is off and which arrows show is in insulated-bottle-motion.ts.
import { SphereGeometry, Vector3 } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { lidAt, shownAt, type Heat } from './insulated-bottle-motion.ts'
import { HIDDEN, smoothPath, workshop, type Point } from './parts.ts'

const { cos, max, sin } = Math

const COLORS = {
  outer: 0x3f7fb0,
  steel: 0xb9c0c5,
  lid: 0x2a2f36,
  foam: 0xf0dfa0,
  seal: 0xe2812f,
  tea: 0xa9632a,
  air: 0x9fd3ea,
  steam: 0xb4c0cb,
  touch: 0xf08a24,
  rays: 0xf5cf2e,
  out: 0xd2382c,
}

/** How far the arrows stand in front of the cut. */
const FRONT = 0.0024

export function build(tier: Tier): StudySource {
  const { by, bodies, body, lathe, bar, tube } = workshop(tier)
  const around = by(28, 64, 110)
  /** Turns a closed outline of radius and height, counterclockwise, into a solid. */
  const solid = (outline: readonly (readonly [number, number])[]) =>
    lathe([...outline, outline[0]!], around)

  // --- The two walls. They are closed solids that touch only at the neck ---
  const outer = body('outer-wall')
  outer(
    solid([
      [0, 0.003],
      [0.037, 0.003],
      [0.04, 0.006],
      [0.04, 0.166],
      [0.0265, 0.1955],
      [0.0265, 0.2118],
      [0.0251, 0.2118],
      [0.0251, 0.1952],
      [0.0384, 0.1656],
      [0.0384, 0.0068],
      [0.0364, 0.0046],
      [0, 0.0046],
    ]),
    'paint',
    COLORS.outer,
  )
  // Its side at the gap is bare, shiny metal
  outer(
    solid([
      [0, 0.0046],
      [0.0364, 0.0046],
      [0.0384, 0.0068],
      [0.0384, 0.1656],
      [0.0251, 0.1952],
      [0.0251, 0.2118],
      [0.0247, 0.2118],
      [0.0247, 0.195],
      [0.038, 0.1654],
      [0.038, 0.007],
      [0.0362, 0.005],
      [0, 0.005],
    ]),
    'machined',
    COLORS.steel,
  )
  body('inner-wall')(
    solid([
      [0, 0.0165],
      [0.0238, 0.0165],
      [0.0264, 0.019],
      [0.0264, 0.158],
      [0.0236, 0.186],
      [0.0236, 0.2118],
      [0.0222, 0.2118],
      [0.0222, 0.1858],
      [0.025, 0.1578],
      [0.025, 0.0196],
      [0.0232, 0.0179],
      [0, 0.0179],
    ]),
    'machined',
    COLORS.steel,
  )
  body('neck')(
    solid([
      [0.0222, 0.2121],
      [0.0265, 0.2121],
      [0.0265, 0.215],
      [0.0222, 0.215],
    ]),
    'machined',
    COLORS.steel,
  )

  // --- The lid: a hollow cap with a plug that goes into the neck, filled with foam ---
  body('lid')(
    solid([
      [0, 0.189],
      [0.0208, 0.189],
      [0.0208, 0.2166],
      [0.0274, 0.2166],
      [0.0274, 0.199],
      [0.0298, 0.199],
      [0.0298, 0.2395],
      [0.0278, 0.2415],
      [0, 0.2415],
      [0, 0.24],
      [0.0276, 0.24],
      [0.0282, 0.2392],
      [0.0282, 0.2182],
      [0.0193, 0.2182],
      [0.0193, 0.1905],
      [0, 0.1905],
    ]),
    'plastic',
    COLORS.lid,
  )
  body('foam')(
    solid([
      [0, 0.1908],
      [0.019, 0.1908],
      [0.019, 0.2185],
      [0.0279, 0.2185],
      [0.0279, 0.239],
      [0.0274, 0.2397],
      [0, 0.2397],
    ]),
    'rubber',
    COLORS.foam,
  )
  body('seal')(
    solid([
      [0.0224, 0.2152],
      [0.0262, 0.2152],
      [0.0262, 0.2164],
      [0.0224, 0.2164],
    ]),
    'rubber',
    COLORS.seal,
  )

  body('tea')(
    solid([
      [0, 0.0182],
      [0.0231, 0.0182],
      [0.0247, 0.0198],
      [0.0247, 0.1577],
      [0.0236, 0.169],
      [0, 0.169],
    ]),
    'oil',
    COLORS.tea,
  )
  body('foot')(
    solid([
      [0, 0],
      [0.033, 0],
      [0.034, 0.001],
      [0.034, 0.0028],
      [0, 0.0028],
    ]),
    'rubber',
    COLORS.lid,
  )

  // --- Air in the room: dots on both sides, so that none seems to be in the gap ---
  const air = body('air')
  const count = 44
  for (let i = 0; i < count; i++) {
    const turn = (i % 2 ? Math.PI : 0) + 1.1 * (((i * 0.7549) % 1) - 0.5)
    const far = 0.056 + 0.026 * ((i * 0.618) % 1)
    air(
      new SphereGeometry(0.0021, by(6, 14, 20), by(4, 10, 14)).translate(
        far * cos(turn),
        0.006 + (0.228 * (i + 0.5)) / count,
        far * sin(turn) * 0.8,
      ),
      'ceramic',
      COLORS.air,
    )
  }

  // --- Arrows. Each grows from its first point ---
  const starts: { name: string; kind: Heat; at: Vector3 }[] = []
  const arrow = (kind: Heat, line: readonly Point[], thick: number, color: number) => {
    const name = `${kind}-${starts.length}`
    const at = new Vector3(...line[0]!)
    const path = smoothPath(line.map(([x, y, z]) => [x - at.x, y - at.y, z - at.z] as const))
    const [end, before] = [path.getPoint(1), path.getPoint(0.97)]
    const ahead = end.clone().sub(before).normalize()
    const add = body(kind, name, true)
    add(tube(path, thick, by(10, 30, 50), by(6, 12, 18)), 'paint', color)
    const tip = end.clone().addScaledVector(ahead, thick * 4.4)
    add(
      bar(
        end
          .clone()
          .addScaledVector(ahead, -thick * 0.4)
          .toArray(),
        tip.toArray(),
        thick * 2.5,
        thick * 0.05,
        by(8, 18, 28),
      ),
      'paint',
      color,
    )
    add(new SphereGeometry(thick, by(6, 12, 18), by(4, 8, 12)), 'paint', color)
    starts.push({ name, kind, at })
  }
  for (const side of [1, -1]) {
    for (const y of [0.048, 0.092, 0.136])
      arrow(
        'touch-heat',
        [
          [side * 0.009, y, FRONT],
          [side * 0.0145, y, FRONT],
          [side * 0.0198, y, FRONT],
        ],
        0.0015,
        COLORS.touch,
      )
    for (const y of [0.04, 0.084, 0.128])
      arrow(
        'rays',
        [
          [side * 0.0288, y, FRONT],
          [side * 0.034, y + 0.0012, FRONT],
          [side * 0.0366, y + 0.0055, FRONT],
          [side * 0.034, y + 0.0098, FRONT],
          [side * 0.0318, y + 0.0104, FRONT],
        ],
        0.0011,
        COLORS.rays,
      )
    arrow(
      'way-out',
      [
        [side * 0.0215, 0.176, FRONT],
        [side * 0.0223, 0.196, FRONT],
        [side * 0.0245, 0.2125, FRONT],
        [side * 0.031, 0.2125, FRONT],
        [side * 0.042, 0.205, FRONT],
      ],
      0.0012,
      COLORS.out,
    )
  }
  arrow(
    'way-out',
    [
      [0, 0.194, FRONT],
      [0, 0.215, FRONT],
      [0, 0.246, FRONT],
    ],
    0.0012,
    COLORS.out,
  )
  for (const [i, x] of [-0.012, 0, 0.012].entries())
    arrow(
      'steam',
      Array.from({ length: 9 }, (_, n): Point => [
        x * (1 + n * 0.05) + 0.0026 * sin(n * 1.2 + i),
        0.171 + n * 0.0068,
        FRONT,
      ]),
      0.0013,
      COLORS.steam,
    )

  const pose = (phase: number): Record<string, Pose> => {
    const lifted = new Vector3(0, lidAt(phase), 0)
    const made: Record<string, Pose> = {
      lid: { position: lifted },
      foam: { position: lifted },
      seal: { position: lifted },
    }
    for (const { name, kind, at } of starts) {
      const size = max(shownAt(kind, phase), HIDDEN.scale!.x)
      made[name] = { position: at, scale: new Vector3(size, size, size) }
    }
    return made
  }
  return { bodies, pose, frames: 120 }
}
