import { COLOR, SKIN } from '../look'
import { build, grow, type Pen } from './prop-models'

// Things and places from woods, water and ice.

const { PI, sin, cos } = Math
const C = COLOR
const FACING = { turn: [PI / 2, 0, 0] as const }
const ICE = 0xd6ebf2
const SNOW = 0xf4f8fa
const DARK_GREEN = 0x3c6b45

const fir = (p: Pen, x: number, z: number, h: number, wide: number, color = DARK_GREEN, layers = 4) => {
  p.post(0.35, h * 0.3, C.walnut, x, 0, z)
  for (let i = 0; i < layers; i++)
    p.post(
      [0.05, wide * (1 - i / (layers + 0.6))],
      (h * 0.95) / layers + 0.8,
      color,
      x,
      h * 0.12 + (i * h * 0.8) / layers,
      z,
    )
  return p
}
const tuft = (p: Pen, x: number, z: number, h: number, color: number) => {
  for (let i = 0; i < 5; i++)
    p.post([0.03, 0.22], h, color, x + cos(i * 1.3) * 0.5, 0, z + sin(i * 1.3) * 0.5, {
      turn: [sin(i * 1.3) * 0.3, 0, -cos(i * 1.3) * 0.3],
    })
}
const bareTree = (p: Pen, x: number, z: number, h: number, color = 0x6b5a4a) =>
  p
    .post([0.4, 0.8], h, color, x, 0, z)
    .rope(0.3, color, [x, h * 0.6, z], [x + 2.4, h * 0.95, z])
    .rope(0.3, color, [x, h * 0.75, z], [x - 2.2, h * 1.1, z])
const owl = (p: Pen, x: number, y: number, color: number) => {
  p.ball(1.3, color, x, y + 1.2).ball(1, color, x, y + 3)
  for (const s of [-1, 1])
    p.ball(0.34, C.brass, x + s * 0.4, y + 3.2, 0.85).post([0.02, 0.3], 0.8, color, x + s * 0.6, y + 3.7)
}
const water = (p: Pen, color: number) => p.box(54, 0.12, 6, color, 0, 0, -2)

const GLOW = { finish: 'glow' as const }

