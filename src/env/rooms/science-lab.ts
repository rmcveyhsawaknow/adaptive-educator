import {
  Color,
  CylinderGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  SphereGeometry,
  Vector3,
} from 'three'
import { keepWithoutRoom } from '../interaction/backdrop'
import { FOAM, Particles } from '../effects'
import { fireExtinguisher, firstAidKit } from '../equipment/models'
import { setTableIn } from '../equipment/set-table'
import { buildShop, placed, WALL, type Bay } from '../equipment/shop'
import { COLOR, Kit, SAFETY, SIZE, type Vec3 } from '../look'
import type { SceneModule } from '../registry'
import { table } from './furniture'
import { COVERS } from '../lab/physics'
import { BRING_FORCES } from '../lab/forces-models'
import { lyingOn } from '../lab/model-table'
import { BRING } from '../lab/nature-models'
import { BEAKER, LAB_MODELS } from './science-lab-tools'

const BENCH = SIZE.benchHeight
const { PI } = Math
/** Close enough to read small things on a bench. */
const CLOSE: Bay['view'] = { eye: [0, 1.7, 0.75], target: [0, 1.08, -1.9] }

const LIQUID: Record<string, number> = {
  clear: 0xc4e4ee,
  white: 0xf4f1ea,
  red: 0xc8455a,
  pink: 0xd9789a,
  purple: 0x86536f,
  blue: 0x4b6a94,
  green: 0x3c8f8c,
  yellow: 0xd6a03a,
}

const MILK = new Color(LIQUID.white)

/** Drawers under a dark bench top, as in every bay. */
function counter(kit: Kit, width: number) {
  kit
    .box([width, 0.05, 0.86], COLOR.iron, { at: [0, BENCH - 0.025, -1.95] })
    .box([width - 0.1, BENCH - 0.13, 0.72], COLOR.teal, { at: [0, (BENCH - 0.05) / 2 + 0.03, -1.98] })
  const count = Math.round(width / 0.6)
  const step = (width - 0.1) / count
  for (let i = 0; i < count; i++) {
    const x = -(width - 0.1) / 2 + (i + 0.5) * step
    kit
      .box([step - 0.04, 0.68, 0.02], 0x4a9d99, { at: [x, 0.45, -1.61] })
      .box([0.12, 0.02, 0.03], COLOR.brass, { at: [x, 0.7, -1.595] })
  }
}

function safetyStation(): Bay {
  const hang = (equipment: string, x: number, y: number) => {
    const object = LAB_MODELS.build(equipment)
    object.position.set(x, y, WALL + 0.14)
    return object
  }
  const eyewash = new Kit()
    .cylinder([0.2, 0.1], 0.12, SAFETY.safe, { at: [0, 0, 0.12] })
    .cylinder(0.035, 1, COLOR.steel, { at: [0, -0.54, 0.1], finish: 'metal' })
    .box([0.3, 0.3, 0.02], SAFETY.safe, { at: [0, 0.6, -0.06] })
    .box([0.18, 0.05, 0.012], COLOR.paper, { at: [0, 0.6, -0.045] })
    .box([0.05, 0.18, 0.012], COLOR.paper, { at: [0, 0.6, -0.045] })
  for (const x of [-0.06, 0.06])
    eyewash.cylinder(0.02, 0.08, COLOR.steel, { at: [x, 0.09, 0.12], finish: 'metal' }, 8)
  const aid = firstAidKit()
  aid.position.set(1.35, 1.72, WALL + 0.06)
  return {
    wall: COLOR.mint,
    build(kit) {
      kit.box([2, 0.08, 0.05], COLOR.oak, { at: [-0.05, 2.02, WALL + 0.03] })
      for (const x of [-0.85, -0.05, 0.75])
        kit.cylinder(
          0.012,
          0.12,
          COLOR.steel,
          { at: [x, 2.02, WALL + 0.09], turn: [PI / 2, 0, 0], finish: 'metal' },
          6,
        )
      kit
        .box([1.9, 0.6, 0.4], COLOR.teal, { at: [-0.05, 0.33, WALL + 0.24] })
        .box([2, 0.04, 0.46], COLOR.oak, { at: [-0.05, 0.65, WALL + 0.25] })
      for (const x of [-0.68, -0.05, 0.58])
        kit
          .box([0.6, 0.5, 0.02], 0x4a9d99, { at: [x, 0.35, WALL + 0.445] })
          .box([0.12, 0.02, 0.03], COLOR.brass, { at: [x, 0.52, WALL + 0.46] })
    },
    fixed: {
      'safety-goggles': hang('safety-goggles', -0.85, 1.88),
      'lab-coat': hang('lab-coat', -0.05, 1.56),
      'heat-gloves': hang('heat-gloves', 0.75, 1.8),
      eyewash: placed(eyewash, [-1.4, 1.05, WALL + 0.08]),
      'first-aid-kit': aid,
      'fire-extinguisher': placed(fireExtinguisher(), [1.4, 0.7, WALL + 0.12]),
    },
    bench: { at: [-0.05, 0.67, WALL + 0.25], width: 1.9, depth: 0.4 },
    shadows: [
      { at: [-0.05, 0, WALL + 0.25], size: [2.3, 0.6] },
      { at: [-1.4, 0, WALL + 0.2], size: [0.4, 0.4] },
    ],
    lamp: [0, 2.3, -1.2],
    view: { eye: [0, 1.65, 1.5], target: [0, 1.3, -2.4] },
  }
}

