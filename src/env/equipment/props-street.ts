import { COLOR, SKIN } from '../look'
import { build, grow, type Pen } from './prop-models'

// Things and places from streets, markets and work.

const { PI, sin, cos } = Math
const C = COLOR
const FACING = { turn: [PI / 2, 0, 0] as const }

const GLOW = { finish: 'glow' as const }
const TREE = 0x47703a
const WATER = 0x6fa6b5

const wheels = (p: Pen, r: number, z: number, ...xs: number[]) => {
  for (const x of xs) for (const s of [-1, 1]) p.post(r, 0.6, C.rubber, x, r - 0.3, z + s * 1.5, FACING)
  return p
}
const car = (p: Pen, color: number) =>
  wheels(
    p
      .box(7, 1.8, 3, color, 0, 0.8)
      .box(3.8, 1.5, 2.6, C.daylight, -0.2, 2.6)
      .box(4, 0.3, 2.8, color, -0.2, 4),
    0.9,
    0,
    -2.2,
    2.2,
  )
const house = (p: Pen, x: number, z: number, color: number, w = 6, h = 5) =>
  p
    .box(w, h, 5, color, x, 0, z)
    .box(w * 0.72, 0.7, 5.6, C.brick, x - w * 0.27, h + 1.2, z, { turn: [0, 0, 0.7] })
    .box(w * 0.72, 0.7, 5.6, C.brick, x + w * 0.27, h + 1.2, z, { turn: [0, 0, -0.7] })
    .box(1.2, 2.2, 0.2, C.walnut, x, 0, z + 2.5)

/** A round of sparks, `y` high in the middle. */
const burst = (p: Pen, x: number, y: number, z = 0) => {
  for (let i = 0; i < 10; i++)
    p.ball(0.7, i % 2 ? C.lamplight : C.coral, x + cos(i * 0.628) * 4, y + sin(i * 0.628) * 4, z, GLOW)
}
const banks = (p: Pen) => p.box(13, 6, 9, C.leaf, -20, 0, -3).box(13, 6, 9, C.leaf, 20, 0, -3)

