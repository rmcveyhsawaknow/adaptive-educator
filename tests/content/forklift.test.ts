import { Box3, type BufferAttribute } from 'three'
import { describe, expect, it } from 'vitest'
import {
  balanceAt,
  carriedAt,
  FRAMES,
  frontTurnAt,
  HALF_TRACK,
  HIGH,
  INCH,
  leanAt,
  liftAt,
  LOAD,
  loadAt,
  loadLiftAt,
  REAR,
  rearTurnAt,
  rearWeight,
  steerAt,
  TILT,
  TRUCK,
} from '../../art/study/forklift-motion'
import { build } from '../../art/study/forklift'
import model from '../../content/models/forklift.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const inches = (length: number) => length / INCH
const speed = (phase: number) => (frontTurnAt(phase + 0.001) - frontTurnAt(phase - 0.001)) / 0.002

describe('how the forklift moves', () => {
  it('ends where it starts, without a jump', () => {
    for (const of of [liftAt, loadLiftAt, leanAt, carriedAt, steerAt]) {
      expect(of(0)).toBeCloseTo(0, 9)
      expect(of(0.99999)).toBeCloseTo(0, 6)
    }
    for (let i = 0; i < FRAMES; i++)
      expect(Math.abs(liftAt((i + 1) / FRAMES) - liftAt(i / FRAMES))).toBeLessThan(0.006)
    // Whole turns, and whole fifths of a turn for the wheel with five holes
    expect(frontTurnAt(0.99) / (2 * Math.PI)).toBeCloseTo(-2, 6)
    expect((rearTurnAt(0.99) / (2 * Math.PI)) * 5).toBeCloseTo(-13, 6)
  })

  it('takes the load about 5 inches off the floor, with the balance point further forward', () => {
    expect(inches(loadLiftAt(at('take')))).toBeCloseTo(5.1, 1)
    expect(leanAt(at('take'))).toBe(0)
    expect(carriedAt(at('take'))).toBe(1)
    expect(balanceAt(at('take'))[0]).toBeGreaterThan(balanceAt(0)[0] + 0.05)
  })

  it('leans back before it drives, and drives low', () => {
    expect(leanAt(at('lean'))).toBeCloseTo(TILT, 6)
    expect(speed(at('lean'))).toBeCloseTo(0, 6)
    expect(Math.abs(speed(at('carry')))).toBeGreaterThan(10)
    expect(steerAt(at('carry'))).toBeGreaterThan(0.3)
    expect(leanAt(at('carry'))).toBeCloseTo(TILT, 6)
    for (let i = 0; i < FRAMES; i++)
      if (Math.abs(speed(i / FRAMES)) > 0.01) expect(inches(loadLiftAt(i / FRAMES))).toBeLessThan(6)
  })

  it('raises the load only upright and at a stand, and the balance point rises with it', () => {
    expect(liftAt(at('raise'))).toBeCloseTo(HIGH, 6)
    expect(leanAt(at('raise'))).toBe(0)
    expect(speed(at('raise'))).toBeCloseTo(0, 6)
    expect(balanceAt(at('raise'))[1]).toBeGreaterThan(balanceAt(at('carry'))[1] + 0.02)
  })

  it('keeps the rod in its cylinder', () => {
    const { bodies, pose } = build('low')
    const reach = (name: string, phase: number) => {
      const up = pose!(phase)[name]!.position!.y
      const boxes = bodies
        .find((body) => body.name === name)!
        .pieces.map(({ geometry }) =>
          new Box3().setFromBufferAttribute(geometry.getAttribute('position') as BufferAttribute),
        )
      return [
        Math.min(...boxes.map(({ min }) => min.y)) + up,
        Math.max(...boxes.map(({ max }) => max.y)) + up,
      ] as const
    }
    for (let i = 0; i < FRAMES; i += 4)
      if (leanAt(i / FRAMES) === 0)
        expect(reach('lift-rod', i / FRAMES)[0]).toBeLessThan(reach('lift-barrel', i / FRAMES)[1] - 0.01)
  })

  it('keeps the balance point over the triangle the whole time', () => {
    for (let i = 0; i < FRAMES; i++) {
      const [x] = balanceAt(i / FRAMES)
      expect(x).toBeLessThan(-0.01)
      expect(x).toBeGreaterThan(REAR * INCH)
    }
    expect(HALF_TRACK).toBeGreaterThan(0)
  })

  it('has the load down and the forks down at the end', () => {
    expect(loadLiftAt(at('set-down'))).toBe(0)
    expect(liftAt(at('set-down'))).toBeCloseTo(0, 6)
    expect(balanceAt(at('set-down'))[0]).toBeCloseTo(TRUCK.at * INCH, 9)
  })

  it('shows weights that fit the distances', () => {
    const [rear, front] = model.readings
    const heaviest = model.settings[0]!.max
    expect(rear!.from).toBe(rearWeight(0))
    expect(rear!.to).toBe(rearWeight(heaviest))
    expect(front!.from).toBe(TRUCK.weight - rearWeight(0))
    expect(front!.to).toBe(TRUCK.weight + heaviest - rearWeight(heaviest))
    // The load sits where the numbers say
    expect(loadAt(0)[0]).toBeCloseTo(LOAD.at * INCH, 3)
  })
})