function chemistryBench(): Bay {
  const sink = new Kit()
    .box([0.56, 0.02, 0.46], COLOR.steel, { finish: 'metal' })
    .box([0.46, 0.006, 0.36], COLOR.iron, { at: [0, 0.011, 0] })
    .cylinder(0.018, 0.34, COLOR.steel, { at: [0, 0.17, -0.27], finish: 'metal' })
    .box([0.03, 0.03, 0.2], COLOR.steel, { at: [0, 0.33, -0.18], finish: 'metal' })
  const plate = new Kit()
    .box([0.26, 0.08, 0.3], COLOR.paper, { at: [0, 0.04, 0] })
    .cylinder(0.035, 0.02, COLOR.iron, { at: [-0.05, 0.04, 0.155], turn: [PI / 2, 0, 0] })
    .cylinder(0.1, 0.014, COLOR.iron, { at: [0, 0.088, -0.01], finish: 'metal' }, 20)
  return {
    wall: COLOR.mint,
    build(kit) {
      counter(kit, 3.6)
      kit.box([2.6, 0.04, 0.26], COLOR.oak, { at: [0.2, 1.78, -2.46] })
      const jars = [COLOR.coral, COLOR.brass, COLOR.leaf, COLOR.denim, COLOR.plum, COLOR.teal]
      jars.forEach((color, i) =>
        kit
          .cylinder(0.075, 0.13, color, { at: [-0.8 + i * 0.4, 1.865, -2.45] })
          .cylinder(0.085, 0.22, COLOR.daylight, { at: [-0.8 + i * 0.4, 1.91, -2.45], finish: 'glass' })
          .cylinder(0.088, 0.03, COLOR.oak, { at: [-0.8 + i * 0.4, 2.03, -2.45] }),
      )
    },
    fixed: {
      sink: placed(sink, [-1.12, BENCH + 0.01, -1.95]),
      'hot-plate': placed(plate, [1.02, BENCH, -1.9]),
    },
    bench: { at: [0.02, BENCH, -1.85], width: 1.6, depth: 0.6 },
    shadows: [{ at: [0, 0, -1.95], size: [3.7, 1] }],
    lamp: [0, 2.2, -1.2],
    view: CLOSE,
  }
}

const CYLINDER = { radius: 0.032, height: 0.36, water: 0.16 }

