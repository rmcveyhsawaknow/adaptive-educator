// A torch that cuts steel with oxygen and acetylene, over a plate. The cut takes away the front half, so the ways of the
// two gases can be seen. It is drawn thicker than a real one. When it moves is in cutting-torch-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  EDGE,
  fuelAt,
  heatAt,
  leverAt,
  neutralAt,
  oxygenAt,
  PRESS,
  sootyAt,
  steelTo,
  torchAt,
} from './cutting-torch-motion.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, turned, workshop, type Point } from './parts.ts'

const { PI, cos, max, sin } = Math
/** Meters for one unit. */
const S = 0.0075
/** Heights of the way of the oxygen and of the fuel. The tip stands at x = 10.5. */
const OX = 20.4
const FUEL = 18
const TIP = 10.5
const LOW = 8
const PLATE = 5.7
const THICK = 1.6
/** How far the small holes are from the middle of the tip. */
const HOLES = 1.05

const COLORS = {
  grip: 0x3f5a68,
  brass: 0xcfa348,
  tube: 0xc7a25a,
  copper: 0xc8743c,
  oxygen: 0x2f9e62,
  cut: 0x38b6e8,
  fuel: 0x86101f,
  mix: 0x9a55b8,
  steel: 0x9fabb5,
  stand: 0x59646d,
  lever: 0xe0a02e,
  pin: 0x39424a,
  sooty: 0xffa62b,
  outer: 0x8fc4ff,
  cone: 0x1d56e8,
  hot: 0xff5a1f,
  slag: 0xffb03a,
}
type Range = readonly [number, number]

