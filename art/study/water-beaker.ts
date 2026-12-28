// A beaker of water on a plate that heats and cools, in its real size. The water in it is cut open in the middle, and
// one flat sheet of molecules lies just behind the cut, many millions of times too large. How they move is in
// water-beaker-motion.ts.
import {
  BoxGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Quaternion,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  BUBBLE,
  BUBBLES,
  DROP,
  DROPS,
  MANY,
  ROOM,
  blockAt,
  bottomAt,
  bubbleAt,
  dropAt,
  follow,
  heatAt,
  levelAt,
  temperatureAt,
} from './water-beaker-motion.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'

const { PI, cos, sin, exp, atan2, hypot, max, min } = Math

const COLORS = {
  glass: 0xdfeef2,
  ice: 0xf4f9fc,
  water: 0x7dbbe0,
  lid: 0xb9d6e2,
  oxygen: 0xd0402f,
  hydrogen: 0xf4f2ec,
  bubble: 0xffffff,
  plate: 0x5b6670,
  top: 0x23282c,
  knob: 0xe8e4da,
  heat: 0xe8792b,
  cold: 0x2f7fc4,
  board: 0xf3ead6,
  mark: 0x3a3a3a,
  red: 0xc8281e,
  wire: 0x3a3f44,
  metal: 0xb4babf,
  wood: 0x9a7650,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const mm = 0.001
  const bodies: Body[] = []
  const body = (part: string, name: string, unshaded = false) => {
    const made: Body = { part, name, pieces: [], unshaded }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, smooth = false) =>
      void made.pieces.push({ geometry: geometry.scale(mm, mm, mm), surface, color, smooth })
  }
  const lathe = (points: [number, number][], sides = by(24, 56, 96)) =>
    new LatheGeometry(
      points.map(([r, y]) => new Vector2(r, y)),
      sides,
    )
  const ball = (radius: number, wide: number, high: number) => new SphereGeometry(radius, wide, high)

  // --- The plate stands on the bench at 0 ---
  const TOP = 26
  const FLOOR = TOP + 2.2
  const plate = body('plate', 'plate')
  const foot = new Shape()
  const [w, h, r] = [66, 54, 10]
  foot.moveTo(-w + r, -h)
  foot.lineTo(w - r, -h)
  foot.absarc(w - r, -h + r, r, -PI / 2, 0)
  foot.lineTo(w, h - r)
  foot.absarc(w - r, h - r, r, 0, PI / 2)
  foot.lineTo(-w + r, h)
  foot.absarc(-w + r, h - r, r, PI / 2, PI)
  foot.lineTo(-w, -h + r)
  foot.absarc(-w + r, -h + r, r, PI, 1.5 * PI)
  plate(
    new ExtrudeGeometry(foot, {
      depth: 20,
      bevelEnabled: true,
      bevelSize: 1.5,
      bevelThickness: 1.5,
      bevelOffset: -1.5,
      bevelSegments: by(1, 2, 3),
      curveSegments: by(3, 8, 14),
    })
      .rotateX(-PI / 2)
      .translate(0, 1.5, 0),
    'paint',
    COLORS.plate,
  )
  plate(new CylinderGeometry(50, 50, 3, by(28, 60, 96)).translate(0, 24.4, 0), 'paint', COLORS.top)
  plate(
    new CylinderGeometry(7.5, 8.5, 7, by(12, 28, 44)).rotateX(PI / 2).translate(0, 12, 57),
    'paint',
    COLORS.knob,
  )
  plate(new BoxGeometry(1.6, 6, 1).translate(0, 14.5, 60.8), 'paint', COLORS.mark)

  // --- Beaker, with a spout on the right, and the lid ---
  const RIM = FLOOR + ROOM.lid + 6
  const [IN, OUT] = [ROOM.radius + 0.5, ROOM.radius + 2.3]
  const beaker = lathe([
    [0.01, TOP + 0.2],
    [OUT - 3, TOP + 0.2],
    [OUT, TOP + 3],
    [OUT, RIM - 14],
    [OUT, RIM - 5],
    [OUT + 1.6, RIM - 1],
    [OUT + 1.2, RIM],
    [IN + 0.8, RIM - 0.6],
    [IN, RIM - 5],
    [IN, RIM - 14],
    [IN, FLOOR + 2],
    [IN - 2, FLOOR],
    [0.01, FLOOR],
  ])
  const at = beaker.attributes.position!
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)]
    const high = min(1, max(0, (y - (RIM - 14)) / 14))
    const out = 9 * high * high * exp(-((atan2(z, x) / 0.24) ** 2))
    const far = hypot(x, z)
    if (out > 0.01) at.setXYZ(i, x * (1 + out / far), y, z * (1 + out / far))
  }
  beaker.computeVertexNormals()
  body('beaker', 'beaker')(beaker, 'glass', COLORS.glass)
  const dish = (r: number) => FLOOR + ROOM.lid + 6 * (r / 38) ** 2
  const steps = by(6, 12, 20)
  const under = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const r = max(0.01, (i / steps) * 41.5)
    return [r, dish(r) + 0.5]
  })
  body('lid', 'lid')(
    lathe([...under, ...under.map(([r, y]): [number, number] => [r, y + 1.7]).reverse()]),
    'glass',
    COLORS.lid,
  )

  // --- Ice and water, drawn from their lowest point ---
  const E = ROOM.radius - 0.8
  body('ice', 'ice')(
    lathe([
      [0.01, 0],
      [E - 2, 0],
      [E, 2],
      [E, ROOM.ice - 2],
      [E - 2, ROOM.ice],
      [0.01, ROOM.ice],
    ]),
    'oil',
    COLORS.ice,
  )
  body('liquid', 'liquid')(
    lathe([
      [0.01, 0],
      [E - 1.6, 0],
      [E + 0.4, 2],
      [E + 0.4, ROOM.liquid],
      [0.01, ROOM.liquid],
    ]),
    'oil',
    COLORS.water,
  )

  // --- Molecules: one O with two H at an angle of 104.5 degrees ---
  const SHEET = -7
  const open = (104.5 / 2) * (PI / 180)
  const molecule = (
    add: (geometry: BufferGeometry, color: number) => void,
    size: number,
    detail: number,
  ) => {
    add(ball(3.1 * size, by(9, 16, 26) * detail, by(6, 12, 18) * detail), COLORS.oxygen)
    for (const side of [-1, 1])
      add(
        ball(2 * size, by(7, 12, 20) * detail, by(5, 9, 14) * detail).translate(
          side * 3.1 * size * sin(open),
          3.1 * size * cos(open),
          0,
        ),
        COLORS.hydrogen,
      )
  }
  for (let i = 0; i < MANY; i++) {
    const add = body('molecules', `molecule-${i}`, true)
    molecule((geometry, color) => add(geometry, 'ceramic', color, true), 1, 1)
  }
  // Only the back half of each bubble, so that the molecules in it can be seen. One skin faces in and one faces out.
  BUBBLES.forEach((_, i) => {
    const add = body('bubbles', `bubble-${i}`, true)
    const half = (from: number) => new SphereGeometry(BUBBLE, by(8, 16, 28), by(8, 16, 28), from, PI)
    add(half(PI), 'oil', COLORS.bubble, true)
    const inner = half(0).scale(1, 1, -1)
    inner.attributes.normal!.applyMatrix4(new Matrix4().makeScale(-1, -1, -1))
    add(inner, 'oil', COLORS.bubble, true)
  })
  DROPS.forEach((_, i) =>
    body('drops', `drop-${i}`, true)(
      lathe(
        Array.from({ length: by(9, 17, 29) }, (_, k, n = by(8, 16, 28)): [number, number] => {
          const turn = -PI / 2 + (k / n) * PI
          return [max(0.01, DROP * cos(turn)), DROP * sin(turn) * (turn < 0 ? 1.05 : 0.85)]
        }),
        by(12, 24, 40),
      ),
      'glass',
      COLORS.water,
      true,
    ),
  )

  // --- One large molecule on a stand, to look at ---
  const LEFT = -92
  const stand = body('stand', 'stand')
  stand(new CylinderGeometry(19, 21, 7, by(16, 36, 60)).translate(LEFT, 3.5, 0), 'wood', COLORS.wood)
  stand(new CylinderGeometry(1.8, 1.8, 44, by(8, 16, 24)).translate(LEFT, 29, 0), 'wood', COLORS.metal)
  const SIZE = 5.6
  const oxygen = body('oxygen-atom', 'oxygen')
  const hydrogen = body('hydrogen-atoms', 'hydrogens')
  let first = true
  molecule(
    (geometry, color) => {
      geometry.translate(LEFT, 66, 0)
      ;(first ? oxygen : hydrogen)(geometry, 'ceramic', color, true)
      first = false
    },
    SIZE,
    2,
  )

  // --- Thermometer on the right, with a probe in the water ---
  const RIGHT = 91
  const [LOW, HIGH] = [24, 114]
  const mark = (degrees: number) => LOW + 6 + ((degrees + 20) / 130) * (HIGH - LOW - 8)
  const board = body('thermometer', 'thermometer')
  board(new BoxGeometry(34, 126, 5).translate(RIGHT, 69, -4), 'plastic', COLORS.board)
  board(new BoxGeometry(44, 6, 40).translate(RIGHT, 3, -4), 'plastic', COLORS.wood)
  board(
    new CylinderGeometry(5.6, 5.6, 1.6, by(14, 28, 44)).rotateX(PI / 2).translate(RIGHT, LOW, -0.8),
    'plastic',
    COLORS.mark,
  )
  board(
    new BoxGeometry(6, HIGH - LOW + 4, 0.8).translate(RIGHT, (LOW + HIGH) / 2, -1.2),
    'plastic',
    COLORS.mark,
  )
  for (let degrees = -20; degrees <= 100; degrees += 20) {
    const long = degrees === 0 || degrees === 100
    board(
      new BoxGeometry(long ? 10 : 5, long ? 2 : 1, 0.8).translate(
        RIGHT + 5 + (long ? 5 : 2.5),
        mark(degrees),
        -1.2,
      ),
      'plastic',
      long ? COLORS.red : COLORS.mark,
    )
  }
  const column = body('red-column', 'red-column', true)
  column(new CylinderGeometry(1.7, 1.7, 1, by(10, 18, 28)).translate(0, 0.5, 0), 'plastic', COLORS.red)
  board(ball(4.4, by(12, 24, 36), by(8, 16, 24)).translate(RIGHT, LOW, 1), 'plastic', COLORS.red, true)
  const probe = body('probe', 'probe')
  const path = new CatmullRomCurve3(
    [
      [RIGHT - 4, 128, -8],
      [RIGHT - 24, 141, -8],
      [60, 138, -6],
      [49, RIM + 7, -2],
      [43.3, RIM + 1, -1],
      [36.6, RIM - 7, -1],
      [33, RIM - 18, -4],
      [29, RIM - 36, -13],
      [28, FLOOR + 44, -16],
      [28, FLOOR + 22, -16],
    ].map(([x, y, z]) => new Vector3(x, y, z)),
    false,
    'centripetal',
  )
  probe(new TubeGeometry(path, by(26, 60, 100), 0.9, by(5, 8, 12)), 'rubber', COLORS.wire)
  probe(
    new CylinderGeometry(1.7, 1.7, 24, by(8, 16, 24)).translate(28, FLOOR + 20, -16),
    'machined',
    COLORS.metal,
  )

  // --- Arrows for the heat, on both sides of the beaker ---
  for (const [name, color, way] of [
    ['heat-in', COLORS.heat, 1],
    ['heat-out', COLORS.cold, -1],
  ] as const) {
    const arrow = body('heat-arrows', name, true)
    for (const side of [-1, 1]) {
      const place = (geometry: BufferGeometry) =>
        (way < 0 ? geometry.rotateX(PI) : geometry).translate(side * 54, TOP + 26, 8)
      arrow(place(new CylinderGeometry(2.6, 2.6, 22, by(8, 16, 26)).translate(0, -6, 0)), 'paint', color)
      arrow(place(new ConeGeometry(6.4, 14, by(12, 22, 36)).translate(0, 12, 0)), 'paint', color)
    }
  }

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const one = new Vector3(1, 1, 1)
  const place = (x: number, y: number, z = SHEET) => new Vector3(x, y + FLOOR, z).multiplyScalar(mm)
  const frames = by(96, 144, 192)
  const seen = follow(192)
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {}
    const block = blockAt(phase)
    made['ice'] = {
      position: place(0, bottomAt(phase) + 0.2, 0),
      scale: block > 0.02 ? new Vector3(block, block, block) : none,
    }
    const level = levelAt(phase)
    made['liquid'] = {
      position: place(0, 0.2, 0),
      scale: level > 0.3 ? new Vector3(1, level / ROOM.liquid, 1) : none,
    }
    const moment = phase * 192
    const [before, share] = [Math.floor(moment), moment % 1]
    for (let i = 0; i < MANY; i++) {
      const [a, b] = [seen[before]![i]!, seen[min(before + 1, 192)]![i]!]
      made[`molecule-${i}`] = {
        position: place(a.x + (b.x - a.x) * share, a.y + (b.y - a.y) * share),
        rotation: new Quaternion(...a.turn).slerp(new Quaternion(...b.turn), share),
      }
    }
    BUBBLES.forEach((_, i) => {
      const { x, y, size } = bubbleAt(i, phase)
      made[`bubble-${i}`] = {
        position: place(x, y, SHEET),
        scale: size > 0.02 ? one.clone().multiplyScalar(size) : none,
      }
    })
    DROPS.forEach((_, i) => {
      const { x, y, size } = dropAt(i, phase)
      made[`drop-${i}`] = {
        position: place(x, y),
        scale: size > 0.02 ? one.clone().multiplyScalar(size) : none,
      }
    })
    made['red-column'] = {
      position: new Vector3(RIGHT, LOW, 1).multiplyScalar(mm),
      scale: new Vector3(1, mark(temperatureAt(phase)) - LOW, 1),
    }
    made['heat-in'] = { scale: heatAt(phase) > 0 ? one : none }
    made['heat-out'] = { scale: heatAt(phase) < 0 ? one : none }
    return made
  }
  return { bodies, pose, frames, jumps: [0.64] }
}
