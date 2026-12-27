// Reference scenes for the art direction. They show the look. The real rooms are built in issues #34 to #38.
import { ConeGeometry, Group, PerspectiveCamera, Scene } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {
  COLOR,
  contactShadows,
  HAIR,
  Kit,
  lightRoom,
  SAFETY,
  SIZE,
  SKIN,
  type Vec3,
} from '../../../src/env/look'

export interface Reference {
  scene: Scene
  camera: PerspectiveCamera
}
type Spot = { at: Vec3; size: readonly [number, number] }

function view(from: Vec3, to: Vec3, fov = 38): PerspectiveCamera {
  const camera = new PerspectiveCamera(fov, 1, 0.1, 40)
  camera.position.set(...from)
  camera.lookAt(...to)
  return camera
}

function room(kit: Kit, wall: number, floor: number, { planks = false, side = wall } = {}) {
  const h = SIZE.wallHeight
  kit.box([6.4, 0.1, 5.4], floor, { at: [0, -0.05, 0] })
  if (planks)
    for (let i = 0; i < 9; i++)
      kit.box([6.4, 0.006, 0.012], COLOR.walnut, { at: [0, 0.001, -2.4 + i * 0.6] })
  kit.box([6.4, h, 0.12], wall, { at: [0, h / 2, -2.66] })
  kit.box([0.12, h, 5.4], side, { at: [-3.2, h / 2, 0] })
  kit.box([6.3, 0.12, 0.03], COLOR.paper, { at: [0, 0.06, -2.585] })
  kit.box([0.03, 0.12, 5.3], COLOR.paper, { at: [-3.125, 0.06, 0] })
}

function window(kit: Kit, x: number, y: number, w: number, h: number, sky: number) {
  const z = -2.58
  kit.box([w + 0.16, h + 0.16, 0.06], COLOR.paper, { at: [x, y, z] })
  kit.box([w, h, 0.02], sky, { at: [x, y, z + 0.035], finish: 'glow' })
  kit.box([0.05, h, 0.04], COLOR.paper, { at: [x, y, z + 0.05] })
  kit.box([w, 0.05, 0.04], COLOR.paper, { at: [x, y, z + 0.05] })
  kit.box([w + 0.3, 0.05, 0.2], COLOR.paper, { at: [x, y - h / 2 - 0.1, z + 0.08] })
}

function table(kit: Kit, [x, , z]: Vec3, [w, h, d]: Vec3, top: number, legs: number) {
  kit.box([w, 0.05, d], top, { at: [x, h - 0.025, z] })
  kit.box([w - 0.16, 0.08, d - 0.14], legs, { at: [x, h - 0.09, z] })
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      kit.box([0.06, h - 0.05, 0.06], legs, {
        at: [x + sx * (w / 2 - 0.07), (h - 0.05) / 2, z + sz * (d / 2 - 0.07)],
      })
}

function plant(kit: Kit, [x, y, z]: Vec3, size = 1) {
  kit.cylinder([0.13 * size, 0.09 * size], 0.2 * size, COLOR.terracotta, { at: [x, y + 0.1 * size, z] })
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9
    const tilt = 0.35 + (i % 3) * 0.2
    kit.add(leafShape(size), i % 2 ? COLOR.leaf : 0x47713a, {
      at: [x, y + 0.2 * size, z],
      turn: [tilt * Math.cos(a), a, tilt * Math.sin(a)],
    })
  }
}
const leafShape = (s: number) => new ConeGeometry(0.06 * s, 0.5 * s, 4).translate(0, 0.25 * s, 0)

function books(kit: Kit, x: number, y: number, z: number, count: number, seed: number) {
  const colors = [COLOR.coral, COLOR.teal, COLOR.brass, COLOR.plum, COLOR.denim, COLOR.cream]
  let left = x
  for (let i = 0; i < count; i++) {
    const n = (i * 7 + seed * 5) % 6
    const w = 0.035 + (n % 3) * 0.014
    const h = 0.22 + ((n * 5) % 4) * 0.022
    kit.box([w, h, 0.17], colors[(i * 5 + seed) % 6], { at: [left + w / 2, y + h / 2, z] })
    left += w + 0.004
  }
}

/** A simulated classmate. Simple shapes, two dots for eyes, and never a likeness of a real person. */
function person({
  skin = 0,
  hair = 0,
  shirt = COLOR.teal as number,
  style = 'short' as 'short' | 'bun' | 'wrap' | 'long',
  height = SIZE.child as number,
}): Group {
  const kit = new Kit()
  const s = height / 1.25
  const seat = SIZE.seatHeight
  kit.cylinder([0.115 * s, 0.155 * s], 0.42 * s, shirt, { at: [0, seat + 0.21 * s, 0] })
  kit.box([0.28 * s, 0.13 * s, 0.4 * s], COLOR.denim, { at: [0, seat + 0.05, -0.16 * s] })
  for (const side of [-1, 1]) {
    kit.box([0.11 * s, seat, 0.12 * s], COLOR.denim, { at: [side * 0.08 * s, seat / 2, -0.32 * s] })
    kit.box([0.12 * s, 0.07, 0.2 * s], COLOR.rubber, { at: [side * 0.08 * s, 0.035, -0.37 * s] })
    kit.cylinder(
      0.042 * s,
      0.3 * s,
      shirt,
      { at: [side * 0.17 * s, seat + 0.27 * s, -0.1 * s], turn: [0.95, 0, side * 0.12] },
      8,
    )
    kit.ball(0.05 * s, SKIN[skin], { at: [side * 0.16 * s, seat + 0.19 * s, -0.25 * s] })
  }
  const y = seat + 0.56 * s
  kit.cylinder(0.05 * s, 0.1 * s, SKIN[skin], { at: [0, seat + 0.44 * s, 0] }, 8)
  kit.ball(0.145 * s, SKIN[skin], { at: [0, y, 0] }, 2)
  for (const side of [-1, 1])
    kit.ball(0.016 * s, COLOR.rubber, { at: [side * 0.052 * s, y + 0.01, -0.138 * s] })
  const cap = style === 'wrap' ? shirt : HAIR[hair]
  kit.spin(
    [
      [0.155, -0.03],
      [0.16, 0.02],
      [0.135, 0.095],
      [0.08, 0.145],
      [0, 0.162],
    ].map(([r, h]) => [r * s, h * s] as const),
    cap,
    { at: [0, y + 0.012, 0.018 * s], turn: [0.32, 0, 0] },
  )
  if (style === 'bun') kit.ball(0.07 * s, cap, { at: [0, y + 0.15 * s, 0.09 * s] })
  if (style === 'long') kit.box([0.26 * s, 0.26 * s, 0.09 * s], cap, { at: [0, y - 0.09 * s, 0.1 * s] })
  if (style === 'wrap')
    kit.cylinder([0.13 * s, 0.17 * s], 0.13 * s, cap, { at: [0, y - 0.14 * s, 0.03 * s] })
  return kit.build()
}

