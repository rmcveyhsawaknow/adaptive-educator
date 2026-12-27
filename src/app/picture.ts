// A picture from the content files, which opens large so that small words and marks in it can be read.
import type { ContentImage } from '../schema/content.ts'
import { button, el, openDialog, uniqueId } from '../ui'
import './picture.css'

type Media = (src: string) => string

export const imageElement = (image: ContentImage, media: Media): HTMLElement =>
  el(
    'figure',
    { class: 'content-image' },
    el('img', { src: media(image.src), alt: image.alt }),
    image.caption && el('figcaption', {}, image.caption),
  )

function openLarge(image: ContentImage, media: Media) {
  const figure = imageElement(image, media)
  const picture = figure.querySelector('img')!
  const frame = el('div', { class: 'large-picture-frame' })
  picture.replaceWith(frame)
  frame.append(picture)
  // A long, low picture such as a ruler gets wider than a phone, and then it scrolls sideways.
  picture.addEventListener('load', () => {
    picture.style.setProperty('--shape', `${picture.naturalWidth / picture.naturalHeight}`)
    if (frame.scrollWidth <= frame.clientWidth) return
    frame.tabIndex = 0
    frame.setAttribute('role', 'group')
    frame.setAttribute('aria-label', 'Picture, scrolls sideways')
  })
  openDialog({
    title: 'Large picture',
    content: [figure],
    actions: [{ label: 'Close', kind: 'main' }],
  }).classList.add('large-picture')
}

/** The button that opens a picture large. The picture gives it its description, so two on a page differ. */
export function largerButton(
  image: ContentImage,
  media: Media,
  picture: HTMLImageElement,
): HTMLButtonElement {
  picture.id ||= uniqueId('picture')
  const open = button('See it large', { kind: 'quiet', onPress: () => openLarge(image, media) })
  open.classList.add('see-large')
  open.setAttribute('aria-describedby', picture.id)
  return open
}

/** A picture with its caption and the button. Pressing the picture does the same as the button. */
export function pictureElement(image: ContentImage, media: Media): HTMLElement {
  const figure = imageElement(image, media)
  const picture = figure.querySelector('img')!
  const open = largerButton(image, media, picture)
  // Through the button, so that it gets the focus back.
  picture.addEventListener('click', () => {
    open.focus()
    open.click()
  })
  figure.classList.add('opens-large')
  figure.append(open)
  return figure
}
