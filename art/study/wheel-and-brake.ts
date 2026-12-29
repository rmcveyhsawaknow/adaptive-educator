// The front wheel of a car with its disc brake, in its real size. The axle lies along x, and the outside of the car is
// on the right. The caliper sits on top, so that the cut through the axle shows its piston. How it moves is in
// wheel-and-brake-motion.ts.
import { BoxGeometry, Path, Shape, Vector3, type BufferGeometry } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { smoothPath, turned, workshop } from './parts.ts'
import { AWAY, awayAt, GAP, looseAt, pressedAt, turnsAt } from './wheel-and-brake-motion.ts'

const { PI, cos, sin } = Math
const COLORS = {
  tire: 0x2b2d30,
  rim: 0xb8bec4,
  valve: 0x1b1d1f,
  nut: 0xd0a441,
  steel: 0xa3aaae,
  hub: 0x7d868d,
  disc: 0xb3b9bd,
  knuckle: 0x59626a,
  caliper: 0xc4472f,
  piston: 0xd9dee2,
  pad: 0x4a3f38,
  plate: 0x6b7379,
  fluid: 0xe0a83a,
  hose: 0x222426,
}
const NUTS = 5
/** From the middle of the wheel to a stud. */
const CIRCLE = 0.057

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, lathe, bar, tube, block } = workshop(tier)
  const SIDES = by(21, 60, 104)
  /** Turned around the axle. The outline is a list of radius and place on the axle. */
  const round = (outline: readonly (readonly [number, number])[], sides = SIDES) =>
    lathe(outline, sides).rotateZ(-PI / 2)
  const ring = (inner: number, outer: number, x0: number, x1: number, sides = SIDES) =>
    round([[inner, x0], [outer, x0], [outer, x1], [inner, x1], [inner, x0]], sides) // prettier-ignore
  /** A flat shape that faces along the axle, from `x0` to `x1`. */
  const plate = (shape: Shape, x0: number, x1: number, bevel = 0, curve = by(5, 10, 16)): BufferGeometry =>
    extruded(shape, x1 - x0, bevel, curve)
      .rotateY(PI / 2)
      .translate((x0 + x1) / 2, 0, 0)
  const disk = (radius: number, holes: readonly (readonly [number, number, number])[]) => {
    const shape = new Shape().absarc(0, 0, radius, 0, 2 * PI, false)
    for (const [r, x, y] of holes) shape.holes.push(new Path().absarc(x, y, r, 0, 2 * PI, true))
    return shape
  }
  /** Places around the axle. The first one is on top. */
  const around = (count: number, radius: number, shift = 0) =>
    Array.from({ length: count }, (_, i) => {
      const at = PI / 2 + ((i + shift) / count) * 2 * PI
      return [radius * cos(at), radius * sin(at)] as const
    })
  const studs = around(NUTS, CIRCLE)

  // --- Tire: a hollow body that is open to the rim ---
  const MID = -0.045
  const tire = body('tire')
  const groove = (x: number): [number, number][] => [
    [0.316, x - 0.005],
    [0.3085, x - 0.004],
    [0.3085, x + 0.004],
    [0.316, x + 0.005],
  ]
  const outside: [number, number][] = [
    [0.2, -0.083],
    [0.215, -0.09],
    [0.255, -0.1015],
    [0.29, -0.098],
    [0.307, -0.09],
    [0.3135, -0.08],
    ...groove(-0.05),
    ...groove(-0.0165),
    ...groove(0.0165),
    ...groove(0.05),
    [0.3135, 0.08],
    [0.307, 0.09],
    [0.29, 0.098],
    [0.255, 0.1015],
    [0.215, 0.09],
    [0.2, 0.083],
  ]
  const inside: [number, number][] = [
    [0.2, 0.066],
    [0.216, 0.078],
    [0.255, 0.0925],
    [0.285, 0.088],
    [0.302, 0.07],
    [0.302, -0.07],
    [0.285, -0.088],
    [0.255, -0.0925],
    [0.216, -0.078],
    [0.2, -0.066],
    [0.2, -0.083],
  ]
  tire(round([...outside, ...inside].map(([r, x]) => [r, x + MID] as const)), 'rubber', COLORS.tire, { crease: 28 }) // prettier-ignore
  // Short grooves across both shoulders of the tread
  const blocks = by(0, 40, 64)
  for (let i = 0; i < blocks; i++)
    for (const side of [-1, 1])
      tire(
        new BoxGeometry(0.022, 0.0016, 0.005)
          .translate(MID + side * 0.066, 0.3143, 0)
          .rotateX((i / blocks) * 2 * PI),
        'rubber',
        0x17181a,
      )

  // --- Wheel: the barrel that holds the tire, and the plate that is bolted to the hub ---
  const rim = body('rim')
  const barrel: [number, number][] = [
    [0.216, -0.0865],
    [0.216, -0.0835],
    [0.2, -0.082],
    [0.1985, -0.055],
    [0.182, -0.045],
    [0.182, 0.018],
    [0.1985, 0.03],
    [0.2, 0.082],
    [0.216, 0.0835],
    [0.216, 0.0865],
  ]
  const under = barrel.map(([r, x]) => [r - 0.0035, x] as [number, number]).reverse()
  const barrelLine = [...barrel, ...under, barrel[0]!].map(([r, x]) => [r, x + MID] as const)
  rim(round(barrelLine), 'paint', COLORS.rim, { crease: 40 })
  const wide = around(10, 0.128, 0.5)
  rim(plate(disk(0.158, [[0.0325, 0, 0], ...studs.map(([x, y]) => [0.0075, x, y] as const), ...wide.map(([x, y]) => [0.0165, x, y] as const)]), 0, 0.0055, 0.0008, by(6, 12, 20)), 'paint', COLORS.rim) // prettier-ignore
  rim(round([[0.1575, 0], [0.1815, 0.01], [0.1965, 0.02], [0.1965, 0.0255], [0.18, 0.0155], [0.1575, 0.0055], [0.1575, 0]]), 'paint', COLORS.rim) // prettier-ignore
  const valve = body('valve')
  const [vx, vy] = [0.187 * sin(1.1), 0.187 * cos(1.1)]
  valve(bar([0.012, vy, vx], [0.045, vy * 0.95, vx * 0.95], 0.0045), 'rubber', COLORS.valve)
  valve(bar([0.045, vy * 0.95, vx * 0.95], [0.055, vy * 0.94, vx * 0.94], 0.0055), 'rubber', COLORS.valve)

  // --- Nuts, each around its own stud. Each is drawn on the axle and moved to its place. ---
  const hex = new Shape()
  for (let i = 0; i < 6; i++) {
    const at = (i / 6) * 2 * PI + PI / 6
    if (i) hex.lineTo(0.011 * cos(at), 0.011 * sin(at))
    else hex.moveTo(0.011 * cos(at), 0.011 * sin(at))
  }
  hex.closePath()
  hex.holes.push(new Path().absarc(0, 0, 0.0062, 0, 2 * PI, true))
  studs.forEach((_, i) => {
    const nut = body('nuts', `nut-${i + 1}`)
    nut(plate(hex, 0.0095, 0.0225, 0.0006), 'brass', COLORS.nut)
    nut(ring(0.0062, 0.0108, 0.0056, 0.0097, by(12, 20, 32)), 'brass', COLORS.nut)
  })

  // --- Hub with its studs and the shaft that drives it ---
  const stud = body('studs')
  for (const [z, y] of studs) {
    stud(bar([-0.022, y, z], [0.031, y, z], 0.0055), 'machined', COLORS.steel)
    stud(bar([-0.026, y, z], [-0.022, y, z], 0.0085), 'machined', COLORS.steel)
    const rings = by(0, 9, 14)
    for (let k = 0; k < rings; k++) {
      const x = 0.0075 + (k * 0.022) / rings
      stud(ring(0.005, 0.006, x, x + 0.0009, by(10, 14, 22)).translate(0, y, z), 'machined', COLORS.steel)
    }
  }
  const hub = body('hub')
  hub(plate(disk(0.068, studs.map(([x, y]) => [0.0056, x, y] as const)), -0.0215, -0.0072, 0.0008), 'machined', COLORS.hub) // prettier-ignore
  hub(round([[0, 0.012], [0.0275, 0.012], [0.0305, 0.009], [0.0305, -0.0072], [0, -0.0072], [0, 0.012]]), 'machined', COLORS.hub) // prettier-ignore
  hub(bar([-0.0215, 0, 0], [-0.105, 0, 0], 0.021), 'machined', COLORS.hub)
  hub(bar([-0.105, 0, 0], [-0.18, 0, 0], 0.013), 'dark-steel', COLORS.knuckle)

  // --- Brake disc: a hat between hub and wheel, and two faces with vanes for the air between them ---
  const disc = body('disc')
  const FACE = { out: -0.044, in: -0.068 }
  disc(plate(disk(0.0765, [[0.0312, 0, 0], ...studs.map(([x, y]) => [0.0066, x, y] as const)]), -0.0066, -0.0003, 0.0004), 'machined', COLORS.disc) // prettier-ignore
  disc(ring(0.0705, 0.0765, FACE.in + 0.016, -0.0062), 'machined', COLORS.disc)
  disc(ring(0.0705, 0.14, FACE.out - 0.008, FACE.out), 'machined', COLORS.disc)
  disc(ring(0.083, 0.14, FACE.in, FACE.in + 0.008), 'machined', COLORS.disc)
  const vanes = by(12, 30, 40)
  for (let i = 0; i < vanes; i++)
    disc(
      new BoxGeometry(0.0084, 0.052, 0.005)
        .translate((FACE.out + FACE.in) / 2, 0.111, 0)
        .rotateX((i / vanes) * 2 * PI),
      'machined',
      COLORS.disc,
    )

  // --- What does not turn: the knuckle with the bearing, and the bracket for the caliper ---
  const knuckle = body('knuckle')
  knuckle(ring(0.0215, 0.05, -0.095, -0.03), 'cast', COLORS.knuckle)
  for (const side of [-1, 1]) {
    knuckle(bar([-0.085, 0.03, side * 0.035], [-0.085, 0.112, side * 0.066], 0.011), 'cast', COLORS.knuckle)
    knuckle(block(0.02, 0.036, 0.016, 0.004).translate(-0.085, 0.118, side * 0.068), 'cast', COLORS.knuckle)
  }
  knuckle(bar([-0.075, -0.03, 0], [-0.09, -0.12, 0], 0.013, 0.01), 'cast', COLORS.knuckle)

  // --- Caliper, piston, pads and fluid ---
  const Y = 0.114
  const BORE = { radius: 0.024, from: -0.128 }
  const PAD = { thick: 0.011, back: 0.005 }
  const caliper = body('caliper')
  const housing = new Shape()
  housing.moveTo(-0.046, Y - 0.031)
  housing.lineTo(0.046, Y - 0.031)
  housing.lineTo(0.05, Y + 0.03)
  housing.lineTo(0.036, Y + 0.05)
  housing.lineTo(-0.036, Y + 0.05)
  housing.lineTo(-0.05, Y + 0.03)
  housing.closePath()
  const cylinder = new Shape(housing.getPoints())
  cylinder.holes.push(new Path().absarc(0, Y, BORE.radius + 0.0003, 0, 2 * PI, true))
  caliper(plate(cylinder, BORE.from, -0.0895, 0.0015), 'paint', COLORS.caliper)
  caliper(plate(housing, BORE.from - 0.009, BORE.from + 0.0002, 0.0015), 'paint', COLORS.caliper)
  caliper(block(0.0895 - 0.014, 0.0185, 0.074, 0.003).translate((-0.0895 - 0.014) / 2, Y + 0.0405, 0), 'paint', COLORS.caliper) // prettier-ignore
  for (const side of [-1, 1])
    caliper(block(0.0125, 0.066, 0.03, 0.002).translate(-0.0205, Y + 0.0165, side * 0.022), 'paint', COLORS.caliper) // prettier-ignore
  const face = (from: number, to: number) => {
    const shape = new Shape()
    const half = 0.38
    shape.absarc(0, 0, to, PI / 2 - half, PI / 2 + half, false)
    shape.absarc(0, 0, from, PI / 2 + half, PI / 2 - half, true)
    shape.closePath()
    return shape
  }
  const inner = body('pads', 'inner-pad')
  const start = FACE.in - GAP
  inner(plate(face(0.09, 0.137), start - PAD.thick, start), 'ceramic', COLORS.pad)
  inner(
    plate(face(0.088, 0.139), start - PAD.thick - PAD.back, start - PAD.thick),
    'dark-steel',
    COLORS.plate,
  )
  const outer = body('pads', 'outer-pad')
  const end = FACE.out + GAP
  outer(plate(face(0.09, 0.137), end, end + PAD.thick), 'ceramic', COLORS.pad)
  outer(plate(face(0.088, 0.139), end + PAD.thick, end + PAD.thick + PAD.back - 0.0008), 'dark-steel', COLORS.plate) // prettier-ignore
  const REST = -0.112
  const piston = body('piston')
  const tip = start - PAD.thick - PAD.back
  piston(round([[0, REST], [0.0238, REST], [0.0238, tip], [0.019, tip], [0.019, REST + 0.008], [0, REST + 0.008], [0, REST]], by(20, 40, 64)).translate(0, Y, 0), 'machined', COLORS.piston) // prettier-ignore
  // The fluid is drawn one meter long, and the pose makes it as long as the space behind the piston.
  const fluid = body('fluid', 'fluid')
  fluid(bar([0, 0, 0], [1, 0, 0], 0.0236, 0.0236, by(20, 40, 64)), 'oil', COLORS.fluid)
  const hose = body('hose')
  const way = smoothPath([[BORE.from - 0.007, Y + 0.012, 0], [-0.152, Y + 0.013, 0], [-0.168, Y - 0.012, 0.006], [-0.173, Y - 0.05, 0.02], [-0.176, 0.02, 0.03]]) // prettier-ignore
  hose(tube(way, 0.0062), 'rubber', COLORS.hose)
  hose(bar([BORE.from - 0.0165, Y + 0.012, 0], [BORE.from - 0.009, Y + 0.012, 0], 0.0095, 0.0095, 6), 'brass', COLORS.nut) // prettier-ignore

  const pose = (phase: number): Record<string, Pose> => {
    const spin = turned('x', turnsAt(phase) * 2 * PI)
    const pressed = pressedAt(phase) * GAP
    const out = awayAt(phase) * AWAY.wheel
    const turning = () => ({ rotation: spin.clone() })
    const wheel = () => ({ rotation: spin.clone(), position: new Vector3(out, 0, 0) })
    const slid = () => ({ position: new Vector3(-pressed, 0, 0) })
    const poses: Record<string, Pose> = {
      tire: wheel(),
      rim: wheel(),
      valve: wheel(),
      studs: turning(),
      hub: turning(),
      disc: turning(),
      caliper: slid(),
      'outer-pad': slid(),
      hose: slid(),
      'inner-pad': { position: new Vector3(pressed, 0, 0) },
      piston: { position: new Vector3(pressed, 0, 0) },
      fluid: {
        position: new Vector3(BORE.from + 0.0003 - pressed, Y, 0),
        scale: new Vector3(REST - 0.0002 - BORE.from - 0.0003 + 2 * pressed, 1, 1),
      },
    }
    studs.forEach(([z, y], i) => {
      const loose = looseAt(phase, i)
      const screw = turned('x', loose * 1.5 * 2 * PI)
      const x = loose * AWAY.nuts + out
      poses[`nut-${i + 1}`] = {
        position: new Vector3(x, y, z).applyQuaternion(spin),
        rotation: spin.clone().multiply(screw),
      }
    })
    return poses
  }
  return { bodies, pose, frames: 200 }
}
