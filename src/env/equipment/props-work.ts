import { COLOR, SKIN } from '../look'
import { build, type Pen } from './prop-models'

// Things and places from warehouses, shops, pump stations and pharmacies.

const { PI } = Math
const C = COLOR
const LYING = { turn: [0, 0, PI / 2] as const }
const FACING = { turn: [PI / 2, 0, 0] as const }

const box = (pen: Pen, color: number, w = 7, h = 4, x = 0) =>
  pen
    .box(w, 0.4, 5, color, x)
    .box(w, h, 0.4, color, x, 0, -2.4)
    .box(w, h * 0.7, 0.4, color, x, 0, 2.4)
    .box(0.4, h, 5, color, x - w / 2 + 0.2)
    .box(0.4, h, 5, color, x + w / 2 - 0.2)
function forklift(pen: Pen, x: number, forks: number, load?: number) {
  pen
    .box(4.4, 2.4, 3, C.brass, x, 0.7)
    .box(1.4, 1.6, 2.6, C.iron, x - 1.2, 3)
    .box(3, 0.3, 2.8, C.iron, x - 0.2, 6.6)
  for (const z of [-1.6, 1.6])
    pen
      .post(0.8, 0.5, C.rubber, x - 1.3, 0.55, z, FACING)
      .post(0.8, 0.5, C.rubber, x + 1.4, 0.55, z, FACING)
      .box(0.25, 6, 0.25, C.iron, x + 1.2, 0.8, z * 0.7)
      .box(0.4, 8.4, 0.4, C.steel, x + 2.5, 0.3, z * 0.55)
      .box(3.4, 0.25, 0.5, C.steel, x + 4.3, forks, z * 0.5)
  if (load) pen.box(3, load, 2.8, C.oak, x + 4.4, forks + 0.25)
}
const motor = (pen: Pen, x: number) => {
  pen.post(3, 9, C.denim, x, 0.5, 0, LYING).box(7, 1, 6, C.iron, x)
  for (const at of [-3, -1, 1, 3]) pen.ring(3.1, 0.25, C.slate, x + at, 5, 0, { turn: [0, PI / 2, 0] })
}
const pump = (pen: Pen, x: number) =>
  pen
    .box(7, 1, 6, C.iron, x)
    .post(3.6, 4, C.teal, x, 2.6, 0, FACING)
    .post(1.4, 4.5, C.teal, x + 1.8, 5.5)
    .post(2.1, 0.8, C.teal, x + 1.8, 9.6)
const bottle = (pen: Pen, x: number, r: number, h: number, color: number, cap: number) =>
  pen
    .post(r, h, color, x)
    .post(r + 0.03, h * 0.45, C.paper, x, h * 0.25)
    .post(r * 0.8, 1.3, cap, x, h)

