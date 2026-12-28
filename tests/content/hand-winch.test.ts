import { expect, it } from 'vitest'
import {
  APART,
  ARM,
  crankAt,
  drumAt,
  edgeUnder,
  FRAMES,
  freedAt,
  heightAt,
  PAWL,
  pawlAt,
  pawlOutline,
  RATCHET,
  ratchetOutline,
  RATIO,
  REACH,
  TEETH,
  WIND,
} from '../../art/study/hand-winch-motion.ts'
import model from '../../content/models/hand-winch.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const cycle = Array.from({ length: 1001 }, (_, i) => i / 1001)
/** How fast something changes at a moment. */
const speed = (value: (phase: number) => number, phase: number) =>
  (value(phase + 0.001) - value(phase - 0.001)) / 0.002

it('has gears that fit each other and turn in opposite directions', () => {
  expect(REACH.large / REACH.small).toBeCloseTo(TEETH.large / TEETH.small)
  expect(REACH.large + REACH.small).toBeCloseTo(APART)
  expect(RATIO).toBe(3)
  for (const phase of cycle) expect(crankAt(phase)).toBeCloseTo(-3 * drumAt(phase))
})

it('starts and ends with the crate on the floor', () => {
  expect(heightAt(0)).toBe(0)
  expect(heightAt(0.96)).toBeCloseTo(0)
  for (const phase of cycle) expect(heightAt(phase)).toBeGreaterThanOrEqual(-1e-9)
})

it('shows at each step what its text says', () => {
  for (const step of ['turn-crank', 'gears-mesh', 'wind-rope']) {
    // To the right means less than 0 when seen from the front.
    expect(speed(crankAt, at(step))).toBeLessThan(0)
    expect(speed(heightAt, at(step))).toBeGreaterThan(0)
    expect(freedAt(at(step))).toBe(0)
  }
  expect(speed(heightAt, at('pawl-holds'))).toBeCloseTo(0)
  expect(pawlAt(at('pawl-holds'))).toBeCloseTo(0, 2)
  expect(speed(heightAt, at('let-down'))).toBeLessThan(0)
  expect(freedAt(at('let-down'))).toBe(1)
})

it('lets the crate sink only while the pawl is out of the wheel', () => {
  const out = (RATCHET.top - RATCHET.bottom) / Math.hypot(PAWL.x, PAWL.y)
  for (const phase of cycle) {
    if (phase > 0.43 && phase < 0.47) continue // It falls back onto the pawl, less than one tooth
    if (speed(heightAt, phase) < -1e-6) expect(pawlAt(phase)).toBeGreaterThan(out)
  }
})

it('lifts the pawl over each tooth and drops it behind', () => {
  const each = (2 * Math.PI) / RATCHET.teeth
  for (let tooth = 0; tooth < RATCHET.teeth; tooth++) {
    expect(edgeUnder((tooth + 0.001) * each)).toBeCloseTo(RATCHET.bottom, 4)
    expect(edgeUnder((tooth + 0.999) * each)).toBeCloseTo(RATCHET.top, 4)
  }
})

it('moves as far as the first fact says', () => {
  const [crate, hand] = [2 * Math.PI * WIND, 2 * Math.PI * ARM * RATIO]
  expect(crate).toBeCloseTo(0.15, 2)
  expect(hand).toBeCloseTo(1.3, 1)
  expect(hand / crate).toBeGreaterThan(8.5)
  expect(hand / crate).toBeLessThan(9)
})

it('stores the crank often enough to turn the right way', () => {
  for (let i = 0; i < FRAMES; i++)
    expect(Math.abs(crankAt((i + 1) / FRAMES) - crankAt(i / FRAMES))).toBeLessThan(Math.PI / 4)
})

it('never lets the pawl go through the ratchet wheel or its pin through the large gear', () => {
  type Point = [number, number]
  const inside = ([x, y]: Point, shape: Point[]) =>
    shape.reduce((is, [bx, by], i) => {
      const [ax, ay] = shape.at(i - 1)!
      return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !is : is
    }, false)
  /** Points along the edges, close to each other. */
  const along = (shape: Point[]) =>
    shape.flatMap(([bx, by], i) => {
      const [ax, ay] = shape.at(i - 1)!
      return Array.from({ length: 20 }, (_, n): Point => [
        ax + ((bx - ax) * n) / 20,
        ay + ((by - ay) * n) / 20,
      ])
    })
  const turn = ([x, y]: Point, a: number): Point => [
    x * Math.cos(a) - y * Math.sin(a),
    x * Math.sin(a) + y * Math.cos(a),
  ]
  const wheel = ratchetOutline()
  const edge = along(pawlOutline())
  /** How deep a point may lie in the wheel, for the tip that slides over the teeth. */
  const slack = 1 - 0.0006 / RATCHET.top
  for (let i = 0; i < FRAMES; i++) {
    const phase = i / FRAMES
    for (const point of edge) {
      const [x, y] = turn(point, -pawlAt(phase))
      const seen = turn([x + PAWL.x, y + PAWL.y], -drumAt(phase))
      expect(inside([seen[0] / slack, seen[1] / slack], wheel), `${phase}`).toBe(false)
    }
  }
  expect(Math.hypot(PAWL.x, PAWL.y) - 0.0035).toBeGreaterThan(REACH.large * (1 + 0.95 / TEETH.large))
})
