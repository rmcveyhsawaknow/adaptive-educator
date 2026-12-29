import { describe, expect, it } from 'vitest'
import { build } from '../../art/study/fiber-cable'
import {
  BITS,
  DETECTOR,
  flashAt,
  flashOn,
  LASER,
  LOST,
  lostAt,
  lostOn,
  pieces,
  R,
  RAY,
  receivedAt,
  START,
  TRAPPED,
  trappedAt,
  trappedOn,
} from '../../art/study/fiber-cable-motion'
import model from '../../content/models/fiber-cable.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const phases = Array.from({ length: 201 }, (_, i) => i / 200)
const ones = BITS.flatMap((bit, i) => (bit ? [i] : []))

describe('the fiber optic cable', () => {
  it('sends the bits that its texts name', () => {
    const words = BITS.map((bit) => (bit ? 'on' : 'off')).join(', ')
    const signal = BITS.map((bit) => (bit ? 'high' : 'low')).join(', ')
    expect(model.steps.find(({ id }) => id === 'send')!.body).toContain(words)
    expect(model.steps.find(({ id }) => id === 'arrive')!.body).toContain(signal)
  })

  it('shows all flashes on their way in the first step, the first bit ahead', () => {
    const places = ones.map((bit) => flashAt(bit, at('send')))
    for (const bit of ones) expect(flashOn(bit, at('send'))).toBe(true)
    for (const [i, place] of places.entries()) if (i) expect(place).toBeLessThan(places[i - 1]! - 20)
    for (const phase of phases)
      for (const bit of ones) {
        expect(flashAt(bit, phase)).toBeGreaterThan(LASER)
        expect(flashAt(bit, phase)).toBeLessThan(DETECTOR)
      }
  })

  it('has the whole signal when the message has arrived, and no bit before its flash', () => {
    BITS.forEach((_, bit) => {
      expect(receivedAt(bit, at('arrive'))).toBeCloseTo(1)
      for (const phase of phases) if (flashOn(bit, phase)) expect(receivedAt(bit, phase)).toBe(0)
    })
  })

  it('keeps the trapped ray in the core, up to the detector', () => {
    for (const [, y] of TRAPPED) expect(Math.abs(y) + RAY).toBeLessThanOrEqual(R.core + 1e-9)
    expect(TRAPPED.at(-1)![0]).toBe(DETECTOR)
    expect(trappedOn(at('trapped')) && !lostOn(at('trapped'))).toBe(true)
    expect(pieces(TRAPPED, trappedAt(at('trapped'))).every((share) => share > 0.999)).toBe(true)
  })

  it('lets the ray with the smaller slant out of the core, through the cladding into the coating', () => {
    // The slant is measured from the line that stands straight on the edge
    const slant = (line: typeof LOST, i: number) =>
      (Math.atan2(line[i + 1]![0] - line[i]![0], Math.abs(line[i + 1]![1] - line[i]![1])) * 180) / Math.PI
    expect(slant(LOST, 0)).toBeLessThan(slant(TRAPPED, 1) - 15)
    // Light is faster in the cladding, so the ray bends away from that line
    expect(slant(LOST, 1)).toBeGreaterThan(slant(LOST, 0))
    expect(LOST[1]![1]).toBe(R.core)
    // It starts at the glass, so it does not bend on its way in
    expect(Math.abs(LOST[0]![0] - START)).toBeLessThan(0.5)
    const [, end] = LOST.at(-1)!
    expect(end).toBeGreaterThan(R.coating[0])
    expect(end).toBeLessThan(R.coating[1])
    expect(lostOn(at('lost')) && !trappedOn(at('lost'))).toBe(true)
    expect(lostAt(at('lost'))).toBe(1)
  })

  it('hides whatever goes back to its start, also between two frames', () => {
    const source = build('low')
    const [pose, frames, jumps] = [source.pose!, source.frames!, source.jumps!]
    for (let i = 0; i < frames; i++) {
      if (jumps.some((jump) => Math.abs(jump * frames - (i + 1)) < 0.01)) continue
      const [now, next] = [pose(i / frames), pose(((i + 1) % frames) / frames)]
      for (const name of Object.keys(now)) {
        const [a, b] = [now[name]!, next[name]!]
        const far = a.position && b.position ? a.position.distanceTo(b.position) : 0
        const hidden = (one: typeof a) => !!one.scale && one.scale.x < 0.001
        if (far > 0.03) expect(hidden(a) || hidden(b), `${name} at ${i}`).toBe(true)
      }
    }
    for (const kind of ['flash', 'trapped', 'lost', 'signal'])
      for (const [name, { scale }] of Object.entries(pose(0)))
        if (name.startsWith(kind)) expect(scale!.y * scale!.x).toBeLessThan(0.001)
  })
})
