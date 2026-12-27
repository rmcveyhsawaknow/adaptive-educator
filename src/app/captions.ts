// Shows what can be heard as words, in step with the sound. A voice and the rooms report here, and the scene shows it.
// The page has every word too, so captions are hidden from screen readers.

export interface Caption {
  text: string
  /** A voice says this. The rest are sounds, such as a saw. */
  isVoice: boolean
}

type Listener = (caption: Caption | undefined) => void

/** How long the name of a sound stays. */
const SOUND_MS = 2000

class Captions {
  readonly #listeners = new Set<Listener>()
  #now: Caption | undefined
  #timer: ReturnType<typeof setTimeout> | undefined

  /** The sentence that a voice says now, or undefined once it is quiet. */
  say(sentence: string | undefined): void {
    if (sentence === undefined && !this.#now?.isVoice) return
    this.#set(sentence === undefined ? undefined : { text: sentence, isVoice: true })
  }

  /** Names a sound. A voice goes first. */
  sound(name: string): void {
    if (this.#now?.isVoice) return
    this.#set({ text: `[${name}]`, isVoice: false })
    this.#timer = setTimeout(() => this.#set(undefined), SOUND_MS)
  }

  follow(listener: Listener): () => void {
    this.#listeners.add(listener)
    return () => void this.#listeners.delete(listener)
  }

  #set(caption: Caption | undefined) {
    clearTimeout(this.#timer)
    if (caption?.text === this.#now?.text && caption?.isVoice === this.#now?.isVoice) return
    this.#now = caption
    for (const listener of this.#listeners) listener(caption)
  }
}

export const captions = new Captions()

export interface Sentence {
  start: number
  text: string
}

/** The sentences of a text, with where each starts. */
export function sentencesOf(words: string): Sentence[] {
  if (!('Segmenter' in Intl))
    return [...words.matchAll(/\S[^.!?]*(?:[.!?](?!\s)[^.!?]*)*[.!?]*/g)].map(({ index, 0: text }) => ({
      start: index,
      text: text.trim(),
    }))
  return [...new Intl.Segmenter('en', { granularity: 'sentence' }).segment(words)]
    .map(({ index, segment }) => ({ start: index, text: segment.trim() }))
    .filter(({ text }) => text)
}

/** The sentence at a place in the text. */
export const sentenceAt = (sentences: readonly Sentence[], position: number): string | undefined =>
  (sentences.findLast(({ start }) => start <= position) ?? sentences[0])?.text
