// Plays a recording when there is one, and otherwise reads the words with the voice of the device.
import { iconButton } from '../ui'
import { captions, sentenceAt, sentencesOf } from './captions.ts'
import type { Speaker } from './speech.ts'

export const SPEEDS = [0.75, 1, 1.25] as const

/** Letters a second at normal speed, for voices that do not say where they are. */
const PACE = 14
/** How often the place in the text is looked at, in milliseconds. */
const TICK_MS = 200

export interface Narration {
  words: string
  /** Address of a recording. */
  sound?: string
  /** What the recording says, when that is not all of the words. */
  recorded?: string
}

export interface ListenButton {
  element: HTMLButtonElement
  /** Stops what this button started. Another voice goes on. */
  stop(): void
  /** Call it when the button leaves the page. */
  release(): void
}

export class Narrator {
  /** The one that was heard last. A lesson and the label of an exhibit never talk at the same time. */
  static #latest: Narrator | undefined
  readonly #speaker: Speaker | undefined
  readonly #onChange = new Set<(playing: boolean) => void>()
  #audio: HTMLAudioElement | undefined
  #speed = 1
  /** Counts what was asked for, so something that was stopped cannot report back. */
  #turn = 0
  #playing = false
  #ticking: ReturnType<typeof setInterval> | undefined

  constructor(speaker?: Speaker) {
    this.#speaker = speaker
  }

  /** Whether anything would be heard. Hide the listen button otherwise. */
  can({ sound, words }: Partial<Narration> = {}): boolean {
    return !!sound || (!!this.#speaker && words?.trim() !== '')
  }

  get playing(): boolean {
    return this.#playing
  }

  get speed(): number {
    return this.#speed
  }

  setSpeed(speed: number): void {
    this.#speed = speed
    if (this.#audio) this.#audio.playbackRate = speed
  }

  /** `onHeard` runs once sound really starts, because a browser may refuse it until the learner acts. */
  play({ words, sound, recorded = words }: Narration, onHeard?: () => void): void {
    this.stop()
    Narrator.#latest = this
    const turn = this.#turn
    const mine = (then: () => void) => () => {
      if (turn === this.#turn) then()
    }
    const end = mine(() => this.#set(false))
    const follow = (text: string) => {
      const sentences = sentencesOf(text)
      return (position: number) => captions.say(sentenceAt(sentences, position))
    }
    const speak = mine(() => {
      if (!this.#speaker) return end()
      const speed = this.#speed
      const caption = follow(words)
      this.#speaker.speak(words, {
        speed,
        onStart: mine(() => {
          onHeard?.()
          caption(0)
          const start = performance.now()
          this.#ticking = setInterval(
            () => caption(((performance.now() - start) / 1000) * PACE * speed),
            TICK_MS,
          )
        }),
        onProgress: (position) =>
          mine(() => {
            // This voice knows better than the clock.
            clearInterval(this.#ticking)
            caption(position)
          })(),
        onEnd: end,
      })
    })
    this.#set(true)
    if (!sound) return speak()
    const audio = (this.#audio = new Audio(sound))
    audio.playbackRate = this.#speed
    // It can also break off, or be paused from outside the page. After `stop` these say nothing.
    for (const type of ['ended', 'error', 'pause']) audio.addEventListener(type, end)
    audio.play().then(
      mine(() => {
        const caption = follow(recorded)
        onHeard?.()
        caption(0)
        this.#ticking = setInterval(
          () => caption((audio.currentTime / (audio.duration || Infinity)) * recorded.length),
          TICK_MS,
        )
      }),
      speak,
    )
  }

  /**
   * Reads something the learner did not ask for just now. Stays silent in a tab nobody looks at, and until someone
   * has touched the page.
   */
  playByItself(narration: Narration, onHeard?: () => void): void {
    if (document.hidden || navigator.userActivation?.hasBeenActive === false || !this.can(narration)) return
    this.play(narration, onHeard)
  }

  stop(): void {
    // They share the voice of the device, so the other one falls silent too and has to show that.
    const other = Narrator.#latest
    Narrator.#latest = undefined
    if (other !== this) other?.stop()
    this.#turn++
    this.#audio?.pause()
    this.#audio = undefined
    this.#speaker?.stop()
    this.#set(false)
  }

  /** A button that starts, and stops while something is playing. Call `release` when it leaves the page. */
  button(narration: () => Narration, onHeard?: () => void, name = 'Read aloud'): ListenButton {
    const start = iconButton('listen', name)
    const show = (playing: boolean) => {
      const label = playing ? 'Stop reading' : name
      if (start.title === label) return
      const { firstElementChild: next } = iconButton(playing ? 'pause' : 'listen', label)
      start.replaceChildren(next!)
      start.title = label
      start.setAttribute('aria-label', label)
    }
    start.addEventListener('click', () => (this.#playing ? this.stop() : this.play(narration(), onHeard)))
    this.#onChange.add(show)
    // It may be drawn again while something is playing.
    show(this.#playing)
    const stop = () => {
      if (this.#playing) this.stop()
    }
    return { element: start, stop, release: () => this.#onChange.delete(show) }
  }

  #set(playing: boolean) {
    this.#playing = playing
    if (!playing) {
      clearInterval(this.#ticking)
      captions.say(undefined)
    }
    for (const listener of this.#onChange) listener(playing)
  }
}
