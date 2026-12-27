// Estimates how hard a text is to read. See docs/content/authoring.md, "Reading level by age band".
import { inlineMath } from '../src/schema/text.ts'

/** Sentences of plain words: no formulas, Markdown marks or numbers. */
export function sentencesOf(markdown: string): string[][] {
  return markdown
    .replace(inlineMath, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/(\d)\.(\d)/g, '$1$2') // the point in 2.5 ends no sentence
    .replace(/\b(e\.g|i\.e|Mr|Mrs|Ms|Dr|St|U\.S)\./g, '$1')
    .split(/[.!?:]+(?=["'”’)*_]*(?:\s|$))|\n+/)
    .map((sentence) => sentence.match(/[\p{L}][\p{L}'’-]*/gu) ?? [])
    .filter((words) => words.length > 0)
}

/** A good guess from the spelling, as readability tools make it. */
export function syllablesIn(word: string): number {
  const letters = word
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z]/g, '')
    .replace(/(?:[^szxcghlaeiouy]es|[^dtaeiouy]ed|[^laeiouy]e|[aeiouy]les?)$/, (end) => end[0])
    .replace(/^y/, '')
  return Math.max(1, letters.match(/[aeiouy]+/g)?.length ?? 1)
}

/** The Flesch-Kincaid grade. Undefined for a text too short to say anything about. */
export function readingGrade(sentences: readonly string[][], minWords = 60): number | undefined {
  const words = sentences.flat()
  if (words.length < minWords) return undefined
  const syllables = words.reduce((sum, word) => sum + syllablesIn(word), 0)
  return 0.39 * (words.length / sentences.length) + 11.8 * (syllables / words.length) - 15.59
}
