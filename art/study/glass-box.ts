// A wooden block that hangs in a glass box. The box has three sides: the front one, the top and the right one. A view of
// the block is drawn on each of them. Then the box opens flat, and the three views lie as on a sheet of paper. When
// what happens is in glass-box-motion.ts.
import {
  BoxGeometry,
  CylinderGeometry,
  Path,
  PlaneGeometry,
  Quaternion,
  Shape,
  ShapeGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  aside,
  BLOCK,
  DASHED,
  DRAWN,
  SIDES,
  dashes,
  drawing,
  opened,
  sight,
  type Side,
} from './glass-box-motion.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'

const { PI } = Math
const COLORS = {
  wood: 0xd3a368,
  hole: 0x8a5c30,
  glass: 0xdcebf2,
  edge: 0x7f8d96,
  ink: 0x1a2433,
  sight: 0xe88a1a,
}
/** One square of the drawing, in meters. */
const U = 0.021
/** Half of the block and half of the box, along x, y and z. */
const HALF = new Vector3(BLOCK.wide / 2, BLOCK.high / 2, BLOCK.deep / 2).multiplyScalar(U)
const BOX = HALF.clone().addScalar(1.5 * U)

/** Turns a drawing that faces the learner so that it lies on its side of the box. */
const FACING: Record<Side, (geometry: BufferGeometry) => BufferGeometry> = {
  front: (geometry) => geometry.translate(0, 0, BOX.z),
  top: (geometry) => geometry.rotateX(-PI / 2).translate(0, BOX.y, 0),
  side: (geometry) => geometry.rotateY(PI / 2).translate(BOX.x, 0, 0),
}
/** Half the width and height of each side and of its drawing. */
const SIZE: Record<Side, { pane: [number, number]; view: [number, number] }> = {
  front: { pane: [BOX.x, BOX.y], view: [HALF.x, HALF.y] },
  top: { pane: [BOX.x, BOX.z], view: [HALF.x, HALF.z] },
  side: { pane: [BOX.z, BOX.y], view: [HALF.z, HALF.y] },
}
const OUT: Record<Side, Vector3> = {
  front: new Vector3(0, 0, 1),
  top: new Vector3(0, 1, 0),
  side: new Vector3(1, 0, 0),
}
/** The edge that the top and the right side turn around. Both share it with the front. */
const HINGE = { top: new Vector3(0, BOX.y, BOX.z), side: new Vector3(BOX.x, 0, BOX.z) }

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name: string, unshaded = false) => {
    const made: Body = { part, name, pieces: [], unshaded }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number) =>
      void made.pieces.push({ geometry, surface, color })
  }

  // --- Block: the high part and the low part with its hole ---
  const wood = body('block', 'block')
  const left = -HALF.x
  const hole = { x: left + BLOCK.hole.x * U, r: BLOCK.hole.radius * U }
  const step = left + BLOCK.tall * U
  const low = -HALF.y + BLOCK.step * U
  const round = by(24, 48, 80)
  // One closed skin, with no wall where the two parts meet. Such a wall would show as a line that is no edge
  const flatShape = (corners: readonly (readonly [number, number])[], open = false) => {
    const shape = new Shape(corners.map(([x, y]) => new Vector2(x, y)))
    if (open) shape.holes.push(new Path().absarc(hole.x, 0, hole.r, 0, 2 * PI, true))
    return new ShapeGeometry(shape, round / 2)
  }
  const front = [
    [left, -HALF.y],
    [HALF.x, -HALF.y],
    [HALF.x, low],
    [step, low],
    [step, HALF.y],
    [left, HALF.y],
  ] as const
  const plate = (x0: number, x1: number, open = false) =>
    flatShape(
      [
        [x0, -HALF.z],
        [x1, -HALF.z],
        [x1, HALF.z],
        [x0, HALF.z],
      ],
      open,
    )
  const upright = (y0: number, y1: number) =>
    new PlaneGeometry(2 * HALF.z, y1 - y0).translate(0, (y0 + y1) / 2, 0)
  for (const side of [
    flatShape(front).translate(0, 0, HALF.z),
    flatShape(front.map(([x, y]) => [-x, y] as const).reverse())
      .rotateY(PI)
      .translate(0, 0, -HALF.z),
    plate(left, step)
      .rotateX(-PI / 2)
      .translate(0, HALF.y, 0),
    plate(step, HALF.x, true)
      .rotateX(-PI / 2)
      .translate(0, low, 0),
    plate(left, HALF.x, true)
      .rotateX(PI / 2)
      .translate(0, -HALF.y, 0),
    upright(-HALF.y, HALF.y)
      .rotateY(-PI / 2)
      .translate(left, 0, 0),
    upright(-HALF.y, low)
      .rotateY(PI / 2)
      .translate(HALF.x, 0, 0),
    upright(low, HALF.y)
      .rotateY(PI / 2)
      .translate(step, 0, 0),
  ])
    wood(side, 'wood', COLORS.wood)

  // The wall of the hole. Mirrored, so that its faces point to the middle
  const wall = (radius: number) =>
    new CylinderGeometry(radius, radius, low + HALF.y, round, 1, true)
      .scale(-1, 1, 1)
      .translate(hole.x, (low - HALF.y) / 2, 0)
  wood(wall(hole.r), 'wood', COLORS.hole)
  body('hole', 'hole', true)(wall(hole.r - 0.0005), 'wood', COLORS.hole)

  // --- The three sides of the box, with a thin metal edge ---
  const EDGE = 0.0016
  for (const side of SIDES) {
    const pane = body(`${side}-pane`, `${side}-pane`, true)
    const [w, h] = SIZE[side].pane
    pane(FACING[side](new PlaneGeometry(2 * w, 2 * h)), 'glass', COLORS.glass)
    for (const s of [-1, 1]) {
      pane(
        FACING[side](new BoxGeometry(2 * w, 2 * EDGE, 2 * EDGE).translate(0, s * (h - EDGE), 0)),
        'flame',
        COLORS.edge,
      )
      pane(
        FACING[side](new BoxGeometry(2 * EDGE, 2 * h - 4 * EDGE, 2 * EDGE).translate(s * (w - EDGE), 0, 0)),
        'flame',
        COLORS.edge,
      )
    }
  }

  // --- Drawings. They lie a little in front of the glass. Nothing here may throw a shadow on the
  // block, because it would look like one more edge. So the lines, the edges of the glass
  // and the sight lines are a little clear ---
  const INK = 0.0011
  const LIFT = 0.0011
  /** A level line reaches over the corner, and an upright one ends below it, so that no two of them overlap there. */
  const stroke = (side: Side, [x0, y0, x1, y1]: readonly [number, number, number, number]) => {
    const [w, h] = SIZE[side].view
    const join = y0 === y1 ? 2 * INK : -2 * INK
    return FACING[side](
      new BoxGeometry(
        x0 === x1 ? 2 * INK : Math.abs(x1 - x0) * U + join,
        y0 === y1 ? 2 * INK : Math.abs(y1 - y0) * U + join,
        INK,
      ).translate(((x0 + x1) / 2) * U - w, ((y0 + y1) / 2) * U - h, LIFT),
    )
  }
  for (const side of SIDES) {
    const view = body(`${side}-view`, `${side}-view`, true)
    for (const line of DRAWN[side]) view(stroke(side, line), 'flame', COLORS.ink)
    if (side === 'top')
      view(
        FACING.top(
          new TorusGeometry(hole.r, INK, 4, by(32, 56, 90)).scale(1, 1, 0.5).translate(hole.x, 0, LIFT),
        ),
        'flame',
        COLORS.ink,
      )
    const hidden = DASHED[side]
    if (!hidden) continue
    const dashed = body('dashed-lines', `dashes-${side}`, true)
    const parts = 4
    for (const [x0, y0, x1, y1] of hidden)
      for (let i = 0; i < parts; i++) {
        // Four dashes with three gaps, so that a dash touches each end
        const at = (k: number) => y0 + ((y1 - y0) * k) / (parts * 3 - 1)
        dashed(stroke(side, [x0, at(3 * i), x1, at(3 * i + 2)]), 'flame', COLORS.ink)
      }
  }

  // --- Sight lines: from the corners of the block straight to the glass ---
  const corners: Record<Side, [number, number][]> = {
    front: [...DRAWN.front.map(([x, y]): [number, number] => [x, y])],
    top: [...DRAWN.top.map(([x, y]): [number, number] => [x, y]), [BLOCK.tall, BLOCK.deep]],
    side: [...DRAWN.side.map(([x, y]): [number, number] => [x, y]), [BLOCK.deep, BLOCK.step]],
  }
  const reach = { front: BOX.z, top: BOX.y, side: BOX.x }
  for (const side of SIDES) {
    const rays = body('sight-lines', `sight-${side}`, true)
    const [w, h] = SIZE[side].view
    for (const [x, y] of corners[side]) {
      // The lower part of the block lies farther from the top
      const from =
        side === 'top'
          ? x > BLOCK.tall
            ? low
            : HALF.y
          : side === 'side' && y > BLOCK.step
            ? step
            : reach[side] - 1.5 * U
      const long = reach[side] - from
      const rod = new CylinderGeometry(0.0007, 0.0007, long, by(5, 6, 8))
        .rotateX(PI / 2)
        .translate(x * U - w, y * U - h, -long / 2)
      rays(FACING[side](rod), 'flame', COLORS.sight)
    }
  }

  const still = new Quaternion()
  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {}
    const open = (opened(phase) * PI) / 2
    const turns = {
      front: still,
      top: new Quaternion().setFromAxisAngle(OUT.side, open),
      side: new Quaternion().setFromAxisAngle(OUT.top, -open),
    }
    for (const side of SIDES) {
      const rotation = turns[side]
      // Around the edge that it shares with the front
      const position =
        side === 'front'
          ? new Vector3()
          : HINGE[side].clone().sub(HINGE[side].clone().applyQuaternion(rotation))
      made[`${side}-pane`] = { position, rotation }
      const { seen, way } = drawing(side, phase)
      made[`${side}-view`] = {
        position: position.clone().addScaledVector(OUT[side], -1.5 * U * (1 - way)),
        rotation,
        scale: seen > 0.02 ? flat(side, seen) : none,
      }
      if (DASHED[side]) {
        // They grow down from the top of the hole, which lies in the middle of the glass, and go with the view
        const there = dashes(phase)
        const scale = seen < 1 ? flat(side, seen) : new Vector3(1, there, 1)
        made[`dashes-${side}`] = { position, rotation, scale: there > 0.02 ? scale : none }
      }
      const long = sight(side, phase)
      // They grow from the glass side of the block
      made[`sight-${side}`] = {
        scale: long > 0.02 ? new Vector3(1, 1, 1) : none,
        position: new Vector3().addScaledVector(OUT[side], -(1 - long) * 1.5 * U),
      }
    }
    return made
  }
  /** The open sheet is larger than the box. So everything steps back a little and moves to the middle. */
  const whole = (phase: number): Record<string, Pose> => {
    const made = pose(phase)
    const open = opened(phase)
    const size = 1 - 0.4 * open
    const shift = new Vector3(-BOX.z, -BOX.z, 0).multiplyScalar(size * open)
    const free = new Vector3(BOX.x + BOX.z, BOX.y + BOX.z, 0).multiplyScalar(size * aside(phase))
    made.block = { position: free }
    made.hole = { position: free }
    for (const [name, one] of Object.entries(made)) {
      const place = one.position!.clone()
      if (name !== 'block' && name !== 'hole') place.multiplyScalar(size)
      one.position = place.add(shift)
      one.scale = (one.scale ?? new Vector3(1, 1, 1)).clone().multiplyScalar(size)
    }
    return made
  }
  return { bodies, pose: whole, frames: by(100, 140, 200) }
}

/** Shrinks a drawing on its own side of the box, without taking it off the glass. */
const flat = (side: Side, by: number) =>
  side === 'side'
    ? new Vector3(1, by, by)
    : side === 'top'
      ? new Vector3(by, 1, by)
      : new Vector3(by, by, 1)