function measuringBench(): Bay {
  const balance = new Kit()
    .box([0.26, 0.06, 0.3], COLOR.paper, { at: [0, 0.03, 0] })
    .box([0.12, 0.034, 0.01], COLOR.iron, { at: [0, 0.032, 0.151] })
    .cylinder(0.03, 0.03, COLOR.steel, { at: [0, 0.07, -0.03], finish: 'metal' })
    .cylinder(0.095, 0.01, COLOR.steel, { at: [0, 0.088, -0.03], finish: 'metal' }, 20)
  const { radius, height } = CYLINDER
  const cylinder = new Kit()
    .cylinder(0.065, 0.014, COLOR.daylight, { at: [0, 0.007, 0] }, 6)
    .cylinder(radius, height, COLOR.daylight, { at: [0, 0.014 + height / 2, 0], finish: 'glass' })
    .ring(radius, 0.003, COLOR.paper, { at: [0, 0.014 + height, 0], turn: [PI / 2, 0, 0] })
  for (let i = 1; i < 11; i++)
    cylinder.box([i % 5 ? 0.014 : 0.026, 0.002, 0.003], COLOR.iron, {
      at: [0, 0.014 + (i * height) / 11, radius],
    })
  return {
    wall: COLOR.mint,
    build(kit) {
      counter(kit, 3.6)
      // A poster of light and heavy blocks of one size
      kit.box([1.3, 0.8, 0.03], COLOR.paper, { at: [0, 1.75, WALL + 0.02] })
      for (const [i, color] of [COLOR.oak, COLOR.steel, COLOR.brass].entries()) {
        kit.box([0.22, 0.22, 0.02], color, { at: [-0.4 + i * 0.4, 1.8, WALL + 0.045] })
        for (let dot = 0; dot <= i * 2; dot++)
          kit.box([0.03, 0.03, 0.02], COLOR.iron, {
            at: [-0.4 + i * 0.4 + (dot - i) * 0.045, 1.55, WALL + 0.045],
          })
      }
    },
    fixed: {
      balance: placed(balance, [-0.85, BENCH, -1.85]),
      'measuring-cylinder': placed(cylinder, [0.85, BENCH, -1.85]),
    },
    slots: { 'measuring-cylinder': [{ at: [0, 0.075, 0] }] },
    bench: { at: [0, BENCH, -1.85], width: 1.3, depth: 0.6 },
    shadows: [{ at: [0, 0, -1.95], size: [3.7, 1] }],
    lamp: [0, 2.2, -1.2],
    view: CLOSE,
  }
}

