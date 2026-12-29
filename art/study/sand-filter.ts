// A slow sand filter as a small model. The layers are built in two halves, one before and one behind the
// cut, so that each layer keeps its own color at the cut. How it moves is in sand-filter-motion.ts.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Shape, SphereGeometry, Vector2, Vector3 } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, workshop, type Point } from './parts.ts'
import {
  basinAt,
  flowAt,
  FLOOR,
  GRAVEL,
  inflowAt,
  layerAt,
  leftAt,
  OUTLET,
  rowAt,
  ROWS,
  SAND,
  scraperAt,
  speckAt,
  SPECKS,
  TANK,
  waterAt,
} from './sand-filter-motion.ts'
import { dice } from './shapes.ts'

const { PI } = Math

const COLORS = {
  wood: 0x9a6b3c,
  tank: 0xb9b6ad,
  water: 0x4f9fd0,
  layer: 0x5f6b2a,
  sand: 0xe0bd7a,
  grain: 0xc79f58,
  stones: [0xa9aaa6, 0xc9c2b4, 0x85888a],
  pipe: 0x39566b,
  hole: 0x14202a,
  valve: 0xc8372d,
  clean: 0x49b4ec,
  drop: 0x1f7fd6,
  dirt: 0x8f5524,
  blade: 0x9aa2a9,
  glass: 0xe6f3f7,
}
const [WALL, GAP, APART] = [0.008, 0.0002, 0.0003]
const BASIN = { x: 0.146, r: 0.025, low: 0.013, high: 0.078 } as const
const IN = { x: -0.103, z: -0.034, y: 0.21 } as const

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, lathe, bar, tube, block } = workshop(tier)
  const { left, right, deep, top } = TANK
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  /** The two halves of a layer, with the cut between them. */
  const halves = [
    [-deep, -GAP],
    [GAP, deep],
  ] as const

  // --- Base and tank ---
  const base = body('base')
  base(block(0.352, 0.0095, 0.19, 0.002).translate(0.012, 0.00475, 0), 'wood', COLORS.wood)
  const tank = body('tank')
  const [outer, floor] = [WALL + APART, FLOOR - APART]
  tank(
    extruded(
      new Shape(
        (
          [
            [left - outer, 0.01],
            [right + outer, 0.01],
            [right + outer, top],
            [right + APART, top],
            [right + APART, floor],
            [left - APART, floor],
            [left - APART, top],
            [left - outer, top],
          ] as const
        ).map(([x, y]) => new Vector2(x, y)),
      ),
      2 * (deep + WALL),
    ),
    'ceramic',
    COLORS.tank,
  )
  for (const z of [-deep - WALL, deep + APART])
    tank(box(left, right, FLOOR, top, z, z + WALL - APART), 'ceramic', COLORS.tank)

  // --- Sand and gravel ---
  const pick = dice(7)
  const [sand, gravel] = [body('sand'), body('gravel')]
  for (const [from, to] of halves) {
    sand(box(left, right, GRAVEL, SAND, from, to < 0 ? -0.0008 : to), 'cast', COLORS.sand)
    gravel(box(left, right, FLOOR, GRAVEL - APART, from, to < 0 ? -0.0024 : to), 'cast', 0x8b8d8c)
  }
  // Grains and pebbles show at the cut. They stay behind the cut, or it would open them
  const grains = by(60, 260, 620)
  for (let i = 0; i < grains; i++) {
    const [x, y] = [
      left + 0.003 + pick() * (right - left - 0.006),
      GRAVEL + 0.002 + pick() * (SAND - GRAVEL - 0.004),
    ]
    sand(
      new SphereGeometry(0.0007 + pick() * 0.0006, 5, 3).scale(1, 1, 0.4).translate(x, y, -0.0008),
      'cast',
      COLORS.grain,
    )
  }
  // Without baked shading, which would make stones that lie so close together nearly black
  const pebbles = body('gravel', 'pebbles', true)
  const across = by(14, 20, 26)
  const pebble = (right - left) / across
  const rows = by(3, 4, 5)
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < across; i++) {
      const [x, y] = [
        Math.min(
          Math.max(left + (i + 0.5 + (row % 2 ? 0.2 : -0.2)) * pebble, left + pebble * 0.6),
          right - pebble * 0.6,
        ),
        FLOOR + ((row + 0.5) / rows) * (GRAVEL - FLOOR - 0.001),
      ]
      pebbles(
        new SphereGeometry(pebble * 0.6, by(6, 9, 14), by(4, 6, 9))
          .scale(0.82 + pick() * 0.12, 0.72 + pick() * 0.15, 0.3)
          .rotateZ(pick() * 0.8 - 0.4)
          .translate(x, y, -0.0024),
        'cast',
        COLORS.stones[Math.floor(pick() * 3)]!,
      )
    }

  // --- Living layer. Its 0 is at the right wall, on the sand ---
  const layer = body('layer')
  for (const [from, to] of halves) layer(box(left - right, 0, 0.04, 1, from, to), 'leaf', COLORS.layer)

  // --- Water above the sand ---
  const water = body('water', 'water', true)
  for (const [from, to] of halves)
    water(
      box(left + GAP, right - GAP, 0, 1, from + (from < 0 ? GAP : 0), to - (to > 0 ? GAP : 0)),
      'glass',
      COLORS.water,
    )
  const inlet = body('inlet')
  inlet(
    tube(
      smoothPath([
        [-0.156, IN.y + 0.03, IN.z],
        [-0.125, IN.y + 0.03, IN.z],
        [IN.x - 0.005, IN.y + 0.028, IN.z],
        [IN.x, IN.y + 0.018, IN.z],
        [IN.x, IN.y, IN.z],
      ]),
      0.0075,
      by(14, 30, 50),
      by(9, 16, 24),
    ),
    'paint',
    COLORS.pipe,
  )
  body('inlet', 'pours', true)(
    new CylinderGeometry(0.005, 0.0055, 1, by(8, 14, 20)).translate(0, -0.5, 0),
    'glass',
    COLORS.water,
  )

  // --- Pipe with holes in the gravel, and the way out ---
  const drain = body('drain')
  const deepest = FLOOR + 0.0085
  drain(bar([left + 0.006, deepest, 0], [right - 0.0005, deepest, 0], 0.0058), 'paint', COLORS.pipe)
  for (let i = 0; i < 9; i++)
    for (const turn of [0.35, 1.15]) {
      const x = left + 0.018 + i * 0.0205
      const [y, z] = [Math.sin(turn) * 0.0057, Math.cos(turn) * 0.0057]
      drain(
        new CylinderGeometry(0.0016, 0.0016, 0.0008, by(6, 10, 16))
          .rotateX(PI / 2 - turn)
          .translate(x, deepest + y, z),
        'rubber',
        COLORS.hole,
      )
    }
  const outlet = body('outlet')
  const [riser, spout] = [0.104, BASIN.x - 0.008]
  outlet(
    tube(
      smoothPath([
        [right + 0.0005, deepest, 0],
        [riser - 0.006, deepest, 0],
        [riser, deepest + 0.006, 0],
        [riser, OUTLET - 0.012, 0],
        [riser + 0.006, OUTLET, 0],
        [spout - 0.006, OUTLET, 0],
        [spout, OUTLET - 0.006, 0],
        [spout, OUTLET - 0.016, 0],
      ]),
      0.0058,
      by(24, 60, 100),
      by(9, 16, 24),
    ),
    'paint',
    COLORS.pipe,
  )
  // A clear basin with clean water
  const { x: bx, r, low, high } = BASIN
  body('basin')(
    lathe(
      [
        [0, 0.0102],
        [r, 0.0102],
        [r, high],
        [r - 0.0015, high],
        [r - 0.0015, low - 0.0004],
        [0, low - 0.0004],
      ],
      by(18, 40, 64),
    ).translate(bx, 0, 0),
    'glass',
    COLORS.glass,
  )
  body('clean', 'pool', true)(
    new CylinderGeometry(r - 0.0019, r - 0.0019, 1, by(18, 40, 64)).translate(0, 0.5, 0),
    'glass',
    COLORS.clean,
  )
  body('clean', 'stream', true)(
    new CylinderGeometry(0.0042, 0.0034, 1, by(8, 14, 20)).translate(0, -0.5, 0),
    'glass',
    COLORS.clean,
  )

  // --- Scraper ---
  const scraper = body('scraper')
  for (const [from, to] of halves)
    scraper(box(-0.0015, 0.0015, 0, 0.022, from * 0.94, to * 0.94), 'machined', COLORS.blade)
  scraper(bar([0, 0.02, -0.03], [-0.034, 0.135, -0.03], 0.003), 'wood', COLORS.wood)

  // --- Drops in the sand, and specks of dirt ---
  for (let i = 0; i < ROWS; i++) {
    const drops = body('drops', `row-${i}`, true)
    for (let n = 0; n < 7; n++) {
      const x = left + 0.018 + n * 0.0262 + (i % 2) * 0.0105
      drops(
        new SphereGeometry(0.0025, by(7, 12, 18), by(5, 8, 12)).translate(x, 0, 0.0014),
        'paint',
        COLORS.drop,
      )
      drops(
        new ConeGeometry(0.0021, 0.005, by(7, 12, 18), 1, true).translate(x, 0.0034, 0.0014),
        'paint',
        COLORS.drop,
      )
    }
  }
  for (let i = 0; i < SPECKS; i++) {
    const specks = body('dirt', `specks-${i}`, true)
    for (let n = 0; n < 5; n++)
      specks(
        new SphereGeometry(0.0011 + pick() * 0.0009, by(5, 7, 10), by(4, 5, 8)).translate(
          (pick() - 0.5) * 0.013,
          pick() * 0.0016,
          [-0.01, -0.022, -0.034, -0.048, -0.064][n]! + pick() * 0.007,
        ),
        'cast',
        COLORS.dirt,
      )
  }

  const at = (...p: Point) => new Vector3(...p)
  const pose = (phase: number): Record<string, Pose> => {
    const high = waterAt(phase)
    const thick = Math.max(layerAt(phase), 1e-5)
    const flow = flowAt(phase)
    const pours = inflowAt(phase)
    const pool = basinAt(phase)
    const { x, shown } = scraperAt(phase)
    const made: Record<string, Pose> = {
      layer: thick < 0.0002 ? HIDDEN : { position: at(right, SAND, 0), scale: at(leftAt(phase), thick, 1) },
      water: high < 0.0005 ? HIDDEN : { position: at(0, SAND + thick, 0), scale: at(1, high - thick, 1) },
      pours:
        pours < 0.02
          ? HIDDEN
          : {
              position: at(IN.x, IN.y, IN.z),
              scale: at(pours, IN.y - SAND - Math.max(high, thick) + 0.001, pours),
            },
      pool: { position: at(bx, low, 0), scale: at(1, pool, 1) },
      stream:
        flow < 0.02
          ? HIDDEN
          : {
              position: at(spout, OUTLET - 0.015, 0),
              scale: at(0.25 + 0.75 * flow, OUTLET - 0.015 - low - pool + 0.001, 0.25 + 0.75 * flow),
            },
      scraper:
        shown < 0.02 ? HIDDEN : { position: at(x, SAND + 0.0004, 0), scale: at(shown, shown, shown) },
    }
    for (let i = 0; i < ROWS; i++) {
      const row = rowAt(i, phase)
      made[`row-${i}`] = row.shown < 0.02 ? HIDDEN : { position: at(0, row.y, 0) }
    }
    for (let i = 0; i < SPECKS; i++) {
      const speck = speckAt(i, phase)
      made[`specks-${i}`] = speck.shown < 0.02 ? HIDDEN : { position: at(speck.x, speck.y, 0) }
    }
    return made
  }
  return { bodies, pose, frames: 320 }
}
