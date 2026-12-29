import { COLOR } from '../look'
import type { Picture } from './pictures'
import { hex } from './plate'

// Draws the pictures of picture cards. Each is a few flat shapes, in a square from −1 to 1 with y going down.

const { PI, cos, sin } = Math
type Point = readonly [x: number, y: number]

const YELLOW = '#f0c04a'
const PINK = '#eeb3b0'
const NIGHT = '#33425c'
const WATER = '#7fb0c6'
const DARK = COLOR.iron

class Pen {
  readonly #context: CanvasRenderingContext2D
  constructor(context: CanvasRenderingContext2D) {
    this.#context = context
  }

  #fill(color: number | string) {
    this.#context.fillStyle = typeof color === 'number' ? hex(color) : color
    this.#context.fill()
    return this
  }
  /** An oval, or a part of one from one angle to another. */
  oval(
    x: number,
    y: number,
    wide: number,
    high: number,
    color: number | string,
    turn = 0,
    from = 0,
    to = 2 * PI,
  ) {
    this.#context.beginPath()
    this.#context.ellipse(x, y, wide, high, turn, from, to)
    return this.#fill(color)
  }
  /** A rectangle from its middle. */
  box(x: number, y: number, width: number, height: number, color: number | string, round = 0.04) {
    this.#context.beginPath()
    this.#context.roundRect(x - width / 2, y - height / 2, width, height, round)
    return this.#fill(color)
  }
  shape(points: readonly Point[], color: number | string) {
    this.#context.beginPath()
    for (const [x, y] of points) this.#context.lineTo(x, y)
    this.#context.closePath()
    return this.#fill(color)
  }
  line(points: readonly Point[], color: number | string, width = 0.07) {
    this.#context.beginPath()
    for (const [x, y] of points) this.#context.lineTo(x, y)
    return this.#stroke(color, width)
  }
  arc(
    x: number,
    y: number,
    radius: number,
    from: number,
    to: number,
    color: number | string,
    width = 0.07,
  ) {
    this.#context.beginPath()
    this.#context.arc(x, y, radius, from, to)
    return this.#stroke(color, width)
  }
  #stroke(color: number | string, width: number) {
    this.#context.strokeStyle = typeof color === 'number' ? hex(color) : color
    this.#context.lineWidth = width
    this.#context.lineCap = this.#context.lineJoin = 'round'
    this.#context.stroke()
    return this
  }
  eye(x: number, y: number, size = 0.05) {
    return this.oval(x, y, size, size, DARK)
  }
  /** A leaf from one end to the other. */
  leaf([ax, ay]: Point, [bx, by]: Point, color: number | string = COLOR.leaf, wide = 0.35) {
    const [dx, dy] = [bx - ax, by - ay]
    const [mx, my] = [(ax + bx) / 2, (ay + by) / 2]
    this.#context.beginPath()
    this.#context.moveTo(ax, ay)
    this.#context.quadraticCurveTo(mx - dy * wide, my + dx * wide, bx, by)
    this.#context.quadraticCurveTo(mx + dy * wide, my - dx * wide, ax, ay)
    return this.#fill(color)
  }
  curve(points: readonly Point[], color: number | string, width: number) {
    this.#context.beginPath()
    const [first, ...rest] = points
    this.#context.moveTo(...first!)
    for (let i = 0; i + 1 < rest.length; i += 2)
      this.#context.quadraticCurveTo(...rest[i]!, ...rest[i + 1]!)
    return this.#stroke(color, width)
  }
}

const ground = (pen: Pen, y = 0.35) => pen.box(0, (y + 1) / 2, 2, 1 - y, COLOR.oak, 0)
const cloud = (pen: Pen, y: number, color: number | string) =>
  pen
    .oval(-0.4, y + 0.06, 0.32, 0.26, color)
    .oval(0.02, y - 0.12, 0.38, 0.36, color)
    .oval(0.44, y + 0.06, 0.3, 0.26, color)
    .box(0, y + 0.18, 1.1, 0.28, color, 0.14)
const night = (pen: Pen) => pen.box(0, 0, 1.9, 1.9, NIGHT, 0.1)
const star = (x: number, y: number, size: number) =>
  Array.from({ length: 10 }, (_, i): Point => {
    const far = i % 2 ? size * 0.42 : size
    return [x + sin((i * PI) / 5) * far, y - cos((i * PI) / 5) * far]
  })
