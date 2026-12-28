// A Mongolian ger as a small model: a folding wall, roof poles, a crown on two posts, and felt around it all. The
// cut takes away the front half of the felt and the frame. How it is taken down is in felt-tent-motion.ts.
import { LatheGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { bedsAt, crownAt, polesAt, roofFeltAt, smokeAt, wallAt, wallFeltAt } from './felt-tent-motion.ts'
import { HIDDEN, smoothPath, turned, workshop, type Point } from './parts.ts'

const { PI, cos, sin } = Math

const COLORS = {
  felt: 0xd2c8b2,
  roll: 0xc9bea6,
  rope: 0x8a5a2e,
  wall: 0xc65a2a,
  pole: 0xd9752e,
  crown: 0xb8431f,
  mark: 0xf0c04a,
  door: 0xc2451e,
  stove: 0x2f3338,
  pipe: 0x6a7076,
  fire: 0xffa02e,
  smoke: 0xd5d8da,
  bed: 0xb4502a,
  blanket: 0x3f77a8,
  floor: 0xb98a55,
  grass: 0x7fa04a,
}

/** The wall, the crown and the gap for the door, which is at +x. */
const [R, HIGH] = [0.15, 0.072]
const CROWN = { r: 0.034, y: 0.12 }
const GAP = 0.155

export function build(tier: Tier): StudySource {
  const { by, bodies, body, lathe, bar, tube, block } = workshop(tier)
  const round = (r: number, y: number, turn: number): Point => [r * cos(turn), y, r * sin(turn)]
  const ends = [GAP, 2 * PI - GAP] as const

  // --- Folding wall: two layers of thin sticks that cross. ---
  const wall = body('wall')
  const [sticks, lean] = [by(34, 48, 60), 0.42]
  for (const side of [1, -1])
    for (let i = 0; i <= sticks; i++) {
      const middle = ends[0] + ((ends[1] - ends[0]) * i) / sticks
      const points: Point[] = []
      for (let n = 0; n <= 4; n++) {
        const share = n / 4
        const turn = middle + side * lean * (share - 0.5)
        if (turn < ends[0] - 0.01 || turn > ends[1] + 0.01) continue
        points.push(round(R + side * 0.0011, 0.002 + share * HIGH, turn))
      }
      if (points.length > 1)
        wall(tube(smoothPath(points), 0.0011, by(3, 8, 12), by(3, 6, 8)), 'wood', COLORS.wall)
    }

  // The same sticks, pushed together: they stand up more, so the wall is narrow and higher
  const folded = body('wall', 'wall-folded')
  for (const side of [1, -1])
    for (let i = 0; i < 13; i++) {
      const x = -0.048 + i * 0.008
      folded(
        bar(
          [x - side * 0.006, 0.002, -0.118 + side * 0.0012],
          [x + side * 0.006, 0.09, -0.118 + side * 0.0012],
          0.0011,
          0.0011,
          by(4, 6, 8),
        ),
        'wood',
        COLORS.wall,
      )
    }

  // --- Poles, crown and posts ---
  const poles = body('poles')
  const count = by(30, 48, 60)
  for (let i = 0; i < count; i++) {
    const turn = ((i + 0.5) / count) * 2 * PI
    poles(
      bar(
        round(R, HIGH + 0.001, turn),
        round(CROWN.r - 0.002, CROWN.y, turn),
        0.0011,
        0.0011,
        by(4, 7, 10),
      ),
      'wood',
      COLORS.pole,
    )
  }
  const crown = body('crown')
  crown(
    new TorusGeometry(CROWN.r, 0.0032, by(6, 10, 14), by(24, 44, 64)).rotateX(PI / 2),
    'wood',
    COLORS.crown,
  )
  crown(
    new TorusGeometry(CROWN.r * 0.42, 0.0018, by(5, 8, 12), by(16, 28, 40))
      .rotateX(PI / 2)
      .translate(0, 0.0075, 0),
    'wood',
    COLORS.crown,
  )
  for (let i = 0; i < 8; i++) {
    const turn = (i / 8) * 2 * PI
    crown(
      tube(
        smoothPath([
          round(CROWN.r, 0, turn),
          round(CROWN.r * 0.72, 0.0052, turn),
          round(CROWN.r * 0.42, 0.0075, turn),
        ]),
        0.0014,
        by(3, 8, 12),
        by(4, 6, 9),
      ),
      'wood',
      COLORS.mark,
    )
  }
  const posts = body('posts')
  for (const side of [1, -1]) {
    posts(
      bar([side * 0.026, 0.002, -0.004], [side * 0.026, CROWN.y - 0.002, -0.004], 0.0021),
      'wood',
      COLORS.crown,
    )
    posts(
      block(0.014, 0.004, 0.005, 0.001).translate(side * 0.026, CROWN.y - 0.006, -0.004),
      'wood',
      COLORS.mark,
    )
  }

  // --- Felt and ropes ---
  const sheet = (points: [number, number][], from: number, to: number) =>
    // A lathe starts at +z and turns to +x. The wall counts from +x to +z
    new LatheGeometry(
      points.map(([r, y]) => new Vector2(r, y)),
      by(30, 60, 90),
      PI / 2 - to,
      to - from,
    )
  body('felt', 'wall-felt')(
    sheet(
      [
        [R + 0.004, 0.0015],
        [R + 0.0085, 0.0015],
        [R + 0.0085, HIGH + 0.003],
        [R + 0.004, HIGH + 0.003],
        [R + 0.004, 0.0015],
      ],
      ...ends,
    ),
    'skin',
    COLORS.felt,
  )
  body('felt', 'roof-felt')(
    lathe(
      [
        [CROWN.r - 0.001, CROWN.y + 0.0035],
        [R + 0.0045, HIGH + 0.0035],
        [R + 0.0105, HIGH - 0.006],
        [R + 0.0135, HIGH - 0.006],
        [R + 0.0085, HIGH + 0.0085],
        [CROWN.r - 0.001, CROWN.y + 0.0085],
        [CROWN.r - 0.001, CROWN.y + 0.0035],
      ],
      by(30, 60, 90),
    ),
    'skin',
    COLORS.felt,
  )
  const ropes = body('ropes')
  for (const y of [0.02, 0.05]) {
    const points = Array.from({ length: 25 }, (_, i) =>
      round(R + 0.0095, y, ends[0] + ((ends[1] - ends[0]) * i) / 24),
    )
    ropes(tube(smoothPath(points), 0.0011, by(28, 60, 90), by(4, 6, 9)), 'skin', COLORS.rope)
  }

  // --- Door ---
  const door = body('door')
  door(block(0.004, 0.062, 0.038, 0.001).translate(0, 0.033, 0), 'paint', COLORS.door)
  door(block(0.0052, 0.024, 0.024, 0.001).translate(0, 0.045, 0), 'paint', COLORS.mark)
  door(block(0.0056, 0.018, 0.018, 0.001).translate(0, 0.045, 0), 'paint', COLORS.door)
  for (const side of [1, -1])
    door(block(0.008, 0.07, 0.005, 0.001).translate(0, 0.036, side * 0.0215), 'wood', COLORS.crown)
  door(block(0.008, 0.005, 0.048, 0.001).translate(0, 0.0725, 0), 'wood', COLORS.crown)

  // --- Stove, beds and chest ---
  const stove = body('stove')
  stove(block(0.03, 0.02, 0.024, 0.0015).translate(0, 0.0155, 0.002), 'cast', COLORS.stove)
  for (const x of [-0.011, 0.011])
    for (const z of [-0.006, 0.01]) stove(bar([x, 0.001, z], [x, 0.006, z], 0.0013), 'cast', COLORS.stove)
  stove(bar([0.006, 0.025, -0.002], [0.006, 0.155, -0.002], 0.0032), 'machined', COLORS.pipe)
  body('stove', 'fire', true)(
    block(0.014, 0.008, 0.0012, 0.001).translate(-0.003, 0.015, 0.0145),
    'spark',
    COLORS.fire,
  )
  const beds = body('beds')
  for (const side of [1, -1]) {
    const turn = side * 0.62
    beds(
      block(0.072, 0.012, 0.03, 0.0015)
        .rotateY(turn)
        .translate(-side * 0.066, 0.0085, -0.09),
      'wood',
      COLORS.bed,
    )
    beds(
      block(0.068, 0.005, 0.027, 0.0015)
        .rotateY(turn)
        .translate(-side * 0.066, 0.017, -0.09),
      'skin',
      COLORS.blanket,
    )
  }
  beds(block(0.044, 0.02, 0.018, 0.0015).translate(0, 0.0125, -0.126), 'paint', COLORS.pole)
  beds(block(0.028, 0.01, 0.0195, 0.001).translate(0, 0.0125, -0.126), 'paint', COLORS.mark)

  // --- What is packed: rolls of felt and a bundle of poles ---
  const roll = (radius: number, long: number) =>
    lathe(
      [
        [0, -long / 2],
        [radius, -long / 2],
        [radius, long / 2],
        [0, long / 2],
      ],
      by(12, 24, 36),
    ).rotateZ(PI / 2)
  const rolls = body('felt', 'felt-rolls')
  for (const [y, z] of [
    [0.0125, -0.0295],
    [0.0125, -0.0535],
    [0.0335, -0.0415],
  ] as const) {
    rolls(roll(0.0115, 0.1).translate(0, y, z), 'skin', COLORS.roll)
    for (const x of [-0.03, 0.03]) rolls(roll(0.0119, 0.0025).translate(x, y, z), 'skin', COLORS.rope)
  }
  const bundle = body('poles', 'pole-bundle')
  for (let i = 0; i < 19; i++) {
    const [r, turn] = i === 0 ? [0, 0] : i < 7 ? [0.0036, i * (PI / 3)] : [0.0071, i * (PI / 6)]
    bundle(
      roll(0.0017, 0.124).translate(0, 0.0115 + r * sin(turn), -0.085 + r * cos(turn)),
      'wood',
      COLORS.pole,
    )
  }
  for (const x of [-0.04, 0.04])
    bundle(roll(0.0095, 0.0025).translate(x, 0.0115, -0.085), 'skin', COLORS.rope)

  // --- Floor, grass and smoke ---
  const disc = (r: number, bottom: number, top: number) =>
    lathe(
      [
        [0, bottom],
        [r, bottom],
        [r, top],
        [0, top],
      ],
      by(32, 60, 90),
    )
  body('floor')(disc(R - 0.004, 0, 0.002), 'wood', COLORS.floor)
  body('grass')(disc(0.2, -0.007, -0.0002), 'skin', COLORS.grass)
  const puffs = 4
  for (let i = 0; i < puffs; i++)
    body('smoke', `puff-${i}`, true)(
      new SphereGeometry(0.0075, by(8, 16, 24), by(6, 12, 18)),
      'gas',
      COLORS.smoke,
    )

  const pose = (phase: number): Record<string, Pose> => {
    /** Goes from its place to a pack and gets small on the way. */
    const packed = (amount: number, x: number, y: number, z: number): Pose => ({
      position: new Vector3(x, y, z).multiplyScalar(1 - amount),
      scale: amount < 0.02 ? HIDDEN.scale! : new Vector3(amount, amount, amount),
    })
    const grown = (amount: number, x: number, y: number, z: number): Pose => ({
      position: new Vector3(x, y, z).multiplyScalar(1 - amount),
      scale: amount < 0.02 ? HIDDEN.scale! : new Vector3(amount, amount, amount),
    })
    const [felt, poles, crown, wall] = [wallFeltAt(phase), polesAt(phase), crownAt(phase), wallAt(phase)]
    const made: Record<string, Pose> = {
      'wall-felt': packed(felt, 0, 0.0125, -0.0415),
      'roof-felt': packed(roofFeltAt(phase), 0, 0.0335, -0.0415),
      ropes: packed(felt, 0, 0.0125, -0.0415),
      'felt-rolls': grown(1 - felt, 0, 0.0125, -0.0415),
      poles: packed(poles, 0, 0.0115, -0.085),
      'pole-bundle': grown(1 - poles, 0, 0.0115, -0.085),
      posts: packed(crown, 0, 0.0115, -0.085),
      crown: {
        position: new Vector3(
          0.098 * (1 - crown),
          0.0055 + (CROWN.y - 0.0055) * crown,
          -0.045 * (1 - crown),
        ),
      },
      wall: packed(wall, 0, 0.045, -0.118),
      'wall-folded': grown(1 - wall, 0, 0.045, -0.118),
      door: {
        position: new Vector3(
          (R + 0.004) * wall - 0.092 * (1 - wall),
          0.002 * (1 - wall),
          -0.075 * (1 - wall),
        ),
        rotation: turned('y', (-PI / 2) * (1 - wall)),
      },
      beds: packed(bedsAt(phase), 0, 0.01, -0.12),
      fire: { scale: smokeAt(phase) < 0.02 ? HIDDEN.scale! : new Vector3(1, 1, 1) },
    }
    for (let i = 0; i < puffs; i++) {
      const along = (i / puffs + phase * 20) % 1
      const size = Math.min(1, along * 6, (1 - along) * 4) * (0.6 + 0.6 * along) * smokeAt(phase) + 1e-4
      made[`puff-${i}`] = {
        position: new Vector3(0.006 + 0.022 * along * along, 0.158 + 0.04 * along, -0.002),
        scale: new Vector3(size, size, size),
      }
    }
    return made
  }
  return { bodies, pose, frames: 240 }
}
