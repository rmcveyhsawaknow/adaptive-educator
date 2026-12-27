import { parseMarkdown, type Inline } from './markdown.ts'
import { mathInWords } from './math-words.ts'

// Text as someone would write it on a board: fractions as 3/4, and one line for each part of a list.

const SIGNS: Record<string, string> = { '\\times': '×', '\\div': '÷' }

/** Keeps to signs that a plain line of text can show, and says anything else in words. */
function mathOnBoard(tex: string): string {
  const text = tex
    .replace(/\s*\\[dt]?frac\{([^{}\\]+)\}\{([^{}\\]+)\}/g, (_, above: string, below: string, at: number) =>
      // Between a whole number and its fraction there is a space, as in 1 3/4.
      /\d$/.test(tex.slice(0, at)) ? ` ${above}/${below}` : `${above}/${below}`,
    )
    .replace(/\\text\{([^{}]*)\}/g, '$1')
    .replace(/\\(times|div)(?![a-zA-Z])/g, (sign) => ` ${SIGNS[sign]!} `)
    .replace(/\s*([=<>+])\s*/g, ' $1 ')
    .replace(/\s+/g, ' ')
    .trim()
  return /[\\{}^_]/.test(text) ? mathInWords(tex) : text
}

function plain(inlines: readonly Inline[]): string {
  return inlines
    .map((inline) => {
      switch (inline.type) {
        case 'text':
        case 'code':
          return inline.text
        case 'math':
          return mathOnBoard(inline.text)
        case 'break':
          return '\n'
        default:
          return plain(inline.children)
      }
    })
    .join('')
}

/** Markdown as lines for a board. */
export const boardText = (source: string): string =>
  parseMarkdown(source)
    .flatMap((block) =>
      block.type === 'list'
        ? block.items.map((item) => `• ${plain(item).trim()}`)
        : [plain(block.children).trim()],
    )
    .join('\n')

/** A formula of its own, such as the one of a step in numbers. */
export const boardMath = mathOnBoard
