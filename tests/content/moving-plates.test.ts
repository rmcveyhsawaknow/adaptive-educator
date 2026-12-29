import { describe, expect, it } from 'vitest'
import model from '../../content/models/moving-plates.json'
import { build } from '../../art/study/moving-plates'
import {
  ashAt,
  ashUp,
  coldAt,
  DROPS,
  dropAt,
  FLOOR,
  halfAt,
  lavaAt,
  otherAt,
  OTHERS,
  PATH,
  pieceAt,
  PIECES,
  quakeAt,
  RIDGE,
  TRENCH,
  VOLCANO,
  WALL,
  waterAt,
  WATERS,
  WIDE,
} from '../../art/study/moving-plates-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const phases = Array.from({ length: 101 }, (_, i) => i / 100)
const spot = (phase: number) => pieceAt(0, phase).at

describe('the block with moving plates', () => {
  it('has a plate that always goes away from the ridge, and never up', () => {
    expect(PATH[0]![0]).toBe(RIDGE)
    for (const [i, [x, y]] of PATH.entries()) {
      if (!i) continue
      expect(x).toBeGreaterThan(PATH[i - 1]![0])
      expect(y).toBeLessThanOrEqual(PATH[i - 1]![1])
    }
    expect(PATH.at(-1)![0]).toBeLessThan(WIDE)
    expect(PATH.at(-1)![1]).toBeGreaterThan(FLOOR)
  })

  it('has a thin plate at the ridge', () => {
    expect(halfAt(0)).toBeLessThan(halfAt(0.2))
    expect(halfAt(0.2)).toBeLessThan(halfAt(0.6))
  })

  it('takes the marked piece from the ridge to the trench and into the mantle, step by step', () => {
    expect(spot(at('ridge'))[0]).toBeLessThan(RIDGE + 12)
    expect(spot(at('ride'))[0]).toBeGreaterThan(RIDGE + 25)
    expect(spot(at('ride'))[0]).toBeLessThan(TRENCH - 10)
    expect(Math.abs(spot(at('trench'))[0] - TRENCH)).toBeLessThan(12)
    expect(spot(at('melt'))[1]).toBeLessThan(-40)
    expect(spot(at('erupt'))[1]).toBeLessThan(spot(at('melt'))[1])
    for (const { at: now } of model.steps) expect(pieceAt(0, now).long).toBeGreaterThan(11)
  })

  it('moves both plates away from the ridge at the same speed', () => {
    const way = (of: typeof pieceAt, phase: number) => of(1, phase + 0.02).at[0] - of(1, phase).at[0]
    expect(way(otherAt, 0.02)).toBeCloseTo(way(pieceAt, 0.02))
    expect(way(pieceAt, 0.02)).toBeGreaterThan(2)
  })

  it('lets no piece jump, appear or vanish at once', () => {
    for (const [of, count] of [
      [pieceAt, PIECES],
      [otherAt, OTHERS],
    ] as const)
      for (let piece = 0; piece < count; piece++)
        for (let i = 0; i < 1000; i++) {
          const [now, next] = [of(piece, i / 1000), of(piece, ((i + 1) % 1000) / 1000)]
          expect(Math.abs(next.long - now.long)).toBeLessThan(0.5)
          const way = Math.hypot(next.at[0] - now.at[0], next.at[1] - now.at[1])
          expect(Math.min(way, now.long, next.long)).toBeLessThan(0.5)
        }
  })

  it('hides whatever goes back to its start, also between two frames', () => {
    const source = build('low')
    const [bodies, pose, frames] = [source.bodies, source.pose!, source.frames!]
    for (let i = 0; i < frames; i++) {
      const [now, next] = [pose(i / frames), pose(((i + 1) % frames) / frames)]
      for (const { name } of bodies) {
        const [a, b] = [now[name], next[name]]
        if (!a?.position || !b?.position || a.position.distanceTo(b.position) < 0.0095) continue
        const seen = [a, b].map(({ scale }) => (scale ? Math.min(...scale.toArray()) : 1))
        expect(Math.max(...seen), `${name} at frame ${i}`).toBeLessThan(0.001)
      }
    }
  })

  it('keeps every piece inside the plate', () => {
    for (const phase of phases)
      for (let i = 0; i < PIECES; i++) {
        const piece = pieceAt(i, phase)
        if (piece.long < 1) continue
        expect(piece.half).toBeGreaterThan(0.4)
        for (const side of [-1, 1])
          for (const end of [-0.5, 0, 0.5]) {
            const [c, s] = [Math.cos(piece.turn), Math.sin(piece.turn)]
            const x = piece.at[0] + end * piece.long * c - side * piece.half * s
            const y = piece.at[1] + end * piece.long * s + side * piece.half * c
            const far = PATH.map(([a, b], j) => [Math.hypot(a - x, b - y), j] as const)
            const [distance, j] = far.reduce((a, b) => (b[0] < a[0] ? b : a))
            expect(distance).toBeLessThan(halfAt(j / (PATH.length - 1)) - WALL + 0.05)
          }
      }
  })

  it('shakes only in the step at the trench', () => {
    for (const { id, at: now } of model.steps) expect(quakeAt(now) > 0.5).toBe(id === 'trench')
  })

  it('melts rock where and when water has arrived, and erupts only after that', () => {
    const first = (of: (phase: number) => unknown) =>
      Array.from({ length: 1001 }, (_, i) => i / 1000).find((phase) => of(phase))!
    const drops = Array.from({ length: DROPS }, (_, i) => first((phase) => dropAt(i, phase)))
    // The first group of water is at the end of its way when the first drop appears there
    expect(waterAt(0, drops[0]!)).toBeGreaterThan(0.85)
    const groups = Array.from({ length: WATERS }, (_, i) => waterAt(i, at('melt')))
    expect(Math.min(...groups)).toBeLessThan(0.45)
    expect(dropAt(0, at('melt'))).toBeGreaterThan(0.3)
    expect(first((phase) => dropAt(0, phase) > 0.98)).toBeLessThan(first(lavaAt))
    expect(lavaAt(at('erupt'))).toBe(1)
    expect(coldAt(at('erupt'))).toBe(0)
    expect(ashAt(at('erupt'))).toBeGreaterThan(0.8)
    expect(lavaAt(at('melt')) + ashAt(at('melt'))).toBe(0)
  })

  it('never lets lava run back or ash sink into the crater', () => {
    for (const [i, phase] of phases.entries()) {
      if (!i) continue
      expect(lavaAt(phase)).toBeGreaterThanOrEqual(lavaAt(phases[i - 1]!))
      expect(ashUp(phase)).toBeGreaterThanOrEqual(ashUp(phases[i - 1]!))
    }
    expect(coldAt(1)).toBe(1)
    expect(ashAt(1)).toBe(0)
  })

  it('has its volcano above the sinking plate, not beside it', () => {
    const below = PATH.find(([x]) => x >= VOLCANO)
    expect(below?.[1]).toBeLessThan(-60)
  })
})
