import {
  BufferAttribute,
  Color,
  Group,
  Mesh,
  MeshLambertMaterial,
  MeshBasicMaterial,
  SphereGeometry,
  type Object3D,
} from 'three'
import type { Model } from '../equipment/models'
import type { Values } from '../equipment/outfit'
import { hex } from '../equipment/plate'
import { COLOR, Kit, type Vec3 } from '../look'
import { arrow, blob, line, screen, standing, type Bring, type Read } from './drawing'
import { bluePace, focalOf, materialOf, RAIL, type FORCES } from './forces'

// How the physics table looks. What moves or changes is added by `bring`, and follows the settings.

const { PI } = Math
type Context = CanvasRenderingContext2D
const RED = '#c8454a'
const BLUE = '#4b6a94'

/** A board on a foot, for a picture that faces the learner. */
const stand = (width: number, height: number): Model =>
  standing((kit) =>
    kit
      .box([width + 0.02, height + 0.02, 0.015], COLOR.walnut, { at: [0, height / 2 + 0.03, -0.009] })
      .box([width * 0.7, 0.02, 0.12], COLOR.walnut, { at: [0, 0.01, -0.01] }),
  )
const board = (
  object: Object3D,
  [width, height]: [number, number],
  draw: (context: Context, w: number, h: number) => void,
) =>
  screen(object, [width, height], [0, height / 2 + 0.03, 0], (context, scale) =>
    draw(context, width * scale, height * scale),
  ).write

/** A bar magnet, red at its north end, which is on the right unless turned. */
const magnet = (kit: Kit, at: Vec3) =>
  kit
    .box([0.06, 0.03, 0.035], 0xc8454a, { at: [at[0] + 0.03, at[1], at[2]] })
    .box([0.06, 0.03, 0.035], COLOR.denim, { at: [at[0] - 0.03, at[1], at[2]] })

const SAMPLE_COLORS: Record<number, number> = {
  1: COLOR.iron,
  2: 0xc9ced2,
  3: COLOR.copper,
  4: COLOR.oak,
  5: COLOR.brass,
  6: COLOR.daylight,
  7: COLOR.rubber,
}

const THREAD = 0.1805
const CLIPS = 30

const LIGHT = { width: 0.36, height: 0.32 }
const LENS = { width: 0.56, height: 0.24 }
const WAVE = { width: 0.56, height: 0.2 }
const CARTS = { width: 0.5, height: 0.28 }
const PUSH = { width: 0.42, height: 0.2 }

