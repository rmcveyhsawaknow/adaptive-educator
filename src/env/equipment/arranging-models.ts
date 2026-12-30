import { Group, Object3D, type Vector3 } from 'three'
import type { World } from '../interaction/world'
import { line, text } from '../lab/drawing'
import { COLOR, Kit } from '../look'
import { isLarge, letterOf, numberOn, wordOf } from './arranging'
import type { BoardModel } from './board-models'
import { artOf, formOf } from './museum-table'
import { IN_ROW } from './order'
import { drawPicture } from './picture-models'
import { pictureOf } from './pictures'
import { card, plate } from './plate'
import { LONG, press, train } from './row-models'
import { nameFor, sign } from './sign'
import { writing } from './writing'

// How picture cards, letters, words and the row for them look.

const PICTURE = 0.105
const LETTER = 0.075
const WORD = { height: 0.07, letter: 0.014, least: 0.09, most: 0.2 }
const BAR = { width: 0.062, height: 0.012 }
/** A block is as long as its sound, so that a measure fills the same room however it is made. */
const BEAT = 0.13
const beatsOf = ({ beats = 1 }: Record<string, number> = {}) => beats
const ROW = { width: 1.16, depth: 0.14 }
const NUMBER = { width: 0.42, depth: 0.23 }
const GAP = 0.008
export const ART_SIZE = { width: 0.18, depth: 0.14 }
export const EVENT = { width: 0.15, depth: 0.1 }

const wordWidth = (word: string) =>
  Math.min(WORD.most, Math.max(WORD.least, 0.03 + [...word].length * WORD.letter))

/** How wide a piece is. */
function widthOf(world: World, id: string): number {
  const thing = world.thing(id)
  const { equipment = '' } = thing
  if (equipment === 'letter-tile') return LETTER
  if (equipment === 'tone-bar') return BAR.width
  if (equipment === 'beat-block') return beatsOf(thing.values) * BEAT
  if (artOf(equipment)) return ART_SIZE.width
  if (equipment === 'event-card') return EVENT.width
  if (formOf(equipment)) return 0.12
  return equipment === 'word-card' ? wordWidth(wordOf(thing)) : PICTURE
}

/** Longer for a lower note, from C to B. */
function toneBar(letter: string): Group {
  const step = 'cdefgab'.indexOf(letter.toLowerCase())
  const depth = 0.128 - Math.max(0, step) * 0.008
  const tones = [
    COLOR.coral,
    COLOR.terracotta,
    COLOR.brass,
    COLOR.leaf,
    COLOR.teal,
    COLOR.denim,
    COLOR.plum,
  ]
  const face = plate(0.05, 0.05, 128, (context, scale) =>
    text(context, letter, 0, 0.002 * scale, 0.042 * scale, COLOR.iron),
  )
  face.position.y = BAR.height + 0.0006
  const kit = new Kit().box([BAR.width, BAR.height, depth], tones[Math.max(0, step)]!, {
    at: [0, BAR.height / 2, 0],
    finish: 'metal',
  })
  for (const s of [-1, 1])
    kit.cylinder(0.005, 0.004, COLOR.steel, { at: [0, BAR.height + 0.001, s * (depth / 2 - 0.012)] }, 8)
  return new Group().add(kit.build(), face)
}

/** One piece for one sound, two pieces for two, and a frame with nothing in it for silence. */
function beatBlock(word: string, { beats = 1, sounds = 1 }: Record<string, number> = {}): Group {
  const [width, depth, height] = [beats * BEAT - 0.004, 0.09, 0.03]
  const kit = new Kit()
  const color = [COLOR.steel, beats > 1 ? COLOR.denim : COLOR.teal, COLOR.coral][Math.min(2, sounds)]!
  if (sounds < 1) {
    for (const s of [-1, 1])
      kit
        .box([width, height, 0.012], color, { at: [0, height / 2, s * (depth / 2 - 0.006)] })
        .box([0.012, height, depth], color, { at: [s * (width / 2 - 0.006), height / 2, 0] })
  } else
    for (let i = 0; i < sounds; i++)
      kit.box([width / sounds - 0.003, height, depth], color, {
        at: [((i + 0.5) / sounds - 0.5) * width, height / 2, 0],
      })
  const face = plate(Math.min(0.1, width - 0.03), 0.045, 192, (context, scale) =>
    writing(context, word, [Math.min(0.09, width - 0.036), 0.04], scale, 0.034),
  )
  face.position.y = sounds < 1 ? 0.004 : height + 0.0006
  return new Group().add(kit.build(), face)
}

