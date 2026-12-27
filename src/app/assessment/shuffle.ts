import { parseNumber } from './score.ts'

/** The same seed and name always give the same order, so a page reload does not move the options. */
export function shuffle<T>(list: readonly T[], seed: number, name: string): T[] {
  let state = seed
  for (const char of name) state = Math.imul(state ^ char.codePointAt(0)!, 0x01000193)
  const random = () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Numbers stay in the order the author gave, because a jumbled number line is harder to read. */
export function shuffleOptions<T extends { text: string }>(
  options: readonly T[],
  seed: number,
  name: string,
) {
  return options.every((option) => parseNumber(option.text) !== undefined)
    ? [...options]
    : shuffle(options, seed, name)
}

/** Never starts in the right order. */
export function shuffleEntries<T>(entries: readonly T[], seed: number, name: string): T[] {
  const out = shuffle(entries, seed, name)
  return out.every((entry, i) => entry === entries[i]) ? [...out.slice(1), out[0]] : out
}
