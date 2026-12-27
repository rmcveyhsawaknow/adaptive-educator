import { parseInline, parseMarkdown, type Inline } from './markdown.ts'

const HYPHEN = '\u2011'

/** A formula in words. Covers school arithmetic. For anything harder, a math step carries its own words. */
export function mathInWords(tex: string): string {
  let text = tex
    .replace(/\\(?:left|right)(?![a-zA-Z])/g, '')
    .replaceAll('{,}', ',')
    .replace(/\\([dt]?frac)\s*(\d)\s*(\d)/g, '\\$1{$2}{$3}')
    .replace(/(\d)\s*(?=\\[dt]?frac)/g, '$1 and ')
    .replace(/\^\{?\\circ\}?/g, ' degrees ')
    // A hyphen in a word is not a minus.
    .replace(
      /\\(?:text|mathrm|mathbf)\{([^{}]*)\}/g,
      (_, words: string) => ` ${words.replaceAll('-', HYPHEN)} `,
    )
  // From the inside out, because a fraction may hold another.
  for (let before = ''; before !== text;) {
    before = text
    text = text
      .replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, ' $1 over $2 ')
      .replace(/\\sqrt\{([^{}]*)\}/g, ' the square root of $1 ')
      .replace(/\^\{?2\}?(?!\d)/g, ' squared ')
      .replace(/\^\{([^{}]*)\}|\^(\w)/g, ' to the power of $1$2 ')
      .replace(/_\{([^{}]*)\}|_(\w)/g, ' $1$2 ')
  }
  const words: [RegExp, string][] = [
    [/\\times|\\cdot/g, ' times '],
    [/\\div/g, ' divided by '],
    [/\\leq?(?![a-z])/g, ' is at most '],
    [/\\geq?(?![a-z])/g, ' is at least '],
    [/\\neq?(?![a-z])/g, ' is not equal to '],
    [/\\approx/g, ' is about '],
    [/\\pi/g, ' pi '],
    [/\\%/g, ' percent '],
    [/\\\$/g, ' dollars '],
    [/=/g, ' equals '],
    [/\+/g, ' plus '],
    [/<|\\lt(?![a-z])/g, ' is less than '],
    [/>|\\gt(?![a-z])/g, ' is greater than '],
    [/(?<=[\w)]\s*)-/g, ' minus '],
    [/\\[a-zA-Z]+|[\\{}]/g, ' '],
  ]
  for (const [pattern, word] of words) text = text.replace(pattern, word)
  return text.replaceAll(HYPHEN, '-').replace(/\s+/g, ' ').trim()
}

function plain(inlines: readonly Inline[]): string {
  return inlines
    .map((inline) => {
      switch (inline.type) {
        case 'text':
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