function piece(world: World, id: string, equipment: string): Group {
  const thing = world.thing(id)
  const { values } = thing
  const picture = pictureOf(equipment)
  if (picture)
    return card([PICTURE, PICTURE, 0.004], COLOR.oak, 192, (context, scale) =>
      drawPicture(context, picture, (PICTURE - 0.02) * scale),
    )
  if (equipment === 'letter-tile')
    return card([LETTER, LETTER, 0.009], COLOR.oak, 128, (context, scale) => {
      const letter = letterOf(values)
      text(context, letter, 0, (values?.capital ? 0.003 : -0.001) * scale, 0.055 * scale, COLOR.iron)
      // So nobody has to guess which side is up.
      const [x, y] = [0.016 * scale, 0.029 * scale]
      if ('bdnpquz'.includes(letter))
        line(
          context,
          [
            [-x, y],
            [x, y],
          ],
          COLOR.teal,
          0.003 * scale,
        )
    })
  if (equipment === 'tone-bar') return toneBar(letterOf(values))
  if (equipment === 'beat-block') return beatBlock(wordOf(thing), values)
  const word = wordOf(thing)
  const width = wordWidth(word)
  return card(
    [width, WORD.height, values?.block ? 0.026 : 0.006],
    values?.block ? COLOR.sandstone : COLOR.oak,
    256,
    (context, scale) => writing(context, word, [width - 0.018, WORD.height - 0.012], scale, 0.03),
  )
}

/** Things stand side by side, as wide as they are, in the order the learner gave them. */
function row(world: World, id: string): BoardModel {
  const slots = Array.from({ length: IN_ROW }, () => new Object3D())
  const { values } = world.thing(id)
  if (values?.train || values?.press) {
    const model = (values.train ? train : press)(world, id, slots, (y, z) =>
      flow(world, id, slots, LONG - 0.04, [y, z]),
    )
    let larger = 1
    return {
      ...model,
      settle: amongOthers(world, id, slots),
      fit: (now) => (larger = now),
      update(frame) {
        model.update(frame)
        for (const { id: one } of world.things) {
          const at = world.placeOf(one)
          if (at.at === 'on' && at.id === id)
            slots[at.slot]!.scale.setScalar(isLarge(world.thing(one)) ? 1 / larger : 1)
        }
      },
    }
  }
  const kit = new Kit()
    .box([ROW.width, 0.01, ROW.depth], COLOR.walnut, { at: [0, 0.005, 0] })
    .box([ROW.width, 0.018, 0.012], COLOR.oak, { at: [0, 0.009, ROW.depth / 2] })
  // Where it begins
  kit.box([0.012, 0.018, ROW.depth], COLOR.teal, { at: [-ROW.width / 2, 0.009, 0] })
  const layOut = flow(world, id, slots, ROW.width - 0.03, [0.0105, 0])
  const words = nameFor(world, id)
  const object = new Group().add(kit.build(), ...slots)
  if (!/^rows?$/i.test(words)) object.add(sign(words, 0.36, ROW.depth))
  return { object, slots, update: () => void layOut(), settle: amongOthers(world, id, slots) }
}

/** Where a piece that was let go over a row belongs: after everything that is further to the left. */
export const amongOthers =
  (world: World, id: string, slots: Object3D[]) =>
  (piece: string, { x }: Vector3): [string, number][] => {
    const before = world.things.filter((thing) => {
      const at = world.placeOf(thing.id)
      return thing.id !== piece && at.at === 'on' && at.id === id && slots[at.slot]!.position.x < x
    })
    return [['position', before.length + 1]]
  }

