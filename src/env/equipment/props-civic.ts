import { COLOR, SKIN } from '../look'
import { build, grow } from './prop-models'

// Things and places from town meetings, votes, studies and the economy.

const { PI, cos, sin } = Math
const C = COLOR
const FACING = { turn: [PI / 2, 0, 0] as const }
const WATER = 0x5b93ad
const GRAY_HAIR = 0xc9c9c4

export default build<'civic'>({
  things: {
    'thing-councillor': (p) => {
      p.box(10, 8.6, 0.8, C.sandstone, 0, 0, -2).box(5, 7.6, 0.6, C.walnut, 0, 0, -1.5)
      for (const x of [-4, 4]) p.post(0.6, 8, C.paper, x, 0, -1)
      p.person(C.slate, SKIN[3], 0, 0, 0.8, 6.8).box(1.8, 2.2, 0.4, C.brick, 1.2, 2.4, 1.8)
    },
    'thing-old-woman': (p) => {
      p.box(10, 0.6, 2.6, C.oak, 0, 2, -1).box(10, 2.4, 0.5, C.oak, 0, 3.4, -2.2)
      for (const x of [-4, 4]) p.box(0.6, 2, 2.4, C.iron, x, 0, -1)
      p.post([0.8, 1.5], 3.6, C.plum, -0.6, 2.4, -0.6)
        .ball(1, SKIN[1], -0.6, 6.8, -0.6)
        .ball(1.05, GRAY_HAIR, -0.6, 7.2, -0.9)
        .ball(0.5, GRAY_HAIR, -0.6, 8.2, -1)
        .rope(0.2, C.walnut, [1.6, 0, 1], [1.6, 4, 1], [1.1, 4.5, 1], [0.6, 4, 1])
    },
    'thing-baker': (p) => {
      p.person(C.paper, SKIN[2], 0, 0.6, -1.6, 7)
        .post(1.1, 1, C.paper, 0, 7.4, -1.6)
        .ball(1.3, C.paper, 0, 8.6, -1.6)
        .box(12, 2.4, 2.6, C.oak, 0, 0, 1)
      for (const x of [-4, -1.4, 1.4, 4]) p.ball(1.1, C.sandstone, x, 3, 1)
    },
    'thing-water-glass': (p) =>
      p
        .post([1.9, 1.5], 4.6, 0xb9dce6, 0, 0, 0.4)
        .post(1.6, 0.2, WATER, 0, 4.5, 0.4)
        .post(0.7, 8.4, C.steel, 4.4, 0, -1)
        .rope(0.7, C.steel, [4.4, 8.2, -1], [2, 8.6, 0], [0, 8.4, 0.4], [0, 7, 0.4])
        .box(2.6, 0.5, 0.6, C.steel, 4.4, 8.6, -1),
    'thing-old-pipe': (p) => {
      p.box(14, 0.4, 6, 0x5b4330)
      for (const z of [-2.4, 2.4]) p.box(14, 2.2, 1.2, C.leaf, 0, 0, z)
      p.post(1, 14, C.slate, 0, -5.8, 0, { turn: [0, 0, PI / 2] })
      for (const x of [-3, 3]) p.ring(1.1, 0.35, C.iron, x, 1.2, 0, { turn: [0, PI / 2, 0] })
    },
    'thing-river': (p) => {
      p.box(14, 0.5, 6, C.leaf)
        .rope(1.1, WATER, [-6, 0.2, -2.4], [-2, 0.2, 0], [2, 0.2, -0.6], [6, 0.2, 2])
        .post(0.3, 5, C.paper, -3.4, 0.4, 1.8)
        .post(0.3, 5, C.paper, 3.4, 0.4, -2.2)
        .box(2.6, 1.4, 0.4, C.brick, -3.4, 4, 2)
        .box(2.6, 1.4, 0.4, C.denim, 3.4, 4, -2)
        .tree(1.1, 2.4, C.spruce, 5.6, 0.4, -1.6)
    },
    'thing-opening-hours': (p) => {
      p.box(9, 8.8, 1, C.brick, 0, 0, -1)
        .box(3, 5, 0.6, C.iron, 0, 0, -0.6)
        .box(0.4, 5, 2.4, C.teal, -1.6, 0, 0.6)
        .post(1.5, 0.6, C.paper, 0, 6.6, -0.4, FACING)
        .box(0.25, 1.1, 0.2, C.slate, 0, 6.9, 0)
        .box(0.8, 0.25, 0.2, C.slate, 0.35, 6.8, 0)
    },
    'thing-crossing-guard': (p) => {
      p.box(14, 0.3, 5, C.slate)
      for (const x of [-4, -2, 0, 2, 4]) p.box(1, 0.1, 4.6, C.paper, x, 0.3)
      p.person(C.lamplight, SKIN[4], 0, 0.3, 0, 7.4)
        .rope(0.2, C.oak, [1, 3.6, 0.6], [2.6, 7, 0.6])
        .post(1.5, 0.3, C.brick, 2.8, 7.2, 0.6, FACING)
    },
    'thing-raised-crossing': (p) => {
      p.box(15, 0.3, 5, C.slate).box(6, 1.2, 5, C.terracotta)
      for (const s of [-1, 1]) p.box(3, 0.3, 5, C.terracotta, s * 4.1, 0.55, 0, { turn: [0, 0, s * -0.4] })
      for (const z of [-1.8, -0.6, 0.6, 1.8]) p.box(5.6, 0.1, 0.6, C.paper, 0, 1.2, z)
      p.person(C.coral, SKIN[1], 0, 1.2, 0, 4)
    },
    'thing-high-bridge': (p) => {
      p.box(15, 0.3, 5, C.slate)
        .box(11, 0.7, 2, C.steel, 1, 6)
        .box(11, 0.3, 0.3, C.steel, 1, 8, 0.9)
        .box(3, 9, 3, 0xa9cfd8, -5.6)
        .box(3.4, 0.4, 3.4, C.steel, -5.6, 8.8)
        .post(0.6, 6, C.concrete, 5.6)
        .box(3, 1.2, 1.8, C.coral, 0.6, 0.7)
        .box(1.6, 0.9, 1.6, C.paper, 0.5, 1.9)
    },
  },
  places: {
    'place-mirror': {
      ground: C.plum,
      draw(p) {
        p.box(14, 17, 1, C.brass, 6, 0, -5)
          .box(12, 15, 0.4, 0xcfe3e8, 6, 1, -4.4)
          .person(C.coral, SKIN[1], 6, 1, -4, 9)
      },
      moves: (add) =>
        add(
          (p) => p.person(C.coral, SKIN[1], 0, 0, 0, 10),
          (part, t) => part.position.set(-0.05 + t * 0.05, 0, 0.01),
        ),
    },
    'place-ballot-box': {
      ground: C.denim,
      draw(p) {
        p.box(18, 11, 9, C.oak, 0, 0, -3)
          .box(8, 0.2, 1.2, C.iron, 0, 11, -3)
          .box(9, 6, 0.3, C.paper, 0, 2.4, 1.6)
        p.rope(0.5, C.leaf, [-2.4, 5.4, 2], [-0.8, 3.8, 2], [2.6, 7.4, 2])
      },
      moves: (add) =>
        add(
          (p) => p.box(6, 5, 0.3, C.paper),
          (part, t) => part.position.set(0, 0.14 - t * 0.07, -0.03),
        ),
    },
    'place-bus-bench': {
      ground: C.concrete,
      draw(p) {
        p.box(54, 0.3, 5, C.slate, 0, 0, 3.4)
          .post(0.5, 15, C.steel, -14, 0, -4)
          .box(7, 5, 0.6, C.denim, -14, 13, -4)
          .box(4.4, 2, 0.3, C.paper, -14, 14.6, -3.6)
          .box(16, 0.8, 3.4, C.oak, 4, 3, -5)
          .person(C.coral, SKIN[4], -6, 0, -4, 8)
          .person(C.teal, SKIN[1], 16, 0, -4, 7)
        for (const x of [-3, 11]) p.box(0.8, 3, 3, C.iron, x, 0, -5)
      },
      moves: grow(
        (p) => {
          for (const x of [-9, 9]) p.post(0.4, 14, C.steel, x, 0, -1.6)
          p.box(22, 0.8, 7, C.teal, 0, 14, 0)
        },
        [4, 0, -4],
      ),
    },
    'place-lots': {
      ground: C.teal,
      draw(p) {
        for (const s of [-1, 1]) p.box(1.2, 10, 5, C.walnut, s * 10, 0, -3)
        p.box(22, 1, 7, C.walnut, 0, 0, -3)
      },
      moves: (add) =>
        add(
          (p) => {
            for (const x of [-7, 7]) p.ring(5.4, 0.4, C.brass, x, 0, 0, { turn: [0, PI / 2, 0] })
            for (let i = 0; i < 8; i++)
              p.box(14, 0.4, 0.5, C.brass, 0, sin(i * 0.785) * 5.4 - 0.2, cos(i * 0.785) * 5.4)
            for (let i = 0; i < 16; i++)
              p.ball(
                1.3,
                i % 2 ? C.coral : C.paper,
                (i % 6) * 2.3 - 5.6,
                -2.6 + Math.floor(i / 6) * 2,
                (i % 3) * 1.8 - 1.8,
              )
            p.box(6, 0.6, 0.6, C.iron, 11, -0.3, 0).box(0.6, 3, 0.6, C.iron, 13.6, 0, 0)
          },
          (part, t) => {
            part.position.set(0, 0.095, -0.03)
            part.rotation.x = t * PI * 4
          },
        ),
    },
    'place-two-cups': {
      ground: C.slate,
      draw(p) {
        p.box(34, 1, 10, C.oak, 0, 0, -3)
      },
      moves: (add) => {
        for (const s of [-1, 1])
          add(
            (p) => p.post([2.8, 4], 9, C.coral).ring(4, 0.4, C.cream, 0, 0.6, 0, FACING),
            (part, t) =>
              part.position.set(
                (s * 8 * cos(t * PI * 2)) / 100,
                0.01,
                -0.03 + (s * 2.6 * sin(t * PI * 2)) / 100,
              ),
          )
      },
    },
    'place-form': {
      ground: C.spruce,
      draw(p) {
        p.box(24, 0.6, 14, C.oak, 0, 0, -2).box(20, 0.3, 12, C.paper, 0, 0.6, -2)
        for (const z of [-6.4, -5, -3.6, -2.2]) p.box(16, 0.1, 0.4, C.slate, 0, 0.9, z)
        p.box(12, 0.1, 0.3, C.brick, -2, 0.9, 2.4)
      },
      moves: (add) =>
        add(
          (p) => p.post(0.5, 10, C.denim, 0, 1).post([0.5, 0.05], 1, C.brass),
          (part, t) => {
            part.rotation.z = -0.5
            part.position.set(-0.075 + t * 0.1, 0.012, 0.02 + sin(t * PI * 5) * 0.008)
          },
        ),
    },
    'place-factory': {
      ground: C.concrete,
      draw(p) {
        p.box(34, 8, 9, C.brick, 4, 0, -4)
        for (const x of [-8, 0, 8, 16]) p.box(8, 0.6, 9.6, C.slate, x, 9, -4, { turn: [0, 0, 0.4] })
        for (const x of [-19, -14]) p.post([1.2, 1.7], 15, C.terracotta, x, 0, -4)
        for (const x of [-6, 1, 8, 15]) p.box(4, 3, 0.3, 0xcfe3e8, x, 3, 0.6)
      },
      moves: (add) => {
        for (const x of [-19, -14])
          add(
            (p) => p.ball(1.6, C.paper).ball(2.1, C.paper, 1.6, 2.4).ball(2.6, C.paper, 3.8, 5.2),
            (part, t) => {
              part.position.set(x / 100, 0.16, -0.04)
              part.scale.setScalar(Math.max(0.001, t))
            },
          )
      },
    },
    'place-bank': {
      ground: C.leaf,
      draw(p) {
        p.box(36, 2, 11, C.sandstone, 0, 0, -3)
          .box(32, 11, 7, C.cream, 0, 2, -5)
          .box(36, 2, 10, C.sandstone, 0, 13, -3.6)
        p.box(24, 1.6, 9, C.sandstone, 0, 15, -3.6)
        for (const x of [-15, -9, 9, 15]) p.post(1, 11, C.paper, x, 2, 0)
      },
      moves: (add) =>
        add(
          (p) => {
            p.post(4.4, 1, C.steel, 0, -0.5, 0, FACING).ring(2.4, 0.4, C.iron, 0, 0, 0.8)
            for (let i = 0; i < 4; i++)
              p.box(4.6, 0.4, 0.4, C.iron, 0, -0.2, 0.8, { turn: [0, 0, (i * PI) / 4] })
          },
          (part, t) => {
            part.position.set(0, 0.075, -0.01)
            part.rotation.z = t * PI
          },
        ),
    },
  },
})
