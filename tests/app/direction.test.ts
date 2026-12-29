import { globSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { aloudOf, itemWords } from '../../src/app/text/item-words'
import type { Item, ItemBank } from '../../src/schema/content'

const item = (prompt: string, options: string[] = [], skill = 'ela.foundations.decode-short') =>
  ({
    id: 'i',
    type: 'choice',
    skills: [skill],
    prompt,
    options: options.map((text) => ({ id: text, text })),
  }) as unknown as Item

describe('the direction of an item that measures first reading', () => {
  it.each([
    [
      'Read this word: rope. Which one has the same middle sound?',
      ['coat', 'hot'],
      'Read this word. Which one has the same middle sound?',
    ],
    ['Read the word: **ship**. What does it name?', ['A big boat'], 'Read the word. What does it name?'],
    ['Read “rope”. Which word sounds the same?', ['coat'], 'Read the word. Which word sounds the same?'],
    ['Read “basket”. Clap it. How many claps?', ['6', '2'], 'Read the word. Clap it. How many claps?'],
    // The question holds words that the learner has to read.
    [
      'Read this: A bee sits on a leaf. Where is the bee?',
      ['on a leaf'],
      'Read this. Then read the question.',
    ],
    [
      'Read the words. Which one rhymes with “bed”?',
      ['said', 'paid'],
      'Read the words. Which one rhymes with the word in the question?',
    ],
  ])('%s', (prompt, options, heard) => {
    expect(aloudOf(item(prompt, options))).toBe('direction')
    expect(itemWords(item(prompt, options), 1)).toBe(heard)
  })

  it('stays silent where it cannot tell the direction from the words to read, and for older readers', () => {
    expect(itemWords(item('ship'), 1)).toBe('')
    const older = item('Read the word: sunset. What is it?', [], 'ela.foundations.multisyllable')
    expect(aloudOf(older)).toBe('none')
  })

  it('leaves the words to read out of every item in the courses and banks', () => {
    const items = globSync('content/**/*.json').flatMap((file) => {
      const data = JSON.parse(readFileSync(file, 'utf8')) as Partial<ItemBank> & {
        steps?: { item?: Item }[]
      }
      return [...(data.items ?? []), ...(data.steps ?? []).flatMap((step) => step.item ?? [])]
    })
    const first = items.filter(({ skills }) => /decode-(short|long)$/.test(skills?.[0] ?? ''))
    expect(first.length).toBeGreaterThan(20)
    for (const one of first) {
      const heard = itemWords(one, 1)
      for (const [, word] of one.prompt.matchAll(/(?:word: \**|“)(\w+)/g)) expect(heard).not.toContain(word)
    }
  })
})
