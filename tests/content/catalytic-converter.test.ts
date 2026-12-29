import { describe, expect, it } from 'vitest'
import {
  CELL,
  FRONT,
  REACTIONS,
  REAR,
  placeOf,
  type Molecule,
} from '../../art/study/catalytic-converter-motion'

const atoms = (molecules: readonly Molecule[]) => molecules.flatMap((one) => one.atoms).sort()

describe('the gases in the catalytic converter', () => {
  it('neither lose nor gain an atom', () => {
    for (const reaction of REACTIONS) expect(atoms(reaction.after)).toEqual(atoms(reaction.before))
  })

  it('react on the metal: nitric oxide in the front block, fuel in the rear block', () => {
    const blocks = [FRONT, REAR]
    REACTIONS.forEach((reaction, index) => {
      for (const side of ['before', 'after'] as const)
        for (const molecule of reaction[side]) {
          const place = placeOf(
            reaction,
            molecule,
            side,
            side === 'before' ? reaction.at - 1e-6 : reaction.at,
          )!
          expect(place.x).toBeGreaterThan(blocks[index]!.from)
          expect(place.x).toBeLessThan(blocks[index]!.to)
        }
    })
  })

  it('change at one moment, move only forward, and stay in their channel inside the blocks', () => {
    for (const reaction of REACTIONS)
      for (const side of ['before', 'after'] as const)
        for (const molecule of reaction[side]) {
          let last = -Infinity
          for (let step = 0; step < 200; step += 1) {
            const phase = step / 200
            const place = placeOf(reaction, molecule, side, phase)
            expect(place === null).toBe(side === 'before' ? phase >= reaction.at : phase < reaction.at)
            if (!place) continue
            expect(place.x).toBeGreaterThanOrEqual(last)
            last = place.x
            if (place.x > FRONT.from && place.x < REAR.to)
              expect(place.y).toBeCloseTo(reaction.row * CELL, 6)
          }
        }
  })
})
