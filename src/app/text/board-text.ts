import { parseMarkdown, type Inline } from './markdown.ts'
import { canSay, mathInWords } from './math-words.ts'

// Text as someone would write it on a board: fractions as 3/4, and one line for each part of a list.

const GREEK: Record<string, string> = { pi: 'π', lambda: 'λ', theta: 'θ', phi: 'φ', varphi: 'φ', psi: 'ψ' }
const SIGNS: Record<string, string> = { times: '×', div: '÷', pm: '±', approx: '≈', rightarrow: '→' }

/** For a formula that has no good words. The full text stands beside the room. */
const ELSEWHERE = '(see the formula beside the room)'

/** Keeps to signs that a plain line of text can show, and says anything else in words. */
function mathOnBoard(tex: string): string {
  const text = tex
    .replace(/\s*\\[dt]?frac\{([^{}\\]+)\}\{([^{}\\]+)\}/g, (_, above: string, below: string, at: number) =>
      // Between a whole number and its fraction there is a space, as in 1 3/4.
      /\d$/.test(tex.slice(0, at)) ? ` ${above}/${below}` : `${above}/${below}`,
    )
    .replace(/\\text\{([^{}]*)\}/g, '$1')
    .replace(/\\(times|div|pm|approx|rightarrow)(?![a-zA-Z])/g, (_, sign: string) => ` ${SIGNS[sign]!} `)
    .replace(/\\(pi|lambda|theta|phi|varphi|psi)(?![a-zA-Z])/g, (_, letter: string) => GREEK[letter]!)
    .replace(/\\[,;:! ]/g, ' ')
    // A ket, such as |1⟩.
    .replace(/\s*\\rangle(?![a-zA-Z])/g, '⟩')
    .replace(/\\langle(?![a-zA-Z])\s*/g, '⟨')
    .replace(/\\(sin|cos|tan|log|ln)(?![a-zA-Z_^])/g, ' $1')
    .replace(/\s*([=<>+])\s*/g, ' $1 ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!/[\\{}^_]/.test(text)) return text
  return canSay(tex) ? mathInWords(tex) : ELSEWHERE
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
        ? block.items.map(
            (item, i) => `${block.ordered ? `${(block.start ?? 1) + i}.` : '•'} ${plain(item).trim()}`,
          )
        : [plain(block.children).trim()],
    )
    .join('\n')

/** A formula of its own, such as the one of a step in numbers. */
export const boardMath = mathOnBoard
