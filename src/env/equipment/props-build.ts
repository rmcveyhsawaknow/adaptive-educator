import { COLOR, SKIN } from '../look'
import { build, grow, type Pen } from './prop-models'

// Things and places from building sites, bridges, canals and kitchens on wheels.

const { PI, cos, sin } = Math
const C = COLOR
const LYING = { turn: [0, 0, PI / 2] as const }
const FACING = { turn: [PI / 2, 0, 0] as const }
const COPPER = 0xb8703f
const WATER = 0x5b93ad
const GRASS = 0x6da04a

const frame = (p: Pen) => {
  for (const x of [-6.4, -3.2, 0, 3.2, 6.4]) p.box(0.8, 7.4, 1.4, C.pine, x, 0.7)
  p.box(13.8, 0.8, 1.6, C.oak).box(13.8, 0.8, 1.6, C.oak, 0, 8)
}
/** Two banks with a stream between them. */
const banks = (p: Pen) => {
  p.box(6, 0.2, 5, WATER)
  for (const s of [-1, 1]) p.box(4, 2, 5, C.leaf, s * 5.6)
}
const car = (p: Pen, x: number, z: number, color: number) => {
  p.box(7, 1.8, 3.4, color, x, 0.8, z).box(3.8, 1.6, 3, C.paper, x - 0.3, 2.6, z)
  for (const dx of [-2.2, 2.2])
    for (const dz of [-1.6, 1.6]) p.post(0.9, 0.5, C.rubber, x + dx, 0.6, z + dz, FACING)
}

