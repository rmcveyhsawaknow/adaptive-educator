import { describe, expect, it } from 'vitest'
import model from '../../content/models/drug-pocket.json'
import {
  ANGSTROM,
  atomsAt,
  BALLS,
  bondAt,
  CARBON_DIOXIDE,
  DOTS,
  DRUG,
  gap,
  type Guest,
  guestAt,
  POCKET,
  radiusAt,
  SEAT,
  ZINC,
} from '../../art/study/drug-pocket-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const GUESTS: Guest[] = ['in', 'out', 'drug', 'blocked', 'water']
const seen = (phase: number) => GUESTS.filter((guest) => guestAt(guest, phase).size > 0.5)

describe('the drug in its pocket', () => {
  it('has a pocket that is 15 ångströms deep and wide', () => {
    expect((POCKET.mouth - POCKET.floor) / ANGSTROM).toBeCloseTo(15, 0)
    expect((2 * POCKET.wide) / ANGSTROM).toBeCloseTo(15, 0)
  })

  it('shows at each step what its text tells', () => {
    expect(seen(at('comes-in'))).toEqual(['in', 'water'])
    expect(seen(at('goes-out'))).toEqual(['out'])
    expect(seen(at('drifts-in'))).toEqual(['drug', 'water'])
    expect(seen(at('holds'))).toEqual(['drug'])
    expect(seen(at('blocked'))).toEqual(['drug', 'blocked'])
    expect(seen(at('lets-go'))).toEqual(['drug'])
  })

  it('lets the drug sit on the zinc with its head, inside the walls', () => {
    const drug = guestAt('drug', at('holds'))
    expect(drug.at).toEqual(SEAT)
    expect(gap(drug.at, ZINC) / ANGSTROM).toBeCloseTo(2, 1)
    for (const { place, ball } of atomsAt(DRUG, drug))
      expect(Math.hypot(place[0], place[2]) + ball).toBeLessThan(radiusAt(place[1]))
  })

  it('has a hydrogen bond only while the drug is in its place', () => {
    expect(bondAt(at('holds'))).toBe(1)
    for (const id of ['comes-in', 'goes-out', 'drifts-in', 'lets-go']) expect(bondAt(at(id))).toBe(0)
    // It starts at an oxygen of the head and ends at the polar wall
    const oxygen = atomsAt(DRUG, guestAt('drug', at('holds')))[2]!.place
    expect(gap(DOTS[0]!, oxygen)).toBeLessThan(BALLS.oxygen + 1.2)
    expect(DOTS.at(-1)![0]).toBeGreaterThan(radiusAt(DOTS.at(-1)![1]) - 2.2)
  })

  it('never lets the turned-away gas touch the drug, or get to the zinc', () => {
    for (let phase = 0.6; phase <= 0.78; phase += 0.005) {
      const gas = atomsAt(CARBON_DIOXIDE, guestAt('blocked', phase))
      const drug = atomsAt(DRUG, guestAt('drug', phase))
      for (const a of gas)
        for (const b of drug) expect(gap(a.place, b.place)).toBeGreaterThan(a.ball + b.ball)
    }
  })

  it('has the drug on its way in, with the head ahead, and later on its way out', () => {
    expect(guestAt('drug', at('drifts-in')).at[1]).toBeLessThan(POCKET.mouth)
    expect(guestAt('drug', at('drifts-in') + 0.03).at[1]).toBeLessThan(
      guestAt('drug', at('drifts-in')).at[1],
    )
    expect(guestAt('drug', at('lets-go') + 0.03).at[1]).toBeGreaterThan(
      guestAt('drug', at('lets-go')).at[1],
    )
  })

  it('ends as it began, with water on the zinc', () => {
    for (const phase of [0, 1]) {
      expect(seen(phase)).toEqual(['water'])
      expect(gap(guestAt('water', phase).at, SEAT)).toBeCloseTo(0)
    }
  })
})
