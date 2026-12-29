// A bracket for a bearing, made in three ways: cut from a block, cast in sand, and printed layer by layer. The cut runs
// along the shaft through all three. Each solid that it crosses has a back and a front half with a face of its own, a
// little on each side of the cut, so that the section keeps the real colors. Sizes and times are in
// three-brackets-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Shape,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, turned, workshop } from './parts.ts'
import {
  BLOCK,
  BORE,
  CAST,
  CUT,
  cutterAt,
  CUTTING,
  FEEDER,
  FOOT,
  FRAMES,
  hasSupports,
  isCutting,
  isLeft,
  isMold,
  isPrinting,
  isRaw,
  isSideways,
  JUMPS,
  LAYER,
  layerAt,
  levelAt,
  PIECES,
  PLACE,
  PRINT,
  printedTo,
  stageAt,
  stageOf,
  WALLS,
  type PieceName,
} from './three-brackets-motion.ts'

const { cos, max, min, PI, sin } = Math
/** One millimeter of the part, in meters of the model */
const S = 0.0016
/** The back half ends at -0.4 mm of the model, and the front half starts at -0.3 mm. The cut lies between them. */
const EDGE = { back: 0.0004 / S, front: -0.0003 / S }
const COLORS = {
  steel: 0xc3cbd2,
  bright: 0xd3dbe0,
  chunk: 0x7d91a3,
  casting: 0x7f8791,
  spare: 0xc98a4b,
  sand: 0xc9a468,
  core: 0x9c7440,
  melt: 0xff8420,
  print: 0x98a3ae,
  support: 0x4d9ad6,
  plate: 0x3d4650,
  tool: 0xe3b341,
  chip: 0xb8c2ca,
  beam: 0xff5a4a,
}
type Line = readonly (readonly [number, number])[]
type Surface = Piece['surface']