function circuitBench(): Bay {
  const supply = new Kit()
    .box([0.34, 0.2, 0.26], COLOR.denim, { at: [0, 0.1, 0] })
    .box([0.13, 0.06, 0.01], COLOR.iron, { at: [-0.07, 0.14, 0.131] })
    .cylinder(0.03, 0.02, COLOR.cream, { at: [0.09, 0.14, 0.135], turn: [PI / 2, 0, 0] })
    .cylinder(0.013, 0.02, COLOR.coral, { at: [0.05, 0.045, 0.135], turn: [PI / 2, 0, 0] })
    .cylinder(0.013, 0.02, COLOR.rubber, { at: [0.12, 0.045, 0.135], turn: [PI / 2, 0, 0] })
  const board = new Kit().box([0.86, 0.02, 0.4], COLOR.paper, { at: [0, 0.01, 0] })
  for (const [z, color] of [
    [-0.13, COLOR.coral],
    [0.13, COLOR.denim],
  ] as const)
    board.box([0.78, 0.006, 0.012], color, { at: [0, 0.022, z] })
  for (const x of [-0.27, 0, 0.27])
    for (const side of [-0.093, 0.093])
      board.cylinder(0.014, 0.012, COLOR.brass, { at: [x + side, 0.025, 0], finish: 'metal' }, 8)
  return {
    wall: COLOR.mint,
    build(kit) {
      counter(kit, 3.6)
      // Leads from the supply to the board
      for (const [z, color] of [
        [-0.13, COLOR.coral],
        [0.13, COLOR.rubber],
      ] as const)
        kit.tube(
          [
            [-0.9, BENCH + 0.045, -1.94],
            [-0.76, BENCH + 0.02, -1.86],
            [-0.54, BENCH + 0.03, -2 + z],
          ],
          0.007,
          color,
        )
      // A poster of a loop with a lamp in it
      kit.box([1.3, 0.8, 0.03], COLOR.paper, { at: [0, 1.75, WALL + 0.02] })
      for (const y of [1.5, 2]) kit.box([0.9, 0.02, 0.02], COLOR.iron, { at: [0, y, WALL + 0.045] })
      for (const x of [-0.45, 0.45])
        kit.box([0.02, 0.52, 0.02], COLOR.iron, { at: [x, 1.75, WALL + 0.045] })
      kit.cylinder(0.09, 0.02, COLOR.brass, { at: [0, 2, WALL + 0.05], turn: [PI / 2, 0, 0] })
      kit.box([0.16, 0.1, 0.02], COLOR.coral, { at: [0, 1.5, WALL + 0.05] })
    },
    fixed: {
      'power-supply': placed(supply, [-1, BENCH, -2.05]),
      'circuit-board': placed(board, [-0.15, BENCH, -2]),
    },
    slots: { 'circuit-board': [-0.27, 0, 0.27].map((x) => ({ at: [x, 0.022, 0] })) },
    bench: { at: [0.82, BENCH, -1.85], width: 0.85, depth: 0.75 },
    shadows: [{ at: [0, 0, -1.95], size: [3.7, 1] }],
    lamp: [0, 2.2, -1.2],
    view: CLOSE,
  }
}

/** The track pivots at its low end. */
const TRACK = { length: 1, low: -0.5, height: 0.03 }

function demonstrationTable(): Bay {
  const ramp = new Kit()
    .box([1.2, 0.02, 0.16], COLOR.oak, { at: [0, 0.01, 0] })
    .box([0.03, 0.1, 0.16], COLOR.rubber, { at: [-0.57, 0.06, 0] })
  const stand = new Kit()
    .box([0.3, 0.03, 0.22], COLOR.iron, { at: [0, 0.015, 0] })
    .cylinder(0.012, 1, COLOR.steel, { at: [0.12, 0.52, 0], finish: 'metal' }, 8)
    .box([0.18, 0.02, 0.02], COLOR.iron, { at: [0.04, 1, 0] })
  return {
    wall: COLOR.mint,
    build(kit) {
      table(kit, [0, 0, -1.9], [3.2, BENCH, 0.9], COLOR.oak, COLOR.iron)
      kit
        .box([2.6, 1.1, 0.04], COLOR.oak, { at: [0, 1.85, WALL + 0.01] })
        .box([2.5, 1, 0.03], COLOR.spruce, { at: [0, 1.85, WALL + 0.03] })
        .box([2.5, 0.03, 0.08], COLOR.oak, { at: [0, 1.31, WALL + 0.06] })
    },
    fixed: { ramp: placed(ramp, [-0.4, BENCH, -2]), pendulum: placed(stand, [0.85, BENCH, -2]) },
    slots: { ramp: [{ at: [0, 0, 0] }] },
    bench: { at: [0.1, BENCH, -1.6], width: 1.2, depth: 0.28 },
    shadows: [{ at: [0, 0, -1.9], size: [3.4, 1.1] }],
    lamp: [0, 2.3, -1.2],
    view: CLOSE,
  }
}

