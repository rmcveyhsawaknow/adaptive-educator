import { expect, it } from 'vitest'
import { assembly, FRAMES, JUMPS, SIZE, WAIT } from '../../art/study/shaft-bearing-motion.ts'
import model from '../../content/models/shaft-bearing.json'

const at = (id: string) => assembly(model.steps.find((step) => step.id === id)!.at)
const cycle = Array.from({ length: 1001 }, (_, i) => (i / 1001) * 0.979)

it('shows at each step what its text says', () => {
  const wait = at('line-up')
  expect(wait.bushing).toBe(WAIT.bushing)
  expect(wait.shaft.there).toBe(false)
  // The front of the bushing is still outside the housing
  expect(wait.bushing).toBeGreaterThan(2 * SIZE.half)

  const press = at('press-in')
  expect(press.bushing).toBeGreaterThan(0.2 * SIZE.half)
  expect(press.bushing).toBeLessThan(1.8 * SIZE.half)
  // The tool pushes on its end
  expect(press.tool).toEqual({ there: true, out: press.bushing })

  const slide = at('slide-in')
  expect(slide.bushing).toBe(0)
  expect(slide.tool.there).toBe(false)
  expect(slide.shaft).toMatchObject({ there: true, out: 0, low: SIZE.rest, turns: 0 })
  expect(slide.oil).toBe(0)

  const oil = at('let-oil-in')
  expect(oil.oil).toBe(1)
  expect(oil.shaft).toMatchObject({ low: SIZE.rest, turns: 0 })

  const run = at('run')
  expect(run.shaft.low).toBeCloseTo(SIZE.runs)
  expect(run.shaft.turns).toBeGreaterThan(1)
  expect(run.shaft.turns).toBeLessThan(assembly(0.95).shaft.turns)
})

it('never lets the shaft and the bushing pass through each other', () => {
  for (const phase of cycle) {
    const { bushing, shaft, tool } = assembly(phase)
    expect(shaft.low + SIZE.shaft).toBeLessThan(SIZE.bore)
    if (shaft.there) {
      expect(bushing).toBe(0)
      expect(tool.there).toBe(false)
    }
  }
  // At rest the shaft all but touches the bushing, and while it turns there is a film
  expect(SIZE.bore - SIZE.shaft - SIZE.rest).toBeLessThan(0.1)
  expect(SIZE.bore - SIZE.shaft - SIZE.runs).toBeGreaterThan(0.5)
})

it('gives the clearance that the sizes in the text lead to', () => {
  const [setting, reading] = [model.settings[0]!, model.readings[0]!]
  // The hole is 10 micrometers over 25 mm, and the shaft is smaller than 25 mm by the setting
  expect(reading.from).toBe(10 + setting.min)
  expect(reading.to).toBe(10 + setting.max)
})

it('jumps only on a frame, and ends whole turns before it starts again', () => {
  for (const jump of JUMPS) expect(Math.abs(jump * FRAMES - Math.round(jump * FRAMES))).toBeLessThan(1e-9)
  expect(assembly(0.97).shaft.turns % 1).toBeCloseTo(0)
})
