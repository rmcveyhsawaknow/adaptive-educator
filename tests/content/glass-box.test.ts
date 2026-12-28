import { expect, it } from 'vitest'
import {
  aside,
  BLOCK,
  DASHED,
  dashes,
  drawing,
  DRAWN,
  opened,
  sight,
  SIDES,
  type Side,
} from '../../art/study/glass-box-motion.ts'
import model from '../../content/models/glass-box.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

it('starts and ends with a closed box and three finished views', () => {
  for (const phase of [0, 1 - 1e-9]) {
    for (const side of SIDES) {
      expect(drawing(side, phase)).toEqual({ seen: 1, way: 1 })
      expect(sight(side, phase)).toBe(0)
    }
    expect(dashes(phase)).toBe(1)
    expect(opened(phase)).toBeCloseTo(0)
    expect(aside(phase)).toBe(0)
  }
})

it('shows at each step what its text says', () => {
  const views: [string, Side][] = [
    ['from-front', 'front'],
    ['from-top', 'top'],
    ['from-side', 'side'],
  ]
  views.forEach(([step, side], i) => {
    expect(drawing(side, at(step))).toEqual({ seen: 1, way: 1 })
    expect(sight(side, at(step))).toBe(1)
    for (const [, other] of views.slice(i + 1)) expect(drawing(other, at(step)).seen).toBe(0)
    for (const [, other] of views) if (other !== side) expect(sight(other, at(step))).toBe(0)
    expect(dashes(at(step))).toBe(0)
  })
  expect(dashes(at('add-dashes'))).toBe(1)
  expect(opened(at('add-dashes'))).toBe(0)
  expect(opened(at('open-flat'))).toBe(1)
  expect(aside(at('open-flat'))).toBe(1)
})

it('moves the block only while the box is flat', () => {
  for (let phase = 0; phase < 1; phase += 0.001) if (aside(phase) > 0) expect(opened(phase)).toBe(1)
})

it('draws views that agree with each other', () => {
  const size = (side: Side) => [
    Math.max(...DRAWN[side].map(([, , x]) => x)),
    Math.max(...DRAWN[side].map(([, , , y]) => y)),
  ]
  expect(size('front')).toEqual([BLOCK.wide, BLOCK.high])
  expect(size('top')).toEqual([BLOCK.wide, BLOCK.deep])
  expect(size('side')).toEqual([BLOCK.deep, BLOCK.high])
  // The dashed lines stand as far apart as the hole is wide, and end where the low part ends
  for (const lines of Object.values(DASHED)) {
    expect(lines[1]![0] - lines[0]![0]).toBe(2 * BLOCK.hole.radius)
    for (const line of lines) expect(line[3]).toBe(BLOCK.step)
  }
})