export const FORCE_MODELS: Record<keyof typeof FORCES, Model> = {
  'magnet-pair': standing((kit) =>
    magnet(
      kit
        .box([0.5, 0.02, 0.09], COLOR.oak, { at: [0, 0.01, 0] })
        .box([0.02, 0.06, 0.05], COLOR.iron, { at: [-0.235, 0.04, 0] })
        .cylinder(0.004, 0.1, COLOR.iron, { at: [-0.16, 0.07, -0.032] }, 6)
        .box([0.1, 0.055, 0.015], COLOR.iron, { at: [-0.16, 0.13, -0.029] }),
      [-0.16, 0.036, 0],
    ),
  ),
  'material-sample': standing((kit) => kit.box([0.1, 0.02, 0.03], COLOR.paper, { at: [0, 0.01, 0] })),
  'sample-tester': standing((kit) =>
    kit
      .box([0.3, 0.02, 0.18], COLOR.paper, { at: [0, 0.01, 0] })
      .box([0.03, 0.035, 0.03], COLOR.brass, { at: [-0.055, 0.037, 0.03], finish: 'metal' })
      .box([0.03, 0.035, 0.03], COLOR.brass, { at: [0.055, 0.037, 0.03], finish: 'metal' })
      .box([0.06, 0.035, 0.035], COLOR.teal, { at: [-0.09, 0.037, -0.055] })
      .cylinder(0.012, 0.03, COLOR.steel, { at: [0.03, 0.035, -0.055], finish: 'metal' })
      .tube(
        [
          [-0.055, 0.022, 0.03],
          [-0.13, 0.022, 0],
          [-0.12, 0.022, -0.055],
        ],
        0.003,
        COLOR.coral,
      )
      .tube(
        [
          [-0.06, 0.022, -0.055],
          [0.03, 0.022, -0.055],
          [0.1, 0.022, -0.02],
          [0.055, 0.022, 0.03],
        ],
        0.003,
        COLOR.rubber,
      )
      .cylinder(0.005, 0.25, COLOR.iron, { at: [0.14, 0.125, -0.07] }, 6)
      .box([0.012, 0.01, 0.11], COLOR.iron, { at: [0.14, 0.25, -0.02] }),
  ),
  coil: standing((kit) =>
    kit
      .box([0.3, 0.015, 0.16], COLOR.oak, { at: [0, 0.0075, 0] })
      .box([0.02, 0.2, 0.03], COLOR.oak, { at: [-0.1, 0.11, 0] })
      .box([0.02, 0.2, 0.03], COLOR.oak, { at: [0.1, 0.11, 0] })
      .cylinder(0.022, 0.2, COLOR.paper, { at: [0, 0.2, 0], turn: [0, 0, PI / 2] }, 16),
  ),
  'light-box': stand(LIGHT.width, LIGHT.height),
  'lens-bench': stand(LENS.width, LENS.height),
  'wave-spring': stand(WAVE.width, WAVE.height),
  'string-box': standing((kit) =>
    kit
      .box([0.5, 0.06, 0.13], COLOR.oak, { at: [0, 0.03, 0] })
      .cylinder(0.035, 0.004, COLOR.iron, { at: [0, 0.061, 0] }, 20)
      .box([0.012, 0.03, 0.11], COLOR.walnut, { at: [-0.23, 0.075, 0] })
      .box([0.1, 0.055, 0.015], COLOR.iron, { at: [0.17, 0.13, -0.054] })
      .cylinder(0.004, 0.05, COLOR.iron, { at: [0.17, 0.08, -0.054] }, 6),
  ),
  'collision-track': stand(CARTS.width, CARTS.height),
  'insulated-cup': standing((kit) =>
    kit
      .cylinder([0.045, 0.035], 0.1, COLOR.paper, { at: [0, 0.05, 0] }, 20)
      .cylinder(0.039, 0.002, COLOR.sky, { at: [0, 0.1, 0] }, 20)
      .cylinder(0.003, 0.16, COLOR.steel, { at: [0.012, 0.12, 0], finish: 'metal' }, 6)
      .box([0.1, 0.055, 0.015], COLOR.iron, { at: [0.03, 0.22, -0.009] }),
  ),
  'push-box': stand(PUSH.width, PUSH.height),
}

const text = (
  context: Context,
  words: string,
  x: number,
  y: number,
  size: number,
  color = hex(COLOR.iron),
) => {
  context.fillStyle = color
  context.font = `600 ${size}px sans-serif`
  context.fillText(words, x, y)
}

