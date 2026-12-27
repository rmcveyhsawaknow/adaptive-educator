import { describe, expect, it } from 'vitest'
import {
  bandOf,
  EXPERIENCE,
  freeName,
  FRIENDS,
  GOALS,
  GRADES,
  interestsFor,
  NICKNAMES,
  nextName,
  questionFor,
  schoolYear,
  spacesFor,
  stepsFor,
} from '../../src/app/screens/onboarding/options.ts'
import { NICKNAME_LENGTH, profileSchema } from '../../src/app/storage/schema.ts'
import { avatarName } from '../../src/ui/avatars.ts'
import { pickVoice } from '../../src/ui/speech.ts'

const BANDS = ['k-2', '3-5', '6-8', '9-12', 'adult'] as const

describe('grades', () => {
  it('sets the band and the starting year', () => {
    expect(GRADES.map(schoolYear)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect((['k', '2', '3', '5', '6', '8', '9', '12', 'adult'] as const).map(bandOf)).toEqual([
      'k-2',
      'k-2',
      '3-5',
      '3-5',
      '6-8',
      '6-8',
      '9-12',
      '9-12',
      'adult',
    ])
    expect(schoolYear('adult')).toBeUndefined()
  })

  it('asks for goals from grade 6', () => {
    expect(BANDS.map((band) => stepsFor(band).includes('goals'))).toEqual([false, false, true, true, true])
  })
})

describe('nicknames', () => {
  it('numbers a name that is taken, whatever its case', () => {
    expect(freeName('Comet', [], 24)).toBe('Comet')
    expect(freeName('comet', ['Comet', 'Comet 2'], 24)).toBe('comet 3')
  })

  it('stays within the length without cutting a character in half', () => {
    const long = '🦊'.repeat(12)
    const free = freeName(long, [long], NICKNAME_LENGTH)
    expect(free).toBe(`${'🦊'.repeat(11)} 2`)
  })

  it('suggests every name in turn, skips the ones in use, and never runs out', () => {
    const seen = new Set<string>()
    for (let name = '', i = 0; i < NICKNAMES.length; i++) seen.add((name = nextName(name, ['Pixel'], 24)))
    expect(seen.size).toBe(NICKNAMES.length - 1)
    expect(seen).not.toContain('Pixel')
    expect(nextName('Comet', NICKNAMES, 24)).toBe('Pixel 2')
  })
})

it('offers only ids that can be saved, each once', () => {
  for (const band of BANDS) {
    const goals = GOALS.map(({ value }) => value)
    const interests = [...interestsFor(band), ...EXPERIENCE].map(({ value }) => value)
    expect(new Set(interests).size).toBe(interests.length)
    const profile = { id: 'a', nickname: 'Fox', avatar: 'fox', ageBand: band, goals, interests, created: 0 }
    expect(() => profileSchema.parse(profile)).not.toThrow()
  }
})

it('uses short sentences and short words for kindergarten to grade 2', () => {
  const words = [
    ...(['nickname', 'interests', 'space'] as const).flatMap((step) => {
      const { title, text = '' } = questionFor(step, 'k-2')
      return [title, text]
    }),
    ...interestsFor('k-2').map(({ label }) => label),
    ...FRIENDS.map(avatarName),
    ...spacesFor('k-2').map(({ label }) => label),
  ]
  for (const sentence of words.flatMap((text) => text.split(/(?<=[.?])\s+/)).filter(Boolean)) {
    const parts = sentence.match(/[\w']+/g)!
    expect(parts.length, sentence).toBeLessThanOrEqual(8)
    for (const word of parts) expect(word.length, `"${word}" in "${sentence}"`).toBeLessThanOrEqual(7)
  }
})

describe('the voice that reads aloud', () => {
  const voice = (name: string, lang: string, localService: boolean, isDefault = false) =>
    ({ name, lang, localService, default: isDefault }) as SpeechSynthesisVoice

  it('is never one that runs on a server', () => {
    expect(pickVoice([voice('Cloud', 'en-US', false, true)])).toBeUndefined()
    expect(pickVoice([voice('Cloud', 'en-US', false, true), voice('Own', 'en-GB', true)])?.name).toBe('Own')
  })

  it('speaks the language, and best the same kind of it', () => {
    const voices = [
      voice('German', 'de-DE', true, true),
      voice('UK', 'en-GB', true),
      voice('US', 'en_US', true),
    ]
    expect(pickVoice(voices)?.name).toBe('US')
    expect(pickVoice(voices.slice(0, 1))).toBeUndefined()
  })
})
