import { parseInline, parseMarkdown, type Inline } from './markdown.ts'
import { mathInWords } from './math-words.ts'

function plain(inlines: readonly Inline[]): string {
  return inlines
    .map((inline) => {
      switch (inline.type) {
        case 'text':
          return inline.text.replace(/(?<!\w)_{2,}(?!\w)|▢/g, 'blank').replaceAll('□', 'an empty box')
        case 'code':
          return inline.text
        case 'math':
          return mathInWords(inline.text)
        case 'break':
          return ' '
        default:
          return plain(inline.children)
      }
    })
    .join('')
}

/** Ends each part with a stop, so the voice pauses there. */
const sentence = (text: string) => (/[.!?:]$/.test(text) ? text : `${text}.`)

/** Markdown as words to read aloud. */
export function speakable(source: string): string {
  return parseMarkdown(source)
    .flatMap((block) => (block.type === 'list' ? block.items : [block.children]))
    .map((inlines) => sentence(plain(inlines).trim()))
    .join(' ')
}

export const speakableLine = (source: string): string => sentence(plain(parseInline(source)).trim())