function drawRay(context: Context, w: number, h: number, read: Read) {
  const [piece, inside] = [String(read('piece')), read('from') === 'inside']
  const colors: Record<string, string> = { mirror: '#8b979e', glass: '#cfe4ea', water: '#a9cfe0' }
  const long = h * 0.4
  context.fillStyle = colors[piece]!
  // The surface is level in the middle, with the piece below it.
  context.fillRect(-w / 2, 0, w, piece === 'mirror' ? h * 0.06 : h / 2)
  context.setLineDash([8, 8])
  line(
    context,
    [
      [0, -h * 0.46],
      [0, piece === 'mirror' ? 0 : h * 0.46],
    ],
    '#a59c8c',
    2,
  )
  context.setLineDash([])
  context.strokeStyle = '#a59c8c'
  context.beginPath()
  context.arc(0, 0, long * 0.92, piece === 'mirror' ? PI : 0, 2 * PI)
  context.stroke()
  for (let degrees = -90; degrees <= 90; degrees += 10)
    for (const side of piece === 'mirror' ? [-1] : [-1, 1]) {
      const [x, y] = [Math.sin((degrees * PI) / 180), Math.cos((degrees * PI) / 180) * side]
      const big = degrees % 30 === 0
      line(
        context,
        [
          [x * long * 0.92, y * long * 0.92],
          [x * long * (big ? 1 : 0.97), y * long * (big ? 1 : 0.97)],
        ],
        '#a59c8c',
        2,
      )
      if (big && Math.abs(degrees) !== 90)
        text(context, `${Math.abs(degrees)}`, x * long * 1.1, y * long * 1.1, h * 0.05)
    }
  const at = (degrees: number, side: 1 | -1, up: boolean): [number, number] => {
    const angle = (degrees * PI) / 180
    return [Math.sin(angle) * long * side, -Math.cos(angle) * long * (up ? 1 : -1)]
  }
  const starts = !(inside && piece !== 'mirror')
  const [into, out] = [Number(read('angle')), Number(read('out-angle'))]
  arrow(context, at(into, -1, starts), [0, 0], '#e58a3a', 6)
  // The box that the ray comes from.
  const [boxX, boxY] = at(into, -1, starts)
  context.save()
  context.translate(boxX, boxY)
  context.rotate(Math.atan2(boxY, boxX))
  context.fillStyle = hex(COLOR.iron)
  context.fillRect(-h * 0.02, -h * 0.03, h * 0.07, h * 0.06)
  context.restore()
  const stays = read('path') === 'reflected'
  arrow(context, [0, 0], at(out, 1, stays ? starts : !starts), '#e58a3a', 6)
}

function drawLens(context: Context, w: number, h: number, read: Read, values?: Values) {
  const focal = focalOf(values)
  // 60 cm on the left of the lens and the same on the right.
  const cm = w / 126
  const tall = h * 0.105
  line(
    context,
    [
      [-w / 2, 0],
      [w / 2, 0],
    ],
    '#b9b0a0',
    2,
  )
  context.globalAlpha = 0.6
  if (focal > 0) blob(context, [0, 0, w * 0.016, h * 0.42], '#7fb2c6')
  else {
    context.fillStyle = '#7fb2c6'
    context.beginPath()
    context.moveTo(-w * 0.018, -h * 0.4)
    context.quadraticCurveTo(0, 0, -w * 0.018, h * 0.4)
    context.lineTo(w * 0.018, h * 0.4)
    context.quadraticCurveTo(0, 0, w * 0.018, -h * 0.4)
    context.fill()
  }
  context.globalAlpha = 1
  for (const s of [-1, 1]) blob(context, [s * Math.abs(focal) * cm, 0, 5, 5], hex(COLOR.iron))
  const candle = (x: number, size: number, faint: boolean) => {
    context.globalAlpha = faint ? 0.4 : 1
    line(
      context,
      [
        [x, 0],
        [x, -tall * size],
      ],
      '#c9a45e',
      8,
    )
    blob(context, [x, -tall * size - Math.sign(size) * 9, 6, 10], '#e58a3a')
    context.globalAlpha = 1
  }
  const x = -Number(read('distance')) * cm
  candle(x, 1, false)
  if (read('image') === 'none') return
  const real = read('image') === 'real'
  const [far, size] = [Number(read('image-distance')) * cm, Number(read('size'))]
  const to = real ? far : -far
  if (Math.abs(to) > RAIL * cm + 1) return
  if (real)
    line(
      context,
      [
        [to, -h * 0.42],
        [to, h * 0.42],
      ],
      hex(COLOR.iron),
      4,
    )
  candle(to, real ? -Math.min(size, 4) : Math.min(size, 4), !real)
}

