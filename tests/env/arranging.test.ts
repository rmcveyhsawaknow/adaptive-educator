import { Mesh, Object3D, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { ARRANGING, joinWords, letterOf, numberOn, wordOf } from '../../src/env/equipment/arranging'
import { buildBoard, isBoard, loadBoards } from '../../src/env/equipment/board-models'
import { CARD_SCALE, layCards, ON_CHART } from '../../src/env/equipment/paper-models'
import { CASE_SCENES, MAP_SCENES, MORE_SCENES, SCENES, STORY_SCENES } from '../../src/env/equipment/scenes'
import { printedWords } from '../../src/env/equipment/row-models'
import { wordsOn } from '../../src/env/equipment/sign'
import { CELL } from '../../src/env/equipment/town-models'
import { stateOf } from '../../src/env/interaction/describe'
import type { World } from '../../src/env/interaction/world'
import { createWorld } from '../../src/env/rooms/study-nook.world'

const one = (id: string, equipment: string, values?: Record<string, number>, quantity = 1, name = id) => ({
  id,
  name,
  equipment,
  quantity,
  values,
})
const letters = (word: string) =>
  [...new Set(word)].map((letter) =>
    one(letter, 'letter-tile', { letter: letter.charCodeAt(0) - 96 }, word.split(letter).length - 1),
  )
const put = (world: World, holder: string, ...ids: string[]) =>
  ids.map((id) => {
    world.perform(`pick-up:${id}`)
    return world.perform(`receive:${holder}`)
  })

describe('a row', () => {
  it('reads what its letters say, in the order that the learner makes', () => {
    const world = createWorld({ materials: [one('row', 'row'), ...letters('egg'), one('tray', 'tray')] })
    expect(world.value('row', 'spells')).toBe('none')
    expect(put(world, 'row', 'g', 'e', 'g-2').at(-1)!.message).toContain('It reads: g, e, g.')
    expect(world.value('row', 'spells')).toBe('geg')
    world.set('e', 'position', 1)
    expect(['spells', 'order', 'pieces'].map((property) => world.value('row', property))).toEqual([
      'egg',
      'e-g-g',
      3,
    ])
    expect(world.noteOf('row')).toBe('it reads: e, g, g')
    // On a tray it has no place in a row.
    put(world, 'tray', 'e')
    expect(world.value('row', 'spells')).toBe('gg')
    expect(() => world.set('e', 'position', 2)).toThrow()
    world.perform('pick-up:e')
    expect(world.value('e', 'position')).toBe(0)
    // Further than the end is the end, and it says so.
    expect(world.set('g', 'position', 9).message).toContain('left: 2.')
    expect(world.perform('inspect:g').done).toBe(true)
    expect(world.actionsFor('g').some(({ label }) => label.includes('to the right'))).toBe(false)
    expect(stateOf(world, world.thing('e'))).toEqual([])
  })

  it('reads tone bars as letters and beat blocks as words', () => {
    const world = createWorld({
      materials: [
        one('row', 'row'),
        one('e', 'tone-bar', { letter: 5, capital: 1 }),
        one('d', 'tone-bar', { letter: 4, capital: 1 }),
        one('titi', 'beat-block', { beats: 1, sounds: 2 }, 1, 'Beat block “ti-ti”'),
        one('shh', 'beat-block', { beats: 1, sounds: 0 }, 1, 'Beat block “shh”'),
      ],
    })
    expect(put(world, 'row', 'e', 'd').at(-1)!.message).toContain('It reads: E, D.')
    expect(world.value('row', 'spells')).toBe('ed')
    for (const id of ['e', 'd']) {
      world.perform(`pick-up:${id}`)
      world.perform(`put-back:${id}`)
    }
    put(world, 'row', 'shh', 'titi')
    expect(world.value('row', 'spells')).toBe('shh-ti-ti')
    expect(world.value('row', 'order')).toBe('shh-titi')
  })

  it('reads the words of a sentence, and joins a word made of letters', () => {
    const words = ['The dog', 'runs.'].map((word, i) =>
      one(`w${i}`, 'word-card', undefined, 1, `Word “${word}”`),
    )
    const world = createWorld({ materials: [one('row', 'row'), ...words, ...letters('up')] })
    put(world, 'row', 'w0', 'w1', 'u', 'p')
    expect(world.value('row', 'spells')).toBe('the-dog-runs-up')
    expect(world.noteOf('row')).toBe('')
    // A quantity adds numbers to names, and not to words.
    const cards = createWorld({ materials: [one('row', 'row'), one('i', 'word-card', undefined, 2, 'I')] })
    expect(put(cards, 'row', 'i', 'i-2').at(-1)!.message).toContain('It reads: I I.')
    expect(wordOf({ name: 'word “Sam” 2' })).toBe('Sam')
    // An end mark is read as it is printed, without a space before it.
    const asks = createWorld({
      materials: [
        one('row', 'row'),
        ...['Where are you', '?'].map((word, i) => one(`q${i}`, 'word-card', undefined, 1, word)),
      ],
    })
    expect(put(asks, 'row', 'q0', 'q1').at(-1)!.message).toContain('It reads: Where are you?')
  })

  it('is right from the check of the learner until something in it changes', () => {
    const world = createWorld({ materials: [one('row', 'row', { train: 1 }), ...letters('cat')] })
    put(world, 'row', 'c', 'a', 't')
    expect(world.isRight('row')).toBe(false)
    world.markRight('row')
    expect(world.isRight('row')).toBe(true)
    world.set('t', 'position', 1)
    expect(world.isRight('row')).toBe(false)
    world.set('t', 'position', 3)
    expect(world.isRight('row')).toBe(true)
  })

  it('is printed with its marks close to the words, and with what a block has no room for', () => {
    expect(printedWords(['Words “Come in”', 'Comma “,”', 'Word “Omar”', 'Exclamation point “!”'])).toBe(
      'Come in, Omar!',
    )
    expect(printedWords(['Block “The”', 'Block “dog”', 'Block “.”'])).toBe('The dog.')
    expect(
      printedWords(['Report “How …?”: How does hail grow?', 'Report “Then …”: more drops hit the ice.']),
    ).toBe('How does hail grow? Then more drops hit the ice.')
  })

  it('takes letters and numbers from the values of a lab', () => {
    expect([letterOf(), letterOf({ letter: 26 }), letterOf({ letter: 2, capital: 1 })]).toEqual([
      'a',
      'z',
      'B',
    ])
    expect([numberOn(), numberOn({ number: 0 }), numberOn({ number: 99 })]).toEqual([1, 0, 20])
  })
})

describe('a number card', () => {
  it('compares its number with the counters on it, and does not tell', () => {
    const world = createWorld({
      materials: [one('two', 'number-card', { number: 2 }), one('c', 'counter', undefined, 3)],
    })
    const matches = ['c', 'c-2', 'c-3'].map((id) => {
      const [{ message }] = put(world, 'two', id)
      expect(message).not.toMatch(/right|match/)
      return world.value('two', 'matches')
    })
    expect(matches).toEqual([false, true, false])
    expect(world.value('two', 'pieces')).toBe(3)
  })
})

describe('a picture', () => {
  it('can keep to itself what it shows', () => {
    const cards = [one('a', 'picture-cat'), one('b', 'picture-cat', { unnamed: 1 })]
    const world = createWorld({ materials: cards })
    expect(['a', 'b'].map((id) => world.thing(id).about.includes('cat'))).toEqual([true, false])
  })
})

describe('their models', () => {
  it('are there for every kind, without a browser', async () => {
    for (const equipment of Object.keys(ARRANGING)) {
      expect(isBoard(equipment)).toBe(true)
      const world = createWorld({ materials: [one('it', equipment)] })
      await loadBoards(world)
      expect(buildBoard(world, 'it', equipment).object.name).toBe(equipment)
    }
  })

  it('stand side by side in the order of the learner, and never past the end', async () => {
    const word = one('long', 'word-card', undefined, 10, 'Extraordinarily')
    const world = createWorld({ materials: [one('row', 'row'), word] })
    await loadBoards(world)
    const model = buildBoard(world, 'row', 'row')
    const ids = world.things.filter(({ equipment }) => equipment === 'word-card').map(({ id }) => id)
    put(world, 'row', ...ids)
    world.set('long-10', 'position', 1)
    model.update({ delta: 0, reducedMotion: true })
    const x = (id: string) => {
      const at = world.placeOf(id)
      return at.at === 'on' ? model.slots![at.slot]!.position.x : NaN
    }
    const order = [...ids].sort((a, b) => x(a) - x(b))
    expect(order.slice(0, 3)).toEqual(['long-10', 'long', 'long-2'])
    expect(Math.max(...ids.map(x))).toBeLessThan(0.48)
  })
})

describe('the scenes on the table', () => {
  it('have a model for every kind', async () => {
    for (const equipment of Object.keys({
      ...SCENES,
      ...MORE_SCENES,
      ...MAP_SCENES,
      ...STORY_SCENES,
      ...CASE_SCENES,
    })) {
      const world = createWorld({ materials: [one('it', equipment)] })
      await loadBoards(world)
      expect(buildBoard(world, 'it', equipment).object.name).toBe(equipment)
    }
  })

  it('have plants at the back and papers in front of them, side by side', async () => {
    const world = createWorld({
      materials: [
        one('land', 'land-desert'),
        one('cactus', 'plant-cactus'),
        one('card', 'card'),
        one('letter', 'letter'),
      ],
    })
    await loadBoards(world)
    const model = buildBoard(world, 'land', 'land-desert')
    put(world, 'land', 'card', 'cactus', 'letter')
    model.update({ delta: 0, reducedMotion: true })
    const [card, cactus, letter] = ['card', 'cactus', 'letter'].map((id) => {
      const at = world.placeOf(id)
      return model.slots![at.at === 'on' ? at.slot : -1]!.position
    })
    expect(cactus!.z).toBeLessThan(card!.z)
    expect(letter!.z).toBe(card!.z)
    expect(letter!.x - card!.x).toBeGreaterThan(0.2)
  })

  it('show a marker where its numbers say, counted from the equator and the prime meridian', async () => {
    const city = one('city', 'map-marker', { latitude: -45, longitude: 90 })
    const world = createWorld({
      materials: [
        one('right', 'world-quarter', { west: 0, south: 1 }),
        one('wrong', 'world-quarter', { west: 1, south: 0 }),
        city,
      ],
    })
    await loadBoards(world)
    const spot = (quarter: string) => {
      const model = buildBoard(world, quarter, 'world-quarter')
      put(world, quarter, 'city')
      model.update({ delta: 0, reducedMotion: true })
      const at = world.placeOf('city')
      expect(at).toMatchObject({ at: 'on', id: quarter })
      return model.slots![at.at === 'on' ? at.slot : -1]!.position.clone()
    }
    // Both numbers are half of the way, so it is in the middle of the map on each quarter.
    const right = spot('right')
    expect(spot('wrong').distanceTo(right)).toBeLessThan(0.001)
    expect(right.x).toBeCloseTo(0)
  })

  it('react to what a lab wants there, and only to that', async () => {
    const world = createWorld({
      materials: [
        one('desert', 'land-desert'),
        one('door', 'scene-open-door'),
        one('cactus', 'plant-cactus'),
        one('moss', 'plant-moss'),
        one('card', 'card'),
        one('other', 'card'),
      ],
    })
    world.expect(
      new Map([
        ['cactus', new Set(['desert'])],
        ['card', new Set(['door'])],
      ]),
    )
    await loadBoards(world)
    const [desert, door] = [
      buildBoard(world, 'desert', 'land-desert'),
      buildBoard(world, 'door', 'scene-open-door'),
    ]
    const draw = () => [desert, door].forEach((model) => model.update({ delta: 0, reducedMotion: true }))
    const pose = () => {
      draw()
      draw() // the first call sees what is there, the second one moves
      const turns: number[] = []
      door.object.traverse(({ userData, rotation }) => userData.act && turns.push(rotation.y))
      return turns
    }
    const slotOf = (model: typeof desert, id: string) => {
      const at = world.placeOf(id)
      return model.slots![at.at === 'on' ? at.slot : -1]!
    }
    const before = pose()
    put(world, 'door', 'other')
    expect(pose()).toEqual(before)
    expect(slotOf(door, 'other').rotation.y).toBeGreaterThan(0)
    put(world, 'door', 'card')
    expect(pose()).not.toEqual(before)
    put(world, 'desert', 'cactus', 'moss')
    draw()
    expect(slotOf(desert, 'cactus').rotation.z).toBe(0)
    expect(slotOf(desert, 'moss').rotation.z).toBeGreaterThan(1)
  })

  it('are outlined at the base, and never around a part that grows', async () => {
    const all = Object.keys({ ...SCENES, ...MORE_SCENES, ...MAP_SCENES, ...STORY_SCENES, ...CASE_SCENES })
    await Promise.all(all.map((id) => loadBoards(createWorld({ materials: [one('scene', id)] }))))
    for (const id of all) {
      const world = createWorld({ materials: [one('scene', id)] })
      buildBoard(world, 'scene', id).object.traverse((part) => {
        const act = part.userData.act as ((t: number) => void) | undefined
        if (!act) return
        const before = part.scale.clone()
        act(1)
        const grows = !part.scale.equals(before)
        act(0)
        part.traverse((node) => {
          if (grows && node instanceof Mesh) expect(node.userData.resizes, id).toBe(true)
        })
      })
    }
  })

  it('are read with the right small word', () => {
    const world = createWorld({
      materials: [
        one('nurse', 'scene-nurse'),
        one('market', 'scene-market'),
        one('desert', 'land-desert'),
        one('cactus', 'plant-cactus'),
      ],
    })
    const said = ['nurse', 'market', 'desert'].map((place) => {
      world.perform('pick-up:cactus')
      return world.perform(`receive:${place}`)!.message
    })
    expect(said).toEqual([
      'The cactus is with the nurse.',
      'The cactus is at the market.',
      'The cactus is on the desert.',
    ])
  })

  it('stay as they are when no lab goes on', () => {
    const world = createWorld({ materials: [one('desert', 'land-desert'), one('moss', 'plant-moss')] })
    expect(world.belongs('moss', 'desert')).toBeUndefined()
  })

  it('refuse what does not belong on them, and make each stair higher than the last', async () => {
    const stairs = [1, 2, 3, 4].map((step) => one(`s${step}`, 'scene-stair', { step }))
    const world = createWorld({ materials: [...stairs, one('card', 'card'), one('cat', 'picture-cat')] })
    await loadBoards(world)
    world.perform('pick-up:cat')
    expect(world.actionsFor('s1').some(({ deed }) => deed.action === 'place')).toBe(false)
    world.perform('put-back:cat')
    const heights = stairs.map(({ id }) => {
      const model = buildBoard(world, id, 'scene-stair')
      put(world, id, 'card')
      model.update({ delta: 0, reducedMotion: true })
      return model.slots![0]!.position.y
    })
    expect(heights).toEqual([...heights].sort((a, b) => a - b))
    expect(new Set(heights).size).toBe(4)
  })
})

describe('words on cards and signs', () => {
  it('say what the lab wrote, without "chart" or "card" before it', () => {
    expect(wordsOn('Chart “For a sleepy baby”')).toBe('For a sleepy baby')
    expect(wordsOn('Card: Africa')).toBe('Africa')
    expect(wordsOn('Marker “Lima: 12° S, 77° W”')).toBe('Lima: 12° S, 77° W')
    // Nothing is lost when more than the quote matters.
    expect(wordsOn('Scene: “Go!” says Mia.')).toBe('Scene: “Go!” says Mia.')
    expect(wordsOn('Card “a” and “b”')).toBe('Card “a” and “b”')
    expect(wordsOn('Card 5: Our school saves water.')).toBe('Card 5: Our school saves water.')
  })

  it('leave no card on top of another, up to a full chart', () => {
    for (const count of [1, 4, 5, 9, 12]) {
      const slots = Array.from({ length: ON_CHART }, () => new Object3D())
      const taken = Array.from({ length: count }, (_, i) => i)
      layCards(slots, taken)
      for (const a of taken)
        for (const b of taken.slice(a + 1)) {
          const [one, other] = [slots[a]!, slots[b]!]
          const apart = one.position.clone().sub(other.position)
          const [width, depth] = [0.185, 0.12].map((side) => side * CARD_SCALE * one.scale.x)
          expect(Math.abs(apart.x) >= width! || Math.abs(apart.z) >= depth!, `${count} cards`).toBe(true)
        }
    }
  })
})

describe('a piece that is dragged', () => {
  const x = (at: number, z = 0) => new Vector3(at, 0, z)

  it('goes into a row where it was let go', async () => {
    const world = createWorld({ materials: [one('row', 'row'), ...letters('cat')] })
    put(world, 'row', 'c', 't')
    await loadBoards(world)
    const row = buildBoard(world, 'row', 'row')
    row.update({ delta: 0, reducedMotion: true })
    put(world, 'row', 'a')
    expect(row.settle!('a', x(-0.56))).toEqual([['position', 1]])
    expect(row.settle!('a', x(row.slots![0]!.position.x + 0.01))).toEqual([['position', 2]])
    expect(row.settle!('a', x(0.5))).toEqual([['position', 3]])
  })

  it('goes to its square of the town map, and moves no other piece', async () => {
    const world = createWorld({
      materials: [
        one('map', 'town-map', { river: 3 }),
        ...['town-house', 'town-shop', 'town-park'].map((id) => one(id, id)),
      ],
    })
    await loadBoards(world)
    const map = buildBoard(world, 'map', 'town-map')
    const drop = (id: string, column: number, row: number) => {
      put(world, 'map', id)
      const at = x((column - 3.5) * CELL, (row - 2.5) * CELL)
      for (const [property, value] of map.settle!(id, at)) world.set(id, property, value)
      return [world.value(id, 'across'), world.value(id, 'down')]
    }
    expect(drop('town-house', 4, 1)).toEqual([4, 1])
    expect(drop('town-shop', 4, 3)).toEqual([4, 3])
    // Taken, and the river: it stays on the free square that it got.
    expect(drop('town-park', 4, 3)).toEqual([1, 1])
    expect(drop('town-park', 3, 2)).toEqual([1, 1])
    expect([world.value('town-house', 'across'), world.value('town-house', 'down')]).toEqual([4, 1])
  })
})

it.each([
  [['cat', '’', 's', 'bowl'], 'cat’s bowl'],
  [['cat', 's', '’', 'bowl'], 'cats’ bowl'],
  [['children', '’', 's', 'room', '.'], 'children’s room.'],
  [['cats', "'", 'bowl'], "cats' bowl"],
  [['It', 'took', '5', 's', ',', 'not', '6'], 'It took 5 s, not 6'],
])('joins %s', (words, text) => expect(joinWords(words)).toBe(text))
