import { expect, it } from 'vitest'
import model from '../../content/models/chip-transistor.json'
import {
  filmLeft,
  FRAMES,
  GATE,
  hasGlass,
  hasWires,
  isCoated,
  isEtching,
  isImplanting,
  isLit,
  isOn,
  JUMPS,
  metalAt,
  SLICES,
  slicesAt,
} from '../../art/study/chip-transistor-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

it('shows at each step what its text says', () => {
  const off = at('switched-off')
  expect(isOn(off)).toBe(false)
  expect(hasGlass(off) && hasWires(off)).toBe(true)
  expect(isOn(at('switched-on'))).toBe(true)
  const print = at('print-the-gate')
  expect(isCoated(print) && isLit(print)).toBe(true)
  expect(filmLeft(print)).toBe(1)
  expect(slicesAt(print)).toBe(0)
  expect(hasGlass(print)).toBe(false)
  const etch = at('etch-the-film')
  expect(isEtching(etch)).toBe(true)
  expect(filmLeft(etch)).toBeGreaterThan(0.1)
  expect(filmLeft(etch)).toBeLessThan(0.9)
  const implant = at('shoot-in-atoms')
  expect(isImplanting(implant)).toBe(true)
  expect(filmLeft(implant)).toBe(0)
  expect(slicesAt(implant)).toBeGreaterThan(0)
  expect(slicesAt(implant)).toBeLessThan(SLICES.length)
  const wire = at('fill-the-holes')
  expect(hasGlass(wire)).toBe(true)
  expect(hasWires(wire)).toBe(false)
  expect(metalAt(wire)).toBeGreaterThan(0.1)
  expect(metalAt(wire)).toBeLessThan(0.9)
})

it('has a source and a drain that reach just below the edges of the gate', () => {
  expect(SLICES[0].in1).toBeLessThan(GATE.half)
  SLICES.slice(1).forEach(({ from, in1 }, i) => {
    expect(from).toBe(SLICES[i]!.to)
    expect(in1).toBe(SLICES[i]!.in2)
  })
})

it('ends as it starts, and jumps on frames only', () => {
  for (const phase of [0, 0.999]) {
    expect(isOn(phase) || isCoated(phase) || isEtching(phase) || isImplanting(phase)).toBe(false)
    expect(hasGlass(phase) && hasWires(phase)).toBe(true)
    expect(slicesAt(phase)).toBe(SLICES.length)
    expect(metalAt(phase)).toBe(1)
    expect(filmLeft(phase)).toBe(0)
  }
  for (const t of [...JUMPS, ...model.steps.map((step) => step.at)])
    expect(Math.abs(t * FRAMES - Math.round(t * FRAMES))).toBeLessThan(1e-6)
})