function drawCarts(context: Context, w: number, h: number, read: Read) {
  const meter = w * 0.06
  const cart = (x: number, y: number, mass: number, color: string) => {
    const wide = w * (0.07 + 0.035 * mass)
    context.fillStyle = color
    context.fillRect(x - wide / 2, y - h * 0.1, wide, h * 0.1)
    for (const s of [-1, 1])
      blob(context, [x + s * wide * 0.3, y + h * 0.015, h * 0.025, h * 0.025], hex(COLOR.iron))
    text(context, `${mass} kg`, x, y - h * 0.05, h * 0.055, '#ffffff')
  }
  const row = (y: number, name: string, one: number, two: number, xs: [number, number]) => {
    line(
      context,
      [
        [-w * 0.47, y + h * 0.045],
        [w * 0.47, y + h * 0.045],
      ],
      '#b9b0a0',
      3,
    )
    text(context, name, -w * 0.4, y - h * 0.24, h * 0.06)
    for (const [x, speed, mass, color] of [
      [xs[0], one, Number(read('mass-1')), RED],
      [xs[1], two, Number(read('mass-2')), BLUE],
    ] as const) {
      cart(x, y, mass, color)
      arrow(context, [x, y - h * 0.16], [x + speed * meter, y - h * 0.16], color, 5)
    }
  }
  row(
    -h * 0.1,
    'before',
    Number(read('speed-1')),
    bluePace(Number(read('speed-2')), String(read('way-2'))),
    [-w * 0.18, w * 0.22],
  )
  const together = read('meet') === true && read('bumpers') === 'clay'
  const wide = (mass: string) => w * (0.07 + 0.035 * Number(read(mass)))
  const join = (wide('mass-1') + wide('mass-2')) / 4
  row(
    h * 0.38,
    'after',
    Number(read('after-1')),
    Number(read('after-2')),
    together ? [-join, join] : [-w * 0.18, w * 0.22],
  )
}

/** How a plucked string is shown: so many times slower than in life, or nobody could see it shake. In meters. */
const STRING = { pieces: 16, slower: 60, seconds: 5, wide: 0.035 }

/** The face of a meter. Its case and its foot belong to the model. */
const meter = (object: Object3D, at: Vec3, words: () => string) =>
  screen(object, [0.09, 0.045], at, (context, scale) => text(context, words(), 0, 0, 0.019 * scale))

