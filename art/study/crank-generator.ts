// A small generator with a hand crank, in its real size. Its shafts lie along z, with the crank in front. The cut takes
// away the front half of the case. How it turns is in crank-generator-motion.ts.
import {
  BoxGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  crankAt,
  DEEP,
  fieldAt,
  lightAt,
  magnetAt,
  REACH,
  shiftAt,
  START,
  TEETH,
} from './crank-generator-motion.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'

const { PI, cos, sin, abs } = Math

const COLORS = {
  case: 0x2f6b57,
  base: 0x4a4038,
  north: 0xc8402f,
  south: 0x2f6fc4,
  iron: 0x6d747a,
  copper: 0xc67a3a,
  steel: 0x9aa1a6,
  brass: 0xc9a24a,
  grip: 0x2b2f33,
  wire: 0xc67a3a,
  electron: 0xf2d13c,
  bulb: 0xf4f0e2,
  glow: 0xffdf7a,
  field: 0x3f9b4b,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name: string, unshaded = false) => {
    const made: Body = { part, name, pieces: [], unshaded }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, crease?: number) =>
      void made.pieces.push({ geometry, surface, color, crease })
  }
  const extruded = (shape: Shape, depth: number, bevel = 0) =>
    new ExtrudeGeometry(shape, {
      depth: depth - 2 * bevel,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelOffset: -bevel,
      bevelSegments: by(1, 2, 3),
      curveSegments: by(6, 14, 24),
    }).translate(0, 0, -depth / 2 + bevel)
  const rod = (radius: number, from: number, to: number, sides = by(10, 24, 40)) =>
    new CylinderGeometry(radius, radius, to - from, sides).rotateX(PI / 2).translate(0, 0, (from + to) / 2)
  const rounded = (x: number, low: number, high: number, r: number) => {
    const shape = new Shape()
    shape.moveTo(-x + r, low)
    shape.lineTo(x - r, low)
    shape.absarc(x - r, low + r, r, -PI / 2, 0)
    shape.lineTo(x, high - r)
    shape.absarc(x - r, high - r, r, 0, PI / 2)
    shape.lineTo(-x + r, high)
    shape.absarc(-x + r, high - r, r, PI / 2, PI)
    shape.lineTo(-x, low + r)
    shape.absarc(-x + r, low + r, r, PI, 1.5 * PI)
    return shape
  }
  /** A toothed wheel around z. `turn` is the angle of the middle of one tooth. */
  const gear = (teeth: number, reach: number, thick: number, turn: number, holes: number) => {
    const depth = (reach / teeth) * 0.95
    const shape = new Shape()
    const each = (2 * PI) / teeth
    for (let i = 0; i < teeth; i++) {
      const at = turn + i * each
      for (const [share, radius] of [
        [-0.3, reach - depth * 1.2],
        [-0.13, reach + depth],
        [0.13, reach + depth],
        [0.3, reach - depth * 1.2],
      ] as const) {
        const [x, y] = [radius * cos(at + share * each), radius * sin(at + share * each)]
        if (i === 0 && share === -0.3) shape.moveTo(x, y)
        else shape.lineTo(x, y)
      }
    }
    shape.closePath()
    for (let i = 0; i < holes; i++) {
      const at = (i / holes) * 2 * PI
      shape.holes.push(
        new Path().absarc(reach * 0.58 * cos(at), reach * 0.58 * sin(at), reach * 0.2, 0, 2 * PI, true),
      )
    }
    return extruded(shape, thick)
  }

  // --- Case and base ---
  const [WIDE, LOW, HIGH] = [0.094, -DEEP - 0.064, 0.068]
  const [BACK, FRONT, WALL] = [-0.048, 0.034, 0.004]
  const shell = body('case', 'case')
  const ring = rounded(WIDE, LOW, HIGH, 0.014)
  ring.holes.push(rounded(WIDE - WALL, LOW + WALL, HIGH - WALL, 0.011))
  shell(extruded(ring, FRONT - BACK).translate(0, 0, (FRONT + BACK) / 2), 'paint', COLORS.case)
  shell(
    extruded(rounded(WIDE, LOW, HIGH, 0.014), WALL).translate(0, 0, BACK - WALL / 2),
    'paint',
    COLORS.case,
  )
  const lid = rounded(WIDE, LOW, HIGH, 0.014)
  lid.holes.push(new Path().absarc(0, -DEEP, 0.0062, 0, 2 * PI, true))
  shell(extruded(lid, WALL).translate(0, 0, FRONT + WALL / 2), 'paint', COLORS.case)
  for (const x of [-1, 1])
    for (const y of [LOW + 0.012, HIGH - 0.012])
      shell(
        new SphereGeometry(0.0034, by(6, 12, 18), by(4, 8, 12))
          .scale(1, 1, 0.5)
          .translate(x * (WIDE - 0.012), y, FRONT + WALL),
        'machined',
        COLORS.steel,
      )
  const base = body('base', 'base')
  base(new BoxGeometry(0.25, 0.014, 0.13).translate(0, LOW - 0.0072, -0.005), 'rubber', COLORS.base)

  // --- Magnet, in its first place: the north end points along x ---
  const magnet = body('magnet', 'magnet')
  const R = 0.027
  const half = (from: number) => {
    const shape = new Shape()
    const open = 0.92
    shape.moveTo(0, -0.0105)
    shape.lineTo(R * cos(open * 0.62), -R * sin(open * 0.62))
    shape.absarc(0, 0, R, -open * 0.62, open * 0.62)
    shape.lineTo(0, 0.0105)
    shape.closePath()
    return extruded(shape, 0.026, 0.0008).rotateZ(from)
  }
  magnet(half(0), 'paint', COLORS.north)
  magnet(half(PI), 'paint', COLORS.south)
  const shaft = body('shaft', 'shaft')
  shaft(rod(0.0042, BACK + 0.002, 0.021), 'machined', COLORS.steel)
  shaft(rod(0.0075, -0.0245, -0.0145), 'machined', COLORS.steel)
  // A tooth of the large wheel points up, so the small one has a gap there
  const small = body('small-gear', 'small-gear')
  small(
    gear(TEETH.small, REACH.small, 0.011, -PI / 2 + PI / TEETH.small, 0).translate(0, 0, -0.033),
    'brass',
    COLORS.brass,
  )
  const large = body('large-gear', 'large-gear')
  large(gear(TEETH.large, REACH.large, 0.009, PI / 2, 5).translate(0, 0, -0.033), 'brass', COLORS.brass)
  large(rod(0.011, -0.041, -0.025), 'brass', COLORS.brass)

  // --- Crank ---
  const crank = body('crank', 'crank')
  const ARM = 0.052
  crank(rod(0.005, BACK + 0.002, 0.052), 'machined', COLORS.steel)
  const arm = new Shape()
  arm.absarc(0, 0, 0.0085, 0, PI)
  arm.lineTo(-0.006, -ARM)
  arm.absarc(0, -ARM, 0.006, PI, 2 * PI)
  arm.lineTo(0.0085, 0)
  crank(extruded(arm, 0.006, 0.001).translate(0, 0, 0.049), 'machined', COLORS.steel)
  crank(rod(0.003, 0.05, 0.09).translate(0, -ARM, 0), 'machined', COLORS.steel)
  crank(
    new LatheGeometry(
      [
        [0, 0],
        [0.0075, 0],
        [0.0098, 0.006],
        [0.0098, 0.024],
        [0.0075, 0.032],
        [0, 0.033],
      ].map(([r, y]) => new Vector2(r, y)),
      by(12, 24, 40),
    )
      .rotateX(PI / 2)
      .translate(0, -ARM, 0.054),
    'rubber',
    COLORS.grip,
  )

  // --- Iron core and coils ---
  const core = body('core', 'core')
  const [NEAR, FAR, TOP] = [R + 0.0018, 0.078, 0.047]
  for (const side of [1, -1]) {
    const shoe = new Shape()
    const open = 0.62
    shoe.absarc(0, 0, NEAR, -open, open)
    shoe.lineTo(0.036, 0.0165)
    shoe.lineTo(0.036, 0.008)
    shoe.lineTo(FAR - 0.01, 0.008)
    shoe.lineTo(FAR - 0.01, TOP - 0.013)
    shoe.lineTo(0, TOP - 0.013)
    shoe.lineTo(0, TOP)
    shoe.lineTo(FAR, TOP)
    shoe.lineTo(FAR, -0.008)
    shoe.lineTo(0.036, -0.008)
    shoe.lineTo(0.036, -0.0165)
    shoe.closePath()
    // Thin sheets of iron, one behind the other
    const sheets = by(3, 7, 11)
    for (let i = 0; i < sheets; i++) {
      const thick = 0.02 / sheets
      const sheet = extruded(shoe, thick * 0.9)
      if (side < 0) sheet.rotateY(PI)
      core(sheet.translate(0, 0, -0.01 + (i + 0.5) * thick), 'dark-steel', COLORS.iron)
    }
  }
  const coil = body('coil', 'coil')
  const rows = by(7, 11, 15)
  for (const side of [1, -1])
    for (let i = 0; i < rows; i++) {
      const x = side * (0.0395 + (i / (rows - 1)) * 0.0245)
      coil(
        new TorusGeometry(0.0168, by(0.0021, 0.0014, 0.00105), by(5, 7, 10), by(14, 30, 48))
          .rotateY(PI / 2)
          .translate(x, 0, 0),
        'brass',
        COLORS.copper,
        50,
      )
    }

  // --- Lamp on top, and the wires to it ---
  const LAMP = HIGH + 0.036
  const lamp = body('lamp', 'lamp')
  lamp(
    new CylinderGeometry(0.013, 0.015, 0.016, by(12, 28, 48)).translate(0, HIGH + 0.0085, 0),
    'rubber',
    COLORS.grip,
  )
  lamp(
    new CylinderGeometry(0.0085, 0.0085, 0.01, by(12, 24, 40)).translate(0, HIGH + 0.02, 0),
    'machined',
    COLORS.steel,
  )
  lamp(
    new SphereGeometry(0.0145, by(12, 24, 40), by(8, 16, 28)).translate(0, LAMP, 0),
    'ceramic',
    COLORS.bulb,
  )
  const glow = body('light', 'light', true)
  const beams = 12
  for (let i = 0; i < beams; i++) {
    const at = (i / beams) * 2 * PI
    if (abs(at - 1.5 * PI) < 0.6) continue
    glow(
      new ConeGeometry(0.0026, 0.02, by(5, 8, 12)).translate(0, 0.03, 0).rotateZ(at - PI / 2),
      'spark',
      COLORS.glow,
    )
  }
  glow(new SphereGeometry(0.0158, by(12, 24, 36), by(8, 16, 24)), 'gas', COLORS.glow)

  // The wire runs from each coil in front of the core, through the top of the case, to the lamp
  const wire = body('wire', 'wire')
  const paths = [1, -1].map(
    (side) =>
      new CatmullRomCurve3(
        [
          [side * 0.052, 0.018, 0.004],
          [side * 0.05, 0.026, 0.015],
          [side * 0.034, 0.041, 0.0185],
          [side * 0.018, 0.057, 0.0185],
          [side * 0.0135, HIGH + 0.004, 0.0185],
          [side * 0.011, HIGH + 0.02, 0.011],
          [side * 0.0065, HIGH + 0.0225, 0.004],
        ].map(([x, y, z]) => new Vector3(x, y, z)),
        false,
        'centripetal',
      ),
  )
  for (const path of paths)
    wire(new TubeGeometry(path, by(14, 40, 64), 0.0016, by(5, 10, 14)), 'brass', COLORS.wire)
  const MANY = 5
  for (let i = 0; i < 2 * MANY; i++)
    body('electrons', `electron-${i}`)(
      new SphereGeometry(0.0033, by(7, 14, 22), by(5, 10, 16)),
      'ceramic',
      COLORS.electron,
    )

  // --- Arrows for the field, in front of the iron at the top ---
  for (const side of [1, -1]) {
    const arrow = body('field-arrow', side > 0 ? 'field-left' : 'field-right')
    const turn = (geometry: BufferGeometry) => geometry.rotateZ((side * PI) / 2)
    arrow(
      turn(new CylinderGeometry(0.0033, 0.0033, 0.06, by(8, 16, 24)).translate(0, -0.012, 0)),
      'paint',
      COLORS.field,
    )
    arrow(turn(new ConeGeometry(0.008, 0.02, by(10, 20, 32)).translate(0, 0.028, 0)), 'paint', COLORS.field)
  }

  const Z = new Vector3(0, 0, 1)
  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const pose = (phase: number): Record<string, Pose> => {
    const spin = { rotation: new Quaternion().setFromAxisAngle(Z, magnetAt(phase)) }
    const back = {
      position: new Vector3(0, -DEEP, 0),
      rotation: new Quaternion().setFromAxisAngle(Z, crankAt(phase)),
    }
    const made: Record<string, Pose> = {
      magnet: spin,
      shaft: spin,
      // The teeth were drawn for the start, so only the turn since then counts
      'small-gear': { rotation: new Quaternion().setFromAxisAngle(Z, magnetAt(phase) - START) },
      'large-gear': back,
      crank: back,
    }
    const light = lightAt(phase)
    made['light'] = {
      position: new Vector3(0, LAMP, 0),
      scale: light > 0.03 ? new Vector3(1, 1, 1).multiplyScalar(0.62 + 0.5 * light) : none,
    }
    // Along one wire, through the lamp, and along the other: all move the same way at the same time
    for (let i = 0; i < 2 * MANY; i++) {
      const right = i < MANY
      const at = 0.15 + ((right ? i : 2 * MANY - 1 - i) / (MANY - 1)) * 0.68
      const along = at + (right ? 1 : -1) * 0.075 * shiftAt(phase)
      made[`electron-${i}`] = { position: paths[right ? 0 : 1]!.getPointAt(along) }
    }
    const field = fieldAt(phase)
    for (const side of [1, -1]) {
      const size = Math.max(field * side, 0)
      made[side > 0 ? 'field-left' : 'field-right'] = {
        position: new Vector3(0, TOP - 0.0065, 0.0145),
        scale: size > 0.05 ? new Vector3(size, 0.6 + 0.4 * size, 0.6 + 0.4 * size) : none,
      }
    }
    return made
  }
  return { bodies, pose, frames: by(72, 108, 144) }
}
