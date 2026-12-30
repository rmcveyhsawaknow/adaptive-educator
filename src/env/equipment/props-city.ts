import { COLOR, SKIN } from '../look'
import { build, grow, type Pen } from './prop-models'

// Things and places from travel, care, public life and making things.

const { PI } = Math
const C = COLOR
const FACING = { turn: [PI / 2, 0, 0] as const }
const LYING = { turn: [0, 0, PI / 2] as const }
const GLOW = { finish: 'glow' as const }
const WATER = 0x6fa6b5
const UNIFORMS = [C.teal, C.leaf, C.denim]

const wheels = (p: Pen, r: number, y: number, ...xs: number[]) => {
  for (const x of xs) for (const z of [-1.5, 1.5]) p.post(r, 0.6, C.rubber, x, y - 0.3, z, FACING)
  return p
}
/** A flat triangle that stands upright. `r` goes from its middle to a corner. */
const triangle = (p: Pen, x: number, z: number, r: number, color: number) => {
  p.kit.cylinder(r / 100, 0.008, color, { at: [x / 100, r / 200, z / 100], turn: [-PI / 2, 0, 0] }, 3)
  return p
}
const columns = (p: Pen, from: number, to: number, many: number, h: number, y: number, z: number) => {
  for (let i = 0; i < many; i++) p.post(0.7, h, C.paper, from + ((to - from) * i) / (many - 1), y, z)
  return p
}
const chair = (p: Pen, x: number, z: number, color: number) =>
  p
    .box(2.4, 0.5, 2.4, color, x, 2, z)
    .box(2.4, 3, 0.4, color, x, 2.4, z - 1.1)
    .post(0.3, 2, C.iron, x, 0, z)