export const BRING_FORCES: Partial<Record<keyof typeof FORCES, Bring>> = {
  'magnet-pair'(object, { read }) {
    const moving = magnet(new Kit(), [0, 0, 0]).build()
    object.add(moving)
    const shown = meter(object, [-0.16, 0.13, -0.02], () => `${Number(read('force') ?? 0)} N`)
    return () => {
      shown.write()
      // The gap is drawn a little wider than life.
      moving.position.set(-0.1 + Number(read('gap')) * 0.022 + 0.06, 0.036, 0)
      // Its south end is on the left when it is not turned.
      moving.rotation.y = read('facing') === 'south' ? 0 : PI
    }
  },
  'material-sample'(object, { values }) {
    const kind = materialOf(values)
    object.traverse((part) => {
      if (!(part instanceof Mesh) || part.userData.outline) return
      part.material = new MeshLambertMaterial({
        color: SAMPLE_COLORS[kind],
        transparent: kind === 6,
        opacity: kind === 6 ? 0.45 : 1,
      })
    })
    return () => {}
  },
  'sample-tester'(object, { read }) {
    const lamp = new Mesh(new SphereGeometry(0.019, 14, 10), new MeshBasicMaterial())
    lamp.position.set(0.03, 0.068, -0.055)
    const pivot = new Group()
    pivot.position.set(0.14, 0.248, 0.03)
    const hanging = magnet(new Kit(), [0, 0, 0]).build()
    hanging.position.y = -THREAD
    const thread = new Kit().cylinder(0.0015, THREAD, COLOR.paper, { at: [0, -THREAD / 2, 0] }, 5).build()
    pivot.add(thread, hanging)
    object.add(lamp, pivot)
    const [dark, bright] = [new Color(COLOR.iron), new Color(COLOR.lamplight)]
    return () => {
      lamp.material.color.copy(read('lit') ? bright : dark)
      // The thread leans, the magnet stays level, and its end meets the sample.
      pivot.rotation.z = read('clings') ? -Math.asin(0.03 / THREAD) : 0
      hanging.rotation.z = -pivot.rotation.z
    }
  },
  coil(object, { read }) {
    let made: Object3D | undefined
    return () => {
      made?.removeFromParent()
      made?.traverse((part) => part instanceof Mesh && (part.geometry.dispose(), part.material.dispose()))
      const kit = new Kit()
      const loops = Number(read('turns')) / 10
      for (let i = 0; i < loops; i++)
        kit.ring(0.025, 0.0024, COLOR.copper, {
          at: [((i + 0.5) / loops - 0.5) * 0.1, 0.2, 0],
          turn: [0, PI / 2, 0],
        })
      const iron = read('core') === 'iron'
      if (iron) kit.cylinder(0.014, 0.27, COLOR.iron, { at: [0, 0.2, 0], turn: [0, 0, PI / 2] }, 12)
      const clips = Number(read('clips'))
      for (let i = 0; i < CLIPS; i++) {
        const held = i < clips
        const x = ((i * 0.618) % 1) - 0.5
        // Held clips hang from the coil in chains. The others lie in the tray.
        const at: Vec3 = held
          ? [x * 0.1, 0.165 - (i % 3) * 0.022, ((i % 5) - 2) * 0.008]
          : [x * 0.24, 0.018, (((i * 0.37) % 1) - 0.5) * 0.12]
        kit.box(held ? [0.004, 0.022, 0.007] : [0.022, 0.003, 0.007], COLOR.steel, {
          at,
          turn: [0, i, 0],
          finish: 'metal',
        })
      }
      made = kit.build()
      made.traverse((part) => {
        part.userData.resizes = true
        part.castShadow = false
      })
      object.add(made)
    }
  },
  'light-box': (object, { read }) =>
    board(object, [LIGHT.width, LIGHT.height], (context, w, h) => drawRay(context, w, h, read)),
  'lens-bench': (object, { read, values }) =>
    board(object, [LENS.width, LENS.height], (context, w, h) => drawLens(context, w, h, read, values)),
  'wave-spring': (object, { read }) =>
    board(object, [WAVE.width, WAVE.height], (context, w, h) => {
      // The board shows 4 m of spring.
      const [length, high] = [Number(read('wavelength')) || 1, (Number(read('amplitude')) / 10) * h * 0.36]
      line(
        context,
        [
          [-w / 2, 0],
          [w / 2, 0],
        ],
        '#d8d0c0',
        2,
      )
      line(
        context,
        Array.from({ length: 400 }, (_, i) => {
          const at = i / 399
          return [(at - 0.5) * w, Math.sin((at * 4 * 2 * PI) / length) * high]
        }),
        read('spring') === 'tight' ? hex(COLOR.teal) : hex(COLOR.coral),
        6,
      )
      line(
        context,
        [
          [w * 0.2, h * 0.42],
          [w * 0.45, h * 0.42],
        ],
        hex(COLOR.iron),
        3,
      )
      text(context, '1 m', w * 0.15, h * 0.42, h * 0.09)
    }),
  'string-box'(object, { read, everyFrame }) {
    const bridge = new Kit().box([0.012, 0.03, 0.11], COLOR.walnut, { at: [0, 0.075, 0] }).build()
    // In short pieces, so that it can bend.
    const kit = new Kit()
    for (let i = 0; i < STRING.pieces; i++)
      kit.cylinder(
        0.0035,
        1 / STRING.pieces,
        COLOR.iron,
        { at: [(i + 0.5) / STRING.pieces - 0.5, 0, 0], turn: [0, 0, PI / 2] },
        6,
      )
    const string = kit.build()
    const bends: Mesh[] = []
    string.traverse((part) => {
      part.userData.resizes = true
      if (!(part instanceof Mesh)) return
      const { position } = part.geometry.attributes as { position: BufferAttribute }
      const bend = new Float32Array(position.count * 3)
      for (let i = 0; i < position.count; i++) bend[i * 3 + 2] = Math.cos(position.getX(i) * PI)
      part.geometry.morphAttributes.position = [new BufferAttribute(bend, 3)]
      part.geometry.morphTargetsRelative = true
      part.updateMorphTargets()
      bends.push(part)
    })
    object.add(bridge, string)
    const shown = meter(object, [0.17, 0.13, -0.045], () => `${Number(read('pitch') ?? 0)} Hz`)
    let since = Infinity
    let isFirst = true
    everyFrame((delta, still) => {
      since += delta
      const left = still ? 0 : Math.max(0, 1 - since / STRING.seconds)
      const swing = Math.sin((2 * PI * since * Number(read('pitch') ?? 0)) / STRING.slower)
      for (const { morphTargetInfluences } of bends)
        morphTargetInfluences![0] = left ? STRING.wide * left * swing : 0
    })
    return () => {
      shown.write()
      // Every change plucks it.
      if (!isFirst) since = 0
      isFirst = false
      const length = (Number(read('length')) / 60) * 0.45
      bridge.position.x = -0.23 + length
      string.scale.x = length
      string.position.set(-0.23 + length / 2, 0.092, 0)
    }
  },
  'collision-track': (object, { read }) =>
    board(object, [CARTS.width, CARTS.height], (context, w, h) => drawCarts(context, w, h, read)),
  'insulated-cup'(object, { read }) {
    const foam = new Kit().cylinder([0.062, 0.052], 0.085, COLOR.sky, { at: [0, 0.0425, 0] }, 20).build()
    const lid = new Kit().cylinder(0.05, 0.012, COLOR.denim, { at: [0, 0.106, 0] }, 20).build()
    object.add(foam, lid)
    const shown = meter(object, [0.03, 0.22, 0], () => `${Number(read('temperature') ?? 80).toFixed(1)} °C`)
    return () => {
      foam.visible = read('wrap') !== 'none'
      lid.visible = read('wrap') === 'foam-and-a-lid'
      shown.write()
    }
  },
  'push-box': (object, { read }) =>
    board(object, [PUSH.width, PUSH.height], (context, w, h) => {
      const ground = h * 0.28
      const rough = read('ground') === 'rough-wood'
      context.fillStyle = rough ? hex(COLOR.oak) : '#cfe4ea'
      context.fillRect(-w / 2, ground, w, h / 2 - ground)
      if (rough)
        for (let i = 0; i < 30; i++) blob(context, [(i / 29 - 0.5) * w, ground, 6, 5], hex(COLOR.oak))
      const side = h * 0.38
      context.fillStyle = hex(COLOR.brass)
      context.fillRect(-side / 2, ground - side, side, side)
      const middle = ground - side / 2
      const each = w * 0.032
      for (const [property, s] of [
        ['from-left', -1],
        ['from-right', 1],
      ] as const) {
        const size = Number(read(property) ?? 0)
        if (!size) continue
        const edge = (s * side) / 2
        arrow(context, [edge + s * size * each, middle], [edge + s * 4, middle], hex(COLOR.coral), 8)
      }
      const moves = read('moves')
      if (moves === 'no' || moves === undefined) return
      const s = moves === 'right' ? 1 : -1
      arrow(context, [-s * w * 0.1, -h * 0.38], [s * w * 0.1, -h * 0.38], hex(COLOR.teal), 8)
    }),
}
