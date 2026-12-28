import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Object3D,
} from 'three'
import { COLOR, Kit } from '../look'
import {
  bagOf,
  cubesOf,
  labelsOf,
  layersOf,
  lineOf,
  MATH_TABLE,
  MOST_MARKS,
  SOLIDS,
  sidesOf,
  widthOfShape,
  written,
} from './math-table'
import type { Values } from './outfit'

/** A model that can follow the settings of its thing. It is built as wide as it can get. */
export interface MathModel {
  object: Group
  follow?: (read: (property: string) => number) => void
}

const { PI } = Math
const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`

/** A small cube of the base-ten set, in meters. All pieces keep their true proportions. */
const UNIT = 0.014
const BLOCK_COLOR: Record<number, number> = {
  1: COLOR.brass,
  10: COLOR.teal,
  100: COLOR.coral,
  1000: COLOR.denim,
}

function blocks(values?: Values): Kit {
  const cubes = cubesOf(values)
  const [wide, high, deep] = { 1: [1, 1, 1], 10: [10, 1, 1], 100: [10, 1, 10], 1000: [10, 10, 10] }[cubes]!
  const [w, h, d] = [wide, high, deep].map((count) => count! * UNIT) as [number, number, number]
  const kit = new Kit().add(new BoxGeometry(w, h, d), BLOCK_COLOR[cubes]!, { at: [0, h / 2, 0] })
  const line = 0.0011
  const over = 0.0005
  // Straight edges, as the lines would stick out of cut corners.
  // Lines on the top and the sides show the small cubes.
  for (let i = 1; i < wide!; i++)
    kit.add(new BoxGeometry(line, h + over, d + over), COLOR.iron, { at: [i * UNIT - w / 2, h / 2, 0] })
  for (let i = 1; i < deep!; i++)
    kit.add(new BoxGeometry(w + over, h + over, line), COLOR.iron, { at: [0, h / 2, i * UNIT - d / 2] })
  for (let i = 1; i < high!; i++)
    kit.add(new BoxGeometry(w + over, line, d + over), COLOR.iron, { at: [0, i * UNIT, 0] })
  return kit
}

const COIN_RADIUS: Record<number, number> = { 1: 0.028, 5: 0.031, 10: 0.026, 25: 0.035, 50: 0.043 }

const SHAPE_COLORS = [
  COLOR.plum,
  COLOR.coral,
  COLOR.teal,
  COLOR.brass,
  COLOR.leaf,
  COLOR.denim,
  COLOR.terracotta,
]

function shapePiece(values?: Values): MathModel {
  const sides = sidesOf(values)
  // A flat side is nearest to the learner.
  const turn = sides ? PI / sides : 0
  const color = SHAPE_COLORS[sides ? (sides - 2) % SHAPE_COLORS.length : 0]!
  const object = new Group().add(
    new Kit().cylinder(0.055, 0.012, color, { at: [0, 0.006, 0], turn: [0, turn, 0] }, sides || 32).build(),
  )
  object.children[0]!.scale.x = widthOfShape(values)
  return { object }
}

/** Writing on a flat plate. Tests build models without a browser, which then stay blank. */
function plate(
  width: number,
  depth: number,
  pixels: number,
  write: (context: CanvasRenderingContext2D, scale: number) => void,
  round = false,
): Object3D {
  const material = new MeshBasicMaterial({ color: COLOR.paper })
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    const scale = pixels / Math.max(width, depth)
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(depth * scale)
    const context = canvas.getContext('2d')!
    context.fillStyle = hex(COLOR.paper)
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.translate(canvas.width / 2, canvas.height / 2)
    context.fillStyle = context.strokeStyle = hex(COLOR.iron)
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    write(context, scale)
    material.map = new CanvasTexture(canvas)
    material.map.colorSpace = SRGBColorSpace
    material.color.set(0xffffff)
  }
  const shape = round ? new CircleGeometry(width / 2, 48) : new PlaneGeometry(width, depth)
  return new Mesh(shape.rotateX(-PI / 2), material)
}

function numberLine(values?: Values): MathModel {
  const { from, to, step, count } = lineOf(values)
  const [width, depth, edge] = [1.04, 0.13, 0.04]
  const x = (value: number) => ((value - from) / (to - from) - 0.5) * (width - 2 * edge)
  const object = new Group()
  const strip = plate(width, depth, 1024, (context, scale) => {
    context.lineWidth = 0.004 * scale
    const tick = (value: number, length: number) => {
      context.beginPath()
      context.moveTo(x(value) * scale, -0.025 * scale)
      context.lineTo(x(value) * scale, (length - 0.025) * scale)
      context.stroke()
    }
    context.beginPath()
    context.moveTo(x(from) * scale, -0.025 * scale)
    context.lineTo(x(to) * scale, -0.025 * scale)
    context.stroke()
    if (count <= MOST_MARKS) for (let i = 0; i <= count; i++) tick(from + i * step, 0.014)
    context.font = `600 ${0.03 * scale}px sans-serif`
    for (const value of labelsOf(values)) {
      tick(value, 0.026)
      context.fillText(written(value, values), x(value) * scale, 0.032 * scale)
    }
  })
  strip.position.y = 0.009
  const marker = new Kit()
    .cone(0.013, 0.04, COLOR.coral, { at: [0, 0.03, 0], turn: [PI, 0, 0] }, 12)
    .ball(0.013, COLOR.coral, { at: [0, 0.055, 0] })
    .build()
  marker.position.z = -0.025
  object.add(new Kit().box([width, 0.008, depth], COLOR.pine, { at: [0, 0.004, 0] }).build(), strip, marker)
  return { object, follow: (read) => void (marker.position.x = x(read('at'))) }
}

function clock(): MathModel {
  const radius = 0.15
  const face = plate(
    radius * 1.8,
    radius * 1.8,
    512,
    (context, scale) => {
      context.font = `600 ${0.03 * scale}px sans-serif`
      for (let i = 1; i <= 60; i++) {
        const a = (i / 60) * 2 * PI
        const at = (r: number) => [Math.sin(a) * r * scale, -Math.cos(a) * r * scale] as const
        context.lineWidth = (i % 5 ? 0.0015 : 0.004) * scale
        context.beginPath()
        context.moveTo(...at(0.128))
        context.lineTo(...at(i % 5 ? 0.122 : 0.117))
        context.stroke()
        if (i % 5 === 0) context.fillText(String(i / 5), ...at(0.098))
      }
    },
    true,
  )
  face.position.y = 0.0205
  const hand = (length: number, width: number, height: number) => {
    const pivot = new Group().add(
      new Kit().box([width, 0.004, length], COLOR.iron, { at: [0, height, -length / 2 + 0.012] }).build(),
    )
    return pivot
  }
  const [hours, minutes] = [hand(0.075, 0.012, 0.024), hand(0.118, 0.007, 0.03)]
  const object = new Group().add(
    new Kit()
      .cylinder(radius, 0.02, COLOR.teal, { at: [0, 0.01, 0] }, 40)
      .cylinder(0.009, 0.034, COLOR.brass, { at: [0, 0.018, 0] }, 12)
      .build(),
    face,
    hours,
    minutes,
  )
  return {
    object,
    follow(read) {
      const minute = read('minute')
      minutes.rotation.y = -(minute / 60) * 2 * PI
      // The hour hand moves on while the minutes pass.
      hours.rotation.y = -(((read('hour') % 12) + minute / 60) / 12) * 2 * PI
    },
  }
}

const TILE = 0.036

function tileGrid(values?: Values): MathModel {
  const high = layersOf(values)
  const thick = high > 1 ? TILE : 0.01
  const side = 12 * TILE + 0.03
  const tiles = new InstancedMesh(
    new BoxGeometry(TILE - 0.003, thick - (high > 1 ? 0.003 : 0), TILE - 0.003),
    new MeshLambertMaterial(),
    144 * high,
  )
  const [one, other] = [new Color(COLOR.coral), new Color(COLOR.brass)]
  tiles.frustumCulled = false
  const place = new Matrix4()
  const object = new Group().add(
    new Kit().box([side, 0.012, side], COLOR.pine, { at: [0, 0.006, 0] }).build(),
    tiles,
  )
  return {
    object,
    follow(read) {
      const [rows, columns, layers] = [read('rows'), read('columns'), high > 1 ? read('high') : 1]
      let count = 0
      for (let y = 0; y < layers; y++)
        for (let row = 0; row < rows; row++)
          for (let column = 0; column < columns; column++) {
            tiles.setMatrixAt(
              count,
              place.makeTranslation((column - 5.5) * TILE, 0.012 + (y + 0.5) * thick, (5.5 - row) * TILE),
            )
            // Rows take turns, so they are easy to count.
            tiles.setColorAt(count++, (row + y) % 2 ? other : one)
          }
      tiles.count = count
      tiles.instanceMatrix.needsUpdate = true
      if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true
      tiles.computeBoundingSphere()
    },
  }
}

function balance(values?: Values): MathModel {
  const [arm, height] = [0.24, 0.24]
  const beam = new Group().add(
    new Kit()
      .box([arm * 2, 0.014, 0.02], COLOR.brass)
      .ball(0.018, COLOR.brass, { at: [0, 0, 0] })
      .build(),
  )
  beam.position.y = height
  const pans = [-1, 1].map((side) => {
    const pan = new Group()
    const kit = new Kit().cylinder([0.1, 0.075], 0.014, COLOR.teal, { at: [0, -0.13, 0] }, 24)
    for (const x of [-0.085, 0.085])
      kit.cylinder(
        0.002,
        0.155,
        COLOR.iron,
        { at: [x / 2, -0.063, 0], turn: [0, 0, x > 0 ? 0.6 : -0.6] },
        5,
      )
    const some = (geometry: BufferGeometry, color: number) => {
      const things = new InstancedMesh(geometry, new MeshLambertMaterial({ color }), 12)
      things.frustumCulled = false
      pan.add(things)
      return things
    }
    const bags = some(new IcosahedronGeometry(0.021, 1), COLOR.plum)
    const ones = some(new BoxGeometry(0.018, 0.018, 0.018), COLOR.brass)
    pan.add(kit.build())
    return { side, pan, bags, ones }
  })
  const object = new Group().add(
    new Kit()
      .box([0.26, 0.02, 0.14], COLOR.walnut, { at: [0, 0.01, 0] })
      .cylinder([0.01, 0.016], height, COLOR.walnut, { at: [0, height / 2, 0] }, 12)
      .build(),
    beam,
    ...pans.map(({ pan }) => pan),
  )
  const spot = new Matrix4()
  const fill = (
    things: InstancedMesh,
    count: number,
    columns: number,
    gap: number,
    y: number,
    z: number,
  ) => {
    for (let i = 0; i < count; i++) {
      const layer = Math.floor(i / (columns * 2))
      const inLayer = i % (columns * 2)
      things.setMatrixAt(
        i,
        spot.makeTranslation(
          ((inLayer % columns) - (columns - 1) / 2) * gap,
          y + layer * gap,
          z + (Math.floor(inLayer / columns) - 0.5) * gap,
        ),
      )
    }
    things.count = count
    things.instanceMatrix.needsUpdate = true
    things.computeBoundingSphere()
  }
  const follow = (read: (property: string) => number) => {
    const weight = (side: string) => read(`${side}-bags`) * bagOf(values) + read(`${side}-ones`)
    const difference = weight('left') - weight('right')
    // A small difference shows too, and a large one does not turn the beam over.
    const tilt = Math.sign(difference) * Math.min(0.24, 0.07 + Math.abs(difference) * 0.015)
    beam.rotation.z = tilt
    for (const { side, pan, bags, ones } of pans) {
      const name = side < 0 ? 'left' : 'right'
      pan.position.set(Math.cos(tilt) * arm * side, height + Math.sin(tilt) * arm * side, 0)
      fill(bags, read(`${name}-bags`), 3, 0.036, -0.103, -0.03)
      fill(ones, read(`${name}-ones`), 3, 0.022, -0.114, 0.038)
    }
  }
  // It is as wide as it gets once the pans hang at the beam.
  follow(() => 0)
  return { object, follow }
}

/** A face of a net that turns around one of its edges. `outline` runs along the edge in x and away from it in z. */
interface Hinge {
  at: [x: number, z: number]
  /** Which way it points when it lies flat, in radians around the vertical. */
  toward: number
  outline: [x: number, z: number][]
  /** How far it turns up until the solid is closed. */
  closes: number
  color: number
  /** A face that hangs on the far edge of this one. */
  next?: Omit<Hinge, 'toward'>
}

function face(outline: [number, number][], color: number): Mesh {
  const geometry = new BufferGeometry()
  const points = outline.map(([x, z]) => [x, 0, z])
  const triangles = points.slice(2).flatMap((point, i) => [points[0]!, points[i + 1]!, point])
  geometry.setAttribute('position', new Float32BufferAttribute(triangles.flat(), 3))
  geometry.computeVertexNormals()
  const mesh = new Mesh(geometry, new MeshLambertMaterial({ color, side: DoubleSide }))
  // The outline of something so thin would lie in the face itself. The card below the net has one.
  mesh.userData.resizes = true
  return mesh
}

function net(bottom: [number, number][], hinges: Hinge[]): MathModel {
  const base = face(bottom, COLOR.cream)
  const [wide, deep] = [Math.max(...bottom.map(([x]) => x)) * 2, Math.max(...bottom.map(([, z]) => z)) * 2]
  const card = new Kit().box([wide, 0.004, deep], COLOR.cream, { at: [0, 0.002, 0] }).build()
  const object = new Group().add(card, base)
  base.position.y = 0.005
  const turning: { group: Group; closes: number }[] = []
  const hang = (parent: Object3D, hinge: Omit<Hinge, 'toward'>, toward = 0) => {
    const yaw = new Group()
    yaw.position.set(hinge.at[0], 0, hinge.at[1])
    yaw.rotation.y = toward
    const pitch = new Group().add(face(hinge.outline, hinge.color))
    yaw.add(pitch)
    parent.add(yaw)
    turning.push({ group: pitch, closes: hinge.closes })
    if (hinge.next) hang(pitch, hinge.next)
  }
  for (const hinge of hinges) hang(base, hinge, hinge.toward)
  return {
    object,
    follow(read) {
      for (const { group, closes } of turning) group.rotation.x = (-read('fold') / 100) * closes
    },
  }
}

const SOLID_MODELS: Record<string, () => MathModel> = {
  cube() {
    const s = 0.09
    const square: [number, number][] = [
      [-s / 2, 0],
      [s / 2, 0],
      [s / 2, s],
      [-s / 2, s],
    ]
    return net(
      square.map(([x, z]) => [x, z - s / 2]),
      [0, 1, 2, 3].map((i) => {
        const toward = (i * PI) / 2
        return {
          at: [(Math.sin(toward) * s) / 2, (Math.cos(toward) * s) / 2],
          toward,
          outline: square,
          closes: PI / 2,
          color: i % 2 ? COLOR.teal : COLOR.coral,
          next: i === 2 ? { at: [0, s], outline: square, closes: PI / 2, color: COLOR.brass } : undefined,
        }
      }),
    )
  },
  'square-pyramid'() {
    const [s, h] = [0.11, 0.1]
    const slant = Math.hypot(h, s / 2)
    return net(
      [
        [-s / 2, -s / 2],
        [s / 2, -s / 2],
        [s / 2, s / 2],
        [-s / 2, s / 2],
      ],
      [0, 1, 2, 3].map((i) => {
        const toward = (i * PI) / 2
        return {
          at: [(Math.sin(toward) * s) / 2, (Math.cos(toward) * s) / 2],
          toward,
          outline: [
            [-s / 2, 0],
            [s / 2, 0],
            [0, slant],
          ],
          closes: PI - Math.atan2(h, s / 2),
          color: i % 2 ? COLOR.teal : COLOR.coral,
        }
      }),
    )
  },
  'triangular-prism'() {
    const [long, wide, h] = [0.15, 0.09, 0.075]
    const slant = Math.hypot(h, wide / 2)
    const slope = (sign: number): Hinge => ({
      at: [0, (sign * wide) / 2],
      toward: sign > 0 ? 0 : PI,
      outline: [
        [-long / 2, 0],
        [long / 2, 0],
        [long / 2, slant],
        [-long / 2, slant],
      ],
      closes: PI - Math.atan2(h, wide / 2),
      color: sign > 0 ? COLOR.coral : COLOR.brass,
    })
    const end = (sign: number): Hinge => ({
      at: [(sign * long) / 2, 0],
      toward: (sign * PI) / 2,
      outline: [
        [-wide / 2, 0],
        [wide / 2, 0],
        [0, h],
      ],
      closes: PI / 2,
      color: COLOR.teal,
    })
    return net(
      [
        [-long / 2, -wide / 2],
        [long / 2, -wide / 2],
        [long / 2, wide / 2],
        [-long / 2, wide / 2],
      ],
      [slope(1), slope(-1), end(1), end(-1)],
    )
  },
  cylinder: () => ({
    object: new Kit().cylinder(0.045, 0.1, COLOR.denim, { at: [0, 0.05, 0] }, 32).build(),
  }),
  cone: () => ({ object: new Kit().cone(0.05, 0.11, COLOR.terracotta, { at: [0, 0.055, 0] }, 32).build() }),
  sphere: () => ({ object: new Kit().ball(0.05, COLOR.plum, { at: [0, 0.05, 0] }, 3).build() }),
}

export const isMath = (equipment = ''): boolean => Object.hasOwn(MATH_TABLE, equipment)

export function buildMath(equipment: string, values?: Values): MathModel {
  const build = (): MathModel => {
    if (Object.hasOwn(SOLIDS, equipment)) return SOLID_MODELS[equipment]!()
    switch (equipment) {
      case 'base-ten':
        return { object: blocks(values).build() }
      case 'coin': {
        const cents = values?.cents ?? 1
        const radius = COIN_RADIUS[cents] ?? 0.03
        const color = cents === 1 ? COLOR.terracotta : 0xb9bdc4
        const kit = new Kit()
          .cylinder(radius, 0.007, color, { at: [0, 0.0035, 0], finish: 'metal' }, 28)
          .cylinder(radius * 0.8, 0.002, cents === 1 ? 0xd08a5a : 0xd3d6db, { at: [0, 0.0075, 0] }, 28)
        return { object: kit.build() }
      }
      case 'bill':
        return {
          object: new Kit()
            .box([0.17, 0.003, 0.075], 0x9dbb92, { at: [0, 0.0015, 0] })
            .box([0.155, 0.001, 0.06], 0xc6d6b8, { at: [0, 0.0035, 0] })
            .cylinder(0.022, 0.001, 0x7f9f78, { at: [0, 0.0045, 0] }, 20)
            .build(),
        }
      case 'mat':
        return {
          object: new Kit()
            .box([MAT.width, 0.005, MAT.depth], COLOR.denim, { at: [0, 0.0025, 0] })
            .box([MAT.width - 0.03, 0.002, MAT.depth - 0.03], COLOR.sky, { at: [0, 0.005, 0] })
            .build(),
        }
      case 'shape-piece':
        return shapePiece(values)
      case 'tile-grid':
        return tileGrid(values)
      case 'number-line':
        return numberLine(values)
      case 'clock':
        return clock()
      default:
        return balance(values)
    }
  }
  const model = build()
  model.object.name = equipment
  return model
}

/** The mat, in meters. */
export const MAT = { width: 0.62, depth: 0.42 }
