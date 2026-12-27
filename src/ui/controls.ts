import { el, uniqueId, type Child } from './dom'
import { icon, type IconName } from './icons'

export interface ButtonOptions {
  /** `main` is the one next step on a screen. `quiet` is for skipping and other side doors. */
  kind?: 'main' | 'plain' | 'quiet'
  icon?: IconName
  onPress?: () => void
}

export function button(
  label: string,
  { kind = 'plain', icon: name, onPress }: ButtonOptions = {},
): HTMLButtonElement {
  const element = el('button', { type: 'button', class: `button ${kind}` }, name && icon(name), label)
  if (onPress) element.addEventListener('click', onPress)
  return element
}

/** A square button that shows only an icon. The label is read aloud and shown on hover. */
export function iconButton(name: IconName, label: string, onPress?: () => void): HTMLButtonElement {
  const element = el(
    'button',
    { type: 'button', class: 'icon-button', 'aria-label': label, title: label },
    icon(name),
  )
  if (onPress) element.addEventListener('click', onPress)
  return element
}

export interface FieldOptions {
  value?: string
  hint?: string
  maxLength?: number
  /** Return what is wrong in plain words, or nothing when the value is fine. Runs from `validate`. */
  check?: (value: string) => string | undefined
}

export interface Field {
  element: HTMLElement
  input: HTMLInputElement
  /** Shows a problem under the field, or clears it. */
  setProblem(problem?: string): void
  /** Runs the check now, moves focus to the field when it fails, and returns whether it passed. */
  validate(): boolean
}

export function textField(label: string, { value = '', hint, maxLength, check }: FieldOptions = {}): Field {
  const id = uniqueId('field')
  const input = el('input', { id, type: 'text', value, maxlength: maxLength, autocomplete: 'off' })
  const problem = el('p', { id: `${id}-problem`, class: 'problem', 'aria-live': 'polite' })
  const element = el(
    'div',
    { class: 'field' },
    el('label', { for: id }, label),
    hint && el('p', { id: `${id}-hint`, class: 'hint' }, hint),
    input,
    problem,
  )
  const describe = (hasProblem: boolean) => {
    const ids = [hint && `${id}-hint`, hasProblem && `${id}-problem`].filter(Boolean).join(' ')
    if (ids) input.setAttribute('aria-describedby', ids)
    else input.removeAttribute('aria-describedby')
  }
  const setProblem = (text?: string) => {
    problem.replaceChildren(...(text ? [icon('alert'), text] : []))
    if (text) input.setAttribute('aria-invalid', 'true')
    else input.removeAttribute('aria-invalid')
    describe(!!text)
  }
  const passes = () => {
    const text = check?.(input.value)
    setProblem(text)
    return !text
  }
  describe(false)
  // Clears a problem as soon as it is fixed. New ones wait for validate(), because words that appear when the
  // learner leaves the field would push the button they are pressing out from under them.
  input.addEventListener('input', () => {
    if (input.hasAttribute('aria-invalid') && !check?.(input.value)) setProblem()
  })
  return {
    element,
    input,
    setProblem,
    validate() {
      const ok = passes()
      if (!ok) input.focus()
      return ok
    },
  }
}

export interface Choice<T extends string> {
  value: T
  label: string
  icon?: IconName
  /** Shown above the label instead of an icon. Give an image an empty `alt`. */
  picture?: Element
  /** Leaves the label to screen readers, for a picture that everyone knows. */
  hideLabel?: boolean
  detail?: string
}

export interface ChoiceOptions<T extends string> {
  /** More than one can be on. `most` caps how many. */
  several?: boolean
  most?: number
  chosen?: readonly T[]
  columns?: number
  /** Hides the question visually when a heading already asks it. It is still read aloud. */
  hideLegend?: boolean
  onChange?: (chosen: T[]) => void
}

/** Tiles for picking one or several answers. Built on radio buttons and checkboxes, so the keyboard just works. */
export function choices<T extends string>(
  question: string,
  options: readonly Choice<T>[],
  {
    several = false,
    most = Infinity,
    chosen = [],
    columns = 2,
    hideLegend = false,
    onChange,
  }: ChoiceOptions<T> = {},
): HTMLFieldSetElement {
  const name = uniqueId('choice')
  const inputs = options.map(({ value }) =>
    el('input', { type: several ? 'checkbox' : 'radio', name, value, checked: chosen.includes(value) }),
  )
  const set = el(
    'fieldset',
    { class: 'choices', style: `--columns: ${columns}` },
    el('legend', { class: hideLegend && 'only-read' }, question),
    ...options.map(({ label, icon: name, picture, hideLabel, detail }, i) =>
      el(
        'label',
        { class: 'tile' },
        inputs[i],
        picture ?? (name && icon(name)),
        el('span', { class: hideLabel && 'only-read' }, label),
        detail && el('small', {}, detail),
      ),
    ),
  )
  const read = () => inputs.filter((input) => input.checked).map((input) => input.value as T)
  const cap = () => {
    const full = several && read().length >= most
    for (const input of inputs) input.disabled = full && !input.checked
  }
  cap()
  set.addEventListener('change', () => {
    cap()
    onChange?.(read())
  })
  return set
}

export interface Tab {
  label: string
  content: Child
}

/** Switches between panels on one screen. Arrow keys move between tabs. For the main navigation use `mainNav`. */
export function tabs(label: string, items: readonly Tab[], start = 0): HTMLElement {
  const id = uniqueId('tabs')
  const panels = items.map(({ content }, i) =>
    el(
      'div',
      { role: 'tabpanel', id: `${id}-panel-${i}`, 'aria-labelledby': `${id}-tab-${i}`, tabindex: 0 },
      content,
    ),
  )
  const handles = items.map((item, i) =>
    el(
      'button',
      { type: 'button', role: 'tab', id: `${id}-tab-${i}`, 'aria-controls': `${id}-panel-${i}` },
      item.label,
    ),
  )
  const select = (index: number) => {
    handles.forEach((handle, i) => {
      handle.setAttribute('aria-selected', String(i === index))
      handle.tabIndex = i === index ? 0 : -1
      panels[i].hidden = i !== index
    })
  }
  const list = el('div', { role: 'tablist', 'aria-label': label, class: 'tab-list' }, ...handles)
  handles.forEach((handle, i) => handle.addEventListener('click', () => select(i)))
  list.addEventListener('keydown', (event) => {
    const now = handles.indexOf(document.activeElement as HTMLButtonElement)
    const last = handles.length - 1
    const next = {
      ArrowRight: now === last ? 0 : now + 1,
      ArrowLeft: now === 0 ? last : now - 1,
      Home: 0,
      End: last,
    }[event.key]
    if (now < 0 || next === undefined) return
    event.preventDefault()
    select(next)
    handles[next].focus()
  })
  select(start)
  return el('div', { class: 'tabs' }, list, ...panels)
}

export interface NavItem {
  label: string
  href: string
  icon: IconName
}

/** The main navigation: at the bottom on a phone, along the top on a wide screen. */
export function mainNav(items: readonly NavItem[], current: string): HTMLElement {
  return el(
    'nav',
    { class: 'main-nav', 'aria-label': 'Main' },
    ...items.map(({ label, href, icon: name }) =>
      el('a', { href, 'aria-current': href === current && 'page' }, icon(name), label),
    ),
  )
}