export function build(tier: Tier): StudySource {
  const { by, bodies, body: plain } = workshop(tier)
  const body = (part: string, name = part, unshaded = true) => {
    const add = plain(part, name, unshaded)
    return (geometry: BufferGeometry, surface: Surface, color: number, more: Partial<Piece> = {}) =>
      add(geometry.scale(S, S, S), surface, color, more)
  }
  type Add = ReturnType<typeof body>
  const shapeOf = (line: Line) => new Shape(line.map(([x, y]) => new Vector2(x, y)))
  const SIDES = [
    [-1, EDGE.back],
    [1, EDGE.front],
  ] as const
  /** An outline in z and y for one half, given for z above 0, made thick along x from x1 to x2 */
  const across = (
    add: Add,
    line: Line,
    x1: number,
    x2: number,
    surface: Surface,
    color: number,
    at = 0,
  ) => {
    for (const [side, edge] of SIDES) {
      const half = shapeOf(line.map(([z, y]) => [max(z, edge), y] as const))
      add(
        new ExtrudeGeometry(half, { depth: x2 - x1, bevelEnabled: false })
          .rotateY((-side * PI) / 2)
          .translate(at + (side < 0 ? x1 : x2), 0, 0),
        surface,
        color,
      )
    }
  }
  /** An outline in x and y, made thick along z from the cut to `deep`, on both sides */
  const along = (
    add: Add,
    line: Line,
    deep: number,
    surface: Surface,
    color: number,
    at = 0,
    start = 0,
  ) => {
    for (const [side, edge] of SIDES) {
      const from = max(start, edge)
      add(
        new ExtrudeGeometry(shapeOf(line), { depth: deep - from, bevelEnabled: false }).translate(
          at,
          0,
          side < 0 ? -deep : from,
        ),
        surface,
        color,
      )
    }
  }
  const rect = (x1: number, y1: number, x2: number, y2: number): Line => [
    [x1, y1],
    [x2, y1],
    [x2, y2],
    [x1, y2],
  ]
  const ROUND = by(10, 18, 30)
  /** Half a circle around the hole, from the bottom to the top, or back down */
  const arc = (radius: number, down = false): Line =>
    Array.from({ length: ROUND + 1 }, (_, i) => {
      const a = (PI * (down ? ROUND - i : i)) / ROUND
      return [radius * sin(a), BORE.y - radius * cos(a)] as const
    })
  /** The foot with its two bolt holes, from y1 to y2 */
  const foot = (add: Add, at: number, y1: number, y2: number, surface: Surface, color: number) => {
    for (const [side, edge] of SIDES) {
      const plate = shapeOf(rect(-FOOT.wide / 2, edge, FOOT.wide / 2, FOOT.long / 2))
      plate.holes.push(new Path().absarc(0, FOOT.bolt, FOOT.boltRadius, 0, 2 * PI, true) as Path)
      add(
        new ExtrudeGeometry(plate, { depth: y2 - y1, bevelEnabled: false, curveSegments: by(8, 14, 22) })
          .rotateX((side * PI) / 2)
          .translate(at, side < 0 ? y1 : y2, 0),
        surface,
        color,
      )
    }
  }
  const W = FOOT.wide / 2

  // --- What they stand on ---
  const DOWN = -13
  const plates = body('plates')
  for (const x of [PLACE.cut, PLACE.print])
    along(plates, rect(-W - 9, DOWN, W + 9, -0.25), 59, 'paint', COLORS.plate, x)
  along(
    body('plates', 'cast-plate'),
    rect(-W - 9, DOWN, W + 9, -0.25),
    59,
    'paint',
    COLORS.plate,
    PLACE.cast,
  )

  // --- Cut from a block ---
  const cut = body('cut-bracket')
  foot(cut, PLACE.cut, 0, CUT.foot, 'dark-steel', COLORS.bright)
  across(
    cut,
    [
      [0, CUT.foot],
      [CUT.half, CUT.foot],
      ...arc(CUT.outer).filter(([, y]) => y >= BORE.y),
      ...arc(BORE.radius, true),
    ],
    -W,
    W,
    'dark-steel',
    COLORS.bright,
    PLACE.cut,
  )
  const chunk = (name: PieceName, line: Line, sides: readonly number[] = [-1, 1]) => {
    const add = body('block', name)
    for (const [side, edge] of SIDES)
      if (sides.includes(side))
        add(
          new ExtrudeGeometry(shapeOf(line.map(([z, y]) => [max(z, edge), y] as const)), {
            depth: 2 * W,
            bevelEnabled: false,
          })
            .rotateY((-side * PI) / 2)
            .translate(PLACE.cut + (side < 0 ? -W : W), 0, 0),
          'dark-steel',
          COLORS.chunk,
        )
  }
  const [near, far] = [CUT.half + 0.2, FOOT.long / 2]
  chunk('front-top', rect(near, 45, far, BLOCK.high), [1])
  chunk('front-low', rect(near, CUT.foot + 0.2, far, 44.8), [1])
  chunk('back-top', rect(near, 45, far, BLOCK.high), [-1])
  chunk('back-low', rect(near, CUT.foot + 0.2, far, 44.8), [-1])
  chunk('corners', [
    [0, BLOCK.high],
    ...arc(CUT.outer + 0.2, true).filter(([, y]) => y >= BORE.y),
    [CUT.half + 0.1, BLOCK.high],
  ])
  chunk('plug', arc(BORE.radius - 0.2))
  const cutter = body('cutter', 'cutter', false)
  cutter(new CylinderGeometry(6, 6, 46, by(8, 16, 24)).translate(0, 23, 0), 'machined', COLORS.steel)
  for (let i = 0; i < 4; i++)
    cutter(
      new BoxGeometry(1.6, 30, 3).translate(0, 15, 6).rotateY((i * PI) / 2 + 0.4),
      'paint',
      COLORS.tool,
    )
  cutter(new CylinderGeometry(12, 9, 16, by(10, 18, 28)).translate(0, 54, 0), 'paint', COLORS.plate)
  const chips = body('chips', 'chips', false)
  let seed = 5
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < by(38, 90, 150); i++) {
    const [a, r] = [chance() * 2 * PI, chance()]
    chips(
      new TorusGeometry(2 + chance() * 1.4, 0.55, by(3, 4, 5), by(5, 7, 9), 4.4)
        .rotateX(chance() * 6)
        .rotateY(chance() * 6)
        .translate(r * 11 * cos(a), 1.8 + (1 - r) * 13 * chance(), r * 30 * sin(a)),
      'machined',
      COLORS.chip,
    )
  }

  // --- Cast in sand ---
  const cast = body('cast-bracket')
  foot(cast, PLACE.cast, 0, CAST.foot, 'cast', COLORS.casting)
  const web: Line = [
    [-CAST.web - 5, CAST.foot],
    [CAST.web + 5, CAST.foot],
    [CAST.web + 1.5, CAST.foot + 1.5],
    [CAST.web, CAST.foot + 5],
    [CAST.web, 22],
    [CAST.web + 1.5, 25.5],
    [CAST.web + 5, 27],
    [-CAST.web - 5, 27],
    [-CAST.web - 1.5, 25.5],
    [-CAST.web, 22],
    [-CAST.web, CAST.foot + 5],
    [-CAST.web - 1.5, CAST.foot + 1.5],
  ]
  along(cast, web, 14, 'cast', COLORS.casting, PLACE.cast)
  along(cast, rect(-CAST.web, CAST.foot, CAST.web, 42), CAST.deep, 'cast', COLORS.casting, PLACE.cast, 14)
  const ring = (
    add: Add,
    outer: number,
    inner: number,
    x: number,
    surface: Surface,
    color: number,
    w = W,
  ) => across(add, [...arc(outer), ...arc(inner, true)], -w, w, surface, color, x)
  ring(cast, CAST.outer, BORE.radius, PLACE.cast, 'cast', COLORS.casting)
  const spare = body('spare-metal')
  ring(spare, BORE.radius - 0.1, CAST.raw, PLACE.cast, 'cast', COLORS.spare)
  along(spare, rect(-W, -CAST.spare, W, -0.1), FOOT.long / 2, 'cast', COLORS.spare, PLACE.cast)
  const feeder = body('feeder')
  across(
    feeder,
    [
      [0, BORE.y + CAST.outer - 1.2],
      [FEEDER.half, BORE.y + CAST.outer - 1.2],
      [FEEDER.half + 1.5, FEEDER.top - 6],
      [0, FEEDER.top - 6],
    ],
    -FEEDER.half,
    FEEDER.half,
    'cast',
    COLORS.casting,
    PLACE.cast,
  )
  // The hollow in the sand has the shape of the raw casting, with room for the ends of the core. The sand is built of
  // slices along z, and the hollow is as high in each slice as the round ring is there.
  const [low, high] = [BORE.y - CAST.outer, BORE.y + CAST.outer]
  const core = CAST.raw - 0.2
  const [wide, up] = [W + 16, FEEDER.top]
  const inner = W + 9.4
  const mold = body('mold')
  // The two sides are each in one piece, and a small cup of darker sand stands around the opening.
  const cup = FEEDER.half + 1.5
  for (const side of [-1, 1]) {
    const from = side < 0 ? -wide : inner
    along(mold, rect(from, DOWN, from + wide - inner, up), 52, 'bone', COLORS.sand, PLACE.cast)
    const at = side < 0 ? -cup - 3 : cup
    along(mold, rect(at, up, at + 3, up + 5), cup + 3, 'bone', COLORS.core, PLACE.cast)
  }
  along(mold, rect(-cup, up, cup, up + 5), cup + 3, 'bone', COLORS.core, PLACE.cast, cup)
  const chord = (radius: number, z: number) => Math.sqrt(max(0, radius * radius - z * z))
  const slices = tier === 'low' ? [0, 8, 14, 19, 24, 50, 52] : [0, 4, 8, 11, 14, 17, 20, 22, 24, 50, 52]
  slices.slice(1).forEach((to, i) => {
    const from = slices[i]!
    const middle = (from + to) / 2
    const [ring, hole] = [chord(CAST.outer, middle), chord(core + 0.3, middle)]
    const hollow: [number, number][] = []
    if (middle < 50) {
      hollow.push([W, -CAST.spare], [W, CAST.foot])
      if (middle < CAST.outer) {
        const neck = middle < CAST.deep ? CAST.web + 0.2 : 0.2
        hollow.push([neck, CAST.foot], [neck, BORE.y - ring], [W, BORE.y - ring])
        if (hole)
          hollow.push(
            [W, BORE.y - hole],
            [W + 9, BORE.y - hole],
            [W + 9, BORE.y + hole],
            [W, BORE.y + hole],
          )
        hollow.push([W, BORE.y + ring])
        if (middle < FEEDER.half + 1) hollow.push([FEEDER.half, BORE.y + ring], [FEEDER.half + 1.5, up])
      }
    }
    const isOpen = hollow.length > 0 && hollow.at(-1)![1] === up
    const left = hollow.map(([x, y]) => [-x, y] as const)
    const frame: Line = [
      [-inner, up],
      [-inner, DOWN],
      [inner, DOWN],
      [inner, up],
      ...(isOpen ? [...hollow.toReversed(), ...left] : []),
    ]
    for (const [side, edge] of SIDES) {
      const start = from || edge
      const sand = shapeOf(frame)
      if (hollow.length && !isOpen)
        sand.holes.push(new Path([...hollow, ...left.toReversed()].map(([x, y]) => new Vector2(x, y))))
      mold(
        new ExtrudeGeometry(sand, { depth: to - start, bevelEnabled: false }).translate(
          PLACE.cast,
          0,
          side < 0 ? -to : start,
        ),
        'bone',
        COLORS.sand,
      )
    }
  })
  for (const z of [-56, 56])
    mold(
      new BoxGeometry(2 * wide, up - DOWN, 8).translate(PLACE.cast, (up + DOWN) / 2, z),
      'bone',
      COLORS.sand,
    )
  across(body('core'), arc(core), -W - 8.7, W + 8.7, 'bone', COLORS.core, PLACE.cast)
  /** The metal fills the hollow from below: each piece grows from its own bottom. */
  const FILLS = [
    ['melt-foot', -CAST.spare, CAST.foot],
    ['melt-web', CAST.foot, low],
    ['melt-low', low, BORE.y],
    ['melt-high', BORE.y, high],
    ['melt-feeder', high, up - 2],
  ] as const
  const melt = (i: number) => body('melt', FILLS[i]![0])
  const block = (i: number, half: number, deep: number) =>
    along(
      melt(i),
      rect(-half + 0.2, 0, half - 0.2, FILLS[i]![2] - FILLS[i]![1]),
      deep,
      'spark',
      COLORS.melt,
    )
  block(0, W, 49.5)
  block(1, CAST.web, CAST.deep - 0.2)
  for (const i of [2, 3]) {
    const isLower = i === 2
    const inHalf = ([, y]: readonly [number, number]) => (isLower ? y <= BORE.y + 0.01 : y >= BORE.y - 0.01)
    const line = [...arc(CAST.outer - 0.3).filter(inHalf), ...arc(CAST.raw, true).filter(inHalf)]
    across(
      melt(i),
      line.map(([z, y]) => [z, y - FILLS[i]![1]] as const),
      -W + 0.2,
      W - 0.2,
      'spark',
      COLORS.melt,
    )
  }
  block(4, FEEDER.half, 7)

  // --- Printed ---
  const stages = Array.from({ length: PRINT.stages }, (_, i) => body('printed-bracket', `print-${i}`))
  for (let i = 0; i < PRINT.layers; i++) {
    const add = stages[stageOf(i)]!
    // A hair of space between two layers makes them visible.
    const [y1, y2] = [i * LAYER, (i + 1) * LAYER - 0.35]
    if (i === 1)
      for (const x of WALLS)
        along(
          add,
          rect(x - 2, y1 - 0.35, x + 2, y2 + 0.35),
          FOOT.long / 2,
          'dark-steel',
          COLORS.print,
          PLACE.print,
        )
    else if (i < PRINT.foot) foot(add, PLACE.print, y1, y2, 'dark-steel', COLORS.print)
    else
      for (const [z1, z2, x1, x2] of layerAt(i))
        along(add, rect(x1, y1 - 0.35, x2, y2), z2, 'dark-steel', COLORS.print, PLACE.print, z1)
  }
  // The supports grow with the part, in pieces that end where a stage of the print ends.
  const inside = BORE.radius - 0.4
  const tops = Array.from({ length: PRINT.stages }, (_, stage) => {
    let layer = 0
    while (layer < PRINT.layers && stageOf(layer) <= stage) layer++
    return layer * LAYER
  })
  const supports = tops.flatMap((top, stage) => {
    const from = max(BORE.y - inside, tops[stage - 1] ?? 0)
    const to = min(BORE.y + inside, top)
    if (to <= from) return []
    const add = body('supports', `supports-${stage}`)
    const steps = by(3, 5, 8)
    const edge = Array.from({ length: steps + 1 }, (_, i) => {
      const y = from + ((to - from) * i) / steps
      return [min(BORE.radius * 0.71, Math.sqrt(max(0, inside ** 2 - (y - BORE.y) ** 2))), y] as const
    })
    for (const x of [-15, -9, -3, 3, 9, 15])
      across(add, [[0, from], ...edge, [0, to]], x - 0.6, x + 0.6, 'paint', COLORS.support, PLACE.print)
    return [{ name: `supports-${stage}`, stage }]
  })
  const beam = body('laser')
  beam(new CylinderGeometry(0.7, 0.7, 60, 8).translate(0, 30, 0), 'spark', COLORS.beam)
  beam(new ConeGeometry(2.6, 3.4, 10).rotateX(PI).translate(0, 1.7, 0), 'spark', COLORS.beam)

  // --- The holes after their last cut: bright and true ---
  const [bright, bright2] = [body('finished-holes'), body('finished-holes', 'printed-hole')]
  ring(bright, BORE.radius + 0.3, BORE.radius - 0.4, PLACE.cast, 'machined', COLORS.steel, W + 0.3)
  ring(bright2, BORE.radius + 0.9, BORE.radius - 0.4, PLACE.print, 'machined', COLORS.steel, W + 0.3)

  const at = (x: number, y: number, z: number): Pose => ({
    position: new Vector3(x, y, z).multiplyScalar(S),
  })
  const when = (shown: boolean, pose: Pose = {}): Pose => (shown ? pose : { ...pose, ...HIDDEN })
  const pose = (phase: number): Record<string, Pose> => {
    const [x, y, z] = cutterAt(phase)
    const poses: Record<string, Pose> = {
      'cut-bracket': {},
      cutter: when(isCutting(phase), {
        ...at(PLACE.cut + x, y, z),
        rotation: (isSideways(phase) ? turned('z', PI / 2) : turned('z', 0)).multiply(
          turned('y', phase * 2 * PI * 30),
        ),
      }),
      chips: (() => {
        const done = isCutting(phase)
          ? min(1, max(0.15, (phase - CUTTING[0]) / (CUTTING[1] - CUTTING[0])))
          : 1
        const size = Math.cbrt(done)
        return { ...at(PLACE.cut - 46, DOWN, 0), scale: new Vector3(size, size, size) }
      })(),
      'cast-plate': when(!isMold(phase)),
      'cast-bracket': when(!isMold(phase), at(0, isRaw(phase) ? CAST.spare : 0, 0)),
      'spare-metal': when(isRaw(phase), at(0, CAST.spare, 0)),
      feeder: when(isRaw(phase), at(0, CAST.spare, 0)),
      mold: when(isMold(phase)),
      core: when(isMold(phase)),
      'finished-holes': when(!isMold(phase) && !isRaw(phase)),
      'printed-hole': when(!hasSupports(phase)),
      laser: when(
        isPrinting(phase),
        at(
          PLACE.print + 14 * sin(phase * 2 * PI * 25),
          printedTo(phase),
          -9 + 5 * sin(phase * 2 * PI * 60),
        ),
      ),
    }
    for (const name of Object.keys(PIECES) as PieceName[]) poses[name] = when(isLeft(name, phase))
    const level = levelAt(phase)
    for (const [name, y1, y2] of FILLS) {
      const full = min(1, (level - max(0, y1)) / (y2 - y1))
      poses[name] = when(isMold(phase) && full > 0.01, {
        ...at(PLACE.cast, y1, 0),
        scale: new Vector3(1, max(1e-3, full), 1),
      })
    }
    for (const { name, stage } of supports) poses[name] = when(hasSupports(phase) && stage < stageAt(phase))
    for (let i = 0; i < PRINT.stages; i++) poses[`print-${i}`] = when(i < stageAt(phase))
    return poses
  }
  return { bodies: bodies as Body[], pose, frames: FRAMES, jumps: JUMPS }
}