export default build<'build'>({
  things: {
    'thing-stud-wall': frame,
    'thing-open-wall': (p) => {
      frame(p)
      p.rope(0.25, C.lamplight, [-6.4, 5.8, 1], [-1.6, 5.4, 1], [3.2, 5.8, 1], [4.8, 3, 1])
        .box(1.4, 1.8, 0.8, C.denim, 4.8, 1.8, 0.8)
        .rope(0.4, COPPER, [-4.8, 0.8, 1], [-4.8, 4, 1], [-1.6, 4, 1], [-1.6, 0.8, 1])
    },
    'thing-wire': (p) => {
      for (const y of [1, 1.8, 2.6]) p.ring(2.4, 0.5, C.lamplight, -2.4, y, 0, FACING)
      p.rope(0.3, C.lamplight, [0, 1, 0.6], [2, 0.4, 1.6], [4.4, 0.6, 1], [4.6, 2.6, 0])
        .box(3, 4, 0.8, C.paper, 4.8, 2, -0.4)
        .box(0.3, 0.9, 0.3, C.iron, 4.3, 3.6, 0.1)
        .box(0.3, 0.9, 0.3, C.iron, 5.3, 3.6, 0.1)
    },
    'thing-heating': (p) => {
      for (let i = 0; i < 7; i++) p.box(1, 6, 1.8, C.paper, i * 1.3 - 5, 1.2)
      p.box(9.4, 0.6, 1, C.paper, -1.1, 1.6).rope(0.4, COPPER, [3.4, 1.9, 0], [5.4, 1.9, 0], [5.4, 0, 0])
      p.ring(0.8, 0.25, C.coral, 4.4, 2.9, 0)
    },
    'thing-paint': (p) =>
      p
        .post(2.4, 4.6, C.steel, -3)
        .post(2.1, 0.2, C.teal, -3, 4.5)
        .post(0.9, 5, C.teal, 3.4, 0.6, 1, LYING)
        .rope(0.25, C.iron, [6, 1.5, 1], [6.6, 1.5, 0], [3.4, 1.8, -0.8], [3.4, 3.4, -2.6])
        .post(0.5, 2.4, C.oak, 3.4, 3.2, -2.6),
    'thing-carpet': (p) => {
      p.box(9, 0.4, 5.4, C.plum, -2)
        .box(7.6, 0.45, 4, C.coral, -2)
        .post(1.6, 5.4, C.plum, 4, -1.1, 0, FACING)
        .post(0.8, 5.5, C.coral, 4, -1.1, 0, FACING)
    },
    'thing-cabinet': (p) => {
      p.box(10, 7, 4, C.oak, 0, 0.4)
      for (const s of [-1, 1])
        p.box(4.6, 6.2, 0.4, C.pine, s * 2.45, 0.8, 2).post(0.25, 1.4, C.steel, s * 0.7, 3.4, 2.4)
    },
    'thing-drywall': (p) => {
      for (let i = 0; i < 5; i++)
        p.box(12.4, 0.7, 5, i % 2 ? C.paper : C.sandstone, (i % 2) * 0.5, 0.8 + i * 0.75)
      for (const x of [-4, 4]) p.box(1.2, 0.8, 5, C.walnut, x)
    },
    'thing-sofa': (p) =>
      p
        .box(8, 1.8, 3.6, C.denim, -2, 0.6)
        .box(8, 3, 1.2, C.denim, -2, 2, -1.4)
        .box(1.2, 2.6, 3.8, C.denim, -6, 0.6)
        .box(1.2, 2.6, 3.8, C.denim, 2, 0.6)
        .box(3, 2.4, 3, C.pine, 5.2)
        .post([0.7, 1.4], 1.6, C.lamplight, 5.2, 5)
        .post(0.2, 2.8, C.iron, 5.2, 2.4),
    'thing-food-trays': (p, { tacos = 1, noodles = 1 }) => {
      // One tray above the other, so that they can be counted
      const stack = (x: number, count: number, food: number) => {
        for (let i = 0; i < count; i++)
          p.box(6.8, 0.35, 5.2, C.steel, x, i * 0.85).box(6.2, 0.4, 4.6, food, x, i * 0.85 + 0.35)
        return count * 0.85
      }
      const [left, right] = [stack(-3.7, tacos, C.brass), stack(3.7, noodles, C.coral)]
      for (const x of [-5.7, -3.7, -1.7])
        for (const z of [-1.2, 1.2])
          p.post(1, 0.8, C.brass, x, left, z, FACING)
            .ball(0.5, C.leaf, x, left + 1.3, z)
            .ball(0.3, C.coral, x + 0.5, left + 1.3, z)
      for (const x of [2.2, 5.2])
        for (const z of [-1.3, 1.3])
          p.post([1.2, 0.7], 1.2, C.coral, x, right, z).post(1, 0.2, C.cream, x, right + 1.2, z)
    },
    'thing-beam-bridge': (p) => {
      banks(p)
      p.box(14, 0.7, 3, C.oak, 0, 2.2)
      for (const x of [-1.8, 1.8]) p.post(0.5, 2.2, C.walnut, x)
    },
    'thing-rope-bridge': (p) => {
      banks(p)
      p.box(9, 0.4, 2.6, C.oak, 0, 2)
      for (const z of [-1.4, 1.4]) {
        for (const x of [-4, 4]) p.post(0.35, 6.4, C.walnut, x, 1.8, z)
        p.rope(0.2, C.sandstone, [-7, 2, z], [-4, 8, z], [0, 3.8, z], [4, 8, z], [7, 2, z])
        for (const x of [-2, 0, 2]) p.post(0.1, x ? 2.8 : 1.6, C.sandstone, x, 2.2, z)
      }
    },
    'thing-arch-bridge': (p) => {
      banks(p)
      p.box(14, 0.7, 3, C.concrete, 0, 3.6)
      for (const z of [-1.1, 1.1])
        p.rope(0.5, C.brick, [-3.6, 0.6, z], [-2, 2.8, z], [0, 3.5, z], [2, 2.8, z], [3.6, 0.6, z])
      for (const x of [-4.6, 4.6]) p.box(2, 1.8, 3, C.brick, x, 1.9)
    },
    'thing-truss-bridge': (p) => {
      banks(p)
      p.box(14, 0.6, 3, C.steel, 0, 2)
      for (const z of [-1.5, 1.5]) {
        p.rope(0.25, C.terracotta, [-4.5, 6, z], [4.5, 6, z])
        const at = [-6, -4.5, -3, -1.5, 0, 1.5, 3, 4.5, 6]
        for (let i = 1; i < at.length; i++)
          p.rope(0.25, C.terracotta, [at[i - 1]!, i % 2 ? 2.4 : 6, z], [at[i]!, i % 2 ? 6 : 2.4, z])
      }
    },
  },
  places: {
    'place-inspector': {
      ground: C.concrete,
      draw(p, { ticks = 0 }) {
        p.person(C.denim, SKIN[2], -12, 0, -2, 12)
          .post([0.6, 1.9], 1.3, C.lamplight, -12, 11.6, -2)
          .post(2.1, 0.3, C.lamplight, -12, 11.4, -2)
          .box(20, 14, 0.8, C.oak, 8, 1, -4)
          .box(18, 12, 0.4, C.paper, 8, 2, -3.5)
        for (const [i, y] of [9, 4].entries()) {
          p.box(3.4, 3.4, 0.3, C.slate, 3, y, -3.2).box(2.6, 2.6, 0.4, C.paper, 3, y + 0.4, -3.1)
          p.box(8, 0.8, 0.2, C.slate, 10.5, y + 1.3, -3.2)
          if (ticks > i)
            p.rope(0.4, C.leaf, [1.8, y + 1.9, -2.7], [2.7, y + 0.7, -2.7], [4.6, y + 3.6, -2.7])
        }
      },
    },
    'place-permit': {
      ground: C.spruce,
      draw(p) {
        p.box(34, 1, 9, C.oak, 0, 6, -3)
        for (const x of [-15, 15]) p.box(1.4, 6, 8, C.walnut, x, 0, -3)
        for (let i = 0; i < 4; i++)
          p.box(7, 0.35, 5, i % 2 ? C.cream : C.paper, -10 + (i % 2) * 0.4, 7 + i * 0.35, -3)
        p.box(8, 0.3, 6, C.paper, 5, 7, -2.6)
      },
      moves: (add) =>
        add(
          (p) => p.box(4, 1.4, 3, C.brick).post(0.6, 3, C.walnut, 0, 1.4).ball(1.1, C.walnut, 0, 4.8),
          (part, t) => part.position.set(0.05, 0.074 + Math.abs(cos(t * PI * 1.5)) * 0.05, -0.026),
        ),
    },
    'place-saw': {
      ground: C.concrete,
      draw(p) {
        p.box(26, 1, 10, C.steel, 0, 8, -3)
          .box(20, 7.6, 8, C.denim, 0, 0.4, -3)
          .box(26, 1.6, 0.8, C.iron, 0, 9, -6.6)
          .box(14, 0.8, 3, C.pine, -4, 9, 0)
      },
      moves: (add) =>
        add(
          (p) => {
            p.post(3.4, 0.3, C.paper, 0, 0, 0, FACING)
            for (let i = 0; i < 12; i++)
              p.box(0.7, 0.7, 0.3, C.slate, cos(i * 0.524) * 3.4, sin(i * 0.524) * 3.4 - 0.35, 0)
          },
          (part, t) => {
            part.position.set(0, 0.095, -0.03)
            part.rotation.z = -t * PI * 6
          },
        ),
    },
    'place-computer': {
      ground: C.slate,
      draw(p) {
        p.box(28, 16, 1.2, C.iron, 0, 3, -5)
          .box(26, 14, 0.4, 0x1f3a40, 0, 4, -4.3)
          .box(3, 3, 1.6, C.steel, 0, 0, -5)
          .box(12, 0.6, 5, C.steel, 0, 0, -4)
          .box(20, 0.8, 5, C.cream, 0, 0, 2.6)
        for (const [i, w] of [9, 14, 11, 16, 7].entries())
          p.box(w, 0.8, 0.2, i % 2 ? C.lamplight : C.paper, -11 + w / 2 + (i % 2) * 2, 15 - i * 2.3, -4)
      },
      moves: (add) =>
        add(
          (p) => p.box(1.2, 1.4, 0.3, C.coral),
          (part, t) => part.position.set(-0.09 + t * 0.18, 0.05, -0.039),
        ),
    },
    'place-sensors': {
      ground: WATER,
      draw(p) {
        for (const x of [-14, 0]) p.post(0.7, 12, C.steel, x, 0, -4).box(4, 3, 3, C.lamplight, x, 12, -4)
        p.rope(0.7, C.steel, [14, 0, -4], [14, 5, -4], [17, 8.6, -4])
          .box(4, 3, 3, C.coral, 18.4, 8, -4, { turn: [0, 0, -0.9] })
          .rope(0.25, C.iron, [16, 9, -3], [14, 10.6, -3], [15, 12, -3])
      },
    },
    'place-canal-gate': {
      ground: WATER,
      draw(p) {
        for (const s of [-1, 1])
          p.box(9, 9, 12, C.concrete, s * 20, 0, -2).box(2, 19, 2.4, C.steel, s * 14.4, 0, -3)
        p.box(32, 1.6, 3, C.steel, 0, 18.4, -3)
      },
      // The gate shows the same at the start, so that it does not tell what belongs here.
      moves: (add) =>
        add(
          (p) => {
            p.box(26, 9, 1.4, C.teal)
            for (const y of [1.6, 4.4, 7]) p.box(26, 0.6, 2, C.slate, 0, y)
          },
          (part, t) => part.position.set(0, 0.03 + sin(t * PI * 2) * 0.025, -0.03),
        ),
    },
    'place-food-truck': {
      ground: C.concrete,
      draw(p) {
        p.box(30, 13, 9, C.teal, -3, 2, -4)
          .box(8, 9, 8.6, C.teal, 16, 2, -4)
          .box(0.4, 4, 7, 0xa9cfd8, 20, 6, -4)
          .box(16, 6, 0.4, C.iron, -5, 7, 0.6)
          .box(17, 0.6, 3, C.oak, -5, 6.4, 1.6)
          .person(C.paper, SKIN[3], -6, 5, 0, 7)
        for (let i = 0; i < 8; i++)
          p.box(2.2, 0.5, 5, i % 2 ? C.coral : C.paper, -12.7 + i * 2.2, 13.8, 2.6, { turn: [0.35, 0, 0] })
        for (const x of [-12, 12]) p.post(2.4, 1.2, C.rubber, x, 1.8, 0.8, FACING)
      },
      moves: (add) =>
        add(
          (p) => p.person(C.plum, SKIN[1], 0, 0, 0, 9),
          (part, t) => part.position.set(0.26 - t * 0.2, 0, 0.034),
        ),
    },
    'place-gas-tank': {
      ground: C.concrete,
      draw(p) {
        p.post(4.6, 11, C.paper, -13, 0.6, -3)
          .post([2, 4.6], 2.4, C.paper, -13, 11.6, -3)
          .post(0.8, 1.6, C.brass, -13, 14, -3)
          .rope(0.5, C.iron, [-12, 15, -3], [-5, 15, -2], [-3, 6, -2], [2, 5, -3])
          .box(20, 8, 8, C.steel, 12, 0, -3)
        for (const x of [7, 17]) p.ring(2.6, 0.5, C.iron, x, 8.6, -3, FACING)
      },
      moves: grow(
        (p) => {
          for (let i = 0; i < 8; i++)
            p.post([0.05, 0.6], 1.8, WATER, cos(i * 0.785) * 2, 0, sin(i * 0.785) * 2, { finish: 'glow' })
        },
        [7, 8.8, -3],
        [17, 8.8, -3],
      ),
    },
    'place-stream': {
      ground: WATER,
      draw(p, { broken = 0 }) {
        for (const s of [-1, 1]) p.box(17, 3.4, 13, GRASS, s * 18.4, 0, -2)
        p.tree(3, 5, C.spruce, -23, 3.4, -5)
        if (broken)
          p.box(12, 1, 6, C.oak, -7.6, 1.6, -3, { turn: [0, 0, -0.4] }).box(11, 1, 6, C.oak, 7.4, 1.4, -3, {
            turn: [0, 0, 0.45],
          })
        else {
          p.box(26, 1, 6, C.oak, 0, 3.6, -3)
          for (const z of [-5.6, -0.4]) {
            p.box(26, 0.6, 0.5, C.walnut, 0, 7.6, z)
            for (const x of [-12, -4, 4, 12]) p.box(0.6, 3.4, 0.6, C.walnut, x, 4.4, z)
          }
        }
      },
      moves: (add) =>
        add(
          (p) => p.person(C.coral, SKIN[1], 0, 0, 0, 7),
          (part, t) => part.position.set(-0.22 + t * 0.06, 0.035, -0.02),
        ),
    },
    'place-clock': {
      ground: C.leaf,
      draw(p) {
        p.post(0.8, 9, C.iron, 0, 0, -4)
          .post(6.4, 1.6, C.iron, 0, 11.4, -4, FACING)
          .post(5.8, 1.8, C.paper, 0, 11.3, -4, FACING)
        for (let i = 0; i < 12; i++)
          p.box(0.6, 0.6, 0.2, C.slate, cos(i * 0.524) * 4.8, 11.9 + sin(i * 0.524) * 4.8, -3)
      },
      moves: (add) => {
        for (const [long, turns] of [
          [3, 1],
          [4.4, 6],
        ] as const)
          add(
            (p) => p.box(0.6, long, 0.2, C.brick),
            (part, t) => {
              part.position.set(0, 0.122, -0.028)
              part.rotation.z = -t * PI * turns
            },
          )
      },
    },
    'place-road': {
      ground: GRASS,
      draw(p) {
        p.box(54, 0.3, 7, C.slate, 0, 0, -4)
        for (let x = -24; x <= 24; x += 6) p.box(3, 0.1, 0.5, C.paper, x, 0.3, -4)
        car(p, -16, -4, C.coral)
        car(p, 16, -4, C.denim)
      },
      moves: (add) => {
        for (const [i, x] of [-3, 0, 3].entries())
          add(
            (p) => p.person([C.plum, C.teal, C.brass][i]!, SKIN[i]!, 0, 0, 0, 6),
            (part, t) => part.position.set(x / 100, 0.004, 0.015 - t * 0.095),
          )
      },
    },
    'place-coins': {
      ground: C.plum,
      draw(p) {
        for (const [x, n] of [
          [-14, 9],
          [0, 14],
          [14, 11],
        ] as const)
          for (let i = 0; i < n; i++)
            p.post(3.4, 0.9, i % 2 ? C.brass : C.lamplight, x + sin(i * 2) * 0.3, i, -3)
      },
      moves: (add) =>
        add(
          (p) => p.post(3.4, 0.9, C.brass),
          (part, t) => {
            part.position.set(0, 0.3 - t * 0.16, -0.03)
            part.scale.setScalar(Math.max(0.001, Math.min(1, t * 4)))
          },
        ),
    },
  },
})