export function build(tier: Tier): StudySource {
  const { by, bodies, body, bar, tube } = workshop(tier)
  const round = by(12, 24, 40)
  const part = (id: string, name = id, unshaded = false) => {
    const add = body(id, name, unshaded)
    return (geometry: BufferGeometry, color: number, surface: Surface = 'paint') =>
      add(geometry.scale(S, S, S), surface, color)
  }
  const box = (x: Range, y: Range, z: Range) =>
    new BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]).translate(
      (x[0] + x[1]) / 2,
      (y[0] + y[1]) / 2,
      (z[0] + z[1]) / 2,
    )
  const rod = (from: Point, to: Point, r: number) => bar(from, to, r, r, round)
  const hoses = (y: number, down: number) =>
    tube(
      smoothPath([
        [-33.5, y, 0],
        [-36, y, 0],
        [-39, y - 0.7 - down, 0],
        [-41.5, y - 3.5 - down, 0],
      ]),
      0.8,
      by(8, 18, 30),
      by(7, 12, 20),
    )

  // --- The torch: metal around the ways of the gases ---
  const handle = part('handle')
  handle(rod([-34, 19.2, 0], [-19.05, 19.2, 0], 2.4), COLORS.grip)
  const mixer = part('mixer')
  mixer(box([-19, -3], [16.9, 21.7], [-1.8, 1.8]), COLORS.brass)
  const tubes = part('tubes')
  tubes(rod([-2.95, OX, 0], [8.15, OX, 0], 0.8), COLORS.tube)
  tubes(rod([-2.95, FUEL, 0], [8.15, FUEL, 0], 0.8), COLORS.tube)
  part('head')(box([8.2, 12.8], [16.6, 21.9], [-2, 2]), COLORS.brass)
  const tip = part('tip')
  tip(bar([TIP, 11.5, 0], [TIP, 16.55, 0], 1.9, 2, round), COLORS.copper)
  tip(bar([TIP, 11.48, 0], [TIP, LOW, 0], 1.9, 1.5, round), COLORS.copper)
  const oxygenHose = part('hoses', 'oxygen-hose')
  oxygenHose(hoses(OX, 0), COLORS.oxygen, 'rubber')
  part('hoses', 'fuel-hose')(hoses(FUEL, 0.8), COLORS.fuel, 'rubber')

  // --- What flows. Each way is a colored rod, and it is there only while its gas flows ---
  const oxygen = part('oxygen')
  oxygen(rod([-33.9, OX, 0], [-12.75, OX, 0], 0.42), COLORS.oxygen)
  part('oxygen', 'branch')(rod([-17, OX - 0.4, 0], [-17, FUEL + 0.35, 0], 0.32), COLORS.oxygen)
  part('fuel')(rod([-33.9, FUEL, 0], [-27, FUEL, 0], 0.42), COLORS.fuel)
  part('fuel', 'fuel-on')(rod([-27, FUEL, 0], [-17.35, FUEL, 0], 0.42), COLORS.fuel)
  const mix = (name: string, color: number) => {
    const add = part('mix', name)
    add(rod([-17.3, FUEL, 0], [TIP - HOLES, FUEL, 0], 0.42), color)
    add(new TorusGeometry(HOLES, 0.38, by(6, 10, 14), round).rotateX(PI / 2).translate(TIP, FUEL, 0), color)
    for (let i = 0; i < 6; i++) {
      const [x, z] = [TIP + HOLES * cos((i * PI) / 3), HOLES * sin((i * PI) / 3)]
      add(rod([x, FUEL, z], [x, LOW + 0.02, z], 0.2), color)
    }
  }
  mix('mix-poor', COLORS.fuel)
  mix('mix', COLORS.mix)
  const jet = part('jet')
  jet(rod([-11.2, OX, 0], [TIP, OX, 0], 0.42), COLORS.cut)
  jet(rod([TIP, OX, 0], [TIP, LOW, 0], 0.42), COLORS.cut)
  jet(rod([TIP, LOW, 0], [TIP, 1.2, 0], 0.26), COLORS.cut, 'flame')

  // --- What a hand moves ---
  const knob = (name: string, x: number, y: number, color: number) => {
    const add = part('knobs', name)
    add(
      new CylinderGeometry(0.3, 0.3, 2.6, round).rotateX(PI / 2).translate(0, 0, 1.6),
      COLORS.pin,
      'dark-steel',
    )
    add(new CylinderGeometry(1.25, 1.25, 0.9, round).rotateX(PI / 2).translate(0, 0, 3.2), color)
    add(box([-0.22, 0.22], [-1.2, 1.2], [3.66, 3.95]), COLORS.pin)
    return [x, y] as const
  }
  const places = {
    'oxygen-knob': knob('oxygen-knob', -17, 19.2, COLORS.oxygen),
    'fuel-knob': knob('fuel-knob', -27, FUEL, COLORS.fuel),
  }
  /** Its thick end stands in the way of the oxygen. Pushed down, its narrow waist does. */
  const pin = part('valve')
  pin(rod([-12, 19.85, 0], [-12, 20.95, 0], 0.72), COLORS.pin, 'dark-steel')
  pin(rod([-12, 20.95, 0], [-12, 21.9, 0], 0.22), COLORS.pin, 'dark-steel')
  pin(rod([-12, 21.9, 0], [-12, 23.1, 0], 0.72), COLORS.pin, 'dark-steel')
  part('valve', 'waist-flow')(rod([-12.8, OX, 0], [-11.15, OX, 0], 0.42), COLORS.cut)
  const post = part('lever', 'lever-post')
  post(box([-4.6, -3.4], [21.75, 23], [-0.6, 0.6]), COLORS.brass)
  const lever = part('lever')
  lever(box([-24, 0.5], [-0.3, 0.3], [-1, 1]), COLORS.lever)
  lever(new CylinderGeometry(0.5, 0.5, 2.3, round).rotateX(PI / 2), COLORS.pin, 'dark-steel')

  // --- Flames. The big one is drawn from the tip down, so that it can be pressed flat by the plate ---
  const cone = (r: number, long: number, x = 0, z = 0) =>
    new ConeGeometry(r, long, round, 1, true).rotateX(PI).translate(x, -long / 2, z)
  const sooty = part('flame', 'sooty', true)
  sooty(cone(1.7, 6.6), COLORS.sooty, 'flame')
  sooty(cone(1, 4), 0xffe08a, 'flame')
  part('flame', 'outer', true)(cone(1.9, 5.4), COLORS.outer, 'gas')
  const cones = part('flame', 'cones', true)
  for (let i = 0; i < 6; i++)
    cones(cone(0.36, 1.9, HOLES * cos((i * PI) / 3), HOLES * sin((i * PI) / 3)), COLORS.cone, 'flame')

  // --- The steel. The line of the cut gets shorter from the right ---
  const plate = part('plate')
  plate(box([-9, EDGE], [PLATE - THICK, PLATE], [-6, -0.42]), COLORS.steel)
  plate(box([-9, EDGE], [PLATE - THICK, PLATE], [0.42, 6]), COLORS.steel)
  // Two bars under the plate, across the cut
  for (const x of [
    [-8.4, -6.6],
    [1, 2.8],
  ] as const)
    // prettier-ignore
    for (const z of [[-5.8, -0.02], [0.02, 5.8]] as const) // prettier-ignore
      plate(box(x, [0, PLATE - THICK - 0.02], z), COLORS.stand)
  const strip = part('plate', 'strip')
  for (const z of [[-0.42, -0.02], [0.02, 0.42]] as const) strip(box([0, 1], [PLATE - THICK, PLATE], z), COLORS.steel) // prettier-ignore
  const glow = part('glow', 'glow', true)
  for (const z of [
    [-1.5, -0.01],
    [0.01, 1.5],
  ] as const)
    // prettier-ignore
    glow(box([-2.2, 0.05], [PLATE - THICK - 0.03, PLATE + 0.06], z), COLORS.hot, 'spark')
  // Burnt iron falls in three bunches, one after the other
  const bunches = [0, 1, 2]
  for (const k of bunches) {
    const drops = part('slag', `slag-${k}`, true)
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + k
      drops(
        new SphereGeometry(0.16 + 0.06 * (i % 3), by(6, 10, 16), by(4, 7, 10)).translate(
          0.75 * sin(a),
          -0.42 * i,
          0.5 * cos(a * 1.7),
        ),
        COLORS.slag,
        'spark',
      )
    }
  }

  const at = (x: number, y = 0, z = 0) => new Vector3(x * S, y * S, z * S)
  const pose = (phase: number): Record<string, Pose> => {
    const x = torchAt(phase)
    const torch: Pose = { position: at(x) }
    const [fuel, ox, press] = [fuelAt(phase), oxygenAt(phase), leverAt(phase)]
    const sized = (y: number, wide: number, long: number): Pose =>
      wide < 0.02 || long < 0.02
        ? HIDDEN
        : { position: at(x + TIP, y), scale: new Vector3(wide, long, wide) }
    const near = max(0, Math.min(1, (3 - x) / 3))
    const made: Record<string, Pose> = {}
    for (const name of [
      'handle',
      'mixer',
      'tubes',
      'head',
      'tip',
      'oxygen-hose',
      'fuel-hose',
      'oxygen',
      'fuel',
      'lever-post',
    ])
      made[name] = torch
    made.branch = ox > 0.3 ? torch : HIDDEN
    made['fuel-on'] = fuel > 0.3 ? torch : HIDDEN
    made['mix-poor'] = fuel > 0.3 && ox <= 0.3 ? torch : HIDDEN
    made.mix = fuel > 0.3 && ox > 0.3 ? torch : HIDDEN
    made.jet = press > 0.6 ? torch : HIDDEN
    made['waist-flow'] = press > 0.6 ? torch : HIDDEN
    for (const [name, [kx, ky]] of Object.entries(places))
      made[name] = {
        position: at(x + kx, ky),
        rotation: turned('z', (name === 'fuel-knob' ? fuel : ox) * 0.75 * PI),
      }
    made.valve = { position: at(x, -PRESS * press) }
    // The lever presses on the pin 8 units from its joint
    made.lever = { position: at(x - 4, 22.9 + 0.5), rotation: turned('z', -0.125 * (1 - press)) }
    made.sooty = sized(LOW, sootyAt(phase), sootyAt(phase))
    // Over the plate, the flame spreads out on the steel
    made.outer = sized(LOW, neutralAt(phase) * (1 + 0.5 * near), neutralAt(phase) * (1 - 0.6 * near))
    made.cones = sized(LOW, neutralAt(phase), neutralAt(phase))
    made.plate = {}
    const to = steelTo(phase)
    made.strip = { position: at(-9), scale: new Vector3(to + 9, 1, 1) }
    const heat = heatAt(phase)
    made.glow = heat < 0.05 ? HIDDEN : { position: at(to), scale: new Vector3(heat, 1, heat) }
    for (const k of bunches) {
      const fall = (phase * 45 + k / 3) % 1
      const size = press > 0.9 ? Math.min(1, 5 * fall, 5 * (1 - fall)) : 0
      made[`slag-${k}`] =
        size < 0.05
          ? HIDDEN
          : {
              position: at(x + TIP, PLATE - THICK - 0.3 - 1.6 * fall),
              scale: new Vector3(size, size, size),
            }
    }
    return made
  }
  return { bodies, pose, frames: by(180, 220, 260) }
}
