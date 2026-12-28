// A dial caliper for 6 inches, in its real size. The beam lies along x, and the dial faces z. The cut takes away the
// dial and the front of the case, so that the gears show. How it moves is in dial-caliper-motion.ts.
import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Quaternion,
  Shape,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  INCH,
  needleAt,
  openAt,
  PIN,
  pinAt,
  pinionAt,
  PITCH,
  REACH,
  TEETH,
  thumbAt,
} from './dial-caliper-motion.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'

const { PI, cos, sin } = Math

const COLORS = {
  steel: 0xb4babd,
  slider: 0xa3aaae,
  mark: 0x1c2226,
  strip: 0xe9ecec,
  rack: 0x8d949a,
  brass: 0xc9a24a,
  gold: 0xd9b45c,
  case: 0x39424a,
  bezel: 0x2a3036,
  face: 0xf6f4ec,
  needle: 0xc8402f,
  blade: 0x9aa1a6,
  pin: 0x5f7f9c,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name: string) => {
    const made: Body = { part, name, pieces: [] }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, crease?: number) =>
      void made.pieces.push({ geometry, surface, color, crease })
  }
  const flat = (points: readonly (readonly [number, number])[]) => {
    const shape = new Shape()
    points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)))
    shape.closePath()
    return shape
  }
  /** A flat shape, as thick as from `back` to `front`. */
  const plate = (shape: Shape, back: number, front: number, bevel = 0) =>
    new ExtrudeGeometry(shape, {
      depth: front - back - 2 * bevel,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelOffset: -bevel,
      bevelSegments: by(1, 2, 3),
      curveSegments: by(20, 48, 80),
    }).translate(0, 0, back + bevel)
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  const rod = (radius: number, z0: number, z1: number, sides = by(12, 28, 44)) =>
    new CylinderGeometry(radius, radius, z1 - z0, sides).rotateX(PI / 2).translate(0, 0, (z0 + z1) / 2)
  /** A toothed wheel around z. `turn` is the angle of the middle of one tooth. */
  const gear = (teeth: number, reach: number, z0: number, z1: number, turn: number, spokes = 0) => {
    const depth = (reach / teeth) * 1.9
    const each = (2 * PI) / teeth
    const points: [number, number][] = []
    for (let i = 0; i < teeth; i++)
      for (const [share, radius] of [
        [-0.32, reach - depth * 0.62],
        [-0.12, reach + depth * 0.45],
        [0.12, reach + depth * 0.45],
        [0.32, reach - depth * 0.62],
      ] as const) {
        const at = turn + (i + share) * each
        points.push([radius * cos(at), radius * sin(at)])
      }
    const shape = flat(points)
    // Wide windows between thin spokes, so that the gear behind can be seen
    for (let i = 0; i < spokes; i++) {
      const [from, to] = [(i / spokes) * 2 * PI, ((i + 1) / spokes) * 2 * PI]
      const [inner, outer] = [reach * 0.2, reach * 0.8]
      const half = reach * 0.05
      const window = new Path()
      window.absarc(0, 0, outer, from + half / outer, to - half / outer, false)
      window.absarc(0, 0, inner, to - half / inner, from + half / inner, true)
      window.closePath()
      shape.holes.push(window)
    }
    return plate(shape, z0, z1)
  }

  // --- The beam with its jaw. When the caliper is closed, both jaws meet at x = 0. ---
  const [HALF, BACK, FRONT] = [0.008, -0.0019, 0.0019]
  const END = 0.176
  const beam = body('beam', 'beam')
  beam(plate(flat([[-0.0165, -HALF], [END, -HALF], [END, HALF], [-0.0165, HALF]]), BACK, FRONT, 0.0003), 'machined', COLORS.steel) // prettier-ignore
  const jaw = body('fixed-jaw', 'fixed-jaw')
  // The jaw starts a hair below the beam, so that the two do not share a face
  jaw(plate(flat([[-0.0165, -HALF - 0.0001], [-0.0165, -0.02], [-0.0062, -0.0405], [0, -0.0405], [0, -HALF - 0.0001]]), BACK, FRONT, 0.0003), 'machined', COLORS.steel) // prettier-ignore
  // The straight edges of the inside jaws look away from each other: the one on the beam to the left, the one on the
  // slider to the right. So it is as far across both as between the long jaws. Closed, one lies behind the other.
  const tips = body('inside-jaws', 'inside-fixed')
  tips(plate(flat([[0, HALF + 0.0001], [0, 0.0235], [0.0012, 0.0235], [0.0105, 0.0125], [0.0105, HALF + 0.0001]]), BACK, -0.0001, 0.0002), 'machined', COLORS.steel) // prettier-ignore

  // --- Marks on the beam, read at the left edge of the slider ---
  const EDGE = 0.0135
  const scale = body('beam-scale', 'beam-scale')
  // A light strip, so that the dark marks stand out from the steel
  scale(box(EDGE - 0.002, EDGE + 6 * INCH + 0.002, -HALF + 0.0002, -HALF + 0.0066, FRONT, FRONT + 0.00005), 'paint', COLORS.strip) // prettier-ignore
  for (let i = 0; i <= 60; i++) {
    const x = EDGE + i * 0.1 * INCH
    const high = i % 10 === 0 ? 0.0058 : i % 5 === 0 ? 0.0042 : 0.003
    scale(
      box(x - 0.00013, x + 0.00013, -HALF + 0.0004, -HALF + 0.0004 + high, FRONT, FRONT + 0.00012),
      'paint',
      COLORS.mark,
    )
  }

  // --- The rack: teeth that point down, in front of the beam ---
  const AXIS = { x: 0.037, y: -0.0015 }
  const PINION = { x: AXIS.x - 0.006, y: AXIS.y + 0.0045 }
  const LINE = PINION.y + REACH.pinion
  const [LOW, TOP] = [LINE - PITCH * 0.27, LINE + PITCH * 0.37]
  const FROM = 0.026
  const teeth = Math.floor((END - 0.012 - FROM) / PITCH)
  const row: [number, number][] = []
  // One gap of the rack stands over the middle of the pinion when the jaws are closed
  const START = PINION.x - Math.round((PINION.x - FROM) / PITCH) * PITCH
  for (let i = 0; i < teeth; i++) {
    const x = START + (i + 0.5) * PITCH
    row.push([x - PITCH * 0.36, TOP], [x - PITCH * 0.14, LOW], [x + PITCH * 0.14, LOW], [x + PITCH * 0.36, TOP]) // prettier-ignore
  }
  const rack = body('rack', 'rack')
  rack(
    plate(flat([[START, TOP + 0.0014], [START, TOP], ...row, [START + teeth * PITCH, TOP], [START + teeth * PITCH, TOP + 0.0014]]), FRONT + 0.0001, 0.0031), // prettier-ignore
    'dark-steel',
    COLORS.rack,
  )

  // --- The slider and what moves with it. It is drawn where it stands when the jaws are closed. ---
  const RIGHT = 0.062
  const slider = body('slider', 'slider')
  slider(box(0.0126, RIGHT, HALF + 0.0002, HALF + 0.0032, BACK - 0.0018, FRONT + 0.0018), 'machined', COLORS.slider) // prettier-ignore
  // The lower rail leaves a gap for the thumb wheel, which touches the beam there
  slider(box(0.0002, 0.0465, -HALF - 0.0036, -HALF - 0.0002, BACK - 0.0018, FRONT + 0.0018), 'machined', COLORS.slider) // prettier-ignore
  slider(box(0.0595, RIGHT, -HALF - 0.0036, -HALF - 0.0002, BACK - 0.0018, FRONT + 0.0018), 'machined', COLORS.slider) // prettier-ignore
  slider(box(0, RIGHT, -HALF - 0.0036, HALF + 0.0032, BACK - 0.0032, BACK - 0.0019), 'machined', COLORS.slider) // prettier-ignore
  // Holds the shafts of the gears, below the rack
  slider(box(EDGE, RIGHT, -HALF - 0.0002, LOW - 0.0052, FRONT + 0.0002, FRONT + 0.0009), 'machined', COLORS.slider) // prettier-ignore
  // The edge where the beam is read
  slider(box(EDGE, EDGE + 0.0006, -HALF - 0.0002, LOW - 0.0052, FRONT + 0.0009, FRONT + 0.001), 'paint', COLORS.needle) // prettier-ignore
  const moving = body('sliding-jaw', 'sliding-jaw')
  moving(plate(flat([[0, -HALF - 0.0037], [0, -0.0405], [0.0052, -0.0405], [0.0135, -0.02], [0.0135, -HALF - 0.0037]]), BACK, FRONT, 0.0003), 'machined', COLORS.steel) // prettier-ignore
  const tip = body('inside-jaws', 'inside-moving')
  tip(plate(flat([[0.0125, HALF + 0.0003], [0.0125, 0.0112], [0, 0.0112], [0, 0.0235], [-0.0012, 0.0235], [-0.0105, 0.0125], [-0.0105, HALF + 0.0003]]), 0.0001, FRONT, 0.0002), 'machined', COLORS.steel) // prettier-ignore
  const blade = body('depth-blade', 'depth-blade')
  blade(box(0.05, END, -0.0016, 0.0016, BACK - 0.0012, BACK - 0.0002), 'machined', COLORS.blade)
  blade(box(END - 0.004, END, -0.0016, 0.0002, BACK - 0.0012, BACK - 0.0002), 'machined', COLORS.blade)

  const thumb = body('thumb-wheel', 'thumb-wheel')
  const RIDGE = REACH.thumb
  const ridges = by(16, 28, 36)
  const WHEEL = { x: 0.053, y: -HALF - RIDGE - 0.0001 }
  thumb(
    plate(
      flat(
        Array.from({ length: 2 * ridges }, (_, i) => {
          const r = i % 2 ? RIDGE : RIDGE - 0.0005
          return [r * cos((i * PI) / ridges), r * sin((i * PI) / ridges)] as const
        }),
      ),
      -0.0024,
      0.0024,
    ),
    'brass',
    COLORS.gold,
  )
  slider(box(WHEEL.x - 0.006, WHEEL.x + 0.006, WHEEL.y - 0.0016, -HALF - 0.0036, -0.005, -0.0028), 'machined', COLORS.slider) // prettier-ignore
  slider(rod(0.0013, -0.004, 0.0028).translate(WHEEL.x, WHEEL.y, 0), 'machined', COLORS.steel)

  const clamp = body('clamp-screw', 'clamp-screw')
  const upright = (radius: number, from: number, to: number) =>
    new CylinderGeometry(radius, radius, to - from, by(12, 28, 44)).translate(0.0545, (from + to) / 2, 0)
  clamp(upright(0.0013, HALF + 0.0033, 0.0165), 'machined', COLORS.steel)
  clamp(upright(0.0034, 0.0148, 0.0198), 'brass', COLORS.gold)

  // --- Gears ---
  // A tooth of the pinion points up into the gap of the rack above it
  const pinion = body('pinion', 'pinion')
  pinion(gear(TEETH.pinion, REACH.pinion, FRONT + 0.001, 0.0033, PI / 2), 'brass', COLORS.brass)
  const large = body('large-gear', 'large-gear')
  // From the large gear, the needle gear lies in this direction. One has a tooth there and the other a gap.
  const toward = Math.atan2(AXIS.y - PINION.y, AXIS.x - PINION.x)
  large(gear(TEETH.large, REACH.large, 0.0034, 0.0044, toward, 3), 'brass', COLORS.gold)
  large(rod(0.0009, 0.0033, 0.00465), 'machined', COLORS.steel)
  const small = body('needle-gear', 'needle-gear')
  small(
    gear(TEETH.needle, REACH.needle, 0.0034, 0.0044, toward + PI + PI / TEETH.needle),
    'brass',
    COLORS.brass,
  )
  small(rod(0.00055, 0.0029, 0.0079, by(8, 16, 24)), 'machined', COLORS.steel)

  // --- Case, dial and needle, around the middle of the dial ---
  const R = 0.0182
  const at = <T extends BufferGeometry>(geometry: T) => geometry.translate(AXIS.x, AXIS.y, 0)
  const shell = body('case', 'case')
  const ring = (outer: number, inner: number, z0: number, z1: number) => {
    const shape = new Shape().absarc(0, 0, outer, 0, 2 * PI, false)
    shape.holes.push(new Path().absarc(0, 0, inner, 0, 2 * PI, true))
    return at(plate(shape, z0, z1))
  }
  shell(ring(R, R - 0.0011, FRONT + 0.0019, 0.0086), 'paint', COLORS.case)
  shell(
    at(new TorusGeometry(R + 0.0002, 0.0011, by(6, 12, 18), by(36, 72, 110)).translate(0, 0, 0.0082)),
    'rubber',
    COLORS.bezel,
  )
  const dial = body('dial', 'dial')
  dial(ring(R - 0.0012, 0.0009, 0.0062, 0.0066), 'ceramic', COLORS.face)
  const Z0 = 0.00661
  const Z1 = 0.0067
  for (let i = 0; i < 100; i++) {
    const long = i % 10 === 0 ? 0.0028 : i % 5 === 0 ? 0.0021 : 0.0014
    const thick = i % 10 === 0 ? 0.00019 : 0.0001
    dial(
      at(box(-thick, thick, R - 0.0015 - long, R - 0.0015, Z0, Z1).rotateZ((-2 * PI * i) / 100)),
      'paint',
      COLORS.mark,
    )
  }
  /** Numbers made of bars: top, upper right, lower right, bottom, lower left, upper left, middle. */
  const BARS = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'] // prettier-ignore
  const [w, h, t] = [0.0006, 0.00105, 0.00013]
  const digit = (value: number, x: number, y: number) => {
    const places = [
      [-w, w, 2 * h, 2 * h],
      [w, w, h, 2 * h],
      [w, w, 0, h],
      [-w, w, 0, 0],
      [-w, -w, 0, h],
      [-w, -w, h, 2 * h],
      [-w, w, h, h],
    ] as const
    places.forEach(([x0, x1, y0, y1], i) => {
      if (BARS[value]![i] === '1')
        dial(at(box(x + x0 - t, x + x1 + t, y + y0 - h - t, y + y1 - h + t, Z0, Z1)), 'paint', COLORS.mark)
    })
  }
  for (let i = 0; i < 10; i++) {
    const [x, y] = [0.0112 * sin((2 * PI * i) / 10), 0.0112 * cos((2 * PI * i) / 10)]
    if (i === 0) digit(0, x, y)
    else {
      digit(i, x - 0.0009, y)
      digit(0, x + 0.0009, y)
    }
  }
  const needle = body('needle', 'needle')
  needle(plate(flat([[-0.0004, -0.0042], [0.0004, -0.0042], [0.00035, 0.003], [0.00008, 0.0158], [-0.00008, 0.0158], [-0.00035, 0.003]]), 0.0071, 0.0074), 'paint', COLORS.needle) // prettier-ignore
  needle(rod(0.0011, 0.007, 0.0077), 'paint', COLORS.needle)

  // --- The pin that is measured ---
  const pin = body('pin', 'pin')
  pin(
    new CylinderGeometry(PIN / 2, PIN / 2, 0.03, by(20, 48, 80)).rotateX(PI / 2).translate(PIN / 2, 0, 0),
    'machined',
    COLORS.pin,
  )

  const Z = new Vector3(0, 0, 1)
  const turned = (angle: number) => new Quaternion().setFromAxisAngle(Z, angle)
  const pose = (phase: number): Record<string, Pose> => {
    const open = openAt(phase)
    const position = new Vector3(open, 0, 0)
    const made: Record<string, Pose> = {}
    for (const name of [
      'slider',
      'sliding-jaw',
      'inside-moving',
      'depth-blade',
      'clamp-screw',
      'case',
      'dial',
    ])
      // prettier-ignore
      made[name] = { position }
    made['thumb-wheel'] = {
      position: new Vector3(WHEEL.x + open, WHEEL.y, 0),
      rotation: turned(thumbAt(phase)),
    }
    made['pinion'] = made['large-gear'] = {
      position: new Vector3(PINION.x + open, PINION.y, 0),
      rotation: turned(pinionAt(phase)),
    }
    made['needle-gear'] = made['needle'] = {
      position: new Vector3(AXIS.x + open, AXIS.y, 0),
      rotation: turned(needleAt(phase)),
    }
    made['pin'] = { position: new Vector3(0, -0.052 + 0.022 * pinAt(phase), 0) }
    return made
  }
  return { bodies, pose, frames: 144 }
}