function chair(kit: Kit, x: number, z: number, color: number) {
  kit.box([0.4, 0.04, 0.38], color, { at: [x, SIZE.seatHeight - 0.02, z] })
  kit.box([0.38, 0.24, 0.035], color, { at: [x, 0.74, z + 0.2], turn: [0.1, 0, 0] })
  for (const sx of [-1, 1]) {
    kit.box([0.03, 0.44, 0.03], COLOR.iron, { at: [x + sx * 0.17, 0.22, z - 0.15] })
    kit.box([0.03, 0.8, 0.03], COLOR.iron, { at: [x + sx * 0.17, 0.4, z + 0.18] })
  }
}

function nook(shadows: boolean): Reference {
  const scene = new Scene()
  const kit = new Kit()
  room(kit, COLOR.spruce, COLOR.oak, { planks: true })
  window(kit, -0.75, 1.65, 1.15, 1.2, 0x33506e)
  for (const [x, y] of [
    [-1.1, 1.95],
    [-0.5, 2.05],
    [-0.95, 1.5],
    [-0.35, 1.75],
  ])
    kit.ball(0.012, COLOR.cream, { at: [x, y, -2.52], finish: 'glow' }, 0)
  // Curtains
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++)
      kit.cylinder(
        0.055,
        1.6,
        COLOR.coral,
        { at: [-0.75 + side * (0.68 + i * 0.075), 1.58, -2.48 + (i % 2) * 0.03] },
        8,
      )
  kit.cylinder(0.018, 2.2, COLOR.brass, { at: [-0.75, 2.42, -2.47], turn: [0, 0, Math.PI / 2] }, 8)
  // Desk, open book and lamp
  table(kit, [-0.75, 0, -2.05], [1.5, SIZE.deskHeight, 0.7], COLOR.walnut, COLOR.walnut)
  const top = SIZE.deskHeight
  for (const side of [-1, 1])
    kit.box([0.2, 0.025, 0.28], COLOR.paper, {
      at: [-0.8 + side * 0.1, top + 0.022, -1.95],
      turn: [0, 0, side * 0.09],
    })
  kit.box([0.43, 0.012, 0.3], COLOR.teal, { at: [-0.8, top + 0.006, -1.95] })
  kit.cylinder(0.04, 0.09, COLOR.brass, { at: [-1.22, top + 0.045, -2.15] })
  for (let i = 0; i < 3; i++)
    kit.cylinder(
      0.006,
      0.17,
      [COLOR.coral, COLOR.teal, COLOR.brass][i],
      { at: [-1.23 + i * 0.015, top + 0.12, -2.15], turn: [0.1 * i, 0, 0.12 * (i - 1)] },
      6,
    )
  kit.cylinder(0.08, 0.025, COLOR.iron, { at: [-0.25, top + 0.012, -2.2] })
  kit.cylinder(0.012, 0.36, COLOR.brass, { at: [-0.25, top + 0.19, -2.2] }, 8)
  kit.cylinder([0.07, 0.15], 0.17, COLOR.lamplight, { at: [-0.25, top + 0.42, -2.2], finish: 'glow' })
  chair(kit, -0.75, -1.35, COLOR.brass)
  // Shelves
  kit.box([1.5, 2.2, 0.03], COLOR.walnut, { at: [1.5, 1.1, -2.57] })
  for (const x of [0.76, 2.24]) kit.box([0.04, 2.2, 0.3], COLOR.walnut, { at: [x, 1.1, -2.44] })
  for (let i = 0; i < 6; i++)
    kit.box([1.46, 0.035, 0.3], COLOR.walnut, { at: [1.5, 0.05 + i * 0.425, -2.44] })
  books(kit, 0.8, 0.075, -2.42, 21, 1)
  books(kit, 0.8, 0.5, -2.42, 13, 2)
  kit
    .ball(0.12, COLOR.teal, { at: [1.95, 0.66, -2.42] }, 2)
    .ring(0.14, 0.008, COLOR.brass, { at: [1.95, 0.66, -2.42], turn: [0, 0.4, 0.4] })
    .cylinder([0.02, 0.07], 0.05, COLOR.brass, { at: [1.95, 0.52, -2.42] })
  books(kit, 1.25, 0.925, -2.42, 16, 3)
  plant(kit, [1.0, 0.92, -2.42], 0.5)
  books(kit, 0.8, 1.35, -2.42, 17, 4)
  kit.box([0.3, 0.2, 0.2], COLOR.brass, { at: [2.0, 1.45, -2.42] })
  books(kit, 1.1, 1.775, -2.42, 19, 5)
  // Reading corner
  kit.cylinder(1.15, 0.02, COLOR.plum, { at: [0.95, 0.012, -0.7] }, 28)
  kit.cylinder(0.95, 0.022, COLOR.cream, { at: [0.95, 0.014, -0.7] }, 28)
  kit.cylinder(0.85, 0.024, COLOR.plum, { at: [0.95, 0.016, -0.7] }, 28)
  const seat = new Kit()
  seat.box([0.78, 0.26, 0.72], COLOR.coral, { at: [0, 0.27, 0] })
  seat.box([0.62, 0.13, 0.62], 0xea8066, { at: [0, 0.45, 0.04] })
  seat.box([0.78, 0.75, 0.18], COLOR.coral, { at: [0, 0.68, -0.33], turn: [-0.14, 0, 0] })
  for (const s of [-1, 1]) seat.box([0.15, 0.36, 0.74], COLOR.coral, { at: [s * 0.4, 0.46, 0] })
  for (const [x, z] of [
    [-0.33, -0.3],
    [0.33, -0.3],
    [-0.33, 0.3],
    [0.33, 0.3],
  ])
    seat.cylinder([0.03, 0.02], 0.15, COLOR.walnut, { at: [x, 0.075, z] }, 8)
  seat.box([0.34, 0.3, 0.1], COLOR.brass, { at: [0.08, 0.64, -0.17], turn: [-0.25, 0, 0.12] })
  const chairGroup = seat.build()
  chairGroup.position.set(1.15, 0.02, -0.95)
  chairGroup.rotation.y = -0.55
  scene.add(chairGroup)
  kit
    .cylinder(0.2, 0.03, COLOR.walnut, { at: [0.35, 0.5, -0.75] }, 18)
    .cylinder(0.025, 0.5, COLOR.walnut, { at: [0.35, 0.25, -0.75] }, 8)
    .cylinder(0.13, 0.02, COLOR.walnut, { at: [0.35, 0.03, -0.75] })
  kit.cylinder([0.04, 0.034], 0.08, COLOR.cream, { at: [0.35, 0.555, -0.72] })
  plant(kit, [-2.7, 0, -2.1], 1.7)
  // Pictures
  kit
    .box([0.035, 0.5, 0.4], COLOR.brass, { at: [-3.12, 1.65, -0.9] })
    .box([0.04, 0.42, 0.32], COLOR.cream, { at: [-3.115, 1.65, -0.9] })
    .box([0.045, 0.16, 0.28], COLOR.coral, { at: [-3.11, 1.54, -0.9] })
  scene.add(
    kit.build(),
    contactShadows([
      { at: [-0.75, 0, -2.05], size: [1.7, 0.9] },
      { at: [-0.75, 0, -1.3], size: [0.55, 0.6] },
      { at: [1.15, 0.03, -0.95], size: [1.1, 1.1] },
      { at: [1.5, 0, -2.4], size: [1.6, 0.6] },
      { at: [-2.7, 0, -2.1], size: [0.55, 0.55] },
      { at: [0.35, 0.03, -0.75], size: [0.4, 0.4] },
    ]),
  )
  lightRoom(scene, 'evening', {
    shadows,
    lamps: [
      { at: [-0.25, 1.25, -1.9], strength: 5 },
      { at: [1.9, 1.9, -0.6], strength: 4 },
    ],
  })
  return { scene, camera: view([2.5, 2.0, 3.5], [-0.05, 0.92, -1.5]) }
}

