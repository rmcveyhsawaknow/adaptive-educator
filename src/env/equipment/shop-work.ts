import type { Consequence, Reading, World } from '../interaction/world'
import { inches } from './inches'

// What work in the workshop leads to: boards get shorter, and a weld looks the way it was made. The same work
// always gives the same result. No three.js here. docs/environments/workshop.md explains the numbers.

/** In inches, for a lab that gives no `values`. */
const BOARD_LENGTH = 24
const PLATE_THICKNESS = 0.125
const BOX_SIDES = 4

const numberOf = (world: World, id: string, property: string, usual: number) =>
  Number(world.value(id, property) ?? usual)
/**
 * With `read-it` in a board's `values`, the tape only lies on it, and the learner says how long it is. The whole inch
 * before its end, and how far it is past the last long line or half line. Turning that into a length is the learner's part.
 */
export const isReadByLearner = (world: World, id: string) => Boolean(world.thing(id).values?.['read-it'])
function whereItEnds(length: number): string {
  const lines = Math.round(length * 16)
  const [whole, small] = [Math.floor(lines / 16), lines % 16]
  const mark = whole ? `the long line with the ${whole}` : 'the start of the tape'
  if (!small) return `ends exactly at ${mark}`
  const more = small % 8
  const count = `${more} small ${more === 1 ? 'line' : 'lines'} past`
  if (small < 8) return `ends ${count} ${mark}`
  const half = `the half-inch line after ${whole ? `the ${whole}` : mark}`
  return more ? `ends ${count} ${half}` : `ends exactly at ${half}`
}
export const boardLength = (world: World, id: string) => numberOf(world, id, 'length', BOARD_LENGTH)

/** The boards on a box base, the longest first. */
export function sidesOf(world: World, base: string): string[] {
  return world.things
    .filter(({ id }) => {
      const place = world.placeOf(id)
      return place.at === 'on' && place.id === base
    })
    .map(({ id }) => id)
    .sort((a, b) => boardLength(world, b) - boardLength(world, a))
}

/** What the corners of a box measure. Opposite sides must be the same length, or they lean. */
function cornerAngle(lengths: number[]): number {
  const [a, b, c, d] = lengths
  const skew = Math.atan2(Math.max(a - b, c - d), d)
  return Number((90 - (skew * 180) / Math.PI).toFixed(1))
}

export interface Weld {
  /** Of both plates, in inches. */
  thickness: number
  amperage: number
  /** In inches per minute. */
  speed: number
  /** How far the gun leans in the direction of travel, in degrees. */
  angle: number
  /** How far the wire reaches out of the copper tip, in inches. */
  stickOut: number
  clean: boolean
}

export interface Bead {
  /** From 0 to 1. A weld is as good as its weakest part. */
  score: number
  /** In inches. */
  width: number
  message: string
}

/** 1 from `low` to `high`, and less with the distance, down to 0 at `zeroLow` and `zeroHigh`. */
function rate(value: number, [zeroLow, low, high, zeroHigh]: [number, number, number, number]): number {
  const part = value < low ? (value - zeroLow) / (low - zeroLow) : (zeroHigh - value) / (zeroHigh - high)
  return Math.min(1, Math.max(0, part))
}

export function judge({ thickness, amperage, speed, angle, stickOut, clean }: Weld): Bead {
  // Rule of thumb for steel: 1 amp for each thousandth of an inch.
  const share = amperage / (thickness * 1000)
  const parts = [
    {
      tip: share < 1 ? 'more current' : 'less current',
      score: rate(share, [0.5, 0.85, 1.15, 1.5]),
      fault:
        share < 1
          ? 'It sits on top of the plates and has not melted in. The current is too low for steel this thick.'
          : 'It sank deep and almost burned through. The current is too high for steel this thick.',
    },
    {
      tip: speed > 16 ? 'less speed' : 'more speed',
      score: rate(speed, [4, 10, 16, 24]),
      fault:
        speed > 16
          ? 'It is thin and tall. The gun moved too fast to melt both edges.'
          : 'It is wide and heaped up. The gun moved too slowly.',
    },
    {
      tip: angle > 20 ? 'less lean' : 'more lean',
      score: rate(angle, [-20, 10, 20, 45]),
      fault:
        angle > 20
          ? 'It is shallow, with drops of metal around it. The gun leaned too far, and air reached the melted steel.'
          : 'It is a little rough. Lean the gun slightly, so the gas covers the melted steel and you can see it.',
    },
    {
      tip: stickOut > 0.5 ? 'less wire' : 'more wire',
      score: rate(stickOut, [0, 0.375, 0.5, 1]),
      fault:
        stickOut > 0.5
          ? 'It is lumpy, with drops of metal around it. The wire stuck out too far.'
          : 'The wire was so short that the tip almost touched the melted steel. Leave a little more.',
    },
    {
      tip: 'brushing',
      score: clean ? 1 : 0.5,
      fault: 'It has small holes. Rust turns to gas in the melted steel, so brush the plates first.',
    },
  ]
  const weakest = parts.reduce((worst, part) => (part.score < worst.score ? part : worst))
  return {
    score: Number(weakest.score.toFixed(2)),
    // More heat for each inch makes a wider bead.
    width: Number((0.25 * Math.sqrt((share * 12) / speed)).toFixed(2)),
    message:
      weakest.score === 1
        ? 'The bead is even, and melted into both plates.'
        : weakest.score >= 0.8
          ? `The bead is almost even. A little ${weakest.tip} would make it better.`
          : `Look at the bead. ${weakest.fault}`,
  }
}

