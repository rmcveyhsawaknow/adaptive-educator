import { COLOR, SKIN } from '../look'
import { build, type Pen } from './prop-models'

// Things and places from studies, gardens, labs and programs.

const { PI, cos, sin } = Math
const C = COLOR
const FACING = { turn: [PI / 2, 0, 0] as const }
const LYING = { turn: [0, 0, PI / 2] as const }
const SOIL = 0x5b4330
const GLASS = 0xb9dce6
const SCREEN = 0x1f3a40
const GREEN = 0x5f9a46

const sprout = (p: Pen, x: number, y: number, z: number, h = 2) =>
  p
    .post(0.15, h, GREEN, x, y, z)
    .ball(0.5, GREEN, x - 0.45, y + h, z)
    .ball(0.5, GREEN, x + 0.45, y + h + 0.1, z)
const screen = (p: Pen, x: number, z: number, w = 6) => {
  p.box(w, 4.4, 0.5, C.iron, x, 1.6, z)
    .box(w - 0.6, 3.6, 0.2, SCREEN, x, 2, z + 0.3)
    .box(1, 1.6, 0.6, C.steel, x, 0, z)
    .box(2.6, 0.3, 1.6, C.steel, x, 0, z)
  for (const [i, w2] of [2.6, 3.4, 1.8].entries())
    p.box(w2, 0.35, 0.1, i % 2 ? C.lamplight : C.paper, x - w / 2 + 0.7 + w2 / 2, 4.6 - i, z + 0.45)
}
const worker = (p: Pen, x: number, z: number, shirt: number, skin: number) =>
  p.person(shirt, SKIN[skin % SKIN.length]!, x, 0, z, 7)

