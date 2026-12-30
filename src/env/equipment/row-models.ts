import { BoxGeometry, Group, Mesh, type Object3D } from 'three'
import type { World } from '../interaction/world'
import { COLOR, Kit } from '../look'
import type { BoardModel, Frame } from './board-models'
import { wordOf } from './arranging'
import { plate } from './plate'
import { nameFor, sign } from './sign'
import { writing } from './writing'

// A train that carries words, letters and toys, and a press that prints what lies in it. Both are rows.

const { PI, min, max } = Math
/** Shorter than a rack, so that everything on the table can be larger. */
export const LONG = 0.92

/** Goes from 0 to 1 once the lab has found the row right, and back when something in it changes. */
function whenRight(world: World, id: string, seconds: number, act: (t: number) => void) {
  let now = 0
  act(0)
  return ({ delta, reducedMotion }: Frame) => {
    const goal = world.isRight(id) ? 1 : 0
    if (now === goal) return
    now = reducedMotion ? goal : goal ? min(1, now + delta / seconds) : 0
    act(now)
  }
}
const quiet = <T extends Object3D>(part: T): T => {
  // An outline would grow and move with it.
  part.traverse(({ userData }) => (userData.resizes = true))
  return part
}

/** The highlight goes around the whole thing, because it would hide small parts. */
function outlined(part: Group, [width, depth]: [number, number], x = 0): Group {
  quiet(part)
  const first = part.children.find((child) => child instanceof Mesh)
  if (first) {
    first.userData.resizes = false
    first.userData.rim = new BoxGeometry(width, 0.012, depth).translate(x, 0.006, 0)
  }
  return part
}

/** The words of a block as they stand in a text. A block can have more to say than fits on it. */
export function printedWords(names: string[]): string {
  const text = names.map((name) => {
    const short = wordOf({ name })
    const [, rest = ''] = /”: (.+)$/u.exec(name) ?? []
    // “Then …”: more drops hit the ice. But “Since”: Since it closed.
    return /^\p{Ll}/u.test(rest) && short.endsWith('…') ? short.replace(/…$/, rest) : rest || short
  })
  return text.join(' ').replace(/ (?=[,.!?]( |$))/g, '')
}

type Flow = (y: number, z: number) => () => { id: string; slot: number; width: number }[]

const DECK = 0.034
const TRACK = 0.12

export function train(world: World, id: string, slots: Object3D[], flow: Flow): BoardModel {
  const rails = new Kit().box([LONG + 0.17, 0.004, TRACK], COLOR.sandstone, { at: [-0.075, 0.002, 0] })
  for (let i = 0; i < 19; i++)
    rails.box([0.016, 0.004, TRACK - 0.02], COLOR.walnut, { at: [-0.6 + i * 0.056, 0.006, 0] })
  for (const side of [-1, 1])
    rails.box([LONG + 0.17, 0.005, 0.006], COLOR.steel, { at: [-0.075, 0.0105, side * 0.032] })
  const engine = new Kit()
    .box([0.13, 0.012, 0.074], COLOR.iron, { at: [0, 0.027, 0] })
    .cylinder(0.026, 0.08, COLOR.teal, { at: [-0.022, 0.058, 0], turn: [0, 0, PI / 2] }, 14)
    .box([0.046, 0.066, 0.068], COLOR.teal, { at: [0.04, 0.066, 0] })
    .box([0.056, 0.008, 0.08], COLOR.brick, { at: [0.04, 0.103, 0] })
    .cylinder([0.013, 0.008], 0.034, COLOR.iron, { at: [-0.04, 0.096, 0] }, 10)
    .ball(0.009, COLOR.brass, { at: [-0.01, 0.087, 0] }, 2)
    .cylinder(0.009, 0.004, COLOR.lamplight, {
      at: [-0.064, 0.062, 0],
      turn: [0, 0, PI / 2],
      finish: 'glow',
    })
  for (const side of [-1, 1])
    for (const x of [-0.044, 0, 0.044])
      engine.cylinder(0.014, 0.008, COLOR.brick, { at: [x, 0.026, side * 0.036], turn: [PI / 2, 0, 0] }, 12)
  const head = quiet(engine.build())
  head.position.x = -0.525
  const puffs = [0, 1, 2].map((i) => {
    const puff = quiet(new Kit().ball(0.016 + i * 0.007, COLOR.paper, {}, 2).build())
    head.add(puff)
    return puff
  })
  const cars = slots.map(() => {
    const car = quiet(new Group())
    const deck = new Kit().box([1, 0.01, 0.086], COLOR.oak, { at: [0, DECK - 0.005, 0] }).build()
    const wheels = [-1, 1].map((end) => {
      const pair = new Kit()
      for (const side of [-1, 1])
        pair.cylinder(0.011, 0.008, COLOR.iron, { at: [0, 0.023, side * 0.036], turn: [PI / 2, 0, 0] }, 12)
      return {
        end,
        pair: pair.box([0.02, 0.005, 0.01], COLOR.iron, { at: [end * 0.022, 0.024, 0] }).build(),
      }
    })
    car.add(deck, ...wheels.map(({ pair }) => pair))
    quiet(car)
    car.visible = false
    return {
      car,
      fit(width: number) {
        deck.scale.x = max(0.05, width - 0.004)
        for (const { end, pair } of wheels) pair.position.x = end * (width / 2 - 0.018)
      },
    }
  })
  const rolling = new Group().add(head, ...cars.map(({ car }) => car), ...slots)
  const object = new Group().add(outlined(rails.build(), [LONG + 0.17, TRACK], -0.075), rolling)
  const words = nameFor(world, id)
  if (!/^trains?$/i.test(words)) object.add(sign(words, 0.36, TRACK))
  const layOut = flow(DECK + 0.0005, 0)
  const go = whenRight(world, id, 1.6, (t) => {
    rolling.position.x = -0.035 * t * t * (3 - 2 * t)
    for (const [i, puff] of puffs.entries()) {
      const grown = max(0.001, min(1, t * 3 - i * 0.7))
      puff.scale.setScalar(grown)
      puff.position.set(-0.04 + grown * (0.012 + i * 0.026), 0.11 + grown * (0.012 + i * 0.022), 0)
    }
  })
  let seen: unknown
  return {
    object,
    slots,
    update(frame) {
      const on = layOut()
      const now = on.map(({ slot, width }) => `${slot}:${width}:${slots[slot]!.position.x}`).join()
      if (now !== seen) {
        seen = now
        for (const { car } of cars) car.visible = false
        for (const { slot, width } of on) {
          const { car, fit } = cars[slot]!
          fit(width)
          car.visible = true
          car.position.x = slots[slot]!.position.x
        }
      }
      go(frame)
    },
  }
}

