// "Fits you": the star, and why it is there. Nothing marks a poor fit (docs/design/flows.md, 15).
import type { Fit } from '../../../engine/fit.ts'
import { el, icon, type Child } from '../../../ui'
import { hrefTo } from '../../router.ts'
import { fitOf, routeOf, type Entry, type FitsOf } from './load.ts'

export const fitName = (grownUps: boolean) => (grownUps ? 'Fits them' : 'Fits you')

/** The engine speaks to the learner, so a grown-up reads it as a quote. */
const reasonOf = ({ reason }: Fit, grownUps: boolean) =>
  grownUps ? `What the app tells them: “${reason}”` : reason

/** On the page of a field or industry. */
export const fitCard = (fit: Fit, grownUps: boolean) =>
  el(
    'div',
    { class: 'card fit' },
    el('b', {}, icon('star'), fitName(grownUps)),
    el('p', {}, reasonOf(fit, grownUps)),
  )

/** One line over the map with the names. The reasons are one tap away. */
export function fitLine(entries: readonly Entry[], fits: FitsOf, grownUps: boolean): Child {
  if (fits.tooEarly)
    return el(
      'p',
      {},
      grownUps
        ? 'Once they have done more, a star marks what fits them.'
        : 'Once you have done more, a star marks what fits you.',
    )
  const marked = entries.flatMap((entry) => {
    const fit = fitOf(fits, entry)
    return fit ? [{ entry, fit }] : []
  })
  if (!marked.length) return null
  const names = marked.map(({ entry }) => entry.place.title)
  return el(
    'details',
    { class: 'fit' },
    el('summary', {}, icon('star'), `${fitName(grownUps)}: ${names.join('; ')}. Why?`),
    el(
      'ul',
      {},
      ...marked.map(({ entry: { kind, place }, fit }) =>
        el(
          'li',
          {},
          el('a', { href: hrefTo(routeOf(kind, place.id, grownUps)) }, place.title),
          el('p', {}, reasonOf(fit, grownUps)),
          // Need is never part of the reason.
          fit.need && el('p', {}, el('small', {}, `About need: ${fit.need}`)),
        ),
      ),
    ),
  )
}
