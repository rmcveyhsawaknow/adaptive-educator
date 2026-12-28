// Formulas in words, for reading aloud and as the name a screen reader gives a formula.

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
      (_, words: string) => ` ${words.replace(/(?<=\w)-/g, HYPHEN)} `,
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
    // Also in front of a number: without its sign, -3/4 would sound like 3/4.
    [/[-−]/g, ' minus '],
    [/\\[a-zA-Z]+|[\\{}]/g, ' '],
  ]
  for (const [pattern, word] of words) text = text.replace(pattern, word)
  return text.replaceAll(HYPHEN, '-').replace(/\s+/g, ' ').replaceAll('( ', '(').trim()
}

/** What `mathInWords` can say. It leaves out every other command, so its words would be wrong without them. */
const SAYABLE =
  /\\(?:left|right|[dt]?frac|circ|text|mathrm|mathbf|sqrt|times|cdot|div|leq?|geq?|neq?|approx|pi|lt|gt)(?![a-zA-Z])/g

export const canSay = (tex: string): boolean => !/\\[a-zA-Z]/.test(tex.replace(SAYABLE, ''))
