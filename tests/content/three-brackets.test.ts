import { expect, it } from 'vitest'
import model from '../../content/models/three-brackets.json'
import {
  BORE,
  CAST,
  cutterAt,
  FEEDER,
  FRAMES,
  hasSupports,
  isCutting,
  isLeft,
  isMold,
  isPrinting,
  isRaw,
  JUMPS,
  layerAt,
  LAYER,
  levelAt,
  mass,
  PRINT,
  printedTo,
  stageAt,
} from '../../art/study/three-brackets-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const about = (id: string) => model.parts.find((part) => part.id === id)!.about

it('has the masses that its texts name', () => {
  expect(about('block')).toContain(`${mass.block.toFixed(2)} kg`)
  expect(about('cut-bracket')).toContain(`${mass.cut.toFixed(2)} kg`)
  expect(about('cast-bracket')).toContain(`${mass.cast.toFixed(2)} kg`)
  expect(about('printed-bracket')).toContain(`${mass.print.toFixed(2)} kg`)
  expect(mass.cut).toBeLessThan(mass.block / 2)
})

it('shows at each step what its text says', () => {
  const same = at('same-job')
  for (const busy of [isCutting, isMold, isRaw, isPrinting, hasSupports]) expect(busy(same)).toBe(false)
  const cut = at('cut-away')
  expect(isCutting(cut)).toBe(true)
  expect(isLeft('front-low', cut)).toBe(false)
  expect(isLeft('back-top', cut)).toBe(true)
  expect(cutterAt(cut)[2]).toBeLessThan(0)
  // The metal is in the ring, but not yet at the top
  const pour = at('pour-it')
  expect(isMold(pour)).toBe(true)
  expect(levelAt(pour)).toBeGreaterThan(CAST.foot)
  expect(levelAt(pour)).toBeLessThan(FEEDER.top)
  expect(isRaw(at('clean-it'))).toBe(true)
  const print = at('layer-by-layer')
  expect(isPrinting(print)).toBe(true)
  // The hole has begun, so supports stand in it
  expect(printedTo(print)).toBeGreaterThan(BORE.y)
  expect(printedTo(print)).toBeLessThan(PRINT.top)
})

it('prints no layer that hangs over by more than 45 degrees, but for the roof of the hole and the foot', () => {
  for (let i = PRINT.foot; i < PRINT.layers - 1; i++) {
    const [now, next] = [layerAt(i)[0]!, layerAt(i + 1)[0]!]
    expect(next[1] - now[1]).toBeLessThan(LAYER * 1.35)
    if ((i + 1) * LAYER < BORE.y) expect(now[0] - next[0]).toBeLessThan(LAYER * 1.35)
  }
})

it('ends as it starts, and jumps on frames only', () => {
  expect(stageAt(0)).toBe(PRINT.stages)
  expect(stageAt(0.999)).toBe(PRINT.stages)
  expect(isCutting(0) || isMold(0) || isRaw(0) || hasSupports(0)).toBe(false)
  expect(hasSupports(0.999)).toBe(false)
  for (const jump of JUMPS) expect(Math.abs(jump * FRAMES - Math.round(jump * FRAMES))).toBeLessThan(1e-6)
  for (const { at } of model.steps)
    expect(Math.abs(at * FRAMES - Math.round(at * FRAMES))).toBeLessThan(1e-6)
})