export default build<'city'>({
  things: {
    'thing-sheet': (p) => {
      p.box(8.4, 0.3, 6, C.paper)
      for (const z of [-1.8, 1.2])
        for (let i = 0; i < 5; i++) p.box(7.4, 0.06, 0.1, C.steel, 0, 0.3, z + i * 0.35 - 0.7)
      for (const [x, z] of [
        [-2.6, -1.6],
        [-0.6, -2.2],
        [1.6, -1.9],
        [-1.8, 1.4],
        [0.6, 0.9],
        [2.8, 1.5],
      ] as const)
        p.ball(0.42, C.iron, x, 0.45, z).box(0.15, 0.1, 1.4, C.iron, x + 0.35, 0.36, z - 0.7)
    },
    'thing-metronome': (p) =>
      p
        .post([1.2, 2.6], 7, C.walnut)
        .box(0.3, 7, 0.3, C.steel, 0.9, 1.4, 2.2, { turn: [-0.18, 0, -0.35] })
        .box(1, 0.9, 0.6, C.brass, 1.7, 5.2, 1.8, { turn: [-0.18, 0, -0.35] }),
    'thing-microphone': (p) =>
      p
        .post(2, 0.6, C.iron)
        .post(0.3, 5, C.steel, 0, 0.6)
        .post([1, 0.7], 2, C.iron, 0, 5.2)
        .ball(1.2, C.steel, 0, 7.4),
    'thing-triangle': (p) => triangle(p, 0, 0, 5, C.oak),
    'thing-rope': (p) => {
      for (let i = 0; i < 4; i++) p.ring(2.6 - (i % 2) * 0.2, 0.5, C.oak, 0, 0.5 + i * 0.85, 0, FACING)
      p.rope(0.45, C.oak, [2.6, 0.5, 0.6], [4.6, 0.5, 1.4], [6.2, 0.5, 0.4])
    },
    'thing-bed': (p) =>
      p
        .box(11, 2.4, 5, C.walnut)
        .box(10.4, 1.2, 4.6, C.paper, 0, 2.4)
        .box(7, 0.8, 5, C.denim, 1.6, 3.2)
        .box(2.4, 0.9, 3.4, C.cream, -3.8, 3.5)
        .box(0.6, 5.6, 5, C.walnut, -5.6),
    'thing-car': (p) =>
      wheels(
        p
          .box(10, 2, 3.6, C.coral, 0, 1)
          .box(5.4, 1.9, 3.2, C.sky, -0.4, 3)
          .box(5.8, 0.4, 3.4, C.coral, -0.4, 4.9)
          // The window at the front is open.
          .box(1.9, 1.7, 0.3, C.iron, 0.9, 3.1, 1.6),
        1,
        1,
        -3,
        3,
      ),
    'thing-cup': (p) =>
      p
        .post([2, 1.6], 4, C.paper, 0, 0.4)
        .post(1.7, 0.2, C.walnut, 0, 4.3)
        .ring(1.1, 0.3, C.paper, 2.4, 2.4)
        .post(3, 0.4, C.paper)
        .rope(0.14, C.steel, [-0.5, 5, 0], [0, 6, 0], [-0.6, 7, 0], [-0.1, 8, 0])
        .rope(0.14, C.steel, [0.7, 5, 0], [1.2, 6, 0], [0.6, 7, 0]),
    'thing-parcel': (p) =>
      p.box(7, 5, 4.6, C.sandstone).box(1, 5.1, 4.7, C.oak).box(2.4, 1.6, 0.2, C.paper, 2, 2.6, 2.3),
    'thing-map': (p) => {
      for (let i = 0; i < 4; i++)
        p.box(2.5, 0.25, 5.6, i % 2 ? C.cream : C.mint, i * 2.4 - 3.6, 0.35, 0, {
          turn: [0, 0, i % 2 ? 0.16 : -0.16],
        })
      p.rope(0.2, C.coral, [-4, 1.1, 1.6], [-1.6, 1.1, 0.2], [0.6, 1.1, 0.8], [3.6, 1.1, -1.6]).ball(
        0.5,
        C.coral,
        3.6,
        1.2,
        -1.6,
      )
    },
    'thing-pole': (p) => {
      for (let i = 0; i < 6; i++) p.post(0.6, 1.35, i % 2 ? C.paper : C.coral, 0, 0.4 + i * 1.35)
      p.post(2, 0.4, C.iron)
    },
    'thing-suitcase': (p) =>
      p
        .box(9, 5.6, 2.8, C.walnut)
        .ring(1, 0.3, C.iron, 0, 5.8)
        .box(0.9, 1.1, 0.3, C.brass, -2.6, 3.4, 1.4)
        .box(0.9, 1.1, 0.3, C.brass, 2.6, 3.4, 1.4),
    'thing-protest-sign': (p) => {
      p.post(0.35, 5, C.oak).box(8.4, 4.4, 0.4, C.paper, 0, 4, 0.3)
      for (const [w, y] of [
        [6, 7.2],
        [6.8, 6.1],
        [4.4, 5],
      ] as const)
        p.box(w, 0.4, 0.1, C.coral, 0, y, 0.55)
    },
    'thing-gavel': (p) =>
      p
        .post(2.6, 0.9, C.walnut, 1.6)
        .post(1.3, 4, C.oak, 1.6, 0.2, 0, { turn: [PI / 2, 0.3, 0] })
        .rope(0.4, C.oak, [1.4, 2.2, 0], [-6, 1.4, 1]),
    'thing-law-book': (p) =>
      p
        .box(8, 1.9, 5.6, C.paper, 0.2, 0.3)
        .box(8.4, 0.3, 6, C.brick)
        .box(8.4, 0.3, 6, C.brick, 0, 2.2)
        .box(0.4, 2.5, 6, C.brick, -4.2)
        .box(4, 0.1, 0.6, C.brass, 0, 2.5, -1.2)
        .box(3, 0.1, 0.4, C.brass, 0, 2.5, 0.4),
    'thing-half-bridge': (p) => {
      p.box(14, 0.2, 5, WATER)
      for (const [x, w] of [
        [-4.6, 4.8],
        [4.6, 4.8],
      ] as const)
        p.box(w, 0.7, 3.4, C.concrete, x, 3.6).box(1.2, 3.6, 3, C.concrete, x * 1.2)
      for (const z of [-1, 1]) p.rope(0.12, C.coral, [-2.2, 4.4, z], [-1, 4.1, z], [-0.4, 4.6, z])
    },
    'thing-cloud': (p) => {
      p.box(13, 0.6, 5, WATER)
      for (const x of [-4, 0, 4]) p.box(3.4, 0.8, 1.4, C.paper, x, 0.6, 0.6, { turn: [0, 0, 0.3] })
      for (const [x, y, r] of [
        [-3, 7, 1.7],
        [0, 7.6, 2.1],
        [3, 7, 1.6],
      ] as const)
        p.ball(r, C.slate, x, y, -0.6)
      p.rope(0.25, C.lamplight, [0.4, 5.6, 0.2], [-0.6, 4.2, 0.2], [0.5, 3.8, 0.2], [-0.4, 2, 0.2])
    },
    'thing-two-chairs': (p) => {
      p.box(9, 0.5, 2.4, C.oak, 0, 3.4, 1.6)
      for (const x of [-4, 4]) p.box(0.5, 3.4, 2, C.oak, x, 0, 1.6)
      chair(chair(p, -2.2, -1.2, C.teal), 2.2, -1.2, C.teal).person(C.brass, SKIN[2], -2.2, 2.4, -1.2, 5.6)
    },
    'thing-tractor': (p) =>
      p
        .box(6, 2.4, 2.4, C.leaf, 1, 2)
        .box(3, 3.4, 2.6, C.daylight, -2.4, 3.4)
        .box(3.6, 0.5, 3, C.leaf, -2.4, 6.8)
        .post(0.25, 2.4, C.iron, 2.4, 4.4)
        .post(2.4, 0.9, C.rubber, -2.6, 1.95, 1.8, FACING)
        .post(2.4, 0.9, C.rubber, -2.6, 1.95, -1.8, FACING)
        .post(1.3, 0.8, C.rubber, 3, 0.9, 1.6, FACING)
        .post(1.3, 0.8, C.rubber, 3, 0.9, -1.6, FACING),
    'thing-window': (p) =>
      p
        .box(8.4, 8, 0.5, C.paper)
        .box(3.4, 6.4, 0.3, C.sky, -2, 0.8, 0.2)
        .box(3.4, 6.4, 0.3, C.iron, 2, 0.8, 0.2)
        .box(0.3, 6.4, 3.2, C.daylight, 3.8, 0.8, 1.9),
    'thing-bucket': (p) => {
      p.post([2.8, 2.1], 4.4, C.steel).post(2.5, 0.2, WATER, 0, 4.3)
      for (const [x, z] of [
        [-0.9, 0.4],
        [0.8, -0.5],
        [0.5, 1],
      ] as const)
        p.box(1.3, 1.2, 1.2, 0xd6ebf2, x, 4, z, { turn: [0.2, x, 0.2] })
    },
  },
  places: {
    'place-music-stand': {
      ground: C.plum,
      draw(p) {
        p.post(0.4, 9, C.iron, -6, 0, -4).box(10, 7, 0.4, C.paper, -6, 8, -4, { turn: [-0.25, 0, 0] })
        for (let i = 0; i < 4; i++) p.box(8, 0.2, 0.2, C.iron, -6, 9.4 + i * 1.4, -3.25 - i * 0.35)
        // A cello
        p.ball(2.6, C.copper, 11, 3, -4)
          .ball(2, C.copper, 11, 6.6, -4)
          .box(0.9, 8, 0.8, C.walnut, 11, 7.4, -4)
          .post(0.2, 1, C.iron, 11, 0, -4)
      },
      moves: grow(
        (p) => p.ball(0.8, C.brass).post(0.2, 3.6, C.brass, 0.7, 0).box(1.6, 0.6, 0.3, C.brass, 1.4, 3.2),
        [1, 11, -4],
        [5, 13.4, -4],
        [17, 12, -4],
      ),
    },
    'place-twin-tiles': {
      ground: C.pine,
      draw: (p) => triangle(p, 8, -4.4, 8, C.teal),
      moves: (add) =>
        add(
          (p) => triangle(p, 0, 0, 8, C.brass),
          (part, t) => part.position.set(-0.1 + t * 0.16, 0, -0.032),
        ),
    },
    'place-two-sizes': {
      ground: C.pine,
      draw: (p) => triangle(triangle(p, -12, -4, 4.6, C.brass), 8, -4, 9.2, C.teal),
    },
    'place-unlike-triangles': {
      ground: C.pine,
      draw(p) {
        const rods = (color: number, ...corners: [number, number, number][]) => {
          for (const [i, from] of corners.entries()) p.rope(0.6, color, from, corners[(i + 1) % 3]!)
        }
        rods(C.brass, [-19, 0.6, -4], [-7, 0.6, -4], [-16, 6, -4])
        rods(C.teal, [3, 0.6, -4], [13, 0.6, -4], [13, 14, -4])
      },
    },
    'place-cable-tower': {
      ground: C.leaf,
      draw(p, { over = 1, under = 3 }) {
        const color = (side: number) => (side === over ? C.coral : side === under ? C.brass : C.steel)
        // The tower, the ground from its foot to the cable, and the cable
        p.box(3, 14, 3, color(1), -10, 0, -5).box(20, 0.6, 2, color(2), 1.5, 0, -5)
        p.rope(0.5, color(3), [-8.6, 13.6, -5], [11.5, 0.6, -5])
      },
      moves: (add, { over = 1, under = 3 }) =>
        grow(
          (p) => p.post([0.1, 2.4], 2.4, over === 1 ? C.coral : under === 1 ? C.brass : C.steel),
          [-10, 14, -5],
        )(add),
    },
    'place-carer': {
      ground: C.mint,
      draw(p, { uniform = 1 }) {
        p.person(UNIFORMS[(uniform - 1) % 3]!, SKIN[(uniform + 1) % 5]!, -8, 0, -4, 13)
        p.box(9, 0.8, 5, C.steel, 6, 7, -4).box(9, 0.6, 5, C.steel, 6, 2, -4)
        for (const x of [2, 10]) p.post(0.3, 7.4, C.iron, x, 0.4, -4).ball(0.7, C.rubber, x, 0.7, -4)
        p.box(3, 2, 2.4, C.paper, 4.4, 7.8, -4).post(0.8, 2.4, C.sky, 8.6, 7.8, -4)
      },
    },
    'place-dawn': {
      ground: C.slate,
      draw(p) {
        p.box(55, 0.6, 2.8, C.leaf, 0, 0, -6.6)
        p.box(11, 7, 5, C.paper, 13, 0, -4)
        p.box(8, 0.7, 5.6, C.brick, 10, 8.4, -4, { turn: [0, 0, 0.7] }).box(
          8,
          0.7,
          5.6,
          C.brick,
          16,
          8.4,
          -4,
          { turn: [0, 0, -0.7] },
        )
        p.box(2, 4, 0.3, C.walnut, 13, 0, -1.5)
        p.post(0.4, 9, C.iron, -2, 0, -4).box(3.4, 0.5, 1, C.iron, -3, 9, -4)
      },
      moves: (add) =>
        add(
          (p) => p.ball(3.4, C.lamplight, 0, 0, 0, GLOW),
          (part, t) => part.position.set(-0.17, 0.04 + t * 0.1, -0.046),
        ),
    },
    'place-van': {
      ground: C.concrete,
      draw(p) {
        // Seen from behind, with its doors open
        p.box(17, 12, 0.6, C.iron, 0, 2, -7).box(17, 0.8, 7, C.steel, 0, 1.6, -4)
        p.box(17, 0.8, 7, C.paper, 0, 13.6, -4)
        for (const s of [-1, 1])
          p.box(0.8, 12, 7, C.paper, s * 8.2, 2, -4)
            .box(7.4, 12, 0.6, C.paper, s * 12.2, 2, -0.6, { turn: [0, s * -0.3, 0] })
            .post(1.1, 1.4, C.rubber, s * 6.4, 0.4, -4, LYING)
      },
      moves: grow(
        (p) => p.box(5, 4.4, 4, C.sandstone).box(0.8, 4.5, 4.1, C.oak),
        [-4.4, 2.4, -4.4],
        [2, 2.4, -4.4],
      ),
    },
    'place-flags': {
      ground: C.leaf,
      draw(p, { many = 0 }) {
        p.post(5, 1.2, C.concrete, -12, 0, -3).post(4.2, 0.2, WATER, -12, 1.1, -3)
        p.rope(0.4, C.daylight, [-12, 1.2, -3], [-10.6, 8, -3], [-9, 9, -3], [-7.8, 6, -3], [-7.4, 1.2, -3])
        for (let i = 0; i < many; i++)
          p.post(0.3, 9, C.iron, 4 + i * 11, 0, -4).box(5, 3, 0.3, C.coral, 6.6 + i * 11, 6, -4)
      },
    },
    'place-congress': {
      ground: C.leaf,
      draw(p) {
        p.box(40, 1.4, 8, C.concrete, 0, 0, -3).box(38, 6, 5, C.paper, 0, 1.4, -4.4)
        columns(p, -17, 17, 10, 5.4, 1.4, -1.4).box(38, 0.8, 7, C.paper, 0, 7.2, -3.8)
        p.post(4.4, 2.4, C.paper, 0, 8, -4)
          .post([1, 4], 4, C.paper, 0, 10.4, -4)
          .post(0.6, 1.8, C.paper, 0, 14.4, -4)
      },
      moves: grow((p) => p.post(0.2, 5, C.iron).box(4, 2.4, 0.2, C.coral, 2.1, 2.6), [-15, 8, -4]),
    },
    'place-white-house': {
      ground: C.leaf,
      draw(p) {
        p.box(34, 9, 5, C.paper, 0, 0, -5).box(35, 0.8, 5.6, C.paper, 0, 9, -5)
        for (const x of [-14, -10, 10, 14])
          for (const y of [1, 5.2]) p.box(1.8, 2.6, 0.2, C.slate, x, y, -2.5)
        p.box(2.4, 5.4, 0.3, C.walnut, 0, 0, -2.45)
        columns(p, -5, 5, 4, 8, 0, -0.6).box(13, 1, 4, C.paper, 0, 8, -1.6)
        p.box(7.4, 0.6, 3.6, C.paper, -3, 10.2, -1.6, { turn: [0, 0, 0.4] }).box(
          7.4,
          0.6,
          3.6,
          C.paper,
          3,
          10.2,
          -1.6,
          { turn: [0, 0, -0.4] },
        )
      },
      moves: grow((p) => p.post(0.2, 5, C.iron).box(4, 2.4, 0.2, C.denim, 2.1, 2.6), [-13, 9.8, -5]),
    },
    'place-court': {
      ground: C.concrete,
      draw(p) {
        for (let i = 0; i < 3; i++) p.box(34 - i * 2, 1, 9 - i * 1.6, C.sandstone, 0, i, -3 - i * 0.6)
        p.box(26, 9, 3, C.sandstone, 0, 3, -5.6)
        columns(p, -11, 11, 6, 9, 3, -2.6).box(27, 1.2, 6, C.sandstone, 0, 12, -4.4)
        // Scales above the door
        p.post(0.3, 4, C.brass, 0, 13.2, -4)
      },
      moves: (add) => {
        for (const side of [-1, 1])
          add(
            (p) =>
              p
                .rope(0.2, C.brass, [0, 0, 0], [side * 4, 0, 0])
                .post([1.5, 0.8], 0.8, C.brass, side * 4, -2.4)
                .post(0.1, 1.8, C.brass, side * 4, -1.7),
            (part, t) => part.position.set(0, 0.17 + side * 0.008 * (1 - t), -0.04),
          )
      },
    },
    'place-courtroom': {
      ground: C.walnut,
      draw(p) {
        p.box(18, 7, 3, C.oak, 0, 0, -3.4)
          .box(4, 4, 2.8, C.oak, 0, 0, -6.4)
          .person(C.iron, SKIN[1], 0, 4, -6.5, 9)
        for (const x of [-15, 15])
          p.box(10, 4, 3, C.pine, x, 0, -1).person(x < 0 ? C.denim : C.plum, SKIN[3], x, 0, -4, 9)
      },
    },
    'place-locked-house': {
      ground: C.leaf,
      draw(p) {
        p.box(20, 9, 6, C.cream, 0, 0, -4)
        p.box(14, 0.8, 6.8, C.brick, -5.4, 11, -4, { turn: [0, 0, 0.6] }).box(
          14,
          0.8,
          6.8,
          C.brick,
          5.4,
          11,
          -4,
          { turn: [0, 0, -0.6] },
        )
        p.box(3.6, 6.4, 0.4, C.walnut, 0, 0, -1)
          .box(3.4, 3, 0.3, C.sky, -6, 3.4, -1)
          .box(3.4, 3, 0.3, C.sky, 6, 3.4, -1)
        p.box(1.4, 1.3, 0.6, C.brass, 1, 2.4, -0.6).ring(0.5, 0.18, C.steel, 1, 3.8, -0.6)
      },
    },
    'place-vitals': {
      ground: C.mint,
      draw(p) {
        p.post(0.6, 7, C.steel, 0, 0, -5).post(3, 0.6, C.iron, 0, 0, -5).box(17, 10, 1.4, C.iron, 0, 6, -5)
        p.box(15, 8, 0.2, C.slate, 0, 7, -4.3)
        p.rope(
          0.25,
          C.mint,
          [-7, 12.4, -4],
          [-3, 12.4, -4],
          [-2, 14, -4],
          [-1, 11, -4],
          [0, 12.4, -4],
          [7, 12.4, -4],
        )
      },
      moves: (add) =>
        add(
          (p) => p.ball(0.8, C.lamplight, 0, 0, 0, GLOW),
          (part, t) => part.position.set(-0.07 + t * 0.14, 0.09, -0.04),
        ),
    },
    'place-speech': {
      ground: C.cream,
      draw(p) {
        p.box(18, 2.4, 6, C.paper, -10, 2, -4)
          .box(11, 0.8, 6.2, C.denim, -6, 4.4, -4)
          .box(0.8, 8, 6, C.walnut, -19.4, 0, -4)
          .box(0.8, 5, 6, C.walnut, -0.8, 0, -4)
        p.ball(1.7, SKIN[2], -16, 5.8, -4)
        p.box(17, 7, 0.8, C.paper, 6, 8.6, -5).box(3.4, 1, 0.8, C.paper, -3.6, 7.6, -5, {
          turn: [0, 0, 0.6],
        })
      },
      moves: (add) => {
        for (let i = 0; i < 3; i++)
          add(
            (p) => p.box(13 - i * 3, 0.6, 0.3, C.iron),
            (part, t) => {
              part.position.set(0.06 - i * 0.015, 0.138 - i * 0.018, -0.045)
              part.scale.setX(Math.max(0.001, t))
            },
          )
      },
    },
    'place-cooler': {
      ground: C.concrete,
      draw(p) {
        p.box(22, 14, 6, C.paper, 0, 0, -4.6)
          .box(9.4, 11, 0.4, C.sky, -5.2, 2, -1.5)
          .box(9.4, 11, 0.4, C.sky, 5.2, 2, -1.5)
        for (const s of [-1, 1]) p.box(0.5, 5, 0.6, C.steel, s * 0.9, 5, -1.1)
        p.box(4.6, 1.8, 1, C.iron, 6, 14, -3).box(6, 5.4, 0.6, C.iron, -6, 14, -3.9)
      },
      moves: (add) =>
        add(
          (p) => {
            for (let i = 0; i < 4; i++)
              p.box(4.4, 0.6, 1.2, C.steel, 0, -0.3, 0, { turn: [0, 0, (i * PI) / 4] })
          },
          (part, t) => {
            part.position.set(-0.06, 0.167, -0.029)
            part.rotation.z = t * PI * 2
          },
        ),
    },
  },
})
