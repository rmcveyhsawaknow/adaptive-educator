// A box of thin wood without a lid, packed with cubes of 1 inch. The cut takes away the front half of its walls.
// How it is filled is in packed-box-motion.ts.
import { BoxGeometry, Vector3 } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { COUNT, CUBE, GROUPS, shareAt } from './packed-box-motion.ts'
import { workshop } from './shapes.ts'

const COLORS = {
  box: 0xc9a06a,
  'first-cube': 0xd6452f,
  'first-row': 0xf0a03c,
  'first-layer': 0xf4d06a,
  'second-layer': 0x5aa9c4,
  'third-layer': 0x7fb069,
  ruler: 0xf5efe0,
  mark: 0x2b2f33,
  board: 0x8a6b4a,
}

/** Darker tones of the three layers. */
const LINES = [0xa8863a, 0x35697c, 0x4c7040]

export function build(tier: Tier): StudySource {
  const { by, bodies, body, block } = workshop(tier)
  const [L, W, H] = [COUNT.length * CUBE, COUNT.width * CUBE, COUNT.height * CUBE]
  const [WALL, SPACE] = [0.0024, 0.0006]
  const [x, z] = [L / 2 + SPACE, W / 2 + SPACE]

  // The walls are a little higher than the cubes
  const box = body('box')
  const top = H + 0.0012
  box(block(2 * (x + WALL), WALL, 2 * (z + WALL), 0.0002).translate(0, -WALL / 2, 0), 'wood', COLORS.box)
  for (const side of [1, -1]) {
    box(
      block(2 * (x + WALL), top, WALL, 0.0002).translate(0, top / 2 + 0.0002, side * (z + WALL / 2)),
      'wood',
      COLORS.box,
    )
    box(
      block(WALL, top, 2 * z - 0.0004, 0.0002).translate(side * (x + WALL / 2), top / 2 + 0.0002, 0),
      'wood',
      COLORS.box,
    )
  }

  /** The middle of a cube. Row 0 is at the front, and column 0 at the left. */
  const place = (column: number, row: number, layer: number) =>
    [(column + 0.5) * CUBE - L / 2, (layer + 0.5) * CUBE + 0.0002, W / 2 - (row + 0.5) * CUBE] as const
  // The first row lies at the back, where it can be seen when the box is cut open
  const BACK = COUNT.width - 1
  const groupOf = (column: number, row: number, layer: number) =>
    layer === 1
      ? 'second-layer'
      : layer === 2
        ? 'third-layer'
        : row !== BACK
          ? 'first-layer'
          : column
            ? 'first-row'
            : 'first-cube'
  const add = Object.fromEntries(GROUPS.map(({ id }) => [id, body(id)]))
  for (let layer = 0; layer < COUNT.height; layer++)
    for (let row = 0; row < COUNT.width; row++)
      for (let column = 0; column < COUNT.length; column++) {
        const id = groupOf(column, row, layer)
        // On the low tier a wider gap takes the place of the round edges
        const size = CUBE - by(0.0016, 0.0005, 0.0005)
        add[id]!(
          (tier === 'low'
            ? new BoxGeometry(size, size, size)
            : block(size, size, size, by(0, 0.0014, 0.0016))
          ).translate(...place(column, row, layer)),
          'paint',
          COLORS[id],
        )
      }

  // On the low tier, thin dark lines show where one row ends and the next begins
  if (tier === 'low')
    for (const [layer, id] of ['first-layer', 'second-layer', 'third-layer'].entries())
      for (let row = 1; row < COUNT.width; row++)
        add[id]!(
          new BoxGeometry(L, 0.0004, 0.0013).translate(0, (layer + 1) * CUBE - 0.0004, W / 2 - row * CUBE),
          'paint',
          LINES[layer]!,
        )

  // --- Rulers along three edges, with a mark at each inch ---
  const FAR = 0.007
  const [flat, thin] = [0.011, 0.0016]
  const along = body('length')
  along(block(L, thin, flat, 0.0003).translate(0, -WALL + thin / 2, z + WALL + FAR), 'paint', COLORS.ruler)
  const across = body('width')
  across(block(flat, thin, W, 0.0003).translate(x + WALL + FAR, -WALL + thin / 2, 0), 'paint', COLORS.ruler)
  const up = body('height')
  up(
    block(thin, H, flat, 0.0003).translate(-x - WALL - 0.0012, H / 2, z + WALL - flat / 2),
    'paint',
    COLORS.ruler,
  )
  up(
    block(0.007, H, thin, 0.0003).translate(-x - WALL - 0.0045, H / 2, z + WALL + 0.001),
    'paint',
    COLORS.ruler,
  )
  up(
    block(0.0125, WALL + 0.0002, flat + 0.003, 0.0004).translate(
      -x - WALL - 0.004,
      -WALL / 2 - 0.0001,
      z + WALL - flat / 2,
    ),
    'wood',
    COLORS.box,
  )
  for (let i = 0; i <= COUNT.length; i++)
    along(
      block(0.0013, 0.0006, i % COUNT.length ? 0.006 : 0.0105, 0.0001).translate(
        Math.min(Math.max(i * CUBE - L / 2, -L / 2 + 0.0006), L / 2 - 0.0006),
        -WALL + thin,
        z + WALL + FAR - (i % COUNT.length ? 0.0022 : 0),
      ),
      'paint',
      COLORS.mark,
    )
  for (let i = 0; i <= COUNT.width; i++)
    across(
      block(i % COUNT.width ? 0.006 : 0.0105, 0.0006, 0.0013, 0.0001).translate(
        x + WALL + FAR - (i % COUNT.width ? 0.0022 : 0),
        -WALL + thin,
        Math.min(Math.max(i * CUBE - W / 2, -W / 2 + 0.0006), W / 2 - 0.0006),
      ),
      'paint',
      COLORS.mark,
    )
  for (let i = 0; i <= COUNT.height; i++)
    up(
      block(i % COUNT.height ? 0.004 : 0.0068, 0.0013, 0.0006, 0.0001).translate(
        -x - WALL - 0.0045 + (i % COUNT.height ? 0.0013 : 0),
        Math.min(Math.max(i * CUBE, 0.0006), H - 0.0006),
        z + WALL + 0.0019,
      ),
      'paint',
      COLORS.mark,
    )
  body('board')(
    block(L + 0.06, 0.006, W + 0.05, 0.002).translate(0, -WALL - 0.0032, 0.002),
    'wood',
    COLORS.board,
  )

  const pose = (phase: number): Record<string, Pose> =>
    Object.fromEntries(
      GROUPS.map((group, i) => {
        const share = Math.max(shareAt(group, phase), 1e-5)
        // Each group grows around the middle of the box, so that it stays inside the walls
        const middle = i < 3 ? 0 : (i - 2) * CUBE
        const drop = (1 - share) * (H - middle + 0.01)
        return [
          group.id,
          {
            position: new Vector3(0, middle * (1 - share) + drop, 0),
            scale: new Vector3(share, share, share),
          },
        ]
      }),
    )
  return { bodies, pose, frames: 100 }
}