function classroom(shadows: boolean): Reference {
  const scene = new Scene()
  const kit = new Kit()
  room(kit, COLOR.plaster, COLOR.pine, { side: COLOR.sky })
  kit.box([6.3, 0.9, 0.02], COLOR.sky, { at: [0, 0.57, -2.585] })
  // Board with a fraction strip drawn on it
  kit
    .box([2.9, 1.3, 0.05], COLOR.oak, { at: [0.35, 1.72, -2.56] })
    .box([2.76, 1.16, 0.05], 0x2f5148, { at: [0.35, 1.72, -2.545] })
  for (let i = 0; i < 4; i++) {
    kit.box([0.4, 0.2, 0.01], i < 2 ? COLOR.brass : 0x47695f, { at: [-0.42 + i * 0.43, 1.92, -2.515] })
  }
  for (let i = 0; i < 2; i++)
    kit.box([0.83, 0.2, 0.01], i ? 0x47695f : COLOR.coral, { at: [-0.2 + i * 0.86, 1.56, -2.515] })
  kit.box([2.9, 0.04, 0.12], COLOR.oak, { at: [0.35, 1.06, -2.5] })
  window(kit, -2.25, 1.75, 0.95, 1.2, COLOR.daylight)
  // Shelf with cubbies
  kit.box([0.34, 0.9, 2.2], COLOR.oak, { at: [-2.95, 0.45, -1.1] })
  for (let i = 0; i < 4; i++)
    kit
      .box([0.02, 0.32, 0.46], [COLOR.coral, COLOR.brass, COLOR.teal, COLOR.plum][i], {
        at: [-2.775, 0.64, -1.92 + i * 0.545],
      })
      .box([0.02, 0.32, 0.46], [COLOR.teal, COLOR.cream, COLOR.coral, COLOR.brass][i], {
        at: [-2.775, 0.24, -1.92 + i * 0.545],
      })
  kit
    .ball(0.16, COLOR.teal, { at: [-2.95, 1.13, -1.6] }, 2)
    .cylinder([0.03, 0.1], 0.08, COLOR.brass, { at: [-2.95, 0.94, -1.6] })
  plant(kit, [-2.95, 0.9, -0.5], 0.7)
  const spots: Spot[] = [{ at: [-2.9, 0, -1.1], size: [0.6, 2.4] }]
  const seats: [number, number, Parameters<typeof person>[0] | null][] = [
    [-1.35, -1.0, { skin: 3, hair: 0, shirt: COLOR.brass, style: 'bun' }],
    [0.15, -1.0, { skin: 1, shirt: COLOR.plum, style: 'wrap' }],
    [1.65, -1.0, { skin: 0, hair: 2, shirt: COLOR.teal }],
    [-1.35, 0.55, { skin: 4, hair: 0, shirt: COLOR.coral }],
    [0.15, 0.55, null],
  ]
  for (const [i, [x, z, who]] of seats.entries()) {
    table(kit, [x, 0, z - 0.45], [0.75, 0.66, 0.5], COLOR.pine, COLOR.iron)
    chair(kit, x, z + 0.1, i % 2 ? COLOR.teal : COLOR.coral)
    kit.box([0.21, 0.012, 0.28], COLOR.paper, {
      at: [x - 0.05, 0.667, z - 0.45],
      turn: [0, 0.12 * (i % 3) - 0.1, 0],
    })
    kit.cylinder(
      0.007,
      0.16,
      COLOR.brass,
      { at: [x + 0.18, 0.668, z - 0.42], turn: [Math.PI / 2, 0, 0.4] },
      6,
    )
    spots.push({ at: [x, 0, z - 0.2], size: [0.95, 1.15] })
    if (who) {
      const pupil = person({ height: 1.12, ...who })
      pupil.position.set(x, 0, z + 0.06)
      scene.add(pupil)
    }
  }
  scene.add(kit.build(), contactShadows(spots))
  lightRoom(scene, 'day', { shadows })
  return { scene, camera: view([2.6, 2.35, 3.7], [-0.2, 0.85, -1.2]) }
}

function hazardStripes(kit: Kit, x: number, z: number, length: number) {
  const n = Math.round(length / 0.12)
  for (let i = 0; i < n; i++)
    kit.box([0.118, 0.008, 0.08], i % 2 ? COLOR.rubber : SAFETY.caution, {
      at: [x - length / 2 + (i + 0.5) * 0.12, 0.005, z],
    })
}

function extinguisher(kit: Kit, [x, y, z]: Vec3) {
  kit
    .cylinder(0.075, 0.38, SAFETY.stop, { at: [x, y, z] })
    .cylinder([0.03, 0.07], 0.07, SAFETY.stop, { at: [x, y + 0.22, z] })
    .box([0.05, 0.05, 0.12], COLOR.rubber, { at: [x, y + 0.29, z + 0.02] })
}

