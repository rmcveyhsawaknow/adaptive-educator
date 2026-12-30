import { COLOR, SKIN } from '../look'
import { build, grow, type Pen } from './prop-models'

// Things and places from a park and a town.

const { PI, sin, cos } = Math
const C = COLOR
const TREE = 0x47703a

const fence = (p: Pen, from: number, to: number, z: number, color: number) => {
  for (let x = from; x <= to; x += 2.4) p.box(1, 4.6, 0.5, color, x, 0, z)
  for (const y of [1.2, 3.2]) p.box(to - from, 0.5, 0.4, color, (from + to) / 2, y, z - 0.3)
}
const pillars = (p: Pen) => {
  for (const s of [-1, 1]) p.box(3, 12, 3, C.brick, s * 9, 0, -3).box(4, 1, 4, C.paper, s * 9, 12, -3)
  for (const s of [-1, 1]) for (let x = 12; x <= 26; x += 2) p.post(0.35, 9, C.iron, s * x, 0, -3)
}
const bars = (p: Pen, x: number, z: number, turn: number) => {
  for (let i = 0; i < 4; i++)
    p.post(0.35, 10, C.iron, x + cos(turn) * (i * 2 + 0.6), 0, z + sin(turn) * (i * 2 + 0.6))
  for (const y of [2, 8]) p.rope(0.3, C.iron, [x, y, z], [x + cos(turn) * 7.4, y, z + sin(turn) * 7.4])
}

const FACING = { turn: [PI / 2, 0, 0] as const }
const GLOW = { finish: 'glow' as const }

