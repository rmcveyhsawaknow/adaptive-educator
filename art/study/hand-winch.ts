// A hand winch on a post, with a crate on its rope. The shafts lie along z, and the crank is in front. The cut takes
// away the cover and the front plate. How it moves is in hand-winch-motion.ts.
import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Quaternion,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import {
  APART,
  ARM,
  crankAt,
  drumAt,
  FRAMES,
  heightAt,
  PAWL,
  pawlAt,
  pawlOutline,
  ratchetOutline,
  REACH,
  TEETH,
  WIND,
} from './hand-winch-motion.ts'

const { PI, cos, sin } = Math

const COLORS = {
  paint: 0x2f6f9f,
  cover: 0x2b628c,
  post: 0x5a6068,
  base: 0x4a4038,
  steel: 0xa4abb0,
  dark: 0x565d64,
  small: 0xd98b2b,
  large: 0xc9a24a,
  ratchet: 0xb4bec6,
  pawl: 0xc8402f,
  rope: 0xe6d9b8,
  crate: 0xc99a5b,
  edge: 0xa87a42,
  grip: 0x2b2f33,
}
/** Where things lie from back to front. */
const Z = {
  back: -0.058,
  front: 0.004,
  gears: 0.017,
  ratchet: 0.032,
  cover: 0.041,
  lever: 0.047,
  arm: 0.057,
}
const ROPE = 0.0018
/** Half the length of the drum between its rims. */
const DRUM = { from: -0.05, to: -0.004, radius: WIND - ROPE }
const FLOOR = -0.285
const CRATE = { half: 0.034, high: 0.062, deep: 0.032 }
const HOOK = 0.026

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
  const rod = (radius: number, from: number, to: number, sides = by(12, 24, 40)) =>
    new CylinderGeometry(radius, radius, to - from, sides).rotateX(PI / 2).translate(0, 0, (from + to) / 2)
  const rounded = (left: number, right: number, low: number, high: number, r: number) => {
    const shape = new Shape()
    shape.moveTo(left + r, low)
    shape.lineTo(right - r, low)
    shape.absarc(right - r, low + r, r, -PI / 2, 0)
    shape.lineTo(right, high - r)
    shape.absarc(right - r, high - r, r, 0, PI / 2)
    shape.lineTo(left + r, high)
    shape.absarc(left + r, high - r, r, PI / 2, PI)
    shape.lineTo(left, low + r)
    shape.absarc(left + r, low + r, r, PI, 1.5 * PI)
    return shape
  }
  /** A toothed wheel around z. `turn` is the angle of the middle of one tooth. */
  const gear = (teeth: number, reach: number, thick: number, turn: number, holes: number) => {
    const depth = (reach / teeth) * 0.95
    const shape = new Shape()
    const each = (2 * PI) / teeth
    for (let i = 0; i < teeth; i++)
      for (const [share, radius] of [
        [-0.3, reach - depth * 1.2],
        [-0.13, reach + depth],
        [0.13, reach + depth],
        [0.3, reach - depth * 1.2],
      ] as const) {
        const at = turn + (i + share) * each
        if (i === 0 && share === -0.3) shape.moveTo(radius * cos(at), radius * sin(at))
        else shape.lineTo(radius * cos(at), radius * sin(at))
      }
    shape.closePath()
    for (let i = 0; i < holes; i++) {
      const at = ((i + 0.5) / holes) * 2 * PI
      shape.holes.push(
        new Path().absarc(reach * 0.64 * cos(at), reach * 0.64 * sin(at), reach * 0.17, 0, 2 * PI, true),
      )
    }
    return extruded(shape, thick)
  }
  const bolt = (x: number, y: number, z: number) =>
    new CylinderGeometry(0.0045, 0.0045, 0.004, 6).rotateX(PI / 2).translate(x, y, z + 0.002)

  // --- Stand ---
  const stand = body('stand', 'stand')
  stand(new BoxGeometry(0.29, 0.014, 0.15).translate(0, FLOOR - 0.0075, -0.02), 'paint', COLORS.base)
  stand(new BoxGeometry(0.03, 0.352, 0.045).translate(-0.095, FLOOR + 0.1755, -0.027), 'paint', COLORS.post)
  stand(new BoxGeometry(0.06, 0.006, 0.075).translate(-0.095, FLOOR + 0.0025, -0.027), 'paint', COLORS.post)

  // --- Plates that carry the shafts, and the cover over the wheels ---
  const plate = (z: number, low: number) => {
    const shape = rounded(-0.112, 0.092, low, 0.058, 0.012)
    for (const x of [0, APART])
      shape.holes.push(new Path().absarc(x, 0, x ? 0.0053 : 0.0063, 0, 2 * PI, true))
    return extruded(shape, 0.005, 0.0006).translate(0, 0, z)
  }
  const frame = body('frame', 'frame')
  frame(plate(Z.back, -0.034), 'paint', COLORS.paint)
  // The front plate closes the back of the cover
  frame(plate(Z.front, -0.056), 'paint', COLORS.paint)
  for (const y of [-0.02, 0.038]) {
    frame(bolt(-0.095, y, Z.front + 0.0025), 'machined', COLORS.steel)
    frame(rod(0.004, Z.back + 0.002, Z.front - 0.002).translate(0.082, y, 0), 'machined', COLORS.steel)
  }
  const cover = body('cover', 'cover')
  {
    const [left, right, low, high] = [-0.056, 0.09, -0.056, 0.058]
    const rim = rounded(left, right, low, high, 0.014)
    rim.holes.push(rounded(left + 0.003, right - 0.003, low + 0.003, high - 0.003, 0.011))
    const [from, to] = [Z.front + 0.0027, Z.cover]
    cover(extruded(rim, to - from).translate(0, 0, (from + to) / 2), 'paint', COLORS.cover)
    const lid = rounded(left, right, low, high, 0.014)
    lid.holes.push(new Path().absarc(APART, 0, 0.0056, 0, 2 * PI, true))
    // The lever that lifts the pawl comes out here
    lid.holes.push(rounded(PAWL.x - 0.006, PAWL.x + 0.006, PAWL.y - 0.006, PAWL.y + 0.006, 0.0055))
    cover(extruded(lid, 0.003).translate(0, 0, Z.cover + 0.0015), 'paint', COLORS.cover)
    for (const x of [left + 0.009, right - 0.009])
      for (const y of [low + 0.009, high - 0.009])
        cover(bolt(x, y, Z.cover + 0.003).scale(1, 1, 1), 'machined', COLORS.steel)
  }

  // --- Crank with the small wheel ---
  const crank = body('crank', 'crank')
  crank(rod(0.005, Z.back - 0.004, Z.arm + 0.004), 'machined', COLORS.steel)
  {
    const arm = new Shape()
    arm.absarc(0, 0, 0.01, 0, PI)
    arm.lineTo(-0.007, -ARM)
    arm.absarc(0, -ARM, 0.007, PI, 2 * PI)
    arm.lineTo(0.01, 0)
    crank(extruded(arm, 0.006, 0.001).translate(0, 0, Z.arm), 'machined', COLORS.steel)
    crank(rod(0.003, Z.arm, Z.arm + 0.045).translate(0, -ARM, 0), 'machined', COLORS.steel)
    crank(
      new LatheGeometry(
        [
          [0, 0],
          [0.0085, 0],
          [0.0108, 0.007],
          [0.0108, 0.03],
          [0.0085, 0.038],
          [0, 0.039],
        ].map(([r, y]) => new Vector2(r, y)),
        by(12, 24, 40),
      )
        .rotateX(PI / 2)
        .translate(0, -ARM, Z.arm + 0.005),
      'rubber',
      COLORS.grip,
    )
  }
  // A tooth of the large wheel points to the right, so the small one has a gap at its left
  const small = body('small-gear', 'small-gear')
  small(gear(TEETH.small, REACH.small, 0.013, PI + PI / TEETH.small, 0), 'brass', COLORS.small)
  const large = body('large-gear', 'large-gear')
  large(gear(TEETH.large, REACH.large, 0.01, 0, 6), 'brass', COLORS.large)
  large(rod(0.012, -0.0075, 0.0075), 'brass', COLORS.large)

  // --- Drum, its shaft and its rope ---
  const drum = body('drum', 'drum')
  drum(rod(DRUM.radius, DRUM.from, DRUM.to), 'machined', COLORS.steel)
  for (const z of [DRUM.from, DRUM.to]) {
    const rim = new Shape().absarc(0, 0, 0.034, 0, 2 * PI, false) as Shape
    // Holes let you see that it turns
    for (let i = 0; i < 4; i++)
      rim.holes.push(
        new Path().absarc(0.029 * cos((i * PI) / 2), 0.029 * sin((i * PI) / 2), 0.0022, 0, 2 * PI, true),
      )
    drum(extruded(rim, 0.003, 0.0005).translate(0, 0, z), 'machined', COLORS.steel)
  }
  const shaft = body('shaft', 'shaft')
  shaft(rod(0.006, Z.back - 0.006, DRUM.from - 0.0016), 'machined', COLORS.dark)
  shaft(rod(0.006, DRUM.to + 0.0016, Z.ratchet + 0.005), 'machined', COLORS.dark)

  const PITCH = 2 * ROPE + 0.0003
  /** The rope lies on the drum from `from` to `to`, as angles when the load stands on the floor. */
  const START = DRUM.from + 0.0015 + ROPE + 0.0006
  const LAID = 5
  const turns = (from: number, to: number) => {
    const many = Math.max(2, Math.ceil(((to - from) / (2 * PI)) * by(16, 32, 48)))
    const points = Array.from({ length: many + 1 }, (_, i) => {
      const a = from + ((to - from) * i) / many
      // It is laid on at the right, while the drum turns away to the left
      return new Vector3(WIND * cos(-a), WIND * sin(-a), START + (LAID + a / (2 * PI)) * PITCH)
    })
    return new TubeGeometry(new CatmullRomCurve3(points), many * 2, ROPE, by(5, 8, 12))
  }
  const wound = body('rope', 'rope-wound')
  wound(turns(-2 * PI * LAID, 0), 'plastic', COLORS.rope)
  /** The turn that is wound up while the load rises, piece by piece. */
  const PIECES = 20
  for (let i = 0; i < PIECES; i++)
    body('rope', `rope-${i}`, true)(
      turns((2 * PI * i) / PIECES, (2 * PI * (i + 1.04)) / PIECES),
      'plastic',
      COLORS.rope,
    )
  body('rope', 'rope-free', true)(
    new CylinderGeometry(ROPE, ROPE, 1, by(6, 10, 14)).translate(0, -0.5, 0),
    'plastic',
    COLORS.rope,
  )

  // --- Ratchet wheel and pawl ---
  const wheel = body('ratchet-wheel', 'ratchet-wheel')
  {
    const shape = new Shape(ratchetOutline().map(([x, y]) => new Vector2(x, y)))
    wheel(extruded(shape, 0.008), 'paint', COLORS.ratchet, 20)
    wheel(rod(0.01, -0.0055, 0.0055), 'paint', COLORS.ratchet)
  }
  const pawl = body('pawl', 'pawl')
  {
    const shape = new Shape(pawlOutline().map(([x, y]) => new Vector2(x, y)))
    pawl(extruded(shape, 0.007), 'paint', COLORS.pawl)
    pawl(rod(0.0035, Z.front - Z.ratchet, Z.lever - Z.ratchet + 0.002), 'machined', COLORS.steel)
    // The lever outside
    pawl(new BoxGeometry(0.03, 0.006, 0.004).translate(0.011, 0, Z.lever - Z.ratchet), 'paint', COLORS.pawl)
  }

  // --- Load ---
  const load = body('load', 'load')
  const { half, high, deep } = CRATE
  load(
    new BoxGeometry(2 * half - 0.003, high - 0.003, 2 * deep - 0.003).translate(0, high / 2, 0),
    'wood',
    COLORS.crate,
  )
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      load(
        new BoxGeometry(0.008, high, 0.008).translate(x * (half - 0.004), high / 2, z * (deep - 0.004)),
        'wood',
        COLORS.edge,
      )
  for (const y of [0.004, high - 0.004])
    for (const side of [-1, 1]) {
      load(
        new BoxGeometry(2 * half - 0.016, 0.008, 0.005).translate(0, y, side * (deep - 0.0025)),
        'wood',
        COLORS.edge,
      )
      load(
        new BoxGeometry(0.005, 0.008, 2 * deep - 0.016).translate(side * (half - 0.0025), y, 0),
        'wood',
        COLORS.edge,
      )
    }
  const round = by(8, 16, 24)
  const hook = body('hook', 'hook')
  hook(
    new TorusGeometry(0.007, 0.0016, by(6, 10, 14), round * 2).translate(0, high + 0.0055, 0),
    'machined',
    COLORS.dark,
  )
  {
    // It opens to the left and holds the ring from below its top
    const bend = Array.from({ length: 12 }, (_, i) => {
      const a = PI * 0.9 + (i / 11) * PI * 1.35
      return new Vector3(0, high + 0.0165 + 0.0055 * sin(a), 0.0055 * cos(a))
    })
    const curve = new CatmullRomCurve3([...bend, new Vector3(0, high + HOOK, 0)])
    hook(new TubeGeometry(curve, by(16, 32, 48), 0.0017, by(6, 10, 14)), 'machined', COLORS.dark)
    hook(
      new CylinderGeometry(0.003, 0.003, 0.006, round).translate(0, high + HOOK, 0),
      'machined',
      COLORS.dark,
    )
  }

  const AXIS = new Vector3(0, 0, 1)
  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const whole = new Vector3(1, 1, 1)
  const turned = (angle: number) => new Quaternion().setFromAxisAngle(AXIS, angle)
  const pose = (phase: number): Record<string, Pose> => {
    const angle = drumAt(phase)
    const rotation = turned(angle)
    const height = heightAt(phase)
    const across = START + (LAID + angle / (2 * PI)) * PITCH
    const place = new Vector3(WIND, FLOOR + height, across)
    const right = { position: new Vector3(APART, 0, 0), rotation: turned(crankAt(phase)) }
    const made: Record<string, Pose> = {
      drum: { rotation },
      shaft: { rotation },
      'rope-wound': { rotation },
      'large-gear': { position: new Vector3(0, 0, Z.gears), rotation },
      'ratchet-wheel': { position: new Vector3(0, 0, Z.ratchet), rotation },
      crank: right,
      'small-gear': { ...right, position: new Vector3(APART, 0, Z.gears) },
      pawl: { position: new Vector3(PAWL.x, PAWL.y, Z.ratchet), rotation: turned(-pawlAt(phase)) },
      load: { position: place },
      hook: { position: place },
      'rope-free': {
        position: new Vector3(WIND, 0, across),
        scale: new Vector3(1, -(FLOOR + height + CRATE.high + HOOK), 1),
      },
    }
    for (let i = 0; i < PIECES; i++)
      made[`rope-${i}`] = { rotation, scale: angle >= (2 * PI * (i + 0.5)) / PIECES ? whole : none }
    return made
  }
  return { bodies, pose, frames: FRAMES }
}