function welding(shadows: boolean): Reference {
  const scene = new Scene()
  const kit = new Kit()
  room(kit, COLOR.slate, COLOR.concrete)
  // Curtain on the left, in the amber that welding screens use
  kit.cylinder(
    0.02,
    3.2,
    COLOR.steel,
    { at: [-2.4, 2.25, -1.0], turn: [Math.PI / 2, 0, 0], finish: 'metal' },
    8,
  )
  for (let i = 0; i < 13; i++)
    kit.box([0.03, 1.95, 0.235], i % 2 ? 0xb5562a : 0xc4662f, {
      at: [-2.4 + (i % 2) * 0.035, 1.22, -2.4 + i * 0.235],
    })
  // Steel table with the work clamped down
  const h = SIZE.benchHeight
  kit.box([1.7, 0.05, 0.85], COLOR.iron, { at: [-0.35, h, -1.35], finish: 'metal' })
  for (const [x, z] of [
    [-1.1, -1.7],
    [0.4, -1.7],
    [-1.1, -1.0],
    [0.4, -1.0],
  ])
    kit.box([0.08, h, 0.08], COLOR.iron, { at: [x, h / 2, z] })
  kit.box([1.5, 0.03, 0.65], COLOR.iron, { at: [-0.35, 0.28, -1.35] })
  kit
    .box([0.62, 0.02, 0.2], COLOR.steel, { at: [-0.4, h + 0.037, -1.42], finish: 'metal' })
    .box([0.62, 0.02, 0.2], COLOR.steel, { at: [-0.4, h + 0.037, -1.21], finish: 'metal' })
  for (let i = 0; i < 22; i++)
    kit.cylinder(
      0.014,
      0.012,
      i > 18 ? 0xff9a4a : 0x6d7278,
      { at: [-0.68 + i * 0.016, h + 0.052, -1.315], turn: [0, 0, 0.35], finish: i > 18 ? 'glow' : 'metal' },
      8,
    )
  for (const x of [-0.62, -0.16])
    kit
      .box([0.05, 0.11, 0.07], COLOR.brass, { at: [x, h + 0.09, -1.55] })
      .cylinder(0.014, 0.16, COLOR.steel, { at: [x, h + 0.14, -1.5], finish: 'metal' }, 8)
  // Torch
  const tip: Vec3 = [-0.31, h + 0.085, -1.315]
  kit.cylinder([0.016, 0.022], 0.09, COLOR.copper, {
    at: [tip[0] + 0.02, tip[1] + 0.04, tip[2] + 0.02],
    turn: [0.35, 0, -0.45],
    finish: 'metal',
  })
  kit.cylinder(0.02, 0.17, COLOR.steel, {
    at: [tip[0] + 0.085, tip[1] + 0.13, tip[2] + 0.07],
    turn: [0.5, 0, -0.7],
    finish: 'metal',
  })
  kit.box([0.05, 0.055, 0.2], COLOR.rubber, {
    at: [tip[0] + 0.19, tip[1] + 0.185, tip[2] + 0.16],
    turn: [0.15, 0.7, 0],
  })
  kit.ball(0.02, COLOR.arc, { at: tip, finish: 'glow' })
  for (let i = 0; i < 9; i++)
    kit.ball(
      0.006,
      i % 2 ? 0xffc46b : 0xfff0cf,
      {
        at: [
          tip[0] + Math.cos(i * 2.4) * (0.05 + i * 0.012),
          tip[1] + 0.01 + ((i * 5) % 7) * 0.012,
          tip[2] + Math.sin(i * 2.4) * (0.05 + i * 0.01),
        ],
        finish: 'glow',
      },
      0,
    )
  // Welder and gas bottle
  kit
    .box([0.5, 0.62, 0.66], COLOR.teal, { at: [1.25, 0.47, -1.6] })
    .box([0.44, 0.22, 0.02], COLOR.iron, { at: [1.25, 0.62, -1.265] })
  for (const [i, x] of [1.13, 1.37].entries())
    kit.cylinder(0.04, 0.03, i ? COLOR.brass : COLOR.cream, {
      at: [x, 0.66, -1.25],
      turn: [Math.PI / 2, 0, 0],
    })
  kit.box([0.14, 0.045, 0.02], SAFETY.safe, { at: [1.25, 0.57, -1.255], finish: 'glow' })
  kit.box([0.4, 0.05, 0.03], COLOR.steel, { at: [1.25, 0.84, -1.28], finish: 'metal' })
  for (const x of [1.03, 1.47])
    kit.cylinder(0.09, 0.05, COLOR.rubber, { at: [x, 0.09, -1.35], turn: [0, 0, Math.PI / 2] })
  kit
    .cylinder(0.125, 1.15, COLOR.denim, { at: [1.85, 0.62, -1.95] })
    .cylinder([0.05, 0.12], 0.13, COLOR.denim, { at: [1.85, 1.26, -1.95] })
    .cylinder(0.035, 0.12, COLOR.brass, { at: [1.85, 1.38, -1.95], finish: 'metal' })
    .cylinder(0.05, 0.04, COLOR.cream, { at: [1.97, 1.42, -1.9], turn: [Math.PI / 2, 0, 0] })
  kit.box([0.35, 0.03, 0.03], COLOR.steel, { at: [1.85, 0.95, -1.81], finish: 'metal' })
  // Cable from the machine to the torch
  kit.tube(
    [
      [1.1, 0.5, -1.24],
      [0.95, 0.42, -0.98],
      [0.6, 0.5, -0.84],
      [0.32, 0.84, -0.84],
      [0.2, 1.02, -0.98],
      [tip[0] + 0.26, tip[1] + 0.2, tip[2] + 0.22],
    ],
    0.02,
    COLOR.rubber,
  )
  // Gear wall: helmet, jacket, gloves
  kit.box([1.5, 0.05, 0.05], COLOR.oak, { at: [0.95, 1.95, -2.56] })
  kit
    .spin(
      [
        [0.1, -0.17],
        [0.15, -0.06],
        [0.14, 0.08],
        [0.09, 0.15],
        [0, 0.17],
      ],
      COLOR.rubber,
      { at: [0.5, 1.76, -2.42] },
      10,
    )
    .box([0.19, 0.1, 0.03], SAFETY.safe, { at: [0.5, 1.78, -2.275] })
  kit.box([0.42, 0.56, 0.1], COLOR.walnut, { at: [1.0, 1.62, -2.5] })
  for (const s of [-1, 1])
    kit.box([0.12, 0.5, 0.1], COLOR.walnut, { at: [1.0 + s * 0.27, 1.6, -2.5], turn: [0, 0, s * 0.14] })
  for (const x of [1.46, 1.62])
    kit
      .box([0.12, 0.25, 0.07], COLOR.brass, { at: [x, 1.74, -2.52] })
      .box([0.13, 0.13, 0.06], 0xe9bf6a, { at: [x, 1.57, -2.52] })
  extinguisher(kit, [2.45, 1.0, -2.48])
  kit
    .box([0.3, 0.3, 0.02], SAFETY.stop, { at: [2.45, 1.65, -2.58] })
    .cone(0.07, 0.15, COLOR.paper, { at: [2.45, 1.65, -2.56] }, 6)
  // Hood
  kit
    .cylinder([0.12, 0.42], 0.32, COLOR.steel, { at: [-0.35, 2.05, -1.5], finish: 'metal' })
    .cylinder(0.12, 0.7, COLOR.steel, { at: [-0.35, 2.5, -1.5], finish: 'metal' })
  hazardStripes(kit, -0.3, -0.35, 4.08)
  scene.add(
    kit.build(),
    contactShadows([
      { at: [-0.35, 0, -1.35], size: [1.9, 1.05] },
      { at: [1.25, 0, -1.6], size: [0.7, 0.85] },
      { at: [1.85, 0, -1.95], size: [0.4, 0.4] },
      { at: [-2.38, 0, -1.0], size: [0.3, 3.2] },
    ]),
  )
  lightRoom(scene, 'workshop', {
    shadows,
    lamps: [{ at: [tip[0], tip[1] + 0.25, tip[2] + 0.15], color: COLOR.arc, strength: 3 }],
  })
  return { scene, camera: view([1.7, 1.95, 3.0], [0.35, 1.05, -1.5]) }
}