function discoveryTable(): Bay {
  return {
    wall: COLOR.mint,
    build(kit) {
      table(kit, [0, 0, -1.8], [3.4, BENCH, 1.1], COLOR.oak, COLOR.iron)
      // A poster of a hill, a tree and the sun
      const flat = [PI / 2, 0, 0] as const
      kit
        .box([1.7, 0.8, 0.03], COLOR.sky, { at: [0, 1.95, WALL + 0.02] })
        .box([1.7, 0.2, 0.02], COLOR.leaf, { at: [0, 1.65, WALL + 0.04] })
        .cylinder(0.11, 0.02, COLOR.lamplight, { at: [0.55, 2.15, WALL + 0.045], turn: flat }, 20)
        .box([0.06, 0.28, 0.02], COLOR.walnut, { at: [-0.45, 1.85, WALL + 0.05] })
        .cylinder(0.17, 0.02, COLOR.spruce, { at: [-0.45, 2.07, WALL + 0.055], turn: flat }, 9)
    },
    fixed: {},
    bench: { at: [0, BENCH, -1.8], width: 2.15, depth: 0.95 },
    shadows: [{ at: [0, 0, -1.8], size: [3.6, 1.3] }],
    lamp: [0, 2.2, -1.1],
    view: { eye: [0, 1.72, 0.12], target: [0, 1.02, -1.8] },
  }
}

/** Where something lies on a model. */
const SEATS: Record<string, Vec3> = { microscope: [-0.13, 0.107, 0.02], 'sample-tester': [0, 0.055, 0.03] }

function physicsTable(): Bay {
  return {
    wall: COLOR.mint,
    build(kit) {
      table(kit, [0, 0, -1.8], [3.4, BENCH, 1.1], COLOR.oak, COLOR.iron)
      // A poster of white light that a prism spreads into colors
      kit.box([1.7, 0.8, 0.03], COLOR.iron, { at: [0, 1.95, WALL + 0.02] })
      kit.box([0.7, 0.02, 0.02], COLOR.paper, { at: [-0.45, 1.93, WALL + 0.045], turn: [0, 0, 0.2] })
      kit.cylinder(0.16, 0.02, COLOR.daylight, { at: [0, 1.97, WALL + 0.045], turn: [PI / 2, 0, 0] }, 3)
      const colors = [0xd8493f, 0xe58a3a, 0xe8c547, 0x5d8a4a, 0x4b6a94, 0x6c4a86]
      for (const [i, color] of colors.entries())
        kit.box([0.72, 0.026, 0.02], color, {
          at: [0.45, 2.02 - i * 0.05, WALL + 0.045],
          turn: [0, 0, 0.08 - i * 0.055],
        })
    },
    fixed: {},
    bench: { at: [0, BENCH, -1.8], width: 2.15, depth: 0.95 },
    shadows: [{ at: [0, 0, -1.8], size: [3.6, 1.3] }],
    lamp: [0, 2.2, -1.1],
    view: { eye: [0, 1.72, 0.12], target: [0, 1.02, -1.8] },
  }
}

const BAYS: Record<string, () => Bay> = {
  'chemistry-bench': chemistryBench,
  'measuring-bench': measuringBench,
  'safety-station': safetyStation,
  'circuit-bench': circuitBench,
  'demonstration-table': demonstrationTable,
  'discovery-table': discoveryTable,
  'physics-table': physicsTable,
}

const INDICATORS: Record<string, Vec3> = {
  'hot-plate': [0.07, 0.04, 0.152],
  'power-supply': [-0.07, 0.05, 0.132],
}

/** A pendulum swings this many times for show, however many were timed. */
const SWINGS_SHOWN = 3

