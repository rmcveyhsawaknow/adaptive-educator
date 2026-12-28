import { Group, Mesh, MeshBasicMaterial, SphereGeometry, type Object3D } from 'three'
import type { Model } from '../equipment/models'
import type { Values } from '../equipment/outfit'
import { hex, plate } from '../equipment/plate'
import { COLOR, Kit, type Vec3 } from '../look'
import { fieldOf, LAYERS, SPECIMENS, specimenOf, type NATURE } from './nature'

// How the discovery table looks. What moves or changes is added by `bring`, and follows the settings.

const { PI } = Math
type Read = (property: string) => string | number | boolean | undefined
type Draw = (context: CanvasRenderingContext2D, scale: number) => void
type Bring = (object: Object3D, look: { read: Read; slide: () => Values | undefined }) => () => void

const standing = (draw: Model['draw']): Model => ({ pose: 'standing', draw })

/** Always the same scatter, so a picture does not jump when it is drawn again. */
function scatter(seed: number) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

/** A picture that faces the learner. */
function screen(
  object: Object3D,
  size: [number, number],
  at: Vec3,
  draw: Draw,
  round = false,
  turn = PI / 2,
) {
  const picture = plate(...size, 512, draw, round)
  picture.position.set(...at)
  picture.rotation.x = turn
  picture.userData.resizes = true
  object.add(picture)
  return picture
}

const line = (
  context: CanvasRenderingContext2D,
  points: number[][],
  color: number | string,
  width: number,
) => {
  context.strokeStyle = typeof color === 'number' ? hex(color) : color
  context.lineWidth = width
  context.lineCap = context.lineJoin = 'round'
  context.beginPath()
  for (const [i, [x, y]] of points.entries()) context[i ? 'lineTo' : 'moveTo'](x!, y!)
  context.stroke()
}
const blob = (
  context: CanvasRenderingContext2D,
  [x, y, wide, high, turn = 0]: number[],
  color: number | string,
) => {
  context.fillStyle = typeof color === 'number' ? hex(color) : color
  context.beginPath()
  context.ellipse(x!, y!, wide!, high!, turn, 0, 2 * PI)
  context.fill()
}

// --- Microscope ---

const VIEW = 0.21
/** One cell, drawn `s` pixels long around the origin. */
const CELLS: Record<number, (context: CanvasRenderingContext2D, s: number) => void> = {
  1(context, s) {
    context.strokeStyle = '#7b5a86'
    context.lineWidth = Math.max(1, s * 0.03)
    context.strokeRect(-s / 2, -s / 6, s, s / 3)
    blob(context, [s * 0.2, 0, s * 0.05, s * 0.05], '#4b3147')
  },
  2(context, s) {
    blob(context, [0, 0, s * 0.45, s * 0.36, 0.4], '#c5d5e6')
    blob(context, [0, 0, s * 0.09, s * 0.08], '#3c5576')
  },
  3(context, s) {
    line(
      context,
      [
        [-s * 0.48, 0],
        [s * 0.48, 0],
      ],
      '#a9bf9a',
      s * 0.34,
    )
    blob(context, [0, 0, s * 0.48, s * 0.17], '#7fa06c')
    blob(context, [s * 0.1, 0, s * 0.09, s * 0.07], '#40583a')
  },
  4(context, s) {
    blob(context, [0, 0, s * 0.45, s * 0.45], '#cf5a55')
    blob(context, [0, 0, s * 0.2, s * 0.2], '#e59a92')
  },
  5(context, s) {
    blob(context, [0, -s * 0.13, s * 0.42, s * 0.16], '#5d8a4a')
    blob(context, [0, s * 0.13, s * 0.42, s * 0.16], '#5d8a4a')
    blob(context, [0, 0, s * 0.24, s * 0.05], '#22331d')
  },
}
const GROUND: Record<number, string> = {
  1: '#efe3f0',
  2: '#f2f5f8',
  3: '#e6efdc',
  4: '#f7e3df',
  5: '#b8d0a4',
}

