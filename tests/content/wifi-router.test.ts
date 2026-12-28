import { describe, expect, it } from 'vitest'
import { lookupAt, MANY, packetAt, PLACE, waveAt, WAYS } from '../../art/study/wifi-router-motion'
import model from '../../content/models/wifi-router.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const near = (kind: keyof typeof WAYS, phase: number, place: readonly [number, number]) =>
  Array.from({ length: MANY }, (_, i) => packetAt(kind, phase, i)).some(
    ({ x, y, seen }) => seen > 0.9 && Math.hypot(x - place[0], y - place[1]) < 0.012,
  )

describe('the Wi-Fi router', () => {
  it('starts and ends with no packet and no wave', () => {
    for (const phase of [0, 1]) {
      for (const kind of ['laptop', 'phone'] as const)
        for (let i = 0; i < MANY; i++) expect(packetAt(kind, phase, i).seen).toBeCloseTo(0, 6)
      for (let i = 0; i < 3; i++) expect(waveAt(phase, i, 3).seen).toBeCloseTo(0, 6)
      expect(lookupAt(phase)).toBeCloseTo(0, 6)
    }
  })

  it('shows in each step what its text says', () => {
    // On the blue cable, outside the case
    expect(packetAt('laptop', at('arrive'), 0).x).toBeLessThan(PLACE.internet[0])
    expect(packetAt('laptop', at('arrive'), 0).seen).toBeGreaterThan(0.9)
    expect(near('laptop', at('look'), PLACE.processor)).toBe(true)
    expect(lookupAt(at('look'))).toBeGreaterThan(0.9)
    // One is on the yellow cable, and nothing for the phone has come yet
    expect(packetAt('laptop', at('wired'), 0).x).toBeGreaterThan(0.13)
    for (let i = 0; i < MANY; i++) expect(packetAt('phone', at('wired'), i).seen).toBeCloseTo(0, 6)
    expect(near('phone', at('to-radio'), PLACE.radio)).toBe(true)
    expect([0, 1, 2].some((i) => waveAt(at('wireless'), i, 3).seen > 0.9)).toBe(true)
  })

  it('sends every packet through the processor, and each kind out by its own way', () => {
    for (const kind of ['laptop', 'phone'] as const)
      expect(WAYS[kind].some(({ x, y }) => x === PLACE.processor[0] && y === PLACE.processor[1])).toBe(true)
    expect(WAYS.laptop.at(-1)!.x).toBeGreaterThan(PLACE.laptop[0])
    expect(WAYS.phone.at(-1)).toMatchObject({ x: PLACE.antenna[0], y: PLACE.antenna[1] })
  })

  it('uses 5 of 100 megabits for each video', () => {
    const [used, free] = model.readings
    const [setting] = model.settings
    for (let videos = setting!.min; videos <= setting!.max; videos++) {
      const share = (videos - setting!.min) / (setting!.max - setting!.min)
      const [a, b] = [used, free].map((r) => r!.from + (r!.to - r!.from) * share)
      expect(a).toBeCloseTo(5 * videos, 6)
      expect(a! + b!).toBeCloseTo(100, 6)
    }
  })
})
