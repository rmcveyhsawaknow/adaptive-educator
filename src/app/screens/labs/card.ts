// One lab with a picture of its room and what happens in it, as the Labs page shows it (docs/design/flows.md, 16).
import type { LabCards } from '../../../schema/content-index.ts'
import { el, icon, type Child, type IconName } from '../../../ui'
import type { Content } from '../../content.ts'
import { hrefTo, type Route } from '../../router.ts'
import { inlineMarkdown } from '../../text/markdown.ts'
import './card.css'

export interface CardOptions {
  route: Route
  title: string
  /** Such as minutes and grades. */
  detail: string
  /** What the lab is about, in Markdown. */
  about: string
  /** The address of its picture. */
  picture?: string | undefined
  /** Why it is suggested. */
  reason?: string
  /** Such as "Done". */
  mark?: string | undefined
  /** Stands above the title, such as what to do before the lab. Its links work apart from the card. */
  above?: Child[]
  /** Links and words below, which can be used apart from the card. */
  below?: Child[]
  onOpen?: () => void
}

/** The words and the picture of a lab. Without the file about labs, there is still the title. */
export const aboutOf = (cards: LabCards, content: Content, course: string, id: string) => {
  const card = cards[`${course}.${id}`]
  return { about: card?.summary ?? '', picture: card?.picture && content.labPicture(course, id) }
}

/** The picture of a lab, with an icon until it is there. */
export function labPicture(picture: string | undefined, name: IconName = 'tool') {
  const view = el('span', { class: 'lab-picture' }, icon(name))
  if (picture) {
    // The words say what the lab is, so the picture has none of its own. Lazy, because there are hundreds.
    const image = el('img', { alt: '', width: 480, height: 300, loading: 'lazy', decoding: 'async' })
    image.addEventListener('error', () => image.remove())
    image.src = picture
    view.append(image)
  }
  return view
}

let made = 0

export function labCard(options: CardOptions) {
  const { route, title, detail, about, picture, reason, mark, above, below, onOpen } = options
  // The whole card can be pressed. Its name for a screen reader is the title, and the rest follows as a description.
  const id = `lab-card-${++made}`
  const link = el('a', { href: hrefTo(route), 'aria-describedby': id }, title)
  if (onOpen) link.addEventListener('click', onOpen)
  return el(
    'li',
    { class: 'lab-card' },
    labPicture(picture),
    el(
      'div',
      { class: 'lab-words' },
      above && el('div', { class: 'lab-above' }, ...above),
      el('b', {}, link),
      el(
        'div',
        { class: 'lab-about', id },
        el('small', {}, detail, mark && '. '),
        mark && el('span', { class: 'row-mark' }, icon(mark === 'Done' ? 'check' : 'path'), mark),
        reason && el('p', { class: 'lab-reason' }, reason),
        about && el('p', {}, ...inlineMarkdown(about)),
      ),
      below && el('div', { class: 'lab-below' }, ...below),
    ),
  )
}
