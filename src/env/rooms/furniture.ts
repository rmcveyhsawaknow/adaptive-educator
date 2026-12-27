// Furniture shared by the rooms, built from the kit. Taken from the art direction's reference scenes.
import { ConeGeometry, type Group } from 'three'
import { COLOR, HAIR, Kit, SIZE, SKIN, type Vec3 } from '../look'

/** Floor, back wall and left wall. The other two sides stay open for the camera. */
export function shell(kit: Kit, wall: number, floor: number, { planks = false, side = wall } = {}) {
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

export function window(kit: Kit, x: number, y: number, w: number, h: number, sky: number) {
  const z = -2.58
  kit.box([w + 0.16, h + 0.16, 0.06], COLOR.paper, { at: [x, y, z] })
  kit.box([w, h, 0.02], sky, { at: [x, y, z + 0.035], finish: 'glow' })
  kit.box([0.05, h, 0.04], COLOR.paper, { at: [x, y, z + 0.05] })
  kit.box([w, 0.05, 0.04], COLOR.paper, { at: [x, y, z + 0.05] })
  kit.box([w + 0.3, 0.05, 0.2], COLOR.paper, { at: [x, y - h / 2 - 0.1, z + 0.08] })
}

export function table(kit: Kit, [x, , z]: Vec3, [w, h, d]: Vec3, top: number, legs: number) {
  kit.box([w, 0.05, d], top, { at: [x, h - 0.025, z] })
  kit.box([w - 0.16, 0.08, d - 0.14], legs, { at: [x, h - 0.09, z] })
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      kit.box([0.06, h - 0.05, 0.06], legs, {
        at: [x + sx * (w / 2 - 0.07), (h - 0.05) / 2, z + sz * (d / 2 - 0.07)],
      })
}

export function plant(kit: Kit, [x, y, z]: Vec3, size = 1) {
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

export function books(kit: Kit, x: number, y: number, z: number, count: number, seed: number) {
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

export function chair(kit: Kit, x: number, z: number, color: number) {
  kit.box([0.4, 0.04, 0.38], color, { at: [x, SIZE.seatHeight - 0.02, z] })
  kit.box([0.38, 0.24, 0.035], color, { at: [x, 0.74, z + 0.2], turn: [0.1, 0, 0] })
  for (const sx of [-1, 1]) {
    kit.box([0.03, 0.44, 0.03], COLOR.iron, { at: [x + sx * 0.17, 0.22, z - 0.15] })
    kit.box([0.03, 0.8, 0.03], COLOR.iron, { at: [x + sx * 0.17, 0.4, z + 0.18] })
  }
}

/** A simulated classmate. Simple shapes, two dots for eyes, and never a likeness of a real person. */
export function person({
  skin = 0,
  hair = 0,
  shirt = COLOR.teal as number,
  style = 'short' as 'short' | 'bun' | 'wrap' | 'long',
  height = SIZE.child as number,
  wheelchair = false,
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
  if (wheelchair) {
    for (const side of [-1, 1]) {
      kit.ring(0.29, 0.018, COLOR.rubber, { at: [side * 0.27, 0.31, 0.06], turn: [0, Math.PI / 2, 0] })
      kit.cylinder(0.05, 0.03, COLOR.steel, { at: [side * 0.27, 0.31, 0.06], turn: [0, 0, Math.PI / 2] }, 8)
      kit.ring(0.06, 0.018, COLOR.rubber, { at: [side * 0.2, 0.08, -0.36], turn: [0, Math.PI / 2, 0] })
      kit.box([0.03, 0.03, 0.42], COLOR.iron, { at: [side * 0.22, 0.42, -0.08] })
    }
    kit.box([0.42, 0.04, 0.4], COLOR.iron, { at: [0, SIZE.seatHeight - 0.02, 0] })
    kit.box([0.42, 0.4, 0.035], COLOR.iron, { at: [0, 0.68, 0.2] })
  }
  return kit.build()
}
