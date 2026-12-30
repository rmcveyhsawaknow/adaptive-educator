import { describe, expect, it } from 'vitest'
import { pieceName } from '../../src/env/equipment/names'
import { outfit } from '../../src/env/equipment/outfit'

describe('the names of what a lab brings', () => {
  it('puts what is on a card in quotation marks, and keeps its capital letter', () => {
    const world = outfit({
      catalog: {
        card: { name: 'card', about: 'A card.', movable: true },
        tray: { name: 'tray', about: 'A tray.', holds: { action: 'place', capacity: 4 } },
      },
      stations: [{ id: 'table', name: 'table' }],
      gearStation: 'table',
      fixed: { table: ['tray'] },
      tools: {},
      materials: ['Monday: rain', 'Drives a bus', 'I met two calm dogs there.'].map((name, i) => ({
        id: `c${i}`,
        name,
        equipment: 'card',
        quantity: 1,
      })),
    })
    const put = (id: string) => {
      world.perform(`pick-up:${id}`)
      return world.perform('receive:tray').message
    }
    expect(put('c0')).toBe('The card “Monday: rain” is on the tray.')
    expect(put('c1')).toBe('The card “Drives a bus” is on the tray.')
    expect(put('c2')).toBe('The card “I met two calm dogs there.” is on the tray.')
  })

  it('leaves names alone that say already what the thing is', () => {
    for (const name of [
      'Card “Sit on the edge”',
      'Word card heat',
      'Picture of a barn',
      'Clue “Warm all year, with thick forest”',
      'Drawing of the dig: layer 1 at the top',
    ])
      expect(pieceName(name, 'card')).toBe(name)
    expect(pieceName('Dog', 'toy')).toBe('Dog')
  })

  it('quotes what stands after the number of a card', () => {
    expect(pieceName('Card 5: Our school saves water.', 'card')).toBe('Card 5, “Our school saves water.”')
    expect(pieceName('Label: Everyone could read.', 'card')).toBe('Label “Everyone could read.”')
    expect(pieceName('Pin A card', 'card')).toBe('Pin A card')
    expect(pieceName('Kim is fined for a sign that says “No”', 'card')).toBe(
      'card “Kim is fined for a sign that says ‘No’”',
    )
  })

  it('calls a wooden block a block', () => {
    expect(pieceName('Report “Then …”: more drops hit the ice', 'word-card', undefined, true)).toBe(
      'block “Report ‘Then …’: more drops hit the ice”',
    )
    expect(pieceName('Word “small”', 'word-card', undefined, true)).toBe('Word “small”')
  })

  it('uses one pair of quotation marks', () => {
    expect(pieceName('“The library closes at noon”', 'card')).toBe('card “The library closes at noon”')
    expect(pieceName('4 of 5 did not find “Pay”', 'card')).toBe('card “4 of 5 did not find ‘Pay’”')
  })

  it('keeps the number of a piece apart from a number in its name', () => {
    expect(pieceName('Rod of 10', 'base-ten', 4)).toBe('Rod of 10, piece 4')
    expect(pieceName('Nickel, $0.05', 'coin', 1)).toBe('Nickel, $0.05, piece 1')
    expect(pieceName('Small cube, 0.01 kg', 'base-ten', 5)).toBe('Small cube, 0.01 kg, piece 5')
    expect(pieceName('Counter', 'counter', 3)).toBe('Counter 3')
  })
})
