import { describe, expect, it } from 'vitest'
import { isOrAre, isPlural } from '../../src/env/interaction/words'

describe('names in sentences', () => {
  it.each([
    'safety goggles',
    'heat gloves',
    'wire strippers',
    'ear defenders',
    'feet',
    'plates for the angle bead',
    'facts “three pairs of equal sides”',
  ])('says that the %s are somewhere', (name) => expect(isOrAre(name)).toBe('are'))

  it.each([
    'screwdriver',
    'magnifying glass',
    'lens',
    'ruler marked in eighths of an inch',
    'chart for both reports',
    'word cats',
    'label: Two languages',
    '“Where otters live, the urchins stay hidden.”',
    'counters 2',
    'oil that climbs',
    'signs of life 1: Grass taller than a person',
  ])('says that the %s is somewhere', (name) => expect(isPlural(name)).toBe(false))
})
