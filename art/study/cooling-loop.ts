// An air conditioner for a house: the indoor unit on the left, the wall, and the outdoor unit on the right, at about a
// sixth of the real size. All pipes lie in the plane of the cut, so that it shows what flows in them. The way of the
// refrigerant is in cooling-loop-motion.ts.
import { BoxGeometry, ConeGeometry, IcosahedronGeometry, Path, Shape, TorusGeometry, Vector3 } from 'three'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { turned, workshop } from './parts.ts'
import {
  COLD,
  HOT,
  lengthOf,
  pistonAt,
  pointAt,
  PUMP,
  TURNS,
  VALVE,
  WAYS,
  type Way,
} from './cooling-loop-motion.ts'

const { PI, sin, floor, min } = Math
const COLORS = {
  cabinet: 0xd7dbde,
  inside: 0x9aa3aa,
  case: 0xb9b6a9,
  wall: 0xd9c6a5,
  brick: 0xb0664a,
  copper: 0xc97b4a,
  foam: 0x2e3135,
  fin: 0xcfd6da,
  filter: 0xf4f1e6,
  frame: 0xc9a86a,
  blade: 0x3f474e,
  shell: 0x2f3a44,
  motor: 0xb87d3b,
  piston: 0xd8dde1,
  valve: 0xc9a13e,
  pan: 0x7e868c,
  drop: 0x6fb7e8,
  cold: 0x2f7fe0,
  back: 0x7cc0f5,
  hot: 0xe5432e,
  warm: 0xf08a3c,
  warmAir: 0xf0a04b,
  coolAir: 0x5aa9f0,
  hotAir: 0xe2553b,
}
const TUBE = { in: 0.0058, out: 0.0075 }
const DEEP = 0.12
/** The fins leave a slit in the middle, so that the cut runs past them. */
const SLIT = 0.003

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, lathe, bar, pipe } = workshop(tier)
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  const PIPE = by(6, 16, 26)
  const [left, right] = [-0.425, -0.135]

  // --- Indoor unit: warm air goes in at the bottom left and comes out on top ---
  const cabinet = body('cabinet')
  const steel = (...at: Parameters<typeof box>) => cabinet(box(...at), 'paint', COLORS.cabinet)
  const T = 0.005
  steel(left, right, 0, T, -DEEP, DEEP)
  steel(left, left + T, 0.135, 0.5, -DEEP, DEEP)
  steel(left, left + T, T, 0.025, -DEEP, DEEP)
  // Two pipes go through the right side.
  const holed = new Shape()
  holed.moveTo(-DEEP, T)
  holed.lineTo(DEEP, T)
  holed.lineTo(DEEP, 0.5)
  holed.lineTo(-DEEP, 0.5)
  holed.closePath()
  for (const y of [VALVE[1], COLD.rows.at(-1)!])
    holed.holes.push(new Path().absarc(0, y, 0.0125, 0, 2 * PI, true))
  cabinet(
    extruded(holed, T)
      .rotateY(PI / 2)
      .translate(right - T / 2, 0, 0),
    'paint',
    COLORS.cabinet,
  )
  for (const side of [-1, 1]) {
    const [a, b] = [side * DEEP, side * (DEEP - T)].sort((p, q) => p - q) as [number, number]
    steel(left + T, right - T, T, 0.5, a, b)
  }
  const filter = body('filter')
  const FILTER = 0.178
  filter(box(left + T + 0.002, right - T - 0.002, FILTER - 0.006, FILTER - 0.003, -DEEP + 0.008, DEEP - 0.008), 'wood', COLORS.frame) // prettier-ignore
  const folds = by(6, 20, 28)
  for (let i = 0; i < folds; i++) {
    const x = left + 0.014 + ((right - left - 0.028) * (i + 0.5)) / folds
    for (const lean of [-0.5, 0.5])
      filter(new BoxGeometry(0.0016, 0.014, 2 * DEEP - 0.02).rotateZ(lean).translate(x + lean * 0.006, FILTER + 0.004, 0), 'plastic', COLORS.filter) // prettier-ignore
  }

  // --- The fan indoors: a drum with many blades that turns around z ---
  const FAN = { x: (left + right) / 2, y: 0.088, r: 0.056 }
  const blower = body('blower')
  const blades = by(12, 24, 34)
  for (let i = 0; i < blades; i++)
    blower(new BoxGeometry(0.003, 0.017, 0.15).rotateZ(0.5).translate(0, FAN.r, 0).rotateZ((i / blades) * 2 * PI), 'dark-steel', COLORS.blade) // prettier-ignore
  for (const z of [-0.075, 0.075])
    blower(new TorusGeometry(FAN.r, 0.004, by(3, 7, 10), by(12, 36, 56)).translate(0, 0, z), 'dark-steel', COLORS.blade) // prettier-ignore
  blower(bar([0, 0, -0.1], [0, 0, 0.1], 0.007), 'machined', COLORS.piston)
  for (let i = 0; i < 3; i++)
    blower(new BoxGeometry(0.006, 2 * FAN.r, 0.004).rotateZ((i / 3) * PI).translate(0, 0, -0.075), 'dark-steel', COLORS.blade) // prettier-ignore

  // --- Coils: tubes with thin fins ---
  const coil = (part: string, lines: readonly (readonly (readonly [number, number])[])[]) => {
    const made = body(part)
    for (const line of lines) made(pipe(line, TUBE.in, TUBE.out, PIPE), 'brass', COLORS.copper)
    return made
  }
  /** Splits a line where it first crosses `place`: an x, or a y for axis 1. */
  const splitAt = (
    line: readonly (readonly [number, number])[],
    place: number,
    after = 0,
    axis: 0 | 1 = 0,
  ) => {
    const i = line.findIndex(
      (spot, k) => k > after && (spot[axis] - place) * (line[k - 1]![axis] - place) <= 0,
    )
    const spot = (axis ? [line[i]![0], place] : [place, line[i]![1]]) as readonly [number, number]
    return [
      [...line.slice(0, i), spot],
      [spot, ...line.slice(i)],
    ] as const
  }
  const [toCoil, inCold] = splitAt(WAYS.cold, right + 0.002)
  const lastPass = WAYS.back.findLastIndex(([x]) => x < COLD.left + 0.02)
  const [outCold, toPump] = splitAt(WAYS.back, right + 0.002, lastPass)
  const cold = coil('cold-coil', [inCold, outCold])
  // Both are cut on a straight stretch, so that the ends fit.
  const lastTurn = WAYS.warm.findIndex(([x]) => x > HOT.rows[2]! - 1e-6)
  const [inHot, toValve] = splitAt(WAYS.warm, HOT.low - 0.01, lastTurn, 1)
  const firstTurn = WAYS.hot.findIndex(([x]) => x > HOT.rows[0]! - 1e-6)
  const [toHot, throughHot] = splitAt(WAYS.hot, HOT.high - 0.007, firstTurn, 1)
  const hot = coil('hot-coil', [throughHot, inHot])
  const fins = by(10, 30, 44)
  for (let i = 0; i < fins; i++) {
    const x = COLD.left + 0.012 + ((COLD.right - COLD.left - 0.024) * i) / (fins - 1)
    const y = HOT.low + 0.012 + ((HOT.high - HOT.low - 0.024) * i) / (fins - 1)
    for (const side of [-1, 1]) {
      const [near, far] = [side * SLIT, side * (DEEP - 0.022)].sort((p, q) => p - q) as [number, number]
      cold(box(x - 0.0006, x + 0.0006, COLD.rows[0]! - 0.013, COLD.rows.at(-1)! + 0.013, near, far), 'machined', COLORS.fin) // prettier-ignore
      hot(box(HOT.rows[0]! - 0.014, HOT.rows.at(-1)! + 0.014, y - 0.0006, y + 0.0006, near, far), 'machined', COLORS.fin) // prettier-ignore
    }
  }
  const pan = body('pan')
  pan(box(left + 0.03, right - 0.02, 0.262, 0.265, -0.1, 0.1), 'plastic', COLORS.pan)
  for (const [x0, x1] of [
    [left + 0.027, left + 0.03],
    [right - 0.02, right - 0.017],
  ] as const)
    // prettier-ignore
    pan(box(x0, x1, 0.262, 0.276, -0.1, 0.1), 'plastic', COLORS.pan)
  const drops = by(4, 14, 20)
  for (let i = 0; i < drops; i++) {
    const x = COLD.left + 0.01 + ((COLD.right - COLD.left - 0.02) * (i + 0.5)) / drops
    pan(new IcosahedronGeometry(0.0034, by(0, 1, 2)).translate(x, 0.2665 + (i % 3) * 0.0062, -0.012 - ((i * 13) % 5) * 0.012), 'oil', COLORS.drop) // prettier-ignore
  }

  // --- Pipes between the units, and the valve ---
  const suction = body('wide-pipe')
  suction(pipe(toPump, TUBE.in, TUBE.out, PIPE), 'brass', COLORS.copper)
  const y = COLD.rows.at(-1)!
  const wrap = [
    [right + 0.012, y] as const,
    ...toPump.filter(([x, up]) => x > right + 0.02 && x < 0.13 && up < y + 1e-6),
    [0.132, PUMP.in] as const,
  ]
  suction(pipe(wrap, TUBE.out + 0.0003, 0.0115, PIPE), 'rubber', COLORS.foam)
  const liquid = body('thin-pipe')
  liquid(pipe(toValve, TUBE.in, TUBE.out, PIPE), 'brass', COLORS.copper)
  const outlet = body('hot-pipe')
  outlet(pipe(toHot, TUBE.in, TUBE.out, PIPE), 'brass', COLORS.copper)
  const valve = body('valve')
  valve(pipe(toCoil, TUBE.in, TUBE.out, PIPE), 'brass', COLORS.copper)
  // Two halves with a narrow hole between them
  const [vx, vy] = VALVE
  valve(lathe([[0.0016, -0.004], [0.0125, -0.004], [0.0125, 0.004], [0.0016, 0.004], [0.0016, -0.004]], by(8, 24, 36)).rotateZ(PI / 2).translate(vx, vy, 0), 'brass', COLORS.valve) // prettier-ignore
  valve(lathe([[TUBE.in, -0.0125], [0.0125, -0.0125], [0.0125, 0.0125], [TUBE.in, 0.0125], [TUBE.in, -0.0125]], by(8, 24, 36)).rotateZ(PI / 2).translate(vx, vy, 0), 'brass', COLORS.valve) // prettier-ignore
  valve(bar([vx, vy + 0.012, 0], [vx, vy + 0.027, 0], 0.006), 'brass', COLORS.valve)
  valve(bar([vx, vy + 0.027, 0], [vx, vy + 0.033, 0], 0.015), 'machined', COLORS.valve)

  // --- Wall of the house ---
  const wall = body('wall')
  const slab = (thick: number, x: number, color: number) => {
    const face = new Shape()
    face.moveTo(-0.15, 0)
    face.lineTo(0.15, 0)
    face.lineTo(0.15, 0.5)
    face.lineTo(-0.15, 0.5)
    face.closePath()
    for (const y of [0.026, COLD.rows.at(-1)!])
      face.holes.push(new Path().absarc(0, y, 0.0135, 0, 2 * PI, true))
    wall(
      extruded(face, thick)
        .rotateY(PI / 2)
        .translate(x, 0, 0),
      'paint',
      color,
    )
  }
  slab(0.014, -0.008, COLORS.wall)
  slab(0.014, 0.0065, COLORS.brick)

  // --- Outdoor unit ---
  const [near, far] = [0.135, 0.45]
  const HIGH = 0.3
  const shell = body('case')
  const metal = (...at: Parameters<typeof box>) => shell(box(...at), 'paint', COLORS.case)
  metal(near, far, 0, 0.006, -DEEP - 0.02, DEEP + 0.02)
  for (const z of [-DEEP - 0.02, DEEP + 0.014]) {
    for (const x of [near, far - 0.012]) metal(x, x + 0.012, 0.006, HIGH, z, z + 0.006)
    const slats = by(5, 11, 14)
    for (let i = 0; i < slats; i++) {
      const y = 0.03 + (i * 0.22) / (slats - 1)
      metal(near + 0.012, far - 0.012, y, y + 0.008, z + 0.001, z + 0.005)
    }
  }
  const slats = by(5, 11, 14)
  for (let i = 0; i < slats; i++) {
    const y = 0.03 + (i * 0.22) / (slats - 1)
    metal(far - 0.005, far - 0.001, y, y + 0.008, -DEEP - 0.013, DEEP + 0.013)
  }
  const side = new Shape()
  side.moveTo(-DEEP - 0.013, 0.006)
  side.lineTo(DEEP + 0.013, 0.006)
  side.lineTo(DEEP + 0.013, HIGH)
  side.lineTo(-DEEP - 0.013, HIGH)
  side.closePath()
  side.holes.push(new Path().absarc(0, PUMP.in, 0.0135, 0, 2 * PI, true))
  side.holes.push(new Path().absarc(0, 0.026, 0.0095, 0, 2 * PI, true))
  shell(
    extruded(side, 0.005)
      .rotateY(PI / 2)
      .translate(near + 0.0025, 0, 0),
    'paint',
    COLORS.case,
  )
  const top = new Shape()
  const [mx, mz] = [(near + far) / 2, 0]
  top.moveTo(near, -DEEP - 0.02)
  top.lineTo(far, -DEEP - 0.02)
  top.lineTo(far, DEEP + 0.02)
  top.lineTo(near, DEEP + 0.02)
  top.closePath()
  top.holes.push(new Path().absarc(mx, mz, 0.115, 0, 2 * PI, true))
  shell(
    extruded(top, 0.008)
      .rotateX(PI / 2)
      .translate(0, HIGH + 0.0045, 0),
    'paint',
    COLORS.case,
  )
  const rings = by(3, 5, 6)
  for (let i = 1; i <= rings; i++)
    shell(new TorusGeometry((0.115 * i) / rings, 0.0016, by(3, 5, 7), by(13, 40, 60)).rotateX(PI / 2).translate(mx, HIGH + 0.006, 0), 'dark-steel', COLORS.blade) // prettier-ignore
  for (let i = 0; i < 4; i++)
    shell(box(-0.115, 0.115, -0.0012, 0.0012, -0.0015, 0.0015).rotateY((i / 4) * PI + 0.39).translate(mx, HIGH + 0.0045, 0), 'dark-steel', COLORS.blade) // prettier-ignore
  const fan = body('fan')
  for (let i = 0; i < 4; i++)
    fan(new BoxGeometry(0.082, 0.0025, 0.05).rotateX(-0.42).translate(0.06, 0, 0).rotateY((i / 4) * 2 * PI), 'dark-steel', COLORS.blade) // prettier-ignore
  fan(bar([0, -0.011, 0], [0, 0.009, 0], 0.02), 'dark-steel', COLORS.blade)

  // --- Compressor: a closed pot with a motor below and a piston above ---
  const pump = body('compressor')
  const R = 0.047
  const [pl, ph] = [PUMP.low, PUMP.high]
  pump(lathe([[0, pl], [R - 0.008, pl], [R, pl + 0.01], [R, ph - 0.014], [R - 0.012, ph], [0.0085, ph + 0.002], [0.0085, ph - 0.002], [R - 0.014, ph - 0.004], [R - 0.004, ph - 0.016], [R - 0.004, pl + 0.011], [R - 0.01, pl + 0.004], [0, pl + 0.004], [0, pl]], by(16, 44, 72)).translate(PUMP.x, 0, 0), 'paint', COLORS.shell) // prettier-ignore
  for (const [dx, z] of [
    [-0.035, 0.028],
    [0.035, 0.028],
    [0, -0.045],
  ] as const)
    // prettier-ignore
    pump(bar([PUMP.x + dx, 0.006, z], [PUMP.x + dx, pl + 0.006, z], 0.006), 'rubber', COLORS.foam)
  const works = body('motor')
  works(lathe([[0.012, pl + 0.012], [0.036, pl + 0.012], [0.036, pl + 0.05], [0.012, pl + 0.05], [0.012, pl + 0.012]], by(12, 36, 56)).translate(PUMP.x, 0, 0), 'brass', COLORS.motor) // prettier-ignore
  works(lathe([[0.0162, pl + 0.064], [0.022, pl + 0.064], [0.022, ph - 0.01], [0.0162, ph - 0.01], [0.0162, pl + 0.064]], by(12, 36, 56)).translate(PUMP.x, 0, 0), 'cast', COLORS.inside) // prettier-ignore
  const piston = body('piston')
  piston(bar([0, 0, 0], [0, 0.012, 0], 0.0158, 0.0158, by(14, 30, 44)), 'machined', COLORS.piston)
  piston(bar([0, -0.026, 0], [0, 0, 0], 0.004), 'machined', COLORS.piston)

  // --- Refrigerant. Liquid fills the pipe. Gas is drawn as balls that are close together where the pressure is high. ---
  const FIT = TUBE.in - 0.0005
  const chain = (way: Way, pitch: number, r: number, laps: number, color: number) => {
    const line = WAYS[way]
    const full = lengthOf(line)
    const count = floor(full / pitch)
    const step = full / count
    const spots = Array.from({ length: count + 1 }, (_, i) => pointAt(line, min(i * step, full - 1e-6)))
    const made = body('refrigerant', way, true)
    for (const [x, y] of spots.slice(0, count))
      made(new IcosahedronGeometry(r, by(0, 1, 2)).translate(x, y, 0), 'plastic', color, { smooth: tier !== 'low' }) // prettier-ignore
    const one: Body = bodies.at(-1)!
    one.laps = laps
    one.morphs = [
      (point) => {
        let [best, at] = [Infinity, 0]
        for (let i = 0; i < count; i++) {
          const far = (point.x - spots[i]![0]) ** 2 + (point.y - spots[i]![1]) ** 2
          if (far < best) [best, at] = [far, i]
        }
        const [a, b] = [spots[at]!, spots[at + 1]!]
        return new Vector3(point.x + b[0] - a[0], point.y + b[1] - a[1], point.z)
      },
    ]
  }
  chain('back', 0.021, 0.0034, 24, COLORS.back)
  chain('hot', 0.0085, 0.0031, 24, COLORS.hot)
  const fluid = (way: Way, color: number) =>
    body('refrigerant', `${way}-liquid`, true)(pipe(WAYS[way], 0, FIT, PIPE), 'oil', color)
  fluid('warm', COLORS.warm)
  fluid('cold', COLORS.cold)
  // Bubbles show which way the cold liquid runs, and that it begins to boil.
  chain('cold', 0.024, 0.0022, 14, 0xe8f6ff)

  // --- Arrows for the air ---
  const arrows = (name: string, from: Vector3, to: Vector3, color: number, z: number) => {
    const way = to.clone().sub(from)
    const [length, along] = [way.length(), way.clone().normalize()]
    const made = body('air', name, true)
    const spin = turned('z', Math.atan2(along.y, along.x) - PI / 2)
    const count = Math.max(1, Math.round(length / 0.045))
    for (let i = 0; i < count; i++)
      for (const depth of [-z, z])
        made(
          new ConeGeometry(0.011, 0.026, by(6, 12, 18))
            .applyQuaternion(spin)
            .translate(...from.clone().addScaledVector(way, (i + 0.5) / count).setZ(depth).toArray()), // prettier-ignore
          'plastic',
          color,
        )
  }
  arrows('air-in', new Vector3(-0.53, 0.08, 0), new Vector3(-0.44, 0.08, 0), COLORS.warmAir, 0.045)
  arrows('air-out', new Vector3(-0.28, 0.43, 0), new Vector3(-0.28, 0.6, 0), COLORS.coolAir, 0.045)
  arrows('outside-in', new Vector3(0.54, 0.15, 0), new Vector3(0.46, 0.15, 0), COLORS.warmAir, 0.06)
  arrows('outside-out', new Vector3(mx, 0.33, 0), new Vector3(mx, 0.46, 0), COLORS.hotAir, 0.045)

  const pose = (phase: number): Record<string, Pose> => {
    const sway = 0.008 * sin(phase * 10 * 2 * PI)
    return {
      blower: {
        position: new Vector3(FAN.x, FAN.y, 0),
        rotation: turned('z', -phase * TURNS.blower * 2 * PI),
      },
      fan: {
        position: new Vector3(mx, HIGH - 0.022, 0),
        rotation: turned('y', phase * TURNS.fan * 2 * PI),
      },
      piston: { position: new Vector3(PUMP.x, pl + 0.07 + 0.03 * pistonAt(phase), 0) },
      'air-in': { position: new Vector3(sway, 0, 0) },
      'air-out': { position: new Vector3(0, sway, 0) },
      'outside-in': { position: new Vector3(-sway, 0, 0) },
      'outside-out': { position: new Vector3(0, sway, 0) },
    }
  }
  return { bodies, pose, frames: 240 }
}
