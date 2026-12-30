import { COLOR, SKIN } from '../look'
import { build, type Pen } from './prop-models'

// Things and places from markets, ports and jobs.

const { PI, cos, sin } = Math
const C = COLOR
const FACING = { turn: [PI / 2, 0, 0] as const }
const LYING = { turn: [0, 0, PI / 2] as const }
const WATER = 0x5b93ad
const GLASS = 0xa9cfd8

const crate = (p: Pen, w = 9, h = 3) => {
  p.box(w, 0.4, 5.4, C.oak)
  for (const z of [-2.5, 2.5]) for (let y = 0.4; y < h; y += 1.3) p.box(w, 1, 0.4, C.pine, 0, y, z)
  for (const x of [-1, 1]) p.box(0.4, h, 5.2, C.pine, (x * (w - 0.4)) / 2, 0.2)
}
const ship = (p: Pen, y = 0.3) => {
  p.box(11, 2, 3.4, C.brick, -0.6, y)
    .post([1.7, 0.4], 3, C.brick, 5.6, y - 0.6, 0, { turn: [0, 0, -PI / 2] })
    .box(2.2, 3, 2.6, C.paper, -4.6, y + 2)
    .post(0.5, 1.4, C.coral, -4.6, y + 5)
  for (const [i, color] of [C.teal, C.brass, C.denim, C.coral, C.teal].entries())
    p.box(2, 1.4, 2.8, color, (i % 3) * 2.2 - 1.8, y + 2 + Math.floor(i / 3) * 1.45)
}
const roof = (p: Pen, x: number, z: number, wall: number, h = 3) =>
  p.box(2.6, h, 2.6, wall, x, 0, z).post([0.05, 2.1], 1.8, C.brick, x, h, z, { turn: [0, PI / 4, 0] })

