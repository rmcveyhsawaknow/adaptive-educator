import { expect, it } from 'vitest'
import {
  apart,
  BONDS,
  COUNT,
  dot,
  holds,
  ICE,
  length,
  LIQUID,
  liquid,
  minus,
  NEIGHBORS,
  RING,
  shake,
  SOLID,
  type Molecule,
} from '../../art/study/water-ice-motion.ts'
import model from '../../content/models/water-and-ice.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const angle = ({ oxygen, hydrogens }: Molecule) => {
  const [a, b] = hydrogens.map((h) => minus(h, oxygen)) as [typeof oxygen, typeof oxygen]
  return (Math.acos(dot(a, b) / length(a) / length(b)) * 180) / Math.PI
}

it('is ice until the last step, and liquid there', () => {
  for (const id of ['one-molecule', 'uneven-charge', 'four-bonds-step', 'open-rings'])
    expect(liquid(at(id))).toBe(0)
  expect(liquid(at('melted'))).toBe(1)
  expect(liquid(0)).toBe(liquid(1))
  expect(shake(0)).toBeCloseTo(shake(1))
})

it('has as many molecules as its text says', () => {
  expect(COUNT).toBe(26)
  expect(model.simplifies.join(' ')).toContain(`${COUNT} molecules`)
  const farther = model.parts.find(({ id }) => id === 'other-molecules')!
  expect(farther.about).toContain(`${COUNT - 1 - NEIGHBORS.length} molecules`)
})

it('keeps every molecule whole and bent when the ice melts', () => {
  for (const molecule of [...SOLID, ...LIQUID]) {
    for (const h of molecule.hydrogens) expect(apart(h, molecule.oxygen)).toBeCloseTo(ICE.bond)
    expect(angle(molecule)).toBeCloseTo(ICE.angle)
  }
})

it('gives the middle molecule four neighbors at the same distance, and four hydrogen bonds', () => {
  expect(NEIGHBORS).toHaveLength(4)
  for (const i of NEIGHBORS) expect(apart(SOLID[0]!.oxygen, SOLID[i]!.oxygen)).toBeCloseTo(ICE.neighbor)
  const mine = BONDS.filter((bond) => bond.includes(0))
  expect(mine.filter(([from]) => from === 0)).toHaveLength(2)
  expect(mine.filter(([, to]) => to === 0)).toHaveLength(2)
  expect(BONDS.every((bond) => holds(SOLID, bond))).toBe(true)
})

it('gives no oxygen more than two hydrogens of its own and two of others', () => {
  for (let i = 0; i < COUNT; i++) {
    expect(BONDS.filter(([from]) => from === i).length).toBeLessThanOrEqual(2)
    expect(BONDS.filter(([, to]) => to === i).length).toBeLessThanOrEqual(2)
  }
})

it('joins six neighbors in the ring', () => {
  expect(new Set(RING).size).toBe(6)
  RING.forEach((i, k) =>
    expect(apart(SOLID[i]!.oxygen, SOLID[RING[(k + 1) % 6]!]!.oxygen)).toBeCloseTo(ICE.neighbor),
  )
})

it('breaks some hydrogen bonds in the liquid and packs the molecules more closely', () => {
  const held = BONDS.filter((bond) => holds(LIQUID, bond)).length
  expect(held).toBeLessThan(BONDS.length)
  expect(held).toBeGreaterThan(BONDS.length / 2)
  const near = (all: readonly Molecule[]) =>
    all.flatMap((a, i) => all.filter((b, j) => i !== j && apart(a.oxygen, b.oxygen) < 3.4)).length
  expect(near(LIQUID)).toBeGreaterThan(near(SOLID))
})

it('never puts two molecules into each other', () => {
  for (const all of [SOLID, LIQUID])
    all.forEach((a, i) =>
      all.slice(i + 1).forEach((b) => {
        expect(apart(a.oxygen, b.oxygen)).toBeGreaterThan(2.7)
        for (const g of a.hydrogens) for (const h of b.hydrogens) expect(apart(g, h)).toBeGreaterThan(1.7)
      }),
    )
})