export const create: SceneModule['create'] = async (_context, { bay = '' }, world) => {
  const shop = buildShop(world, {
    bays: BAYS,
    models: LAB_MODELS,
    indicators: INDICATORS,
    ends: COLOR.plaster,
    floor: 0xd5d3c8,
    post: COLOR.plaster,
    tableBay: Object.hasOwn(BAYS, bay) ? bay : 'safety-station',
  })
  const { scene, camera, objects, views, slots } = shop
  const all = (equipment: string) =>
    world.things.flatMap((thing) =>
      thing.equipment === equipment && objects[thing.id]
        ? [{ id: thing.id, object: objects[thing.id] }]
        : [],
    )
  /** Those in their bay. A second one that a lab brings has no model, and is a box on the bench. */
  const fixtures = (equipment: string) => all(equipment).filter(({ object }) => object.name !== 'plain-box')
  const number = (id: string, property: string) => world.value(id, property) as number
  /** Each one brings a part of the scene in line with the world. */
  const follow: ((delta: number, reducedMotion: boolean) => void)[] = []

  const foam = new Particles()
  foam.object.name = 'foam'
  scene.add(keepWithoutRoom(foam.object))
  const point = new Vector3()

  const liquidIn = (object: Object3D, radius: number, base: number) => {
    const liquid = new Mesh(
      new CylinderGeometry(radius, radius, 1, 14).translate(0, 0.5, 0),
      new MeshLambertMaterial({ color: LIQUID.clear }),
    )
    liquid.position.y = base
    liquid.raycast = () => {}
    liquid.userData.resizes = true
    object.add(liquid)
    return liquid
  }

  for (const { id, object } of all('beaker')) {
    const liquid = liquidIn(object, BEAKER.radius * 0.93, 0.007)
    let fizz = number(id, 'fizz')
    const seats = Array.from({ length: world.thing(id).holds?.capacity ?? 0 }, () => new Object3D())
    object.add(...seats)
    slots[id] = seats
    follow.push((_delta, reducedMotion) => {
      for (const { id: cover, equipment } of world.things) {
        const place = world.placeOf(cover)
        if (place.at === 'on' && place.id === id)
          seats[place.slot]!.position.y = equipment === 'beaker-lid' ? BEAKER.height : 0.002
      }
      const volume = number(id, 'volume')
      liquid.visible = volume > 0
      liquid.scale.y = Math.max(0.001, (volume / 250) * (BEAKER.height - 0.012))
      const color = world.value(id, 'color') as string
      const cloudy = world.value(id, 'cloudy') === true
      liquid.material.color.setHex(LIQUID[cloudy && color === 'clear' ? 'white' : color]!)
      // Cornstarch makes any color paler.
      if (cloudy) liquid.material.color.lerp(MILK, 0.45)
      const now = number(id, 'fizz')
      if (now > fizz && !reducedMotion) {
        object.getWorldPosition(point)
        foam.start(FOAM, point.x, point.y + liquid.scale.y + 0.02, point.z, 1.5)
      }
      fizz = now
    })
  }

  for (const { id, object } of fixtures('measuring-cylinder')) {
    const water = liquidIn(object, CYLINDER.radius * 0.92, 0.015)
    const [seat] = slots[id]
    follow.push(() => {
      water.scale.y = (number(id, 'volume') / 50) * CYLINDER.water
      // Oak floats with most of it under water. The rest lies on the bottom.
      const floats = all('oak-rod').some(({ id: rod }) => {
        const place = world.placeOf(rod)
        return place.at === 'on' && place.id === id
      })
      seat.position.y = floats ? water.position.y + water.scale.y - 0.023 : 0.075
    })
  }

  for (const { id, object } of all('bulb')) {
    const glow = new MeshBasicMaterial()
    const filament = new Mesh(new SphereGeometry(0.027, 12, 8), glow)
    filament.position.y = 0.095
    filament.raycast = () => {}
    object.add(filament)
    const [dark, bright] = [new Color(COLOR.iron), new Color(COLOR.lamplight)]
    follow.push(() => {
      // Full brightness at 12 V. The square root keeps a dim bulb visible.
      glow.color.lerpColors(dark, bright, Math.sqrt(number(id, 'voltage') / 12))
    })
  }

  // The weight tilts along with its cart.
  for (const { id, object } of all('cart')) {
    const top = new Object3D()
    top.position.y = 0.068
    object.add(top)
    slots[id] = [top]
  }

  for (const { id, object } of fixtures('ramp')) {
    const pivot = new Group()
    pivot.position.set(TRACK.low, TRACK.height, 0)
    const track = new Kit()
      .box([TRACK.length + 0.04, 0.02, 0.12], COLOR.steel, {
        at: [TRACK.length / 2, 0, 0],
        finish: 'metal',
      })
      .build()
    const post = new Mesh(
      new CylinderGeometry(0.012, 0.012, 1, 8),
      new MeshLambertMaterial({ color: COLOR.iron }),
    )
    const [seat] = slots[id]
    post.userData.resizes = true
    pivot.add(track, seat)
    object.add(pivot, post)
    let runs = number(id, 'runs')
    let ran = Infinity
    follow.push((delta, reducedMotion) => {
      const angle = MathUtils.degToRad(number(id, 'angle'))
      pivot.rotation.z = angle
      const top = TRACK.height + Math.sin(angle) * TRACK.length * 0.92
      post.position.set(TRACK.low + Math.cos(angle) * TRACK.length * 0.92, top / 2, 0)
      post.scale.y = top
      if (runs !== number(id, 'runs')) ran = reducedMotion ? Infinity : 0
      runs = number(id, 'runs')
      ran += delta
      // It speeds up evenly, waits at the end for a moment, and is brought back up.
      const part = ran / number(id, 'time')
      const down = ran > number(id, 'time') + 1 ? 0 : Math.min(1, part * part)
      seat.position.set(TRACK.length * 0.9 - down * 0.8 * TRACK.length, 0.01, 0)
    })
  }

  for (const { id, object } of fixtures('pendulum')) {
    const pivot = new Group()
    pivot.position.set(-0.04, 0.99, 0)
    const string = new Mesh(
      new CylinderGeometry(0.003, 0.003, 1, 5).translate(0, -0.5, 0),
      new MeshLambertMaterial({ color: COLOR.paper }),
    )
    string.userData.resizes = true
    const ball = new Kit().ball(0.035, COLOR.brass, { finish: 'metal' }, 2).build()
    pivot.add(string, ball)
    object.add(pivot)
    let runs = number(id, 'runs')
    let ran = Infinity
    follow.push((delta, reducedMotion) => {
      const length = number(id, 'length') / 100
      string.scale.y = length
      ball.position.y = -length
      if (runs !== number(id, 'runs')) ran = reducedMotion ? Infinity : 0
      runs = number(id, 'runs')
      ran += delta
      const swing = number(id, 'time') / 10
      const left = 1 - ran / (swing * SWINGS_SHOWN)
      pivot.rotation.z = left > 0 ? 0.17 * Math.sin((2 * PI * ran) / swing) * Math.min(1, left * 3) : 0
    })
  }

  for (const [equipment, bring] of Object.entries({ ...BRING, ...BRING_FORCES })) {
    for (const { id, object } of all(equipment)) {
      const read = (property: string) => world.value(id, property)
      const on = () => {
        const thing = lyingOn(world, id)
        return thing && (thing.values ?? {})
      }
      const place = SEATS[equipment]
      if (place) {
        const seat = new Object3D()
        seat.position.set(...place)
        object.add(seat)
        slots[id] = [seat]
      }
      const { controls = [], values } = world.thing(id)
      const draw = bring(object, { read, on, values, everyFrame: (move) => follow.push(move) })
      let seen = ''
      follow.push(() => {
        const now = [...controls.map(({ property }) => read(property)), JSON.stringify(on())].join()
        if (now === seen) return
        seen = now
        draw()
      })
    }
  }

  const setTable = await setTableIn(scene, world, shop, shop.tableAt)
  const update = (delta: number, reducedMotion: boolean) => {
    for (const step of follow) step(delta, reducedMotion)
  }
  update(0, true)
  return {
    scene,
    camera,
    studyAt: shop.tableAt,
    update(frame) {
      const { delta, reducedMotion } = frame
      shop.update()
      setTable(frame)
      update(delta, reducedMotion)
      foam.update(delta)
      if (reducedMotion) foam.object.visible = false
    },
    interaction: {
      world,
      objects,
      views,
      slots,
      closeUps: ['discovery-table', 'physics-table'],
      covers: Object.keys(COVERS).flatMap((cover) => all(cover).map(({ id }) => id)),
    },
  }
}
