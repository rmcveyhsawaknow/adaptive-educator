// A globe that opens. Slices of 10 degrees in it count from the equator to the north, and from the prime meridian to the
// east. Which slice comes when is in address-globe-motion.ts. The coasts are the same as on the globe in the rooms.
import {
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import {
  EAST,
  eastAt,
  FACE,
  lineAt,
  MIDDLE,
  NORTH,
  northAt,
  pinAt,
  PLACE,
  point,
  R,
  ringAt,
  SLICE,
} from './address-globe-motion.ts'
import { holds, outlines, skin } from './globe.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, workshop, type Point } from './parts.ts'

const { PI } = Math
const COLORS = {
  sea: 0x9cc9de,
  land: 0x8fae6b,
  grid: 0x5f8496,
  zero: 0x7b3f98,
  north: [0xf0a03c, 0xf7cf73],
  east: [0x3f7fb8, 0x8dbbe0],
  ring: 0xe07b1c,
  line: 0x1f5f9e,
  pin: 0x2b2f33,
  steel: 0x9aa2a9,
  wood: 0x8a5f38,
}
const DEGREE = PI / 180

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, lathe, bar } = workshop(tier)
  const up = (geometry: BufferGeometry) => geometry.translate(0, MIDDLE, 0)

  // --- Stand and axis ---
  const stand = body('stand')
  stand(
    lathe([
      [0, 0],
      [0.052, 0],
      [0.052, 0.006],
      [0.03, 0.0105],
      [0.0075, 0.014],
      [0.0065, MIDDLE - R - 0.0035],
      [0, MIDDLE - R - 0.0035],
    ]),
    'wood',
    COLORS.wood,
  )
  body('axis')(
    bar([0, MIDDLE - R - 0.004, 0], [0, MIDDLE + R + 0.014, 0], 0.0018),
    'machined',
    COLORS.steel,
  )

  // --- The ball, the land on it and the thin lines ---
  const [around, down] = [by(36, 72, 108), by(16, 36, 54)]
  const wall = 0.0022
  const profile = (radius: number, from: number, to: number) =>
    Array.from({ length: down + 1 }, (_, i) => {
      const turn = from + ((to - from) * i) / down
      return [Math.cos(turn) * radius, Math.sin(turn) * radius] as const
    })
  body('ball', 'ball', true)(
    up(lathe([...profile(R, -PI / 2, PI / 2), ...profile(R - wall, PI / 2, -PI / 2)], around)),
    'paint',
    COLORS.sea,
  )
  const field = by(10, 10, 5)
  const all = outlines()
  const inland = all.filter((a) => all.some((b) => a !== b && holds(b, a[0]!)))
  const land = all.filter((a) => !inland.includes(a))
  body('land', 'land', true)(
    up(skin(land, field, R + 0.0011, by(12, 12, 3), point)),
    'paint',
    COLORS.land,
    {
      smooth: true,
    },
  )
  // The Caspian Sea is an outline inside another one. It lies on the land as a second skin
  body('ball', 'inland', true)(up(skin(inland, field, R + 0.0016, 0, point)), 'paint', COLORS.sea, {
    smooth: true,
  })
  const grid = body('grid', 'grid', true)
  const thin = [by(3, 5, 8), by(36, 72, 108)] as const
  /** A ring for one latitude. */
  const ring = (latitude: number, thick: number, sides: number, long: number) =>
    new TorusGeometry((R + 0.0008) * Math.cos(latitude * DEGREE), thick, sides, long)
      .rotateX(PI / 2)
      .translate(0, (R + 0.0008) * Math.sin(latitude * DEGREE), 0)
  /** Half a circle from pole to pole for one longitude. */
  const half = (longitude: number, thick: number, sides: number, long: number) =>
    new TorusGeometry(R + 0.0008, thick, sides, long, PI)
      .rotateZ(-PI / 2)
      .rotateY(-(FACE - longitude) * DEGREE)
  for (const latitude of [-60, -30, 30, 60])
    grid(up(ring(latitude, 0.00042, ...thin)), 'paint', COLORS.grid)
  for (let longitude = -150; longitude <= 180; longitude += 30)
    if (longitude)
      grid(up(half(longitude, 0.00042, thin[0], Math.round(thin[1] / 2))), 'paint', COLORS.grid)

  // --- The two lines at zero, and the two lines through the place ---
  const bold = [by(5, 9, 14), by(44, 90, 140)] as const
  body('equator')(up(ring(0, 0.0014, ...bold)), 'paint', COLORS.zero)
  body('prime')(up(half(0, 0.0014, bold[0], bold[1] / 2)), 'paint', COLORS.zero)
  body('ring')(
    ring(PLACE.latitude, 0.0012, ...bold).translate(
      0,
      -(R + 0.0008) * Math.sin(PLACE.latitude * DEGREE),
      0,
    ),
    'paint',
    COLORS.ring,
  )
  body('line')(half(PLACE.longitude, 0.0012, bold[0], bold[1] / 2), 'paint', COLORS.line)

  /** Turns a shape from the right end of the cut to the longitude of the place. */
  const toPlace = (geometry: BufferGeometry) => geometry.rotateY(-(FACE - PLACE.longitude) * DEGREE)

  // --- Slices of 10 degrees. Their 0 is the middle of the globe ---
  const long = R - wall - 0.0008
  const slice = (from: number) => {
    const [a, b] = [from * DEGREE + 0.006, (from + SLICE) * DEGREE - 0.006]
    const shape = new Shape()
    shape.moveTo(Math.cos((a + b) / 2) * 0.004, Math.sin((a + b) / 2) * 0.004)
    shape.lineTo(Math.cos(a) * long, Math.sin(a) * long)
    shape.absarc(0, 0, long, a, b, false)
    shape.closePath()
    return extruded(shape, 0.0034, 0.0003, by(3, 5, 8))
  }
  for (let i = 0; i < NORTH; i++)
    body('north', `north-${i}`)(
      toPlace(slice(i * SLICE).translate(0, 0.0019, 0)),
      'paint',
      COLORS.north[i % 2]!,
    )
  for (let i = 0; i < EAST; i++)
    // The first one starts at the prime meridian
    body('east', `east-${i}`)(slice(FACE - (i + 1) * SLICE).rotateX(PI / 2), 'paint', COLORS.east[i % 2]!)

  // --- The pin. Its 0 is the place on the globe, and it points away from the middle ---
  const pin = body('pin')
  const out = (geometry: BufferGeometry) => toPlace(geometry.rotateZ(PLACE.latitude * DEGREE - PI / 2))
  pin(
    out(new CylinderGeometry(0.0009, 0.0009, 0.02, by(6, 10, 16)).translate(0, 0.01, 0)),
    'machined',
    COLORS.steel,
  )
  pin(
    out(new SphereGeometry(0.0055, by(12, 20, 32), by(8, 14, 22)).translate(0, 0.024, 0)),
    'paint',
    COLORS.pin,
    { smooth: true },
  )
  pin(
    out(new ConeGeometry(0.0026, 0.005, by(8, 14, 22)).rotateX(PI).translate(0, 0.0035, 0)),
    'machined',
    COLORS.steel,
  )

  const at = (...p: Point) => new Vector3(...p)
  const grown = (size: number, position: Vector3): Pose =>
    size < 0.02 ? HIDDEN : { position, scale: at(size, size, size) }
  const pose = (phase: number): Record<string, Pose> => {
    const middle = at(0, MIDDLE, 0)
    const [px, py, pz] = point(PLACE.latitude, PLACE.longitude, R + 0.001)
    const made: Record<string, Pose> = {
      ring: grown(ringAt(phase), at(0, MIDDLE + (R + 0.0008) * Math.sin(PLACE.latitude * DEGREE), 0)),
      line: grown(lineAt(phase), middle),
      pin: grown(pinAt(phase), at(px, MIDDLE + py, pz)),
    }
    for (let i = 0; i < NORTH; i++) made[`north-${i}`] = grown(northAt(i, phase), middle)
    for (let i = 0; i < EAST; i++) made[`east-${i}`] = grown(eastAt(i, phase), middle)
    return made
  }
  return { bodies, pose, frames: 320 }
}
