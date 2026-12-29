import { describe, expect, it } from 'vitest'
import model from '../../content/models/substation-transformer.json'
import {
  COILS,
  CORE,
  EACH,
  flagAt,
  type Flow,
  flowAt,
  HV_BUSHING,
  LV_BUSHING,
  RADIATOR,
  TANK,
  tapAt,
  WAYS,
  WINDOWS,
} from '../../art/study/substation-transformer-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const FLOWS = Object.keys(WAYS) as Flow[]
/** What can be seen of a flow at a moment. */
const seen = (flow: Flow, phase: number) =>
  WAYS[flow].flatMap((_, way) =>
    Array.from({ length: EACH[flow] }, (_, nth) => flowAt(flow, way, nth, phase)).filter(
      (g) => g.size > 0.5,
    ),
  )
const shown = (phase: number) => FLOWS.filter((flow) => seen(flow, phase).length > 0).sort()
/** Every place on a way, walked in small steps. */
const walk = (flow: Flow, way: number, steps = 60) =>
  Array.from({ length: steps + 1 }, (_, i) => placeOn(flow, way, i / steps))
const placeOn = (flow: Flow, way: number, share: number) => {
  const line = WAYS[flow][way]!
  const long = line.slice(1).map((b, i) => Math.hypot(...b.map((n, k) => n - line[i]![k]!)))
  const all = long.reduce((sum, n) => sum + n, 0)
  let rest = share * all
  let i = 0
  while (i < long.length - 1 && rest > long[i]!) rest -= long[i++]!
  const [a, b, t] = [line[i]!, line[i + 1]!, long[i] ? rest / long[i]! : 0]
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] as const
}
/** The ball that stands for one thing moving, in millimeters. */
const BALL = 3

describe('the substation transformer', () => {
  it('works through its round in order, and ends as it began', () => {
    const order: Flow[] = ['in', 'field', 'out', 'oil']
    for (const [i, flow] of order.slice(1).entries())
      expect(WINDOWS[order[i]!][0], flow).toBeLessThan(WINDOWS[flow][0])
    for (const phase of [0, 1]) expect(shown(phase)).toEqual([])
    expect(tapAt(0)).toBeCloseTo(0)
    expect(tapAt(1)).toBeCloseTo(1) // one whole turn, so it stands where it stood
    expect(flagAt(0)).toBeCloseTo(0)
    expect(flagAt(1)).toBeCloseTo(0)
  })

  it('shows at each step what the step says', () => {
    expect(shown(at('power-in'))).toEqual(['in'])
    expect(shown(at('field'))).toEqual(['field', 'in'])
    expect(shown(at('power-out'))).toEqual(['field', 'out'])
    expect(shown(at('cooling'))).toEqual(['oil'])
    expect(tapAt(at('tap'))).toBeGreaterThan(0.5)
    expect(flagAt(at('trip'))).toBeGreaterThan(0.5)
  })

  it('turns the tap changer and lets the flag fall back', () => {
    expect(tapAt(at('cooling'))).toBeCloseTo(0)
    expect(tapAt(0.95)).toBeCloseTo(1)
    expect(flagAt(at('tap'))).toBeCloseTo(0)
    expect(flagAt(0.999)).toBeLessThan(flagAt(at('trip')))
  })

  it('brings the current in at the high voltage side and out at the low voltage side', () => {
    for (const way of [0, 1, 2]) {
      const start = placeOn('in', way, 0)
      const end = placeOn('out', way, 1)
      expect(start[1]).toBeGreaterThan(TANK.tall + HV_BUSHING.high)
      expect(start[2]).toBeCloseTo(HV_BUSHING.z)
      expect(end[1]).toBeGreaterThan(TANK.tall + LV_BUSHING.high)
      expect(end[2]).toBeCloseTo(LV_BUSHING.z)
      expect(Math.abs(end[0])).toBeCloseTo(Math.abs(LV_BUSHING.at[way]!))
    }
  })

  it('keeps the current on its own coil and clear of the other one', () => {
    for (const [flow, own, other] of [
      ['in', COILS.hv - 2, COILS.lv - 2],
      ['out', COILS.lv - 2, COILS.hv - 2],
    ] as const)
      for (const way of [0, 1, 2])
        for (const place of walk(flow, way)) {
          const round = Math.hypot(place[0] - CORE.at[way]!, place[2])
          const high = place[1] > COILS.at - COILS.high / 2 + 2
          if (!high || place[1] > COILS.at + COILS.high / 2 - 2) continue
          expect(Math.abs(round - own), `${flow} ${way}`).toBeLessThan(0.8) // the chords of the turn
          expect(Math.abs(round - other), `${flow} ${way}`).toBeGreaterThan(2.4)
          expect(round, `${flow} ${way}`).toBeGreaterThan(CORE.wide)
          expect(place[2], `${flow} ${way}`).toBeGreaterThan(-0.001) // the open side of the cut
        }
  })

  it('keeps the field out of the steel it runs round', () => {
    for (const way of [0, 1])
      for (const place of walk('field', way)) {
        const near = CORE.at.some((x) => Math.abs(place[0] - x) < CORE.wide / 2 + BALL)
        const high = place[1] > CORE.from - CORE.wide / 2 && place[1] < CORE.to + CORE.wide / 2
        if (near || high) expect(place[2], `field ${way}`).toBeGreaterThan(CORE.wide / 2 + BALL / 2) // the open side of the cut // prettier-ignore
      }
  })

  it('takes the oil out and back through the pipes of the radiator, and never through a wall', () => {
    for (const way of [0, 1])
      for (const place of walk('oil', way)) {
        const wall =
          Math.abs(place[0]) > TANK.wide - TANK.wall - BALL && Math.abs(place[0]) < TANK.wide + BALL
        const out = wall
        if (out) {
          const pipe = Math.min(Math.abs(place[1] - RADIATOR.from), Math.abs(place[1] - RADIATOR.to))
          expect(pipe, `oil ${way}`).toBeLessThan(2.6)
          expect(Math.abs(place[2] - 17), `oil ${way}`).toBeLessThan(1) // the header pipes
        }
        expect(place[1], `oil ${way}`).toBeGreaterThan(0)
        expect(Math.abs(place[2]), `oil ${way}`).toBeLessThan(TANK.deep - TANK.wall)
        const coil = CORE.at.some(
          (x) => Math.hypot(place[0] - x, place[2]) < COILS.hv + BALL && place[1] < COILS.at + COILS.high / 2 + BALL && place[1] > COILS.at - COILS.high / 2 - BALL, // prettier-ignore
        )
        expect(coil, `oil ${way}`).toBe(false)
      }
  })
})
