import { Group, Object3D } from 'three'
import type { World } from '../interaction/world'
import { COLOR, Kit } from '../look'
import { card } from './arranging-models'
import { nameFor, sign } from './sign'
import { TABLETOP_MODELS } from './tabletop-models'
import { writing } from './writing'

// Cards with their words on them, and what they are sorted onto, with its name on a sign that faces the learner.

const CARD = { width: 0.185, depth: 0.12, height: 0.008 }
const CHART = { width: 0.58, depth: 0.35, height: 0.014 }
export const ON_CHART = 12

const PAPER = ['card', 'chart', 'tray']
export const isPaper = (equipment = ''): boolean => PAPER.includes(equipment)

function chart(words: string): Group {
  const { width, depth, height } = CHART
  const kit = new Kit()
    .box([width, height / 2, depth], COLOR.walnut, { at: [0, height / 4, 0] })
    .box([width - 0.02, 0.002, depth - 0.02], COLOR.cream, { at: [0, height / 2 + 0.001, 0] })
  // A rim, so that it is something to put things into
  for (const s of [-1, 1])
    kit
      .box([width, height, 0.01], COLOR.walnut, { at: [0, height / 2, (s * (depth - 0.01)) / 2] })
      .box([0.01, height, depth], COLOR.walnut, { at: [(s * (width - 0.01)) / 2, height / 2, 0] })
  return new Group().add(kit.build(), sign(words, width, depth))
}

/** Cards on the table are this much larger than the chart they go on, because their words are longer. */
export const CARD_SCALE = 1.3

/** Lays cards side by side, so that each can be read. With more than four on one chart they become smaller. */
export function layCards(slots: Object3D[], taken: number[]): void {
  const { width, depth, height } = CHART
  const [columns, rows, scale] =
    taken.length <= 4 ? [2, 2, 1] : taken.length <= 9 ? [3, 3, 0.7] : [4, 3, 0.52]
  for (const [i, slot] of taken.entries()) {
    const [column, row] = [i % columns, Math.floor(i / columns)]
    slots[slot]!.position.set(
      ((column + 0.5) / columns - 0.5) * (width - 0.02),
      height / 2 + 0.002,
      ((row + 0.5) / rows - 0.5) * (depth - 0.02),
    )
    slots[slot]!.scale.setScalar(scale)
  }
}

export function buildPaper(world: World, id: string, equipment: string): Group {
  const words = nameFor(world, id)
  if (equipment === 'chart') return chart(words)
  if (equipment === 'card') {
    const { width, depth, height } = CARD
    return card([width, depth, height], COLOR.oak, 512, (context, scale) =>
      writing(context, words, [width - 0.016, depth - 0.014], scale, 0.028),
    )
  }
  const tray = TABLETOP_MODELS.build('tray')
  // A tray that is only called a tray needs no sign.
  if (!/^trays?$/i.test(words)) tray.add(sign(words, 0.36, 0.24))
  return tray
}