const tapeMeasure = async () => (await new GLTFLoader().loadAsync('/assets/models/tape-measure.glb')).scene

/** A close look at the sample model, as when a learner picks it up to inspect it. */
async function tape(shadows: boolean): Promise<Reference> {
  const scene = new Scene()
  scene.add(
    new Kit()
      .box([2, 0.05, 1.2], COLOR.oak, { at: [0, -0.025, 0] })
      .box([0.36, 0.019, 0.09], COLOR.pine, { at: [-0.16, 0.0095, -0.09] })
      .build(),
    contactShadows([
      { at: [0.038, 0, 0], size: [0.09, 0.05] },
      { at: [-0.16, 0, -0.09], size: [0.37, 0.1] },
    ]),
    await tapeMeasure(),
  )
  lightRoom(scene, 'workshop', { shadows })
  return { scene, camera: view([-0.02, 0.26, 0.3], [-0.08, 0.015, -0.01]) }
}

async function woodshop(shadows: boolean): Promise<Reference> {
  const scene = new Scene()
  const kit = new Kit()
  room(kit, COLOR.brick, COLOR.concrete, { side: COLOR.plaster })
  for (let r = 0; r < 14; r++) kit.box([6.3, 0.008, 0.01], 0x8c4535, { at: [0, 0.2 + r * 0.19, -2.598] })
  // Tool board: every tool sits on a pale outline
  kit.box([2.5, 1.2, 0.04], COLOR.pine, { at: [-0.2, 1.7, -2.56] })
  const z = -2.51
  // Hand saw
  kit
    .box([0.52, 0.11, 0.012], COLOR.steel, { at: [-0.92, 2.0, z], turn: [0, 0, -0.08], finish: 'metal' })
    .box([0.14, 0.16, 0.035], COLOR.walnut, { at: [-1.24, 2.02, z] })
  // Hammers
  for (const [i, x] of [-0.45, -0.22].entries())
    kit
      .box([0.035, 0.34, 0.03], i ? COLOR.coral : COLOR.oak, { at: [x, 1.9, z] })
      .box([0.15, 0.055, 0.05], COLOR.iron, { at: [x, 2.08, z], finish: 'metal' })
  // Combination square
  kit
    .box([0.035, 0.36, 0.01], COLOR.steel, { at: [0.08, 1.93, z], finish: 'metal' })
    .box([0.18, 0.045, 0.03], COLOR.iron, { at: [0.13, 1.79, z] })
  // Screwdrivers and chisels
  for (let i = 0; i < 6; i++)
    kit
      .cylinder(
        0.022,
        0.12,
        [COLOR.coral, COLOR.brass, COLOR.teal][i % 3],
        { at: [0.38 + i * 0.1, 2.02, z] },
        8,
      )
      .cylinder(0.007, 0.16, COLOR.steel, { at: [0.38 + i * 0.1, 1.88, z], finish: 'metal' }, 6)
  // Clamps
  for (let i = 0; i < 3; i++)
    kit
      .box([0.025, 0.42, 0.02], COLOR.iron, { at: [-1.2 + i * 0.17, 1.5, z] })
      .box([0.12, 0.03, 0.03], SAFETY.caution, { at: [-1.165 + i * 0.17, 1.68, z] })
      .box([0.12, 0.03, 0.03], COLOR.brass, { at: [-1.165 + i * 0.17, 1.42, z] })
  kit
    .ring(0.1, 0.018, COLOR.teal, { at: [-0.45, 1.47, z + 0.02] })
    .ring(0.1, 0.018, COLOR.coral, { at: [-0.15, 1.47, z + 0.02] })
  kit.box([0.5, 0.09, 0.03], COLOR.oak, { at: [0.45, 1.5, z] })
  // Bench with vise, board and tools
  const h = SIZE.benchHeight
  kit.box([2.5, 0.09, 0.8], COLOR.oak, { at: [-0.1, h - 0.045, -1.75] })
  for (const [x, zz] of [
    [-1.2, -2.05],
    [1.0, -2.05],
    [-1.2, -1.45],
    [1.0, -1.45],
  ])
    kit.box([0.11, h - 0.09, 0.11], COLOR.oak, { at: [x, (h - 0.09) / 2, zz] })
  kit.box([2.2, 0.04, 0.6], COLOR.pine, { at: [-0.1, 0.24, -1.75] })
  kit
    .box([0.44, 0.24, 0.4], COLOR.teal, { at: [-0.75, 0.38, -1.7] })
    .box([0.34, 0.18, 0.4], COLOR.brass, { at: [-0.25, 0.35, -1.7] })
  for (let i = 0; i < 4; i++)
    kit.box([0.75, 0.035, 0.12], i % 2 ? COLOR.pine : COLOR.oak, {
      at: [0.55, 0.28 + i * 0.037, -1.7],
      turn: [0, i * 0.03, 0],
    })
  kit
    .box([0.28, 0.16, 0.09], COLOR.iron, { at: [-1.0, h - 0.06, -1.3], finish: 'metal' })
    .box([0.28, 0.16, 0.05], COLOR.iron, { at: [-1.0, h - 0.06, -1.17], finish: 'metal' })
    .cylinder(
      0.015,
      0.24,
      COLOR.steel,
      { at: [-1.0, h - 0.07, -1.1], turn: [0, 0, 1.2], finish: 'metal' },
      8,
    )
  kit.box([1.05, 0.035, 0.19], COLOR.pine, { at: [0.05, h + 0.018, -1.7], turn: [0, 0.06, 0] })
  // Hand plane and shavings
  kit
    .box([0.26, 0.05, 0.07], COLOR.iron, {
      at: [-0.7, h + 0.026, -1.85],
      turn: [0, 0.4, 0],
      finish: 'metal',
    })
    .ball(0.028, COLOR.walnut, { at: [-0.8, h + 0.08, -1.81] })
    .box([0.03, 0.1, 0.03], COLOR.walnut, { at: [-0.63, h + 0.09, -1.88], turn: [0, 0.4, -0.3] })
  for (let i = 0; i < 7; i++)
    kit.ring(0.02 + (i % 3) * 0.006, 0.005, COLOR.pine, {
      at: [-0.55 + ((i * 37) % 11) * 0.03, h + 0.012, -1.55 + ((i * 17) % 7) * 0.02],
      turn: [1.2, i, 0],
    })
  // Safety glasses and ear defenders at the front, where they are seen first
  kit
    .box([0.15, 0.05, 0.02], COLOR.daylight, {
      at: [0.85, h + 0.03, -1.45],
      turn: [0, -0.2, 0],
      finish: 'glass',
    })
    .box([0.16, 0.012, 0.022], COLOR.coral, { at: [0.85, h + 0.058, -1.45], turn: [0, -0.2, 0] })
  for (const s of [-1, 1])
    kit.box([0.01, 0.012, 0.12], COLOR.coral, {
      at: [0.85 + s * 0.076, h + 0.055, -1.51 + s * 0.015],
      turn: [0, -0.2, 0],
    })
  // Band saw
  kit
    .box([0.6, 0.6, 0.5], COLOR.teal, { at: [2.1, 0.3, -1.95] })
    .box([0.75, 0.04, 0.62], COLOR.steel, { at: [2.1, 0.98, -1.9], finish: 'metal' })
    .box([0.3, 0.36, 0.3], COLOR.teal, { at: [2.05, 0.78, -1.95] })
  kit
    .box([0.16, 1.1, 0.24], COLOR.teal, { at: [1.78, 1.35, -2.0] })
    .box([0.72, 0.48, 0.26], COLOR.teal, { at: [2.08, 1.86, -2.0] })
    .box([0.012, 0.75, 0.02], COLOR.steel, { at: [2.22, 1.3, -1.93], finish: 'metal' })
    .box([0.05, 0.3, 0.05], SAFETY.caution, { at: [2.22, 1.52, -1.9] })
  kit.cylinder(0.035, 0.03, SAFETY.stop, { at: [2.28, 1.86, -1.86], turn: [Math.PI / 2, 0, 0] })
  hazardStripes(kit, 2.1, -1.25, 1.2)
  kit
    .box([0.35, 0.35, 0.02], COLOR.paper, { at: [1.45, 2.1, -2.58] })
    .box([0.35, 0.09, 0.024], SAFETY.caution, { at: [1.45, 2.23, -2.578] })
  // Lumber rack on the side wall
  for (let i = 0; i < 9; i++)
    kit.box([0.1, 0.09, 2.3 - (i % 3) * 0.3], [COLOR.pine, COLOR.oak, COLOR.walnut][i % 3], {
      at: [-3.0 + (i % 3) * 0.11, 0.95 + Math.floor(i / 3) * 0.42, -1.1],
    })
  for (const zz of [-1.9, -0.4])
    for (let i = 0; i < 3; i++) kit.box([0.4, 0.04, 0.05], COLOR.iron, { at: [-2.95, 0.88 + i * 0.42, zz] })
  scene.add(
    kit.build(),
    contactShadows([
      { at: [-0.1, 0, -1.75], size: [2.7, 1.0] },
      { at: [2.1, 0, -1.95], size: [0.8, 0.7] },
      { at: [0.05, h, -1.7], size: [1.1, 0.25] },
    ]),
  )
  lightRoom(scene, 'workshop', { shadows, lamps: [{ at: [-0.1, 2.2, -1.3], strength: 4 }] })
  // The sample model from the asset pipeline
  const tape = await tapeMeasure()
  tape.position.set(0.5, h, -1.5)
  tape.rotation.y = 0.12
  scene.add(tape)
  return { scene, camera: view([1.5, 1.95, 2.9], [0.35, 1.1, -1.9]) }
}

