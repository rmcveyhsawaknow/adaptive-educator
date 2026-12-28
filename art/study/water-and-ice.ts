// A small piece of ice, about a millionth of a millimeter wide, made as large as a melon. Its molecules melt into liquid
// water and freeze again. Where they are is in water-ice-motion.ts.
import {
  Color,
  CylinderGeometry,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import {
  BONDS,
  CHANNEL,
  giver,
  holds,
  LIQUID,
  liquid,
  NEIGHBORS,
  RING,
  shake,
  SHAKES,
  SOLID,
  type Molecule,
  type Point,
} from './water-ice-motion.ts'

/** One ångström in meters. */
const U = 0.0145
const COLORS = {
  oxygen: 0xc8382c,
  hydrogen: 0xf1f1ec,
  arm: 0xb9b4a8,
  pair: 0xe9c04a,
  bond: 0x2f86c9,
  mine: 0x0f5fa8,
  ring: 0x3f9a58,
  channel: 0x8fd3a4,
  minus: 0xd1543f,
  middle: 0xdfe0dc,
  plus: 0x4b83c4,
}
/** Radii in ångströms. The clouds are drawn smaller than they are, so that one molecule can be told from the next. */
const R = { oxygen: 0.42, hydrogen: 0.25, arm: 0.09, cloud: 1.3, cloudH: 0.78 }

const v = (p: Point) => new Vector3(...p).multiplyScalar(U)

export function build(tier: Tier): StudySource {
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  /** The middle molecule is seen large, so its shapes are finer. */
  const ball = (radius: number, fine: boolean) =>
    new SphereGeometry(
      radius * U,
      fine ? by(16, 36, 64) : by(radius < R.oxygen ? 5 : 7, 12, 24),
      fine ? by(10, 24, 44) : by(radius < R.oxygen ? 3 : 4, 8, 17),
    )
  const rod = (from: Vector3, to: Vector3, radius: number, sides = by(4, 8, 14), open = false) => {
    const along = to.clone().sub(from)
    return new CylinderGeometry(radius * U, radius * U, along.length(), sides, 1, open).applyMatrix4(
      new Matrix4().compose(
        from.clone().add(to).multiplyScalar(0.5),
        new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.normalize()),
        new Vector3(1, 1, 1),
      ),
    )
  }

  /** How a point that belongs to a molecule moves when the molecule goes from its place in ice to that in the liquid. */
  const carry = (from: Molecule, to: Molecule) => {
    const frame = ({ oxygen, hydrogens }: Molecule) => {
      const [a, b] = hydrogens.map((h) => v(h).sub(v(oxygen)).normalize()) as [Vector3, Vector3]
      const x = a.clone().add(b).normalize()
      const z = a.clone().cross(b).normalize()
      return new Matrix4().makeBasis(x, z.clone().cross(x), z).setPosition(v(oxygen))
    }
    const move = frame(to).multiply(frame(from).invert())
    return (p: Vector3) => p.clone().applyMatrix4(move)
  }
  const moves = SOLID.map((one, i) => carry(one, LIQUID[i]!))

  // A body holds pieces of many molecules, and each point has to know its own. The pieces are made far apart in a
  // list, so the way of a point is found by its place
  const bodies: Body[] = []
  type Way = { melt(p: Vector3): Vector3; shake(p: Vector3): Vector3 }
  const body = (part: string, name: string, unshaded = false) => {
    const ways = new Map<string, Way>()
    const key = (p: Vector3) =>
      p
        .toArray()
        .map((x) => Math.round(x * 2e6))
        .join()
    // The normals are found from points close beside a point, which are asked for right after it
    let last: Way | undefined
    const find = (p: Vector3) => {
      last = ways.get(key(p)) ?? last
      if (!last) throw new Error(`${name}: a point without a molecule`)
      return last
    }
    const made: Body = {
      part,
      name,
      pieces: [],
      unshaded,
      morphs: [(p) => find(p).melt(p), (p) => find(p).shake(p)],
    }
    bodies.push(made)
    return (
      geometry: BufferGeometry,
      surface: Surface,
      color: number,
      way: Way,
      more: Partial<Piece> = {},
    ) => {
      const { position } = geometry.attributes
      for (let i = 0; i < position.count; i++)
        ways.set(key(new Vector3().fromBufferAttribute(position, i)), way)
      made.pieces.push({ geometry, surface, color, ...more })
    }
  }
  const wayOf = (i: number): Way => {
    const push = v(SHAKES[i]!)
    return { melt: moves[i]!, shake: (p) => p.clone().add(push) }
  }

  // --- Electron clouds: one smooth skin around the three atoms, red where it is negative and blue where it is positive
  const cloud = (i: number, fine: boolean) => {
    const { oxygen, hydrogens } = SOLID[i]!
    const middle = v(oxygen)
    const arms = hydrogens.map((h) => v(h).sub(middle))
    const geometry = new IcosahedronGeometry(1, by(fine ? 4 : 1, fine ? 12 : 4, fine ? 26 : 10))
    const { position } = geometry.attributes
    const ray = new Vector3()
    for (let k = 0; k < position.count; k++) {
      ray.fromBufferAttribute(position, k).normalize()
      // The farthest of the three balls along this ray, with soft seams
      const reach = [R.cloud * U]
      for (const arm of arms) {
        const along = ray.dot(arm)
        const inside = along * along - arm.lengthSq() + (R.cloudH * U) ** 2
        if (inside > 0 && along > 0) reach.push(along + Math.sqrt(inside))
      }
      const sharp = 9 / U
      const long = Math.log(reach.reduce((sum, r) => sum + Math.exp(r * sharp), 0)) / sharp
      ray.multiplyScalar(long).add(middle)
      position.setXYZ(k, ray.x, ray.y, ray.z)
    }
    geometry.computeVertexNormals()
    const out = arms[0]!.clone().add(arms[1]!).normalize()
    const [minus, zero, plus] = [COLORS.minus, COLORS.middle, COLORS.plus].map((c) => new Color(c))
    const tint = (p: Vector3, target: Color) => {
      const near = Math.min(...arms.map((arm) => p.distanceTo(middle.clone().add(arm)))) / U
      const side = p.clone().sub(middle).dot(out) / U
      const charge =
        near < 1.25 ? Math.min(1, (1.25 - near) / 0.4) : Math.max(-1, Math.min(0, (side - 0.35) / 1.1))
      return target.copy(zero!).lerp(charge > 0 ? plus! : minus!, Math.abs(charge) * 0.95)
    }
    return { geometry, tint }
  }
  const one = body('middle-cloud', 'middle-cloud')
  const first = cloud(0, true)
  one(first.geometry, 'plastic', COLORS.middle, wayOf(0), { tint: first.tint, crease: 180 })
  const all = body('clouds', 'clouds')
  for (let i = 1; i < SOLID.length; i++) {
    const { geometry, tint } = cloud(i, false)
    all(geometry, 'plastic', COLORS.middle, wayOf(i), { tint, crease: 180 })
  }

  // --- The middle molecule ---
  const water = SOLID[0]!
  const nucleus = body('oxygen', 'oxygen')
  nucleus(
    ball(R.oxygen, true).translate(...v(water.oxygen).toArray()),
    'plastic',
    COLORS.oxygen,
    wayOf(0),
    { smooth: true },
  )
  const light = body('hydrogens', 'hydrogens')
  const joints = body('covalent-bonds', 'covalent-bonds')
  for (const h of water.hydrogens) {
    light(ball(R.hydrogen, true).translate(...v(h).toArray()), 'plastic', COLORS.hydrogen, wayOf(0), {
      smooth: true,
    })
    joints(rod(v(water.oxygen), v(h), R.arm, by(7, 14, 22)), 'plastic', COLORS.arm, wayOf(0))
  }
  const lone = body('lone-pairs', 'lone-pairs')
  for (const way of water.pairs) {
    const lobe = ball(0.27, true).scale(1, 1.45, 1)
    lobe.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...way)))
    lobe.translate(...v(way).multiplyScalar(0.72).toArray())
    lone(lobe, 'plastic', COLORS.pair, wayOf(0), { smooth: true })
  }

  // --- The other molecules ---
  const four = body('neighbors', 'neighbors')
  const rest = body('other-molecules', 'other-molecules')
  for (let i = 1; i < SOLID.length; i++) {
    const add = NEIGHBORS.includes(i) ? four : rest
    const { oxygen, hydrogens } = SOLID[i]!
    add(ball(R.oxygen, false).translate(...v(oxygen).toArray()), 'plastic', COLORS.oxygen, wayOf(i), {
      smooth: true,
    })
    for (const h of hydrogens) {
      add(ball(R.hydrogen, false).translate(...v(h).toArray()), 'plastic', COLORS.hydrogen, wayOf(i), {
        smooth: true,
      })
      add(rod(v(oxygen), v(h), R.arm, by(4, 7, 12), true), 'plastic', COLORS.arm, wayOf(i))
    }
  }

  // --- Lines between molecules. When a bond breaks, its dashes shrink to nothing in the middle ---
  /** Moves a piece between two points that each belong to a molecule. */
  const link = (
    from: Vector3,
    to: Vector3,
    after: readonly [Vector3, Vector3] | undefined,
    push: readonly [Vector3, Vector3],
  ): Way => {
    const along = to.clone().sub(from)
    const long = along.length()
    along.normalize()
    const middle = from.clone().add(to).multiplyScalar(0.5)
    const share = (p: Vector3) => p.clone().sub(from).dot(along) / long
    return {
      melt: (p) => {
        if (!after) return middle.clone().add(p.clone().sub(middle).multiplyScalar(0.001))
        const t = share(p)
        const beside = p.clone().sub(from.clone().addScaledVector(along, t * long))
        const now = after[1].clone().sub(after[0])
        const turn = new Quaternion().setFromUnitVectors(along, now.clone().normalize())
        return after[0].clone().addScaledVector(now, t).add(beside.applyQuaternion(turn))
      },
      shake: (p) => p.clone().add(push[0].clone().lerp(push[1], share(p))),
    }
  }
  const mine = body('four-bonds', 'four-bonds', true)
  const others = body('hydrogen-bonds', 'hydrogen-bonds', true)
  for (const bond of BONDS) {
    const [from, to] = bond
    const ends = (all: readonly Molecule[]): [Vector3, Vector3] => {
      const h = v(giver(all, bond))
      const o = v(all[to]!.oxygen)
      const way = o.clone().sub(h).normalize()
      return [
        h.addScaledVector(way, (R.hydrogen + 0.08) * U),
        o.addScaledVector(way, -(R.oxygen + 0.08) * U),
      ]
    }
    const [a, b] = ends(SOLID)
    const way = link(a, b, holds(LIQUID, bond) ? ends(LIQUID) : undefined, [
      v(SHAKES[from]!),
      v(SHAKES[to]!),
    ])
    const close = bond.includes(0)
    const dashes = 3
    for (let k = 0; k < dashes; k++) {
      const at = (t: number) => a.clone().lerp(b, t / (dashes * 3 - 1))
      const dash = rod(at(3 * k), at(3 * k + 2), close ? 0.085 : 0.06, by(4, 6, 10), tier === 'low')
      ;(close ? mine : others)(dash, 'flame', close ? COLORS.mine : COLORS.bond, way)
    }
  }
  const ring = body('six-ring', 'six-ring', true)
  RING.forEach((i, k) => {
    const j = RING[(k + 1) % 6]!
    const [a, b] = [v(SOLID[i]!.oxygen), v(SOLID[j]!.oxygen)]
    const side = b
      .clone()
      .sub(a)
      .normalize()
      .multiplyScalar((R.oxygen + 0.02) * U)
    const way = link(a, b, undefined, [v(SHAKES[i]!), v(SHAKES[j]!)])
    // Beside the bond, on the side of the open channel, so that the two do not cover each other
    const into = v(CHANNEL.middle)
      .sub(a.clone().lerp(b, 0.5))
      .normalize()
      .multiplyScalar(0.2 * U)
    ring(rod(a.add(side).add(into), b.sub(side).add(into), 0.05), 'flame', COLORS.ring, way)
  })
  const channel = body('open-channel', 'open-channel', true)
  const along = new Vector3(...CHANNEL.along)
  const middle = v(CHANNEL.middle)
  const stay = new Vector3()
  const tube = rod(
    middle.clone().addScaledVector(along, -3 * U),
    middle.clone().addScaledVector(along, 2.6 * U),
    1.05,
    by(14, 28, 44),
  )
  channel(tube, 'glass', COLORS.channel, {
    melt: (p) => middle.clone().add(p.clone().sub(middle).multiplyScalar(0.001)),
    shake: (p) => p.clone().add(stay),
  })

  const names = bodies.map(({ name }) => name)
  const pose = (phase: number): Record<string, Pose> =>
    Object.fromEntries(names.map((name) => [name, { morphs: [liquid(phase), shake(phase)] }]))
  return { bodies, pose, frames: by(144, 192, 240) }
}