function drawView(context: CanvasRenderingContext2D, scale: number, read: Read, slide?: Values) {
  const wide = VIEW * scale
  context.fillStyle = '#fbfbf4'
  context.fillRect(-wide, -wide, 2 * wide, 2 * wide)
  if (!slide) return
  const kind = specimenOf(slide)
  const cell = (SPECIMENS[kind]!.size / fieldOf(Number(read('power')))) * wide
  if (!read('sharp')) {
    // Soft patches in place of a filter, which not every browser has.
    context.globalAlpha = 0.25
    const next = scatter(7)
    for (let i = 0; i < 40; i++)
      blob(
        context,
        [(next() - 0.5) * wide, (next() - 0.5) * wide, wide * 0.12, wide * 0.12],
        hex(COLOR.plum),
      )
    context.globalAlpha = 1
    return
  }
  context.fillStyle = GROUND[kind]!
  context.fillRect(-wide, -wide, 2 * wide, 2 * wide)
  const next = scatter(11 + kind)
  // Onion cells lie in rows without a gap. The others have room around them.
  const [stepX, stepY] = kind === 1 ? [cell, cell / 3] : [cell * 1.08, cell * 1.08]
  const [columns, rows] = [Math.ceil(wide / stepX / 2) + 1, Math.ceil(wide / stepY / 2) + 1]
  if ((2 * columns + 1) * (2 * rows + 1) > 4000) {
    for (let i = 0; i < 500; i++)
      blob(context, [(next() - 0.5) * wide, (next() - 0.5) * wide, 1.5, 1.5], 'rgba(70, 60, 70, 0.5)')
    return
  }
  for (let row = -rows; row <= rows; row++)
    for (let column = -columns; column <= columns; column++) {
      context.save()
      const shift = row % 2 ? 0.5 : 0
      const loose = kind === 1 ? 0 : 0.3
      context.translate(
        (column + shift + (next() - 0.5) * loose) * stepX,
        (row + (next() - 0.5) * loose) * stepY,
      )
      if (kind !== 1) context.rotate(next() * PI)
      CELLS[kind]!(context, cell)
      context.restore()
    }
}

// --- Body ---

