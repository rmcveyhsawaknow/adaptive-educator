// Plays a recording when there is one, and otherwise reads the words with the voice of the device.
import { iconButton } from '../ui'
import type { Speaker } from './speech.ts'

export const SPEEDS = [0.75, 1, 1.25] as const

export interface Narration {
  words: string
  /** Address of a recording. */
  sound?: string
}

export class Narrator {
  readonly #speaker: Speaker | undefined
  readonly #onChange = new Set<(playing: boolean) => void>()
  #audio: HTMLAudioElement | undefined
  #speed = 1
  /** Counts what was asked for, so something that was stopped cannot report back. */
  #turn = 0
  #playing = false

  constructor(speaker?: Speaker) {
    this.#speaker = speaker
  }

  /** Whether anything would be heard. Hide the listen button otherwise. */
  can({ sound, words }: Partial<Narration> = {}): boolean {
    return !!sound || (!!this.#speaker && words?.trim() !== '')
  }

  get speed(): number {
    return this.#speed
  }

  setSpeed(speed: number): void {
    this.#speed = speed
    if (this.#audio) this.#audio.playbackRate = speed
  }

  /** `onHeard` runs once sound really starts, because a browser may refuse it until the learner acts. */
  play({ words, sound }: Narration, onHeard?: () => void): void {
    this.stop()
    const turn = this.#turn
    const mine = (then: () => void) => () => {
      if (turn === this.#turn) then()
    }
    const end = mine(() => this.#set(false))
    const speak = mine(() => {
      if (!this.#speaker) return end()
      this.#speaker.speak(words, { speed: this.#speed, onStart: mine(() => onHeard?.()), onEnd: end })
    })
    this.#set(true)
    if (!sound) return speak()
    const audio = (this.#audio = new Audio(sound))
    audio.playbackRate = this.#speed
    audio.addEventListener('ended', end)
    audio.play().then(
      mine(() => onHeard?.()),
      speak,
    )
  }

  stop(): void {
    this.#turn++
    this.#audio?.pause()
    this.#audio = undefined
    this.#speaker?.stop()
    this.#set(false)
  }

  /** A button that starts, and stops while something is playing. Call `release` when it leaves the page. */
  button(
    narration: () => Narration,
    onHeard?: () => void,
  ): { element: HTMLButtonElement; release(): void } {
    const start = iconButton('listen', 'Read aloud')
    const show = (playing: boolean) => {
      const label = playing ? 'Stop reading' : 'Read aloud'
      if (start.title === label) return
      const { firstElementChild: next } = iconButton(playing ? 'pause' : 'listen', label)
      start.replaceChildren(next!)
      start.title = label
      start.setAttribute('aria-label', label)
    }
    start.addEventListener('click', () => (this.#playing ? this.stop() : this.play(narration(), onHeard)))
    this.#onChange.add(show)
    return { element: start, release: () => this.#onChange.delete(show) }
  }

  #set(playing: boolean) {
    this.#playing = playing
    for (const listener of this.#onChange) listener(playing)
  }
}
