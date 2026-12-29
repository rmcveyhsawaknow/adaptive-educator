import { describe, expect, it } from 'vitest'
import model from '../../content/models/shell-in-rock.json'
import {
  fernsAt,
  groundAt,
  grownAt,
  isStone,
  LAYERS,
  LIES,
  pileAt,
  printsAt,
  RADIUS,
  RIVER,
  seaAt,
  shellAt,
  SHELLS,
  softAt,
  todayAt,
  WIDE,
  wornAt,
} from '../../art/study/shell-in-rock-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const shells = SHELLS.map((_, i) => i)

describe('the block of rock with fossils', () => {
  it('starts with living animals that swim in the sea', () => {
    expect(seaAt(at('alive'))).toBe(1)
    expect(softAt(at('alive'))).toBe(1)
    for (const i of shells) expect(shellAt(i, at('alive')).y - RADIUS).toBeGreaterThan(pileAt(at('alive')))
  })

  it('covers the whole shell with mud, after the soft body is gone', () => {
    const phase = at('buried')
    expect(softAt(phase)).toBe(0)
    expect(seaAt(phase)).toBe(1)
    for (const i of shells) expect(shellAt(i, phase).y).toBeCloseTo(LIES)
    expect(pileAt(phase)).toBeGreaterThan(LIES + RADIUS)
    // No mud on it while the soft body is still there
    expect(grownAt(2, 0.205)).toBe(0)
  })

  it('has a swamp once the sea is gone', () => {
    const phase = at('swamp')
    expect(seaAt(phase)).toBe(0)
    expect(fernsAt(phase)).toBe(1)
    expect(printsAt(phase)).toBe(1)
    expect(isStone(phase)).toBe(false)
  })

  it('turns to stone below all the layers, before anything is worn', () => {
    const phase = at('stone')
    LAYERS.forEach((_, i) => expect(grownAt(i, phase)).toBe(1))
    expect(isStone(phase)).toBe(true)
    expect(wornAt(phase)).toBe(0)
    expect(fernsAt(phase)).toBe(0)
  })

  it('brings one of the shells into the open at the end, and leaves the other one in the rock', () => {
    const phase = at('found')
    expect(wornAt(phase)).toBe(1)
    expect(todayAt(phase)).toBe(1)
    const [hidden, open] = SHELLS
    expect(groundAt(hidden.x)).toBeGreaterThan(LIES + RADIUS)
    expect(groundAt(open.x)).toBeLessThan(LIES + RADIUS / 2)
    expect(groundAt(open.x)).toBeGreaterThan(LIES - RADIUS)
    expect(groundAt(WIDE)).toBeLessThan(RIVER.high)
  })

  it('keeps each layer on top of the one before', () => {
    for (let i = 1; i < LAYERS.length; i++) expect(LAYERS[i]!.from).toBe(LAYERS[i - 1]!.to)
  })

  it('ends its cycle where it starts', () => {
    for (const i of shells) expect(shellAt(i, 1)).toEqual(shellAt(i, 0))
    for (const value of [seaAt, softAt, wornAt, pileAt, fernsAt, todayAt]) expect(value(1)).toBe(value(0))
  })
})
