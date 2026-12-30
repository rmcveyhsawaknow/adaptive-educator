import { COLOR, SKIN } from '../look'
import { build, grow, type Pen } from './prop-models'

// Things and places for work with papers, data and computers.

const { PI, sin, cos } = Math
const C = COLOR
const FACING = { turn: [PI / 2, 0, 0] as const }
const GLOW = { finish: 'glow' as const }

/** Lines of writing on something that lies flat. */
const lines = (p: Pen, x: number, z: number, wide: number, count: number, y: number) => {
  for (let i = 0; i < count; i++)
    p.box(
      i === count - 1 ? wide * 0.6 : wide,
      0.08,
      0.35,
      C.slate,
      x - (i === count - 1 ? wide * 0.2 : 0),
      y,
      z + i,
    )
  return p
}
const table = (p: Pen, wide: number, color: number = C.oak, z = -2) => {
  for (const x of [-1, 1]) p.box(1, 6, 6, C.iron, x * (wide / 2 - 1.4), 0, z)
  return p.box(wide, 0.9, 7.6, color, 0, 6, z)
}

export default build<'desk'>({
  things: {
    'thing-phone': (p) =>
      p
        .box(4.2, 7.6, 0.7, C.iron, 0, 0.6, 0, { turn: [-0.25, 0, 0] })
        .box(3.6, 6, 0.2, C.sky, 0, 1.4, 0.45, { turn: [-0.25, 0, 0] })
        .box(6, 0.6, 3, C.walnut),
    'thing-price-tag': (p) =>
      p
        .box(8, 4.4, 0.5, C.cream, 0.6, 0.4, 0, { turn: [-0.3, 0, 0] })
        .post(0.6, 0.7, C.brass, -2.6, 2.3, 0.2, { turn: [PI / 2 - 0.3, 0, 0] })
        .rope(0.15, C.coral, [-2.6, 2.6, 0.5], [-4.6, 4.6, 0], [-6, 3, 0], [-6.4, 0.2, 0.6]),
    'thing-calendar': (p) => {
      p.box(8, 6.4, 0.5, C.paper, 0, 0, 0, { turn: [-0.25, 0, 0] }).box(8, 1.6, 0.6, C.coral, 0, 5, -1.1, {
        turn: [-0.25, 0, 0],
      })
      for (let i = 0; i < 12; i++)
        p.box(
          1,
          0.7,
          0.2,
          C.sky,
          (i % 4) * 1.7 - 2.6,
          0.9 + Math.floor(i / 4) * 1.3,
          0.75 - Math.floor(i / 4) * 0.3,
        )
    },
    'thing-key': (p) =>
      p
        .ring(1.7, 0.45, C.brass, -3.4, 0.6, 0, FACING)
        .box(7, 0.8, 0.8, C.brass, 1.6, 0.2)
        .box(0.8, 0.7, 2, C.brass, 3, 0.2, 1)
        .box(0.8, 0.7, 2.4, C.brass, 4.6, 0.2, 1.2),
    'thing-hammer': (p) =>
      p
        .post(0.5, 9, C.oak, 0, -3.6, 0.6, { turn: [0, 0, PI / 2] })
        .box(1.8, 2, 4.6, C.steel, -4.2, 0, 0.6)
        .post([0.3, 0.9], 2, C.steel, -4.2, 0.2, -2.4, { turn: [-PI / 2, 0, 0] }),
    'thing-server': (p) => {
      p.box(6, 8.4, 4.4, C.iron)
      for (let i = 0; i < 4; i++)
        p.box(5.2, 1.5, 0.3, C.slate, 0, 0.6 + i * 1.95, 2.2).box(
          0.5,
          0.5,
          0.2,
          C.mint,
          1.8,
          1.1 + i * 1.95,
          2.4,
          GLOW,
        )
    },
    'thing-disk': (p) =>
      p
        .box(8, 1.2, 5.4, C.iron)
        .post(2.3, 0.3, C.steel, -0.8, 1.2)
        .post(0.5, 0.5, C.iron, -0.8, 1.3)
        .box(3, 0.3, 0.6, C.brass, 2, 1.6, 1, { turn: [0, 0.6, 0] }),
    'thing-clipboard': (p) =>
      lines(p.box(6, 0.5, 5.6, C.walnut).box(5.2, 0.2, 5, C.paper, 0, 0.5), 0, -1, 3.8, 3, 0.7).box(
        2.4,
        0.7,
        0.9,
        C.steel,
        0,
        0.6,
        -2.5,
      ),
    'thing-id-card': (p) =>
      lines(
        p
          .box(9, 0.5, 5.4, C.sky)
          .box(8.4, 0.2, 4.8, C.paper, 0, 0.5)
          .box(2.6, 0.2, 3.4, C.denim, -2.6, 0.6)
          .ball(0.7, SKIN[2], -2.6, 0.9, -0.6),
        1.6,
        -1.2,
        4,
        3,
        0.7,
      ),
    'thing-coins': (p) => {
      for (const [x, count] of [
        [-3.4, 3],
        [0, 6],
        [3.4, 4],
      ] as const)
        for (let i = 0; i < count; i++)
          p.post(1.5, 0.55, i % 2 ? C.brass : 0xc08f30, x + sin(i * 3) * 0.12, i * 0.6)
    },
    'thing-portrait': (p) =>
      p
        .box(6, 7.6, 0.5, C.walnut, 0, 0, -0.6, { turn: [-0.15, 0, 0] })
        .box(5, 6.6, 0.4, C.sky, 0, 0.5, -0.4, { turn: [-0.15, 0, 0] })
        .post([0.9, 1.9], 2.6, C.plum, 0, 0.8, 0)
        .ball(1.3, SKIN[3], 0, 4.4, 0),
    'thing-clip': (p) => {
      p.box(11, 0.6, 3, C.iron)
      for (let i = 0; i < 12; i++)
        p.box(0.5, 1 + Math.abs(sin(i * 1.7)) * 4.6, 0.5, C.teal, i * 0.86 - 4.7, 0.6)
    },
  },
  places: {
    'place-desk': {
      ground: C.pine,
      draw: (p) =>
        lines(table(p, 34).box(7, 0.2, 5.4, C.paper, -4, 6.9, -2), -4, -3.6, 5, 4, 7.1).box(
          2.6,
          1,
          1.4,
          C.plum,
          11,
          6.9,
          -2,
        ),
      moves: (add) =>
        add(
          (p) => p.post([0.35, 0.35], 6, C.brass, 0, 0.6).post([0.35, 0.02], 0.8, C.iron, 0, -0.2),
          (part, t) => {
            part.position.set(-0.07 + t * 0.05, 0.071, -0.025 + sin(t * PI * 4) * 0.01)
            part.rotation.z = -0.5
          },
        ),
    },
    'place-trash': {
      ground: C.pine,
      draw: (p) => {
        p.post([4.2, 3.2], 8, C.steel, 0, 0, -2).post(3.9, 0.2, C.rubber, 0, 7.95, -2)
        for (const y of [2.4, 5.2]) p.ring(3.8, 0.2, C.iron, 0, y, -2, FACING)
      },
      moves: (add) =>
        add(
          (p) => p.ball(1.6, C.paper),
          (part, t) => part.position.set(0.16 - t * 0.16, 0.016 + sin(t * PI * 0.8) * 0.12, -0.02),
        ),
    },
    'place-cabinet': {
      ground: C.pine,
      draw(p) {
        p.box(30, 14, 5, C.denim, 0, 0, -5)
        for (const x of [-9.6, 0, 9.6])
          for (const y of [0.8, 7.4])
            p.box(8.8, 5.8, 0.5, C.sky, x, y, -2.4).box(2.4, 0.6, 0.6, C.brass, x, y + 3.6, -2)
      },
      moves: (add) =>
        add(
          (p) =>
            p
              .box(8.6, 5.6, 5, C.sky)
              .box(2.4, 0.6, 0.6, C.brass, 0, 3, 2.7)
              .box(7.4, 1, 3.8, C.paper, 0, 5.2),
          (part, t) => part.position.set(0, 0.008, -0.05 + t * 0.05),
        ),
    },
    'place-magnifier': {
      ground: C.mint,
      draw: (p) =>
        lines(p.box(18, 0.3, 11, C.paper, 0, 0, -2), 0, -5, 13, 6, 0.4)
          .ring(4.4, 0.6, C.brass, 3, 4, -1, { turn: [PI / 2 - 0.4, 0, 0] })
          .post(0.7, 9, C.walnut, 11.4, 0.4, 2.6, { turn: [0, 0.6, PI / 2] }),
      moves: (add) =>
        add(
          (p) => p.box(12, 0.2, 1.1, C.lamplight, 0, 0, 0, GLOW),
          (part, t) => {
            part.position.set(0, 0.005, -0.02)
            part.scale.set(Math.max(0.001, t), 1, 1)
          },
        ),
    },
    'place-logbook': {
      ground: C.pine,
      draw(p) {
        for (const s of [-1, 1])
          lines(
            p.box(13, 1.4, 11, C.plum, s * 6.6, 0, -2).box(12, 0.8, 10, C.paper, s * 6.2, 1.2, -2),
            s * 6.2,
            -5,
            9,
            6,
            2,
          )
      },
      moves: (add) =>
        add(
          (p) => p.box(12, 0.15, 10, C.cream, 6.2),
          (part, t) => {
            part.position.set(0, 0.022, -0.02)
            part.rotation.z = t * PI * 0.98
          },
        ),
    },
    'place-safe': {
      ground: C.concrete,
      draw: (p) =>
        p
          .box(16, 14, 0.8, C.slate, 0, 0, -7.4)
          .box(16, 1, 8, C.slate, 0, 13, -4)
          .box(16, 1, 8, C.slate, 0, 0, -4)
          .box(1, 14, 8, C.slate, -7.6, 0, -4)
          .box(1, 14, 8, C.slate, 7.6, 0, -4)
          .box(14, 0.5, 6, C.steel, 0, 6.6, -4),
      moves: (add) =>
        add(
          (p) =>
            p
              .box(15, 13, 1, C.steel, 7.5)
              .ring(2, 0.4, C.brass, 8, 6.5, 0.9)
              .post(0.6, 1.4, C.brass, 8, 5.8, 1, FACING),
          (part, t) => {
            part.position.set(-0.078, 0.005, 0.006)
            part.rotation.y = -1.9 * (1 - t)
          },
        ),
    },
    'place-shredder': {
      ground: C.pine,
      draw: (p) =>
        p
          .box(16, 9, 7, C.mint, 0, 0, -3)
          .box(18, 3.4, 8, C.iron, 0, 9, -3)
          .box(13, 0.3, 1, C.rubber, 0, 12.3, -3)
          .box(1.2, 0.6, 0.4, C.coral, 6.6, 10.4, 1.1),
      moves: (add) => {
        for (let i = 0; i < 9; i++)
          add(
            (p) => p.box(0.8, 5, 0.2, C.paper, 0, -5),
            (part, t) => {
              part.position.set((i - 4) * 0.014, 0.078, 0.008)
              part.scale.y = Math.max(0.001, t * (0.7 + (i % 3) * 0.3))
            },
          )
      },
    },
    'place-sieve': {
      ground: C.pine,
      draw(p) {
        p.ring(7, 0.9, C.oak, 0, 7, -2, FACING).ring(7, 0.9, C.oak, 0, 8.4, -2, FACING)
        for (let i = -3; i <= 3; i++) {
          const long = Math.sqrt(49 - i * i * 3.6) * 2
          p.box(long, 0.15, 0.2, C.steel, 0, 6.6, i * 1.9 - 2).box(
            0.2,
            0.15,
            long,
            C.steel,
            i * 1.9,
            6.6,
            -2,
          )
        }
        for (const x of [-6.4, 6.4]) for (const z of [-6, 2]) p.post(0.4, 6.8, C.walnut, x, 0, z)
      },
      moves: grow(
        (p) => {
          for (let i = 0; i < 14; i++)
            p.ball(0.6, C.sandstone, cos(i * 2.4) * i * 0.28, 0.4, sin(i * 2.4) * i * 0.2)
        },
        [0, 0, -2],
      ),
    },
    'place-mail-tray': {
      ground: C.oak,
      draw(p) {
        for (const y of [1, 5]) p.box(20, 0.6, 9, C.iron, 0, y, -3).box(20, 2, 0.5, C.iron, 0, y, -7.4)
        for (const x of [-9.6, 9.6]) p.box(0.7, 6.4, 9, C.iron, x, 0, -3)
        p.box(9, 0.3, 6, C.paper, -2, 5.7, -2.6)
      },
      moves: (add) =>
        add(
          (p) => p.box(8, 5, 0.4, C.paper).box(1.4, 1.4, 0.2, C.coral, 2.6, 3, 0.3),
          (part, t) =>
            part.position.set(
              0.18 - Math.max(0, t * 2 - 1) * 0.14,
              Math.min(1, t * 2) * 0.075 - Math.max(0, t * 2 - 1) * 0.015,
              -0.03,
            ),
        ),
    },
    'place-review-desk': {
      ground: C.pine,
      draw: (p) => {
        p.person(C.teal, SKIN[4], 0, 0, -6, 14)
        table(p, 38, C.oak, -0.4)
          .post(0.3, 5, C.iron, 15, 6.9, -1)
          .post([0.8, 2], 1.8, C.coral, 15, 11.4, -1)
          .box(7, 2.4, 5, C.paper, -13, 6.9, 0)
      },
    },
    'place-start': {
      ground: C.concrete,
      draw: (p) =>
        p
          .box(2.4, 0.1, 13, C.paper, -14, 0, 0)
          .box(16, 0.1, 1.4, C.paper, 1, 0, 0)
          .post(0.4, 13, C.iron, -20, 0, -5)
          .box(7, 4.4, 0.3, C.leaf, -16.4, 8, -5),
      moves: (add) => add(racer, (part, t) => part.position.set(-0.13 + t * 0.2, 0, 0)),
    },
    'place-loop': {
      ground: C.concrete,
      draw(p) {
        p.post(9, 0.15, C.paper, 0, 0, -1).post(8, 0.2, C.leaf, 0, 0, -1).post(4.6, 0.25, C.paper, 0, 0, -1)
        p.post(3.6, 0.3, C.concrete, 0, 0, -1)
      },
      moves: (add) =>
        add(racer, (part, t) => {
          const at = t * PI * 4
          part.position.set(-cos(at) * 0.062, 0.002, -0.01 - sin(at) * 0.062)
          part.rotation.y = PI / 2 - at
        }),
    },
    'place-finish': {
      ground: C.concrete,
      draw(p) {
        p.box(16, 0.1, 1.4, C.paper, -5, 0, 0).post(0.4, 13, C.iron, 20, 0, -5)
        for (let i = 0; i < 18; i++)
          p.box(
            1.4,
            0.12,
            1.4,
            (i + Math.floor(i / 9)) % 2 ? C.iron : C.paper,
            13 + Math.floor(i / 9) * 1.4,
            0,
            (i % 9) * 1.4 - 6,
          )
        for (let i = 0; i < 12; i++)
          p.box(
            1.8,
            1.5,
            0.3,
            (i + Math.floor(i / 4)) % 2 ? C.iron : C.paper,
            18.8 - (i % 4) * 1.8,
            8 + Math.floor(i / 4) * 1.5,
            -5,
          )
      },
      moves: (add) => add(racer, (part, t) => part.position.set(-0.1 + t * 0.2, 0, 0)),
    },
    'place-podium': {
      ground: C.plum,
      draw: (p) =>
        p
          .box(24, 1.6, 9, C.walnut, 0, 0, -3)
          .box(9, 9, 4, C.oak, 0, 1.6, -1.6)
          .box(11, 0.8, 5.6, C.walnut, 0, 10.6, -1.6, { turn: [0.3, 0, 0] })
          .rope(0.2, C.iron, [2, 11.4, -2], [2.4, 13, -1.6], [2.2, 14.4, 0])
          .ball(0.7, C.iron, 2.2, 14.6, 0.2),
      moves: grow((p) => p.person(C.teal, SKIN[1], 0, 0, 0, 14), [0, 1.6, -6.4]),
    },
  },
})
/** A small car that goes round, or from here to there. */
function racer(p: Pen) {
  p.box(5, 1.4, 2.8, C.coral, 0, 0.7).box(2.4, 1.2, 2.4, C.paper, -0.3, 2.1)
  for (const x of [-1.6, 1.6]) for (const z of [-1.5, 1.5]) p.post(0.75, 0.5, C.rubber, x, 0.5, z, FACING)
}
