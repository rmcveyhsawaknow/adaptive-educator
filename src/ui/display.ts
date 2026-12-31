import { button } from './controls'
import { el, uniqueId, type Child } from './dom'
import { icon, type IconName } from './icons'

export function card(...children: Child[]): HTMLDivElement {
  return el('div', { class: 'card' }, ...children)
}

export type PlanKind = 'core' | 'stretch' | 'try'
const KIND_LABEL: Record<PlanKind, string> = { core: 'Core', stretch: 'Stretch', try: 'Try' }

/** Marks a plan item as baseline work, harder work in a strength, or something new. */
export function kindTag(kind: PlanKind): HTMLSpanElement {
  return el('span', { class: `tag ${kind}` }, KIND_LABEL[kind])
}

export type NoteKind = 'info' | 'good' | 'stop'
const NOTE_ICON: Record<NoteKind, IconName> = { info: 'help', good: 'check', stop: 'alert' }

/** A short message in the page. `stop` is for real safety hazards in a lab, not for wrong answers. */
export function note(kind: NoteKind, ...children: Child[]): HTMLDivElement {
  return el('div', { class: `note ${kind}` }, icon(NOTE_ICON[kind]), el('div', {}, ...children))
}

const percent = (value: number) => Math.round(Math.min(1, Math.max(0, value)) * 100)

export interface ProgressOptions {
  /** Where the baseline sits, from 0 to 1. */
  baseline?: number
  /** Said instead of the percentage, such as "Question 3 of 8". */
  text?: string
}

/** How far along something is. `value` runs from 0 to 1. */
export function progress(
  label: string,
  value: number,
  { baseline, text }: ProgressOptions = {},
): HTMLElement {
  const id = uniqueId('progress')
  const shown = text ?? `${percent(value)}%`
  const reached =
    baseline === undefined ? '' : value >= baseline ? ', at or above the baseline' : ', below the baseline'
  return el(
    'div',
    { class: 'progress' },
    el('div', { class: 'meter-head' }, el('span', { id }, label), el('span', {}, shown)),
    el(
      'div',
      {
        role: 'progressbar',
        'aria-labelledby': id,
        'aria-valuenow': percent(value),
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuetext': shown + reached,
        class: 'track',
      },
      el('span', { class: 'fill', style: `inline-size: ${percent(value)}%` }),
      baseline !== undefined &&
        el('span', { class: 'baseline', style: `inset-inline-start: ${percent(baseline)}%` }),
    ),
  )
}

export interface Reach {
  /** Done in full. */
  full: number
  /** Done with another person. */
  helper?: number
  /** Done in part. */
  part: number
  total: number
}

/** The way to all of something, in three parts. The numbers must stand beside it in words, which screen readers read. */
export function reach({ full, helper = 0, part, total }: Reach): HTMLElement {
  const piece = (name: string, value: number) =>
    value > 0 && el('span', { class: name, style: `flex-grow: ${value}` })
  const rest = Math.max(0, total - full - helper - part)
  return el(
    'div',
    { class: 'reach', 'aria-hidden': 'true' },
    piece('full', full),
    piece('helper', helper),
    piece('part', part),
    piece('rest', rest),
  )
}

export interface Estimate {
  /** All three run from 0 to 1. `low` and `high` are the range the true value is likely in. */
  low: number
  value: number
  high: number
}

/** How sure the app is, in words, from how wide the range is. */
export function sureness({ low, high }: Estimate): 'Sure' | 'Fairly sure' | 'Not sure yet' {
  const width = high - low
  return width <= 0.18 ? 'Sure' : width <= 0.32 ? 'Fairly sure' : 'Not sure yet'
}

/** A strength with its uncertainty. A weak estimate must look weak, so the range is always drawn and named. */
export function strength(
  title: string,
  estimate: Estimate,
  evidence: string,
  sure: ReturnType<typeof sureness> = sureness(estimate),
): HTMLElement {
  const { low, value, high } = estimate
  return el(
    'div',
    { class: 'strength' },
    el('strong', {}, title),
    el(
      'div',
      { class: 'track', 'aria-hidden': 'true' },
      el('span', {
        class: 'spread',
        style: `inset-inline-start: ${percent(low)}%; inline-size: ${percent(high - low)}%`,
      }),
      el('span', { class: 'point', style: `inset-inline-start: ${percent(value)}%` }),
    ),
    el('small', {}, `${sure}. ${evidence}`),
  )
}

/** Gray blocks that hold a place while content loads. Give the number of lines expected. */
export function loading(label: string, lines = 3): HTMLElement {
  return el(
    'div',
    { class: 'loading', role: 'status' },
    el('span', { class: 'only-read' }, label),
    ...Array.from({ length: lines }, () => el('span', { class: 'bone', 'aria-hidden': 'true' })),
  )
}

export interface DialogOptions {
  title: string
  content?: Child[]
  /** Listed top to bottom, the safest first. Each closes the dialog, then runs `onPress`. */
  actions: { label: string; kind?: 'main' | 'plain' | 'quiet'; onPress?: () => void }[]
  /** Runs when the learner leaves with Escape instead of an action. */
  onDismiss?: () => void
}

/** Opens a dialog over the page. The browser keeps focus inside it and returns focus afterwards. */
export function openDialog({ title, content = [], actions, onDismiss }: DialogOptions): HTMLDialogElement {
  const id = uniqueId('dialog')
  const dialog = el('dialog', { 'aria-labelledby': id }, el('h2', { id }, title), ...content)
  dialog.append(
    el(
      'div',
      { class: 'actions' },
      ...actions.map(({ label, kind, onPress }) =>
        button(label, {
          kind,
          onPress: () => {
            dialog.close('action')
            onPress?.()
          },
        }),
      ),
    ),
  )
  dialog.addEventListener('close', () => {
    dialog.remove()
    if (dialog.returnValue !== 'action') onDismiss?.()
  })
  document.body.append(dialog)
  dialog.showModal()
  return dialog
}

const TOAST_MS = 7000

export interface ToastOptions {
  /** A toast with an action, such as Undo, stays until the learner uses or closes it. */
  action?: { label: string; onPress: () => void }
}

function toastRegion(): HTMLElement {
  const existing = document.querySelector<HTMLElement>('.toasts')
  if (existing) return existing
  const region = el('div', { class: 'toasts', role: 'status' })
  document.body.append(region)
  return region
}

/** A short message that does not interrupt. Never use it for something the learner must act on. */
export function toast(message: string, { action }: ToastOptions = {}): HTMLElement {
  const close = () => element.remove()
  const element = el(
    'div',
    { class: 'toast' },
    el('span', {}, message),
    action &&
      button(action.label, {
        kind: 'quiet',
        onPress: () => {
          close()
          action.onPress()
        },
      }),
    button('Close', { kind: 'quiet', onPress: close }),
  )
  toastRegion().append(element)
  if (!action) {
    let timer = setTimeout(close, TOAST_MS)
    const hold = () => clearTimeout(timer)
    const resume = () => {
      hold()
      timer = setTimeout(close, TOAST_MS)
    }
    element.addEventListener('pointerenter', hold)
    element.addEventListener('focusin', hold)
    element.addEventListener('pointerleave', resume)
    element.addEventListener('focusout', resume)
  }
  return element
}
