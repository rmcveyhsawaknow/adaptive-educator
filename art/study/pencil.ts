// A pencil, about 35 cm long, so that its parts are easy to see. It lies along the x axis, and the cut goes through its
// middle. How it is put together is in pencil-motion.ts.
import { ExtrudeGeometry, LatheGeometry, Shape, Vector2, Vector3, type BufferGeometry } from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import {
  bandAway,
  bandPlace,
  coneAt,
  leadAway,
  paintedAt,
  PENCIL,
  placeOf,
  pointedAt,
  topAway,
} from './pencil-motion.ts'

const { PI, cos, hypot, min, sin } = Math

const COLORS = {
  wood: 0xd9a66a,
  lead: 0x3a3d42,
  glue: 0xf4ecd2,
  paint: 0x2f7d5b,
  band: 0xc9a54a,
  eraser: 0xe58f8f,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, more: Partial<Body> = {}) => {
    const made: Body = { part, name: part, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number) =>
      void made.pieces.push({ geometry, surface, color })
  }
  const { radius: R, lead: LEAD, left: LEFT, right: RIGHT } = PENCIL
  const GAP = 0.0002
  /** Pushes a flat outline along the pencil. The outline is seen from the right end. */
  const pushed = (outline: Shape, from: number, to: number, steps: number) =>
    new ExtrudeGeometry(outline, {
      depth: to - from,
      steps,
      bevelEnabled: false,
      curveSegments: by(6, 12, 20),
    })
      .rotateY(PI / 2)
      .translate(from, 0, 0)
  const STEPS = by(18, 36, 60)

  // --- Two pieces of wood, each half of a six-sided stick with a groove ---
  /** Where the wood ends once the pencil has a point: the lead sticks out of it. */
  const BARE = placeOf(LEAD + GAP)
  const cutWood = (point: Vector3) => {
    const { slope } = PENCIL
    const x = point.x < slope ? point.x : slope + ((point.x - slope) / (RIGHT - slope)) * (BARE - slope)
    const r = hypot(point.y, point.z)
    const to = min(1, coneAt(x) / r)
    return new Vector3(x, point.y * to, point.z * to)
  }
  const half = (side: 1 | -1) => {
    const outline = new Shape()
    const h = side * R * cos(PI / 6)
    const flat = side * GAP
    outline.moveTo(R, flat)
    outline.lineTo(R / 2, h)
    outline.lineTo(-R / 2, h)
    outline.lineTo(-R, flat)
    const groove = by(8, 14, 24)
    for (let i = 0; i <= groove; i++) {
      const at = PI - (i / groove) * PI
      outline.lineTo((LEAD + GAP) * cos(at), side * (LEAD + GAP) * sin(at) + (i % groove ? 0 : flat))
    }
    return outline
  }
  body('lower-wood', { morphs: [cutWood] })(pushed(half(-1), LEFT, RIGHT, STEPS), 'wood', COLORS.wood)
  body('upper-wood', { morphs: [cutWood] })(pushed(half(1), LEFT, RIGHT, STEPS), 'wood', COLORS.wood)

  // --- The lead ---
  const around = by(16, 32, 56)
  /** Turns an outline of places along x and distances from the middle into a solid around the x axis. */
  const turned = (outline: readonly (readonly [number, number])[]) =>
    new LatheGeometry(
      [...outline, outline[0]!].map(([x, r]) => new Vector2(r, x)),
      around,
    ).rotateZ(-PI / 2)
  const cutLead = (point: Vector3) => {
    const r = hypot(point.y, point.z)
    const to = r ? min(1, coneAt(point.x) / r) : 1
    return new Vector3(point.x, point.y * to, point.z * to)
  }
  const TIP = placeOf(LEAD)
  body('lead', { morphs: [cutLead] })(
    turned([
      [LEFT + GAP, 0],
      [LEFT + GAP, LEAD],
      ...[0, 0.25, 0.5, 0.75].map((t) => [TIP + t * (RIGHT - TIP), LEAD] as const),
      [RIGHT - 0.0003, LEAD],
      [RIGHT - 0.0003, 0],
    ]),
    'cast',
    COLORS.lead,
  )

  // --- Paint: a thin coat around the wood. It starts at the left end, so that the pose can let it grow ---
  const COAT = 0.0006
  const coat = new Shape()
  const hole = new Shape()
  for (let i = 0; i < 6; i++) {
    const at = (i / 6) * 2 * PI
    const corner = (r: number) => [r * cos(at), r * sin(at)] as const
    if (i) {
      coat.lineTo(...corner(R + GAP + COAT))
      hole.lineTo(...corner(R + GAP))
    } else {
      coat.moveTo(...corner(R + GAP + COAT))
      hole.moveTo(...corner(R + GAP))
    }
  }
  // More corners on each side, so that the edge of the paint can follow the cone.
  const finer = (shape: Shape) => {
    const points = shape.getPoints().slice(0, 6)
    const more = by(4, 8, 14)
    return points.flatMap((a, i) =>
      Array.from({ length: more }, (_, k) => a.clone().lerp(points[(i + 1) % 6]!, k / more)),
    )
  }
  const coated = new Shape(finer(coat))
  coated.holes.push(new Shape(finer(hole).reverse()))
  const cutPaint = (point: Vector3) => {
    const place = placeOf(hypot(point.y, point.z) - COAT / 2 - GAP) - LEFT
    return new Vector3(min(point.x, place), point.y, point.z)
  }
  body('paint', { morphs: [cutPaint] })(pushed(coated, 0, RIGHT - LEFT - 0.0002, 1), 'paint', COLORS.paint)

  // --- The metal band and the eraser ---
  const IN = R + GAP + COAT + 0.0003
  const OUT = IN + 0.0011
  const ridges = [-0.1575, -0.1535, -0.1435, -0.1395].flatMap((x) => [
    [x - 0.0012, OUT] as const,
    [x, OUT + 0.0012] as const,
    [x + 0.0012, OUT] as const,
  ])
  body('band')(
    turned([[-0.164, IN], [-0.164, OUT], ...ridges, [-0.128, OUT], [-0.128, IN]]),
    'brass',
    COLORS.band,
  )
  const round = by(4, 8, 12)
  body('eraser')(
    turned([
      [-0.186, 0],
      ...Array.from({ length: round + 1 }, (_, i) => {
        const at = (i / round) * (PI / 2)
        return [-0.18 - 0.006 * cos(at), IN - 0.0063 + 0.006 * sin(at)] as const
      }),
      [LEFT - 0.0004, IN - 0.0003],
      [LEFT - 0.0004, 0],
    ]),
    'rubber',
    COLORS.eraser,
  )

  const pose = (phase: number): Record<string, Pose> => {
    const at = (x: number, y: number): Vector3 => new Vector3(x, y, 0)
    const morphs = [pointedAt(phase)]
    const painted = paintedAt(phase)
    return {
      'lower-wood': { morphs },
      'upper-wood': { morphs, position: at(0, topAway(phase) * 0.075) },
      lead: { morphs, position: at(0, leadAway(phase) * 0.036) },
      paint: {
        morphs,
        position: at(LEFT, 0),
        scale: painted < 0.001 ? new Vector3(1e-4, 1e-4, 1e-4) : new Vector3(painted, 1, 1),
      },
      band: { position: at(...bandPlace(bandAway(phase), 0.045, 0.07)) },
      eraser: { position: at(...bandPlace(bandAway(phase), 0.095, 0.01)) },
    }
  }
  return { bodies, pose, frames: 120 }
}
