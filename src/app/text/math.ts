import { el } from '../../ui'
import { canSay, mathInWords } from './math-words.ts'

let loading: Promise<typeof import('katex').default> | undefined

/** KaTeX and its fonts are large, so they load with the first formula. */
function loadKatex() {
  loading ??= Promise.all([import('katex'), import('katex/dist/katex.min.css')]).then(
    ([module]) => module.default,
    (error) => {
      // Let the next formula try again.
      loading = undefined
      throw error
    },
  )
  return loading
}

/** How small a wide formula may get. Any smaller is hard to read, so then it scrolls. */
const SMALLEST = 0.7

/** Makes a formula that is a little too wide smaller, because a cut end is easy to miss. */
function fit(element: HTMLElement, formula: HTMLElement) {
  formula.style.fontSize = ''
  const { clientWidth, scrollWidth } = element
  if (scrollWidth > clientWidth && clientWidth > 0)
    formula.style.fontSize = `${Math.max(SMALLEST, (clientWidth / scrollWidth) * 0.99)}em`
}

/**
 * Shows the source until the formula is ready, and keeps it if KaTeX cannot load. Browsers name a formula by its
 * source, as in "\\frac{1}{6}", so it gets words of its own. A formula we cannot say keeps its MathML.
 */
export function mathElement(
  tex: string,
  { display = false, spoken }: { display?: boolean; spoken?: string } = {},
) {
  const words = spoken ?? (canSay(tex) ? mathInWords(tex) : undefined)
  const formula = el('span', { 'aria-hidden': words && 'true' }, tex)
  const element = el(
    'span',
    { class: display ? 'math math-display' : 'math', role: words && 'img', 'aria-label': words },
    formula,
  )
  loadKatex()
    .then((katex) => {
      katex.render(tex, formula, { displayMode: display, throwOnError: false, trust: false })
      if (!display) return
      new ResizeObserver(() => {
        fit(element, formula)
        // The fonts of KaTeX load once a formula is on the page, and are wider than those before.
        void document.fonts.ready.then(() => fit(element, formula))
      }).observe(element)
    })
    .catch((error) => console.warn('The formula is shown as plain text.', error))
  return element
}