export default build<'work'>({
  things: {
    'thing-pumps': (p) =>
      box(p, C.walnut, 9, 3.4)
        .post(1.5, 2.6, C.teal, -1, 1.8, 0, FACING)
        .post(0.6, 2.4, C.teal, 0.4, 3.4)
        .post(1, 2.6, C.denim, 2.4, 1.6, 0, LYING),
    'thing-filters': (p) => {
      box(p, C.pine, 9, 3)
      for (const x of [-2.7, 0, 2.7])
        p.post(1.2, 3.6, C.paper, x, 0.4).ring(1.2, 0.2, C.iron, x, 4, 0, FACING)
    },
    'thing-foam': (p) => {
      box(p, C.pine, 9, 3)
      for (let i = 0; i < 8; i++)
        p.ball(1, C.paper, (i % 4) * 2 - 3, 2.4 + (i % 3) * 0.8, i < 4 ? -1 : 1, { turn: [i, i, 0] })
    },
    'thing-bent-post': (p) => {
      p.rope(0.55, C.denim, [-3, 9, 0], [-3, 4.6, 0], [-1.7, 2.6, 0], [-2.8, 0.9, 0], [-3, 0, 0])
        .post(0.55, 9, C.denim, 4)
        .box(8, 0.8, 1, C.terracotta, 0.5, 6.4)
        .box(2.6, 0.3, 2.4, C.iron, -3)
        .box(2.6, 0.3, 2.4, C.iron, 4)
    },
    'thing-dock-door': (p) => {
      p.box(14, 2.6, 4, C.concrete)
        .box(3.6, 6.2, 0.8, C.brick, -5.2, 2.6, -1)
        .box(3.6, 6.2, 0.8, C.brick, 5.2, 2.6, -1)
        .box(14, 1.4, 0.8, C.brick, 0, 7.8, -1)
        .box(6.8, 0.8, 1, C.steel, 0, 7, -0.6)
        .box(6.8, 0.02, 1.4, C.iron, 0, 2.6, 0.6)
    },
    'thing-trailer': (p) => {
      p.box(11, 4.6, 3.6, C.paper, 0, 2.2).box(11, 0.5, 3, C.iron, 0, 1.7).box(0.5, 2, 2, C.iron, 4)
      for (const x of [-4.2, -2.2]) p.post(1, 3.8, C.rubber, x, -0.9, 0, FACING)
      p.box(1.1, 0.9, 4.4, C.oak, -0.7, 0, 0, { turn: [0, 0, -0.35] })
    },
    'thing-raised-forks': (p) => {
      forklift(p, -3.4, 7.6)
      p.person(C.teal, SKIN[1], 1.7, 0, 0.4, 5.6)
        .rope(0.15, C.oak, [2, 3.4, 1], [4.2, 0.4, 1.6])
        .box(1.4, 0.7, 0.7, C.sandstone, 4.3, 0, 1.6)
    },
    'thing-forklift': (p) => forklift(p, -2.4, 0.4, 3),
    'thing-full-rack': (p) => {
      for (const x of [-6.6, 6.6]) for (const z of [-1.8, 1.8]) p.box(0.6, 8, 0.6, C.denim, x, 0, z)
      p.box(13.4, 0.8, 4.2, C.terracotta, 0, 2.4)
      for (const x of [-4.1, 0, 4.1]) p.box(3.8, 4.4, 3.8, C.pine, x, 3.2)
    },
    'thing-bells': (p) => {
      p.box(11, 0.6, 5, C.walnut)
      for (const x of [-3.4, 0, 3.4])
        p.post([0.7, 1.6], 1.5, C.steel, x, 1)
          .post(0.25, 0.5, C.iron, x, 2.4)
          .box(1.8, 0.3, 0.5, C.iron, x + 1, 0.8)
    },
    'thing-spokes': (p) => {
      for (let i = 0; i < 14; i++)
        p.post(0.14, 13, C.steel, 0, -5.4 + Math.floor(i / 5) * 0.5, (i % 5) * 0.55 - 1.1, LYING)
      for (const x of [-3.4, 3.4]) p.box(0.7, 2.2, 3.4, C.coral, x)
    },
    'thing-brake-pads': (p) => {
      for (const [x, z] of [
        [-3.4, -1.3],
        [-3.4, 1.3],
        [3.4, -1.3],
        [3.4, 1.3],
      ] as const)
        p.box(4.6, 1.2, 1.4, C.rubber, x, 0, z).post(0.35, 1.4, C.steel, x, 1.2, z)
    },
    'thing-locks': (p) => {
      for (const x of [-3.2, 3.2])
        p.box(4, 2.6, 1.6, C.iron, x)
          .post(0.35, 0.2, C.brass, x, 1.1, 0.85, FACING)
          .rope(
            0.35,
            C.steel,
            [x - 1.4, 2.4, 0],
            [x - 1.4, 5.4, 0],
            [x, 6.8, 0],
            [x + 1.4, 5.4, 0],
            [x + 1.4, 2.4, 0],
          )
    },
    'thing-bike-frame': (p) => {
      const [back, crank, seat, head] = [
        [-5, 1.4, 0],
        [-1, 1, 0],
        [-2.4, 6.6, 0],
        [3.4, 6.4, 0],
      ] as [number, number, number][]
      for (const [a, b] of [
        [back, crank],
        [back, seat],
        [crank, seat],
        [seat, head],
        [crank, head],
      ] as const)
        p.rope(0.35, C.coral, a!, b!)
      p.rope(0.3, C.iron, head!, [4.4, 3.6, 0], [5.2, 1.2, 0])
        .rope(0.3, C.iron, seat!, [-2.8, 8, 0])
        .box(2.4, 0.5, 1, C.rubber, -2.9, 8)
    },
    'thing-glue': (p) => {
      box(p, C.sandstone, 7.6, 2.8)
      for (const x of [-2.2, 0, 2.2]) p.post([0.4, 0.9], 4, C.coral, x, 0.5).post(0.3, 0.9, C.paper, x, 4.5)
    },
    'thing-gauge': (p) =>
      p
        .box(5, 0.6, 3.6, C.iron)
        .post(0.6, 2, C.steel, 0, 0.6)
        .post(3, 1.2, C.iron, 0, 4.8, 0, FACING)
        .post(2.6, 0.2, C.paper, 0, 5.3, 0.6, FACING)
        .box(0.3, 2.2, 0.2, C.coral, 0, 5.4, 0.8)
        .ball(0.4, C.iron, 0, 5.4, 0.8),
    'thing-hand-wheel': (p) => {
      p.box(4.4, 0.6, 3.6, C.iron)
        .post(0.45, 4, C.steel, 0, 0.6)
        .ring(3, 0.4, C.coral, 0, 4.8, 0, { turn: [1.1, 0, 0] })
      for (const turn of [0, PI / 2])
        p.box(5.8, 0.4, 0.5, C.coral, 0, 4.6, 0, { turn: [1.1 - PI / 2, turn, 0] })
    },
    'thing-pill-bottle': (p) => bottle(p, 0, 2, 5, C.terracotta, C.paper),
    'thing-liquid-bottle': (p) => bottle(p, 0, 1.9, 6.4, C.walnut, C.iron),
    'thing-drop-bottle': (p) =>
      bottle(p, 0, 1.3, 3.4, C.sky, C.teal).post([0.15, 0.6], 1.6, C.paper, 0, 4.6),
    'thing-label': (p) =>
      p
        .post(2, 4.6, C.paper, -4, -0.3, 0, FACING)
        .post(0.8, 4.8, C.oak, -4, -0.4, 0, FACING)
        .box(9, 0.2, 4.4, C.paper, 1.6),
  },
  places: {
    'place-shelf': {
      ground: C.concrete,
      height: ({ level = 1 }) => [1.5, 6, 11][Math.round(level) - 1] ?? 1.5,
      draw(p, { level = 1 }) {
        const y = [1.5, 6, 11][Math.round(level) - 1] ?? 1.5
        for (const x of [-27, 27]) for (const z of [5.6, 27]) p.box(1, 13, 1, C.denim, x, 0, z)
        p.box(54, 1, 22, C.oak, 0, y - 1, 16.5)
      },
    },
    'place-stop': {
      ground: C.concrete,
      draw(p) {
        for (const x of [-15, 15]) p.box(1.4, 9, 1.4, C.iron, x, 0, 0).box(3, 0.8, 7, C.iron, x)
        for (let i = 0; i < 10; i++)
          p.box(3.6, 3, 0.8, i % 2 ? C.paper : C.coral, (i - 4.5) * 3.6, 5.5, 0.6)
      },
    },
    'place-go': {
      ground: C.concrete,
      draw(p) {
        p.box(20, 0.1, 2.4, C.paper, -3, 0, 0)
        for (const s of [-1, 1]) p.box(8, 0.1, 2.4, C.paper, 8.4, 0.02, s * 2.3, { turn: [0, s * 0.8, 0] })
        for (const x of [-24, 24]) p.post([0.4, 1.6], 5, C.teal, x).box(4, 0.4, 4, C.teal, x)
      },
    },
    'place-cart': {
      ground: C.concrete,
      height: () => 4,
      draw(p) {
        p.box(48, 1, 22, C.oak, 0, 3, 16.5)
        for (const x of [-20, 20]) for (const z of [8, 25]) p.post(1.5, 1.4, C.rubber, x, 0.8, z, FACING)
        for (const z of [6, 27]) p.rope(0.5, C.steel, [-24, 3.6, z], [-26.4, 14, z])
        p.rope(0.5, C.steel, [-26.4, 14, 6], [-26.4, 14, 27])
      },
    },
    'place-door': {
      ground: C.concrete,
      draw: (p) =>
        p
          .box(20, 15, 1, C.plaster, -17, 0, -7)
          .box(20, 15, 1, C.plaster, 17, 0, -7)
          .box(14, 2, 1, C.plaster, 0, 13, -7)
          .box(0.8, 12.6, 7, C.oak, -7, 0, -3.4)
          .ball(0.6, C.brass, -6.2, 6.5, -0.8)
          .box(14, 0.1, 5, C.daylight, 0, 0, -5),
    },
    'place-corner': {
      ground: C.concrete,
      draw: (p) =>
        p
          .box(54, 14, 1, C.slate, 0, 0, -7)
          .box(1, 14, 16, C.slate, 27, 0, 0)
          .post([0.4, 2.4], 1.6, C.brass, 14, 11, -2)
          .post(0.1, 2, C.iron, 14, 12.6, -2)
          .ball(0.9, C.lamplight, 14, 10.8, -2),
    },
    'place-cable': {
      ground: C.concrete,
      draw(p) {
        p.box(8, 13, 6, C.steel, -20)
          .box(6, 5, 0.4, C.slate, -20, 6.5, 3)
          .rope(0.5, C.rubber, [-16, 2, 0], [-9, 0.6, 3], [0, 0.6, -2], [8, 1, 2], [14, 3, 0])
        motor(p, 19)
      },
      moves: (add) =>
        add(
          (p) => p.ball(1.1, C.lamplight, 0, 0, 0, { finish: 'glow' }),
          (part, t) => {
            part.position.set(-0.15 + t * 0.3, 0.02, Math.sin(t * PI * 2) * 0.02)
            part.scale.setScalar(Math.max(0.001, Math.sin(Math.min(1, t * 4) * (PI / 2))))
          },
        ),
    },
    'place-shaft': {
      ground: C.concrete,
      draw(p) {
        motor(p, -15)
        pump(p, 14).post(0.9, 22, C.steel, 1, -6, 0, LYING).post(1.8, 3, C.brass, 0, 3.5, 0, LYING)
      },
      moves: (add) =>
        add(
          (p) => p.box(3.2, 0.8, 4.2, C.iron, 0, -0.4),
          (part, t) => {
            part.position.set(0, 0.05, 0)
            part.rotation.x = t * PI * 4
          },
        ),
    },
    'place-pipe': {
      ground: C.concrete,
      draw: (p) =>
        pump(p, -19)
          .rope(1.3, C.steel, [-17.2, 10, 0], [-15, 12.6, 0], [-8, 12.8, 0], [8, 12.8, 0], [26, 12.8, 0])
          .box(1.4, 12, 2.4, C.iron, 2)
          .box(1.4, 12, 2.4, C.iron, 20),
      moves: (add) =>
        add(
          (p) => p.post([0.9, 1.3], 12, C.sky, 0, -12),
          (part, t) => {
            part.position.set(0.258, 0.128, 0)
            part.scale.set(1, Math.max(0.001, t), 1)
          },
        ),
    },
    'place-basket': {
      ground: C.pine,
      draw(p) {
        p.box(52, 7, 0.8, C.sky, 0, 0, -6)
        for (const x of [-26, 26]) p.box(0.8, 4, 31, C.sky, x, 0, 9)
        for (const x of [-8, 8]) p.rope(0.5, C.denim, [x - 3, 7, -6], [x, 9, -6], [x + 3, 7, -6])
      },
    },
    'place-counter': {
      ground: C.pine,
      draw: (p) =>
        p
          .box(52, 6, 3, C.oak, 0, 0, 1)
          .box(54, 0.8, 5, C.cream, 0, 6, 1)
          .person(C.plum, SKIN[2], -6, 0, -4.6, 14)
          .box(5, 4, 2, C.iron, 14, 6.8, 1),
    },
    'place-pharmacist': {
      ground: C.pine,
      draw: (p) =>
        p
          .box(30, 5, 6, C.walnut, 0, 0, 1)
          .person(C.paper, SKIN[3], 0, 0, -5, 13)
          .post(1.4, 0.4, C.iron, 10, 5, 0)
          .rope(0.25, C.iron, [10, 5.2, 0], [10.5, 9, 0], [8, 10.4, 0.6])
          .post([0.5, 1.8], 1.6, C.teal, 7.4, 8.8, 0.8),
    },
  },
})
