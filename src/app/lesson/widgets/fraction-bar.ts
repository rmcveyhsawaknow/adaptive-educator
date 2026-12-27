import { button, el } from '../../../ui'
import { wholeNumber, type Widget } from './index.ts'
import './fraction-bar.css'

/** A bar cut into equal parts that can be shaded. Settings: `parts` to start with, and `max-parts`. */
export const fractionBar: Widget = (settings) => {
  const max = wholeNumber(settings['max-parts'], 12, 2, 24)
  let parts = wholeNumber(settings.parts, 2, 1, max)
  let shaded = new Set([0])

  const bar = el('div', { class: 'fraction-bar', role: 'group', 'aria-label': 'Parts of the bar' })
  const words = el('p', { role: 'status' })
  const describe = () => {
    words.textContent = `${parts} equal ${parts === 1 ? 'part' : 'parts'}. ${shaded.size} shaded: ${shaded.size}/${parts} of the bar.`
    fewer.setAttribute('aria-disabled', `${parts === 1}`)
    more.setAttribute('aria-disabled', `${parts === max}`)
  }
  const draw = () => {
    bar.replaceChildren(
      ...Array.from({ length: parts }, (_, i) => {
        const part = el('button', {
          type: 'button',
          'aria-label': `Part ${i + 1}`,
          'aria-pressed': `${shaded.has(i)}`,
        })
        part.addEventListener('click', () => {
          if (!shaded.delete(i)) shaded.add(i)
          part.setAttribute('aria-pressed', `${shaded.has(i)}`)
          describe()
        })
        return part
      }),
    )
    describe()
  }
  const cut = (count: number) => {
    if (count < 1 || count > max) return
    parts = count
    shaded = new Set([...shaded].filter((i) => i < parts))
    draw()
  }
  const fewer = button('Fewer parts', { onPress: () => cut(parts - 1) })
  const more = button('More parts', { onPress: () => cut(parts + 1) })
  draw()
  return el('div', { class: 'widget' }, bar, el('div', { class: 'widget-actions' }, fewer, more), words)
}
