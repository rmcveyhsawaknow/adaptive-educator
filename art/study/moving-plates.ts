// A block of the Earth with a ridge, a trench and a volcano. Its layers are hollow, so the cut shows their edges and the
// wall behind them, and what moves in them stays whole. Where things are, and when, is in moving-plates-motion.ts.
import {
  BoxGeometry,
  type BufferGeometry,
  type Color,
  Color as Shade,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector3,
} from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import {
  ashAt,
  ashUp,
  coldAt,
  DEEP,
  DROPS,
  dropAt,
  faceAt,
  FLOOR,
  lavaAt,
  mix,
  otherAt,
  OTHERS,
  pieceAt,
  PIECES,
  RISE,
  placeAt,
  quakeAt,
  RIDGE,
  type Spot,
  TRENCH,
  VOLCANO,
  waterAt,
  WATERS,
  WIDE,
} from './moving-plates-motion.ts'
import { dice, insideOut, turned } from './shapes.ts'

const { PI, atan2, cos, hypot, sin } = Math
const MM = 0.001
const COLORS = {
  sea: 0x4aa3df,
  land: 0xb89a6a,
  grass: 0x7f9a58,
  plate: 0x6f7f8f,
  piece: 0x8b9cad,
  edge: 0x5d6c7b,
  marked: 0x7b3fa0,
  mantle: 0xd98a4e,
  deep: 0xc06a34,
  hot: 0xff8a1f,
  cone: 0x8a7766,
  ash: 0x9a9a9e,
  water: 0x1f6fe0,
  mud: 0xcdb68a,
  quake: 0xffd400,
  flow: 0xb8431a,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name: string, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, piece: Partial<Piece> = {}) =>
      void made.pieces.push({ geometry, surface, color, ...piece })
  }

  // --- Flat outlines, pulled out along z. Outlines run counterclockwise ---
  const prism = (outline: readonly Spot[], from: number, to: number) => {
    const shape = new Shape()
    outline.forEach(([x, y], i) => shape[i ? 'lineTo' : 'moveTo'](x * MM, y * MM))
    shape.closePath()
    return new ExtrudeGeometry(shape, { depth: (to - from) * MM, bevelEnabled: false }).translate(
      0,
      0,
      from * MM,
    )
  }
  const joined = (...all: Parameters<typeof prism>) => {
    const made = prism(...all).deleteAttribute('uv')
    return mergeVertices(made, 1e-7)
  }
  /** The same outline with each side moved inward. */
  const inset = (outline: readonly Spot[], wall: number): Spot[] =>
    outline.map((here, i) => {
      const last = outline[(i + outline.length - 1) % outline.length]!
      const next = outline[(i + 1) % outline.length]!
      const normal = (a: Spot, b: Spot): Spot => {
        const long = hypot(b[0] - a[0], b[1] - a[1])
        return [-(b[1] - a[1]) / long, (b[0] - a[0]) / long]
      }
      const [n, m] = [normal(last, here), normal(here, next)]
      const half = Math.max(1 + n[0] * m[0] + n[1] * m[1], 0.35)
      return [here[0] + ((n[0] + m[0]) / half) * wall, here[1] + ((n[1] + m[1]) / half) * wall]
    })
  const hollow = (
    put: ReturnType<typeof body>,
    outline: readonly Spot[],
    wall: number,
    surface: Surface,
    color: number,
    more: Partial<Piece> = {},
  ) => {
    put(prism(outline, -DEEP, DEEP), surface, color, more)
    put(insideOut(joined(inset(outline, wall), -DEEP + wall, DEEP - wall)), surface, color, more)
  }
  const shares = (from: number, to: number, count: number) =>
    Array.from({ length: count + 1 }, (_, i) => mix(from, to, i / count))
  const fine = by(16, 40, 80)

  // --- The plates ---
  const top = shares(0, 1, fine).map((s) => faceAt(s, 1))
  const under = shares(0, 1, fine).map((s) => faceAt(s, -1))
  hollow(body('sea-plate', 'sea-plate'), [...under, ...[...top].reverse()], 0.7, 'bone', COLORS.plate)
  // The other plate is the mirror image, with a gap for the magma,, up to the end of the block
  const GAP = 1.6
  const left = (spot: Spot): Spot => [2 * RIDGE - GAP - spot[0], spot[1]]
  const cutOff = shares(0, 0.3, by(6, 14, 28)).filter((s) => left(faceAt(s, 1))[0] > -WIDE + 1)
  const end = faceAt(cutOff.at(-1)!, 1)
  const low = faceAt(cutOff.at(-1)!, -1)
  const [leftTop, leftUnder] = [
    [...cutOff.map((s) => left(faceAt(s, 1))), [-WIDE, end[1]] as Spot],
    [...cutOff.map((s) => left(faceAt(s, -1))), [-WIDE, low[1]] as Spot],
  ]
  hollow(
    body('sea-plate', 'other-plate'),
    [...leftTop, ...[...leftUnder].reverse()],
    0.7,
    'bone',
    COLORS.plate,
  )

  // --- Mud on the sea floor, thicker where the floor is older ---
  const touch = shares(0, 1, 400).find((s) => placeAt(s).at[0] > TRENCH + 1)!
  const muddy = shares(0.12, touch, by(10, 24, 48))
  const mudAt = (s: number) => 0.3 + 1.9 * ((s - 0.12) / (touch - 0.12))
  body('mud', 'mud')(
    prism(
      [...muddy.map((s) => faceAt(s, 1, 0.05)), ...[...muddy].reverse().map((s) => faceAt(s, 1, mudAt(s)))],
      -DEEP,
      DEEP,
    ),
    'bone',
    COLORS.mud,
  )

  // --- Land, on top of the plate that sinks ---
  const shelf = faceAt(touch, 1, 2.6)
  const lands = shares(touch, 1, 200)
    .map((s) => faceAt(s, 1, 0.4))
    .filter(([x, y]) => x > shelf[0] - 1 && y > -30)
  const contact = Array.from(
    { length: by(6, 12, 24) + 1 },
    (_, i, all = by(6, 12, 24)) => lands[Math.round((i / all) * (lands.length - 1))]!,
  )
  const base = contact.at(-1)![1]
  const shore = (x: number) =>
    mix(shelf[1], 3.2, Math.min(1, ((x - shelf[0]) / 17) ** 0.8)) + 0.35 * sin(x * 0.7)
  const ground = shares(WIDE, shelf[0], by(14, 34, 70)).map((x): Spot => [x, shore(x)])
  const green = (point: Vector3, target: Color) => (point.y > 0.8 * MM ? target.set(COLORS.grass) : target)
  hollow(body('land', 'land'), [...contact, [WIDE, base], ...ground], 0.9, 'bone', COLORS.land, {
    tint: green,
  })

  // --- Hot rock below the plates ---
  const slab = shares(0, 1, fine).map((s) => faceAt(s, -1, 0.4))
  const back = shares(1, 0, 200)
    .map((s) => faceAt(s, 1, 0.4))
    .filter(([, y]) => y < base - 0.3)
  const thinBack = Array.from(
    { length: by(6, 14, 28) + 1 },
    (_, i, all = by(6, 14, 28)) => back[Math.round((i / all) * (back.length - 1))]!,
  )
  const outline: Spot[] = [
    [-WIDE, FLOOR],
    [WIDE, FLOOR],
    [WIDE, base - 0.4],
    [thinBack.at(-1)![0], base - 0.4],
    ...[...thinBack].reverse(),
    ...[...slab].reverse(),
    ...leftUnder.map(([x, y]): Spot => [x, y - 0.4]),
  ]
  const DEEPER = new Shade(COLORS.deep)
  const warm = (point: Vector3, target: Color) => target.lerp(DEEPER, Math.min(1, -point.y / (95 * MM)))
  hollow(body('mantle', 'mantle'), outline, 1, 'bone', COLORS.mantle, { tint: warm })

  // --- Sea ---
  const seaRight = shares(shelf[0], shelf[0] + 17, by(8, 18, 36))
    .map((x): Spot => [x, shore(x) + 0.15])
    .filter(([, y]) => y < -0.2)
  const bed = [
    ...[...leftTop].reverse(),
    ...shares(0, 0.12, by(3, 6, 12)).map((s) => faceAt(s, 1)),
    ...muddy.map((s) => faceAt(s, 1, mudAt(s))),
    ...seaRight,
  ].map(([x, y]): Spot => [x, y + 0.15])
  body('sea', 'sea', { unshaded: true })(
    prism([...bed, [seaRight.at(-1)![0] + 0.5, 0], [-WIDE, 0]], -DEEP, DEEP),
    'glass',
    COLORS.sea,
  )

  // --- Volcano: a hollow cone, a room of melted rock below it and a pipe ---
  const FOOT = shore(VOLCANO) - 0.5
  const TIP = FOOT + 17
  const ROOM = -20
  const sides = by(18, 40, 72)
  body('volcano', 'volcano')(
    turned(
      [
        [2.2, 0],
        [21, 0],
        [12, 5],
        [6.5, 11],
        [3.4, 17],
        [2.2, 16],
      ].map(([r, y]) => [r! * MM, y! * MM] as const),
      sides,
    ).translate(VOLCANO * MM, FOOT * MM, 0),
    'bone',
    COLORS.cone,
  )
  const magma = body('magma', 'magma-room', { unshaded: true })
  magma(
    new SphereGeometry(1, by(14, 28, 48), by(8, 18, 30))
      .scale(9 * MM, 5 * MM, 7 * MM)
      .translate(VOLCANO * MM, ROOM * MM, 0),
    'spark',
    COLORS.hot,
    { smooth: true },
  )
  magma(
    new CylinderGeometry(1.4 * MM, 1.8 * MM, (TIP - ROOM - 2) * MM, by(8, 14, 24)).translate(
      VOLCANO * MM,
      ((TIP + ROOM - 2) / 2) * MM,
      0,
    ),
    'spark',
    COLORS.hot,
  )
  // Below the ridge, hot rock rises and a part of it melts
  const swell: readonly Spot[] = [
    [0, -38],
    [4, -37],
    [7, -34],
    [7.4, -31],
    [6, -26],
    [3.4, -21],
    [1.2, -17],
    [0.6, -15],
    [0.6, -11.6],
  ]
  body('magma', 'magma-ridge', { unshaded: true })(
    prism(
      [...swell, ...[...swell.slice(1)].reverse().map(([x, y]): Spot => [-x, y])].map(([x, y]): Spot => [
        x + RIDGE - GAP / 2,
        y,
      ]),
      -DEEP + 3,
      0.4,
    ),
    'spark',
    COLORS.hot,
  )

  // --- Pieces of the plate: boxes of 1 by 1, made as long and thick as they fit ---
  const block = (part: string, name: string, color: number) =>
    body(part, name)(
      new BoxGeometry(MM, MM, (DEEP - 4) * MM).translate(0, 0, (-(DEEP - 4) / 2 - 1) * MM),
      'bone',
      color,
    )
  block('marked-rock', 'piece-0', COLORS.marked)
  for (let i = 1; i < PIECES; i++) block('sea-floor-rock', `piece-${i}`, COLORS.piece)
  for (let i = 0; i < OTHERS; i++) block('sea-floor-rock', `other-${i}`, COLORS.piece)

  // --- What happens at the trench and below ---
  const stuck = shares(0, 1, 400).find((s) => placeAt(s).at[1] < -30)!
  const quakeSpot = faceAt(stuck, 1, 1)
  const quake = body('earthquake', 'earthquake', { unshaded: true })
  for (let i = 0; i < 8; i++)
    quake(
      new ConeGeometry(1.1 * MM, 7 * MM, 4).translate(0, 5.5 * MM, 0).rotateZ((i / 8) * 2 * PI),
      'spark',
      COLORS.quake,
    )
  quake(new SphereGeometry(2.6 * MM, by(8, 14, 20), by(6, 10, 14)), 'spark', COLORS.quake)

  const roll = dice(7)
  const wet = shares(0, 1, 400).find((s) => placeAt(s).at[0] > VOLCANO - 9)!
  const source = faceAt(wet, 1, 0.6)
  const steep = placeAt(wet).turn
  for (let group = 0; group < WATERS; group++) {
    const water = body('water', `water-${group}`)
    for (let i = 0; i < 5; i++) {
      const along = i * 3 - 6 + roll()
      water(
        new SphereGeometry((0.9 + 0.5 * roll()) * MM, by(6, 10, 16), by(4, 8, 12)).translate(
          along * cos(steep) * MM,
          (along * sin(steep) + roll() * 1.5) * MM,
          (-1 - roll() * 10) * MM,
        ),
        'ceramic',
        COLORS.water,
        { smooth: true },
      )
    }
  }
  for (let i = 0; i < DROPS; i++)
    body('magma', `drop-${i}`, { unshaded: true })(
      new SphereGeometry(2.6 * MM, by(8, 14, 22), by(6, 10, 16)).scale(1, 1.4, 1),
      'spark',
      COLORS.hot,
      { smooth: true },
    )

  // --- Lava on the slopes, and ash ---
  const streams = [0.5, 1.5, 2.6, 3.9, 5.2]
  const slope: readonly Spot[] = [
    [2.4, 17.3],
    [3.8, 16.6],
    [6.9, 11.2],
    [12.3, 5.2],
  ]
  const lava = body('lava', 'lava', { unshaded: true, morphs: [(p) => p.set(0, 17 * MM, 0)] })
  for (const [k, turn] of streams.entries())
    for (let i = 0; i < slope.length - (k % 2 ? 2 : 1); i++) {
      const [a, b] = [slope[i]!, slope[i + 1]!]
      const span = hypot(b[0] - a[0], b[1] - a[1])
      lava(
        new CylinderGeometry(0.9 * MM, 0.9 * MM, (span + 1) * MM, by(5, 8, 12))
          .rotateZ(PI / 2 + atan2(b[1] - a[1], b[0] - a[0]) - PI)
          .translate(((a[0] + b[0]) / 2) * MM, ((a[1] + b[1]) / 2) * MM, 0)
          .rotateY(turn),
        'spark',
        COLORS.hot,
      )
    }
  const ash = body('ash', 'ash')
  for (let i = 0; i < 9; i++) {
    const r = 3 + 0.42 * i + roll()
    ash(
      new IcosahedronGeometry(r * MM, by(1, 3, 5)).translate(
        (roll() * 5 - 2.5 + i * 0.5) * MM,
        (4 + i * 2.1) * MM,
        (roll() * 6 - 3) * MM,
      ),
      'bone',
      COLORS.ash,
      { smooth: true },
    )
  }

  // --- Slow flow of the hot rock, as arrows ---
  const arrow = (name: string, turn: number, size: number) => {
    const add = body('flow', name)
    const set = (geometry: BufferGeometry) => geometry.rotateZ(turn - PI / 2)
    add(set(new CylinderGeometry(1.1 * MM, 1.1 * MM, size * MM, by(6, 12, 20))), 'paint', COLORS.flow)
    add(
      set(new ConeGeometry(2.8 * MM, 5.5 * MM, by(8, 16, 28)).translate(0, (size / 2 + 2.5) * MM, 0)),
      'paint',
      COLORS.flow,
    )
  }
  const FLOWS: readonly (readonly [Spot, number, number])[] = [
    [[RIDGE, -62], PI / 2, 22],
    [[-20, -47], -0.06, 20],
    [[RIDGE - 19, -47], PI + 0.06, 9],
    [[18, -66], -0.95, 18],
  ]
  FLOWS.forEach(([, turn, size], i) => arrow(`flow-${i}`, turn, size))

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const all = (share: number) => (share > 0 ? new Vector3(share, share, share) : none)
  const at = ([x, y]: Spot, z = 0) => new Vector3(x * MM, y * MM, z * MM)
  const Z = new Vector3(0, 0, 1)
  const piecePose = ({ at: spot, turn, long, half }: ReturnType<typeof otherAt>, mirror = false): Pose => ({
    position: at(mirror ? left(spot) : spot),
    rotation: new Quaternion().setFromAxisAngle(Z, mirror ? -turn : turn),
    scale: long > 0 ? new Vector3(long, half * 2, 1) : none,
  })
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {}
    for (let i = 0; i < PIECES; i++) made[`piece-${i}`] = piecePose(pieceAt(i, phase))
    for (let i = 0; i < OTHERS; i++) made[`other-${i}`] = piecePose(otherAt(i, phase), true)
    const quake = quakeAt(phase)
    made.earthquake = { position: at(quakeSpot, -1), scale: all(quake) }
    const fade = (way: number | undefined) =>
      way === undefined ? none : all(Math.min(1, way * 6, (1 - way) * 6))
    for (let i = 0; i < WATERS; i++) {
      const way = waterAt(i, phase)
      made[`water-${i}`] = {
        position: at([source[0] + (way ?? 0), source[1] + RISE * (way ?? 0)]),
        scale: fade(way),
      }
    }
    for (let i = 0; i < DROPS; i++) {
      const way = dropAt(i, phase)
      const start = source[0] + 1 + 3 * sin(i * 2)
      made[`drop-${i}`] = {
        position: at([mix(start, VOLCANO, way ?? 0), mix(source[1] + RISE, ROOM - 2, way ?? 0)], -3),
        scale: fade(way),
      }
    }
    // Cold lava becomes a part of the mountain: it sinks into the slope
    const [out, cold] = [lavaAt(phase), coldAt(phase)]
    const thin = 1 - 0.4 * cold
    made.lava = {
      position: at([VOLCANO, FOOT]),
      scale: out > 0 && cold < 1 ? new Vector3(thin, 1 - 0.08 * cold, thin) : none,
      morphs: [1 - out],
    }
    // The cloud grows out of the crater. Later it rises, and shrinks around a place high above
    const size = ashAt(phase)
    const up = ashUp(phase)
    made.ash = {
      position: at([VOLCANO, TIP - 1 + 9 * up + (up > 0.2 ? 20 * (1 - size) : 0)]),
      scale: all(size),
    }
    // The arrows fade in, drift forward and fade out again
    const drift = (phase * 3) % 1
    FLOWS.forEach(([spot, turn], i) => {
      const grown = Math.min(1, drift * 6, (1 - drift) * 6)
      const way = 10 * (drift - 0.5)
      made[`flow-${i}`] = {
        position: at([spot[0] + way * cos(turn), spot[1] + way * sin(turn)], -6),
        scale: all(grown),
      }
    })
    return made
  }
  return { bodies, pose, frames: 120 }
}
