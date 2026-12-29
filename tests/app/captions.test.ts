import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { captions, sentenceAt, sentencesOf, type Caption } from '../../src/app/captions'
import { Narrator } from '../../src/app/narrator'
import type { Speaker } from '../../src/app/speech'

const WORDS = 'A bar has 4 equal parts. One part is shaded. What fraction is that?'
const [FIRST, SECOND, THIRD] = sentencesOf(WORDS).map(({ text }) => text)

/** A voice that a test moves along by hand. */
function voice() {
  let options: Parameters<Speaker['speak']>[1]
  const speaker: Speaker = {
    speak(_, given) {
      options = given
      given?.onStart?.()
    },
    stop() {},
  }
  return {
    speaker,
    at: (words: string) => options!.onProgress!(WORDS.indexOf(words)),
    end: () => options!.onEnd!(),
  }
}

describe('captions', () => {
  let shown: (Caption | undefined)[]
  let leave: () => void
  const now = () => shown.at(-1)?.text
  beforeEach(() => {
    vi.useFakeTimers()
    shown = []
    leave = captions.follow((caption) => shown.push(caption))
  })
  afterEach(() => {
    captions.say(undefined)
    leave()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('finds the sentence at each place of a text', () => {
    expect([FIRST, SECOND, THIRD]).toEqual([
      'A bar has 4 equal parts.',
      'One part is shaded.',
      'What fraction is that?',
    ])
    const sentences = sentencesOf(WORDS)
    expect(sentenceAt(sentences, 0)).toBe(FIRST)
    expect(sentenceAt(sentences, WORDS.indexOf('One'))).toBe(SECOND)
    expect(sentenceAt(sentences, 999)).toBe(THIRD)
    expect(sentenceAt([], 0)).toBeUndefined()
  })

  it('follow a voice that says where it is', () => {
    const { speaker, at, end } = voice()
    new Narrator(speaker).play({ words: WORDS })
    expect(now()).toBe(FIRST)
    at('shaded')
    expect(now()).toBe(SECOND)
    vi.advanceTimersByTime(60_000) // the clock has no say any more
    expect(now()).toBe(SECOND)
    at('What')
    expect(now()).toBe(THIRD)
    end()
    expect(now()).toBeUndefined()
  })

  it('follow the clock for a voice that does not, at the speed that is set', () => {
    const { speaker } = voice()
    const narrator = new Narrator(speaker)
    narrator.play({ words: WORDS })
    vi.advanceTimersByTime(1000)
    expect(now()).toBe(FIRST)
    vi.advanceTimersByTime(1200)
    expect(now()).toBe(SECOND)
    narrator.stop()
    expect(now()).toBeUndefined()
    narrator.setSpeed(0.75)
    narrator.play({ words: WORDS })
    vi.advanceTimersByTime(2200)
    expect(now()).toBe(FIRST)
    narrator.stop()
  })

  it('follow a recording', async () => {
    const audio = {
      currentTime: 0,
      duration: 10,
      playbackRate: 1,
      heard: {} as Record<string, () => void>,
      addEventListener: (type: string, listener: () => void) => (audio.heard[type] = listener),
      play: () => Promise.resolve(),
      pause() {},
    }
    vi.stubGlobal('Audio', function () {
      return audio
    })
    new Narrator().play({ words: WORDS, sound: 'one.mp3' })
    await vi.advanceTimersByTimeAsync(0)
    expect(now()).toBe(FIRST)
    audio.currentTime = 5
    vi.advanceTimersByTime(200)
    expect(now()).toBe(SECOND)
    audio.currentTime = 9
    vi.advanceTimersByTime(200)
    expect(now()).toBe(THIRD)
    audio.heard.pause() // from a media key, for example
    expect(now()).toBeUndefined()
  })

  it('show only what a recording says, when the screen has more words', async () => {
    const audio = {
      currentTime: 9,
      duration: 10,
      addEventListener() {},
      play: () => Promise.resolve(),
      pause() {},
    }
    vi.stubGlobal('Audio', function () {
      return audio
    })
    const narrator = new Narrator()
    narrator.play({ words: WORDS, sound: 'one.mp3', recorded: `${FIRST} ${SECOND}` })
    await vi.advanceTimersByTimeAsync(200)
    expect(now()).toBe(SECOND)
    narrator.stop()
  })

  it('name a sound for a moment, but never over a voice', () => {
    captions.sound('Sawing')
    expect(now()).toBe('[Sawing]')
    vi.advanceTimersByTime(2000)
    expect(now()).toBeUndefined()
    captions.say(FIRST)
    captions.sound('Sawing')
    expect(now()).toBe(FIRST)
  })

  it('come with nothing by itself before the learner has touched the page', () => {
    vi.stubGlobal('document', { hidden: false })
    vi.stubGlobal('navigator', { userActivation: { hasBeenActive: false } })
    const narrator = new Narrator(voice().speaker)
    narrator.playByItself({ words: WORDS })
    expect(now()).toBeUndefined()
    vi.stubGlobal('navigator', { userActivation: { hasBeenActive: true } })
    narrator.playByItself({ words: WORDS })
    expect(now()).toBe(FIRST)
    narrator.stop()
  })
})
