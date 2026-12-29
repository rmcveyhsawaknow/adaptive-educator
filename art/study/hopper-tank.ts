// A water tank with a cone at the bottom, a straight wall and a round top. How the water moves is in
// hopper-tank-motion.ts.
import { BufferAttribute, BufferGeometry, Shape, TorusGeometry, Vector3 } from 'three'
import { numberBars } from './digits.ts'
import { levelAt, openAt, radiusAt, runsIn, SCALE, TANK } from './hopper-tank-motion.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, turned, workshop, type Point } from './parts.ts'

const { PI, cos, sin } = Math
const COLORS = {
  base: 0x8b9095,
  steel: 0xb9c2c9,
  cone: 0xa7b4bf,
  dome: 0xcbd2d7,
  dark: 0x4a5056,
  water: 0x3f97d8,
  surface: 0xf2b22e,
  board: 0xf1ede2,
  ink: 0x23272b,
  tap: 0xc4472f,
}

const R = TANK.r * SCALE
const THICK = 0.002
/** The tip of the cone, the top of the cone and the top of the wall. */
const TIP = 0.056
const JOINT = TIP + TANK.cone * SCALE
const TOP = JOINT + TANK.wall * SCALE
const GAUGE = R + 0.026

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, lathe, bar, block } = workshop(tier)
  const round = by(28, 64, 112)
  /** The back and the front half of a disk, 1 high, with a small gap at the cut. */
  const halves = (outer: number) =>
    [0, PI].map((turn) => {
      const shape = new Shape()
      shape.moveTo(outer, 0)
      shape.lineTo(outer, 0)
      shape.absarc(0, 0, outer, 0, PI, false)
      shape.closePath()
      return extruded(shape, 1, 0, round / 2)
        .rotateX(-PI / 2)
        .translate(0, 0.5, -0.0002)
        .rotateY(turn)
    })

  /** Leaves out the level faces at one height, so that no disk shows inside the water. */
  const without = (solid: BufferGeometry, y: number) => {
    const flat = solid.index ? solid.toNonIndexed() : solid
    const from = flat.getAttribute('position')
    const kept: number[] = []
    for (let i = 0; i < from.count; i += 3)
      if (![0, 1, 2].every((k) => Math.abs(from.getY(i + k) - y) < 1e-6))
        for (let k = 0; k < 3; k++) kept.push(from.getX(i + k), from.getY(i + k), from.getZ(i + k))
    const out = new BufferGeometry()
    out.setAttribute('position', new BufferAttribute(new Float32Array(kept), 3))
    out.computeVertexNormals()
    return out
  }
  /** The two halves of a cone, 1 high, with the point down. */
  const points = (outer: number) =>
    halves(outer).map((half) => {
      const cone = without(half, 0)
      const at = cone.getAttribute('position')
      for (let i = 0; i < at.count; i++)
        at.setXYZ(i, at.getX(i) * at.getY(i), at.getY(i), at.getZ(i) * at.getY(i))
      cone.computeVertexNormals()
      return without(cone, 1)
    })

  body('base')(block(0.25, 0.01, 0.17, 0.002).translate(0.012, 0.005, 0), 'ceramic', COLORS.base)

  // --- The shell: cone, wall and dome, each a closed solid that the cut opens ---
  const side = THICK * 1.2
  const [hole, low] = [0.0036, TIP + (0.0036 / R) * (JOINT - TIP)]
  body('cone', 'cone', true)(
    lathe(
      [
        [hole, low],
        [hole + side, low],
        [R + side, JOINT - 0.0002],
        [R, JOINT - 0.0002],
        [hole, low],
      ],
      round,
    ),
    'machined',
    COLORS.cone,
  )
  body('wall', 'wall', true)(
    lathe(
      [
        [R, JOINT + 0.0002],
        [R + THICK, JOINT + 0.0002],
        [R + THICK, TOP - 0.0002],
        [R, TOP - 0.0002],
        [R, JOINT + 0.0002],
      ],
      round,
    ),
    'machined',
    COLORS.steel,
  )
  const arc = by(10, 24, 40)
  const quarter = (radius: number, from: number, to: number) =>
    Array.from({ length: arc + 1 }, (_, i) => {
      const a = from + ((to - from) * i) / arc
      return [radius * cos(a), TOP + 0.0002 + radius * sin(a)] as const
    })
  const brim = 1.33
  const dome = body('dome', 'dome', true)
  dome(
    lathe([...quarter(R + THICK, 0, brim), ...quarter(R, brim, 0), [R + THICK, TOP + 0.0002]], round),
    'machined',
    COLORS.dome,
  )
  const lid = TOP + (R + THICK) * sin(brim) + 0.0004
  body('hatch')(
    lathe(
      [
        [0, lid],
        [0.0175, lid],
        [0.0175, lid + 0.0035],
        [0.0045, lid + 0.0035],
        [0.0045, lid + 0.0085],
        [0, lid + 0.0085],
      ],
      by(18, 40, 64),
    ),
    'dark-steel',
    COLORS.dark,
  )

  // --- Legs. The ones in front go away with the cut ---
  const stand = body('stand')
  const ring = R + THICK + 0.0032
  stand(
    new TorusGeometry(ring, 0.0024, by(5, 8, 12), round).rotateX(PI / 2).translate(0, JOINT + 0.004, 0),
    'dark-steel',
    COLORS.dark,
  )
  for (const turn of [0.25, 0.75, 1.25, 1.75].map((t) => t * PI)) {
    const [c, s] = [cos(turn), sin(turn)]
    stand(
      bar([c * ring, JOINT + 0.004, s * ring], [c * (ring + 0.006), 0.0102, s * (ring + 0.006)], 0.0028),
      'dark-steel',
      COLORS.dark,
    )
    stand(
      bar(
        [c * (ring + 0.006), 0.0101, s * (ring + 0.006)],
        [c * (ring + 0.006), 0.0125, s * (ring + 0.006)],
        0.0062,
      ),
      'dark-steel',
      COLORS.dark,
    )
  }

  // --- Pipes ---
  const inlet = body('inlet')
  const inAt = TOP + 0.03
  const back = -0.006
  inlet(bar([-0.098, inAt, back], [0, inAt, back], 0.0044), 'machined', COLORS.steel)
  inlet(bar([0, inAt + 0.0044, back], [0, inAt - 0.0125, back], 0.0046), 'machined', COLORS.steel)
  inlet(bar([-0.1, inAt, back], [-0.096, inAt, back], 0.0075), 'machined', COLORS.steel)
  const over = body('overflow')
  const overAt = TOP + 0.0052
  over(
    bar([-0.0545, overAt, back - 0.012], [-0.078, overAt, back - 0.012], 0.0042),
    'machined',
    COLORS.steel,
  )
  over(
    bar([-0.078, overAt + 0.0042, back - 0.012], [-0.078, 0.02, back - 0.012], 0.0042),
    'machined',
    COLORS.steel,
  )
  const outlet = body('outlet')
  outlet(bar([0, low - 0.0003, 0], [0, 0.019, 0], hole + 0.0012), 'machined', COLORS.steel)
  outlet(bar([0, 0.034, 0], [0, 0.026, 0], 0.0078), 'dark-steel', COLORS.dark)
  const spindle: Point = [0, 0.03, 0.0125]
  outlet(bar([0, 0.03, 0.006], spindle, 0.002), 'machined', COLORS.steel)
  body('outlet', 'lever')(block(0.024, 0.0045, 0.0026, 0.001).translate(0.0075, 0, 0), 'paint', COLORS.tap)

  // --- The glass tube beside the tank. The water in it stands as high as in the tank ---
  const gauge = body('gauge')
  const under = 0.044
  gauge(bar([0.003, under, 0], [GAUGE + 0.0036, under, 0], 0.0026), 'machined', COLORS.steel)
  gauge(bar([GAUGE, under - 0.0036, 0], [GAUGE, TIP - 0.0005, 0], 0.0046), 'machined', COLORS.steel)
  gauge(bar([GAUGE, TOP + 0.008, 0], [GAUGE, TOP + 0.012, 0], 0.0046), 'machined', COLORS.steel)
  gauge(bar([GAUGE, TIP - 0.0005, 0], [GAUGE, TOP + 0.008, 0], 0.0038), 'glass', 0xe6f3f7)
  const gaugeWater = body('gauge', 'gauge-water', true)
  gaugeWater(bar([0, 0, 0], [0, 1, 0], 0.0031), 'paint', COLORS.water)

  const marks = body('marks')
  const board = -0.0075
  marks(
    block(0.034, TOP - TIP + 0.012, 0.003, 0.001).translate(GAUGE + 0.008, (TOP + TIP) / 2, board),
    'paint',
    COLORS.board,
  )
  for (const y of [JOINT + 0.02, TOP - 0.02])
    marks(
      bar([R - 0.002, y, -0.022], [GAUGE + 0.004, y, board - 0.0012], 0.0018),
      'dark-steel',
      COLORS.dark,
    )
  for (let half = 0; half <= 7; half++) {
    const whole = half % 2 === 0
    const y = TIP + (half * SCALE) / 2
    marks(
      block(whole ? 0.011 : 0.007, 0.0011, 0.001, 0.0002).translate(
        GAUGE + 0.0045 + (whole ? 0.0055 : 0.0035),
        y,
        board + 0.0018,
      ),
      'paint',
      COLORS.ink,
    )
    if (whole)
      for (const stroke of numberBars(tier, String(half / 2), {
        x: GAUGE + 0.0172,
        y,
        z: board + 0.002,
        tall: 0.0095,
        thick: 0.0016,
      }))
        marks(stroke, 'paint', COLORS.ink)
  }

  // --- The water: one body for the cone and one for the straight part ---
  const height = JOINT - TIP
  const pointed = body('water', 'cone-water', true)
  for (const half of points(R - 0.0004)) pointed(half.scale(1, height, 1), 'glass', COLORS.water)
  const straight = body('water', 'wall-water', true)
  for (const half of halves(R - 0.0004)) straight(without(half, 0), 'glass', COLORS.water)
  const surface = body('surface', 'surface', true)
  for (const half of halves(1)) surface(half, 'paint', COLORS.surface)
  const stream = body('stream', 'stream', true)
  stream(bar([0, 0, 0], [0, 1, 0], 0.0022), 'glass', COLORS.water)

  const at = (...p: Point) => new Vector3(...p)
  const pose = (phase: number): Record<string, Pose> => {
    const level = levelAt(phase)
    const y = TIP + level * SCALE
    const share = Math.min(level / TANK.cone, 1)
    const above = (level - TANK.cone) * SCALE
    const wide = radiusAt(level) * SCALE - 0.0006
    const nozzle = inAt - 0.0124
    const dry = level < 0.02
    return {
      'cone-water': dry ? HIDDEN : { position: at(0, TIP, 0), scale: at(share, share, share) },
      'wall-water':
        above < 0.0003 ? HIDDEN : { position: at(0, JOINT - 0.0001, 0), scale: at(1, above, 1) },
      surface: dry || wide < 0.001 ? HIDDEN : { position: at(0, y, 0), scale: at(wide, 0.0008, wide) },
      stream: runsIn(phase)
        ? { position: at(0, y + 0.0008, back), scale: at(1, nozzle - y - 0.0008, 1) }
        : HIDDEN,
      'gauge-water': dry
        ? HIDDEN
        : { position: at(GAUGE, TIP - 0.0004, 0), scale: at(1, level * SCALE + 0.0004, 1) },
      lever: { position: at(...spindle), rotation: turned('z', (openAt(phase) * PI) / 2) },
    }
  }
  return { bodies, pose, frames: 400, jumps: [] }
}
