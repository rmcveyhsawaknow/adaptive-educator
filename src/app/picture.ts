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
  // The style sheet needs the shape to keep a long, low picture such as a ruler tall enough to read.
  picture.addEventListener('load', () => {
    const { naturalWidth, naturalHeight } = picture
    if (naturalWidth && naturalHeight)
      picture.style.setProperty('--shape', `${naturalWidth / naturalHeight}`)
  })
  // When it gets wider than the screen, it scrolls sideways, also by keyboard.
  const watcher = new ResizeObserver(() => {
    const scrolls = frame.scrollWidth > frame.clientWidth
    const marks = { tabindex: '0', role: 'group', 'aria-label': 'Picture, scrolls sideways' }
    for (const [name, value] of Object.entries(marks))
      if (scrolls) frame.setAttribute(name, value)
      else frame.removeAttribute(name)
  })
  watcher.observe(frame)
  watcher.observe(picture)
  const dialog = openDialog({
    title: 'Large picture',
    content: [figure],
    actions: [{ label: 'Close', kind: 'main' }],
  })
  dialog.classList.add('large-picture')
  dialog.addEventListener('close', () => watcher.disconnect())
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
