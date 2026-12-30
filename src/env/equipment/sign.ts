import { BoxGeometry, Group, Mesh, MeshLambertMaterial } from 'three'
import type { World } from '../interaction/world'
import { COLOR } from '../look'
import { plate } from './plate'
import { writing } from './writing'

// Signs with the names of the places on a table that things are sorted into.

const SIGN = { height: 0.075, thick: 0.01, lean: 0.62 }
/** How much of the table it takes from back to front. */
export const SIGN_DEPTH = SIGN.height * Math.cos(SIGN.lean)

const QUOTED =
  /^(?:card|chart|tray|row|sign|word|letter|stair|beach|warning sign|helpers|writer|dominoes|magnifying glass|chest|wall|(?:open|closed) door|bedside|microphone|station|market|mailbox|(?:old|new) town|bridge|map piece|marker|ship)\s*:?\s*“([^“”]*)”$/iu

/**
 * The words that a lab wrote for a card or a chart, without saying what it is: Chart “Coldest” says Coldest. Other
 * names stay whole, so that no word is lost.
 */
export function wordsOn(name: string): string {
  const [, quoted] = QUOTED.exec(name) ?? []
  const [, rest] = /^(?:card|chart|tray|row|letter):\s*(.+)$/iu.exec(name) ?? []
  return quoted ?? rest ?? name
}

/** What tells this one from the others: the words of the lab, or its number when there are several. */
export function nameFor(world: World, id: string): string {
  const { label, name } = world.thing(id)
  if (label === undefined) return name
  return world.things.filter((thing) => thing.label === label).length > 1 ? name : wordsOn(label)
}

/** A sign that stands on the far edge and leans back, so that it can be read from above. */
export function sign(words: string, width: number, depth: number): Group {
  const { height, thick, lean } = SIGN
  const board = new Mesh(
    new BoxGeometry(width, thick, height),
    new MeshLambertMaterial({ color: COLOR.spruce }),
  )
  const face = plate(width - 0.012, height - 0.012, Math.round(width * 1600), (context, scale) =>
    writing(context, words, [width - 0.03, height - 0.018], scale, 0.034),
  )
  face.position.y = thick / 2 + 0.0008
  const stand = new Group().add(board, face)
  // Its lower edge is on the table.
  stand.rotation.x = lean
  stand.position.set(
    0,
    (height / 2) * Math.sin(lean) + thick / 2,
    -depth / 2 - (height / 2) * Math.cos(lean),
  )
  return stand
}