export default build<'street'>({
  things: {
    'thing-fence': (p) => {
      for (let i = 0; i < 5; i++) p.post(0.3, 5, C.walnut, i * 3 - 6)
      for (const y of [1, 2.6, 4.2]) p.box(12.6, 0.2, 0.2, C.steel, 0, y)
    },
    'thing-door': (p) =>
      p
        .box(7, 9, 0.6, C.plaster, 0, 0, -0.6)
        .box(4, 7.4, 0.4, C.walnut, 0, 0, 0)
        .ball(0.35, C.brass, 1.3, 3.6, 0.4),
    'thing-warning-sign': (p) =>
      p
        .post(0.35, 6, C.steel)
        .box(5, 5, 0.4, C.brass, 0, 3.6, 0.4, { turn: [0, 0, PI / 4] })
        .box(0.5, 2, 0.2, C.iron, 0, 5.4, 0.7)
        .box(0.5, 0.5, 0.2, C.iron, 0, 4.5, 0.7),
    'thing-tunnel': (p) => {
      p.box(14, 2.6, 5.6, C.leaf).box(14, 0.4, 3, C.slate, 0, 2.6, 0)
      for (const x of [-4.4, 0, 4.4])
        p.post(1, 0.4, C.rubber, x, 0.7, 2.7, FACING).ring(1.1, 0.25, C.concrete, x, 0.95, 2.9)
    },
    'thing-green-bridge': (p) => {
      p.box(14, 0.4, 3, C.slate, 0, 0, 0)
      for (const x of [-3.6, 3.6]) p.box(1.4, 4.4, 5.6, C.concrete, x)
      p.box(9.6, 1, 5.8, C.leaf, 0, 4.4)
      for (const [x, z] of [
        [-2.8, 1],
        [0.4, -1.4],
        [3, 1.2],
      ] as const)
        p.tree(1, 1.6, TREE, x, 5.2, z)
    },
    'thing-newspaper': (p) => {
      p.box(8.4, 0.6, 6, C.cream).box(7, 0.1, 1, C.iron, 0, 0.6, -2)
      for (const x of [-2.2, 2.2])
        for (let i = 0; i < 4; i++) p.box(3.4, 0.08, 0.35, C.steel, x, 0.6, i * 0.9 - 0.6)
    },
    'thing-mill': (p) => {
      p.box(6, 6.4, 4, C.brick, -1.6).post(0.7, 9, C.brick, -3.6, 0, -1)
      p.ring(2.3, 0.35, C.walnut, 4.1, 2.4, 0.8)
      for (let i = 0; i < 6; i++) p.box(4.6, 0.3, 1.4, C.oak, 4.1, 2.3, 0.8, { turn: [0, 0, i * 0.52] })
      p.box(14, 0.2, 2.2, WATER, 0, 0, 2.4)
    },
    'thing-night-truck': (p) =>
      wheels(
        p
          .box(9, 5, 3.4, C.denim, 1.6, 1)
          .box(3, 3.8, 3.2, C.coral, -4.8, 1)
          .box(0.3, 1.4, 2.6, C.daylight, -6.2, 3),
        0.9,
        0,
        -4.6,
        0,
        4,
      ),
    'thing-bread': (p) => {
      for (const [x, z] of [
        [-2.6, 0.6],
        [2.6, 0.6],
        [0, -1],
      ] as const) {
        p.post([1.2, 1.7], 1.7, C.copper, x, 0.4, z)
        for (const s of [-0.6, 0.6]) p.box(1.8, 0.25, 0.3, C.cream, x, 2.05, z + s)
      }
      p.box(11, 0.4, 5.4, C.walnut)
    },
    'thing-dike': (p) => {
      p.box(5, 3.4, 5.6, WATER, -4.6)
      for (let i = 0; i < 4; i++) p.box(5.6 - i * 1.3, 1.2, 5.6, C.leaf, 0.6, i * 1.2)
      house(p, 5.4, 0, C.paper, 2.6, 1.8)
    },
    'thing-beacon': (p) => {
      p.ball(1.6, C.slate, -2, 1.5)
        .ball(2, C.slate, 0.6, 1.9)
        .ball(1.3, C.slate, 2.8, 1.2)
        .box(13, 0.2, 5, WATER)
      p.post([0.7, 1.1], 5, C.paper, 0.4, 1.6)
        .post(0.8, 1, C.lamplight, 0.4, 6.6, 0, GLOW)
        .post([0.1, 1], 0.8, C.coral, 0.4, 7.6)
    },
    'thing-ferry': (p) => {
      p.box(13, 1.8, 4, C.paper, 0, 0.2).box(8, 1.8, 3, C.teal, -0.6, 2).box(3, 1.4, 2.4, C.paper, -2, 3.8)
      for (let i = 0; i < 5; i++) p.box(0.9, 0.9, 0.2, C.daylight, i * 1.5 - 3.6, 2.5, 1.5)
      p.post(0.7, 2, C.coral, 1.4, 3.6)
    },
    'thing-pipes': (p) => {
      for (const [x, y] of [
        [-2, 0.9],
        [0, 0.9],
        [2, 0.9],
        [-1, 2.5],
        [1, 2.5],
      ] as const)
        p.post(0.9, 5, C.steel, x, y - 2.5, 0, FACING).post(0.6, 5.1, C.rubber, x, y - 2.55, 0, FACING)
    },
  },
  places: {
    'place-forest-road': {
      ground: C.leaf,
      draw(p) {
        p.box(55, 0.15, 7, C.slate, 0, 0, -1)
        for (let i = 0; i < 8; i++) p.box(3.4, 0.2, 0.5, C.paper, i * 7 - 24.5, 0, -1)
        for (const x of [-22, -13, 3, 12, 23]) p.tree(2.2, 4.4, TREE, x, 0, -7)
        // A deer
        p.box(4, 2, 1.6, C.oak, -4, 2.4, 4)
          .ball(0.9, C.oak, -1.4, 5, 4)
          .post(0.25, 2.6, C.oak, -5.4, 0, 4)
          .post(0.25, 2.6, C.oak, -2.6, 0, 4)
          .post(0.4, 1.8, C.oak, -2, 3.4, 4)
      },
      moves: (add) =>
        add(
          (p) => car(p, C.coral),
          (part, t) => part.position.set(-0.2 + t * 0.4, 0.001, -0.01),
        ),
    },
    'place-taxi': {
      ground: C.concrete,
      draw(p) {
        p.box(55, 0.15, 7, C.slate, 0, 0, 0)
        for (const [x, color] of [
          [-20, C.plaster],
          [-9, C.sky],
          [3, C.terracotta],
          [15, C.mint],
        ] as const)
          p.box(9, 11, 3, color, x, 0, -7)
      },
      moves: (add) =>
        add(
          (p) => car(p, C.brass).box(1.6, 0.6, 1, C.paper, -0.2, 4.3),
          (part, t) => part.position.set(-0.18 + t * 0.34, 0.001, 0),
        ),
    },
    'place-hall': {
      ground: C.plum,
      draw(p) {
        p.box(34, 2, 5, C.oak, 0, 0, -5.5)
        for (let row = 0; row < 3; row++)
          for (let i = 0; i < 6 + row * 2; i++)
            p.box(2.4, 2.2, 1.8, C.coral, (i - (5 + row * 2) / 2) * 3.2, 0, row * 3 - 2)
      },
      moves: grow((p) => p.person(C.teal, SKIN[1], 0, 0, 0, 9), [0, 2, -5.5]),
    },
    'place-chimney': {
      ground: C.leaf,
      draw(p) {
        p.box(12, 8, 6, C.brick, -17, 0, -4)
          .post([1.2, 1.7], 16, C.brick, -20, 0, -5)
          .ball(1.8, C.concrete, -20, 17.4, -5)
        for (const [i, x] of [3, 12, 21].entries()) house(p, x, -4, [C.paper, C.sky, C.cream][i]!)
      },
      moves: (add) => {
        for (let i = 0; i < 5; i++)
          add(
            (p) => p.ball(2 + i * 0.4, C.concrete),
            (part, t) => {
              part.position.set(-0.2 + i * 0.085 * t, 0.17 + sin(i) * 0.01, -0.05)
              part.scale.setScalar(Math.max(0.001, t))
            },
          )
      },
    },
    'place-band': {
      ground: C.leaf,
      draw(p) {
        p.box(16, 1.4, 7, C.oak, -14, 0, -4)
        for (const [i, x] of [-18, -14, -10].entries())
          p.person([C.coral, C.denim, C.brass][i]!, SKIN[i]!, x, 1.4, -4.6, 9)
        p.post(1.4, 1.6, C.paper, -14, 1.4, -1.6)
        for (const [i, x] of [4, 9, 15, 20].entries())
          p.person(
            [C.teal, C.plum, C.leaf, C.cream][i]!,
            SKIN[4 - i]!,
            x,
            0,
            -4 + (i % 2) * 3,
            8 - (i % 2) * 2,
          )
      },
      moves: grow(
        (p) => p.ball(0.8, C.iron).post(0.2, 3.6, C.iron, 0.7, 0).box(1.6, 0.6, 0.3, C.iron, 1.4, 3.2),
        [-7, 12, -4],
        [0, 14, -4],
        [7, 12.6, -4],
      ),
    },
    'place-fireworks': {
      ground: C.slate,
      draw(p) {
        for (let i = 0; i < 8; i++)
          p.person(
            [C.coral, C.denim, C.brass, C.teal][i % 4]!,
            SKIN[i % 5]!,
            i * 6 - 21,
            0,
            -1 + (i % 2) * 2.4,
            6 + (i % 3),
          )
        for (const x of [-10, 10]) p.post(0.6, 3, C.coral, x, 0, -7)
        burst(p, 0, 12, -7)
      },
      moves: grow((p) => burst(p, 0, 0), [-10, 15, -7], [10, 14, -7]),
    },
    'place-big-shop': {
      ground: C.concrete,
      draw(p) {
        p.box(34, 13, 6, C.brick, 0, 0, -5)
          .box(38, 1.4, 7, C.iron, 0, 13, -5)
          .box(6, 8, 0.4, C.daylight, 0, 0, -1.8)
        for (const x of [-11, 11]) p.box(9, 6, 0.4, C.daylight, x, 2, -1.8)
        p.box(20, 2.6, 0.6, C.brass, 0, 9.4, -1.8)
      },
      moves: (add) => {
        for (let i = 0; i < 4; i++)
          add(
            (p) => p.person([C.teal, C.coral, C.denim, C.plum][i]!, SKIN[i]!, 0, 0, 0, 7),
            (part, t) => part.position.set((0.26 - i * 0.02) * (1 - t) + (i * 0.035 + 0.03) * t, 0, 0.02),
          )
      },
    },
    'place-bridge': {
      ground: WATER,
      draw: (p) => banks(p).box(28, 0.8, 5, C.sandstone, 0, 6, -3),
      moves: (add) =>
        add(
          (p) => car(p, C.brass),
          (part, t) => part.position.set(-0.1 + t * 0.2, 0.068, -0.03),
        ),
    },
    'place-broken-bridge': {
      ground: WATER,
      draw: (p) => banks(p).box(10, 0.8, 5, C.sandstone, -9, 6, -3).box(10, 0.8, 5, C.sandstone, 9, 4, -3),
      moves: grow(
        (p) => p.box(1, 4, 5, C.brick).box(1.1, 1, 5.1, C.paper, 0, 1.4),
        [-15, 6, -3],
        [15, 6, -3],
      ),
    },
  },
})
