// A timber roof truss with a post in the middle. Steel plates sit in slots in the timbers, and bolts hold them. The
// truss lies in the plane of x and y, and the cut takes away the front of each timber, just in front of the plates.
// Arrows show the forces. How large they are is in roof-truss-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Quaternion,
  Shape,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { forcesAt, FRAMES, JUMPS } from './roof-truss-motion.ts'

const { PI } = Math
/** One meter of the truss, in meters of the model. */
const S = 0.04
const COLORS = {
  timber: 0xc79a62,
  tie: 0xb98a52,
  post: 0xd2a970,
  steel: 0xaab2ba,
  bolt: 0x555e68,
  shoe: 0x6f7a86,
  wall: 0xb9aca0,
  ridge: 0x9c7446,
  crate: 0x8d6b45,
  strap: 0x3f464e,
  load: 0xc4453a,
  push: 0x9c2470,
  pull: 0x2f78c4,
  lift: 0x3c9a5f,
}
/** Half the thickness of a timber and of the slot in it. */
const W = 0.12
const SLOT = 0.02
/** A gap between timbers that touch. */
const E = 0.006
type Line = [x: number, y: number][]

export function build(tier: Tier): StudySource {
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name: string, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number) =>
      void made.pieces.push({ geometry: geometry.scale(S, S, S), surface, color })
  }
  /** A flat shape from one depth to another, with slightly broken edges. */
  const slab = (line: Line, from: number, to: number, edge = 0) => {
    const shape = new Shape(line.map(([x, y]) => new Vector2(x, y)))
    const flat = { depth: to - from - 2 * edge, bevelEnabled: edge > 0, bevelSegments: by(1, 2, 3) }
    return new ExtrudeGeometry(shape, {
      ...flat,
      bevelSize: edge,
      bevelThickness: edge,
      bevelOffset: -edge,
    }).translate(0, 0, from + edge)
  }
  const mirror = (line: Line): Line => line.map(([x, y]): [number, number] => [-x, y]).reverse()

  // --- Timbers. Each has a front, a back, and between the slots a middle ---
  const timber = (part: string, color: number, whole: Line, middle: Line[]) => {
    const add = body(part, part)
    add(slab(whole, SLOT, W, 0.008), 'wood', color)
    add(slab(whole, -W, -SLOT, 0.008), 'wood', color)
    for (const line of middle) add(slab(line, -SLOT + 0.004, SLOT), 'wood', color)
  }
  const box = (x1: number, y1: number, x2: number, y2: number): Line => [
    [x1, y1],
    [x2, y1],
    [x2, y2],
    [x1, y2],
  ]
  timber('tie-beam', COLORS.tie, box(-4.35, -0.15, 4.35, 0.15), [
    box(-3.1, -0.15, -0.5, 0.15),
    box(0.5, -0.15, 3.1, 0.15),
  ])
  /** The slope of the left rafter through A and the peak, and lines beside it. */
  const slope = (x: number, off: number) => 0.75 * (x + 4) + off
  const rafter: Line = [
    [-4.042, 0.15 + E],
    [-3.542, 0.15 + E],
    [-E, slope(-E, -0.1875)],
    [-E, slope(-E, 0.1875)],
  ]
  const between: Line = [
    [-3.1, slope(-3.1, -0.1875)],
    [-0.8, slope(-0.8, -0.1875)],
    [-0.8, slope(-0.8, 0.1875)],
    [-3.1, slope(-3.1, 0.1875)],
  ]
  timber('left-rafter', COLORS.timber, rafter, [between])
  timber('right-rafter', COLORS.timber, mirror(rafter), [mirror(between)])
  timber(
    'king-post',
    COLORS.post,
    [
      [-0.15, 0.15 + E],
      [0.15, 0.15 + E],
      [0.15, 2.7 - E],
      [0, 2.8125 - E],
      [-0.15, 2.7 - E],
    ],
    [box(-0.15, 0.62, 0.15, 2.12)],
  )

  // --- Plates in the slots, and bolts through them ---
  const heel: Line = [
    [-4.2, -0.09],
    [-3.2, -0.09],
    [-3.2, 0.09],
    [-3.733, 0.09],
    [-3.2, 0.49],
    [-3.2, 0.71],
    [-4.027, 0.09],
    [-4.2, 0.09],
  ]
  const top: Line = [
    [-0.09, 2.2],
    [0.09, 2.2],
    [0.09, 2.8225],
    [0.75, 2.3275],
    [0.75, 2.5475],
    [0, 3.11],
    [-0.75, 2.5475],
    [-0.75, 2.3275],
    [-0.09, 2.8225],
  ]
  const foot: Line = [
    [-0.45, -0.09],
    [0.45, -0.09],
    [0.45, 0.09],
    [0.09, 0.09],
    [0.09, 0.55],
    [-0.09, 0.55],
    [-0.09, 0.09],
    [-0.45, 0.09],
  ]
  const plates = body('plates', 'plates', { unshaded: true })
  for (const line of [heel, mirror(heel), top, foot])
    plates(slab(line, -SLOT + 0.004, SLOT - 0.004), 'machined', COLORS.steel)

  const bolts = body('bolts', 'bolts')
  const half: Line = [
    [-3.95, 0],
    [-3.4, 0],
    [-3.6, 0.3],
    [-3.32, 0.51],
    [-0.62, 2.535],
    [-0.34, 2.745],
    [-0.32, 0],
  ]
  const middle: Line = [
    [0, 2.34],
    [0, 2.62],
    [0, 0.28],
    [0, 0.45],
  ]
  for (const [x, y] of [...half, ...mirror(half), ...middle]) {
    bolts(
      new CylinderGeometry(0.03, 0.03, 2 * W + 0.02, by(6, 16, 24)).rotateX(PI / 2).translate(x, y, 0),
      'dark-steel',
      COLORS.bolt,
    )
    for (const z of [-1, 1])
      bolts(
        new CylinderGeometry(0.055, 0.055, 0.035, 6).rotateX(PI / 2).translate(x, y, z * (W + 0.018)),
        'dark-steel',
        COLORS.bolt,
      )
  }

  // --- What it stands on ---
  const block = (x: number, y1: number, y2: number, wide: number, deep: number) =>
    new BoxGeometry(wide, y2 - y1, deep).translate(x, (y1 + y2) / 2, 0)
  const walls = body('walls', 'walls')
  for (const x of [-4, 4]) walls(block(x, -1.3, -0.3, 0.62, 0.62), 'bone', COLORS.wall)
  const pinned = body('pinned-shoe', 'pinned-shoe')
  pinned(block(-4, -0.295, -0.265, 0.56, 0.44), 'dark-steel', COLORS.shoe)
  pinned(
    slab(
      [
        [-4.2, -0.264],
        [-3.8, -0.264],
        [-3.9, -0.156],
        [-4.1, -0.156],
      ],
      -0.13,
      0.13,
    ),
    'dark-steel',
    COLORS.shoe,
  )
  const rolling = body('rolling-shoe', 'rolling-shoe')
  rolling(block(4, -0.295, -0.265, 0.56, 0.44), 'dark-steel', COLORS.shoe)
  rolling(block(4, -0.186, -0.156, 0.44, 0.34), 'dark-steel', COLORS.shoe)
  for (const x of [-0.12, 0, 0.12])
    rolling(
      new CylinderGeometry(0.038, 0.038, 0.32, by(8, 20, 32)).rotateX(PI / 2).translate(4 + x, -0.2255, 0),
      'machined',
      COLORS.steel,
    )

  body('ridge-beam', 'ridge-beam')(
    slab(
      [
        [-0.2, 3.045],
        [0, 3.195],
        [0.2, 3.045],
        [0.2, 3.48],
        [-0.2, 3.48],
      ],
      -0.6,
      0.6,
      0.008,
    ),
    'wood',
    COLORS.ridge,
  )

  // --- The crate that hangs from the middle ---
  const crate = body('crate', 'crate')
  crate(block(0, -1.25, -0.8, 0.6, 0.45), 'wood', COLORS.crate)
  for (const x of [-0.2, 0.2]) crate(block(x, -1.258, -0.792, 0.05, 0.466), 'dark-steel', COLORS.strap)
  // Two loops around the tie beam, one on each side of the king post
  for (const x of [-0.2, 0.2]) {
    crate(
      new CylinderGeometry(0.02, 0.02, 0.5, by(6, 12, 20)).translate(x, -0.55, 0),
      'dark-steel',
      COLORS.strap,
    )
    for (const z of [-1, 1])
      crate(new BoxGeometry(0.06, 0.5, 0.02).translate(x, -0.06, z * (W + 0.05)), 'dark-steel', COLORS.strap)
    for (const y of [-0.3, 0.18])
      crate(new BoxGeometry(0.06, 0.02, 2 * W + 0.12).translate(x, y, 0), 'dark-steel', COLORS.strap)
  }

  // --- Arrows, one meter long and drawn along +y ---
  const FRONT = W + 0.1
  interface Arrow {
    name: string
    force: 'roof' | 'rafter' | 'tie' | 'post' | 'wall'
    /** Where it starts, and which way it looks. */
    from: [number, number, number]
    way: [number, number]
    /** The point stays in place, and the tail moves. */
    tip?: boolean
  }
  const arrows: Arrow[] = []
  const arrow = (part: string, color: number, one: Arrow) => {
    const add = body(part, one.name, { unshaded: true })
    add(new CylinderGeometry(0.035, 0.035, 0.72, by(8, 16, 24)).translate(0, 0.36, 0), 'paint', color)
    add(new ConeGeometry(0.095, 0.28, by(10, 20, 32)).translate(0, 0.86, 0), 'paint', color)
    arrows.push(one)
  }
  arrow('load-arrow', COLORS.load, {
    name: 'load-arrow',
    force: 'roof',
    from: [0, 3.5, 0],
    way: [0, -1],
    tip: true,
  })
  for (const side of [-1, 1]) {
    const name = side < 0 ? 'left' : 'right'
    // The rafter pushes against both of its ends
    arrow('push-arrows', COLORS.push, {
      name: `push-down-${name}`,
      force: 'rafter',
      from: [side * 2.12, 1.41, FRONT],
      way: [side * 0.8, -0.6],
    })
    arrow('push-arrows', COLORS.push, {
      name: `push-up-${name}`,
      force: 'rafter',
      from: [side * 1.88, 1.59, FRONT],
      way: [side * -0.8, 0.6],
    })
    // The tie beam pulls both of its ends to the middle
    arrow('pull-arrows', COLORS.pull, {
      name: `pull-${name}`,
      force: 'tie',
      from: [side * 2.9, 0, FRONT],
      way: [-side, 0],
    })
    arrow('wall-arrows', COLORS.lift, {
      name: `wall-${name}`,
      force: 'wall',
      from: [side * 4, -1.15, 0.4],
      way: [0, 1],
    })
  }
  // The post pulls down on the peak and up on the tie beam
  arrow('pull-arrows', COLORS.pull, {
    name: 'pull-post-down',
    force: 'post',
    from: [0, 2.05, FRONT],
    way: [0, -1],
  })
  arrow('pull-arrows', COLORS.pull, {
    name: 'pull-post-up',
    force: 'post',
    from: [0, 0.7, FRONT],
    way: [0, 1],
  })

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const up = new Vector3(0, 1, 0)
  /** Meters of arrow for each kilonewton. */
  const LONG = 0.085
  const pose = (phase: number): Record<string, Pose> => {
    const now = forcesAt(phase)
    const poses: Record<string, Pose> = {
      crate: { scale: now.crate ? new Vector3(1, 1, 1) : none },
    }
    for (const { name, force, from, way, tip } of arrows) {
      const long = now[force] * LONG
      const along = new Vector3(way[0], way[1], 0)
      const start = new Vector3(...from).addScaledVector(along, tip ? -long : 0)
      poses[name] = {
        position: start.multiplyScalar(S),
        rotation: new Quaternion().setFromUnitVectors(up, along),
        scale: long > 0.05 ? new Vector3(1, long, 1) : none,
      }
    }
    return poses
  }
  return { bodies, pose, frames: FRAMES, jumps: JUMPS }
}
