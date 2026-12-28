import { expect, it } from 'vitest'
import { balance, CRATE, forcesAt, FRAMES, JUMPS, ROOF } from '../../art/study/roof-truss-motion.ts'
import model from '../../content/models/roof-truss.json'

const at = (id: string) => forcesAt(model.steps.find((step) => step.id === id)!.at)

it('keeps every joint in balance', () => {
  for (const [peak, middle] of [
    [ROOF, 0],
    [ROOF, CRATE],
    [0, 9],
  ] as const) {
    const { rafter, tie, post, wall } = balance(peak, middle)
    // A rafter is 5 long, 4 across and 3 up
    expect(2 * rafter * 0.6).toBeCloseTo(peak + post)
    expect(rafter * 0.8).toBeCloseTo(tie)
    expect(wall).toBeCloseTo(rafter * 0.6)
    expect(2 * wall).toBeCloseTo(peak + middle)
  }
})

it('shows at each step what its text says', () => {
  expect(at('empty')).toEqual({ crate: false, roof: 0, rafter: 0, tie: 0, wall: 0, post: 0 })
  expect(at('roof-on')).toMatchObject({ roof: 12, rafter: 0, tie: 0 })
  expect(at('rafters-push')).toMatchObject({ rafter: 10, tie: 0, wall: 0 })
  expect(at('tie-holds')).toMatchObject({ tie: 8, wall: 0, post: 0 })
  expect(at('walls-carry')).toMatchObject({ wall: 6, post: 0, crate: false })
  const last = at('crate-hangs')
  expect(last).toMatchObject({ crate: true, post: 6 })
  expect([last.rafter, last.tie, last.wall]).toEqual([15, 12, 9])
})

it('gives the readings that follow from the load', () => {
  const [setting] = model.settings
  const most = balance(setting!.max, 0)
  expect(model.readings.map(({ from }) => from)).toEqual([0, 0, 0])
  expect(model.readings.map(({ to }) => to)).toEqual([most.rafter, most.tie, most.wall])
})

it('jumps only on a frame, and ends as it starts', () => {
  for (const jump of JUMPS) expect(jump * FRAMES).toBeCloseTo(Math.round(jump * FRAMES), 9)
  expect(forcesAt(0.99)).toEqual(forcesAt(0))
})