const BODY: Record<string, (context: CanvasRenderingContext2D, u: number) => void> = {
  bones(context, u) {
    const bone = '#efe6cf'
    blob(context, [0, -7.6 * u, 0.9 * u, 1.1 * u], bone)
    line(
      context,
      [
        [0, -6.4 * u],
        [0, 0.4 * u],
      ],
      bone,
      0.5 * u,
    )
    for (let i = 0; i < 5; i++) {
      const [wide, y] = [(1.3 + 0.12 * i) * u, (-5 + i * 0.65) * u]
      line(
        context,
        [
          [-wide, y + 0.4 * u],
          [0, y],
          [wide, y + 0.4 * u],
        ],
        bone,
        0.22 * u,
      )
    }
    for (const s of [-1, 1]) {
      line(
        context,
        [
          [0, -5.6 * u],
          [s * 2.2 * u, -5.5 * u],
          [s * 2.9 * u, -2.4 * u],
          [s * 3.3 * u, 0.6 * u],
        ],
        bone,
        0.4 * u,
      )
      line(
        context,
        [
          [0, 0.4 * u],
          [s * 1.1 * u, 0.8 * u],
          [s * 1.2 * u, 4.4 * u],
          [s * 1.2 * u, 8.2 * u],
        ],
        bone,
        0.5 * u,
      )
    }
  },
  'heart-and-blood'(context, u) {
    for (const s of [-1, 1]) {
      // The large vein is on the right side of the person, which is on the learner's left.
      const color = s < 0 ? '#4b6a94' : '#c8455a'
      const x = s * 0.18 * u
      line(
        context,
        [
          [x, -7.4 * u],
          [x, 0.6 * u],
          [s * 1.2 * u, 1.6 * u],
          [s * 1.2 * u, 8 * u],
        ],
        color,
        0.28 * u,
      )
      line(
        context,
        [
          [x, -5.2 * u],
          [s * 2.2 * u, -5.2 * u],
          [s * 3.2 * u, 0.4 * u],
        ],
        color,
        0.22 * u,
      )
    }
    // To the learner's right, as the figure faces them.
    blob(context, [0.5 * u, -3.8 * u, 0.85 * u, 1.05 * u, 0.4], '#c8455a')
  },
  breathing(context, u) {
    line(
      context,
      [
        [0, -7 * u],
        [0, -4.8 * u],
        [-1 * u, -4 * u],
      ],
      '#9cc4c9',
      0.4 * u,
    )
    line(
      context,
      [
        [0, -4.8 * u],
        [1 * u, -4 * u],
      ],
      '#9cc4c9',
      0.4 * u,
    )
    for (const s of [-1, 1]) blob(context, [s * 1.1 * u, -3.4 * u, 0.85 * u, 1.8 * u, s * -0.12], '#e59a92')
    line(
      context,
      [
        [-1.9 * u, -1.3 * u],
        [0, -1.8 * u],
        [1.9 * u, -1.3 * u],
      ],
      '#a8553f',
      0.35 * u,
    )
  },
  digestion(context, u) {
    line(
      context,
      [
        [0, -7 * u],
        [0, -2.6 * u],
      ],
      '#e0b67c',
      0.35 * u,
    )
    blob(context, [0.6 * u, -2 * u, 1 * u, 0.65 * u, 0.5], '#e0694f')
    line(
      context,
      [
        [-1.3 * u, 1.3 * u],
        [-1.3 * u, -1 * u],
        [1.3 * u, -1 * u],
        [1.3 * u, 1.3 * u],
        [0, 1.7 * u],
      ],
      '#a8553f',
      0.5 * u,
    )
    line(
      context,
      Array.from({ length: 6 }, (_, i) => [[-0.8, 0.8][i % 2]! * u, (-0.4 + i * 0.28) * u]),
      '#e59a92',
      0.3 * u,
    )
  },
  nerves(context, u) {
    const nerve = '#d6a03a'
    blob(context, [0, -7.7 * u, 0.85 * u, 0.8 * u], '#e59a92')
    line(
      context,
      [
        [0, -7 * u],
        [0, 0.5 * u],
      ],
      nerve,
      0.35 * u,
    )
    for (const s of [-1, 1]) {
      line(
        context,
        [
          [0, -5.6 * u],
          [s * 2.2 * u, -5.2 * u],
          [s * 3.3 * u, 0.8 * u],
        ],
        nerve,
        0.16 * u,
      )
      line(
        context,
        [
          [0, 0.4 * u],
          [s * 1.2 * u, 1.6 * u],
          [s * 1.2 * u, 8.3 * u],
        ],
        nerve,
        0.16 * u,
      )
      for (let i = 0; i < 4; i++)
        line(
          context,
          [
            [0, (-4.4 + i) * u],
            [s * 1.4 * u, (-4 + i) * u],
          ],
          nerve,
          0.1 * u,
        )
    }
  },
}

function drawBody(context: CanvasRenderingContext2D, scale: number, read: Read) {
  const u = 0.0225 * scale
  const skin = '#8fb3c4'
  blob(context, [0, -7.6 * u, 1.2 * u, 1.4 * u], skin)
  line(
    context,
    [
      [0, -6.4 * u],
      [0, -5 * u],
    ],
    skin,
    0.9 * u,
  )
  context.fillStyle = skin
  context.beginPath()
  context.roundRect(-2.1 * u, -5.9 * u, 4.2 * u, 7.6 * u, 1 * u)
  context.fill()
  for (const s of [-1, 1]) {
    line(
      context,
      [
        [s * 2.1 * u, -5.3 * u],
        [s * 2.9 * u, -2.4 * u],
        [s * 3.3 * u, 1 * u],
      ],
      skin,
      1 * u,
    )
    line(
      context,
      [
        [s * 1.2 * u, 1 * u],
        [s * 1.2 * u, 8.6 * u],
      ],
      skin,
      1.5 * u,
    )
  }
  BODY[String(read('system'))]?.(context, u)
}

