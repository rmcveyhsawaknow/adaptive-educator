import type { StudyModel } from '../../schema/content'
import type { World } from '../interaction/world'
import { viewsOf } from './model'
import type { StudyOrbit } from './orbit'

// The controls over the picture of a study model: how it is opened, the steps of its process, and buttons to turn it.

function button(text: string, onPress: () => void, label?: string): HTMLButtonElement {
  const element = document.createElement('button')
  element.type = 'button'
  element.textContent = text
  if (label) element.setAttribute('aria-label', label)
  element.addEventListener('click', onPress)
  return element
}

function group(className: string, ...children: Node[]): HTMLElement {
  const element = document.createElement('div')
  element.className = className
  element.append(...children)
  return element
}

const capitalized = (text: string) => text[0].toUpperCase() + text.slice(1)

export interface Bars {
  element: HTMLElement
  /** How much of the picture they take at the bottom, in pixels. */
  readonly height: number
  /** How much of the picture the buttons that turn the model take at its side, in pixels. */
  readonly side: number
  /** Where the first of them starts, below what the page has at the top. */
  readonly top: number
  dispose(): void
}

/** `id` is the name of the model in the room. */
export function mountBars(world: World, id: string, model: StudyModel, orbit: StudyOrbit): Bars {
  // The list beside the picture has these too, for the keyboard and for screen readers.
  const views = viewsOf(model).map(({ value, label }) => ({
    value,
    element: button(capitalized(label), () => {
      if (world.value(id, 'view') !== value) world.perform(`choose.view.${value}:${id}`)
    }),
  }))
  const viewBar = group('study-views', ...views.map(({ element }) => element))
  const { steps = [] } = model
  const step = () => Number(world.value(id, 'step') ?? 0)
  const go = (to: number) => world.set(id, 'step', to < 1 ? steps.length : to > steps.length ? 1 : to)
  const name = document.createElement('span')
  const play = button('', () => world.perform(`switch.running:${id}`))
  const stepBar = group(
    'study-steps',
    button('‹', () => go(step() - 1)),
    name,
    button('›', () => go(step() + 1)),
    play,
  )
  const hidden = group('study-bar', ...(steps.length ? [stepBar] : []), viewBar)
  hidden.setAttribute('aria-hidden', 'true')
  for (const element of hidden.querySelectorAll('button')) element.tabIndex = -1

  // Turning is only for the picture, so it is not in the list, and these are the way for the keyboard.
  const turnBar = group(
    'study-turn',
    button('⟲', () => orbit.step('left'), 'Turn the model to the left'),
    button('⟳', () => orbit.step('right'), 'Turn the model to the right'),
    button('⤒', () => orbit.step('up'), 'Look at the model from higher up'),
    button('⤓', () => orbit.step('down'), 'Look at the model from lower down'),
    button('+', () => orbit.step('closer'), 'Come closer to the model'),
    button('−', () => orbit.step('back'), 'Go back from the model'),
    button('⌂', () => orbit.reset(), 'Turn the model back to the front'),
  )
  turnBar.setAttribute('role', 'group')
  turnBar.setAttribute('aria-label', 'Turn the model')
  const element = group('study-bars', turnBar, hidden)
  // The keys go on working after a click, because the picture keeps the focus.
  hidden.addEventListener('mousedown', (event) => event.preventDefault())

  const render = () => {
    const view = world.value(id, 'view')
    for (const { value, element } of views) element.classList.toggle('is-on', value === view)
    const running = world.value(id, 'running') === true
    const at = step()
    name.textContent = running ? 'Moving' : at ? `${at}. ${steps[at - 1].name}` : `${steps.length} steps`
    play.textContent = running ? 'Stop' : 'Run'
    play.classList.toggle('is-on', running)
  }
  render()
  const dispose = world.subscribe(render)
  return {
    element,
    get height() {
      return hidden.offsetHeight
    },
    get side() {
      return turnBar.offsetWidth
    },
    get top() {
      return turnBar.offsetTop
    },
    dispose,
  }
}
