import { Group, Object3D, type Vector3 } from 'three'
import type { World } from '../interaction/world'
import { line, text } from '../lab/drawing'
import { COLOR, Kit } from '../look'
import { ARRANGING, letterOf, numberOn, wordOf } from './arranging'
import type { BoardModel } from './board-models'
import { artOf, formOf } from './museum-table'
import { IN_ROW } from './order'
import { drawPicture } from './picture-models'
import { pictureOf } from './pictures'
import { plate } from './plate'
import { nameFor, sign } from './sign'
import { writing } from './writing'

// How picture cards, letters, words and the row for them look.

const PICTURE = 0.105
const LETTER = 0.075
const WORD = { height: 0.07, letter: 0.014, least: 0.09, most: 0.2 }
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
  if (artOf(equipment)) return ART_SIZE.width
  if (equipment === 'event-card') return EVENT.width
  if (formOf(equipment)) return 0.12
  return equipment === 'word-card' ? wordWidth(wordOf(thing)) : PICTURE
}

/** A card or a tile, with something on its upper side. */
export function card(
  [width, depth, height]: [number, number, number],
  color: number,
  pixels: number,
  draw: (context: CanvasRenderingContext2D, scale: number) => void,
): Group {
  const face = plate(width - 0.006, depth - 0.006, pixels, draw)
  face.position.y = height + 0.0005
  return new Group().add(
    new Kit().box([width, height, depth], color, { at: [0, height / 2, 0] }).build(),
    face,
  )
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
  const word = wordOf(thing)
  const width = wordWidth(word)
  return card([width, WORD.height, 0.006], COLOR.oak, 256, (context, scale) =>
    writing(context, word, [width - 0.018, WORD.height - 0.012], scale, 0.03),
  )
}

/** Things stand side by side, as wide as they are, in the order the learner gave them. */
function row(world: World, id: string): BoardModel {
  const slots = Array.from({ length: IN_ROW }, () => new Object3D())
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
): () => { id: string; slot: number }[] {
  let seen = ''
  return () => {
    const on = world.things
      .flatMap((thing) => {
        const at = world.placeOf(thing.id)
        return at.at === 'on' && at.id === id ? [{ id: thing.id, slot: at.slot }] : []
      })
      .sort((a, b) => Number(world.value(a.id, 'position')) - Number(world.value(b.id, 'position')))
    const now = on.map((one) => `${one.id}:${one.slot}`).join()
    if (now === seen) return on
    seen = now
    const widths = on.map((one) => widthOf(world, one.id) + GAP)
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

function numberCard(world: World, id: string): BoardModel {
  const number = numberOn(world.thing(id).values)
  const object = card([NUMBER.width, NUMBER.depth, 0.006], COLOR.teal, 512, (context, scale) => {
    text(
      context,
      String(number),
      -0.14 * scale,
      0.004 * scale,
      (number > 9 ? 0.095 : 0.13) * scale,
      COLOR.iron,
    )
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
  // Rows of five, so the learner can see how many there are without counting each.
  const slots = Array.from({ length: 20 }, (_, i) => {
    const slot = new Object3D()
    slot.position.set(-0.038 + (i % 5) * 0.054, 0.0065, -0.081 + Math.floor(i / 5) * 0.054)
    return slot
  })
  object.add(...slots)
  return { object, slots, update() {} }
}

export const isArranged = (equipment = ''): boolean => Object.hasOwn(ARRANGING, equipment)

export function buildArranged(world: World, id: string, equipment: string): BoardModel {
  if (equipment === 'row') return row(world, id)
  if (equipment === 'number-card') return numberCard(world, id)
  return { object: piece(world, id, equipment), update() {} }
}
