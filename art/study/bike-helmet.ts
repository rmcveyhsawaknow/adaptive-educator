// A bike helmet in the drop test, in its real size and upside down on a metal head, as in a test lab. Its length lies
// along x and its crown points down. The cut takes away the half where z is above 0 and runs through the rib in the
// middle. How it falls and how the foam is crushed is in bike-helmet-motion.ts.
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  LatheGeometry,
  BoxGeometry,
  ShapeUtils,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  CROWN,
  crushAt,
  DROP,
  FOAM,
  forceAt,
  heightAt,
  HOLLOW,
  momentumAt,
  pressed,
  SHELL,
  STOP,
  TOUCH,
} from './bike-helmet-motion.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'

const { PI, cos, sin } = Math
const deg = PI / 180

const COLORS = {
  shell: 0x2a7f9e,
  foam: 0xf0eee6,
  bead: 0xdedacb,
  pad: 0x39424a,
  head: 0xb7bcc0,
  sensor: 0xc9962f,
  strap: 0x23282c,
  steel: 0x8b9298,
  dark: 0x545c62,
  momentum: 0x2f6fc4,
  force: 0xd1452f,
}

// Openings in the shell and the foam, in degrees: from front to back, and from the middle to the side
const LONG: [number, number][] = [
  [-66, -26],
  [-14, 24],
  [36, 72],
]
const SIDE: [number, number][] = [
  [13, 27],
  [39, 53],
]

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]

  const bodies: Body[] = []
  const body = (part: string, name: string, morphs?: Body['morphs']) => {
    const made: Body = { part, name, pieces: [], morphs }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, crease?: number) =>
      void made.pieces.push({ geometry, surface, color, crease })
  }

  /** A point on the ellipsoid that lies `out` outside the hollow. */
  const on = (long: number, side: number, out: number) =>
    new Vector3(
      (HOLLOW.x + out) * sin(long * deg) * cos(side * deg),
      -(HOLLOW.y + out) * cos(long * deg) * cos(side * deg),
      (HOLLOW.z + out) * sin(side * deg),
    )
  const cuts = (from: number, to: number, marks: number[], step: number) => {
    const stops = [from, ...marks.filter((m) => m > from && m < to), to].sort((a, b) => a - b)
    return stops.slice(1).reduce(
      (list, stop, i) => {
        const [a, n] = [stops[i]!, Math.max(1, Math.round((stop - stops[i]!) / step))]
        for (let k = 1; k <= n; k++) list.push(a + ((stop - a) * k) / n)
        return list
      },
      [from],
    )
  }
  /** A closed piece of a bowl between two distances from the hollow, with openings. */
  const bowl = (
    [from, to]: [number, number],
    [left, right]: [number, number],
    inner: number,
    outer: number,
    open = false,
  ) => {
    const step = by(9, 4, 2.4)
    const longs = cuts(from, to, open ? LONG.flat() : [], step)
    const sides = cuts(left, right, open ? SIDE.flatMap(([a, b]) => [a, b, -a, -b]) : [], step)
    const within = (value: number, list: [number, number][]) =>
      list.some(([a, b]) => value > a && value < b)
    const solid = (i: number, j: number) => {
      if (i < 0 || j < 0 || i >= longs.length - 1 || j >= sides.length - 1) return false
      const [long, side] = [(longs[i]! + longs[i + 1]!) / 2, (sides[j]! + sides[j + 1]!) / 2]
      return !(open && within(long, LONG) && within(Math.abs(side), SIDE))
    }
    const points: number[] = []
    const quad = (a: Vector3, b: Vector3, c: Vector3, d: Vector3) => {
      for (const p of [a, b, c, a, c, d]) points.push(p.x, p.y, p.z)
    }
    for (let i = 0; i < longs.length - 1; i++)
      for (let j = 0; j < sides.length - 1; j++) {
        if (!solid(i, j)) continue
        const at = (di: number, dj: number, out: number) => on(longs[i + di]!, sides[j + dj]!, out)
        quad(at(0, 0, outer), at(1, 0, outer), at(1, 1, outer), at(0, 1, outer))
        quad(at(0, 0, inner), at(0, 1, inner), at(1, 1, inner), at(1, 0, inner))
        if (!solid(i - 1, j)) quad(at(0, 0, inner), at(0, 0, outer), at(0, 1, outer), at(0, 1, inner))
        if (!solid(i + 1, j)) quad(at(1, 0, outer), at(1, 0, inner), at(1, 1, inner), at(1, 1, outer))
        if (!solid(i, j - 1)) quad(at(0, 0, outer), at(0, 0, inner), at(1, 0, inner), at(1, 0, outer))
        if (!solid(i, j + 1)) quad(at(0, 1, inner), at(0, 1, outer), at(1, 1, outer), at(1, 1, inner))
      }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
    geometry.computeVertexNormals()
    return geometry
  }
  const press = (out: number) => [(p: Vector3) => new Vector3(p.x, pressed(p.x, p.y, p.z, out), p.z)]
  /** A closed outline of [radius, y], turned around y. */
  const turned = (outline: readonly (readonly [number, number])[]) => {
    const points = outline.map(([radius, y]) => new Vector2(radius, y))
    if (ShapeUtils.area(points) < 0) points.reverse()
    return new LatheGeometry([...points, points[0]!.clone()], by(20, 48, 96))
  }

  // --- Helmet ---
  const LENGTH: [number, number] = [-92, 92]
  const WIDTH: [number, number] = [-70, 70]
  body('shell', 'shell', press(FOAM + SHELL))(
    bowl(LENGTH, WIDTH, FOAM + 0.0002, FOAM + SHELL, true),
    'paint',
    COLORS.shell,
  )
  body('foam', 'foam', press(FOAM))(bowl(LENGTH, WIDTH, 0, FOAM, true), 'rubber', COLORS.foam)
  // Beads of foam in the cut, drawn far too large, so that one can see them get flat
  const beads = body('beads', 'beads', press(FOAM))
  const small = 0.0033
  for (let row = 0; row < 4; row++) {
    const out = 0.0036 + row * 0.0069
    const each = 7.2 / (HOLLOW.y + out)
    const many = Math.floor((44 * deg * 1000) / each / 1)
    for (let i = -many; i <= many; i++) {
      const long = ((i + (row % 2) / 2) * each) / 1000 / deg
      if (Math.abs(long) > 40) continue
      const { x, y } = on(long, 0, out)
      beads(
        new SphereGeometry(small, by(4, 8, 14), by(3, 6, 10)).translate(x, y, 0.0006),
        'ceramic',
        COLORS.bead,
      )
    }
  }
  const pads = body('pads', 'pads')
  for (const [long, side] of [
    [
      [-84, -66],
      [-24, 24],
    ],
    [
      [-22, 22],
      [-9, 9],
    ],
    [
      [66, 84],
      [-24, 24],
    ],
    [
      [-24, 24],
      [-62, -42],
    ],
    [
      [-24, 24],
      [42, 62],
    ],
  ] as [number, number][][])
    pads(bowl(long!, side!, -0.0046, -0.0003), 'rubber', COLORS.pad)

  // --- Head for tests ---
  const [a, b] = [HOLLOW.x - 0.0052, HOLLOW.y - 0.0052]
  const wide = (HOLLOW.z - 0.0052) / a
  const top = 0.058
  const arc = (radius: number, high: number, end: number): [number, number][] => {
    const last = Math.acos(-end / high)
    const n = by(9, 22, 40)
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = (i / n) * last
      return [Math.max(radius * sin(t), 0), -high * cos(t)]
    })
  }
  body('head', 'head')(
    turned([...arc(a, b, top), ...arc(a - 0.017, b - 0.017, top).reverse()]).scale(1, 1, wide),
    'cast',
    COLORS.head,
  )
  const arm = body('arm', 'arm')
  arm(
    new CylinderGeometry(a * 0.86, a * 0.86, 0.008, by(20, 40, 72))
      .scale(1, 1, wide)
      .translate(0, top + 0.0044, 0),
    'dark-steel',
    COLORS.dark,
  )
  arm(
    new CylinderGeometry(0.009, 0.009, 0.052, by(8, 20, 32)).translate(0, top + 0.0346, 0),
    'machined',
    COLORS.steel,
  )
  arm(new BoxGeometry(0.29, 0.014, 0.02).translate(0, top + 0.068, 0), 'dark-steel', COLORS.dark)
  const sensor = body('sensor', 'sensor')
  sensor(new BoxGeometry(0.022, 0.016, 0.022).translate(0, 0, 0), 'brass', COLORS.sensor)
  sensor(
    new CylinderGeometry(0.0045, 0.0045, top - 0.0084, by(6, 12, 20)).translate(0, (top + 0.0084) / 2, 0),
    'machined',
    COLORS.steel,
  )

  // --- Strap ---
  const strap = body('strap', 'strap')
  const chin = new Vector3(-0.012, 0.094, 0)
  for (const side of [-1, 1]) {
    const join = new Vector3(0, 0.034, side * (HOLLOW.z + 0.006))
    for (const long of [-34, 38]) {
      const start = on(long, side * 66, 0.004)
      strap(
        new TubeGeometry(
          new CatmullRomCurve3([start, start.clone().lerp(join, 0.6).setY(0.02), join]),
          by(4, 12, 20),
          0.0028,
          by(4, 6, 10),
        ),
        'rubber',
        COLORS.strap,
      )
    }
    strap(
      new TubeGeometry(
        new CatmullRomCurve3([join, new Vector3(-0.006, 0.07, side * (HOLLOW.z - 0.008)), chin]),
        by(5, 14, 24),
        0.0028,
        by(4, 6, 10),
      ),
      'rubber',
      COLORS.strap,
    )
    strap(
      new BoxGeometry(0.014, 0.012, 0.005).translate(join.x, join.y, join.z + side * 0.001),
      'rubber',
      COLORS.pad,
    )
  }

  // --- Anvil and guides, which stand still ---
  const anvil = body('anvil', 'anvil')
  anvil(
    turned([
      [0, -0.026],
      [0.075, -0.026],
      [0.075, -0.0015],
      [0.0735, 0],
      [0, 0],
    ]),
    'machined',
    COLORS.steel,
  )
  anvil(new BoxGeometry(0.34, 0.014, 0.17).translate(0, -0.0332, 0), 'dark-steel', COLORS.dark)
  const rails = body('arm', 'rails')
  const high = CROWN + DROP + top + 0.09
  for (const x of [-0.137, 0.137])
    rails(
      new CylinderGeometry(0.0035, 0.0035, high + 0.026, by(6, 14, 24)).translate(x, (high - 0.026) / 2, 0),
      'machined',
      COLORS.steel,
    )

  // --- Arrows ---
  const arrow = (part: string, color: number, down: boolean) => {
    const add = body(part, part)
    const turn = (geometry: BufferGeometry) => (down ? geometry.rotateX(PI) : geometry)
    add(
      turn(new CylinderGeometry(0.0062, 0.0062, 0.07, by(8, 16, 24)).translate(0, 0.035, 0)),
      'paint',
      color,
    )
    add(turn(new ConeGeometry(0.0155, 0.032, by(10, 20, 32)).translate(0, 0.086, 0)), 'paint', color)
  }
  arrow('momentum-arrow', COLORS.momentum, true)
  arrow('force-arrow', COLORS.force, false)

  const pose = (phase: number): Record<string, Pose> => {
    const y = heightAt(phase)
    const place = { position: new Vector3(0, y, 0) }
    const crushed = { ...place, morphs: [crushAt(phase)] }
    const size = (share: number) =>
      share > 0.02
        ? new Vector3(0.5 + 0.5 * share, share, 0.5 + 0.5 * share)
        : new Vector3(1e-5, 1e-5, 1e-5)
    return {
      shell: crushed,
      foam: crushed,
      beads: crushed,
      pads: place,
      head: place,
      arm: place,
      sensor: place,
      strap: place,
      'momentum-arrow': {
        position: new Vector3(-0.165, y + 0.05, 0.02),
        scale: size(momentumAt(phase)),
      },
      'force-arrow': { position: new Vector3(0.165, -0.02, 0.02), scale: size(forceAt(phase)) },
    }
  }
  return { bodies, pose, frames: by(50, 100, 100), jumps: [TOUCH, STOP] }
}
