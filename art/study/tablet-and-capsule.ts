// A film-coated tablet and a capsule with coated pellets in the stomach, above a piece of the small intestine and a
// blood vessel. The cut opens the film coat and the shell of the capsule. The core and the pellets are half shapes in
// every view. How everything moves is in tablet-and-capsule-motion.ts.
import { type BufferGeometry, BoxGeometry, CylinderGeometry, Shape, SphereGeometry, Vector3 } from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import { workshop } from './parts.ts'
import {
  apartAt,
  capShiftAt,
  CAPSULE,
  coatAt,
  COLUMNS,
  coreGoneAt,
  dotAt,
  DOTS,
  DROPS,
  FLOOR,
  halfAt,
  lumpAt,
  LUMPS,
  PELLET,
  pelletAt,
  PELLETS,
  pelletSizeAt,
  type Place,
  swellAt,
  TABLET,
  TIME,
  VESSEL,
  WALL,
  waterAt,
  wholeAt,
} from './tablet-and-capsule-motion.ts'
import { sheet } from './shapes.ts'

const { PI, sqrt, cos, sin, abs } = Math
const MM = 0.001
const COLORS = {
  film: 0x9cc3dd,
  core: 0xf1e6c8,
  swell: 0x6fa65a,
  drug: 0xe8862e,
  capsule: 0xf3f1ea,
  cap: 0x28527a,
  coat: 0x2f6b57,
  water: 0x3f8fd6,
  stomach: 0xdba59b,
  wall: 0xe0a0a0,
  lining: 0xa8485a,
  vessel: 0xb33a3a,
  stand: 0x59636c,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body: make, lathe, extruded } = workshop(tier)
  const body = (part: string, name: string, more: Partial<Body> = {}) => {
    make(part, name)
    const made = Object.assign(bodies.at(-1)!, more)
    return (geometry: BufferGeometry, surface: Surface, color: number, piece: Partial<Piece> = {}) =>
      void made.pieces.push({ geometry: geometry.scale(MM, MM, MM), surface, color, ...piece })
  }
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  const ball = (at: Place, r: number, sides = by(8, 16, 26)) =>
    new SphereGeometry(r, sides, Math.round(sides * 0.7)).translate(...at)
  /** Half a ball, with its flat face to the front. */
  const half = (r: number, face: number) =>
    lathe(
      Array.from({ length: by(6, 12, 20) + 1 }, (_, i, all = by(6, 12, 20)) => {
        const turn = (PI / 2) * (i / all)
        return [r * sin(turn), -r * cos(turn)] as const
      }),
      by(14, 28, 48),
    )
      .rotateX(PI / 2)
      .translate(0, 0, face)
  const disc = (r: number, z: number) =>
    new CylinderGeometry(r, r, 0.4, by(14, 28, 48)).rotateX(PI / 2).translate(0, 0, z - 0.2)
  /** A morph in millimeters. */
  const morph = (to: (x: number, y: number, z: number) => Place) => (point: Vector3) =>
    new Vector3(...to(point.x / MM, point.y / MM, point.z / MM)).multiplyScalar(MM)

  // --- The tablet, around its own middle ---
  const film: [number, number][] = []
  const rim = by(8, 16, 26)
  const [wide, thick] = [0.4, 0.9]
  const lens = (more: number, up: number) =>
    Array.from({ length: rim + 1 }, (_, i): [number, number] => {
      const r = (TABLET.r * i) / rim
      return [r + (more * i) / rim, up * (halfAt(r) + more)]
    })
  film.push(...lens(wide + thick, -1), ...lens(wide + thick, 1).reverse())
  film.push(...lens(wide, 1), ...lens(wide, -1).reverse())
  body('film-coat', 'film-coat')(lathe(film, by(28, 64, 110)), 'plastic', COLORS.film)

  const apart = morph((x, y, z) => {
    const { away } = lumpAt(x, y)
    return [x + away[0], y + away[1], z + away[2]]
  })
  const core = body('tablet-core', 'tablet-core', {
    morphs: [
      apart,
      morph((x, y) => {
        const { at } = lumpAt(x, y)
        return [at[0], at[1], at[2]]
      }),
    ],
  })
  for (const { column, layer } of LUMPS) {
    const [x0, x1] = [COLUMNS[column]! + 0.15, COLUMNS[column + 1]! - 0.15]
    const deep = (x: number) => sqrt(Math.max(TABLET.r ** 2 - x * x, 0.04))
    const outer = (x: number, t: number) => halfAt(Math.hypot(x, deep(x) * t))
    const lump = sheet(
      [x0, x1, by(4, 9, 16)],
      [0, 1, by(5, 10, 18)],
      (x, t) => (layer ? outer(x, 1 - t) : -0.15),
      (x, t) => (layer ? 0.15 : -outer(x, 1 - t)),
    )
    const places = lump.attributes.position!
    for (let i = 0; i < places.count; i++) places.setZ(i, -deep(places.getX(i)) * (1 - places.getZ(i)))
    lump.computeVertexNormals()
    core(lump, 'ceramic', COLORS.core)
  }
  // Two grains of the drug and one or two swelling grains on the face of each lump
  const spots = (list: readonly (readonly [number, number])[]) =>
    LUMPS.flatMap(({ column, layer }) =>
      list.map(([across, up]): Place => {
        const x = COLUMNS[column]! + (COLUMNS[column + 1]! - COLUMNS[column]!) * across
        return [x, (layer ? 1 : -1) * halfAt(abs(x)) * up, 0]
      }),
    )
  const drugs = spots([
    [0.25, 0.32],
    [0.78, 0.68],
  ])
  const swells = spots([
    [0.6, 0.27],
    [0.42, 0.72],
  ])
  const nearest = (list: readonly Place[], x: number, y: number) =>
    list.reduce((a, b) => (Math.hypot(a[0] - x, a[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? a : b))
  const drug = body('drug-grains', 'drug-grains', {
    morphs: [apart, morph((x, y) => nearest(drugs, x, y))],
    unshaded: true,
  })
  for (const at of drugs) drug(ball(at, 1.35, by(6, 10, 16)), 'ceramic', COLORS.drug)
  const swell = body('swelling-grains', 'swelling-grains', {
    morphs: [
      apart,
      morph((x, y) => nearest(swells, x, y)),
      morph((x, y, z) => {
        const at = nearest(swells, x, y)
        return [at[0] + 1.5 * (x - at[0]), at[1] + 1.5 * (y - at[1]), 1.5 * z]
      }),
    ],
    unshaded: true,
  })
  for (const at of swells) swell(ball(at, 1.05, by(6, 10, 16)), 'rubber', COLORS.swell)

  // --- The capsule, along x ---
  const shell = (closed: number, open: number, inner: number, outer: number) => {
    const turn = closed > open ? 1 : -1
    const steps = by(5, 10, 16)
    const dome = (r: number, back: number) =>
      Array.from({ length: steps + 1 }, (_, i): [number, number] => {
        const a = (PI / 2) * (i / steps)
        return [r * sin(a), closed - turn * (outer - r * cos(a)) - back]
      })
    const out = dome(outer, 0)
    const inside = dome(inner, 0).reverse()
    const line = [...out, [outer, open] as const, [inner, open] as const, ...inside]
    // The lathe turns round y, and y becomes x
    return lathe(turn > 0 ? line.reverse() : line, by(20, 44, 76)).rotateZ(-PI / 2)
  }
  const capsuleBody = body('capsule-body', 'capsule-body')
  capsuleBody(
    shell(CAPSULE.right, CAPSULE.mouth, CAPSULE.inner, CAPSULE.body).translate(-CAPSULE.right, 0, 0),
    'plastic',
    COLORS.capsule,
  )
  const middle = (CAPSULE.left + CAPSULE.lid) / 2
  body('capsule-cap', 'capsule-cap')(
    shell(CAPSULE.left, CAPSULE.lid, CAPSULE.body + 0.3, CAPSULE.cap).translate(-middle, 0, 0),
    'plastic',
    COLORS.cap,
  )
  for (let i = 0; i < PELLETS; i++) {
    const inner = body('pellets', `pellet-${i}`)
    inner(half(PELLET.core, 0), 'ceramic', COLORS.drug)
    inner(disc(PELLET.core, 0.3), 'ceramic', COLORS.drug)
    const coat = body('pellet-coat', `coat-${i}`)
    coat(half(PELLET.coat, 0), 'plastic', COLORS.coat)
    coat(disc(PELLET.coat, 0), 'plastic', COLORS.coat)
  }

  // --- What moves ---
  for (let i = 0; i < DOTS; i++)
    body('dissolved-drug', `dot-${i}`, { unshaded: true })(ball([0, 0, 0], 1.7), 'plastic', COLORS.drug, {
      smooth: true,
    })
  const dropAt = (x: number) => DROPS.reduce((a, b) => (abs(a.from[0] - x) < abs(b.from[0] - x) ? a : b))
  const water = body('water', 'water', {
    morphs: [
      morph((x, y, z) => {
        const { from, to } = dropAt(x)
        return [x + to[0] - from[0], y + to[1] - from[1], z + to[2] - from[2]]
      }),
      morph((x) => dropAt(x).from),
    ],
    unshaded: true,
  })
  for (const { from } of DROPS) water(ball(from, 1.7), 'plastic', COLORS.water, { smooth: true })

  // --- The body: the floor of the stomach, the wall of the intestine and the blood vessel ---
  const stomach = body('stomach', 'stomach')
  for (const side of [-1, 1]) {
    const shape = new Shape()
    const [near, far] = [side * FLOOR.slot, side * FLOOR.right]
    shape.moveTo(near + side * 2, FLOOR.bottom)
    shape.lineTo(far, FLOOR.bottom)
    shape.lineTo(far, FLOOR.top)
    shape.lineTo(near + side * 2, FLOOR.top)
    shape.quadraticCurveTo(near, FLOOR.top, near, FLOOR.top - 2)
    shape.quadraticCurveTo(near, FLOOR.bottom, near + side * 2, FLOOR.bottom)
    stomach(extruded(shape, 52, 0).translate(0, 0, -2), 'vessel', COLORS.stomach)
  }
  const folds = (inset: number) => {
    const shape = new Shape()
    const { bottom, foot, top, fold } = WALL
    const w = fold * 0.3 - inset
    shape.moveTo(FLOOR.left, bottom)
    shape.lineTo(FLOOR.right, bottom)
    shape.lineTo(FLOOR.right, foot - inset)
    for (let k = 5; k >= -5; k--) {
      const x = k * fold
      shape.lineTo(x + w, foot - inset)
      shape.lineTo(x + w, top - inset - w)
      shape.absarc(x, top - inset - w, w, 0, PI, false)
      shape.lineTo(x - w, foot - inset)
    }
    shape.lineTo(FLOOR.left, foot - inset)
    shape.closePath()
    return shape
  }
  const wall = body('gut-wall', 'gut-wall')
  wall(extruded(folds(0), 26, 0, by(4, 8, 14)).translate(0, 0, -13.4), 'vessel', COLORS.lining)
  wall(extruded(folds(1.2), 1, 0, by(4, 8, 14)).translate(0, 0, -0.4), 'vessel', COLORS.wall)
  // The back half of a pipe
  const pipe = new Shape()
  pipe.absarc(0, 0, VESSEL.outer, PI / 2, (3 * PI) / 2, false)
  pipe.absarc(0, 0, VESSEL.inner, (3 * PI) / 2, PI / 2, true)
  pipe.closePath()
  body('blood-vessel', 'blood-vessel')(
    extruded(pipe, VESSEL.right - VESSEL.left, 0, by(6, 12, 20))
      .rotateY(PI / 2)
      .rotateX(PI)
      .translate(0, VESSEL.y, 0),
    'vessel',
    COLORS.vessel,
  )

  const stand = body('stand', 'stand')
  stand(box(-94, 94, 0, 3.5, -32, 26), 'paint', COLORS.stand)
  for (const side of [-1, 1])
    stand(box(side * 90 - 3.5, side * 90 + 3.5, 3.5, FLOOR.top + 3, -28, -4), 'paint', COLORS.stand)

  const none = 1e-5
  const pose = (phase: number): Record<string, Pose> => {
    const placed = ([x, y, z]: Place, size = 1, morphs?: number[]): Pose => {
      const s = Math.max(size, none)
      return {
        position: new Vector3(x, y, z).multiplyScalar(MM),
        scale: new Vector3(s, s, s),
        ...(morphs ? { morphs } : {}),
      }
    }
    const tablet: Place = [TABLET.x, TABLET.y, 0]
    const gone = coreGoneAt(phase)
    const back = phase > 0.8 ? wholeAt(phase, TIME.core) * (phase > 0.9 ? 1 : 0) : gone < 1 ? 1 : 0
    const apartNow = apartAt(phase)
    const { in: into, small } = waterAt(phase)
    const film = wholeAt(phase, TIME.film)
    const poses: Record<string, Pose> = {
      // The film gets thinner from outside in, until it lies within the core
      'film-coat': placed(tablet, film > 0.02 ? (phase > 0.9 ? film : 0.93 + 0.07 * film) : 0),
      'tablet-core': placed(tablet, back, [apartNow, gone]),
      'drug-grains': placed(tablet, back, [apartNow, gone]),
      'swelling-grains': placed(tablet, back, [apartNow, gone, swellAt(phase) * (1 - gone)]),
      water: placed(tablet, small < 1 ? 1 : 0, [into, small]),
      'capsule-body': placed([CAPSULE.right, CAPSULE.y, 0], wholeAt(phase, TIME.bodyGone)),
      'capsule-cap': placed([middle + capShiftAt(phase), CAPSULE.y, 0], wholeAt(phase, TIME.capGone)),
    }
    for (let i = 0; i < PELLETS; i++) {
      const at = pelletAt(phase, i)
      const size = pelletSizeAt(phase)
      poses[`pellet-${i}`] = placed(at, size)
      poses[`coat-${i}`] = placed(at, phase > 0.9 ? coatAt(phase) : size * coatAt(phase))
    }
    for (let i = 0; i < DOTS; i++) {
      const { at, size } = dotAt(phase, i)
      poses[`dot-${i}`] = placed(at, size)
    }
    return poses
  }
  return { bodies, pose, frames: 200 }
}
