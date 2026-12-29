import type { EnvironmentId } from '../../engine/environment'
import { mountActionList } from '../interaction/action-list'
import { mountDescription, stateOf } from '../interaction/describe'
import type { World } from '../interaction/world'
import { mountStill } from '../study/still'
import type { StudyRequest } from '../study/world'
import { drawBackdrop } from './backdrop'
import './flat.css'

function part(className: string, ...children: (Node | string)[]): HTMLElement {
  const element = document.createElement('div')
  element.className = className
  element.append(...children)
  return element
}

/**
 * The 2D mode of a place: a drawing with a card for each thing, a description and the action list. It needs
 * no WebGL and never loads three.js. It acts on the same `World` as the 3D view, so the learner can move
 * between the two at any point. `view` is a positioned box for the drawing, and `panel` holds the words.
 * Returns a function that removes it.
 */
export function mountFlatView(
  view: HTMLElement,
  panel: HTMLElement,
  environment: EnvironmentId,
  world: World,
  study?: StudyRequest,
): () => void {
  const things = part('flat-things')
  const self = part('flat-self')
  const model = study && mountStill(world, study)
  const cards = part('flat-cards', ...(model ? [model.element] : []), things, self)
  cards.tabIndex = -1 // some browsers would stop at it with the Tab key, because it scrolls
  const picture = part('flat-view', drawBackdrop(environment), cards)
  // The description and the action list say and do the same for the keyboard and for screen readers.
  picture.setAttribute('aria-hidden', 'true')
  view.append(picture)

  const description = mountDescription(panel, world)
  const removeList = mountActionList(panel, world)

  /** Pressing a card goes to what can be done with it in the action list. */
  const card = (subject: string, title: string, details: readonly string[], kind = '') => {
    const element = document.createElement('button')
    element.type = 'button'
    element.tabIndex = -1
    element.className = `flat-card ${kind}`
    element.classList.toggle('is-focused', subject === world.focus)
    element.dataset.card = subject
    const name = document.createElement('strong')
    name.textContent = title
    element.append(name)
    for (const detail of details) {
      const line = document.createElement('small')
      line.textContent = detail
      element.append(line)
    }
    return element
  }

  let shown: string | null = null
  /** Scrolls to what was just highlighted, without moving the page. */
  const showFocused = () => {
    if (world.focus === shown) return
    shown = world.focus
    const element = cards.querySelector('.is-focused')
    if (!element) return
    const [box, frame] = [element.getBoundingClientRect(), cards.getBoundingClientRect()]
    if (box.top < frame.top) cards.scrollTop -= frame.top - box.top + 8
    else if (box.bottom > frame.bottom) cards.scrollTop += box.bottom - frame.bottom + 8
  }
  const render = () => {
    const at = (where: 'hand' | 'worn') => world.things.filter(({ id }) => world.placeOf(id).at === where)
    self.replaceChildren(
      ...at('worn').map(({ id, name }) => card(id, name, ['wearing'])),
      ...at('hand').map((thing) => card(thing.id, thing.name, ['in your hand', ...stateOf(world, thing)])),
    )
    things.replaceChildren(
      ...world.reachable.map((thing) => card(thing.id, thing.name, stateOf(world, thing))),
      ...world.stations
        .filter(({ id }) => id !== world.station)
        .map(({ id, name }) => card(id, `Go to the ${name}`, [], 'is-sign')),
    )
    showFocused()
  }
  render()
  const unsubscribe = world.subscribe(render)

  picture.addEventListener('click', (event) => {
    const subject = (event.target as Element).closest<HTMLElement>('[data-card]')?.dataset.card
    if (!subject) return
    world.setFocus(subject)
    // Action ids end with the thing or station they belong to.
    const control = panel.querySelector<HTMLElement>(`[data-action$=":${CSS.escape(subject)}"]`)
    const target = control?.querySelector('input') ?? control
    target?.focus()
  })

  return () => {
    unsubscribe()
    model?.remove()
    removeList()
    description.remove()
    picture.remove()
  }
}
