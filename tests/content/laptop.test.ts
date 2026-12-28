import { describe, expect, it } from 'vitest'
import model from '../../content/models/laptop.json'
import {
  dotAt,
  DOTS,
  fanAt,
  keyAt,
  memoryAt,
  powerAt,
  screenAt,
  storageAt,
  STREAMS,
} from '../../art/study/laptop-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const streams = (phase: number) =>
  new Set(
    Array.from({ length: DOTS }, (_, i) => dotAt(i, phase))
      .filter(({ seen }) => seen)
      .map(({ id }) => id),
  )
const kept = (id: string) => [memoryAt(at(id)), screenAt(at(id)), storageAt(at(id))].map(Math.round)

describe('the laptop', () => {
  it('brings the letter to memory, then to the screen, and to storage only when it is saved', () => {
    expect(kept('tap')).toEqual([0, 0, 0])
    expect(kept('work')).toEqual([1, 0, 0])
    expect(kept('show')).toEqual([1, 1, 0])
    expect(kept('save')).toEqual([1, 1, 1])
    expect(keyAt(at('tap'))).toBe(1)
  })

  it('loses the letter in memory, but not in storage, when the power goes off', () => {
    expect(powerAt(at('off'))).toBe(0)
    expect(kept('off')).toEqual([0, 0, 1])
    expect(streams(at('off')).size).toBe(0)
    expect(fanAt(at('off'))).toBeCloseTo(fanAt(at('off') + 0.05), 6)
  })

  it('shows the signals of each step', () => {
    expect([...streams(at('tap'))]).toEqual(['in'])
    expect([...streams(at('work'))]).toEqual(['keep'])
    expect([...streams(at('show'))]).toEqual(['out'])
    expect([...streams(at('save'))]).toEqual(['save'])
    for (const { from, to } of STREAMS) expect(to).toBeGreaterThan(from)
  })

  it('ends the cycle as it began', () => {
    for (const amount of [keyAt, memoryAt, screenAt, storageAt, powerAt])
      expect(amount(1)).toBeCloseTo(amount(0), 9)
    expect((fanAt(1) / (2 * Math.PI)) % 1).toBeCloseTo(0, 9)
  })
})
