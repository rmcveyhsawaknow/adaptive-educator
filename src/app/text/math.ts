import { el } from '../../ui'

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

/** Shows the source until the formula is ready, and keeps it if KaTeX cannot load. */
export function mathElement(
  tex: string,
  { display = false, spoken }: { display?: boolean; spoken?: string } = {},
) {
  const element = el('span', { class: display ? 'math math-display' : 'math' }, tex)
  loadKatex()
    .then((katex) => {
      katex.render(tex, element, { displayMode: display, throwOnError: false, trust: false })
      if (spoken) {
        element.setAttribute('role', 'img')
        element.setAttribute('aria-label', spoken)
      }
    })
    .catch((error) => console.warn('The formula is shown as plain text.', error))
  return element
}
