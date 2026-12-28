import { expect, it } from 'vitest'
import {
  FAST,
  FRAMES,
  levels,
  progress,
  radiusAt,
  SHAPE,
  sliceAt,
  SLICES,
  SLOW,
  speedAt,
  speedIn,
} from '../../art/study/venturi-meter-motion.ts'
import model from '../../content/models/venturi-meter.json'

const speed = (id: string) => speedAt(model.steps.find((step) => step.id === id)!.at)

it('moves the same water through every place', () => {
  for (const x of [SHAPE.start, -50, 0, 60, SHAPE.end])
    expect(speedIn(x, 0.3) * radiusAt(x) ** 2).toBeCloseTo(0.3 * SHAPE.pipe ** 2)
  // A slice keeps its volume, and is four times as long in the throat
  const slices = Array.from({ length: 400 }, (_, i) => sliceAt(i % SLICES, 0.22 + (i / 400) * 0.7)).flatMap(
    (one) => one ?? [],
  )
  const inPipe = slices.find(({ to }) => to < SHAPE.narrow)!
  const inThroat = Math.max(...slices.map(({ from, to }) => to - from))
  expect(inThroat / (inPipe.to - inPipe.from)).toBeGreaterThan(2.5)
})

it('shows at each step what its text says', () => {
  expect(speed('still')).toBe(0)
  expect(new Set(Object.values(levels(0))).size).toBe(1)
  expect(speed('speeds-up')).toBeCloseTo(SLOW)
  expect(speedIn(0, SLOW)).toBeCloseTo(4 * SLOW)
  const slow = levels(speed('pressure-falls'))
  expect(slow.inlet - slow.throat).toBeCloseTo(47.8, 1)
  const back = levels(speed('comes-back'))
  expect(back.outlet).toBeLessThan(back.inlet)
  expect(back.outlet).toBeGreaterThan(back.inlet - 6)
  const fast = levels(speed('twice'))
  expect(speed('twice')).toBeCloseTo(FAST)
  expect(fast.inlet - fast.throat).toBeCloseTo(4 * (slow.inlet - slow.throat))
})

it('ends as it began, and never shows a slice that runs back', () => {
  expect(progress(0.9999)).toBeCloseTo(1, 3)
  for (let i = 0; i < SLICES; i++)
    for (let frame = 0; frame < FRAMES; frame++) {
      const [a, b] = [sliceAt(i, frame / FRAMES), sliceAt(i, (frame + 1) / FRAMES)]
      if (a && b) expect(b.from).toBeGreaterThanOrEqual(a.from - 1e-6)
    }
})

it('gives the slider the flow of a pipe 50 mm wide', () => {
  const [throat, flow] = model.readings
  const { max } = model.settings[0]!
  expect(throat!.to).toBeCloseTo(speedIn(0, max))
  expect(flow!.to).toBeCloseTo(max * Math.PI * 0.025 ** 2 * 1000, 3)
})
