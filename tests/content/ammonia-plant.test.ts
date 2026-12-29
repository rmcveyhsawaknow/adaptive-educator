import { describe, expect, it } from 'vitest'
import model from '../../content/models/ammonia-plant.json'
import {
  AGAIN,
  againAt,
  ammoniaAt,
  atomAt,
  ATOMS,
  BEDS,
  COOLER,
  dropAt,
  DRUM,
  FRESH,
  freshAt,
  liquidAt,
  REACTOR,
  tapAt,
  TOP,
} from '../../art/study/ammonia-plant-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const count = (list: readonly { kind: string }[], kind: string) =>
  list.filter((one) => one.kind === kind).length

describe('the ammonia plant', () => {
  it('neither loses nor makes an atom: one nitrogen and three hydrogen give two ammonia', () => {
    expect([count(FRESH, 'nitrogen'), count(FRESH, 'hydrogen')]).toEqual([1, 3])
    expect([count(ATOMS, 'nitrogen'), count(ATOMS, 'hydrogen')]).toEqual([2, 6])
    for (const to of [0, 1]) {
      const one = ATOMS.filter((atom) => atom.to === to)
      expect([count(one, 'nitrogen'), count(one, 'hydrogen')]).toEqual([1, 3])
    }
  })

  it('shows at each step what its text says', () => {
    for (const molecule of [...FRESH, ...AGAIN].slice(0, 4))
      expect(freshAt(molecule, at('mix'))![1]).toBeGreaterThan(REACTOR.to - 0.02)
    for (const atom of ATOMS) expect(atomAt(atom, at('break'))).not.toBeNull()
    for (const molecule of FRESH) expect(freshAt(molecule, at('break'))).toBeNull()
    for (const which of [0, 1]) {
      expect(ammoniaAt(which, at('form'))![1]).toBeGreaterThan(BEDS[1]!)
      const wet = dropAt(which, at('cool'))!
      expect(wet[0]).toBeGreaterThan(COOLER.from)
      expect(wet[0]).toBeLessThan(COOLER.to + 0.001)
      expect(dropAt(which, at('apart'))![0]).toBeGreaterThan(DRUM.x - DRUM.inner)
    }
    for (const molecule of AGAIN) expect(againAt(molecule, at('back'))[1]).toBeCloseTo(TOP, 6)
  })

  it('changes from gas to atoms to ammonia to drops without a gap', () => {
    for (let phase = 0.06; phase < 0.79; phase += 0.005) {
      const seen = [
        FRESH.every((one) => freshAt(one, phase)),
        ATOMS.every((one) => atomAt(one, phase)),
        [0, 1].every((one) => ammoniaAt(one, phase)),
        [0, 1].every((one) => dropAt(one, phase)),
      ]
      expect(seen.filter(Boolean)).toHaveLength(1)
    }
  })

  it('ends as it starts, and the liquid runs off through the open tap', () => {
    for (const molecule of AGAIN) {
      const [first, last] = [againAt(molecule, 0), againAt(molecule, 1)]
      expect(last[0]).toBeCloseTo(first[0], 6)
      expect(last[1]).toBeCloseTo(first[1], 6)
    }
    expect(liquidAt(1)).toBeCloseTo(liquidAt(0), 6)
    expect(liquidAt(0.9)).toBeGreaterThan(liquidAt(0.7))
    expect(tapAt(0.95)).toBe(1)
    expect(tapAt(1)).toBeCloseTo(0, 6)
  })
})
