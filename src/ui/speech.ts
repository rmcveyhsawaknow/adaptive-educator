// Reads text aloud with a voice that is on the device. Some browsers also offer voices that run on a server.
// Those are never used, because they would send the text away (docs/privacy.md, P4 and P5).

/** The best voice for a language that needs no network. */
export function pickVoice(
  voices: readonly SpeechSynthesisVoice[],
  language = 'en-US',
): SpeechSynthesisVoice | undefined {
  const tag = (lang: string) => lang.replace('_', '-').toLowerCase() // Android writes en_US
  const wanted = tag(language)
  const local = voices.filter(
    ({ localService, lang }) => localService && tag(lang).split('-')[0] === wanted.split('-')[0],
  )
  const score = ({ lang, default: isDefault }: SpeechSynthesisVoice) =>
    (tag(lang) === wanted ? 2 : 0) + (isDefault ? 1 : 0)
  return local.sort((a, b) => score(b) - score(a))[0]
}

/** Some browsers load their voices late, and some have none. Only the first call waits for them. */
const VOICES_MS = 1500
let loaded: Promise<void> | undefined

const voicesLoaded = () =>
  (loaded ??= new Promise((resolve) => {
    if (speechSynthesis.getVoices().length) return resolve()
    speechSynthesis.addEventListener('voiceschanged', () => resolve(), { once: true })
    setTimeout(resolve, VOICES_MS)
  }))

/** The voice to read with, or undefined when this device has none of its own. */
export async function localVoice(): Promise<SpeechSynthesisVoice | undefined> {
  if (!globalThis.speechSynthesis) return undefined
  await voicesLoaded()
  return pickVoice(speechSynthesis.getVoices())
}

/** Counts the calls, so that one still waiting for its voice can tell that it was replaced. */
let turn = 0

export function stopSpeaking(): void {
  turn++
  globalThis.speechSynthesis?.cancel()
}

/** Reads the sentences aloud, one after the other. Resolves when they end or something else is read. */
export async function speak(...sentences: string[]): Promise<void> {
  stopSpeaking()
  const mine = turn
  const voice = await localVoice()
  if (!voice) return
  // One at a time, because some browsers cut off a long text.
  for (const sentence of sentences) {
    if (mine !== turn) return
    await new Promise<void>((resolve) => {
      const words = new SpeechSynthesisUtterance(sentence)
      words.voice = voice
      words.lang = voice.lang
      words.rate = 0.9
      words.onend = words.onerror = () => resolve()
      speechSynthesis.speak(words)
    })
  }
}
