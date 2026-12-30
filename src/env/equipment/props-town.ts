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
  },
})