export default build<'town'>({
  things: {
    'thing-swing': (p) => {
      for (const x of [-5.4, 5.4]) for (const z of [-2.6, 2.6]) p.rope(0.3, C.denim, [x, 8, 0], [x, 0, z])
      p.rope(0.35, C.denim, [-5.4, 8, 0], [5.4, 8, 0])
      for (const x of [-2.4, 2.4]) {
        for (const s of [-0.8, 0.8]) p.post(0.1, 5.8, C.steel, x + s, 2.2)
        p.box(2.2, 0.4, 1.2, C.coral, x, 2)
      }
    },
    'thing-pond': (p) => {
      p.box(14, 0.3, 6.2, C.leaf).post(2.8, 0.5, 0x6fa6b5, 0, 0.1)
      for (let i = 0; i < 12; i++) p.ball(0.7, C.concrete, cos(i * 0.524) * 3, 0.5, sin(i * 0.524) * 2.8)
      for (const [x, z] of [
        [-0.9, 0.6],
        [1, -0.4],
      ] as const)
        p.ball(0.7, C.paper, x, 0.9, z)
          .ball(0.4, C.paper, x + 0.6, 1.7, z)
          .ball(0.2, C.brass, x + 1, 1.7, z)
      for (const x of [-5.4, 5.4]) p.tree(1.5, 3.4, TREE, x, 0.3, -0.6)
    },
    'thing-garden': (p) => {
      p.box(13, 0.5, 6, 0x5b4330)
      const colors = [C.coral, C.lamplight, C.plum]
      for (let i = 0; i < 18; i++) {
        const [x, z] = [(i % 6) * 2.1 - 5.2, Math.floor(i / 6) * 1.9 - 1.9]
        p.post(0.15, 1.8, C.leaf, x, 0.5, z).ball(0.7, colors[Math.floor(i / 6)]!, x, 2.5, z)
      }
    },
    'thing-bus': (p) => {
      p.box(13, 5, 3.6, C.brass, 0, 1)
      for (let i = 0; i < 5; i++) p.box(1.9, 1.7, 0.2, C.daylight, i * 2.4 - 5.4, 3.4, 1.8)
      for (const x of [-4, 4]) for (const z of [-1.6, 1.6]) p.post(1.1, 0.7, C.rubber, x, 0.75, z, FACING)
    },
    'thing-street-sign': (p) =>
      p
        .post(0.35, 9, C.steel)
        .box(9, 2, 0.4, C.leaf, 0, 6.6, 0.4)
        .box(6.4, 0.5, 0.1, C.paper, 0, 7.35, 0.62),
    'thing-building': (p) => {
      p.box(7, 8, 4, C.brick).box(7.6, 0.6, 4.6, C.concrete, 0, 8).box(1.6, 2.4, 0.3, C.walnut, 0, 0, 2)
      for (let i = 0; i < 6; i++)
        p.box(1.2, 1.2, 0.2, C.lamplight, (i % 3) * 2.1 - 2.1, 3.4 + Math.floor(i / 3) * 2.2, 2)
    },
    'thing-rider': (p) =>
      p
        .person(C.denim, SKIN[2], 0, 0.4, 0, 8)
        .box(5, 0.5, 4, C.concrete)
        .box(1.8, 1.8, 1, C.walnut, 1.7, 1.8),
    'thing-hands': (p) => {
      for (const s of [-1, 1]) {
        p.box(6, 7, 0.5, C.iron, s * 3.6, 0, 0, { turn: [-0.2, 0, 0] })
          .box(5.4, 6.4, 0.3, C.paper, s * 3.6, 0.3, 0.3, { turn: [-0.2, 0, 0] })
          .box(1.9, 2.2, 0.4, SKIN[s + 2]!, s * 3.6, 1.2, 0.5, { turn: [-0.2, 0, 0] })
        for (let i = 0; i < 4; i++)
          p.box(0.36, 2, 0.4, SKIN[s + 2]!, s * 3.6 - 0.75 + i * 0.5, 3.3, 0, { turn: [-0.2, 0, 0] })
      }
    },
    'thing-paper-birds': (p) => {
      p.box(13, 0.4, 0.5, C.walnut, 0, 8.4)
      for (const [i, y] of [4.8, 2.6, 5.4, 3.4].entries()) {
        const x = i * 3.6 - 5.4
        p.post(0.06, 8.5 - y, C.iron, x, y)
          .post([0.02, 0.7], 2.4, i % 2 ? C.sky : C.paper, x, y - 0.6, 0, { turn: [0, 0, -1.2] })
          .box(2.6, 0.12, 1.2, i % 2 ? C.sky : C.paper, x - 0.3, y + 0.5, 0.7, { turn: [0.6, 0, 0.2] })
          .box(2.6, 0.12, 1.2, i % 2 ? C.sky : C.paper, x - 0.3, y + 0.5, -0.7, { turn: [-0.6, 0, 0.2] })
      }
      for (const x of [-6.2, 6.2]) p.post(0.3, 8.6, C.walnut, x)
    },
    'thing-speaker': (p) =>
      p
        .box(5, 8, 4, C.walnut)
        .post(1.6, 0.4, C.iron, 0, 2.4, 2, FACING)
        .post(0.8, 0.5, C.steel, 0, 2.4, 2.1, FACING)
        .post(0.9, 0.4, C.iron, 0, 5.8, 2, FACING),
    'thing-picture': (p) =>
      p
        .box(8.4, 8, 0.6, C.walnut, 0, 0, 0, { turn: [-0.2, 0, 0] })
        .box(7.2, 6.8, 0.3, C.daylight, 0, 0.6, 0.35, { turn: [-0.2, 0, 0] })
        .ball(1, C.coral, -0.3, 3.4, 0.6)
        .ball(0.6, C.coral, 0.9, 4.3, 0.4)
        .post([0.05, 0.4], 1, C.brass, 1.6, 4, 0.5, { turn: [0, 0, -PI / 2] })
        .box(2.4, 0.9, 0.3, C.plum, -1.6, 3, 0.8, { turn: [0, 0, 0.3] }),
  },
  places: {
    'place-playground': {
      ground: C.leaf,
      draw(p) {
        for (const x of [-18, -13, -8]) for (const z of [-6, -1]) p.post(0.4, 10, C.brass, x, 0, z)
        for (const y of [3, 6.4, 9.8]) {
          for (const z of [-6, -1]) p.box(10.6, 0.6, 0.6, C.coral, -13, y, z)
          for (const x of [-18, -13, -8]) p.box(0.6, 0.6, 5, C.teal, x, y, -3.5)
        }
        p.post(5, 1, C.sandstone, 12, 0, -2)
          .person(C.denim, SKIN[2], 11, 1, -3, 6)
          .person(C.plum, SKIN[0], 14, 1, -1, 5.4)
          .person(C.teal, SKIN[4], 2.6, 0, -1, 6.4)
      },
      moves: (add) =>
        add(
          (p) => p.person(C.coral, SKIN[1], 0, 0, 0, 6),
          (part, t) => part.position.set(-0.13, t * 0.1, -0.008 - t * 0.025),
        ),
    },
    'place-meadow': {
      ground: 0x6da04a,
      draw(p) {
        p.box(54, 0.12, 3, C.sandstone, 0, 0, 0).tree(4, 8, TREE, -19, 0, -4).tree(2.6, 5, TREE, 21, 0, -5)
        for (let i = 0; i < 14; i++)
          p.ball(0.4, i % 2 ? C.paper : C.lamplight, ((i * 7.3) % 40) - 16, 0.4, -7 + (i % 4))
      },
      moves: grow(
        (p) => p.post(0.15, 2.2, C.leaf).ball(0.9, C.lamplight, 0, 2.6),
        [-12, 0, -4],
        [-5, 0, -5],
        [3, 0, -4],
        [11, 0, -5],
      ),
    },
    'place-fence': {
      ground: C.leaf,
      draw(p) {
        fence(p, -24, 24, 3.4, C.paper)
        p.box(14, 0.7, 3, C.oak, 0, 3, -3).box(14, 3, 0.6, C.oak, 0, 4.4, -4.6)
        for (const x of [-6, 6]) p.box(0.7, 3, 3, C.iron, x, 0, -3)
        p.tree(3.4, 7, TREE, 17, 0, -4)
      },
      moves: grow((p) => p.person(C.plum, SKIN[2], 0, 0, 0, 8), [12, 0, -5]),
    },
    'place-field': {
      ground: 0x6da04a,
      draw(p) {
        p.post(0.4, 8, C.paper, 8, 0, -6)
          .post(0.4, 8, C.paper, 22, 0, -6)
          .box(14.6, 0.6, 0.6, C.paper, 15, 7.8, -6)
      },
      moves: (add) =>
        add(
          (p) => p.ball(1.8, C.coral),
          (part, t) => part.position.set(-0.08 + t * 0.23, 0.018 + Math.sin(t * PI) * 0.06, -t * 0.065),
        ),
    },
    'place-open-gate': {
      ground: C.leaf,
      draw(p) {
        pillars(p)
        p.box(12, 0.1, 13, C.sandstone, 0, 0, -1)
        bars(p, -7.4, -3, 1.25)
        bars(p, 7.4, -3, PI - 1.25)
        for (const [i, x] of [-3.6, -1, 1.6, 4].entries())
          p.person(
            [C.coral, C.denim, C.teal, C.plum][i]!,
            SKIN[i + 1]!,
            x,
            0,
            -4 + (i % 2) * 3,
            [9, 6, 10, 8][i],
          )
      },
      moves: (add) =>
        add(
          (p) => p.person(C.paper, SKIN[0], 0, 0, 0, 9),
          (part, t) => part.position.set(0.1 - t * 0.09, 0, 0.05 - t * 0.02),
        ),
    },
    'place-shut-gate': {
      ground: C.leaf,
      draw(p) {
        pillars(p)
        p.box(12, 0.1, 13, C.sandstone, 0, 0, -1)
        bars(p, -7.4, -3, 0)
        bars(p, 7.4, -3, PI)
        p.box(2, 2, 1, C.brass, 0, 5, -2.4)
          .person(C.denim, SKIN[2], -3, 0, 2.6, 7)
          .person(C.plum, SKIN[0], 2.4, 0, 2.6, 9)
      },
    },
    'place-notice': {
      ground: C.leaf,
      draw(p) {
        for (const x of [-13, 13]) p.box(1.4, 15, 1.4, C.walnut, x, 0, -5)
        p.box(25, 11, 0.8, C.pine, 0, 3, -4, { turn: [-0.35, 0, 0] }).box(30, 0.8, 3, C.brick, 0, 15, -6.4)
        for (const x of [-7, 0, 7]) p.box(5, 6, 0.3, C.paper, x, 5.4, -3.5, { turn: [-0.35, 0, 0] })
      },
    },
    'place-measure': {
      ground: C.pine,
      draw: (p) =>
        p
          .box(44, 0.3, 3, C.brass, 0, 0, 1)
          .post(3.4, 3, C.coral, -21, 0, -3)
          .rope(0.35, C.iron, [6, 8, -4], [2, 0, -1])
          .rope(0.35, C.iron, [6, 8, -4], [10, 0, -1])
          .rope(0.35, C.iron, [6, 8, -4], [6, 0, -8])
          .box(6, 4, 3, C.iron, 6, 8, -4)
          .post(1.4, 2, C.slate, 6, 9, -2, FACING),
      moves: (add) =>
        add(
          (p) => p.box(4, 2.6, 0.4, C.lamplight, 0, 0, 0, GLOW),
          (part, t) => {
            part.position.set(0.06, 0.124, -0.04)
            part.scale.setScalar(Math.max(0.001, sin(t * PI) + t * 0.3))
          },
        ),
    },
    'place-armchair': {
      ground: C.plum,
      draw: (p) =>
        p
          .box(12, 4, 9, C.teal, 0, 0, -3)
          .box(12, 11, 2.6, C.teal, 0, 0, -7)
          .box(2.6, 6.6, 9, C.teal, -6.6, 0, -3)
          .box(2.6, 6.6, 9, C.teal, 6.6, 0, -3)
          .person(C.lamplight, SKIN[1], 0, 3, -3.4, 10),
      moves: grow(
        (p) => p.ball(2.6, C.paper).ball(2, C.paper, 2.4, 0.6).ball(1.8, C.paper, -2.2, 0.3),
        [5, 17, -4],
      ),
    },
    'place-round-table': {
      ground: C.pine,
      draw(p) {
        p.post(6.4, 0.9, C.oak, 0, 5, -2).post(1.2, 5, C.walnut, 0, 0, -2)
        for (const [i, a] of [0.3, 1.2, 1.95, 2.85].entries())
          p.person([C.coral, C.denim, C.leaf, C.plum][i]!, SKIN[i]!, cos(a) * 11, 0, -3 - sin(a) * 4, 11)
      },
      moves: grow((p) => p.person(C.brass, SKIN[4], 0, 0, 0, 11), [-17, 0, 0]),
    },
    'place-easel': {
      ground: C.pine,
      draw: (p) =>
        p
          .rope(0.5, C.walnut, [-6, 0, 0], [0, 17, -5])
          .rope(0.5, C.walnut, [6, 0, 0], [0, 17, -5])
          .rope(0.5, C.walnut, [0, 0, -8], [0, 17, -5])
          .box(18, 11, 0.7, C.paper, 0, 4, -2, { turn: [-0.28, 0, 0] })
          .box(16, 0.8, 1.6, C.walnut, 0, 3.4, -1),
      moves: grow(
        (p) => p.ball(1.8, C.lamplight).ball(1.2, C.coral, -5, 1).ball(1.2, C.teal, 5, 1),
        [0, 8, -2.4],
      ),
    },
    'place-wall': {
      ground: C.oak,
      draw(p) {
        p.box(54, 15, 1, C.plaster, 0, 0, -7)
        for (const [x, w, color] of [
          [-17, 9, C.sky],
          [17, 9, C.mint],
        ] as const)
          p.box(w + 1.4, 8.4, 0.5, C.walnut, x, 4, -6.4).box(w, 7, 0.3, color, x, 4.7, -6)
      },
      moves: grow(
        (p) => p.box(13, 8.4, 0.5, C.walnut).box(11.6, 7, 0.3, C.cream, 0, 0.7, 0.4),
        [0, 4, -6.2],
      ),
    },
    'place-telephone': {
      ground: C.pine,
      draw: (p) =>
        p
          .box(9, 2.4, 7, C.coral, 0, 0, -3)
          .box(6, 1.6, 4, C.coral, 0, 2.4, -3.6)
          .post(1.8, 0.4, C.paper, 0, 3.6, -1.4, { turn: [0.5, 0, 0] })
          .rope(0.25, C.iron, [-5, 1, -3], [-9, 0.4, -1], [-7, 0.4, 2], [-12, 0.4, 3]),
      moves: (add) =>
        add(
          (p) =>
            p
              .box(11, 1.4, 1.6, C.brick, 0, 0.6)
              .box(2.4, 1.6, 2, C.brick, -4.6)
              .box(2.4, 1.6, 2, C.brick, 4.6),
          (part, t) => {
            part.position.set(0, 0.044 + t * 0.05, -0.036)
            part.rotation.z = t * 0.4
          },
        ),
    },
    'place-tool-wall': {
      ground: C.concrete,
      draw(p) {
        p.box(50, 14, 0.8, C.pine, 0, 0, -7)
        for (const [x, h] of [
          [-19, 7],
          [-11, 5],
          [2, 6],
        ] as const)
          p.box(1.4, h, 0.8, C.coral, x, 3, -6).box(0.8, 4, 0.5, C.steel, x, 3 + h, -6)
        p.box(6, 1.6, 1.2, C.steel, -11, 9.6, -6)
        for (let i = 0; i < 4; i++) p.ring(1.4 - i * 0.2, 0.3, C.steel, 9 + i * 3, 10 - i * 0.2, -6)
      },
      moves: grow((p) => p.box(1.4, 6, 0.8, C.teal).ring(1.5, 0.45, C.steel, 0, 7.4), [20, 1.6, -5.8]),
    },
    'place-plaza': {
      ground: C.sandstone,
      draw(p) {
        p.post(7, 1.4, C.concrete, 0, 0, -1)
          .post(6, 0.3, 0x6fa6b5, 0, 1.3, -1)
          .post([0.8, 1.4], 5, C.concrete, 0, 1, -1)
        for (const x of [-21, 21]) p.box(8, 9, 5, C.brick, x, 0, -5).box(8.6, 0.8, 5.6, C.paper, x, 9, -5)
        for (const x of [-13, 13]) p.tree(2, 4.4, TREE, x, 0, -5)
      },
      moves: grow(
        (p) => {
          for (let i = 0; i < 6; i++)
            p.rope(
              0.3,
              C.daylight,
              [0, 0, 0],
              [cos(i * 1.05) * 1.6, 3, sin(i * 1.05) * 1.6],
              [cos(i * 1.05) * 4, -4, sin(i * 1.05) * 4],
            )
        },
        [0, 6, -1],
      ),
    },
    'place-beds': {
      ground: C.leaf,
      draw(p) {
        for (const x of [-15, 0, 15])
          p.box(12, 1.6, 6, C.oak, x, 0, -3).box(11, 0.4, 5, 0x5b4330, x, 1.4, -3)
        for (const x of [-24, 24]) p.post(0.4, 6, C.walnut, x, 0, 2)
        p.rope(0.15, C.paper, [-24, 4, 2], [24, 4, 2])
      },
      moves: grow(
        (p) => {
          for (const x of [-3, 0, 3]) p.post(0.2, 3, C.leaf, x).ball(1, C.coral, x, 3.6)
        },
        [-15, 1.6, -3],
        [0, 1.6, -3],
        [15, 1.6, -3],
      ),
    },
    'place-bus-stop': {
      ground: C.concrete,
      draw: (p) => {
        p.box(24, 0.8, 7, C.teal, 4, 12, -4)
          .box(22, 11, 0.4, C.daylight, 4, 1, -7)
          .box(14, 0.8, 3, C.oak, 4, 3.4, -5)
          .post(0.4, 13, C.steel, -18, 0, -2)
          .post(2.6, 0.4, C.brass, -18, 12, -2, FACING)
        for (const x of [-7, 15]) p.post(0.4, 12, C.steel, x, 0, -1.4)
      },
      moves: grow((p) => p.person(C.plum, SKIN[3], 0, 0, 0, 10), [-12, 0, -3]),
    },
    'place-press': {
      ground: C.concrete,
      draw(p) {
        for (const x of [-15, 0]) for (const y of [4, 9]) p.post(2.4, 9, C.steel, x, y - 4.5, -3, FACING)
        for (const x of [-15, 0]) p.box(3, 13, 1, C.slate, x, 0, -8)
        p.rope(0.2, C.paper, [-24, 9, 0], [-15, 6.5, 0], [0, 6.5, 0], [12, 2.6, 0]).box(
          11,
          2,
          8,
          C.paper,
          17,
          0,
          -3,
        )
      },
      moves: (add) =>
        add(
          (p) => p.box(11, 0.6, 8, C.cream).box(7, 0.2, 1.4, C.iron, 0, 0.6, -2),
          (part, t) => part.position.set(0.08 + t * 0.09, 0.05 - t * 0.03, -0.03),
        ),
    },
  },
})