// --- Food web ---

/** Where each kind stands on the board, in meters from its middle, and who it is eaten by. */
const PLACES: Record<string, [x: number, y: number, eatenBy: string[], color: number]> = {
  grass: [0, 0.13, ['grasshoppers', 'mice'], COLOR.leaf],
  grasshoppers: [-0.13, 0.05, ['frogs'], COLOR.brass],
  mice: [0.12, 0.04, ['snakes', 'hawks'], COLOR.steel],
  frogs: [-0.13, -0.04, ['snakes'], COLOR.teal],
  snakes: [0, -0.07, ['hawks'], COLOR.terracotta],
  hawks: [0.12, -0.13, [], COLOR.walnut],
}

function drawWeb(context: CanvasRenderingContext2D, scale: number, read: Read) {
  const level = (kind: string) => Number(read(`${kind}-level`) ?? 0)
  for (const [kind, [x, y, eaters]] of Object.entries(PLACES))
    for (const eater of eaters) {
      const [toX, toY] = PLACES[eater]!
      const there = level(kind) > 0 && level(eater) > 0
      const far = Math.hypot(toX - x, toY - y)
      const [dx, dy] = [(toX - x) / far, (toY - y) / far]
      // The arrow points to the one that eats, as energy goes that way.
      const [ax, ay] = [toX - dx * 0.042, toY - dy * 0.042]
      const color = there ? hex(COLOR.iron) : '#d8d0c0'
      const at = (px: number, py: number) => [px * scale, py * scale]
      line(context, [at(x + dx * 0.042, y + dy * 0.042), at(ax, ay)], color, 0.003 * scale)
      for (const s of [-1, 1])
        line(
          context,
          [at(ax, ay), at(ax - dx * 0.014 + s * dy * 0.008, ay - dy * 0.014 - s * dx * 0.008)],
          color,
          0.003 * scale,
        )
    }
  context.font = `600 ${0.017 * scale}px sans-serif`
  for (const [kind, [x, y, , color]] of Object.entries(PLACES)) {
    // A larger circle stands for more of them.
    const size = (0.012 + 0.02 * Math.sqrt(level(kind) / 100)) * scale
    if (level(kind)) blob(context, [x * scale, (y - 0.008) * scale, size, size], color)
    else
      line(
        context,
        [
          [(x - 0.012) * scale, (y - 0.02) * scale],
          [(x + 0.012) * scale, (y + 0.004) * scale],
        ],
        '#a59c8c',
        0.003 * scale,
      )
    context.fillStyle = hex(COLOR.iron)
    context.fillText(kind, x * scale, (y + 0.032) * scale)
  }
}

// --- Rocks ---

const ROCK_COLORS = ['#5b4632', '#d9b57f', '#e4ddc6', '#7b838a', '#544a45', '#c99a8e']
const CLIFF = { width: 0.34, height: 0.3, meters: 50 }