/** Boards, boxes and beads. Machines and safety gear have their rules in the catalog. */
export function simulateWork(world: World): void {
  for (const { id, equipment } of world.things)
    if (equipment === 'pine-board') world.setValue(id, 'nailed', false)

  /** Undefined for stations, which can also be the target of a deed. */
  const kindOf = (id?: string) => world.things.find((thing) => thing.id === id)?.equipment

  /** The board that the vise holds */
  const inVise = () =>
    world.things.find(({ id, equipment }) => {
      const place = world.placeOf(id)
      return equipment === 'pine-board' && place.at === 'on' && kindOf(place.id) === 'vise'
    })?.id

  world.addGuard(({ action, target, with: tool, property }) => {
    const kind = kindOf(target)
    if (kind === 'pine-board' && tool && ['hammer', 'combination-square'].includes(kindOf(tool)!)) {
      const place = world.placeOf(target)
      if (place.at === 'on' && kindOf(place.id) === 'box-base')
        return `It is a side of the box now. Use the ${world.thing(tool).name} on the ${world.thing(place.id).name}.`
    }
    // The board under the hammer may lie on the one that is held.
    if (kind === 'pine-board' && action === 'use' && kindOf(tool) === 'hammer' && !inVise())
      return 'Nothing holds the boards. Put one in the vise first, or the nail pushes them away and the hammer slips.'
    if (kind === 'pine-board' && action === 'set' && property === 'piece') {
      const place = world.placeOf(target)
      if (place.at === 'on' && kindOf(place.id) === 'box-base')
        return `It is a side of the box now. Take it off the ${world.thing(place.id).name} first.`
      if (world.value(target, 'nailed') === true)
        return `The ${world.thing(target).name} is nailed on already.`
    }
    if (kind === 'pine-board' && property === 'reading' && world.value(target, 'taped') !== true)
      return `Lay the tape on the ${world.thing(target).name} first. Then read where the board ends.`
    if (action === 'mark' && isReadByLearner(world, target))
      return `The ${world.thing(target).name} is only here to be measured.`
    if (kind === 'pine-board' && action === 'mark') {
      const [at, length] = [Number(world.value(target, 'mark-at')), boardLength(world, target)]
      if (at >= length)
        return `The ${world.thing(target).name} is only ${inches(length)} long. Set the pencil line nearer to its left end.`
    }
    if (action !== 'use') return null
    if (kind === 'pine-board' && kindOf(tool) === 'hand-saw') {
      const place = world.placeOf(target)
      if (place.at !== 'on' || kindOf(place.id) !== 'vise')
        return {
          message: `Put the ${world.thing(target).name} in the vise first. A loose board slips, and the saw jumps toward your hand.`,
          unsafe: true,
        }
      if (world.value(target, 'marked') !== true) return 'Mark a cut line first, so you know where to saw.'
    }
    if (kind === 'box-base' && sidesOf(world, target).length < BOX_SIDES)
      return `Put ${BOX_SIDES} boards on the ${world.thing(target).name} first.`
    return null
  })

  world.addEffect(({ action, target, with: tool, property, value }): Consequence | undefined => {
    if (action === 'travel') return undefined
    const { name } = world.thing(target)
    const [kind, using] = [kindOf(target), kindOf(tool)]
    const reading = (property: string, value: number, text: string): Reading => ({
      property,
      of: target,
      name,
      value,
      text,
    })

    // A board that is taken off a box is not nailed any more.
    for (const { id, equipment } of world.things)
      if (equipment === 'box-base' && sidesOf(world, id).length < BOX_SIDES)
        world.setValue(id, 'nailed', false)

    if (kind === 'pine-board') {
      const length = boardLength(world, target)
      if (action === 'mark') {
        const at = Number(world.value(target, 'mark-at'))
        world.setValue(target, 'marked', true)
        world.setValue(target, 'marked-at', at)
        return { message: `The line is ${inches(at)} from the left end.` }
      }
      if (property === 'piece' && value === 'new-one') {
        world.setValue(target, 'taped', false)
        world.setValue(target, 'piece', 'this-one')
        world.setValue(target, 'length', world.thing(target).values?.length ?? BOARD_LENGTH)
        world.setValue(target, 'marked', false)
        world.setValue(target, 'measured', false)
        return { message: 'You take a new board from the stack, as long as the first one was.' }
      }
      if (using === 'hammer') {
        if (world.value(target, 'nailed') === true) {
          const crooked =
            world.thing(target).values?.['joint-angle'] !== undefined && world.value(target, 'angle') !== 90
          if (!crooked) return { message: 'The nails are in already.' }
          world.setValue(target, 'angle', 90)
          return { message: 'You tap the corner that sticks out, and it moves a little.' }
        }
        // The nails join it to the board in the vise. Of two boards, it is clear which one that is.
        const boards = world.things
          .filter(({ equipment }) => equipment === 'pine-board')
          .map(({ id }) => id)
        const joint = new Set(boards.length === 2 ? boards : [target, inVise() ?? target])
        if (joint.size > 1 || boards.length > 2)
          for (const id of joint) {
            world.setValue(id, 'nailed', true)
            // A lab can let the joint come out crooked.
            const angle = world.thing(id).values?.['joint-angle']
            if (angle !== undefined) world.setValue(id, 'angle', angle)
          }
        return { message: `The nails are in the ${name}.` }
      }
      if (using === 'hand-saw') {
        const cut = Number(world.value(target, 'marked-at'))
        world.setValue(target, 'length', cut)
        world.setValue(target, 'marked', false)
        world.setValue(target, 'taped', false)
        world.setValue(target, 'measured', true)
        return { message: `It is now ${inches(cut)} long. The other piece goes on the scrap pile.` }
      }
      if (using === 'tape-measure' && isReadByLearner(world, target)) {
        // There is one tape, so it leaves the board where it was.
        for (const { id } of world.things)
          if (isReadByLearner(world, id)) world.setValue(id, 'taped', id === target)
        return { message: `The tape lies on the ${name}. The board ${whereItEnds(length)}.` }
      }
      if (using === 'tape-measure') {
        world.setValue(target, 'measured', true)
        return {
          message: `It is ${inches(length)} long.`,
          readings: [reading('length', length, inches(length))],
        }
      }
      if (using === 'combination-square') {
        const angle = numberOf(world, target, 'angle', 90)
        // Before it is nailed, there is only the end of the board itself to check.
        const what = world.value(target, 'nailed') === true ? 'The corner' : 'The end of this board'
        const message =
          angle === 90 ? `${what} is square, at 90°.` : `${what} is ${angle}°, not 90°. It is not square.`
        return { message, readings: [reading('angle', angle, `${angle}°`)] }
      }
    }

    if (kind === 'box-base') {
      const sides = sidesOf(world, target)
      if (using === 'hammer') {
        world.setValue(target, 'nailed', true)
        return { message: `All ${BOX_SIDES} sides are nailed on.` }
      }
      if (using === 'combination-square') {
        if (sides.length < BOX_SIDES)
          return { message: `There is no corner to check until all ${BOX_SIDES} sides are on.` }
        const angle = cornerAngle(sides.map((id) => boardLength(world, id)))
        const result =
          angle === 90
            ? 'The corners are square, at 90°.'
            : `The corners are ${angle}°, not 90°. Sides across from each other must be the same length.`
        return { message: result, readings: [reading('angle', angle, `${angle}°`)] }
      }
    }

    if (kind === 'steel-plate') {
      if (using === 'wire-brush') {
        world.setValue(target, 'clean', true)
        return { message: 'The rust is gone, and the edges shine.' }
      }
      if (using === 'tape-measure') {
        const thickness = numberOf(world, target, 'thickness', PLATE_THICKNESS)
        const text = inches(thickness)
        return {
          message: `Each plate is ${text} thick.`,
          readings: [reading('thickness', thickness, text)],
        }
      }
      if (using === 'welding-gun') {
        const machine = world.things.find(({ id }) => kindOf(id) === 'welder')
        const bead = judge({
          thickness: numberOf(world, target, 'thickness', PLATE_THICKNESS),
          amperage: machine ? Number(world.value(machine.id, 'amperage')) : 0,
          speed: Number(world.value(tool!, 'travel-speed')),
          angle: Number(world.value(tool!, 'travel-angle')),
          stickOut: Number(world.value(tool!, 'stick-out')),
          clean: world.value(target, 'clean') === true,
        })
        world.setValue(target, 'welded', true)
        world.setValue(target, 'bead-score', bead.score)
        world.setValue(target, 'bead-width', bead.width)
        return { message: `${bead.message} It scores ${Math.round(bead.score * 100)} out of 100.` }
      }
    }
    return undefined
  })

  /** For learners who cannot see what the work has changed. A length is said once it was measured or sawn. */
  const note = () => {
    for (const { id, equipment } of world.things) {
      const is = (property: string) => world.value(id, property) === true
      const parts: string[] = []
      if (equipment === 'pine-board') {
        if (is('measured')) parts.push(`${inches(boardLength(world, id))} long`)
        if (is('taped')) parts.push(`under the tape, and the board ${whereItEnds(boardLength(world, id))}`)
        if (is('marked')) parts.push(`a pencil line at ${inches(Number(world.value(id, 'marked-at')))}`)
      } else if (equipment === 'steel-plate') {
        parts.push(is('clean') ? 'brushed clean' : 'rusty along the edges')
        if (is('welded'))
          parts.push(`a bead that scores ${Math.round(Number(world.value(id, 'bead-score')) * 100)}`)
      } else if (equipment === 'box-base' && is('nailed')) parts.push('nailed together')
      else continue
      world.setNote(id, parts.join(', '))
    }
  }
  note()
  world.addEffect(() => void note())
}
