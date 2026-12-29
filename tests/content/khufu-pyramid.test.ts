import { expect, it } from 'vitest'
import { build } from '../../art/study/khufu-pyramid.ts'
import {
  casedAt,
  gatesAt,
  GRANITE,
  halfAt,
  HOLLOWS,
  levelAt,
  PLANE,
  plugsAt,
  PYRAMID,
  STAGES,
  upAt,
  WAY,
  within,
} from '../../art/study/khufu-pyramid-motion.ts'
import model from '../../content/models/khufu-pyramid.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const bands = STAGES.slice(1).map((_, i) => i)

it('starts and ends with the finished pyramid', () => {
  for (const phase of [0, 0.02, 0.98, 1]) {
    expect(levelAt(phase)).toBeCloseTo(PYRAMID.high)
    expect(bands.every((band) => casedAt(phase, band))).toBe(true)
    expect(plugsAt(phase)).toBe(1)
    expect(gatesAt(phase)).toBe(1)
  }
})

it('grows from the rock to the top, and each step shows what its text says', () => {
  expect(levelAt(at('rock'))).toBe(0)
  // The middle room is there, but not yet the room of the king
  const top = (part: string) =>
    Math.max(
      ...HOLLOWS.filter((entry) => entry.part === part).flatMap(({ outline }) => outline.map(([, y]) => y)),
    )
  expect(levelAt(at('layers'))).toBeGreaterThan(top('queens-chamber'))
  expect(levelAt(at('layers'))).toBeLessThan(43)
  expect(levelAt(at('names'))).toBeGreaterThan(top('spaces-above'))
  expect(levelAt(at('names'))).toBeLessThan(PYRAMID.high)
  // The casing is finished above and still missing below
  expect(levelAt(at('case'))).toBeCloseTo(PYRAMID.high)
  expect(casedAt(at('case'), bands.at(-1)!)).toBe(true)
  expect(casedAt(at('case'), 0)).toBe(false)
  expect(plugsAt(at('case'))).toBe(0)
  expect(plugsAt(at('close'))).toBe(1)
  expect(gatesAt(at('close'))).toBe(1)
  for (let phase = 0.06; phase < 0.99; phase += 0.01)
    expect(levelAt(phase + 0.01)).toBeGreaterThanOrEqual(levelAt(phase))
})

it('has five spaces above the room of the king, all inside the granite', () => {
  const spaces = HOLLOWS.filter(({ part }) => part === 'spaces-above')
  expect(spaces).toHaveLength(5)
  for (const [x, y] of spaces.flatMap(({ outline }) => outline)) {
    expect(x > GRANITE.x0 && x < GRANITE.x1).toBe(true)
    expect(y > GRANITE.y0 && y < GRANITE.y1).toBe(true)
  }
})

it('joins the ways, and keeps every room inside the pyramid or the rock', () => {
  const find = (part: string) => HOLLOWS.filter((entry) => entry.part === part)
  const meets = (part: string, x: number, y: number) =>
    find(part).some(({ outline }) => within(outline, x, y))
  // The way up leaves the way down, and leads to the gallery
  expect(meets('way-down', WAY.fork - 0.5, upAt(WAY.fork) + 0.3)).toBe(true)
  expect(meets('way-up', WAY.gallery + 0.5, upAt(WAY.gallery) + 0.5)).toBe(true)
  expect(upAt(WAY.gallery)).toBeCloseTo(21.9)
  for (const { outline } of HOLLOWS)
    for (const [x, y] of outline) if (y > 0) expect(Math.abs(x)).toBeLessThan(halfAt(y) + 0.1)
  expect(model.cut.at).toBeCloseTo(PLANE / 700, 5)
})

it('never shows a room or a passage half squashed while a step stands still', () => {
  const { pose: poses, bodies } = build('low')
  const pose = (phase: number) => poses!(phase)
  for (const { id, at: phase } of model.steps)
    for (const [name, { scale }] of Object.entries(pose(phase)))
      if (scale) expect(scale.y < 0.001 || scale.y === 1, `${name} at ${id}`).toBe(true)
  // Before the first stone, only the rock and what is cut into it are there
  const there = Object.entries(pose(at('rock'))).filter(([, { scale }]) => !scale || scale.y === 1)
  expect(there.map(([name]) => name).sort()).toEqual(['rock', 'rock-chamber@-1', 'stand', 'way-down@-1'])
  expect(bodies.every(({ name }) => name in pose(0))).toBe(true)
})