function sciencelab(shadows: boolean): Reference {
  const scene = new Scene()
  const kit = new Kit()
  room(kit, COLOR.mint, 0xd5d3c8, { side: COLOR.plaster })
  window(kit, -2.0, 1.85, 1.1, 1.0, COLOR.daylight)
  // Back counter and cupboards
  kit
    .box([3.9, 0.85, 0.55], COLOR.teal, { at: [0.95, 0.425, -2.3] })
    .box([4.0, 0.05, 0.62], COLOR.iron, { at: [0.95, 0.875, -2.28] })
  for (let i = 0; i < 6; i++)
    kit
      .box([0.6, 0.68, 0.02], 0x4a9d99, { at: [-0.66 + i * 0.645, 0.42, -2.02] })
      .box([0.12, 0.02, 0.03], COLOR.brass, { at: [-0.66 + i * 0.645, 0.68, -2.0] })
  kit.box([2.3, 0.04, 0.26], COLOR.oak, { at: [1.55, 1.75, -2.46] })
  const jars = [COLOR.coral, COLOR.brass, COLOR.leaf, COLOR.denim, COLOR.plum, COLOR.teal, COLOR.coral]
  jars.forEach((c, i) =>
    kit
      .cylinder(0.075, 0.13, c, { at: [0.55 + i * 0.32, 1.835, -2.45] })
      .cylinder(0.085, 0.22, COLOR.daylight, { at: [0.55 + i * 0.32, 1.88, -2.45], finish: 'glass' })
      .cylinder(0.088, 0.03, COLOR.oak, { at: [0.55 + i * 0.32, 2.0, -2.45] }),
  )
  // Sink and eyewash, in safety green
  kit
    .box([0.45, 0.02, 0.34], COLOR.steel, { at: [2.3, 0.905, -2.25], finish: 'metal' })
    .cylinder(0.018, 0.3, COLOR.steel, { at: [2.3, 1.05, -2.45], finish: 'metal' })
    .box([0.03, 0.03, 0.2], COLOR.steel, { at: [2.3, 1.19, -2.36], finish: 'metal' })
  kit
    .box([0.26, 0.26, 0.02], SAFETY.safe, { at: [2.3, 1.45, -2.58] })
    .box([0.16, 0.05, 0.024], COLOR.paper, { at: [2.3, 1.45, -2.576] })
    .box([0.05, 0.16, 0.024], COLOR.paper, { at: [2.3, 1.45, -2.576] })
  // Student bench with a series circuit: battery, switch, two bulbs
  const h = SIZE.benchHeight
  table(kit, [-0.1, 0, -0.95], [2.1, h, 0.85], COLOR.iron, COLOR.oak)
  kit.box([1.15, 0.03, 0.55], COLOR.pine, { at: [-0.2, h + 0.015, -0.92] })
  const y = h + 0.03
  const wire = (x: number, zz: number, w: number, d: number, c: number) =>
    kit.box([w, 0.012, d], c, { at: [x, y + 0.008, zz] })
  wire(-0.2, -1.1, 0.8, 0.014, COLOR.coral)
  wire(-0.6, -0.92, 0.014, 0.36, COLOR.coral)
  wire(0.2, -0.92, 0.014, 0.36, COLOR.denim)
  wire(-0.2, -0.74, 0.8, 0.014, COLOR.denim)
  kit
    .cylinder(0.05, 0.2, COLOR.brass, { at: [-0.32, y + 0.05, -0.74], turn: [0, 0, Math.PI / 2] })
    .cylinder(0.051, 0.07, COLOR.rubber, { at: [-0.39, y + 0.05, -0.74], turn: [0, 0, Math.PI / 2] })
    .cylinder(0.018, 0.02, COLOR.steel, {
      at: [-0.212, y + 0.05, -0.74],
      turn: [0, 0, Math.PI / 2],
      finish: 'metal',
    })
  for (const x of [-0.4, 0]) {
    kit
      .cylinder(0.055, 0.04, COLOR.rubber, { at: [x, y + 0.02, -1.1] })
      .cylinder(0.026, 0.05, COLOR.brass, { at: [x, y + 0.06, -1.1], finish: 'metal' })
    kit
      .ball(0.05, COLOR.lamplight, { at: [x, y + 0.125, -1.1], finish: 'glow' }, 2)
      .ball(0.066, COLOR.lamplight, { at: [x, y + 0.125, -1.1], finish: 'glass' }, 2)
  }
  kit
    .box([0.12, 0.02, 0.07], COLOR.rubber, { at: [0.05, y + 0.01, -0.74] })
    .box([0.11, 0.012, 0.025], COLOR.copper, { at: [0.05, y + 0.032, -0.74], finish: 'metal' })
    .ball(0.016, COLOR.coral, { at: [0.09, y + 0.045, -0.74] })
  // Meter, microscope, flask
  kit
    .box([0.15, 0.05, 0.25], SAFETY.caution, { at: [0.85, h + 0.03, -0.85], turn: [0, -0.3, 0] })
    .box([0.11, 0.055, 0.07], 0xb9cdb0, { at: [0.645, h + 0.03, -0.92], turn: [0, -0.3, 0] })
    .cylinder(0.034, 0.02, COLOR.rubber, { at: [0.61, h + 0.06, -0.81] })
  kit
    .box([0.17, 0.03, 0.22], COLOR.iron, { at: [0.1, 0.915, -2.25] })
    .box([0.05, 0.3, 0.06], COLOR.cream, { at: [0.1, 1.07, -2.33] })
    .box([0.14, 0.015, 0.14], COLOR.iron, { at: [0.1, 1.02, -2.24] })
    .cylinder(0.03, 0.22, COLOR.cream, { at: [0.1, 1.2, -2.25], turn: [0.35, 0, 0] })
    .cylinder(0.022, 0.06, COLOR.rubber, { at: [0.1, 1.33, -2.2], turn: [0.35, 0, 0] })
  for (const [x, c] of [
    [0.6, COLOR.coral],
    [0.85, COLOR.teal],
  ] as const)
    kit.cone(0.085, 0.12, c, { at: [x, 0.965, -2.25] }, 12).spin(
      [
        [0.1, 0],
        [0.095, 0.02],
        [0.03, 0.17],
        [0.03, 0.24],
        [0.036, 0.245],
      ],
      COLOR.daylight,
      { at: [x, 0.9, -2.25], finish: 'glass' },
    )
  for (const x of [-0.75, 0.55])
    kit
      .cylinder(0.17, 0.04, COLOR.oak, { at: [x, 0.62, -0.15] }, 16)
      .cylinder(0.025, 0.6, COLOR.iron, { at: [x, 0.3, -0.15] }, 8)
      .cylinder(0.17, 0.02, COLOR.iron, { at: [x, 0.01, -0.15] }, 16)
  // Atom poster
  kit
    .box([0.03, 0.9, 0.7], COLOR.paper, { at: [-3.13, 1.7, -1.2] })
    .ball(0.06, COLOR.coral, { at: [-3.1, 1.7, -1.2] })
  for (let i = 0; i < 3; i++)
    kit.ring(0.24, 0.009, COLOR.denim, { at: [-3.09, 1.7, -1.2], turn: [i * 1.05, Math.PI / 2 - 0.9, 0] })
  plant(kit, [-2.65, 0, -2.15], 1.5)
  scene.add(
    kit.build(),
    contactShadows([
      { at: [-0.1, 0, -0.95], size: [2.3, 1.05] },
      { at: [0.95, 0, -2.2], size: [4.1, 0.8] },
      { at: [-2.65, 0, -2.15], size: [0.5, 0.5] },
      { at: [-0.75, 0, -0.15], size: [0.45, 0.45] },
      { at: [0.55, 0, -0.15], size: [0.45, 0.45] },
      { at: [-0.2, h, -0.92], size: [1.2, 0.6] },
    ]),
  )
  lightRoom(scene, 'day', { shadows, lamps: [{ at: [-0.2, y + 0.3, -0.95], strength: 0.7 }] })
  return { scene, camera: view([1.7, 2.15, 3.0], [0.15, 1.0, -1.35]) }
}