const BED = { depth: 0.12, z: 0.075, height: 0.014 }
const SHEET = { width: 0.8, depth: 0.12, z: -0.068 }

export function press(world: World, id: string, slots: Object3D[], flow: Flow): BoardModel {
  const kit = new Kit()
    .box([LONG, 0.01, 0.31], COLOR.slate, { at: [0, 0.005, 0] })
    .box([LONG, BED.height, 0.012], COLOR.iron, { at: [0, BED.height / 2 + 0.006, BED.z + BED.depth / 2] })
    .box([LONG, BED.height, 0.012], COLOR.iron, { at: [0, BED.height / 2 + 0.006, BED.z - BED.depth / 2] })
    // Where a line begins
    .box([0.012, 0.022, BED.depth], COLOR.teal, { at: [-LONG / 2 + 0.006, 0.011, BED.z] })
    .box([SHEET.width + 0.02, 0.004, SHEET.depth + 0.014], COLOR.paper, { at: [0, 0.012, SHEET.z] })
  let printed = ''
  const sheet = plate(SHEET.width, SHEET.depth, 1024, (context, scale) => {
    context.fillStyle = '#fffaf0'
    context.fillRect(
      (-SHEET.width / 2) * scale,
      (-SHEET.depth / 2) * scale,
      SHEET.width * scale,
      SHEET.depth * scale,
    )
    if (printed) writing(context, printed, [SHEET.width - 0.06, SHEET.depth - 0.02], scale, 0.05)
  })
  sheet.position.set(0, 0.0146, SHEET.z)
  const roller = quiet(
    new Kit()
      .cylinder(0.024, 0.15, COLOR.iron, { turn: [PI / 2, 0, 0] }, 16)
      .cylinder(0.007, 0.19, COLOR.brass, { turn: [PI / 2, 0, 0] }, 8)
      .ball(0.012, COLOR.brick, { at: [0, 0, 0.1] }, 2)
      .build(),
  )
  const object = new Group().add(outlined(kit.build(), [LONG, 0.31]), quiet(sheet), roller, ...slots)
  const words = nameFor(world, id)
  if (!/^press(es)?$/i.test(words)) object.add(sign(words, 0.36, 0.31))
  const layOut = flow(0.0105, BED.z)
  const go = whenRight(world, id, 1.6, (t) => {
    roller.position.set(-0.42 + 0.84 * t, 0.04, SHEET.z)
    roller.rotation.y = 0
    const now =
      t < 0.5
        ? ''
        : printedWords(layOut().map((one) => world.thing(one.id).label ?? world.thing(one.id).name))
    if (now === printed) return
    printed = now
    sheet.write()
  })
  return {
    object,
    slots,
    update(frame) {
      layOut()
      go(frame)
    },
  }
}
