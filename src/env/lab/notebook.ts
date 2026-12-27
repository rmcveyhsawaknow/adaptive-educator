import { button, el } from '../../ui'
import type { World } from '../interaction/world'
import './notebook.css'

const MEASURED: Record<string, string> = {
  mass: 'Mass',
  volume: 'Volume',
  length: 'Length',
  diameter: 'Diameter',
  temperature: 'Temperature',
  ph: 'pH',
  voltage: 'Voltage',
  current: 'Current',
  time: 'Time',
}

/** The lab notebook: every measurement of this visit, in a table beside the room. Returns a function that removes it. */
export function mountWords(root: HTMLElement, world: World): () => void {
  const title = el('h3', { tabindex: '-1' }, 'Lab notebook')
  const empty = el('p', {}, 'Nothing measured yet. Each measurement you make is written down here.')
  const rows = el('tbody')
  const table = el(
    'table',
    {},
    el(
      'thead',
      {},
      el('tr', {}, ...['Number', 'Measured', 'Result'].map((name) => el('th', { scope: 'col' }, name))),
    ),
    rows,
  )
  const clear = button('Clear the notebook')
  clear.addEventListener('click', () => {
    world.clearReadings()
    title.focus() // the button is gone now
  })
  const section = el(
    'section',
    { class: 'lab-notebook', 'aria-label': 'Lab notebook' },
    title,
    empty,
    table,
    clear,
  )

  let shown: World['readings'] | undefined
  const render = () => {
    const { readings } = world
    if (readings === shown) return
    shown = readings
    empty.hidden = readings.length > 0
    table.hidden = clear.hidden = readings.length === 0
    rows.replaceChildren(
      ...readings.map(({ property, name, text, setup }, i) =>
        el(
          'tr',
          {},
          el('td', {}, String(i + 1)),
          el(
            'th',
            { scope: 'row' },
            `${MEASURED[property] ?? property}, ${name}`,
            setup && el('small', {}, setup),
          ),
          el('td', {}, text),
        ),
      ),
    )
  }
  render()
  const unsubscribe = world.subscribe(render)
  root.append(section)
  return () => {
    unsubscribe()
    section.remove()
  }
}
