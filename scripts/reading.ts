// Estimates how hard a text is to read. See docs/content/authoring.md, "Reading level by age band".
import { inlineMath } from '../src/schema/text.ts'

/** Sentences of plain words: no formulas, Markdown marks or numbers. */
export function sentencesOf(markdown: string): string[][] {
  return markdown
    .replace(inlineMath, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/(\d)\.(\d)/g, '$1$2') // the point in 2.5 ends no sentence
    .replace(/\b(?:[a-z]\.){2,}/gi, (letters) => letters.replaceAll('.', '')) // e.g., a.m., r.p.m.
    .replace(/\b(Mr|Mrs|Ms|Dr|St|No|vs|approx|ft|lb|lbs|oz|yd|gal|hr|min|sec)\.(?=\s+[a-z\d])/g, '$1')
    .replace(/\b(Mr|Mrs|Ms|Dr|St)\./g, '$1')
    .replace(/(\d\s*)in\.(?=\s+[a-z\d])/g, '$1in')
    .split(/[.!?:]+(?=["'”’)*_]*(?:\s|$))|\n+/)
    .map((sentence) => sentence.match(/[\p{L}][\p{L}'’-]*/gu) ?? [])
    .filter((words) => words.length > 0)
}

/** Common words that the rules below get wrong. */
const EXCEPTIONS: Record<string, number> = {
  area: 3,
  being: 2,
  create: 2,
  created: 3,
  diet: 2,
  element: 3,
  idea: 2,
  lion: 2,
  poem: 2,
  quiet: 2,
  science: 2,
  scientist: 3,
  settled: 2,
  trial: 2,
}
/** Endings that leave an "e" before them silent, as in "useful". */
const ENDINGS = /(?<=[^aeiou]e)(ful|fully|less|ly|ment|ments|thing|time|times|where|made|work)$/

/** A good guess from the spelling, as readability tools make it. */
export function syllablesIn(word: string): number {
  const letters = word
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z]/g, '')
  if (Object.hasOwn(EXCEPTIONS, letters)) return EXCEPTIONS[letters]
  const ending = ENDINGS.exec(letters)
  // Not in a word as short as "rely".
  if (ending && ending.index > 2)
    return syllablesIn(letters.slice(0, ending.index)) + syllablesIn(ending[0])
  const spoken = letters
    .replace(/(?:[^szxcghlaeiouy]es|[^dtaeiouy]ed|[^laeiouy]e|[aeiouy]les?)$/, (end) => end[0])
    .replace(/^y/, '')
  return Math.max(1, spoken.match(/[aeiouy]+/g)?.length ?? 1)
}

/** The Flesch-Kincaid grade. Undefined for a text too short to say anything about. */
export function readingGrade(sentences: readonly string[][], minWords = 60): number | undefined {
  const words = sentences.flat()
  if (words.length < minWords) return undefined
  const syllables = words.reduce((sum, word) => sum + syllablesIn(word), 0)
  return 0.39 * (words.length / sentences.length) + 11.8 * (syllables / words.length) - 15.59
}