function drawCliff(context: CanvasRenderingContext2D, scale: number) {
  const [w, h] = [CLIFF.width * scale, CLIFF.height * scale]
  const y = (depth: number) => (depth / CLIFF.meters - 0.5) * h
  let from = 0
  LAYERS.forEach(({ to, fossil }, i) => {
    const end = Math.min(CLIFF.meters, to)
    context.fillStyle = ROCK_COLORS[i]!
    context.fillRect(-w / 2, y(from), w, y(end) - y(from))
    const next = scatter(31 + i)
    for (let dot = 0; dot < 50; dot++)
      blob(
        context,
        [(next() - 0.5) * w, y(from) + next() * (y(end) - y(from)), 1.5, 1.5],
        'rgba(40, 30, 30, 0.35)',
      )
    const [cx, cy, s] = [w * 0.27, y((from + end) / 2), 0.011 * scale]
    const ink = 'rgba(40, 30, 30, 0.75)'
    if (fossil === 'leaf') {
      blob(context, [cx, cy, 1.6 * s, 0.7 * s, -0.3], ink)
      line(
        context,
        [
          [cx - 2.2 * s, cy + 0.6 * s],
          [cx + 1.4 * s, cy - 0.4 * s],
        ],
        ROCK_COLORS[i]!,
        s * 0.15,
      )
    }
    if (fossil === 'ammonite')
      line(
        context,
        Array.from({ length: 40 }, (_, at) => {
          const angle = at * 0.4
          return [cx + Math.cos(angle) * angle * s * 0.09, cy + Math.sin(angle) * angle * s * 0.09]
        }),
        ink,
        s * 0.3,
      )
    if (fossil === 'fish') {
      blob(context, [cx, cy, 1.6 * s, 0.6 * s], ink)
      line(
        context,
        [
          [cx + 1.4 * s, cy],
          [cx + 2.4 * s, cy - 0.7 * s],
          [cx + 2.4 * s, cy + 0.7 * s],
          [cx + 1.4 * s, cy],
        ],
        ink,
        s * 0.25,
      )
    }
    if (fossil === 'trilobite') {
      blob(context, [cx, cy, 1.5 * s, 0.9 * s], ink)
      for (let rib = -3; rib <= 3; rib++)
        line(
          context,
          [
            [cx + rib * 0.35 * s, cy - 0.7 * s],
            [cx + rib * 0.35 * s, cy + 0.7 * s],
          ],
          ROCK_COLORS[i]!,
          s * 0.1,
        )
    }
    from = end
  })
}

// --- What stands still ---

