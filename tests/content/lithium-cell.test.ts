import { describe, expect, it } from 'vitest'
import model from '../../content/models/lithium-cell.json'
import {
  CAN,
  chargerAt,
  closedAt,
  electronAt,
  HIGH,
  ionAt,
  lampAt,
  PAIRS,
  RINGS,
} from '../../art/study/lithium-cell-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const each = PAIRS.map((_, i) => i)
const inside = (rings: readonly (readonly [number, number])[], x: number) =>
  rings.some(([from, to]) => Math.abs(x) >= from && Math.abs(x) <= to)

describe('the lithium-ion cell', () => {
  it('packs its rings without gaps from the middle to the can', () => {
    const all = Object.values(RINGS)
      .flat()
      .sort((a, b) => a[0] - b[0])
    all.slice(1).forEach(([from], i) => expect(from).toBeCloseTo(all[i]![1], 6))
    expect(all.at(-1)![1]).toBeLessThan(CAN.inner)
  })

  it('has its lithium in the graphite when charged, and in the metal oxide when empty', () => {
    for (const i of each) {
      expect(inside(RINGS.graphite, ionAt(at('full'), i)[0])).toBe(true)
      expect(inside(RINGS.oxide, ionAt(at('empty'), i)[0])).toBe(true)
      expect(ionAt(1, i)).toEqual(ionAt(0, i))
      expect(electronAt(1, i)).toEqual(electronAt(0, i))
    }
  })

  it('keeps electrons in the copper when charged, and in the aluminum when empty', () => {
    for (const i of each) {
      expect(inside(RINGS.copper, electronAt(at('full'), i)[0])).toBe(true)
      expect(inside(RINGS.aluminum, electronAt(at('empty'), i)[0])).toBe(true)
    }
  })

  it('never takes an electron through the separator between the copper and the aluminum', () => {
    for (const i of each)
      for (let phase = 0; phase <= 1; phase += 0.002) {
        const [x, y] = electronAt(phase, i)
        if (y > 0.037 && y < 0.1845 && Math.abs(x) < CAN.outer)
          expect(inside(RINGS.separator, x)).toBe(false)
      }
  })

  it('has some ions on their way and some electrons outside while the lamp is on', () => {
    expect(each.some((i) => inside(RINGS.separator, ionAt(at('cross'), i)[0]))).toBe(true)
    expect(each.some((i) => electronAt(at('outside'), i)[1] === HIGH)).toBe(true)
    expect(lampAt(at('outside'))).toBe(1)
    expect(chargerAt(at('outside'))).toBe(0)
  })

  it('uses the lamp or the charger, never both', () => {
    for (let phase = 0; phase <= 1; phase += 0.005) expect(lampAt(phase) * chargerAt(phase)).toBe(0)
    expect(closedAt(at('full'), 'lamp') + closedAt(at('full'), 'charger')).toBe(0)
    expect(closedAt(at('empty'), 'lamp') + closedAt(at('empty'), 'charger')).toBe(0)
    expect(closedAt(at('cross'), 'lamp')).toBe(1)
    expect(closedAt(at('charge'), 'charger')).toBe(1)
    expect(chargerAt(at('charge'))).toBe(1)
    expect(lampAt(at('empty'))).toBe(0)
  })
})