function museum(shadows: boolean): Reference {
  const scene = new Scene()
  const kit = new Kit()
  room(kit, COLOR.aubergine, 0x8f6a55)
  for (let i = 0; i < 5; i++) kit.box([0.012, 0.004, 5.3], 0x7a5846, { at: [-2 + i, 0.002, 0] })
  // Painted frieze
  kit.box([6.3, 0.36, 0.03], COLOR.sandstone, { at: [0, 2.45, -2.58] })
  for (let i = 0; i < 26; i++)
    kit.cone(
      0.075,
      0.2,
      [COLOR.teal, COLOR.coral, COLOR.brass][i % 3],
      { at: [-3 + i * 0.24, 2.45, -2.56] },
      4,
    )
  // Doorway to the next hall: lit stone
  for (const s of [-1, 1])
    kit.box([0.42, 2.15, 0.36], COLOR.sandstone, {
      at: [-1.75 + s * 0.72, 1.075, -2.45],
      turn: [0, 0, -s * 0.03],
    })
  kit
    .box([2.1, 0.32, 0.42], COLOR.sandstone, { at: [-1.75, 2.24, -2.44] })
    .box([2.3, 0.09, 0.48], COLOR.sandstone, { at: [-1.75, 2.44, -2.44] })
  kit.box([1.05, 2.1, 0.02], 0xf3c983, { at: [-1.75, 1.05, -2.57], finish: 'glow' })
  kit.ball(0.12, COLOR.brass, { at: [-1.75, 2.24, -2.22] }, 2)
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++)
      kit.box([0.36, 0.05, 0.02], [COLOR.teal, COLOR.brass, COLOR.coral][i], {
        at: [-1.75 + s * (0.31 + i * 0.03), 2.29 - i * 0.05, -2.22],
        turn: [0, 0, s * 0.06],
      })
  // Pyramid model under glass
  kit
    .box([1.3, 0.85, 1.0], COLOR.walnut, { at: [0.35, 0.425, -1.2] })
    .box([1.36, 0.05, 1.06], COLOR.brass, { at: [0.35, 0.87, -1.2] })
    .box([1.24, 0.03, 0.94], 0xe6c68f, { at: [0.35, 0.905, -1.2] })
  for (let i = 0; i < 9; i++)
    kit.box([0.62 - i * 0.068, 0.045, 0.62 - i * 0.068], i > 7 ? COLOR.brass : COLOR.sandstone, {
      at: [0.2, 0.94 + i * 0.045, -1.25],
    })
  for (let i = 0; i < 5; i++)
    kit.box([0.2 - i * 0.04, 0.035, 0.2 - i * 0.04], COLOR.sandstone, {
      at: [0.75, 0.937 + i * 0.035, -1.0],
    })
  for (const [x, zz] of [
    [0.72, -1.45],
    [0.82, -1.38],
    [0.66, -1.35],
  ])
    kit
      .cylinder(0.008, 0.11, COLOR.walnut, { at: [x, 0.97, zz] }, 6)
      .cone(0.05, 0.05, COLOR.leaf, { at: [x, 1.04, zz] }, 6)
  kit.box([1.22, 0.58, 0.92], COLOR.daylight, { at: [0.35, 1.21, -1.2], finish: 'glass' })
  // Labels tilt toward the reader
  kit.box([0.5, 0.02, 0.2], COLOR.paper, { at: [0.35, 0.84, -0.62], turn: [0.6, 0, 0] })
  for (let i = 0; i < 3; i++)
    kit.box([0.36 - i * 0.06, 0.006, 0.018], COLOR.aubergine, {
      at: [0.35 - i * 0.03, 0.873 - i * 0.03, -0.655 + i * 0.045],
      turn: [0.6, 0, 0],
    })
  // Jars on plinths
  for (const [x, c, s] of [
    [1.75, COLOR.terracotta, 1],
    [2.45, COLOR.teal, 0.8],
  ] as const) {
    kit.box([0.46, 0.95, 0.46], COLOR.plaster, { at: [x, 0.475, -2.0] })
    kit.spin(
      [
        [0.05, 0],
        [0.12, 0.06],
        [0.17, 0.2],
        [0.15, 0.33],
        [0.07, 0.42],
        [0.09, 0.48],
      ].map(([r, y]) => [r * s, y * s] as const),
      c,
      { at: [x, 0.95, -2.0] },
      14,
    )
    kit.cylinder(0.172 * s, 0.03 * s, COLOR.brass, { at: [x, 0.95 + 0.2 * s, -2.0] }, 14)
  }
  // Rope and posts
  for (const x of [-0.75, 0.35, 1.45])
    kit
      .cylinder([0.018, 0.018], 0.85, COLOR.brass, { at: [x, 0.43, -0.25], finish: 'metal' }, 8)
      .cylinder([0.05, 0.12], 0.05, COLOR.brass, { at: [x, 0.025, -0.25], finish: 'metal' })
      .ball(0.03, COLOR.brass, { at: [x, 0.87, -0.25], finish: 'metal' })
  for (const x of [-0.75, 0.35])
    kit.tube(
      [
        [x, 0.8, -0.25],
        [x + 0.28, 0.65, -0.25],
        [x + 0.55, 0.6, -0.25],
        [x + 0.82, 0.65, -0.25],
        [x + 1.1, 0.8, -0.25],
      ],
      0.025,
      COLOR.coral,
    )
  kit
    .box([0.5, 0.42, 1.4], COLOR.walnut, { at: [-2.7, 0.21, -0.6] })
    .box([0.52, 0.07, 1.42], COLOR.coral, { at: [-2.7, 0.44, -0.6] })
  scene.add(
    kit.build(),
    contactShadows([
      { at: [0.35, 0, -1.2], size: [1.5, 1.2] },
      { at: [1.75, 0, -2.0], size: [0.6, 0.6] },
      { at: [2.45, 0, -2.0], size: [0.6, 0.6] },
      { at: [-2.7, 0, -0.6], size: [0.7, 1.6] },
      { at: [0.2, 0.92, -1.25], size: [0.75, 0.75] },
    ]),
  )
  lightRoom(scene, 'gallery', {
    shadows,
    lamps: [
      { at: [0.55, 2.3, -0.5], strength: 9 },
      { at: [2.0, 2.2, -1.2], strength: 4 },
    ],
  })
  return { scene, camera: view([1.8, 1.95, 3.3], [0.25, 1.12, -1.6]) }
}

export const REFERENCES = { nook, classroom, welding, woodshop, sciencelab, museum, tape }
export type ReferenceName = keyof typeof REFERENCES