export default build<'study'>({
  things: {
    'thing-slug': (p) => {
      p.box(12, 0.4, 5.4, GREEN).box(12, 0.2, 0.4, C.spruce, 0, 0.4)
      for (const [x, z] of [
        [-2.6, -1.2],
        [2.4, 1.2],
      ] as const)
        p.rope(0.75, C.walnut, [x - 2, 0.8, z], [x, 1.1, z], [x + 1.6, 1.1, z], [x + 2.2, 1.7, z])
          .rope(0.12, C.walnut, [x + 2, 1.8, z - 0.3], [x + 2.6, 3, z - 0.6])
          .rope(0.12, C.walnut, [x + 2, 1.8, z + 0.3], [x + 2.6, 3, z + 0.6])
    },
    'thing-lettuce': (p) => {
      p.ball(2, 0x9fc46a, -1.6, 2.4)
      for (let i = 0; i < 7; i++)
        p.ball(1.4, i % 2 ? GREEN : 0x86b354, -1.6 + cos(i * 0.9) * 1.9, 1.7, sin(i * 0.9) * 1.7)
      p.box(0.6, 0.3, 4, C.steel, 4, 0, 0.8).box(1.8, 0.3, 0.5, C.steel, 4, 0, -1.2)
      for (const x of [3.3, 4, 4.7]) p.box(0.3, 0.3, 1.6, C.steel, x, 0, -2.2)
    },
    'thing-straw-bed': (p) => {
      for (const s of [-1, 1]) p.box(6.6, 1.2, 5.4, C.oak, s * 3.6).box(6, 1, 4.8, SOIL, s * 3.6, 0.4)
      for (let i = 0; i < 16; i++)
        p.box(
          2,
          0.2,
          0.25,
          C.lamplight,
          3.6 + ((i * 1.7) % 4) - 2,
          1.4 + (i % 3) * 0.1,
          ((i * 1.3) % 4) - 2,
          {
            turn: [0, i, 0],
          },
        )
      for (const x of [-5, -2.4, 2.4, 5]) p.ball(0.9, GREEN, x, 2, 0)
    },
    'thing-grow-lamp': (p) => {
      for (const x of [-4.6, 4.6]) p.post(0.25, 7.4, C.steel, x, 0, -1)
      p.box(10, 1, 2.6, C.steel, 0, 7, -0.6)
        .box(9, 0.3, 2, C.lamplight, 0, 6.7, -0.6, { finish: 'glow' })
        .post(1.7, 0.6, C.paper, 0, 0.8, 1.4, FACING)
        .box(0.2, 1.2, 0.2, C.brick, 0, 1.1, 1.9)
        .box(4.4, 0.4, 2, C.oak, 0, 0, 1.4)
    },
    'thing-measured-plants': (p) => {
      p.box(9, 1.2, 3, SOIL, 1.6)
      for (const [i, x] of [-1.6, 0.6, 2.8, 5].entries()) sprout(p, x, 1.2, 0, 3 + (i % 2) * 0.8)
      p.box(1.4, 8.4, 0.3, C.lamplight, -4.8)
      for (let i = 1; i < 9; i++) p.box(i % 2 ? 0.5 : 0.9, 0.12, 0.1, C.slate, -4.6, i * 0.95, 0.2)
    },
    'thing-seed-tray': (p) => {
      p.box(13, 1.2, 6, C.iron).box(12.2, 0.4, 5.2, SOIL, 0, 0.9)
      for (let i = 0; i < 12; i++) sprout(p, (i % 6) * 2 - 5, 1.2, i < 6 ? -1.2 : 1.2, 1.7)
    },
    'thing-seedling': (p) =>
      sprout(p.post([1.9, 1.3], 2.6, C.terracotta).post(1.6, 0.2, SOIL, 0, 2.5), 0, 2.6, 0, 3),
    'thing-snacks': (p) =>
      p
        .ball(1.7, C.coral, -4, 1.6)
        .post(0.12, 1, C.walnut, -4, 3)
        .post(2, 0.6, C.sandstone, 0, 0.2, 0.6)
        .ball(0.3, C.walnut, -0.7, 0.9, 0.4)
        .ball(0.3, C.walnut, 0.6, 0.9, 1.1)
        .ball(0.3, C.walnut, 0.4, 0.9, -0.2)
        .box(2.6, 5, 2.4, C.paper, 4.2)
        .box(2.7, 1.4, 2.5, C.denim, 4.2, 1.4)
        .box(2.6, 1, 0.5, C.paper, 4.2, 5),
    'thing-records': (p) =>
      p
        .box(7, 1.6, 5.4, C.brick, -2.8)
        .box(6.6, 1.2, 5.6, C.paper, -2.6, 0.2)
        .box(7, 0.3, 5.4, C.brick, -2.8, 1.5)
        .box(3.4, 0.1, 1.4, C.paper, -2.8, 1.8)
        .post([0.1, 1.1], 6, C.teal, 4, -2, 0.4, FACING)
        .rope(0.2, C.walnut, [4, 1, -2.6], [4, 1, -3.4], [4.8, 1, -3.4])
        .box(4, 0.1, 5, GLASS, 4.2),
    'thing-walker': (p) =>
      p
        .box(14, 0.2, 5, C.sandstone)
        .tree(1.8, 4.4, C.spruce, 4.6, 0, -1.4)
        .person(C.coral, SKIN[2], -3.6, 0.2, 0.4, 6.4)
        .person(C.denim, SKIN[0], -0.4, 0.2, 0.8, 6),
    'thing-coin': (p) =>
      p
        .post(3.6, 0.8, C.brass, 0, 3.2, 0, FACING)
        .ring(3.3, 0.25, C.lamplight, 0, 3.6, 0.4)
        .box(1, 3, 0.3, C.lamplight, 0, 2.1, 0.5),
    'thing-adelie': (p) =>
      p
        .post([1.2, 1.9], 4.4, C.iron, 0, 0.4, -0.3)
        .post([0.9, 1.5], 4, C.paper, 0, 0.4, 0.4)
        .ball(1.3, C.iron, 0, 5.8)
        .ball(0.34, C.paper, -0.5, 6.1, 1.05)
        .ball(0.34, C.paper, 0.5, 6.1, 1.05)
        .post([0.05, 0.3], 0.9, C.brick, 0, 5.2, 1.6, FACING)
        .box(0.4, 3, 1.4, C.iron, -1.9, 1.6, 0, { turn: [0, 0, -0.25] })
        .box(0.4, 3, 1.4, C.iron, 1.9, 1.6, 0, { turn: [0, 0, 0.25] })
        .box(1.2, 0.4, 1.4, C.sandstone, -0.8, 0, 0.8)
        .box(1.2, 0.4, 1.4, C.sandstone, 0.8, 0, 0.8),
    'thing-gentoo': (p) =>
      p
        .post([1.3, 2.1], 5.4, C.iron, 0, 0.4, -0.3)
        .post([1, 1.7], 5, C.paper, 0, 0.4, 0.4)
        .ball(1.3, C.iron, 0, 6.8)
        .box(2.5, 0.5, 0.9, C.paper, 0, 7.4)
        .post([0.05, 0.35], 1.6, C.brass, 0, 5.7, 1.9, FACING)
        .box(0.4, 3.6, 1.4, C.iron, -2.1, 1.8, 0, { turn: [0, 0, -0.25] })
        .box(0.4, 3.6, 1.4, C.iron, 2.1, 1.8, 0, { turn: [0, 0, 0.25] })
        .box(1.3, 0.4, 1.6, C.brass, -0.9, 0, 0.8)
        .box(1.3, 0.4, 1.6, C.brass, 0.9, 0, 0.8),
    'thing-cold-fridge': (p) => {
      for (const x of [-4.4, 4.4]) p.box(0.6, 9, 0.6, C.iron, x)
      p.box(9.4, 0.6, 2, C.iron, 0, 8.4).post(2.3, 2, C.paper, 0, 6.4)
      for (const [i, r] of [2.1, 1.8, 1.5].entries()) p.post(r, 0.3, C.brass, 0, 4.9 - i * 1.5)
      for (const x of [-0.9, 0.9]) p.post(0.15, 4.4, C.brass, x, 2)
    },
    'thing-lasers': (p) =>
      p
        .box(14, 0.8, 6, C.steel)
        .box(4, 1.8, 1.8, C.iron, -4.4, 0.8, 1.2)
        .box(0.4, 2.6, 2, GLASS, 4.8, 0.8, 1.2, { turn: [0, 0.8, 0] })
        .box(0.4, 2.6, 2, GLASS, 4.8, 0.8, -1.6, { turn: [0, -0.8, 0] })
        .rope(0.14, C.coral, [-2.4, 1.8, 1.2], [4.8, 1.8, 1.2])
        .rope(0.14, C.coral, [4.8, 1.8, 1.2], [4.8, 1.8, -1.6])
        .rope(0.14, C.coral, [4.8, 1.8, -1.6], [-5.6, 1.8, -1.6]),
    'thing-circuit-board': (p) => {
      p.box(12, 0.5, 6, C.spruce)
      for (const [x, z] of [
        [-3, -1],
        [1.4, 1],
        [4, -1.2],
      ] as const)
        p.box(2.2, 0.7, 2, C.iron, x, 0.5, z)
      for (const z of [-2.4, 0.2, 2.4]) p.box(10.6, 0.1, 0.25, C.brass, 0, 0.5, z)
      for (const x of [-5, -0.6, 5]) p.box(0.25, 0.1, 5, C.brass, x, 0.5)
      for (const x of [-4.6, -3.6]) p.post(0.4, 1.2, C.denim, x, 0.5, 1.6)
    },
    'thing-lab-computer': (p) => {
      screen(p, -3, -0.6)
      p.box(4.6, 3, 3.4, C.sandstone, 4.4)
        .post(0.7, 0.3, C.iron, 5.4, 1, 1.8, FACING)
        .box(1.8, 1.2, 0.1, SCREEN, 3.4, 1.2, 1.8)
        .rope(0.2, C.iron, [-0.6, 0.4, 0], [0.8, 0.2, 1.6], [2.2, 1, 0.6])
    },
    'thing-blackboard': (p) => {
      p.box(13, 7, 0.6, C.oak, 0, 1.6, -1).box(12, 6, 0.3, C.spruce, 0, 2.1, -0.7)
      for (const x of [-5, 5]) p.box(0.6, 2, 2.6, C.oak, x, 0, -1)
      for (const [i, w] of [8, 5, 9, 6].entries())
        p.box(w, 0.3, 0.1, C.paper, w / 2 - 5.2, 6.8 - i * 1.3, -0.5)
    },
    'thing-chip': (p) => {
      p.box(4.4, 0.8, 4.4, C.iron, -2.6, 0.5).box(1.8, 0.1, 1.8, C.brass, -2.6, 1.3)
      for (let i = 0; i < 5; i++)
        for (const s of [-1, 1])
          p.box(0.4, 0.5, 0.9, C.brass, i * 0.8 - 4.2, 0, s * 2.5).box(
            0.9,
            0.5,
            0.4,
            C.brass,
            s * 2.5 - 2.6,
            0,
            i * 0.8 - 1.6,
          )
      p.box(3.4, 0.6, 3.4, C.steel, 4)
        .box(0.8, 7, 0.8, C.steel, 5, 0.6, -1)
        .post(0.8, 4.4, C.iron, 2.2, 3.2, 0)
        .box(3.6, 0.8, 0.8, C.steel, 3.6, 6.6, -0.6)
    },
    'thing-cooling-worker': (p) => {
      worker(p, -4, 0.4, C.denim, 3)
      p.box(6.4, 6.4, 3, C.paper, 2.4, 0, -0.6).ring(2.4, 0.3, C.iron, 2.4, 3.2, 1)
      for (let i = 0; i < 3; i++) p.box(4.2, 0.6, 0.2, C.steel, 2.4, 2.9, 1, { turn: [0, 0, (i * PI) / 3] })
      for (const z of [-1.4, 0.2]) p.rope(0.3, 0xb8703f, [5.6, 1.6, z], [7, 1.6, z], [7, 6, z])
    },
    'thing-phone-repairer': (p) =>
      worker(p, 0, -1.8, C.teal, 1)
        .box(13, 0.6, 3, C.oak, 0, 2.2, 1.2)
        .box(0.6, 2.2, 2.6, C.walnut, -6, 0, 1.2)
        .box(0.6, 2.2, 2.6, C.walnut, 6, 0, 1.2)
        .box(1.8, 0.3, 2.6, C.iron, -1.4, 2.8, 1.2)
        .box(1.4, 0.15, 2.2, C.brass, -1.4, 3.1, 1.2)
        .post(0.35, 2.6, C.coral, 3.4, 2, 1, LYING)
        .post([0.05, 0.2], 1.2, C.steel, 1.6, 2.6, 1, LYING),
    'thing-web-writer': (p) => {
      worker(p, -4.4, 0, C.plum, 4)
      p.box(9, 0.6, 5, C.oak, 2.6, 1.4)
      for (const x of [-1.2, 6.4]) p.box(0.6, 1.4, 4, C.walnut, x)
      p.box(7, 4.2, 0.5, C.iron, 2.6, 2.6, -1)
        .box(6.4, 3.6, 0.2, C.paper, 2.6, 2.9, -0.7)
        .box(6.4, 0.8, 0.2, C.coral, 2.6, 5.7, -0.6)
        .box(2.4, 1.8, 0.2, C.teal, 1, 3.4, -0.6)
        .box(2.4, 0.3, 0.2, C.slate, 4.2, 4.6, -0.6)
        .box(2.4, 0.3, 0.2, C.slate, 4.2, 3.8, -0.6)
    },
  },
  places: {
    'place-dial': {
      ground: C.slate,
      draw(p) {
        p.box(24, 15, 6, C.steel, 0, 0, -5)
        for (let i = 0; i < 9; i++) {
          const a = PI * 1.2 - (i / 8) * PI * 1.4
          p.box(0.5, 1.4, 0.3, C.iron, cos(a) * 6.2, 6.6 + sin(a) * 6.2, -1.9, { turn: [0, 0, a - PI / 2] })
        }
      },
      moves: (add) =>
        add(
          (p) => p.post(4.4, 2, C.coral, 0, -1, 0, FACING).box(0.8, 4, 0.4, C.paper, 0, 0, 1.1),
          (part, t) => {
            part.position.set(0, 0.073, -0.012)
            part.rotation.z = 1.6 - t * 3
          },
        ),
    },
    'place-ruler': {
      ground: C.teal,
      draw(p) {
        p.box(10, 1.4, 6, C.walnut, 0, 0, -4).box(6, 20, 1, C.lamplight, 0, 1, -4)
        for (let i = 1; i < 19; i++)
          p.box(i % 5 ? 1.6 : 3, 0.2, 0.2, C.slate, i % 5 ? -1.9 : -1.2, 1 + i, -3.4)
      },
      moves: (add) =>
        add(
          (p) => p.box(9, 0.8, 1.8, C.brick),
          (part, t) => part.position.set(0.02, 0.03 + t * 0.12, -0.034),
        ),
    },
    'place-cliff': {
      ground: 0x5b93ad,
      draw(p) {
        p.box(30, 11, 13, C.sandstone, -12, 0, -2)
          .box(30, 0.8, 13, C.leaf, -12, 11, -2)
          .box(28, 0.2, 3.4, C.cream, -12, 11.8, -2)
          .post(0.4, 5, C.walnut, 0, 11.8, -5)
          .box(5, 2.6, 0.4, C.brick, 0, 15, -5)
      },
      moves: (add) =>
        add(
          (p) => p.person(C.plum, SKIN[2], 0, 0, 0, 8),
          (part, t) => part.position.set(-0.23 + t * 0.2, 0.12, -0.015),
        ),
    },
    'place-robot': {
      ground: C.concrete,
      draw(p) {
        p.box(48, 3, 6, C.iron, 0, 0, 0).box(48, 0.4, 5, C.slate, 0, 3, 0)
        for (const x of [-20, -10, 0, 10, 20]) p.post(1.2, 6.4, C.steel, x, -2, 0, FACING)
        p.post([3, 4], 3, C.lamplight, -10, 3, -6).post(1.6, 9, C.lamplight, -10, 6, -6)
      },
      moves: (add) =>
        add(
          (p) =>
            p
              .box(14, 2.4, 2.4, C.lamplight, 6)
              .post(1, 5, C.steel, 12, -4)
              .box(0.6, 2, 0.8, C.iron, 11, -6)
              .box(0.6, 2, 0.8, C.iron, 13, -6),
          (part, t) => {
            part.position.set(-0.1, 0.14, -0.06)
            part.rotation.y = 0.5 - Math.sin(t * PI) * 0.8
          },
        ),
    },
    'place-folder': {
      ground: C.spruce,
      draw(p) {
        p.box(36, 0.8, 15, C.sandstone, 0, 0, -1)
          .box(36, 12, 0.8, C.sandstone, 0, 0.6, -8, { turn: [-0.25, 0, 0] })
          .box(10, 2, 0.8, C.brass, -10, 12.4, -9.4, { turn: [-0.25, 0, 0] })
      },
      moves: (add) =>
        add(
          (p) =>
            p
              .box(22, 9, 0.3, C.paper)
              .box(16, 0.5, 0.1, C.slate, 0, 6.4, 0.2)
              .box(12, 0.5, 0.1, C.slate, -2, 4.6, 0.2),
          (part, t) => {
            part.position.set(0, 0.012 + (1 - t) * 0.12, -0.06)
            part.rotation.x = -0.25
            part.scale.setScalar(Math.max(0.001, Math.min(1, t * 3)))
          },
        ),
    },
    'place-flasks': {
      ground: C.paper,
      draw(p) {
        for (const [x, color] of [
          [-9, C.coral],
          [9, C.teal],
        ] as const)
          p.post([1.4, 5], 8, GLASS, x, 0.3, -4)
            .post(1.4, 4, GLASS, x, 8.2, -4)
            .ring(1.5, 0.3, GLASS, x, 12.2, -4, FACING)
            .post([3.6, 5.1], 3.4, color, x, 0.4, -4)
      },
      moves: (add) => {
        for (const x of [-9, 9])
          for (const [i, r] of [1.1, 0.8, 0.6].entries())
            add(
              (p) => p.ball(r, x < 0 ? C.coral : C.teal),
              (part, t) => {
                part.position.set((x + i - 1) / 100, 0.1 + t * (0.05 + i * 0.025), -0.04)
                part.scale.setScalar(Math.max(0.001, t))
              },
            )
      },
    },
    'place-vacuum': {
      ground: C.slate,
      draw(p) {
        p.post(6.4, 12, C.steel, -6, 0.6, -4, FACING)
          .ring(6.4, 0.7, C.iron, -6, 6.6, 1.9)
          .post(3, 0.6, SCREEN, -6, 6.3, 2, FACING)
          .rope(1, C.steel, [0, 5, -4], [7, 5, -4], [12, 4, -4])
          .box(10, 6, 7, C.denim, 15, 0, -4)
          .post(2.2, 0.6, C.paper, 6, 9, -3, FACING)
          .post(0.4, 4, C.iron, 6, 5, -4)
      },
      moves: (add) =>
        add(
          (p) => p.box(0.4, 1.8, 0.3, C.brick),
          (part, t) => {
            part.position.set(0.06, 0.093, -0.025)
            part.rotation.z = -1.4 + t * 2.8
          },
        ),
    },
    'place-waves': {
      ground: C.denim,
      draw(p) {
        p.box(32, 16, 8, C.cream, 0, 0, -5).box(20, 11, 0.4, SCREEN, -4.4, 2.6, -0.8)
        for (const y of [4, 8, 12]) p.post(1.2, 1, C.iron, 10.6, y - 0.5, -0.6, FACING)
        p.rope(
          0.35,
          C.lamplight,
          ...Array.from(
            { length: 25 },
            (_, i) => [i * 0.75 - 13.4, 8 + sin(i * 0.8) * 3.4, -0.4] as [number, number, number],
          ),
        )
      },
      moves: (add) =>
        add(
          (p) => p.ball(0.9, C.coral, 0, 0, 0, { finish: 'glow' }),
          (part, t) =>
            part.position.set((t * 18 - 13.4) / 100, (8 + sin(t * 24 * 0.8) * 3.4) / 100, -0.002),
        ),
    },
  },
})
