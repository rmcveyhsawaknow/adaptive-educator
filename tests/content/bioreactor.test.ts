import { describe, expect, it } from 'vitest'
import model from '../../content/models/bioreactor.json'
import {
  acidAt,
  BUBBLES,
  bubbleAt,
  CELLS,
  cellAt,
  growthAt,
  heatAt,
  levelAt,
  oxygenAt,
  RUN,
  SPARGER,
  stirAt,
  surfaceAt,
  VESSEL,
} from '../../art/study/bioreactor-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const phases = Array.from({ length: 101 }, (_, i) => i / 100)
/** How far a place stands from the axis of the tank. */
const outOf = ([x, , z]: readonly [number, number, number]) => Math.hypot(x, z)
const cells = (phase: number) =>
  [...Array(CELLS).keys()].map((n) => cellAt(n, phase)).filter(({ size }) => size > 0.05)
const bubbles = (phase: number) =>
  [...Array(BUBBLES).keys()].map((n) => bubbleAt(n, phase)).filter(({ size }) => size > 0.05)

describe('the bioreactor', () => {
  it('starts and ends its cycle empty, cold and still', () => {
    expect(levelAt(0)).toBe(0)
    expect(levelAt(1)).toBeCloseTo(0, 6)
    expect(heatAt(0)).toBe(20)
    expect(heatAt(1)).toBeCloseTo(heatAt(0), 6)
    expect(cells(0).length).toBe(0)
    expect(bubbles(1).length).toBe(0)
  })

  it('fills and warms the tank before anything lives in it', () => {
    const phase = at('warm')
    expect(levelAt(phase), 'there is broth in it').toBeGreaterThan(20)
    expect(heatAt(phase), 'and it is nearly at the temperature of the cells').toBeGreaterThan(34)
    expect(heatAt(RUN.seed)).toBeCloseTo(37, 1)
    expect(cells(phase).length, 'no cells yet').toBe(0)
    expect(bubbles(phase).length, 'and no air').toBe(0)
  })

  it('holds the broth at the temperature of the cells for the whole run', () => {
    for (let phase = RUN.seed; phase <= RUN.harvest; phase += 0.01)
      expect(heatAt(phase), `at ${phase.toFixed(2)}`).toBeCloseTo(37, 1)
    expect(heatAt(1), 'and cools it once the tank is empty').toBe(20)
  })

  it('grows the cells only once they are in, and never shrinks them before the harvest', () => {
    expect(growthAt(at('warm'))).toBe(0)
    expect(cells(at('seed')).length, 'a few at the start').toBeGreaterThan(0)
    expect(cells(at('seed')).length).toBeLessThan(CELLS)
    expect(cells(at('hold')).length, 'and many later').toBeGreaterThan(cells(at('seed')).length)
    let last = 0
    for (let phase = RUN.seed; phase <= RUN.harvest; phase += 0.01) {
      expect(growthAt(phase), `at ${phase.toFixed(2)}`).toBeGreaterThanOrEqual(last - 1e-9)
      last = growthAt(phase)
    }
  })

  it('keeps every cell inside the tank and under the top of the broth', () => {
    for (const phase of phases)
      for (const { at: place } of cells(phase)) {
        expect(outOf(place), `a cell at ${phase.toFixed(2)}`).toBeLessThan(VESSEL.r - 2)
        expect(place[1], 'stands above the floor').toBeGreaterThan(VESSEL.floor)
        expect(place[1], 'and under the top of the broth').toBeLessThan(surfaceAt(phase))
      }
  })

  it('sends the bubbles up from the ring of holes, and only after the air is on', () => {
    expect(bubbles(at('seed')).length, 'the air is off while the cells are added').toBe(0)
    expect(bubbles(at('air')).length, 'and on once the oxygen has fallen').toBeGreaterThan(0)
    for (const phase of phases)
      for (const { at: place } of bubbles(phase)) {
        expect(place[1], `a bubble at ${phase.toFixed(2)} starts at the sparger`).toBeGreaterThanOrEqual(
          SPARGER.y,
        )
        expect(place[1], 'and ends under the top of the broth').toBeLessThan(surfaceAt(phase))
        expect(Math.abs(outOf(place) - SPARGER.r), 'over the ring of holes').toBeLessThan(2)
      }
  })

  it('lets the oxygen fall when the cells go in, and holds it at half from then on', () => {
    expect(oxygenAt(0), 'full of air at the start').toBe(100)
    expect(oxygenAt(at('air')), 'falling while the air goes on').toBeLessThan(100)
    expect(oxygenAt(at('air')), 'and not yet at the set point').toBeGreaterThan(50)
    expect(oxygenAt(RUN.air), 'half once the air has done its work').toBeCloseTo(50, 0)
    for (let phase = RUN.air; phase <= RUN.harvest; phase += 0.01)
      expect(oxygenAt(phase), `at ${phase.toFixed(2)}`).toBeGreaterThan(40)
    expect(oxygenAt(at('hold')), 'the feed costs some oxygen').toBeLessThan(50)
    expect(oxygenAt(RUN.harvest), 'and the controller brings it back').toBeCloseTo(50, 0)
  })

  it('lets the broth turn acid and brings it back to where it was', () => {
    expect(acidAt(at('seed'))).toBe(7.1)
    expect(acidAt(at('hold') - 0.05), 'the cells make acid').toBeLessThan(7.0)
    expect(acidAt(RUN.harvest), 'the controller puts it right').toBeCloseTo(7.1, 2)
    for (const phase of phases) {
      expect(acidAt(phase), `at ${phase.toFixed(2)}`).toBeGreaterThan(6.8)
      expect(acidAt(phase)).toBeLessThanOrEqual(7.1)
    }
  })

  it('feeds the tank without filling it over the rim, and empties it at the end', () => {
    expect(levelAt(at('feed') + 0.08), 'the feed raises the level').toBeGreaterThan(levelAt(at('air')))
    for (const phase of phases)
      expect(surfaceAt(phase), `the broth at ${phase.toFixed(2)}`).toBeLessThan(VESSEL.rim - 4)
    expect(levelAt(at('harvest')), 'the harvest has begun').toBeLessThan(levelAt(RUN.hold))
    expect(levelAt(RUN.empty), 'and the tank ends empty').toBeCloseTo(0, 6)
  })

  it('turns the shaft the whole run and stops once the tank is empty', () => {
    expect(stirAt(0)).toBe(0)
    expect(stirAt(0.5)).toBeGreaterThan(stirAt(0.4))
    expect(stirAt(1)).toBe(stirAt(RUN.empty))
    expect(stirAt(1) % 360).toBeCloseTo(0, 6)
  })

  it('shows each step at the moment its words describe', () => {
    expect(at('warm')).toBeLessThan(RUN.seed)
    expect(at('seed')).toBeGreaterThanOrEqual(RUN.seed)
    expect(at('seed')).toBeLessThan(RUN.air)
    expect(at('air'), 'the air step is shown while the bubbles are starting').toBeGreaterThan(
      RUN.air - 0.08,
    )
    expect(at('air')).toBeLessThanOrEqual(RUN.air)
    expect(at('feed')).toBeCloseTo(RUN.feed, 2)
    expect(at('hold')).toBeGreaterThan(RUN.hold)
    expect(at('harvest')).toBeGreaterThan(RUN.harvest)
    expect(at('harvest')).toBeLessThan(RUN.empty)
  })
})
