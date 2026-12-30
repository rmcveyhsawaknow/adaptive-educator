import { expect, it } from 'vitest'
import { pieceName } from '../../src/env/equipment/names'
import { library } from './play'

it('reads the words on every card of every course in quotation marks when they are a sentence', () => {
  for (const { labs } of library.courses.values())
    for (const { materials } of labs.values())
      for (const { name, equipment } of materials) {
        if (!['card', 'word-card', 'event-card', 'letter'].includes(equipment)) continue
        const called = pieceName(name, equipment)
        expect(called).not.toMatch(/[.!?]$/)
        // One pair of marks, and only a few words before it
        expect(called.match(/“/g)?.length ?? 1).toBe(1)
        expect(called.split(' “')[0]!.split(' ').length).toBeLessThan(called.includes('“') ? 7 : 20)
      }
})