export const NATURE_MODELS: Record<keyof typeof NATURE, Model> = {
  microscope: standing((kit) =>
    kit
      .box([0.16, 0.025, 0.2], COLOR.paper, { at: [-0.13, 0.0125, 0] })
      .box([0.045, 0.27, 0.05], COLOR.paper, { at: [-0.13, 0.15, -0.075] })
      .box([0.13, 0.012, 0.12], COLOR.iron, { at: [-0.13, 0.1, 0.01] })
      .box([0.05, 0.05, 0.13], COLOR.paper, { at: [-0.13, 0.27, -0.03] })
      .cylinder(0.017, 0.08, COLOR.steel, { at: [-0.13, 0.21, 0.01], finish: 'metal' })
      .cylinder(0.022, 0.08, COLOR.iron, { at: [-0.13, 0.32, -0.02], turn: [0.5, 0, 0] })
      .cylinder(0.026, 0.11, COLOR.iron, { at: [-0.13, 0.13, -0.075], turn: [0, 0, PI / 2] })
      .box([0.03, 0.1, 0.03], COLOR.iron, { at: [0.1, 0.05, -0.02] })
      .box([0.12, 0.015, 0.1], COLOR.iron, { at: [0.1, 0.0075, -0.02] })
      .cylinder(VIEW / 2 + 0.012, 0.02, COLOR.iron, { at: [0.1, 0.19, -0.012], turn: [PI / 2, 0, 0] }, 32),
  ),
  slide: standing((kit) =>
    kit
      .box([0.1, 0.005, 0.036], COLOR.daylight, { at: [0, 0.0025, 0] })
      .box([0.034, 0.003, 0.03], COLOR.plum, { at: [0, 0.006, 0] }),
  ),
  plant: standing((kit) =>
    kit
      .cylinder([0.06, 0.045], 0.09, COLOR.terracotta, { at: [0, 0.045, 0] }, 16)
      .cylinder(0.054, 0.004, COLOR.walnut, { at: [0, 0.09, 0] }, 16)
      .cylinder(0.006, 0.46, COLOR.iron, { at: [0.1, 0.23, -0.04] }, 6)
      .box([0.12, 0.008, 0.012], COLOR.iron, { at: [0.045, 0.46, -0.04] }),
  ),
  'body-model': standing((kit) =>
    kit
      .box([0.26, 0.46, 0.015], COLOR.walnut, { at: [0, 0.25, -0.009] })
      .box([0.2, 0.02, 0.12], COLOR.walnut, { at: [0, 0.01, -0.01] }),
  ),
  'weather-model': standing((kit) =>
    kit
      .box([0.28, 0.02, 0.2], COLOR.iron, { at: [0, 0.01, 0] })
      .box([0.26, 0.012, 0.18], COLOR.leaf, { at: [0, 0.026, 0] })
      .box([0.28, 0.02, 0.2], COLOR.iron, { at: [0, 0.29, 0] })
      .box([0.26, 0.25, 0.18], COLOR.daylight, { at: [0, 0.155, 0], finish: 'glass' }),
  ),
  'stream-table': standing((kit) =>
    kit
      .box([0.6, 0.012, 0.26], COLOR.iron, { at: [0, 0.006, 0] })
      .box([0.03, 0.012, 0.26], COLOR.iron, { at: [-0.28, 0.018, 0] }),
  ),
  'rock-layers': standing((kit) =>
    kit
      .box([CLIFF.width + 0.02, CLIFF.height, 0.1], COLOR.sandstone, {
        at: [0, CLIFF.height / 2 + 0.015, -0.052],
      })
      .box([CLIFF.width + 0.04, 0.015, 0.16], COLOR.walnut, { at: [0, 0.0075, -0.03] }),
  ),
  'orbit-model': standing((kit) =>
    kit
      .cylinder(0.21, 0.015, COLOR.iron, { at: [0, 0.0075, 0] }, 40)
      .ring(0.17, 0.003, COLOR.brass, { at: [0, 0.017, 0], turn: [PI / 2, 0, 0] })
      .cylinder(0.006, 0.1, COLOR.steel, { at: [0, 0.06, 0], finish: 'metal' }, 6),
  ),
  'food-web': standing((kit) =>
    kit
      .box([0.42, 0.39, 0.015], COLOR.oak, { at: [0, 0.205, -0.009] })
      .box([0.3, 0.02, 0.12], COLOR.oak, { at: [0, 0.01, -0.01] }),
  ),
}

// --- What follows the settings ---

const LEAF: Record<string, number> = { green: COLOR.leaf, yellow: 0xc9c36a, brown: 0x8a6a45 }

