import type { Page } from '@playwright/test'

/** A device with one voice of its own. */
export const addVoice = (page: Page) =>
  page.addInitScript(() => {
    const said: string[] = []
    Object.assign(window, { said })
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => [{ name: 'Device', localService: true, lang: 'en-US', default: true }],
        cancel() {},
        speak(words: { text: string; onstart(): void }) {
          said.push(words.text)
          words.onstart()
        },
        addEventListener() {},
      },
    })
    Object.assign(window, {
      SpeechSynthesisUtterance: class {
        text: string
        constructor(text: string) {
          this.text = text
        }
      },
    })
  })
/** What it was given to say. */
export const said = (page: Page) => page.evaluate(() => (window as unknown as { said: string[] }).said)
