import { describe, expect, it } from 'vitest'
import model from '../../content/models/solar-array.json'
import {
  acOpenAt,
  BLADES,
  CASES,
  dcOpenAt,
  DOTS,
  dotAt,
  isClosed,
  isLit,
  LAMPS,
  type Lamp,
  lockAt,
  LOOP,
  movedAt,
  PLACES,
  storedAt,
  swingAt,
} from '../../art/study/solar-array-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const phases = Array.from({ length: 501 }, (_, i) => i / 500)
const lit = (id: string) => (Object.keys(LAMPS) as Lamp[]).filter((lamp) => isLit(lamp, at(id)))

describe('the solar array', () => {
  it('ends its cycle where it began', () => {
    for (const of of [
      acOpenAt,
      dcOpenAt,
      (p: number) => lockAt('ac', p),
      (p: number) => lockAt('dc', p),
      storedAt,
    ])
      expect(of(1)).toBeCloseTo(of(0))
    expect(movedAt(1) - movedAt(0)).toBeCloseTo(1)
    expect(Number.isInteger(PLACES)).toBe(true)
    for (let i = 0; i < DOTS; i++) {
      const [end, next] = [dotAt(1, i), dotAt(0, (i + PLACES) % DOTS)]
      for (const k of [0, 1, 2]) expect(end.at[k]).toBeCloseTo(next.at[k]!)
      expect(end.size).toBe(next.size)
    }
    expect(swingAt(1)).toBeCloseTo(swingAt(0))
  })

  it('shows at each step what the text says', () => {
    expect(isClosed(acOpenAt(at('run'))) && isClosed(dcOpenAt(at('run')))).toBe(true)
    expect(lit('run')).toEqual(['panels', 'inverter', 'output', 'grid'])
    expect([acOpenAt(at('ac-off')), dcOpenAt(at('ac-off'))]).toEqual([1, 0])
    expect([lockAt('ac', at('ac-off')), lockAt('dc', at('ac-off'))]).toEqual([1, 0])
    expect(lit('ac-off')).toEqual(['panels', 'inverter', 'grid'])
    expect([dcOpenAt(at('dc-off')), storedAt(at('dc-off')), lockAt('dc', at('dc-off'))]).toEqual([1, 1, 1])
    expect(lit('dc-off')).toEqual(['panels', 'inverter', 'grid'])
    expect([lockAt('ac', at('wait')), lockAt('dc', at('wait'))]).toEqual([1, 1])
    expect(storedAt(at('wait'))).toBeGreaterThan(0.3)
    expect(storedAt(at('wait'))).toBeLessThan(0.7)
    expect(lit('wait')).toEqual(['panels', 'inverter', 'grid'])
    expect(storedAt(at('dead'))).toBe(0)
    expect(lit('dead')).toEqual(['panels', 'grid'])
  })

  it('switches in a safe order', () => {
    for (const phase of phases) {
      // The DC switch never moves while the AC side is on. A lock hangs only on a switch that is off, and the AC switch
      // is locked before the DC switch opens
      if (dcOpenAt(phase) > 0) expect(acOpenAt(phase)).toBe(1)
      if (lockAt('ac', phase) > 0) expect(acOpenAt(phase)).toBe(1)
      if (lockAt('dc', phase) > 0) expect(dcOpenAt(phase)).toBe(1)
      if (phase < 0.8 && dcOpenAt(phase) > 0) expect(lockAt('ac', phase)).toBe(1)
      // Nothing moves in the wires without a closed way
      if (acOpenAt(phase) > 0.02) {
        expect(swingAt(phase)).toBe(0)
        expect(movedAt(phase + 0.001) - movedAt(phase)).toBeCloseTo(0, 1)
      }
    }
  })

  it('keeps the open blades inside their cases', () => {
    const reach = Math.sin(BLADES.open) * BLADES.long + 1.4
    expect(BLADES.dc[1] + reach).toBeLessThan(CASES.dc.right - 1.6)
    expect(BLADES.ac[1] + reach).toBeLessThan(CASES.ac.right - 1.6)
    expect(BLADES.dc[0] + reach).toBeLessThan(BLADES.dc[1])
  })

  it('keeps the live wires of the roof away from the inverter', () => {
    for (const [i, a] of LOOP.entries()) {
      const b = LOOP[i + 1]
      if (!b || Math.max(a[1], b[1]) <= CASES.inverter.top) continue
      // What runs above the case lies on the roof, behind the panels, or in them
      if (Math.min(a[0], b[0]) < CASES.inverter.right && Math.max(a[0], b[0]) > CASES.inverter.left)
        expect(Math.min(a[1], b[1])).toBeGreaterThan(110)
    }
  })

  it('leads the charge through both blades of the DC switch', () => {
    for (const x of BLADES.dc) expect(LOOP.filter((place) => place[0] === x).length).toBeGreaterThan(1)
  })
})
