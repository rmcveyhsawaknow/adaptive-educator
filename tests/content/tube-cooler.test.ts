import { expect, it } from 'vitest'
import model from '../../content/models/tube-cooler.json'
import {
  coldAt,
  COLUMNS,
  DROP,
  EDGE,
  FRAMES,
  FRONT,
  HOT,
  isDirty,
  JUMPS,
  PLATES,
  ROWS,
  shareOf,
  SHELL,
  TUBE,
  WAY,
  ZONES,
} from '../../art/study/tube-cooler-motion'

const ways = Array.from({ length: 2001 }, (_, i) => coldAt(i / 2000).at)

it('leads the cold water through the gap of each plate', () => {
  for (const { x, gap } of PLATES) {
    const across = ways.filter((at) => Math.abs(at[0] - x) < 2 + DROP)
    expect(across.length).toBeGreaterThan(5)
    for (const [, y] of across) expect(y * gap, `plate at ${x}`).toBeGreaterThan(EDGE + DROP)
  }
})

it('keeps the drops inside the shell and off the tubes', () => {
  for (const [, y, z] of ways)
    if (Math.abs(y) < 80) {
      expect(Math.hypot(y, z)).toBeLessThan(SHELL.inside - DROP)
      for (const row of ROWS)
        expect(Math.hypot(y - row, z - COLUMNS.at(-1)!)).toBeGreaterThan(TUBE.outside + DROP)
    }
  expect(FRONT - DROP).toBeGreaterThan(COLUMNS.at(-1)! + TUBE.outside)
  for (const y of ROWS)
    for (const z of COLUMNS) expect(Math.hypot(y, z) + TUBE.outside).toBeLessThan(SHELL.inside)
})

it('lets the two waters go opposite ways', () => {
  // Hot goes from left to right. Cold comes in on the right and leaves on the left.
  expect(WAY[0]![0]).toBeGreaterThan(0)
  expect(WAY.at(-1)![0]).toBeLessThan(0)
  for (let i = 1; i < ways.length; i++) expect(ways[i]![0]).toBeLessThanOrEqual(ways[i - 1]![0] + 1e-9)
})

it('has the same number of drops in each zone at every moment', () => {
  for (let phase = 0; phase < 1; phase += 0.013)
    for (let zone = 0; zone < ZONES; zone++)
      for (let i = 0; i < HOT / ZONES; i++) {
        const share = shareOf('hot', zone, i, phase)
        expect(share).toBeGreaterThanOrEqual(zone / ZONES)
        expect(share).toBeLessThanOrEqual((zone + 1) / ZONES)
      }
  for (const jump of JUMPS) expect(Math.abs(jump * FRAMES - Math.round(jump * FRAMES))).toBeLessThan(1e-6)
})

it('shows the dirt only at its step', () => {
  for (const { id, at } of model.steps) expect(isDirty(at), id).toBe(id === 'gets-dirty')
})

it('counts the tubes that it names', () => {
  expect(ROWS.length * COLUMNS.length).toBe(20)
  expect(model.parts.find(({ id }) => id === 'tubes')!.about).toContain('20')
  expect(PLATES.length).toBe(4)
  expect(model.parts.find(({ id }) => id === 'plates')!.about.toLowerCase()).toContain('four')
})
