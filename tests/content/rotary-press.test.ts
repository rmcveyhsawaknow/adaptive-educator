import { describe, expect, it } from 'vitest'
import model from '../../content/models/rotary-press.json'
import {
  BORE,
  CHUTE,
  dieAt,
  feedAt,
  lowerAt,
  powderAt,
  STATION,
  tabletAt,
  thickAt,
  TOP,
  turn,
  TURRET,
  upperAt,
} from '../../art/study/rotary-press-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
/** How far a place stands from the turret axis. */
const outOf = ([x, , z]: readonly [number, number, number]) =>
  Math.hypot(x - TURRET.at[0], z - TURRET.at[2])
const degrees = Array.from({ length: 360 }, (_, i) => i)
const grains = (phase: number) => [0, 1, 2].map((n) => powderAt(n, phase)).filter(({ size }) => size > 0.5)

describe('the tablet press', () => {
  it('ends its cycle where it began', () => {
    expect(lowerAt(dieAt(1))).toBeCloseTo(lowerAt(dieAt(0)), 6)
    expect(upperAt(dieAt(1))).toBeCloseTo(upperAt(dieAt(0)), 6)
    expect(dieAt(1) - dieAt(0)).toBe(360)
    expect(tabletAt(0).size).toBe(0)
    expect(tabletAt(1).size).toBe(0)
  })

  it('fills the die under the feed frame, with the lower punch deep', () => {
    const phase = at('fill')
    const deg = turn(dieAt(phase))
    expect(deg, 'the die is under the feed frame').toBeGreaterThan(STATION.feed[0])
    expect(deg).toBeLessThan(STATION.feed[1])
    expect(lowerAt(deg), 'the punch is deeper than it will be after dosing').toBeLessThan(lowerAt(0) - 1)
    expect(grains(phase).length, 'powder is in the bore').toBeGreaterThan(0)
  })

  it('strikes the dose off after the scraper, with the punch risen', () => {
    const [before, after] = [lowerAt(300), lowerAt(turn(dieAt(at('dose'))))]
    expect(after, 'the punch has come up again').toBeGreaterThan(before)
    expect(after, 'and stands below the table top').toBeLessThan(TOP)
    expect(turn(dieAt(at('dose'))), 'the die has passed the scraper').toBeGreaterThan(0)
    expect(turn(dieAt(at('dose')))).toBeLessThan(STATION.pre)
  })

  it('squeezes the air out before it presses', () => {
    const [pre, press] = [at('pre-press'), at('press')]
    expect(Math.abs(turn(dieAt(pre)) - STATION.pre), 'the first pair').toBeLessThan(3)
    expect(Math.abs(turn(dieAt(press)) - STATION.main), 'the big pair').toBeLessThan(3)
    expect(thickAt(press), 'the tablet is thinner than at the first pair').toBeLessThan(thickAt(pre))
    expect(thickAt(press)).toBeGreaterThan(2)
    expect(upperAt(turn(dieAt(pre))), 'the upper punch is in the bore').toBeLessThan(TOP)
    expect(upperAt(turn(dieAt(press)))).toBeLessThan(TOP)
  })

  it('makes the tablet where the big pair of rollers is, and not before', () => {
    expect(tabletAt(at('pre-press')).size).toBe(0)
    expect(tabletAt(at('press') + 0.05).size).toBeGreaterThan(0.5)
    expect(grains(at('press') + 0.05).length, 'the powder is gone').toBe(0)
  })

  it('lifts the tablet to the table top and sweeps it into the chute', () => {
    const eject = at('eject')
    expect(turn(dieAt(eject))).toBeGreaterThan(STATION.eject[0])
    expect(lowerAt(turn(dieAt(eject))), 'the punch is on its way up').toBeGreaterThan(lowerAt(STATION.main))
    expect(lowerAt(STATION.take), 'and stands level with the table at the blade').toBeCloseTo(TOP, 6)
    const taken = tabletAt(at('take-off'))
    expect(taken.size, 'the tablet is still there').toBeGreaterThan(0.5)
    expect(taken.at[0], 'and has left the ring of dies').toBeLessThan(-TURRET.ring)
    expect(tabletAt(0.99).size, 'it has reached the bin').toBe(0)
  })

  it('keeps the powder and the tablet inside the bore until the tablet is lifted out', () => {
    for (let phase = 0.11; phase < 0.55; phase += 0.01) {
      const deg = dieAt(phase)
      for (const { at: place } of grains(phase)) {
        expect(Math.abs(outOf(place) - TURRET.ring), `powder at ${phase.toFixed(2)}`).toBeLessThan(BORE)
        expect(place[1], `powder sits on the punch at ${phase.toFixed(2)}`).toBeGreaterThan(lowerAt(deg))
        expect(place[1]).toBeLessThan(TOP)
      }
    }
  })

  it('never lets an upper punch reach into the feed frame or the scraper', () => {
    for (const deg of degrees) {
      const place = turn(deg)
      if (place >= STATION.feed[0] && place <= STATION.feed[1])
        expect(upperAt(deg), `over the feed frame at ${deg}`).toBeGreaterThan(TOP + 7)
      if (Math.abs(place - STATION.scraper) < 6)
        expect(upperAt(deg), `over the scraper at ${deg}`).toBeGreaterThan(TOP + 4)
    }
  })

  it('keeps every punch between the cams and clear of the base', () => {
    for (const deg of degrees) {
      expect(lowerAt(deg), `the lower punch at ${deg}`).toBeLessThanOrEqual(TOP + 1e-9)
      expect(lowerAt(deg) - 25.5, `its head at ${deg}`).toBeGreaterThan(23)
      expect(upperAt(deg) + 15.5, `the upper head at ${deg}`).toBeLessThan(92)
    }
  })

  it('drops the powder from the hopper into the feed frame, and nowhere else', () => {
    for (let phase = 0; phase < 1; phase += 0.02)
      for (const n of [0, 1, 2]) {
        const { at: place, size } = feedAt(n, phase)
        if (size <= 0.5) continue
        expect(place[1], `the grain ${n} at ${phase.toFixed(2)}`).toBeGreaterThan(TOP + 4)
        expect(outOf(place), 'stays clear of the punches').toBeLessThan(TURRET.ring - 8)
      }
  })

  it('carries the tablet down the chute without leaving the machine', () => {
    for (const place of CHUTE) {
      expect(place[0]).toBeGreaterThan(-45)
      expect(place[1]).toBeGreaterThan(22)
    }
    for (let phase = 0.81; phase <= 1; phase += 0.01) {
      const { at: place } = tabletAt(phase)
      expect(place[1], `the tablet at ${phase.toFixed(2)}`).toBeLessThanOrEqual(TOP + 2)
    }
  })
})
