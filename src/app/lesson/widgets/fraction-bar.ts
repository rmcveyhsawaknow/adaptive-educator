import { button, el } from '../../../ui'
import { wholeNumber, type Widget } from './index.ts'
import './fraction-bar.css'

/** A bar cut into equal parts that can be shaded. Settings: `parts` to start with, and `max-parts`. */
export const fractionBar: Widget = (settings) => {
  const max = wholeNumber(settings['max-parts'], 12, 2, 24)
  let parts = wholeNumber(settings.parts, 2, 1, max)
  let shaded = 1

  // The parts are too thin to press on a phone, so the buttons do the work and the bar only shows it.
  const bar = el('div', { class: 'fraction-bar', 'aria-hidden': 'true' })
  const words = el('p', { role: 'status' })
  const update = (nextParts: number, nextShaded: number) => {
    if (nextParts < 1 || nextParts > max || nextShaded < 0 || nextShaded > parts) return
    parts = nextParts
    shaded = Math.min(nextShaded, parts)
    bar.replaceChildren(
      ...Array.from({ length: parts }, (_, i) => el('span', { class: i < shaded && 'shaded' })),
    )
    words.textContent = `${parts} equal ${parts === 1 ? 'part' : 'parts'}. ${shaded} shaded: ${shaded}/${parts} of the bar.`
    const off = [parts === 1, parts === max, shaded === 0, shaded === parts]
    // Not disabled, because a disabled button would lose the keyboard focus.
    controls.forEach((control, i) => control.setAttribute('aria-disabled', `${off[i]}`))
  }
  const controls = [
    button('Fewer parts', { onPress: () => update(parts - 1, shaded) }),
    button('More parts', { onPress: () => update(parts + 1, shaded) }),
    button('Shade less', { onPress: () => update(parts, shaded - 1) }),
    button('Shade more', { onPress: () => update(parts, shaded + 1) }),
  ]
  update(parts, shaded)
  return el('div', { class: 'widget' }, bar, words, el('div', { class: 'widget-actions' }, ...controls))
}