const wheels = (pen: Pen, y: number, ...xs: number[]) => {
  for (const x of xs) pen.oval(x, y, 0.19, 0.19, DARK).oval(x, y, 0.08, 0.08, COLOR.steel)
  return pen
}

const DRAW: Record<Picture, (pen: Pen) => unknown> = {
  apple: (pen) =>
    pen
      .line(
        [
          [0, -0.35],
          [0.08, -0.75],
        ],
        COLOR.walnut,
        0.09,
      )
      .leaf([0.1, -0.6], [0.6, -0.8])
      .oval(-0.24, 0.12, 0.42, 0.55, '#c8463c')
      .oval(0.24, 0.12, 0.42, 0.55, '#c8463c')
      .oval(-0.34, -0.06, 0.09, 0.16, '#e58a7c', 0.4),
  ball: (pen) =>
    pen
      .oval(0, 0, 0.75, 0.75, COLOR.coral)
      .oval(0, 0, 0.42, 0.75, COLOR.denim)
      .oval(0, 0, 0.16, 0.75, YELLOW)
      .oval(0, -0.72, 0.1, 0.05, COLOR.paper),
  banana: (pen) =>
    pen
      .curve(
        [
          [-0.7, -0.35],
          [-0.35, 0.65],
          [0.7, 0.2],
        ],
        '#dfae35',
        0.42,
      )
      .curve(
        [
          [-0.68, -0.38],
          [-0.35, 0.5],
          [0.68, 0.14],
        ],
        YELLOW,
        0.3,
      )
      .line(
        [
          [-0.72, -0.5],
          [-0.76, -0.68],
        ],
        COLOR.walnut,
        0.13,
      )
      .oval(0.86, 0.13, 0.05, 0.08, COLOR.walnut),
  bed: (pen) =>
    pen
      .box(-0.82, 0.08, 0.12, 1.1, COLOR.walnut)
      .box(0.82, 0.3, 0.12, 0.66, COLOR.walnut)
      .box(0, 0.36, 1.6, 0.14, COLOR.walnut)
      .box(0, 0.16, 1.54, 0.28, COLOR.paper)
      .box(0.22, 0.1, 1.08, 0.42, COLOR.denim, 0.1)
      .oval(-0.56, -0.08, 0.2, 0.12, '#dcd3bf'),
  bee: (pen) => {
    pen.oval(-0.08, -0.42, 0.22, 0.38, '#cfe0e6', -0.4).oval(0.26, -0.42, 0.22, 0.38, '#cfe0e6', 0.4)
    pen.oval(0.05, 0.1, 0.62, 0.4, YELLOW)
    for (const x of [-0.12, 0.14, 0.4])
      pen.line(
        [
          [x, -0.24 + Math.abs(x) * 0.12],
          [x, 0.44 - Math.abs(x) * 0.12],
        ],
        DARK,
        0.12,
      )
    pen.oval(-0.55, 0.06, 0.24, 0.24, DARK).oval(-0.62, 0, 0.05, 0.05, COLOR.paper)
    pen
      .line(
        [
          [-0.6, -0.15],
          [-0.75, -0.42],
        ],
        DARK,
        0.05,
      )
      .line(
        [
          [-0.5, -0.15],
          [-0.52, -0.45],
        ],
        DARK,
        0.05,
      )
  },
  bell: (pen) =>
    pen
      .arc(0, -0.66, 0.12, 0, 2 * PI, COLOR.brass, 0.08)
      .oval(0, 0.62, 0.15, 0.15, COLOR.walnut)
      .oval(0, -0.1, 0.42, 0.46, COLOR.brass, 0, PI, 2 * PI)
      .shape(
        [
          [-0.42, -0.12],
          [0.42, -0.12],
          [0.5, 0.3],
          [0.72, 0.52],
          [-0.72, 0.52],
          [-0.5, 0.3],
        ],
        COLOR.brass,
      )
      .line(
        [
          [-0.5, 0.32],
          [0.5, 0.32],
        ],
        '#a87a22',
        0.05,
      ),
  bird: (pen) =>
    pen
      .shape(
        [
          [0.4, 0.05],
          [0.95, -0.2],
          [0.9, 0.2],
        ],
        '#3a5678',
      )
      .line(
        [
          [-0.05, 0.4],
          [-0.05, 0.8],
        ],
        COLOR.brass,
        0.06,
      )
      .line(
        [
          [0.15, 0.4],
          [0.15, 0.8],
        ],
        COLOR.brass,
        0.06,
      )
      .oval(0.08, 0.12, 0.56, 0.4, COLOR.denim)
      .oval(-0.4, -0.25, 0.3, 0.3, COLOR.denim)
      .shape(
        [
          [-0.66, -0.34],
          [-0.95, -0.2],
          [-0.66, -0.12],
        ],
        YELLOW,
      )
      .oval(0.2, 0.1, 0.32, 0.18, '#3a5678', 0.3)
      .eye(-0.46, -0.3),
  boat: (pen) =>
    pen
      .box(0, 0.75, 1.9, 0.4, WATER)
      .line(
        [
          [0, 0.3],
          [0, -0.85],
        ],
        COLOR.walnut,
        0.07,
      )
      .shape(
        [
          [0.07, -0.8],
          [0.07, 0.1],
          [0.65, 0.1],
        ],
        COLOR.coral,
      )
      .shape(
        [
          [-0.07, -0.6],
          [-0.07, 0.1],
          [-0.5, 0.1],
        ],
        COLOR.cream,
      )
      .shape(
        [
          [-0.8, 0.22],
          [0.8, 0.22],
          [0.5, 0.62],
          [-0.5, 0.62],
        ],
        COLOR.walnut,
      ),
  book: (pen) => {
    pen.shape(
      [
        [0, -0.36],
        [-0.9, -0.52],
        [-0.9, 0.5],
        [0, 0.66],
        [0.9, 0.5],
        [0.9, -0.52],
      ],
      COLOR.teal,
    )
    pen.shape(
      [
        [0, -0.4],
        [-0.8, -0.55],
        [-0.8, 0.38],
        [0, 0.54],
      ],
      '#ffffff',
    )
    pen.shape(
      [
        [0, -0.4],
        [0.8, -0.55],
        [0.8, 0.38],
        [0, 0.54],
      ],
      '#ece6d8',
    )
    for (const s of [-1, 1])
      for (let row = 0; row < 4; row++)
        pen.line(
          [
            [s * 0.15, -0.2 + row * 0.18],
            [s * 0.65, -0.29 + row * 0.18],
          ],
          COLOR.steel,
          0.045,
        )
  },
  box: (pen) =>
    pen
      .shape(
        [
          [-0.7, -0.3],
          [0, -0.05],
          [0, 0.75],
          [-0.7, 0.45],
        ],
        COLOR.pine,
      )
      .shape(
        [
          [0.7, -0.3],
          [0, -0.05],
          [0, 0.75],
          [0.7, 0.45],
        ],
        COLOR.oak,
      )
      .shape(
        [
          [-0.7, -0.3],
          [0, -0.58],
          [0.7, -0.3],
          [0, -0.05],
        ],
        '#ecca97',
      )
      .shape(
        [
          [-0.43, -0.41],
          [-0.27, -0.47],
          [0.43, -0.2],
          [0.27, -0.14],
        ],
        COLOR.cream,
      )
      .shape(
        [
          [0.43, -0.2],
          [0.27, -0.14],
          [0.27, 0.1],
          [0.43, 0.04],
        ],
        COLOR.cream,
      ),
  bread: (pen) => {
    pen.box(0, 0.22, 1.5, 0.66, COLOR.oak, 0.12)
    for (const x of [-0.5, 0, 0.5]) pen.oval(x, -0.1, 0.34, 0.32, COLOR.oak)
    for (const x of [-0.5, 0, 0.5])
      pen.line(
        [
          [x - 0.1, -0.2],
          [x + 0.12, 0],
        ],
        COLOR.cream,
        0.08,
      )
  },
  bus: (pen) => {
    pen.box(0, -0.02, 1.76, 0.94, '#e2ab3a', 0.12)
    for (const x of [-0.62, -0.22, 0.18, 0.58]) pen.box(x, -0.18, 0.3, 0.32, '#cfe3ea')
    pen.box(0, 0.16, 1.76, 0.06, DARK, 0)
    wheels(pen, 0.48, -0.5, 0.5)
  },
  car: (pen) => {
    pen.shape(
      [
        [-0.5, 0],
        [-0.28, -0.42],
        [0.3, -0.42],
        [0.58, 0],
      ],
      '#c8463c',
    )
    pen.shape(
      [
        [-0.36, -0.02],
        [-0.21, -0.32],
        [-0.02, -0.32],
        [-0.02, -0.02],
      ],
      '#cfe3ea',
    )
    pen.shape(
      [
        [0.42, -0.02],
        [0.25, -0.32],
        [0.06, -0.32],
        [0.06, -0.02],
      ],
      '#cfe3ea',
    )
    pen.box(0, 0.16, 1.8, 0.4, '#c8463c', 0.14).oval(-0.84, 0.1, 0.06, 0.08, YELLOW)
    wheels(pen, 0.36, -0.48, 0.5)
  },
  carrot: (pen) =>
    pen
      .leaf([0.3, -0.35], [0.3, -0.95])
      .leaf([0.3, -0.35], [0.72, -0.85])
      .leaf([0.32, -0.33], [0.9, -0.5])
      .shape(
        [
          [0.02, -0.4],
          [0.42, -0.02],
          [-0.72, 0.78],
        ],
        '#df7f33',
      )
      .oval(0.22, -0.21, 0.27, 0.27, '#df7f33')
      .line(
        [
          [0.02, -0.12],
          [0.14, 0],
        ],
        '#b85f1f',
        0.05,
      )
      .line(
        [
          [-0.22, 0.12],
          [-0.08, 0.25],
        ],
        '#b85f1f',
        0.05,
      ),
  cat: (pen) => {
    for (const s of [-1, 1]) {
      pen.shape(
        [
          [s * 0.62, -0.05],
          [s * 0.58, -0.8],
          [s * 0.08, -0.4],
        ],
        '#d98a3d',
      )
      pen.shape(
        [
          [s * 0.5, -0.25],
          [s * 0.49, -0.6],
          [s * 0.24, -0.38],
        ],
        PINK,
      )
    }
    pen.oval(0, 0.1, 0.68, 0.6, '#d98a3d')
    for (const s of [-1, 1]) {
      pen.oval(s * 0.27, -0.02, 0.1, 0.13, COLOR.paper).eye(s * 0.27, -0.01, 0.065)
      pen
        .line(
          [
            [s * 0.3, 0.24],
            [s * 0.88, 0.14],
          ],
          DARK,
          0.03,
        )
        .line(
          [
            [s * 0.3, 0.32],
            [s * 0.88, 0.38],
          ],
          DARK,
          0.03,
        )
      pen.arc(s * 0.1, 0.3, 0.1, 0, PI, DARK, 0.04)
    }
    pen.shape(
      [
        [-0.09, 0.17],
        [0.09, 0.17],
        [0, 0.28],
      ],
      '#a8504a',
    )
    for (const x of [-0.15, 0, 0.15])
      pen.line(
        [
          [x, -0.47],
          [x, -0.28],
        ],
        '#a9612a',
        0.06,
      )
  },
  cloud: (pen) => cloud(pen, 0, '#a9b6bc'),
  cup: (pen) =>
    pen
      .arc(0.5, 0.08, 0.26, -PI / 2, PI / 2, COLOR.teal, 0.12)
      .shape(
        [
          [-0.6, -0.45],
          [0.5, -0.45],
          [0.38, 0.62],
          [-0.48, 0.62],
        ],
        COLOR.teal,
      )
      .oval(-0.05, -0.45, 0.55, 0.14, '#2f7371')
      .oval(-0.05, -0.43, 0.45, 0.09, COLOR.walnut),
  dog: (pen) => {
    pen.oval(0, 0.05, 0.56, 0.62, '#a8754a')
    for (const s of [-1, 1]) pen.oval(s * 0.58, 0, 0.2, 0.48, COLOR.walnut, s * -0.2)
    pen.oval(0, 0.36, 0.34, 0.28, '#e6cda9').oval(0, 0.22, 0.14, 0.1, DARK)
    pen
      .line(
        [
          [0, 0.3],
          [0, 0.42],
        ],
        DARK,
        0.04,
      )
      .arc(-0.1, 0.42, 0.1, 0, PI, DARK, 0.04)
      .arc(0.1, 0.42, 0.1, 0, PI, DARK, 0.04)
    pen.eye(-0.22, -0.12, 0.075).eye(0.22, -0.12, 0.075)
  },
  drum: (pen) => {
    pen
      .shape(
        [
          [-0.7, -0.15],
          [0.7, -0.15],
          [0.7, 0.55],
          [-0.7, 0.55],
        ],
        COLOR.coral,
      )
      .oval(0, 0.55, 0.7, 0.2, COLOR.coral)
    pen.line(
      [
        [-0.68, 0],
        [-0.35, 0.6],
        [0, 0.15],
        [0.35, 0.6],
        [0.68, 0],
      ],
      COLOR.cream,
      0.05,
    )
    pen.oval(0, -0.15, 0.72, 0.22, COLOR.brass).oval(0, -0.15, 0.62, 0.17, COLOR.paper)
    for (const s of [-1, 1])
      pen
        .line(
          [
            [s * 0.1, -0.2],
            [s * 0.75, -0.8],
          ],
          COLOR.walnut,
          0.07,
        )
        .oval(s * 0.1, -0.2, 0.08, 0.07, COLOR.walnut)
  },
  duck: (pen) =>
    pen
      .shape(
        [
          [0.4, 0.2],
          [0.9, -0.12],
          [0.72, 0.4],
        ],
        YELLOW,
      )
      .oval(0.12, 0.3, 0.62, 0.36, YELLOW)
      .oval(-0.36, -0.28, 0.3, 0.3, YELLOW)
      .shape(
        [
          [-0.42, 0],
          [-0.12, -0.1],
          [0, 0.3],
          [-0.4, 0.3],
        ],
        YELLOW,
      )
      .shape(
        [
          [-0.62, -0.34],
          [-0.95, -0.2],
          [-0.6, -0.14],
        ],
        COLOR.terracotta,
      )
      .oval(0.22, 0.24, 0.32, 0.18, '#d9a530', -0.2)
      .eye(-0.42, -0.34)
      .box(0, 0.75, 1.9, 0.36, WATER),
  egg: (pen) =>
    pen
      .oval(0, 0.14, 0.52, 0.56, '#ffffff')
      .oval(0, -0.02, 0.46, 0.72, '#ffffff')
      .oval(-0.16, -0.22, 0.09, 0.18, COLOR.cream, 0.3)
      .arc(0, 0.14, 0.53, 0.2, PI - 0.2, '#d8cfbc', 0.04),
  fish: (pen) => {
    pen.shape(
      [
        [0.4, 0],
        [0.92, -0.42],
        [0.8, 0],
        [0.92, 0.42],
      ],
      COLOR.terracotta,
    )
    pen.shape(
      [
        [-0.2, -0.3],
        [0.1, -0.68],
        [0.3, -0.25],
      ],
      COLOR.terracotta,
    )
    pen.leaf([-0.95, 0], [0.6, 0], '#e08b4b', 0.62).arc(-0.75, 0, 0.42, -0.7, 0.7, '#a85a2a', 0.04)
    pen
      .shape(
        [
          [-0.05, 0.08],
          [0.25, 0.3],
          [0.18, 0],
        ],
        COLOR.terracotta,
      )
      .eye(-0.55, -0.1, 0.06)
  },
  flower: (pen) => {
    pen
      .line(
        [
          [0, 0],
          [0, 0.95],
        ],
        COLOR.leaf,
        0.08,
      )
      .leaf([0, 0.8], [0.55, 0.45])
      .leaf([0, 0.7], [-0.55, 0.35])
    for (let i = 0; i < 6; i++)
      pen.oval(sin((i * PI) / 3) * 0.34, -0.3 - cos((i * PI) / 3) * 0.34, 0.22, 0.22, '#d9849a')
    pen.oval(0, -0.3, 0.2, 0.2, YELLOW)
  },
  frog: (pen) => {
    for (const s of [-1, 1]) {
      pen.oval(s * 0.62, 0.45, 0.28, 0.2, '#4a7439', s * 0.5).oval(s * 0.36, -0.42, 0.22, 0.22, COLOR.leaf)
      pen.oval(s * 0.36, -0.45, 0.14, 0.14, COLOR.paper).eye(s * 0.36, -0.45, 0.075)
    }
    pen.oval(0, 0.12, 0.66, 0.52, COLOR.leaf).arc(0, 0, 0.4, 0.35, PI - 0.35, '#35542a', 0.05)
    pen
      .line(
        [
          [-0.32, 0.72],
          [-0.5, 0.75],
        ],
        '#4a7439',
        0.12,
      )
      .line(
        [
          [0.32, 0.72],
          [0.5, 0.75],
        ],
        '#4a7439',
        0.12,
      )
  },
  hat: (pen) =>
    pen
      .oval(0, 0.36, 0.9, 0.2, COLOR.oak)
      .shape(
        [
          [-0.5, 0.32],
          [-0.4, -0.4],
          [0.4, -0.4],
          [0.5, 0.32],
        ],
        COLOR.oak,
      )
      .oval(0, -0.38, 0.4, 0.14, COLOR.oak)
      .shape(
        [
          [-0.5, 0.32],
          [-0.47, 0.08],
          [0.47, 0.08],
          [0.5, 0.32],
        ],
        COLOR.denim,
      ),
  house: (pen) =>
    pen
      .box(0.42, -0.6, 0.16, 0.4, COLOR.walnut)
      .box(0, 0.3, 1.2, 1, COLOR.cream)
      .shape(
        [
          [-0.82, -0.12],
          [0, -0.85],
          [0.82, -0.12],
        ],
        COLOR.brick,
      )
      .box(-0.25, 0.48, 0.34, 0.64, COLOR.teal)
      .oval(-0.14, 0.5, 0.03, 0.03, YELLOW)
      .box(0.3, 0.26, 0.36, 0.36, '#cfe3ea')
      .line(
        [
          [0.3, 0.08],
          [0.3, 0.44],
        ],
        COLOR.walnut,
        0.04,
      )
      .line(
        [
          [0.12, 0.26],
          [0.48, 0.26],
        ],
        COLOR.walnut,
        0.04,
      ),
  key: (pen) =>
    pen
      .arc(-0.5, 0, 0.26, 0, 2 * PI, COLOR.brass, 0.15)
      .line(
        [
          [-0.22, 0],
          [0.8, 0],
        ],
        COLOR.brass,
        0.14,
      )
      .line(
        [
          [0.72, 0],
          [0.72, 0.3],
        ],
        COLOR.brass,
        0.13,
      )
      .line(
        [
          [0.46, 0],
          [0.46, 0.24],
        ],
        COLOR.brass,
        0.13,
      ),
  kite: (pen) => {
    pen.curve(
      [
        [0.02, 0.35],
        [-0.3, 0.6],
        [0, 0.75],
        [0.3, 0.88],
        [0.1, 0.98],
      ],
      DARK,
      0.04,
    )
    pen
      .shape(
        [
          [0, -0.9],
          [0.5, -0.3],
          [0, 0.4],
        ],
        COLOR.coral,
      )
      .shape(
        [
          [0, -0.9],
          [-0.5, -0.3],
          [0, 0.4],
        ],
        COLOR.teal,
      )
    pen
      .line(
        [
          [0, -0.88],
          [0, 0.38],
        ],
        COLOR.cream,
        0.04,
      )
      .line(
        [
          [-0.48, -0.3],
          [0.48, -0.3],
        ],
        COLOR.cream,
        0.04,
      )
    for (const [x, y] of [
      [-0.14, 0.6],
      [0.14, 0.82],
    ] as const)
      pen.shape(
        [
          [x - 0.12, y - 0.09],
          [x + 0.12, y + 0.09],
          [x + 0.12, y - 0.09],
          [x - 0.12, y + 0.09],
        ],
        YELLOW,
      )
  },
  leaf: (pen) => {
    pen.leaf([-0.6, 0.6], [0.75, -0.75], COLOR.leaf, 0.42).line(
      [
        [-0.85, 0.85],
        [0.55, -0.55],
      ],
      '#3f6331',
      0.05,
    )
    for (const at of [-0.3, 0, 0.28])
      pen
        .line(
          [
            [at, -at],
            [at + 0.02, -at - 0.34],
          ],
          '#3f6331',
          0.035,
        )
        .line(
          [
            [at, -at],
            [at + 0.34, -at - 0.02],
          ],
          '#3f6331',
          0.035,
        )
  },
  moon: (pen) => night(pen).oval(-0.05, 0, 0.62, 0.62, '#f3e3a6').oval(0.2, -0.12, 0.56, 0.56, NIGHT),
  nest: (pen) => {
    for (const x of [-0.32, 0, 0.32]) pen.oval(x, -0.02 - (x ? 0 : 0.08), 0.2, 0.28, '#bcd8dc')
    pen.oval(0, 0.08, 0.82, 0.62, COLOR.walnut, 0, 0, PI)
    for (let i = 0; i < 9; i++)
      pen.line(
        [
          [-0.75 + i * 0.15, 0.12 + (i % 3) * 0.12],
          [-0.4 + i * 0.13, 0.22 + ((i * 2) % 3) * 0.09],
        ],
        i % 2 ? COLOR.oak : '#5a3a22',
        0.05,
      )
    pen.line(
      [
        [-0.85, 0.1],
        [0.85, 0.1],
      ],
      COLOR.oak,
      0.07,
    )
  },
  pig: (pen) => {
    for (const s of [-1, 1])
      pen.shape(
        [
          [s * 0.2, -0.42],
          [s * 0.66, -0.72],
          [s * 0.58, -0.14],
        ],
        '#d9918e',
      )
    pen.oval(0, 0.06, 0.66, 0.6, PINK).oval(0, 0.2, 0.28, 0.2, '#d9918e')
    pen.oval(-0.1, 0.2, 0.05, 0.08, '#8f4f4d').oval(0.1, 0.2, 0.05, 0.08, '#8f4f4d')
    pen
      .eye(-0.28, -0.12, 0.065)
      .eye(0.28, -0.12, 0.065)
      .arc(0, 0.36, 0.16, 0.4, PI - 0.4, '#8f4f4d', 0.04)
  },
  rain: (pen) => {
    cloud(pen, -0.35, '#8a979e')
    for (const [x, y] of [
      [-0.5, 0.2],
      [-0.15, 0.35],
      [0.2, 0.2],
      [0.52, 0.35],
      [-0.35, 0.65],
      [0.02, 0.75],
      [0.38, 0.65],
    ] as const)
      pen.line(
        [
          [x + 0.05, y],
          [x - 0.04, y + 0.18],
        ],
        COLOR.denim,
        0.08,
      )
  },
  rainbow: (pen) => {
    for (const [i, color] of ['#c8463c', '#df7f33', YELLOW, COLOR.leaf, COLOR.denim, COLOR.plum].entries())
      pen.arc(0, 0.5, 0.88 - i * 0.1, PI, 2 * PI, color, 0.105)
    for (const s of [-1, 1])
      pen.oval(s * 0.62, 0.55, 0.32, 0.18, '#ffffff').oval(s * 0.5, 0.46, 0.16, 0.16, '#ffffff')
  },
  rock: (pen) =>
    pen
      .shape(
        [
          [-0.88, 0.6],
          [-0.7, -0.05],
          [-0.25, -0.5],
          [0.2, -0.32],
          [0.45, 0.2],
          [0.42, 0.6],
        ],
        '#8d938f',
      )
      .shape(
        [
          [-0.7, -0.05],
          [-0.25, -0.5],
          [0.2, -0.32],
          [-0.2, 0],
        ],
        '#abb0ab',
      )
      .shape(
        [
          [0.18, 0.6],
          [0.3, 0.2],
          [0.62, 0.08],
          [0.9, 0.35],
          [0.88, 0.6],
        ],
        '#6f7673',
      )
      .shape(
        [
          [0.3, 0.2],
          [0.62, 0.08],
          [0.9, 0.35],
          [0.55, 0.32],
        ],
        '#8d938f',
      ),
  seed: (pen) =>
    ground(pen, -0.35)
      .leaf([-0.3, 0.42], [0.3, 0.12], COLOR.cream, 0.45)
      .line(
        [
          [-0.14, 0.32],
          [0.12, 0.2],
        ],
        COLOR.walnut,
        0.04,
      ),
  snake: (pen) =>
    pen
      .curve(
        [
          [0.85, 0.6],
          [0.55, 0.2],
          [0.25, 0.5],
          [-0.1, 0.85],
          [-0.4, 0.45],
          [-0.65, 0],
          [-0.1, 0],
          [0.5, 0],
          [0.3, -0.35],
          [0.1, -0.6],
          [-0.25, -0.5],
        ],
        COLOR.leaf,
        0.2,
      )
      .oval(-0.35, -0.5, 0.24, 0.17, COLOR.leaf)
      .line(
        [
          [-0.58, -0.5],
          [-0.82, -0.46],
        ],
        '#c8463c',
        0.04,
      )
      .eye(-0.4, -0.56, 0.045),
  snow: (pen) => {
    cloud(pen, -0.35, '#a9b6bc')
    for (const [x, y] of [
      [-0.45, 0.32],
      [0.02, 0.45],
      [0.48, 0.32],
      [-0.25, 0.78],
      [0.3, 0.8],
    ] as const)
      for (let i = 0; i < 3; i++) {
        const [dx, dy] = [cos((i * PI) / 3) * 0.13, sin((i * PI) / 3) * 0.13]
        pen.line(
          [
            [x - dx, y - dy],
            [x + dx, y + dy],
          ],
          '#7fa3b8',
          0.045,
        )
      }
  },
  sock: (pen) => {
    pen
      .line(
        [
          [-0.05, -0.55],
          [-0.05, 0.25],
          [-0.42, 0.52],
        ],
        COLOR.coral,
        0.52,
      )
      .box(-0.05, -0.72, 0.58, 0.24, COLOR.cream)
    for (const y of [-0.35, -0.08])
      pen.line(
        [
          [-0.28, y],
          [0.18, y],
        ],
        COLOR.cream,
        0.09,
      )
  },
  sprout: (pen) =>
    ground(pen)
      .line(
        [
          [0, 0.38],
          [0, -0.15],
        ],
        COLOR.leaf,
        0.09,
      )
      .leaf([0, -0.1], [0.62, -0.5])
      .leaf([0, -0.1], [-0.62, -0.5]),
  star: (pen) => night(pen).shape(star(0, 0.05, 0.72), YELLOW),
  sun: (pen) => {
    for (let i = 0; i < 12; i++)
      pen.line(
        [
          [sin((i * PI) / 6) * 0.62, cos((i * PI) / 6) * 0.62],
          [sin((i * PI) / 6) * 0.88, cos((i * PI) / 6) * 0.88],
        ],
        YELLOW,
        0.1,
      )
    pen.oval(0, 0, 0.48, 0.48, YELLOW)
  },
  tree: (pen) =>
    pen
      .shape(
        [
          [-0.13, 0.92],
          [-0.09, 0.1],
          [0.09, 0.1],
          [0.13, 0.92],
        ],
        COLOR.walnut,
      )
      .oval(-0.34, 0, 0.38, 0.36, COLOR.leaf)
      .oval(0.34, 0, 0.38, 0.36, COLOR.leaf)
      .oval(0, -0.4, 0.46, 0.46, '#6b9a56'),
  umbrella: (pen) => {
    pen
      .line(
        [
          [0, -0.85],
          [0, 0.62],
        ],
        COLOR.walnut,
        0.07,
      )
      .arc(0.14, 0.62, 0.14, 0, PI, COLOR.walnut, 0.07)
    pen
      .oval(0, 0.05, 0.88, 0.78, COLOR.plum, 0, PI, 2 * PI)
      .oval(0, 0.05, 0.32, 0.78, '#a5718c', 0, PI, 2 * PI)
    for (const x of [-0.6, 0, 0.6]) pen.oval(x, 0.06, 0.28, 0.1, COLOR.paper, 0, PI, 2 * PI)
  },
}

/** Draws in the middle, `size` wide and high. */
export function drawPicture(context: CanvasRenderingContext2D, picture: Picture, size: number): void {
  context.save()
  context.scale(size / 2, size / 2)
  DRAW[picture](new Pen(context))
  context.restore()
}
