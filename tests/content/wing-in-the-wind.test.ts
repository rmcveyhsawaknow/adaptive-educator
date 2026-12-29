import { expect, it } from 'vitest'
import model from '../../content/models/wing-in-the-wind.json'
import {
  ANGLES,
  angleAt,
  FRAMES,
  GAP,
  heightAt,
  JUMPS,
  liftAt,
  MEASURED,
  pressureAt,
  showsPressure,
  smokeAt,
  smokeLine,
  stalledLine,
  WHIRLS,
} from '../../art/study/wing-in-the-wind-motion'
import { wingAt } from '../../src/env/rigs/fluids'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const turned = ([x, y]: readonly [number, number], degrees: number) => {
  const a = (degrees * Math.PI) / 180
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)] as const
}

it('shows at each step what its text says', () => {
  expect(smokeAt(at('on-the-balance'))).toBeUndefined()
  expect(smokeAt(at('four-degrees'))).toBe('small')
  expect(smokeAt(at('ten-degrees'))).toBe('large')
  expect(showsPressure(at('feel-the-pressure'))).toBe(true)
  expect(smokeAt(at('it-stalls'))).toBe('steep')
  for (const [id, angle] of [
    ['four-degrees', ANGLES.small],
    ['ten-degrees', ANGLES.large],
    ['feel-the-pressure', ANGLES.large],
    ['it-stalls', ANGLES.steep],
  ] as const)
    expect(angleAt(at(id))).toBeCloseTo(angle, 6)
})

it('draws the lift and drag that the tunnel of the test hall measures', () => {
  for (const name of ['small', 'large', 'steep'] as const) {
    const { lift, drag } = wingAt(ANGLES[name])
    expect(MEASURED[name].lift).toBeCloseTo(lift, 1)
    expect(MEASURED[name].drag).toBeCloseTo(drag, 2)
  }
  expect(wingAt(ANGLES.steep).stalled).toBe(true)
  expect(wingAt(ANGLES.large).stalled).toBe(false)
})

it('has a flow that lifts the wing, and that goes around it', () => {
  // Thin wings gain about 0.11 for each degree.
  expect((liftAt(6) - liftAt(2)) / 4).toBeCloseTo(0.12, 1)
  for (const x of [-0.03, 0, 0.03]) {
    expect(pressureAt(x, 1, 10)).toBeLessThan(0)
    expect(pressureAt(x, -1, 10)).toBeGreaterThan(0)
  }
  for (const degrees of [ANGLES.small, ANGLES.large, ANGLES.steep])
    for (let height = -0.084; height < 0.086; height += 0.006)
      for (const spot of degrees === ANGLES.steep ? stalledLine(height) : smokeLine(height, degrees)) {
        const [x, y] = turned(spot, degrees)
        if (x < -0.036 || x > 0.11) continue
        expect(y < heightAt(x, -1) || y > heightAt(x, 1), `${degrees}° at ${spot}`).toBe(true)
      }
})

it('has puffs above the wing that are ahead of those below it, and never meet them again', () => {
  // Two puffs that part at the front: count the gaps that each needs to pass the back of the wing.
  const lines = Array.from({ length: 34 }, (_, i) => smokeLine(-0.084 + i * 0.005, ANGLES.large))
  const isAbove = (line: readonly (readonly [number, number])[]) =>
    line.some((spot) => Math.abs(spot[0]) < GAP && turned(spot, ANGLES.large)[1] > 0)
  const gaps = (line: readonly (readonly [number, number])[]) => line.filter(([x]) => x < 0.112).length
  const first = lines.findIndex(isAbove)
  expect(gaps(lines[first]!)).toBeLessThan(gaps(lines[first - 1]!))
})

it('keeps the whirls behind and above the wing', () => {
  for (const { x, y, high } of WHIRLS) {
    const [back, up] = turned([x, y - high], ANGLES.steep)
    if (back < 0.11) expect(up).toBeGreaterThan(heightAt(back, 1) - 0.002)
  }
})

it('ends as it starts, and jumps on frames only', () => {
  expect(angleAt(0)).toBe(ANGLES.small)
  expect(angleAt(1)).toBeCloseTo(ANGLES.small, 6)
  expect(smokeAt(0) ?? smokeAt(0.999)).toBeUndefined()
  for (const t of [...JUMPS, ...model.steps.map((step) => step.at)])
    expect(Math.abs(t * FRAMES - Math.round(t * FRAMES))).toBeLessThan(1e-6)
})
