// Formulas in words, for reading aloud and as the name a screen reader gives a formula.

const HYPHEN = '\u2011'

const FUNCTIONS: Record<string, string> = {
  sin: 'sine',
  cos: 'cosine',
  tan: 'tangent',
  sec: 'secant',
  csc: 'cosecant',
  cot: 'cotangent',
  arcsin: 'inverse sine',
  arccos: 'inverse cosine',
  arctan: 'inverse tangent',
  ln: 'natural log',
  log: 'log',
}
const NAMES = Object.keys(FUNCTIONS).join('|')
const FUNCTION = new RegExp(
  `\\\\(${NAMES})(?![a-zA-Z])(?:\\^\\{(-1|2)\\}|_(?:\\{([^{}]*)\\}|(\\w)))?(?!\\s*[\\^_])\\s*(?=(.?))`,
  'gs',
)

/** "the sine of", or "sine" when nothing follows, as in "the \\sin key". */
function functionInWords(...[, name, power, base, digit, next]: (string | undefined)[]): string {
  const inverse = power === '-1' ? 'inverse ' : ''
  const suffix = power === '2' ? ' squared' : base || digit ? ` base ${base ?? digit}` : ''
  const words = `${inverse}${FUNCTIONS[name!]}${suffix}`
  return next && !/[)}=,]/.test(next) ? ` the ${words} of ` : ` ${words} `
}

/** "matrix with row 1: 12, 8; row 2: 7, 10;" */
function matrixInWords(_: string, kind: string, cells: string): string {
  const rows = cells
    .split(/\\\\(?:\[[^\]]*\])?/)
    .filter((row) => row.trim())
    .map((row, index) => `row ${index + 1}: ${row.split('&').join(', ')}`)
  return ` ${kind === 'v' ? 'the determinant of the matrix' : 'matrix'} with ${rows.join('; ')}; `
}

/** "the limit as x goes to 3 of" */
function limitInWords(_: string, target: string): string {
  const near = target
    .replace(/\^\{?\+\}?\s*$/, ' from the right')
    .replace(/\^\{?-\}?\s*$/, ' from the left')
  return ` the limit as ${near} of `
}

const ROOTS: Record<string, string> = { 2: 'square', 3: 'cube' }

/** Says "all over" when more than one term is on top, so that the last one does not sound like the whole top. */
function fractionInWords(_: string, top: string, bottom: string): string {
  const terms = /\S.*(?:[-−+]|\bof\b|\\(?:pm|times|cdot|div)(?![a-zA-Z]))/s.test(top)
  return ` ${top}${terms ? ', all' : ''} over ${bottom} `
}

/** Puts what it knows into words. A command that is still there afterwards is one it cannot say. */
function translate(tex: string): string {
  let text = tex
    .replace(/\\(?:left|right)(?![a-zA-Z])/g, '')
    .replaceAll('{,}', ',')
    .replace(/\^2(?!\d)/g, '^{2}')
    .replace(/\\begin\{([bpv]?)matrix\}(.*?)\\end\{\1matrix\}/gs, matrixInWords)
    // Thin and wide spaces.
    .replace(/\\[,;:! ]/g, ' ')
    .replace(/\\lim_\{((?:[^{}]|\{[-+]\})*)\}/g, limitInWords)
    .replace(FUNCTION, functionInWords)
    // The number to find in front of a molecule. Elsewhere, as in a fraction, it stays a question mark.
    .replace(/(?<=(?:\\rightarrow|\+)\s*)\{\?\}(?=\s*[A-Z])/g, ' an unknown number of ')
    .replace(/(?<![a-zA-Z])([a-zA-Z])''(?!['\w])/g, '$1 double prime ')
    .replace(/(?<![a-zA-Z])([a-zA-Z])'(?!\w)/g, '$1 prime ')
    .replace(/\\([dt]?frac)\s*(\d)\s*(\d)/g, '\\$1{$2}{$3}')
    .replace(/(\d)\s*(?=\\[dt]?frac)/g, '$1 and ')
    .replace(/\^\{?\\circ\}?/g, ' degrees ')
  // From the inside out, because a fraction may hold another.
  for (let before = ''; before !== text;) {
    before = text
    text = text
      // A hyphen in a word is not a minus.
      .replace(
        /\\(?:text|mathrm|mathbf)\{([^{}]*)\}/g,
        (_, words: string) => ` ${words.replace(/(?<=\w)-/g, HYPHEN)} `,
      )
      .replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, fractionInWords)
      .replace(
        /\\sqrt\[(\w)\]\{([^{}]*)\}/g,
        (_, root: string, of: string) => ` the ${ROOTS[root] ?? `${root}th`} root of ${of} `,
      )
      .replace(/\\vec\s*(?:\{([^{}]*)\}|([a-zA-Z]))/g, ' vector $1$2 ')
      .replace(/\\xrightarrow\{([^{}]*)\}/g, ', with $1, gives ')
      .replace(/\\sqrt\{([^{}]*)\}/g, ' the square root of $1 ')
      .replace(/\^\{2\}/g, ' squared ')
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
    [/\\pm(?![a-z])/g, ' plus or minus '],
    [/\\to(?![a-z])/g, ' goes to '],
    [/\\rightarrow/g, ' gives '],
    [/\\mid(?![a-z])/g, ' given '],
    [/\\infty/g, ' infinity '],
    [/\\square(?![a-z])|□/g, ' an empty box '],
    // A ket, the name of a state in quantum computing.
    [/\|(\s*(?:\\[a-z]+)?[^|\\]*)\\rangle(?![a-z])/g, ' ket $1 '],
    [/\\langle/g, ' the vector '],
    [/\\rangle/g, ' '],
    [/\\(?:var)?(pi|lambda|theta|phi|psi)(?![a-z])/g, ' $1 '],
    [/\\%/g, ' percent '],
    [/\\\$/g, ' dollars '],
    [/=/g, ' equals '],
    [/\+/g, ' plus '],
    [/<|\\lt(?![a-z])/g, ' is less than '],
    [/>|\\gt(?![a-z])/g, ' is greater than '],
    // Also in front of a number: without its sign, -3/4 would sound like 3/4.
    [/[-−]/g, ' minus '],
  ]
  for (const [pattern, word] of words) text = text.replace(pattern, word)
  return text
}

/** A formula in words. Covers school math. For anything harder, a math step carries its own words. */
export function mathInWords(tex: string): string {
  return (
    translate(tex)
      .replace(/\\[a-zA-Z]+|[\\{}]/g, ' ')
      .replaceAll(HYPHEN, '-')
      .replace(/\s+/g, ' ')
      .replaceAll('( ', '(')
      // In 3\sin x and 2\sqrt{5} the two are multiplied.
      .replace(/(\d) (?=the (?:\w+ ){1,4}of )/g, '$1 times ')
      .replace(/ (?=[,;:)])/g, '')
      .replace(/;(?=[,;)]|\s*$)/g, '')
      .trim()
  )
}

/** Whether `mathInWords` says all of a formula. If not, its words would be wrong. */
export const canSay = (tex: string): boolean => !/\\[a-zA-Z]|[\^_]/.test(translate(tex))