export const BRING: Partial<Record<keyof typeof NATURE, Bring>> = {
  microscope(object, { read, slide }) {
    const view = screen(
      object,
      [VIEW, VIEW],
      [0.1, 0.19, 0],
      (context, scale) => drawView(context, scale, read, slide()),
      true,
    )
    return view.write
  },
  plant(object, { read }) {
    const lamp = new Mesh(new SphereGeometry(0.03, 14, 10), new MeshBasicMaterial())
    lamp.position.set(0, 0.44, -0.04)
    lamp.userData.resizes = true
    let grown: Object3D | undefined
    object.add(lamp)
    return () => {
      lamp.material.color.set(Number(read('light')) ? COLOR.lamplight : COLOR.iron)
      grown?.removeFromParent()
      grown?.traverse((part) => part instanceof Mesh && part.geometry.dispose())
      const color = LEAF[String(read('color'))]!
      // A plant without water droops.
      const droop = color === LEAF.brown ? 1.1 : 0.35
      const high = Number(read('height')) * 0.0105 * (color === LEAF.brown ? 0.75 : 1)
      const kit = new Kit().cylinder(0.004, high, color, { at: [0, 0.09 + high / 2, 0] }, 6)
      const leaves = Number(read('leaves'))
      for (let i = 0; i < leaves; i++) {
        const turn = (i % 2) * PI + Math.floor(i / 2) * 1.2
        const up = 0.09 + high * (1 - (Math.floor(i / 2) * 2) / Math.max(4, leaves + 2))
        kit.cone(
          0.017,
          0.055,
          color,
          {
            at: [Math.cos(turn) * 0.027, up - (droop - 0.35) * 0.02, -Math.sin(turn) * 0.027],
            turn: [0, turn, -PI / 2 - droop + 0.35 * 2],
          },
          5,
        )
      }
      grown = kit.build()
      grown.traverse((part) => {
        part.userData.resizes = true
        part.castShadow = false
      })
      object.add(grown)
    }
  },
  'body-model'(object, { read }) {
    return screen(object, [0.24, 0.44], [0, 0.25, 0], (context, scale) => drawBody(context, scale, read))
      .write
  },
  'weather-model'(object, { read }) {
    const sky = screen(object, [0.25, 0.24], [0, 0.155, 0], (context, scale) => {
      const [w, h] = [0.25 * scale, 0.24 * scale]
      const kind = String(read('sky'))
      const wet = Number(read('humidity') ?? 0) / 100
      context.fillStyle =
        { clear: '#a9d4ea', hazy: '#bccfd6', cloudy: '#b9c8d0', rain: '#8d9ca6', snow: '#c3ccd3' }[kind] ??
        '#a9d4ea'
      context.fillRect(-w / 2, -h / 2, w, h)
      if (kind === 'clear' || kind === 'hazy')
        blob(context, [w * 0.28, -h * 0.28, w * 0.09, w * 0.09], kind === 'clear' ? '#ffd08a' : '#e3dcc6')
      else
        for (let i = 0; i < 9; i++)
          blob(
            context,
            [((i % 5) - 2) * w * 0.17, -h * (0.3 - (i % 3) * 0.05), w * 0.12, h * 0.07 * (0.6 + wet)],
            kind === 'rain' ? '#66727b' : '#f4f6f7',
          )
      const next = scatter(5)
      if (kind !== 'rain' && kind !== 'snow') return
      const many = 20 + 6 * Math.min(20, Number(read('fallen') ?? 0))
      for (let i = 0; i < many; i++) {
        const [x, y] = [(next() - 0.5) * w * 0.9, (next() * 0.62 - 0.12) * h]
        if (kind === 'snow') blob(context, [x, y, 4, 4], '#ffffff')
        else
          line(
            context,
            [
              [x, y],
              [x - 3, y + 14],
            ],
            '#3f6f94',
            2.5,
          )
      }
    })
    return sky.write
  },
  'stream-table'(object, { read }) {
    // The tray turns around its low end.
    const tray = new Group()
    tray.position.set(0.29, 0.02, 0)
    tray.add(new Kit().box([0.58, 0.05, 0.25], COLOR.steel, { at: [-0.29, 0.025, 0] }).build())
    const post = new Kit().box([0.02, 1, 0.2], COLOR.iron, { at: [0, 0.5, 0] }).build()
    post.userData.resizes = true
    post.traverse((part) => (part.userData.resizes = true))
    object.add(tray, post)
    const sand = screen(
      tray,
      [0.56, 0.23],
      [-0.29, 0.0515, 0],
      (context, scale) => {
        const [w, h] = [0.56 * scale, 0.23 * scale]
        context.fillStyle = hex(COLOR.sandstone)
        context.fillRect(-w / 2, -h / 2, w, h)
        const eroded = Number(read('eroded') ?? 0)
        const deep = Math.sqrt(eroded / 1000)
        const next = scatter(17)
        const planted = read('cover') === 'plants'
        blob(context, [w * 0.5, 0, w * 0.12, h * 0.5], '#6fa3b8')
        blob(context, [w * 0.38, 0, w * 0.16 * deep, h * 0.42 * Math.min(1, deep * 1.3)], '#c49a5f')
        const path = (from: number) =>
          Array.from({ length: 40 }, (_, i) => {
            const along = from + (i / 39) * (0.86 - from)
            return [(along - 0.48) * w, Math.sin(along * 14) * h * 0.13 * Math.min(1, deep * 1.2)]
          })
        if (eroded) line(context, path(0), '#a67c46', 8 + deep * h * 0.36)
        if (eroded) line(context, path(0), '#6fa3b8', 4 + deep * h * 0.12)
        if (planted)
          for (let i = 0; i < 90; i++) {
            const [x, y] = [(next() * 0.8 - 0.48) * w, (next() - 0.5) * h * 0.95]
            if (Math.abs(y) > h * 0.12) blob(context, [x, y, 5, 5], hex(COLOR.leaf))
          }
      },
      false,
      0,
    )
    return () => {
      const angle = (Number(read('slope')) * PI) / 180
      tray.rotation.z = -angle
      const top = 0.02 + Math.sin(angle) * 0.54
      post.position.set(0.29 - Math.cos(angle) * 0.54, 0, 0)
      post.scale.y = top
      sand.write()
    }
  },
  'rock-layers'(object, { read }) {
    screen(object, [CLIFF.width, CLIFF.height], [0, CLIFF.height / 2 + 0.015, 0], drawCliff)
    const drill = new Kit()
      .cylinder(0.006, CLIFF.height, COLOR.steel, { at: [0, CLIFF.height / 2, 0], finish: 'metal' }, 8)
      .cone(0.011, 0.024, COLOR.coral, { at: [0, -0.004, 0], turn: [PI, 0, 0] }, 8)
      .box([0.05, 0.03, 0.03], COLOR.coral, { at: [0, CLIFF.height, 0] })
      .build()
    object.add(drill)
    return () => {
      const down = Number(read('depth')) / CLIFF.meters
      drill.position.set(-0.08, 0.015 + CLIFF.height * (1 - down) + 0.012, 0.016)
    }
  },
  'orbit-model'(object, { read }) {
    const sun = new Mesh(
      new SphereGeometry(0.045, 20, 14),
      new MeshBasicMaterial({ color: COLOR.lamplight }),
    )
    sun.position.y = 0.13
    const earth = new Group()
    // Half day and half night: the light side always faces the lamp.
    const ball = (radius: number, light: number) => {
      const whole = new Group()
      for (const [from, color] of [
        [0, light],
        [PI, COLOR.iron],
      ] as const)
        whole.add(new Mesh(new SphereGeometry(radius, 16, 12, from, PI), new MeshBasicMaterial({ color })))
      return whole
    }
    const day = ball(0.026, 0x5b9bc4)
    const axis = new Kit()
      .cylinder(0.002, 0.075, COLOR.paper, {}, 5)
      .cylinder(0.0275, 0.003, COLOR.leaf, {}, 20)
      .build()
    // The north end leans the same way in space all year long.
    axis.rotation.z = (23.44 * PI) / 180
    const moon = ball(0.009, COLOR.paper)
    earth.add(day, axis, moon)
    earth.position.y = 0.13
    object.add(sun, earth)
    /** Turns a ball so that its light half points along `angle`, seen from above. */
    const face = (half: Object3D, angle: number) => (half.rotation.y = angle + PI / 2)
    return () => {
      // On December 21 the Earth is where its north end leans away from the lamp.
      const around = PI + (Number(read('day')) / 365.25) * 2 * PI
      earth.position.set(Math.cos(around) * 0.17, 0.13, -Math.sin(around) * 0.17)
      const toSun = around + PI
      face(day, toSun)
      // At new moon it stands between the Earth and the Sun.
      const place = toSun + (Number(read('moon-day')) / 29.53) * 2 * PI
      moon.position.set(Math.cos(place) * 0.05, 0, -Math.sin(place) * 0.05)
      face(moon, toSun)
    }
  },
  'food-web'(object, { read }) {
    return screen(object, [0.4, 0.37], [0, 0.205, 0], (context, scale) => drawWeb(context, scale, read))
      .write
  },
}
