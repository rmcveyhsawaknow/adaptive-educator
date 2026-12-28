import { expect, it } from 'vitest'
import { FRAMES, joint, JUMPS, SIZE } from '../../art/study/screw-joint-motion.ts'
import model from '../../content/models/screw-joint.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const cycle = Array.from({ length: 1001 }, (_, i) => (i / 1001) * 0.979)

it('shows at each step what its text says', () => {
  const pilot = joint(at('drill-pilot'))
  expect(pilot.pilotBit.there).toBe(true)
  expect(pilot.pilotUpper).toBe(SIZE.upper)
  expect(pilot.pilotLower).toBeCloseTo(SIZE.pilotDeep)
  expect(pilot.clearance).toBe(0)

  const clear = joint(at('drill-clearance'))
  expect(clear.clearanceBit.there).toBe(true)
  expect(clear.clearance).toBe(SIZE.upper)
  expect(clear.sink).toBe(0)

  const sink = joint(at('cut-countersink'))
  expect(sink.sinkBit.there).toBe(true)
  expect(sink.sink).toBeCloseTo(1)
  expect(sink.screw.there).toBe(false)
  // Each bit is on its way up, so that the finished hole can be seen under it.
  expect(pilot.pilotBit.tip).toBeGreaterThan(-SIZE.pilotDeep / 2)
  expect(clear.clearanceBit.tip).toBeGreaterThan(SIZE.upper / 2)
  expect(sink.sinkBit.tip).toBeGreaterThan(SIZE.upper)

  const bites = joint(at('thread-bites'))
  expect(bites.screw.tip).toBeLessThan(0)
  expect(bites.gap).toBe(SIZE.gap)

  const tight = joint(at('pull-tight'))
  expect(tight.driver.there).toBe(false)
  expect(tight.gap).toBeLessThan(0.2)
  // The head is level with the wood.
  expect(tight.screw.tip + SIZE.screw).toBeCloseTo(SIZE.upper, 0)
})

it('has only one tool at the wood at a time', () => {
  for (const phase of cycle) {
    const { pilotBit, clearanceBit, sinkBit, driver } = joint(phase)
    expect([pilotBit, clearanceBit, sinkBit, driver].filter(({ there }) => there).length).toBeLessThan(2)
  }
})

it('never fills a hole again, and never opens the gap again', () => {
  cycle.slice(1).forEach((phase, i) => {
    const [before, now] = [joint(cycle[i]!), joint(phase)]
    for (const hole of ['pilotUpper', 'pilotLower', 'clearance', 'sink'] as const)
      expect(now[hole]).toBeGreaterThanOrEqual(before[hole])
    expect(now.gap).toBeLessThanOrEqual(before.gap)
  })
})

it('gives each hole a width that does its job', () => {
  // About 70 percent of the core, as the Wood Handbook says for soft wood
  expect(SIZE.pilot / SIZE.core).toBeCloseTo(0.7, 1)
  expect(SIZE.clearance).toBeGreaterThan(SIZE.thread)
  expect(SIZE.clearance).toBeGreaterThan(SIZE.shank)
  expect(SIZE.sink).toBeGreaterThanOrEqual(SIZE.head)
  // The smooth part ends inside the upper board, so only the thread is in the lower one.
  expect(SIZE.smooth).toBeLessThan(SIZE.upper)
})

it('jumps only on a frame', () => {
  for (const jump of JUMPS) expect(Math.abs(jump * FRAMES - Math.round(jump * FRAMES))).toBeLessThan(1e-9)
})