/** Lays things side by side, as wide as they are, in the order of the learner. Gives them in that order. */
export function flow(
  world: World,
  id: string,
  slots: Object3D[],
  room: number,
  [y, z]: [number, number],
): () => { id: string; slot: number; width: number }[] {
  let seen = ''
  return () => {
    const on = world.things
      .flatMap((thing) => {
        const at = world.placeOf(thing.id)
        return at.at === 'on' && at.id === id
          ? [{ id: thing.id, slot: at.slot, width: widthOf(world, thing.id) }]
          : []
      })
      .sort((a, b) => Number(world.value(a.id, 'position')) - Number(world.value(b.id, 'position')))
    const now = on.map((one) => `${one.id}:${one.slot}`).join()
    if (now === seen) return on
    seen = now
    const widths = on.map(({ width }) => width + GAP)
    // Many wide things overlap a little.
    const total = widths.reduce((sum, width) => sum + width, 0)
    const last = widths.at(-1) ?? 0
    const squeeze = total > room ? (room - last) / (total - last) : 1
    let from = -room / 2
    for (const [i, { slot }] of on.entries()) {
      slots[slot]!.position.set(from + widths[i]! / 2, y + (squeeze < 1 ? i * 0.0006 : 0), z)
      from += widths[i]! * squeeze
    }
    return on
  }
}

/** Water with a rim of stones, where a number card has its field. */
function pond(): Object3D {
  const kit = new Kit().box([0.285, 0.002, 0.232], 0x6fa6b5, { at: [0.07, 0.0068, 0] })
  const [wide, deep] = [0.142, 0.115]
  for (let i = 0; i < 26; i++) {
    const at = (i / 26) * 4
    const side = Math.floor(at)
    const along = (at - side) * 2 - 1
    const [x, z] = [
      [along, -1],
      [1, along],
      [-along, 1],
      [-1, -along],
    ][side]!
    kit.ball(0.013, i % 3 ? COLOR.concrete : COLOR.steel, { at: [0.07 + x! * wide, 0.009, z! * deep] }, 1)
  }
  return kit.build()
}
const duck = () =>
  new Kit()
    .ball(0.017, COLOR.brass, { at: [-0.003, 0.012, 0] }, 2)
    .ball(0.0105, COLOR.brass, { at: [0.008, 0.032, 0] }, 2)
    .cone(0.0045, 0.011, COLOR.coral, { at: [0.02, 0.031, 0], turn: [0, 0, -Math.PI / 2] }, 6)
    .cone(0.008, 0.016, COLOR.brass, { at: [-0.02, 0.018, 0], turn: [0, 0, 0.9] }, 6)
    .build()

function numberCard(world: World, id: string): BoardModel {
  const { values, equipment } = world.thing(id)
  const number = numberOn(values)
  const isPond = equipment === 'number-pond'
  const object = card([NUMBER.width, NUMBER.depth, 0.006], COLOR.teal, 512, (context, scale) => {
    text(
      context,
      String(number),
      -0.14 * scale,
      0.004 * scale,
      (number > 9 ? 0.095 : 0.13) * scale,
      COLOR.iron,
    )
    if (isPond) return
    line(
      context,
      [
        [-0.072 * scale, -0.08 * scale],
        [-0.072 * scale, 0.08 * scale],
      ],
      COLOR.steel,
      0.002 * scale,
    )
  })
  if (isPond) object.add(pond())
  // Rows of five, so the learner can see how many there are without counting each.
  const slots = Array.from({ length: 20 }, (_, i) => {
    const slot = new Object3D()
    slot.position.set(-0.038 + (i % 5) * 0.054, 0.0065, -0.081 + Math.floor(i / 5) * 0.054)
    return slot
  })
  object.add(...slots)
  return { object, slots, update() {} }
}

export function buildArranged(world: World, id: string, equipment: string): BoardModel {
  if (equipment === 'row') return row(world, id)
  if (equipment === 'number-card' || equipment === 'number-pond') return numberCard(world, id)
  if (equipment === 'duck') return { object: duck(), update() {} }
  return { object: piece(world, id, equipment), update() {} }
}