export default build<'nature'>({
  things: {
    // The scale goes from -20 to 40 degrees.
    'thing-thermometer': (p, { degrees = 20 }) =>
      p
        .post(0.35, 8, C.walnut)
        .box(2.4, 6.4, 0.5, C.paper, 0, 2, 0.5)
        .post(0.35, 1 + Math.min(1, Math.max(0, (degrees + 20) / 60)) * 4.4, C.coral, 0, 3, 0.8)
        .ball(0.7, C.coral, 0, 2.9, 0.9),
    'thing-drain': (p) =>
      p
        .box(6, 5, 5, C.leaf, -3.8)
        .post(1.4, 6, C.concrete, 0.4, -0.2, 0.4, { turn: [0, 0, PI / 2] })
        .rope(0.7, 0x7c6a48, [3, 2.8, 0.4], [4.4, 2.2, 0.4], [5, 0.3, 0.4])
        .box(5, 0.2, 4, 0x7c6a48, 5.2),
    'thing-vine': (p) => {
      p.post([0.8, 1.2], 8, C.walnut)
      const around = Array.from({ length: 13 }, (_, i): [number, number, number] => [
        cos(i) * 1.35,
        i * 0.66,
        sin(i) * 1.35,
      ])
      p.rope(0.35, C.leaf, ...around)
      for (const [x, y, z] of around) p.ball(0.7, 0x86a83f, x * 1.25, y, z * 1.25, { turn: [y, x, 0] })
    },
    'thing-willow': (p) => {
      p.post([0.35, 0.6], 6, C.walnut)
      for (let i = 0; i < 9; i++) {
        const [x, z] = [cos(i * 0.7), sin(i * 0.7)]
        p.rope(
          0.22,
          0x8fae55,
          [0, 6, 0],
          [x * 1.8, 7, z * 1.5],
          [x * 2.8, 4.6, z * 2.1],
          [x * 3, 1.8, z * 2.3],
        )
      }
      for (const x of [-6, -4.6, 4.8, 6.2]) tuft(p, x, 0.6, 2, C.leaf)
    },
    'thing-net': (p) => {
      for (const x of [-3, 3]) {
        tuft(p, x, 0, 3, C.leaf)
        for (let i = 0; i < 8; i++)
          p.post(0.1, 5, C.paper, x + cos(i * 0.785) * 1.7, 0, sin(i * 0.785) * 1.7)
        for (const y of [0.3, 1.8, 3.4, 5]) p.ring(1.7, 0.09, C.paper, x, y, 0, FACING)
      }
    },
    'thing-tower': (p) => {
      for (const x of [-1.8, 1.8]) for (const z of [-1.4, 1.4]) p.post(0.25, 8, C.oak, x, 0, z)
      p.box(5, 0.4, 4, C.oak, 0, 5.4).post([0.1, 3.6], 1.6, C.brick, 0, 8)
      for (let i = 0; i < 6; i++) p.box(1.3, 0.2, 0.3, C.pine, 3.4 - i * 0.14, 0.5 + i * 0.9, 0)
      for (const z of [-0.6, 0.6]) p.rope(0.12, C.pine, [3.6, 0, z], [2.5, 5.6, z])
    },
    'thing-lawn': (p) => {
      p.box(13, 0.7, 5.6, 0x6da04a)
      for (let i = 0; i < 40; i++)
        p.post([0.02, 0.16], 0.8, 0x7fb556, (i % 10) * 1.3 - 5.8, 0.7, Math.floor(i / 10) * 1.4 - 2.1)
    },
    'thing-moose': (p) => {
      p.box(14, 1.6, 6, SNOW)
        .box(5, 2.8, 2.2, 0x5f4632, 0, 3.4)
        .box(1.6, 2.2, 1.4, 0x5f4632, 3, 5.2, 0, { turn: [0, 0, -0.5] })
        .box(2.4, 1.1, 1.1, 0x6f5640, 4.2, 6)
      for (const x of [-1.8, 1.8]) for (const z of [-0.7, 0.7]) p.post(0.3, 2.2, 0x4a3626, x, 1.4, z)
      for (const s of [-1, 1])
        for (const lean of [-0.8, 0, 0.8])
          p.rope(0.25, C.sandstone, [3.4, 7, s * 0.5], [3.4, 7.6, s * 1.6], [3.4 + lean, 9, s * 2.4])
    },
    'thing-wolf': (p) => {
      p.box(5, 1.8, 1.6, C.concrete, 0, 2.4)
        .box(1.9, 1.4, 1.3, C.steel, 3.2, 2.2)
        .box(1.3, 0.6, 0.7, C.paper, 4.6, 2.2)
        .rope(0.4, C.concrete, [-2.4, 3.6, 0], [-4, 3.2, 0], [-5.2, 2.4, 0])
      for (const [x, lean] of [
        [-1.9, 0.5],
        [1.9, -0.5],
      ] as const)
        for (const z of [-0.5, 0.5])
          p.post(0.26, 2.8, C.concrete, x, 0, z, { turn: [0, 0, lean + z * 0.4] })
      for (const s of [-1, 1]) p.post([0.02, 0.35], 0.8, C.slate, 2.8, 3.5, s * 0.4)
    },
    'thing-fir': (p) => {
      p.post(0.35, 8, C.walnut)
        .post([0.05, 1.9], 3, DARK_GREEN, 0, 5.4)
        .post([0.4, 2.4], 1.8, DARK_GREEN, 0, 4)
      for (let i = 0; i < 4; i++)
        p.rope(0.4, DARK_GREEN, [0, 1.2 + i * 0.8, 0], [-3.2 + i * 0.2, 0.8 + i * 0.8, 0.3])
      for (let i = 0; i < 4; i++) p.rope(0.18, C.walnut, [0, 1.2 + i * 0.8, 0], [1.2, 1.4 + i * 0.8, 0.2])
    },
    'thing-owls': (p) => {
      for (const x of [-5, 5]) p.post(0.4, 3, C.walnut, x)
      p.post(0.45, 14, C.walnut, 0, -4, 0, { turn: [0, 0, PI / 2] })
      owl(p, -4, 3.4, 0x8a6a4a)
      owl(p, 4, 3.4, 0x6a6a6a)
    },
    'thing-weeds': (p) => {
      p.box(14, 1.2, 5.4, 0x4a3626)
      for (const x of [-3.6, 0, 3.6]) {
        p.post([0.55, 0.45], 0.9, C.coral, x, 1.1, 1.2)
        for (const s of [-1, 0, 1]) p.rope(0.1, 0x86a83f, [x, 1.9, 1.2], [x + s * 0.5, 2.9, 1.2])
      }
      for (let i = 0; i < 7; i++)
        p.rope(
          0.28,
          C.leaf,
          [i * 1.9 - 5.7, 1, -0.8],
          [i * 1.9 - 5.4, 4.4, -0.8],
          [i * 1.9 - 4.9, 6 + (i % 3) * 0.6, -0.5],
        )
    },
    'thing-pine-roots': (p) => {
      p.box(11, 2.6, 4, 0x5b4330).post(0.4, 4, C.walnut, 0, 2.4).post([0.05, 2.2], 3.6, DARK_GREEN, 0, 5)
      for (const x of [-3.6, -1.4, 1.4, 3.6])
        p.rope(0.28, C.oak, [0, 2.4, 2.1], [x * 0.5, 1.6, 2.1], [x, 0.7, 2.1])
      for (const x of [-4.6, -3, -0.6, 0.8, 2.6, 4.6])
        p.rope(0.1, SNOW, [x * 0.8, 1.3, 2.2], [x, 0.9, 2.2], [x * 1.05, 0.3, 2.2])
    },
    'thing-bee': (p) => {
      p.post(0.3, 3.6, C.leaf).post([1, 0.8], 0.6, C.walnut, 0, 3.6)
      for (let i = 0; i < 9; i++) p.ball(0.95, C.brass, cos(i * 0.7) * 1.9, 3.8, sin(i * 0.7) * 1.7)
      for (const [i, x] of [-1.5, -0.75, 0, 0.75].entries())
        p.post(0.95 - Math.abs(x + 0.4) * 0.2, 0.75, i % 2 ? C.iron : C.lamplight, x, 5, 0, {
          turn: [0, 0, PI / 2],
        })
      p.ball(0.7, C.iron, 1.6, 5.4)
      for (const s of [-1, 1]) p.box(0.9, 0.12, 2.2, C.paper, 0, 6.4, s * 1.4, { turn: [s * 0.4, 0, 0] })
    },
    'thing-fallen-trees': (p) => {
      p.box(13.6, 2, 5.6, C.leaf, 0, 0.4, 0, { turn: [0, 0, 0.12] })
      for (const z of [-1.8, 0, 1.8])
        p.post([0.4, 0.7], 8, C.walnut, 0.6, -0.8, z, { turn: [0, 0, PI / 2 + 0.12] }).ball(
          1.3,
          DARK_GREEN,
          -4.4,
          2.8,
          z,
        )
      for (const z of [-1.8, 0, 1.8]) p.post(0.7, 1, C.oak, 5.6, 2.8, z)
    },
    'thing-crust': (p) => {
      p.box(13, 1.6, 5.4, C.concrete)
      for (let i = 0; i < 12; i++)
        p.post(1 + (i % 3) * 0.3, 0.25, C.rubber, (i % 6) * 2 - 5, 1.6, i < 6 ? -1.3 : 1.2)
    },
    'thing-moss': (p) => {
      for (let i = 0; i < 8; i++)
        p.ball(1.5, C.slate, (i % 4) * 3 - 4.5, 0.6, i < 4 ? -1.3 : 1.3, { turn: [i, i * 2, 0] }).post(
          [0.4, 1.4],
          0.8,
          0x7d9a4e,
          (i % 4) * 3 - 4.5,
          1.6,
          i < 4 ? -1.3 : 1.3,
        )
    },
    'thing-alder': (p) => {
      for (let i = 0; i < 9; i++) {
        const [x, z] = [cos(i * 2.4) * (1 + i * 0.35), sin(i * 2.4) * (0.6 + i * 0.16)]
        p.rope(0.22, C.walnut, [x * 0.3, 0, z * 0.3], [x, 4 + (i % 3), z]).ball(
          1.2,
          0x6f9a45,
          x,
          4.4 + (i % 3),
          z,
        )
      }
    },
    'thing-spruce': (p) => fir(p, 0, 0, 8.6, 2.9, 0x2f5a44, 5),
    'thing-hemlock': (p) => {
      for (const x of [-4.4, 4.4]) p.post([0.8, 1], 9, C.walnut, x)
      fir(p, 0, 0.4, 5, 2.2, 0x4f7d57, 4).rope(0.15, 0x4f7d57, [0, 4.8, 0.4], [0.2, 6, 0.4], [1, 6, 0.4])
    },
    'thing-sailboat': (p) => {
      p.box(8, 1.4, 2.8, C.coral, 0, 0.2)
        .post([0.05, 1.4], 2.4, C.coral, 5, -0.2, 0, { turn: [0, 0, -PI / 2] })
        .box(7, 0.3, 2.2, C.oak, 0, 1.5)
        .post(0.2, 7.6, C.walnut, 0.6, 1.4)
      for (let i = 0; i < 6; i++) p.box(4 - i * 0.62, 1.05, 0.2, C.paper, -1.5 + i * 0.31, 2.4 + i * 1.05)
    },
    'thing-fish': (p) => {
      p.ball(1, 0x7f9a6a, 0, 2.6)
      for (let i = 0; i < 9; i++)
        p.ball(
          [0.9, 1.3, 1.6, 1.7, 1.7, 1.5, 1.2, 0.8, 0.5][i]!,
          i % 2 ? 0x7f9a6a : 0x8faa78,
          i * 1.05 - 5,
          2.6,
        )
      p.box(2.4, 3.4, 0.4, 0x5f7a50, 4.6, 0.9, 0, { turn: [0, 0, 0.78] })
        .box(3, 1.4, 0.3, 0x5f7a50, -0.6, 3.9, 0, { turn: [0, 0, 0.2] })
        .ball(0.35, C.iron, -4.8, 3, 1)
        .post(0.3, 1.6, C.steel, -2, -0.2, 0)
        .post(0.3, 1.6, C.steel, 1.6, -0.2, 0)
    },
  },
  places: {
    'place-ice-cave': {
      ground: SNOW,
      draw: (p) =>
        p
          .box(18, 12, 6, 0x8cc6e3, -16, 0, -4)
          .box(18, 14, 6, 0x79b8da, 16, 0, -4)
          .box(18, 5, 6, 0x9ed0e8, 0, 9, -4)
          .box(15, 9, 1, C.slate, 0, 0, -6)
          .post([0.05, 0.8], 3.4, SNOW, -4, 6, -1.4, { turn: [PI, 0, 0] })
          .post([0.05, 0.7], 2.4, SNOW, 1, 7, -1.4, { turn: [PI, 0, 0] }),
      moves: grow((p) => p.ball(1.6, C.lamplight, 0, 0, 0, { finish: 'glow' }), [-2, 3, -3]),
    },
    'place-ice-hut': {
      ground: SNOW,
      draw: (p) =>
        p
          .box(16, 7, 8, C.brick, 0, 0.6, -2)
          .box(18, 0.8, 6, SNOW, 0, 8.6, -4.2, { turn: [-0.6, 0, 0] })
          .box(18, 0.8, 6, SNOW, 0, 8.6, 0.2, { turn: [0.6, 0, 0] })
          .box(3, 5, 0.4, C.walnut, -3, 0.6, 2.1)
          .box(3.4, 2.4, 0.4, C.lamplight, 4, 3, 2.1),
      moves: grow((p) => p.post(0.2, 9, C.steel).box(5, 2.6, 0.3, C.coral, 2.6, 6.2), [13, 0, -2]),
    },
    'place-hurt-woods': {
      ground: 0x8a7a5a,
      draw(p) {
        water(p, C.sky)
        for (const [x, z, h] of [
          [-22, -6.6, 11],
          [-12, -7, 8],
          [2, -6.8, 12],
          [13, -7, 9],
          [23, -6.6, 11],
        ] as const)
          bareTree(p, x, z, h)
      },
      moves: grow(
        (p) => p.ball(3, C.leaf).ball(2, 0x6f9a45, 1.6, -1.6, 1),
        [-22, 11, -6.6],
        [-12, 8, -7],
        [2, 12, -6.8],
        [13, 9, -7],
        [23, 11, -6.6],
      ),
    },
    'place-new-woods': {
      ground: 0x5b4330,
      draw(p) {
        water(p, C.sky)
        for (const x of [-22, -14, -6, 2, 10, 18])
          p.post(0.25, 5, C.pine, x, 0, -6.4).box(1.4, 0.8, 0.2, C.coral, x + 0.7, 4, -6.4)
      },
      moves: grow((p) => fir(p, 0, 0, 8, 2.6), [-19, 0, -5.6], [-8, 0, -5.6], [6, 0, -5.6], [21, 0, -5.6]),
    },
    'place-crate': {
      ground: C.leaf,
      draw(p) {
        p.box(24, 0.6, 9, C.pine, 0, 0, -2)
        for (const y of [0.8, 3.6, 6.4]) {
          p.box(24, 2.2, 0.6, C.pine, 0, y, -6.2).box(24, 2.2, 0.6, C.pine, 0, y, 2.2)
          for (const x of [-12, 12]) p.box(0.6, 2.2, 8.4, C.oak, x, y, -2)
        }
      },
      moves: (add) =>
        add(
          (p) => p.box(25, 0.8, 9.6, C.oak),
          (part, t) => {
            part.position.set(0, 0.04 + t * 0.05, -0.075 + t * 0.055)
            part.rotation.x = (1 - t) * -1.4
          },
        ),
    },
    'place-den': {
      ground: 0x8a7a5a,
      draw(p) {
        for (const [x, y, r] of [
          [-9, 4, 5],
          [9, 4, 5],
          [0, 7, 5],
          [-15, 2.8, 3.4],
          [15, 2.8, 3.4],
        ] as const)
          p.ball(r, C.concrete, x, y, -4, { turn: [x, y, 0] })
        p.ball(3.4, C.rubber, 0, 2.6, -2)
        for (const [x, turn] of [
          [5, 0.4],
          [-6, -0.7],
        ] as const)
          p.post(0.35, 4, C.paper, x, -1.4, 3, { turn: [0, turn, PI / 2] })
      },
      moves: grow(
        (p) =>
          p
            .ball(0.5, C.lamplight, -1, 0, 0, { finish: 'glow' })
            .ball(0.5, C.lamplight, 1, 0, 0, { finish: 'glow' }),
        [0, 3.6, 1.2],
      ),
    },
    'place-tug': {
      ground: C.sandstone,
      draw: (p) =>
        p
          .post(0.8, 9, C.walnut, -24)
          .post(0.8, 9, C.walnut, 24)
          .rope(0.8, C.pine, [-24, 5.4, 0], [0, 4.6, 0], [24, 5.4, 0])
          .person(C.coral, SKIN[1], -9, 0, 1, 11)
          .person(C.denim, SKIN[3], 9, 0, 1, 11)
          .box(0.8, 2.6, 0.4, C.paper, 0, 2.8),
      moves: (add) =>
        add(
          (p) => p.box(0.8, 2.6, 0.4, C.coral, 0, 2.8, 0.6),
          (part, t) => void (part.position.x = Math.sin(t * PI * 3) * 0.05),
        ),
    },
    'place-arch': {
      ground: C.leaf,
      draw: (p) =>
        p
          .box(4.4, 14, 5, C.sandstone, -3.6, 0, -2, { turn: [0, 0, -0.45] })
          .box(4.4, 14, 5, C.concrete, 3.6, 0, -2, { turn: [0, 0, 0.45] }),
      moves: grow(
        (p) => p.post(0.15, 2.4, C.leaf).ball(0.8, C.lamplight, 0, 2.8),
        [-14, 0, 0],
        [-9, 0, 2],
        [9, 0, 2],
        [14, 0, 0],
      ),
    },
    'place-burnt': {
      ground: 0x2e2a28,
      draw(p) {
        for (const [x, z, h] of [
          [-15, -4, 7],
          [-2, -6, 11],
          [13, -3, 5],
        ] as const)
          p.post([0.9, 1.7], h, 0x1b1817, x, 0, z).post([0.2, 0.5], 4, 0x1b1817, x, h * 0.6, z, {
            turn: [0, 0, -0.9],
          })
        p.rope(0.4, C.concrete, [13, 5, -3], [14, 8, -3], [12.6, 11, -3], [13.8, 14, -3])
        for (let i = 0; i < 9; i++) p.ball(0.7, 0x4a4340, i * 5 - 20, 0.2, 2 + (i % 3), { turn: [i, 0, i] })
      },
      moves: grow((p) => tuft(p, 0, 0, 3.4, 0x6f9a45), [-20, 0, 0], [-9, 0, 1], [4, 0, 0], [19, 0, 1]),
    },
    'place-valley': {
      ground: 0x8d8570,
      draw(p, { far = 1 }) {
        const size = [1, 0.62, 0.34][Math.round(far) - 1] ?? 1
        for (const s of [-1, 1]) p.post([0.4, 9], 15, C.slate, s * 20, 0, -3)
        p.box(26 * size, 12 * size, 4, ICE, 0, 0, -5.6).box(22 * size, 3 * size, 5, 0xb5d8e6, 0, 0, -4)
        for (let i = 0; i < 6; i++) p.ball(0.9, C.concrete, i * 4 - 10, 0.4, 3.4, { turn: [i, 0, i] })
      },
      moves: grow((p) => tuft(p, 0, 0, 3.4, 0x6f9a45), [-9, 0, 3], [-3, 0, 2], [4, 0, 3], [10, 0, 2]),
    },
    'place-dock': {
      ground: 0x6fa6b5,
      draw(p, { people = 1 }) {
        for (let i = 0; i < 12; i++) p.box(3, 0.6, 9, i % 2 ? C.oak : C.pine, i * 3.1 - 17, 2.4, -3)
        for (const x of [-17, 0, 17]) for (const z of [-6.6, 0.8]) p.post(0.7, 4.4, C.walnut, x, 0, z)
        const colors = [C.coral, C.denim, C.teal, C.plum]
        for (let i = 0; i < Math.min(4, people); i++)
          p.person(colors[i]!, SKIN[i + 1]!, i * 5 - 6, 3, -3, i > 1 ? 7 : 10)
      },
      moves: (add) =>
        add(
          (p) =>
            p
              .box(6, 1.4, 2.8, C.coral, 0, 0.2)
              .post(0.2, 7, C.walnut, 0, 1.4)
              .post([0.05, 1.8], 5, C.paper, 0, 2.6),
          (part, t) => part.position.set(0.24 - t * 0.02, 0, 0.1 - t * 0.1),
        ),
    },
    'place-buoy': {
      ground: 0x6fa6b5,
      draw(p) {
        p.post([1.6, 4], 4, C.coral, 0, 0, -2)
          .post([0.9, 1.6], 4, C.paper, 0, 4, -2)
          .post(0.5, 3, C.coral, 0, 8, -2)
          .ball(1, C.lamplight, 0, 11.6, -2)
        for (const [x, z] of [
          [-16, -5],
          [-9, 2],
          [14, -3],
          [20, 3],
        ] as const)
          p.box(5, 0.2, 0.6, C.paper, x, 0, z)
      },
      moves: (add) =>
        add(
          (p) => p.ball(1.6, C.lamplight, 0, 0, 0, { finish: 'glow' }),
          (part, t) => {
            part.position.set(0, 0.112, -0.03)
            part.scale.setScalar(Math.max(0.001, t))
          },
        ),
    },
    'place-lighthouse': {
      ground: 0x6fa6b5,
      draw(p) {
        p.post([4, 8], 3.4, C.concrete, 8, 0, -1).post([2, 4], 2.4, C.concrete, 16, 0, 0)
        for (let i = 0; i < 4; i++)
          p.post([2.9 - i * 0.4, 3.3 - i * 0.4], 3.2, i % 2 ? C.paper : C.coral, 8, 3 + i * 3.2, -3)
        p.post(1.3, 2, C.daylight, 8, 15.8, -3).post([0.1, 1.9], 1.4, C.coral, 8, 17.8, -3)
      },
      moves: (add) =>
        add(
          (p) => p.post([0.6, 3.4], 26, C.lamplight, 0, -26, 0, GLOW),
          (part, t) => {
            part.position.set(0.08, 0.168, -0.03)
            part.rotation.z = -1.45 - (1 - t) * 0.5
            part.scale.set(1, Math.max(0.001, t), 1)
          },
        ),
    },
    'place-reef': {
      ground: 0x5c93a3,
      draw(p) {
        for (const [x, r] of [
          [-14, 3],
          [-7, 4.6],
          [1, 3.4],
          [9, 5],
          [16, 2.8],
        ] as const)
          p.post([0.3, r], r * 1.9, C.slate, x, -0.4, -3, { turn: [0.1, x, x * 0.01] }).box(
            r * 2.2,
            0.15,
            0.7,
            C.paper,
            x,
            0,
            0.6,
          )
      },
      moves: (add) =>
        add(
          (p) => p.box(7, 2, 3, C.coral).post(0.25, 7, C.walnut, 0, 2).box(3.4, 4, 0.2, C.paper, 1.9, 4),
          (part, t) => {
            part.position.set(-0.02 + (1 - t) * 0.2, 0.004, 0.01)
            part.rotation.z = t * 0.5
          },
        ),
    },
    'place-pail': {
      ground: C.leaf,
      draw(p, { size = 1 }) {
        const s = size > 1 ? 1.5 : 1
        p.post([4.4 * s, 3.4 * s], 6 * s, C.steel, 0, 0, -2)
          .post(4 * s, 0.2, 0x6fa6b5, 0, 6 * s - 0.1, -2)
          .rope(
            0.25,
            C.iron,
            [-4.3 * s, 5.6 * s, -2],
            [-3 * s, 9 * s, -2],
            [0, 10 * s, -2],
            [3 * s, 9 * s, -2],
            [4.3 * s, 5.6 * s, -2],
          )
      },
      moves: (add, { size = 1 }) =>
        add(
          (p) =>
            p
              .ball(1, 0x7f9a6a, -1.6)
              .ball(1.3, 0x7f9a6a)
              .ball(0.8, 0x8faa78, 1.6)
              .box(1.6, 2.2, 0.3, 0x5f7a50, 2.6, -1.1),
          (part, t) => {
            const s = size > 1 ? 1.5 : 1
            part.position.set(0.13 - t * 0.13, 0.02 + sin(t * PI * 0.9) * 0.13 * s, -0.02)
            part.rotation.z = t * 2.4
          },
        ),
    },
  },
})
