// Reads text aloud with a voice that is on the device. Some browsers also offer voices that run on a server,
// which would send lesson text away, so those are never used (docs/privacy.md, P5).

export const SPEEDS = [0.75, 1, 1.25] as const

export interface Speaker {
  /** Stops what is being read, then reads this. Resolves when it is done or was stopped. */
  speak(text: string, speed?: number): Promise<void>
  stop(): void
}

/** Long enough for the list of voices, and short enough that a device without any does not feel slow. */
const VOICES_MS = 400

function localVoice(language: string): SpeechSynthesisVoice | undefined {
  const voices = speechSynthesis
    .getVoices()
    .filter((voice) => voice.localService && voice.lang.toLowerCase().startsWith(language))
  return voices.find((voice) => voice.default) ?? voices[0]
}

/** Undefined when the device has no voice of its own for the language. Hide the listen buttons then. */
export async function findSpeaker(language = 'en'): Promise<Speaker | undefined> {
  if (!('speechSynthesis' in globalThis)) return undefined
  if (speechSynthesis.getVoices().length === 0)
    // Many browsers load the list of voices only after the first question about it.
    await new Promise<void>((resolve) => {
      speechSynthesis.addEventListener('voiceschanged', () => resolve(), { once: true })
      setTimeout(resolve, VOICES_MS)
    })
  const voice = localVoice(language)
  if (!voice) return undefined
  return {
    speak(text, speed = 1) {
      speechSynthesis.cancel()
      return new Promise((resolve) => {
        const words = new SpeechSynthesisUtterance(text)
        words.voice = voice
        words.lang = voice.lang
        words.rate = speed
        words.onend = () => resolve()
        words.onerror = () => resolve()
        speechSynthesis.speak(words)
      })
    },
    stop: () => speechSynthesis.cancel(),
  }
}
