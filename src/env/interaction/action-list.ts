import { shown as valueShown, type Action, type NumberControl, type World } from './world'
import './interaction.css'

/** More steps than a finger can tell apart on a slider */
const FINE = 150

function capitalized(text: string): string {
  return text[0].toUpperCase() + text.slice(1)
}

interface Group {
  key: string
  title: string
  actions: Action[]
}

function groupActions(world: World): Group[] {
  const groups = new Map<string, Group>()
  for (const action of world.actions) {
    const station = world.stations.some(({ id }) => id === action.subject)
    const key = station ? 'travel' : action.subject
    let group = groups.get(key)
    if (!group) {
      const name = station ? 'Go to' : capitalized(world.thing(key).name)
      const at = station ? 'home' : world.placeOf(key).at
      const title = at === 'hand' ? `In your hand: ${name}` : at === 'worn' ? `Wearing: ${name}` : name
      groups.set(key, (group = { key, title, actions: [] }))
    }
    group.actions.push(action)
  }
  return [...groups.values()]
}

/**
 * The list of everything the learner can do now, as ordinary buttons and sliders. It is the keyboard and
 * screen reader path for every environment, and it works without three.js, so the 2D mode uses it as it is.
 * `onChoose` hears which thing the learner moved to in the list, so a 3D view can turn toward it.
 * Returns a function that removes it.
 */
export function mountActionList(
  root: HTMLElement,
  world: World,
  onChoose: (subject: string) => void = () => {},
): () => void {
  const section = document.createElement('section')
  section.className = 'env-actions'
  section.setAttribute('aria-label', 'What you can do here')
  const message = document.createElement('p')
  message.className = 'env-message'
  message.setAttribute('role', 'status')
  const body = document.createElement('div')
  section.append(message, body)
  root.append(section)

  /** Kept by action, so a button that stays on offer is the same element and keeps its place. */
  const controls = new Map<string, HTMLElement>()

  const button = (action: Action) => {
    let element = controls.get(action.id)
    if (!element) {
      element = document.createElement('button')
      ;(element as HTMLButtonElement).type = 'button'
      element.dataset.action = action.id
      element.addEventListener('click', () => world.perform(action.id))
    }
    element.textContent = action.label
    return element
  }

  const slider = (subject: string, control: NumberControl) => {
    const key = `slider.${control.property}:${subject}`
    const existing = controls.get(key)
    const input = existing?.querySelector('input') ?? document.createElement('input')
    const label = existing ?? document.createElement('label')
    const output = existing?.querySelector('span') ?? document.createElement('span')
    const describe = (value: number) => {
      const text = valueShown(control, value)
      output.textContent = text
      input.setAttribute('aria-valuetext', text)
    }
    if (!existing) {
      input.type = 'range'
      input.min = String(control.min)
      input.step = String(control.step)
      input.addEventListener('input', () => describe(input.valueAsNumber))
      input.addEventListener('change', () => {
        const outcome = world.set(subject, control.property, input.valueAsNumber)
        if (!outcome.done) reset() // a refused change goes back
      })
      label.dataset.action = key
      label.append(capitalized(control.name), input, output)
    }
    const reset = () => {
      const value = world.value(subject, control.property) as number
      input.max = String(world.maxOf(subject, control))
      input.value = String(value)
      describe(value)
    }
    reset()
    return { key, element: label }
  }

  /** The control that had the focus, while `render` gives it back. That is not a choice the learner made. */
  let restoring: Element | null = null

  const render = () => {
    const active = body.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null
    const order = [...controls.values()]
    const activeIndex = order.findIndex((element) => element.contains(active))
    const activeGroup = active?.closest<HTMLElement>('[data-subject]')?.dataset.subject

    const next = new Map<string, HTMLElement>()
    const groups = groupActions(world).map(({ key, title, actions }) => {
      const group = document.createElement('section')
      group.dataset.subject = key
      const heading = document.createElement('h3')
      heading.textContent = title
      const list = document.createElement('ul')
      group.append(heading, list)
      for (const action of actions) {
        const add = (id: string, element: HTMLElement) => {
          next.set(id, element)
          const item = document.createElement('li')
          item.append(element)
          list.append(item)
        }
        if (!action.adjusts) {
          add(action.id, button(action))
          continue
        }
        const control = world
          .thing(key)
          .controls!.find(({ property }) => property === action.adjusts) as NumberControl
        const made = slider(key, control)
        // One slider stands for both directions. Where a finger can't meet each step on it, there are buttons, too.
        if (!next.has(made.key)) add(made.key, made.element)
        if ((control.max - control.min) / control.step > FINE) add(action.id, button(action))
      }
      return group
    })
    controls.clear()
    for (const [id, element] of next) controls.set(id, element)
    body.replaceChildren(...groups)

    if (!active) return
    // The keyboard stays where it was. If that button is gone, it moves to the same thing, then to a neighbor.
    restoring = active.closest('[data-action]') ?? active
    if (body.contains(active)) active.focus({ preventScroll: true })
    else moveFocus(activeGroup, activeIndex)
    restoring = null
  }

  const moveFocus = (subject: string | undefined, index: number) => {
    const all = [...body.querySelectorAll<HTMLElement>('button, input')]
    const sameThing = all.find(
      (element) => element.closest<HTMLElement>('[data-subject]')?.dataset.subject === subject,
    )
    ;(sameThing ?? all[Math.min(index, all.length - 1)])?.focus()
  }

  const highlight = () => {
    for (const group of body.children as Iterable<Element> as Iterable<HTMLElement>) {
      group.classList.toggle('is-focused', group.dataset.subject === world.focus)
    }
  }

  // A held Enter key would click again and again. Lights that flip quickly could cause a seizure.
  section.addEventListener('keydown', (event) => {
    if (event.repeat && event.key === 'Enter') event.preventDefault()
  })
  section.addEventListener('focusin', (event) => {
    const element = (event.target as HTMLElement).closest<HTMLElement>('[data-action]')
    const id = element?.dataset.action
    if (!id) return
    const subject = id.slice(id.indexOf(':') + 1)
    // A lesson may have pointed at something else, so the same button does not take the attention back.
    if (restoring === element) return
    world.setFocus(subject)
    if (!restoring) onChoose(subject)
  })

  let shown = ''
  const refresh = () => {
    const state = JSON.stringify(
      // A slider can move by itself, when the thing goes on past what was asked for.
      world.actions.map(({ id, label, deed, adjusts }) => [
        id,
        label,
        adjusts && world.value(deed.target, adjusts),
      ]),
    )
    if (state !== shown) render()
    shown = state
    highlight()
  }
  const unsubscribe = world.subscribe((outcome) => {
    if (outcome) message.textContent = outcome.message
    refresh()
  })
  refresh()

  return () => {
    unsubscribe()
    section.remove()
  }
}