export default build<'trade'>({
  things: {
    'thing-old-phones': (p) => {
      p.box(11, 1.6, 4.6, C.pine, 0, 0, 0.2)
      for (const x of [-3.4, 0, 3.4])
        p.box(2.4, 5, 0.6, C.iron, x, 1, -0.4, { turn: [-0.2, 0, 0] }).box(2, 4, 0.2, GLASS, x, 1.6, 0, {
          turn: [-0.2, 0, 0],
        })
      p.box(3, 1.8, 0.3, C.lamplight, 3.6, 0.2, 2.8)
    },
    'thing-coats': (p) => {
      for (const x of [-6, 6]) p.post(0.3, 8.4, C.iron, x)
      p.post(0.25, 12.4, C.iron, 0, 2.2, 0, LYING)
      for (const [i, color] of [C.brick, C.denim, C.plum].entries()) {
        const x = i * 3.6 - 3.6
        p.post([1, 1.7], 5.4, color, x, 2.4)
        for (const s of [-1, 1]) p.box(0.8, 4, 1.2, color, x + s * 1.5, 3.2, 0, { turn: [0, 0, s * 0.2] })
        p.ring(0.9, 0.35, C.cream, x, 7.8, 0, FACING)
      }
    },
    'thing-foreign-money': (p) => {
      for (let i = 0; i < 4; i++) p.box(4.4, 0.35, 2.4, i % 2 ? C.leaf : C.coral, -3.8, i * 0.35, 0.8)
      for (const [x, n] of [
        [0, 5],
        [2, 3],
      ] as const)
        for (let i = 0; i < n; i++) p.post(0.9, 0.5, i % 2 ? C.brass : C.lamplight, x, i * 0.5, 1.2)
      p.rope(0.35, C.walnut, [4.8, 0, -1], [5, 3, -1], [4.4, 6.6, -1])
      for (let i = 0; i < 6; i++)
        p.box(3, 0.25, 0.9, C.spruce, 4.4 + cos(i * 1.05) * 1.4, 6.6, -1 + sin(i * 1.05) * 1.2, {
          turn: [0, -i * 1.05, -0.4],
        })
    },
    'thing-bananas': (p) => {
      crate(p)
      for (let i = 0; i < 8; i++) {
        const [x, z] = [(i % 4) * 2 - 3, i < 4 ? -1 : 1]
        p.rope(0.55, C.lamplight, [x - 0.7, 2.4, z], [x, 3.6, z], [x + 0.8, 4.2, z])
      }
    },
    'thing-potatoes': (p) => {
      p.post([1.6, 2.3], 5, C.sandstone, -3.6).ring(1.5, 0.4, C.walnut, -3.6, 4.6, 0, FACING)
      for (let i = 0; i < 14; i++) {
        const layer = i < 8 ? 0 : i < 12 ? 1 : 2
        p.ball(
          1,
          0xa9824f,
          3 + cos(i * 1.7) * (2.6 - layer),
          0.9 + layer * 1.4,
          sin(i * 1.7) * (2 - layer * 0.8),
        )
      }
    },
    'thing-plumber': (p) =>
      p
        .person(C.denim, SKIN[1], -3, 0, 0.4, 7.4)
        .rope(0.7, 0xb8703f, [2, 0, -0.6], [2, 5, -0.6], [6, 5, -0.6], [6, 8, -0.6])
        .ring(0.8, 0.35, C.iron, 4, 5, -0.6, { turn: [0, PI / 2, 0] })
        .box(0.7, 4, 0.6, C.brick, -0.8, 2.4, 1, { turn: [0, 0, -0.7] })
        .box(1.5, 1, 0.7, C.steel, 0.8, 5, 1, { turn: [0, 0, -0.7] }),
    'thing-truck': (p) => {
      p.box(8, 5, 3.6, C.paper, -1.6, 1.4)
        .box(3, 3.6, 3.4, C.teal, 4.2, 1.2)
        .box(0.3, 1.4, 2.8, GLASS, 5.7, 3, 0)
      for (const x of [-4, -1.6, 4.2]) p.post(1, 4, C.rubber, x, -1, 0, FACING)
    },
    'thing-cargo-ship': (p) => {
      p.box(15, 0.4, 6, WATER)
      ship(p)
    },
    'thing-customs': (p) => {
      p.box(14, 0.3, 5.6, C.slate)
        .box(4, 5.4, 3.4, C.cream, -4.4, 0.3, -0.6)
        .box(4.8, 0.6, 4.2, C.brick, -4.4, 5.7, -0.6)
        .box(2.4, 1.8, 0.2, GLASS, -4.4, 2.8, 1.2)
        .post(0.4, 3, C.iron, -1.2, 0.3, 1.4)
        .person(C.denim, SKIN[3], 1.4, 0.3, -1, 6)
      for (let i = 0; i < 5; i++) p.box(1.5, 0.6, 0.5, i % 2 ? C.paper : C.brick, i * 1.5 - 0.4, 2.8, 1.4)
    },
    'thing-crane': (p) => {
      p.box(8, 1.4, 5, C.concrete, -3.6).box(7, 0.4, 5, WATER, 3.8)
      for (const x of [-5.6, -2.6]) p.box(0.6, 7, 0.6, C.lamplight, x, 1.4, -0.4)
      p.box(12.6, 0.7, 0.9, C.lamplight, 0, 8.2, -0.4)
        .post(0.12, 2.8, C.iron, 4.4, 5.6, -0.4)
        .box(3.6, 1.8, 2, C.coral, 4.4, 3.8, -0.4)
    },
    'thing-storm-ship': (p) => {
      p.box(15, 0.4, 6, C.denim)
      for (const [x, z] of [
        [-5, 2],
        [0, 2.4],
        [5, 2],
        [-2.6, -2.4],
        [3, -2.4],
      ] as const)
        p.post([0.1, 1.9], 2.4, WATER, x, 0.2, z)
      p.box(8, 1.8, 2.8, C.brick, 0, 1.6, 0, { turn: [0, 0, 0.35] })
        .box(1.8, 2.4, 2, C.paper, -2.4, 2.4, 0, { turn: [0, 0, 0.35] })
        .box(1.8, 1.3, 2, C.teal, 1, 4, 0, { turn: [0, 0, 0.35] })
      for (const [x, r] of [
        [-2, 1.4],
        [0, 1.8],
        [2.2, 1.4],
      ] as const)
        p.ball(r, C.slate, x + 1, 8, -1.6)
    },
    'thing-boxes': (p) => {
      for (const [x, y, z] of [
        [-3.4, 0, 0],
        [0, 0, 0],
        [3.4, 0, 0],
        [-1.7, 2.6, 0],
        [1.7, 2.6, 0],
        [0, 5.2, 0],
      ] as const)
        p.box(3.2, 2.5, 3.6, C.pine, x, y, z).box(0.5, 2.55, 3.7, C.sandstone, x, y, z)
    },
    'thing-lamps': (p) => {
      for (const x of [-4.4, 0, 4.4])
        p.post(1.3, 0.5, C.steel, x)
          .post(0.25, 5, C.steel, x, 0.5)
          .post([0.8, 2], 2.4, C.steel, x, 5)
          .ball(0.6, C.lamplight, x, 5.1, 0, { finish: 'glow' })
    },
    'thing-floor-scale': (p) =>
      p
        .box(8, 0.9, 5, C.steel, -1.4)
        .box(5, 3.8, 3.6, C.pine, -1.4, 0.9)
        .post(0.35, 6.4, C.steel, 4, 0, -1)
        .box(3.6, 2.6, 0.8, C.iron, 4, 5.8, -1)
        .box(2.8, 1.4, 0.2, GLASS, 4, 6.4, -0.5),
    'thing-origin-box': (p) =>
      p
        .box(6.4, 5, 4.4, C.pine, -2.6)
        .post(1.5, 0.3, C.paper, -2.6, 2.4, 2.3, FACING)
        .ring(1.2, 0.2, C.brick, -2.6, 2.5, 2.5)
        .ball(2, WATER, 4, 3.6)
        .ball(1, C.leaf, 3.6, 4.2, 1.3)
        .post([0.4, 1.3], 1.8, C.walnut, 4),
    'thing-invoice': (p) => {
      p.box(5.6, 8.4, 0.3, C.paper, -2.4, 0, -0.6, { turn: [-0.15, 0, 0] })
      for (let i = 0; i < 5; i++) p.box(4, 0.3, 0.1, C.slate, -2.4, 7 - i * 1.1, -0.35 - i * -0.15)
      p.box(4, 0.7, 0.1, C.coral, -2.4, 1, 0.3)
        .box(4, 0.8, 5, C.iron, 3.6, 0, 0.4)
        .box(3.2, 0.1, 1.2, GLASS, 3.6, 0.8, -1.2)
      for (let i = 0; i < 9; i++)
        p.box(0.7, 0.3, 0.6, C.paper, 2.6 + (i % 3), 0.7, Math.floor(i / 3) * 0.9 + 0.4)
    },
    'thing-nurse': (p) =>
      p
        .person(C.teal, SKIN[2], -4.4, 0, 0.6, 7.4)
        .box(8, 1, 3.8, C.paper, 2, 2.2)
        .box(8, 1.6, 3.4, C.denim, 2, 0.6)
        .box(0.5, 4.6, 3.8, C.steel, 6.2)
        .box(2, 0.7, 2.8, C.cream, 4.8, 3.2),
    'thing-electrician': (p) => {
      for (const x of [-1.6, 1.6]) p.box(0.4, 6.4, 0.4, C.brass, x - 1, 0, 0.8, { turn: [-0.15, 0, 0] })
      for (const y of [1.2, 2.8, 4.4]) p.box(3.2, 0.35, 0.5, C.brass, -1, y, 0.9 - y * 0.12)
      p.person(C.coral, SKIN[4], -1, 3, 0.4, 5.4)
        .post(0.15, 1.6, C.iron, 3, 7.4)
        .ball(0.9, C.lamplight, 3, 6.8, 0, { finish: 'glow' })
        .box(10, 0.4, 3, C.sandstone, 0.6, 8.8)
        .rope(0.25, C.oak, [-0.4, 6, 0.6], [1.4, 6.6, 0.4], [2.2, 6.8, 0.2])
    },
    'thing-solar-installer': (p) => {
      p.person(C.lamplight, SKIN[0], -4.8, 0, 0.6, 7)
      p.box(9, 0.4, 5.4, C.denim, 2, 2.6, 0, { turn: [0.6, 0, 0] })
      for (const x of [-1, 2, 5]) p.box(0.15, 0.1, 5.2, C.paper, x, 3, 0, { turn: [0.6, 0, 0] })
      for (const x of [-1.6, 5.6]) p.box(0.4, 4, 0.4, C.steel, x, 0, -1.4)
    },
    'thing-small-town': (p) => {
      p.box(14, 0.2, 1.8, C.slate, 0, 0, 1.6)
      roof(p, -5, -1, C.cream)
      roof(p, -1.7, -1, C.sandstone, 4)
      roof(p, 1.7, -1, C.paper)
      roof(p, 5, -1, C.cream, 4.4)
    },
    'thing-trainees': (p) => {
      for (const [i, color] of [C.denim, C.coral, C.teal, C.plum, C.slate].entries()) {
        const [x, z] = [i * 2.6 - 5.2, i % 2 ? -1.2 : 0.6]
        p.person(color, SKIN[i % SKIN.length]!, x, 0, z, 6).post([0.4, 1.1], 0.7, C.lamplight, x, 5.6, z)
      }
    },
    'thing-hot-roof': (p) =>
      p
        .box(12, 2.6, 5, C.cream)
        .box(12.6, 0.6, 3.6, C.brick, 0, 3.4, 1.4, { turn: [0.55, 0, 0] })
        .box(12.6, 0.6, 3.6, C.brick, 0, 3.4, -1.4, { turn: [-0.55, 0, 0] })
        .person(C.teal, SKIN[3], -2, 4.2, 0, 4.6)
        .ball(1.6, C.lamplight, 4, 7.6, -1.4, { finish: 'glow' }),
  },
  places: {
    'place-price': {
      ground: C.teal,
      draw(p, { down = 0 }) {
        const s = down ? -1 : 1
        p.box(17, 9, 0.8, C.lamplight, -9, 2, -4)
          .post(5.2, 0.8, C.lamplight, -17, 6.1, -4, { turn: [PI / 2, 0, 0] })
          .post(1.2, 1, C.teal, -18.4, 6, -3.8, FACING)
          .rope(0.3, C.oak, [-18.4, 6.4, -3.4], [-22, 10, -3.6], [-24, 14, -4])
          .box(8, 1.4, 0.3, C.slate, -8, 5.8, -3.4)
        p.box(3.4, 9, 1.4, down ? C.brick : C.leaf, 12, down ? 7 : 1, -4).post(
          down ? [5, 0.05] : [0.05, 5],
          6,
          down ? C.brick : C.leaf,
          12,
          s > 0 ? 10 : 1,
          -4,
        )
      },
    },
    'place-tower': {
      ground: C.concrete,
      draw(p) {
        p.box(15, 22, 9, C.denim, 0, 0, -4)
          .box(6, 1, 6, C.steel, 0, 22, -4)
          .box(5, 4, 0.4, C.iron, 0, 0, 0.8)
        p.tree(2.4, 4, C.spruce, -17, 0, -3).tree(2.4, 4, C.spruce, 17, 0, -3)
        for (let y = 0; y < 5; y++)
          for (const x of [-4.6, 0, 4.6]) p.box(3.4, 2, 0.3, GLASS, x, 5.4 + y * 3.2, 0.6)
      },
      moves: (add) => {
        for (const [x, y] of [
          [-4.6, 5.4],
          [4.6, 11.8],
          [0, 15],
        ] as const)
          add(
            (p) => p.box(3.4, 2, 0.4, C.lamplight, 0, 0, 0, { finish: 'glow' }),
            (part, t) => {
              part.position.set(x / 100, y / 100, 0.008)
              part.scale.setScalar(Math.max(0.001, t))
            },
          )
      },
    },
    'place-heart': {
      ground: C.plum,
      draw(p) {
        for (const s of [-1, 1]) {
          p.box(8, 1.6, 7, SKIN[2], s * 6, 3, -3, { turn: [0, 0, s * 0.35] }).box(
            3.4,
            4,
            5,
            C.denim,
            s * 12,
            0,
            -3,
          )
          for (const z of [-5.4, -3.8, -2.2, -0.6])
            p.box(4, 1.2, 1.3, SKIN[2], s * 2.4, 2.2, z, { turn: [0, 0, s * 0.1] })
        }
      },
      moves: (add) =>
        add(
          (p) =>
            p.ball(2.4, C.coral, -1.9, 5).ball(2.4, C.coral, 1.9, 5).post([4, 0.1], 5, C.coral, 0, -0.6),
          (part, t) => {
            part.position.set(0, 0.06 + t * 0.03, -0.03)
            part.scale.setScalar(1 + sin(t * PI * 3) * 0.12)
          },
        ),
    },
    'place-round-table': {
      ground: C.spruce,
      draw(p) {
        p.post(8, 1, C.oak, 0, 5, -2).post(1.4, 5, C.walnut, 0, 0, -2)
        for (let i = 0; i < 6; i++)
          p.person(
            [C.coral, C.denim, C.teal, C.plum, C.brass, C.slate][i]!,
            SKIN[i % SKIN.length]!,
            cos(i * 1.047 + 0.5) * 13,
            0,
            -2.4 + sin(i * 1.047 + 0.5) * 5.4,
            8.4,
          )
      },
      moves: (add) => {
        for (const s of [-1, 1])
          add(
            (p) => p.box(4, 0.3, 3, C.paper),
            (part, t) => {
              part.position.set((s * (9 - t * 6)) / 100, 0.062 + sin(t * PI) * 0.04, -0.02)
              part.scale.setScalar(Math.max(0.001, Math.min(1, t * 3)))
            },
          )
      },
    },
  },
})
