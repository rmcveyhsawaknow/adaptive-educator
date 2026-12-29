import { expect, it } from 'vitest'
import {
  dotAt,
  DOTS,
  DRIVE,
  FULL,
  isLit,
  isWithin,
  levelAt,
  LIT,
  LOW,
  TURNS,
  turnsAt,
  type Block,
} from '../../art/study/controller-board-motion.ts'
import model from '../../content/models/controller-board.json'

const at = (id: string) => model.steps.find((one) => one.id === id)!.at
const lit = (phase: number) => (Object.keys(LIT) as Block[]).filter((block) => isLit(block, phase))
const running = (phase: number) => [
  ...new Set(
    Array.from({ length: DOTS }, (_, i) => dotAt(i, phase)).flatMap(({ id, seen }) => (seen ? id : [])),
  ),
]

it('lights the block that each step names', () => {
  expect(lit(at('sense'))).toEqual([])
  expect(lit(at('convert'))).toEqual(['converter'])
  expect(lit(at('decide'))).toEqual(['processor', 'memories'])
  expect(lit(at('pulse'))).toEqual(['timer'])
  expect(lit(at('switch'))).toEqual(['timer'])
  expect(lit(at('restart'))).toEqual(['watchdog'])
  for (const { parts, at } of model.steps)
    for (const block of lit(at)) if (at !== 0.7) expect(parts).toContain(block)
})

it('sends signals from the sensor first, and then to the transistor', () => {
  expect(running(at('sense'))).toEqual(['sense'])
  expect(running(at('decide'))).toEqual([])
  expect(running(at('pulse'))).toEqual(['pulse'])
  expect(running(at('switch'))).toEqual(['pulse'])
  expect(running(at('restart'))).toEqual([])
})

it('lets the water sink without the motor and rise with it', () => {
  expect(levelAt(at('decide'))).toBeLessThan(levelAt(at('sense')))
  expect(levelAt(DRIVE[0])).toBeCloseTo(LOW)
  expect(levelAt(at('switch') + 0.01)).toBeGreaterThan(levelAt(at('switch')))
  expect(isWithin(DRIVE, at('switch'))).toBe(true)
  for (const id of ['sense', 'convert', 'decide', 'pulse', 'restart'])
    expect(isWithin(DRIVE, at(id))).toBe(false)
})

it('stands still when the chip restarts, and ends as it began', () => {
  expect(turnsAt(at('restart'))).toBe(TURNS)
  expect(turnsAt(at('pulse'))).toBe(0)
  expect(Number.isInteger(TURNS)).toBe(true)
  expect(levelAt(0)).toBeCloseTo(FULL)
  expect(levelAt(0.999)).toBeCloseTo(FULL)
  expect(running(0)).toEqual([])
  expect(running(0.999)).toEqual([])
})
