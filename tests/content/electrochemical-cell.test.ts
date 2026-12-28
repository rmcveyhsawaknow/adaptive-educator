import { describe, expect, it } from 'vitest'
import { build } from '../../art/study/electrochemical-cell'
import model from '../../content/models/electrochemical-cell.json'
import {
  bridgeAt,
  copperAt,
  electronAt,
  ELECTRONS,
  ionAt,
  LIFT,
  needleAt,
  runs,
  sizeAt,
  TOUCH,
  volts,
  zincAt,
} from '../../art/study/electrochemical-cell-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const moments = Array.from({ length: 101 }, (_, i) => i / 100)

describe('the electrochemical cell', () => {
  it('lets nothing flow while a foot of the bridge is out of the liquid', () => {
    for (const phase of moments) {
      const dry = bridgeAt(phase) > TOUCH
      expect(runs(phase), `${phase}`).toBe(!dry)
      if (dry) expect(sizeAt(phase, 0.5)).toBe(0)
    }
    expect(bridgeAt(at('open'))).toBeCloseTo(LIFT, 9)
    expect(needleAt(at('open'))).toBe(0)
  })

  it('swings the needle once the bridge is down', () => {
    expect(bridgeAt(at('close'))).toBe(0)
    expect(needleAt(at('close'))).toBe(1)
  })

  it('moves electrons and ions forward, and never shows one on its way back', () => {
    const { pose } = build('low')
    const frames = Array.from({ length: 121 }, (_, i) => pose!(i / 120))
    const balls = Object.keys(frames[0]!).filter((name) => /-\d$/.test(name))
    expect(balls).toHaveLength(ELECTRONS + 8)
    for (const name of balls)
      for (let i = 1; i < frames.length; i++) {
        const [a, b] = [frames[i - 1]![name]!, frames[i]![name]!]
        const far = a.position!.distanceTo(b.position!)
        if (far > 0.025) expect(Math.max(a.scale!.x, b.scale!.x), `${name} ${i}`).toBeLessThan(0.05)
      }
    expect(electronAt(at('electrons') + 0.001, 0)).toBeGreaterThan(electronAt(at('electrons'), 0))
    for (const id of ['electrons', 'balance']) expect(runs(at(id))).toBe(true)
    expect([ionAt(at('balance'), 0), ionAt(at('balance'), 1)].some((way) => way > 0.6 && way < 0.8)).toBe(
      true,
    )
  })

  it('keeps the ions of the bridge in its tube while it moves', () => {
    const { pose } = build('low')
    for (const phase of moments) {
      const poses = pose!(phase)
      const lift = poses['bridge-tube']!.position!.y
      for (const name of ['negative-ions-0', 'negative-ions-1', 'positive-ions-0', 'positive-ions-1']) {
        const way = ionAt(phase, Number(name.at(-1)))
        const { x, y } = poses[name]!.position!
        if (way > 0.75) continue
        // Either in a leg or in the arch around the point between the shoulders
        const high = y - lift
        if (high < 0.1) expect(Math.abs(x), `${name} ${phase}`).toBeCloseTo(0.04, 2)
        else expect((x / 0.04) ** 2 + ((high - 0.1) / 0.028) ** 2, `${name} ${phase}`).toBeCloseTo(1, 1)
      }
    }
  })

  it('makes the zinc thinner and the copper thicker', () => {
    for (const phase of moments.slice(1)) {
      expect(zincAt(phase)).toBeLessThanOrEqual(zincAt(phase - 0.01))
      expect(copperAt(phase)).toBeGreaterThanOrEqual(copperAt(phase - 0.01))
    }
    expect(zincAt(at('worn'))).toBeLessThan(0.6)
  })

  it('reads the voltage of the Nernst equation', () => {
    const [setting, reading] = [model.settings[0]!, model.readings[0]!]
    expect(reading.from).toBeCloseTo(volts(setting.min) * 1000, 0)
    expect(reading.to).toBeCloseTo(volts(setting.max) * 1000, 0)
  })
})
