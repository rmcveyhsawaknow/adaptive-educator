import { describe, expect, it } from 'vitest'
import {
  forcesIn,
  COMES,
  HEIGHT,
  LOW,
  MEMBERS,
  PANEL,
  placeOf,
  isShown,
  TRUCK,
  truckAt,
  type Kind,
} from '../../art/study/truss-bridge-motion.ts'
import model from '../../content/models/truss-bridge.json' with { type: 'json' }

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const names = Object.values(MEMBERS).flat() as string[]

describe('truss bridge', () => {
  it('is in balance at every joint', () => {
    const forces = forcesIn(TRUCK)
    expect(Object.keys(forces).sort()).toEqual([...names].sort())
    const joints = new Set(names.flatMap((name) => [name.slice(0, 2), name.slice(2)]))
    for (const joint of joints) {
      const [x, y] = placeOf(joint)
      let [across, up] = [0, 0]
      for (const name of names) {
        const ends = [name.slice(0, 2), name.slice(2)]
        if (!ends.includes(joint)) continue
        const [ox, oy] = placeOf(ends.find((end) => end !== joint)!)
        const long = Math.hypot(ox - x, oy - y)
        across += (forces[name]! * (ox - x)) / long
        up += (forces[name]! * (oy - y)) / long
      }
      if (joint === 'l3') up -= TRUCK / 2
      if (joint === 'l0' || joint === 'l6') up += TRUCK / 4
      expect(across, joint).toBeCloseTo(0)
      expect(up, joint).toBeCloseTo(0)
    }
  })
  it('has the numbers that its texts give', () => {
    const forces = forcesIn(400)
    expect(forces).toMatchObject({
      u2l3: 125,
      l0u1: -125,
      u2l2: -100,
      u2u3: -225,
      l2l3: 150,
      u3l3: 0,
      u1l1: 0,
    })
    const [setting] = model.settings
    const high = forcesIn(setting!.max)
    const most = Object.fromEntries(model.readings.map((r) => [r.property, r.to]))
    expect(most['bearing-push']).toBe(setting!.max / 4)
    expect(most['diagonal-pull']).toBe(high.u2l3)
    expect(most['top-push']).toBe(-high.u2u3!)
  })
  it('shows at each step the arrows that its text speaks of', () => {
    const shown: Record<string, Kind[]> = {
      'wheels-press': ['load'],
      'beams-share': ['load', 'shared'],
      'web-carries': ['load', 'shared', 'web'],
      'chords-hold': ['load', 'shared', 'web', 'chords'],
      'ground-answers': ['load', 'shared', 'web', 'chords', 'ground'],
      'wind-blows': ['wind'],
    }
    for (const [id, kinds] of Object.entries(shown)) {
      expect(truckAt(at(id))).toBeCloseTo(0)
      for (const kind of Object.keys(COMES) as Kind[])
        expect(isShown(kind, at(id)), `${id}: ${kind}`).toBe(kinds.includes(kind))
    }
  })
  it('starts and ends with the truck near the left end', () => {
    for (const phase of [0, 0.99]) {
      expect(truckAt(phase)).toBeLessThan(-PANEL)
      expect(truckAt(phase)).toBeGreaterThan(LOW[0]!)
    }
    expect(HEIGHT).toBe(8)
  })
})
