// The Sun as a model, cut open. The zones are plates at the cut, behind the skin. The particles in the core are drawn
// far too large, in front of it. What moves, and when, is in sun-motion.ts.
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import {
  BOIL,
  CORE,
  energyAt,
  FOUR,
  FREE,
  type Kind,
  OUT,
  PAIR,
  particlesAt,
  RADIATIVE,
  ROLL,
  rollAt,
  ROLLS,
  SKIN,
  SUN,
  THREE,
  ZIGZAG,
} from './sun-motion.ts'

const { PI, cos, sin, sqrt } = Math

const COLORS = {
  skin: [0xb8430c, 0xcf5a10, 0xe07416, 0xec8f22, 0xf6ad3c],
  spot: 0x3a160a,
  rim: 0x8a3210,
  loop: 0xff6a3d,
  convective: 0xb84a12,
  radiative: 0xdb8420,
  core: 0xffe27a,
  roll: 0xffd27a,
  way: 0x6b3208,
  energy: 0xffffff,
  rays: 0x5a2408,
  proton: 0xd1452f,
  neutron: 0x8d99a3,
  positron: 0xe58ad0,
  neutrino: 0x59b36a,
  gamma: 0xfff27a,
}
const SIZES: Record<Kind, number> = {
  proton: 0.0078,
  neutron: 0.0078,
  positron: 0.0038,
  neutrino: 0.003,
  gamma: 0.005,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name: string, unshaded = true) => {
    const made: Body = { part, name, pieces: [], unshaded }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, crease?: number) =>
      void made.pieces.push({ geometry, surface, color, crease })
  }
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

  // --- Surface: a ball with bright grains, a few dark spots and two loops of gas ---
  const skin = body('surface', 'surface')
  // Small faces in five shades, in patches as uneven as the boiling gas
  const ball = new IcosahedronGeometry(SUN, by(11, 22, 34))
  const from = ball.getAttribute('position')
  const shades: number[][] = COLORS.skin.map(() => [])
  const wave = (x: number, y: number, z: number) =>
    sin(x * 210 + 2 * sin(y * 170)) * cos(y * 190 + 2 * sin(z * 150))
  for (let i = 0; i < from.count; i += 3) {
    const middle = [0, 0, 0]
    for (let k = 0; k < 3; k++)
      for (let axis = 0; axis < 3; axis++) middle[axis]! += from.getComponent(i + k, axis) / 3
    const [x, y, z] = middle as [number, number, number]
    const value =
      0.5 + 0.28 * wave(x, y, z) + 0.16 * wave(2.3 * z, 2.1 * x, 2.2 * y) + 0.3 * (random() - 0.5)
    const list = shades[Math.min(Math.max(Math.floor(value * shades.length), 0), shades.length - 1)]!
    for (let k = 0; k < 3; k++)
      for (let axis = 0; axis < 3; axis++) list.push(from.getComponent(i + k, axis))
  }
  shades.forEach((points, i) => {
    if (!points.length) return
    const faces = new BufferGeometry()
    faces.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
    faces.setAttribute('normal', new BufferAttribute(new Float32Array(points.map((one) => one / SUN)), 3))
    skin(faces, 'rubber', COLORS.skin[i]!, 180)
  })
  const patch = (at: Vector3, radius: number, high: number, color: number, sides: number) =>
    skin(
      new CircleGeometry(radius, sides)
        .translate(0, 0, SUN + high)
        .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), at)),
      'paint',
      color,
    )
  const spots = [
    [0.42, 0.34],
    [0.6, 0.25],
    [-0.5, -0.38],
    [-0.35, 0.62],
  ].map(([x, y]) => new Vector3(x, y, sqrt(1 - x! * x! - y! * y!)))
  spots.forEach((spot, i) => {
    patch(spot, 0.0095 - i * 0.0012, 0.0004, COLORS.rim, by(10, 18, 28))
    patch(spot, 0.0056 - i * 0.0008, 0.0006, COLORS.spot, by(8, 14, 22))
  })
  const loops = body('loop', 'loop')
  for (const [angle, wide, high] of [
    [2.25, 0.2, 1.3],
    [-0.55, 0.13, 1.2],
  ] as const) {
    for (const share of [1, 0.78]) {
      const middle = new Vector3(cos(angle), sin(angle), 0)
      const side = new Vector3(-sin(angle), cos(angle), 0)
      const arc = Array.from({ length: 13 }, (_, i) => {
        const turn = (i / 12) * PI
        return middle
          .clone()
          .multiplyScalar(SUN * (0.965 + (high - 0.965) * share * sin(turn)))
          .addScaledVector(side, SUN * wide * share * cos(turn))
          .setZ(-0.004)
      })
      loops(
        new TubeGeometry(new CatmullRomCurve3(arc), by(16, 40, 64), 0.0021, by(5, 8, 12)),
        'flame',
        COLORS.loop,
      )
    }
  }

  // --- Zones ---
  const plate = (inner: number, outer: number, front: number) => {
    const shape = new Shape().absarc(0, 0, outer * SUN, 0, 2 * PI)
    shape.holes.push(new Path().absarc(0, 0, inner * SUN, 0, 2 * PI, true))
    return new ExtrudeGeometry(shape, {
      depth: 0.004,
      bevelEnabled: false,
      curveSegments: by(32, 64, 110),
    }).translate(0, 0, front - 0.004)
  }
  body('convective', 'convective')(plate(RADIATIVE, SKIN + 0.018, 0.0006), 'paint', COLORS.convective)
  body('radiative', 'radiative')(plate(CORE, RADIATIVE, 0.0012), 'paint', COLORS.radiative)
  body('core', 'core')(
    new SphereGeometry(CORE * SUN, by(24, 48, 80), by(14, 28, 48)).scale(1, 1, 0.35),
    'spark',
    COLORS.core,
  )

  // --- Rolls of gas, each a ring with arrowheads ---
  for (let i = 0; i < ROLLS; i++) {
    const add = body('rolls', `roll-${i}`)
    add(
      new TorusGeometry(ROLL.radius, 0.0011, by(5, 8, 12), by(16, 32, 48)).scale(1, 1, 0.6),
      'paint',
      COLORS.roll,
    )
    for (let k = 0; k < 3; k++) {
      const at = (k / 3) * 2 * PI
      const head = new ConeGeometry(0.0032, 0.0075, by(6, 12, 18))
      if (i % 2 === 0) head.rotateZ(PI)
      add(head.translate(ROLL.radius, 0, 0).rotateZ(at), 'paint', COLORS.roll)
    }
  }

  // --- The way of the energy ---
  const way = body('way', 'way')
  const path = ZIGZAG.map(([x, y]) => new Vector3(x, y, 0.0024))
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1]!, path[i]!]
    const long = a.distanceTo(b)
    if (long < 1e-6) continue
    way(
      new CylinderGeometry(0.0008, 0.0008, long, by(4, 6, 8), 1)
        .applyQuaternion(
          new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize()),
        )
        .translate((a.x + b.x) / 2, (a.y + b.y) / 2, 0.0024),
      'paint',
      COLORS.way,
    )
  }
  const energy = body('energy', 'energy')
  energy(new IcosahedronGeometry(0.0046, by(1, 2, 3)), 'spark', COLORS.energy)
  for (let i = 0; i < 6; i++)
    energy(
      new ConeGeometry(0.0012, 0.0055, by(4, 6, 8)).translate(0, 0.0078, 0).rotateZ((i / 6) * 2 * PI),
      'spark',
      COLORS.rays,
    )

  // --- Particles: one body for each, and a second one for a proton that becomes a neutron ---
  const names = new Map<string, Kind>()
  for (let i = 0; i <= 200; i++)
    for (const { id, kind } of particlesAt(i / 200)) names.set(`${id}-${kind}`, kind)
  for (const [name, kind] of names)
    body(`${kind}s`, name)(
      new SphereGeometry(SIZES[kind], by(10, 24, 40), by(7, 16, 28)),
      kind === 'gamma' ? 'spark' : 'ceramic',
      COLORS[kind],
    )

  const Z = new Vector3(0, 0, 1)
  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {}
    for (let i = 0; i < ROLLS; i++) {
      const at = ((i + 0.5) / ROLLS) * 2 * PI
      made[`roll-${i}`] = {
        position: new Vector3(ROLL.at * cos(at), ROLL.at * sin(at), 0.0024),
        rotation: new Quaternion().setFromAxisAngle(Z, rollAt(phase, i)),
      }
    }
    const light = energyAt(phase)
    made['energy'] = light
      ? { position: new Vector3(light.x, light.y, 0.0065) }
      : { position: new Vector3(ZIGZAG[0]![0], ZIGZAG[0]![1], 0.0065), scale: none }
    const now = new Map(particlesAt(phase).map((one) => [`${one.id}-${one.kind}`, one]))
    for (const name of names.keys()) {
      const one = now.get(name)
      made[name] = one
        ? { position: new Vector3(one.x, one.y, 0.03) }
        : { position: new Vector3(0, 0, 0.03), scale: none }
    }
    return made
  }
  return { bodies, pose, frames: 100, jumps: [PAIR, THREE, FOUR, OUT, BOIL, FREE] }
}
