import { COLOR, SKIN } from '../look'
import { build, grow, type Pen } from './prop-models'

// Things and places from science, computers and mathematics.

const { PI, sin, cos } = Math
const C = COLOR
const FACING = { turn: [PI / 2, 0, 0] as const }
const LYING = { turn: [0, 0, PI / 2] as const }
const GLOW = { finish: 'glow' as const }
const ICE = 0xd6ebf2
const SNOW = 0xf4f8fa

const laptop = (p: Pen, x: number, y: number, z: number, screen: number) =>
  p
    .box(8, 0.5, 5.4, C.steel, x, y, z)
    .box(7, 0.15, 3, C.iron, x, y + 0.5, z - 0.4)
    .box(8, 5.4, 0.4, C.iron, x, y + 0.4, z - 3, { turn: [-0.25, 0, 0] })
    .box(7.2, 4.6, 0.2, screen, x, y + 0.8, z - 2.8, { turn: [-0.25, 0, 0] })
const candle = (p: Pen, x: number, z: number, h: number, wick: number) =>
  p.post(2, h, C.cream, x, 0, z).post(wick, 1, C.iron, x, h, z)

export default build<'lab'>({
  things: {
    'thing-laptop': (p) => laptop(p, 0, 0, 1.2, C.sky),
    'thing-film': (p) => {
      p.box(8, 8, 0.4, C.slate, 0, 0, 0, { turn: [-0.2, 0, 0] })
      for (let i = 0; i < 4; i++)
        p.box(5.4 - i * 0.7, 0.4, 0.3, C.daylight, 0, 2 + i * 1.3, 0.55 - i * 0.26)
      p.box(0.6, 6.4, 0.3, C.daylight, 0, 0.8, 0.3, { turn: [-0.2, 0, 0] })
    },
    'thing-padlock': (p) =>
      p
        .box(5, 4.4, 1.8, C.brass)
        .ring(1.8, 0.4, C.steel, 0, 4.6, 0)
        .box(0.7, 1.6, 0.2, C.iron, 0, 1.4, 0.9),
    'thing-plug': (p) =>
      p
        .box(3.4, 1.8, 2.4, C.paper, -1, 0)
        .post(0.2, 1.8, C.steel, 1.6, 0, 0.6, LYING)
        .post(0.2, 1.8, C.steel, 1.6, 0, -0.6, LYING)
        .rope(0.35, C.paper, [-2.6, 0.9, 0], [-4.4, 1.2, 0.4], [-6.4, 0.4, -1]),
    'thing-bead': (p) => p.ball(2.6, C.teal, 0, 2.6).post(0.4, 9, C.steel, 0, -1.9, 0, LYING),
    'thing-photos': (p) => {
      for (let i = 0; i < 4; i++)
        p.box(7, 0.25, 4.8, C.paper, i * 0.3 - 0.4, i * 0.26, 0, { turn: [0, i * 0.12 - 0.2, 0] })
      p.box(6, 0.1, 3.6, C.slate, 0.5, 1.05, 0, { turn: [0, 0.16, 0] }).ring(
        1.1,
        0.35,
        C.steel,
        0.5,
        1.25,
        0,
        FACING,
      )
    },
    'thing-tank': (p) => {
      p.box(8, 6.4, 4.4, 0x6fa6b5, 0, 0, 0)
      for (const x of [-4, 4]) for (const z of [-2.2, 2.2]) p.box(0.3, 8, 0.3, C.iron, x, 0, z)
      p.rope(0.4, C.steel, [6, 0, 0], [6, 8.6, 0], [2, 8.6, 0], [2, 7.6, 0])
    },
    'thing-bowl': (p) => {
      p.post([3.4, 1.6], 3, C.coral).post(3, 0.2, C.brass, 0, 2.9)
      for (const x of [-1.2, 0.2, 1.6])
        p.rope(0.15, C.steel, [x, 4, 0], [x + 0.5, 5.2, 0], [x - 0.2, 6.4, 0], [x + 0.3, 7.6, 0])
    },
    'thing-panes': (p) => {
      for (let i = 0; i < 4; i++) p.box(0.3, 7, 4.4, C.daylight, i * 2.2 - 3.3)
      p.post(0.3, 5, C.lamplight, -6, 1.2, 0, { ...LYING, ...GLOW }).box(10, 0.5, 5, C.iron)
    },
    'thing-snowman': (p) =>
      p
        .ball(2.4, SNOW, 0, 2.2)
        .ball(1.7, SNOW, 0, 5.2)
        .ball(1.1, SNOW, 0, 7.4)
        .post([0.05, 0.25], 1.1, C.terracotta, 0, 6.9, 1.4, FACING)
        .ball(0.2, C.iron, -0.4, 7.7, 1)
        .ball(0.2, C.iron, 0.4, 7.7, 1),
    'thing-high-swing': (p) => {
      for (const z of [-2, 2]) p.rope(0.3, C.denim, [-3.4, 0, z], [-1, 8.6, 0], [1.4, 0, z])
      // The seat is far out to the right.
      for (const z of [-0.7, 0.7]) p.rope(0.12, C.steel, [-1, 8.4, z], [4.8, 6.6, z])
      p.box(1.4, 0.4, 1.8, C.coral, 5, 6.2, 0, { turn: [0, 0, 1.2] }).rope(
        0.35,
        C.denim,
        [-1, 8.6, -1.2],
        [-1, 8.6, 1.2],
      )
    },
    'thing-ladder': (p) => {
      for (const x of [-1.6, 1.6]) p.rope(0.3, C.oak, [x, 0, 1.6], [x, 9, -1.4])
      for (let i = 0; i < 6; i++) p.box(3.2, 0.3, 0.4, C.oak, 0, 1.2 + i * 1.35, 1.2 - i * 0.45)
    },
  },
  places: {
    'place-login': {
      ground: C.pine,
      draw: (p) =>
        laptop(p, -12, 0, 0, C.sky)
          .box(9, 13, 6, C.iron, 14, 0, -4)
          .rope(0.25, C.steel, [-7, 0.4, -1], [0, 0.4, 2], [9.5, 0.4, -2]),
      moves: grow((p) => p.box(5, 4.4, 1.6, C.brass).ring(1.7, 0.45, C.steel, 0, 4.6), [0, 0.6, -2]),
    },
    'place-chair': {
      ground: C.pine,
      draw: (p) =>
        laptop(
          p
            .box(22, 0.8, 7, C.oak, 0, 6, -5)
            .box(0.8, 6, 6, C.walnut, -10, 0, -5)
            .box(0.8, 6, 6, C.walnut, 10, 0, -5),
          0,
          6.8,
          -4.4,
          C.sky,
        )
          .box(6, 0.8, 5, C.teal, 17, 4, -2)
          .box(6, 7, 0.8, C.teal, 17, 4.6, -4.6)
          .post(0.5, 4, C.iron, 17, 0, -2),
    },
    'place-router': {
      ground: C.sky,
      draw(p) {
        for (const x of [-20, -12]) p.box(6, 3.4, 5, C.coral, x, 0, -4).box(6, 7, 1.2, C.coral, x, 0, -7)
        p.box(9, 1.8, 5, C.iron, 10, 0, -3)
        for (const x of [6.6, 13.4]) p.post(0.3, 6, C.iron, x, 1.6, -5)
      },
      moves: (add) => {
        for (let i = 0; i < 3; i++)
          add(
            (p) => p.ring(2.4 + i * 2, 0.3, C.lamplight, 0, 0, 0, GLOW),
            (part, t) => {
              part.position.set(0.1, 0.1, -0.05)
              part.scale.setScalar(Math.max(0.001, Math.min(1, t * 3 - i)))
            },
          )
      },
    },
    'place-xray': {
      ground: C.mint,
      draw: (p) =>
        p
          .box(26, 1.4, 8, C.paper, -4, 5, -3)
          .post(1.6, 5, C.steel, -4, 0, -3)
          .post(0.8, 17, C.steel, 14, 0, -5)
          .box(14, 1.6, 2, C.steel, 8, 14, -4)
          .post([1.6, 2.6], 4, C.paper, 1, 10.4, -3.4),
      moves: grow((p) => p.post([0.6, 3], 5, C.lamplight, 0, 0, 0, GLOW), [1, 6.2, -3.4]),
    },
    'place-stair': {
      ground: C.concrete,
      height: ({ step = 1 }) => Math.min(6, Math.max(1, step)) * 2.2,
      draw: (p, { step = 1 }) => {
        const high = Math.min(6, Math.max(1, step)) * 2.2
        p.box(52, high, 30, C.sandstone, 0, 0, 12).post(0.3, high + 5, C.iron, -23, 0, -5)
      },
      moves: (add, { step = 1 }) =>
        grow(
          (p) => p.ball(1.5, C.lamplight, 0, 0, 0, GLOW),
          [-23, Math.min(6, Math.max(1, step)) * 2.2 + 6, -5],
        )(add),
    },
    'place-chain': {
      ground: C.mint,
      draw: (p) =>
        p
          .ball(2.6, C.coral, -14, 4, -3)
          .rope(0.5, C.steel, [-20, 2, -3], [-14, 4, -3], [-6, 4, -3], [4, 2.4, -3], [16, 1, -3]),
      moves: grow((p) => p.ball(2.6, C.teal), [-7, 4, -3]),
    },
    'place-helix': {
      ground: C.mint,
      draw(p) {
        for (let i = 0; i < 26; i++) {
          const [a, x] = [i * 0.5, i * 1.7 - 21]
          // DNA winds to the right: the strands turn from up to the learner on their way along x.
          p.ball(0.9, C.denim, x, 7 + cos(a) * 4, -3 + sin(a) * 3).ball(
            0.9,
            C.coral,
            x,
            7 - cos(a) * 4,
            -3 - sin(a) * 3,
          )
          if (i % 2)
            p.rope(0.3, C.steel, [x, 7 + cos(a) * 4, -3 + sin(a) * 3], [x, 7 - cos(a) * 4, -3 - sin(a) * 3])
        }
      },
    },
    'place-penguin': {
      ground: SNOW,
      draw: (p) =>
        p
          .box(14, 2, 8, C.walnut, 0, 0, -3)
          .post([2.4, 3.4], 7, C.iron, 0, 2, -3)
          .post([1.7, 2.6], 6, C.paper, 0, 2.2, -1.7)
          .ball(2.4, C.iron, 0, 10.6, -3)
          .post([0.1, 0.6], 2, C.brass, 0, 9.6, 0, FACING)
          .box(0.9, 5.4, 2, C.iron, -3.6, 3, -3, { turn: [0, 0, -0.3] })
          .box(0.9, 5.4, 2, C.iron, 3.6, 3, -3, { turn: [0, 0, 0.3] }),
      moves: (add) =>
        add(
          (p) => p.box(18, 0.4, 12, C.lamplight, 0, 0, 0, GLOW),
          (part, t) => {
            part.position.set(0, 0.001, -0.02)
            part.scale.set(Math.max(0.001, t), 1, Math.max(0.001, t))
          },
        ),
    },
    'place-eggs': {
      ground: C.sandstone,
      draw(p) {
        for (let i = 0; i < 16; i++)
          p.ball(1.2, C.concrete, cos(i * 0.393) * 9, 0.8, sin(i * 0.393) * 4 - 3, { turn: [i, i, 0] })
        for (const x of [-4, 0, 4])
          p.post([1.2, 2], 2, C.cream, x, 1.6, -3)
            .post([2, 1.4], 1.6, C.cream, x, 0, -3)
            .ball(1.2, C.cream, x, 3.5, -3)
      },
      moves: grow(
        (p) =>
          p
            .ball(1.3, C.brass)
            .ball(0.9, C.brass, 0, 1.7, 0.2)
            .post([0.05, 0.35], 0.8, C.coral, 0, 1.3, 1.2, FACING),
        [0, 5.6, -3],
      ),
    },
    'place-slope': {
      ground: C.leaf,
      draw(p, { up = 0 }) {
        const way = Math.sign(up)
        for (let i = 0; i < 12; i++)
          p.box(4, way ? 2 + (way > 0 ? i : 11 - i) * 0.9 : 6, 7, C.leaf, i * 3.8 - 21, 0, -4)
        const y = (x: number) => (way ? 2.4 + (way * x + 21) * 0.24 : 6.2)
        p.rope(0.5, C.sandstone, [-22, y(-22), -1], [0, y(0), -1], [21, y(21), -1])
      },
      moves: (add, { up = 0 }) =>
        add(
          (p) => p.ball(1.5, C.coral, 0, 1.5),
          (part, t) => {
            const x = t * 34 - 17
            part.position.set(x / 100, (up ? 2.8 + (Math.sign(up) * x + 21) * 0.24 : 6.4) / 100, -0.03)
          },
        ),
    },
    'place-even-steps': {
      ground: C.pine,
      draw(p) {
        for (let i = 0; i < 5; i++) p.box(6, 2.4 * (i + 1), 6, C.teal, i * 7 - 14, 0, -4)
      },
      moves: grow((p) => p.box(6, 14.4, 6, C.brass), [21, 0, -4]),
    },
    'place-growing-steps': {
      ground: C.pine,
      draw(p) {
        for (let i = 0; i < 5; i++) p.box(6, 0.55 * 1.7 ** (i + 1), 6, C.plum, i * 7 - 14, 0, -4)
      },
      moves: grow((p) => p.box(6, 13.3, 6, C.brass), [21, 0, -4]),
    },
    'place-belt': {
      ground: C.concrete,
      draw(p) {
        p.box(50, 1.4, 7, C.rubber, 0, 4, -2)
        for (const x of [-20, 0, 20]) p.box(1.4, 4, 6, C.steel, x, 0, -2)
        p.post(0.6, 15, C.iron, 0, 0, -7.4)
          .box(4, 3, 5, C.iron, 0, 12.6, -5)
          .post(1, 1.2, C.sky, 0, 11.6, -4)
        for (const x of [-18, -9]) p.ring(1.7, 0.6, C.steel, x, 6, -2, FACING)
      },
      moves: (add) =>
        add(
          (p) => p.ring(1.7, 0.6, C.steel, 0, 0, 0, FACING),
          (part, t) => part.position.set(t * 0.18, 0.06, -0.02),
        ),
    },
    'place-ladder': {
      ground: C.concrete,
      draw(p) {
        p.box(40, 15, 1, C.brick, 0, 0, -7.4)
        for (const x of [-2.6, 2.6]) p.rope(0.5, C.oak, [x, 0, 2], [x, 16, -6.4])
        for (let i = 0; i < 7; i++) p.box(5.2, 0.5, 0.7, C.oak, 0, 1.6 + i * 2.1, 1.2 - i * 1.1)
      },
      moves: (add) =>
        add(
          (p) => p.person(C.coral, SKIN[2], 0, 0, 0, 7),
          (part, t) => part.position.set(0, 0.02 + t * 0.07, 0.024 - t * 0.034),
        ),
    },
    'place-candles': {
      ground: C.walnut,
      draw: (p) => {
        candle(candle(p, -8, -3, 12, 0.2), 8, -3, 12, 0.6)
        p.box(3, 14, 0.4, C.paper, 0, 0, -5)
        for (let i = 0; i < 7; i++) p.box(i % 2 ? 1 : 2, 0.2, 0.3, C.iron, -0.4, 1 + i * 2, -4.8)
      },
      moves: grow(
        (p) =>
          p.post([0.1, 0.8], 2.6, C.lamplight, 0, 0.6, 0, GLOW).ball(0.8, C.lamplight, 0, 0.7, 0, GLOW),
        [-8, 12.6, -3],
        [8, 12.6, -3],
      ),
    },
    'place-fog': {
      ground: 0x8a9a86,
      draw(p) {
        for (const [x, r, h] of [
          [-19, 5, 8],
          [-10, 5.4, 11],
          [0, 5, 9],
          [10, 5.6, 12],
          [19, 5, 9],
        ] as const)
          p.post([1, r], h, C.leaf, x, 0, -2.6)
        for (let i = 0; i < 9; i++) p.ball(2.6, ICE, i * 5.4 - 22, 3 + (i % 3) * 1.6, 0 - (i % 2) * 2)
      },
      moves: (add) => {
        for (const side of [-1, 1])
          add(
            (p) => p.ball(2.8, C.paper).ball(2.8, C.paper, 3.4, 0.4).ball(2.2, C.paper, -3, 0.2),
            (part, t) => {
              part.position.set(side * (0.3 - t * 0.2), 0.12, 0)
              part.scale.setScalar(Math.max(0.001, t))
            },
          )
      },
    },
  },
})
