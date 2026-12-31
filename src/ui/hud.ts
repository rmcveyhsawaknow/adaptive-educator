import { button } from './controls'
import { el, type Child } from './dom'
import { icon, type IconName } from './icons'

export interface SceneAction {
  label: string
  onPress: () => void
  /** The step asks for this one next. */
  suggested?: boolean
}

export interface SceneTool {
  id: string
  label: string
  icon: IconName
}

export interface HudOptions {
  onPause: () => void
  /** Buttons at the top right, such as Space and Flat view. */
  options?: { label: string; onPress: () => void }[]
  onPickTool?: (id: string) => void
}

export interface Hud {
  element: HTMLElement
  /** The state of the work, such as "Gear: 3 of 4". `stop` is for a hazard and is announced at once. */
  setStatus(text: string, kind?: 'normal' | 'stop'): void
  setTools(tools: readonly SceneTool[], held?: string): void
  /** Every move that is possible now. This list is the keyboard and screen reader route through a scene. */
  setActions(actions: readonly SceneAction[]): void
}

/**
 * Controls that sit over a 3D scene. Only the controls catch the pointer, so the learner can still reach the
 * scene between them. Put it in the same positioned box as the canvas.
 */
export function hud({ onPause, options = [], onPickTool = () => {} }: HudOptions): Hud {
  const status = el('p', { class: 'hud-status', role: 'status', hidden: true })
  const alarm = el('p', { class: 'hud-status stop', role: 'alert', hidden: true })
  const tools = el('div', { class: 'hud-tools', role: 'group', 'aria-label': 'Tools', hidden: true })
  const list = el('ol')
  const actions = el(
    'details',
    { class: 'hud-actions', hidden: true },
    el('summary', {}, icon('list'), 'Actions'),
    list,
  )
  const element = el(
    'div',
    { class: 'hud' },
    el(
      'div',
      { class: 'hud-top' },
      button('Pause', { icon: 'pause', onPress: onPause }),
      status,
      alarm,
      el(
        'div',
        { class: 'hud-options' },
        ...options.map(({ label, onPress }) => button(label, { onPress })),
      ),
    ),
    el('div', { class: 'hud-bottom' }, actions, tools),
  )
  return {
    element,
    setStatus(text, kind = 'normal') {
      const [show, hide] = kind === 'stop' ? [alarm, status] : [status, alarm]
      hide.hidden = true
      hide.textContent = ''
      show.hidden = text === ''
      show.textContent = text
    },
    setTools(items, held) {
      const focused = tools.contains(document.activeElement) ? document.activeElement?.id : undefined
      tools.hidden = items.length === 0
      tools.replaceChildren(
        ...items.map(({ id, label, icon: name }) => {
          const tool = el(
            'button',
            { type: 'button', id: `tool-${id}`, class: 'tool', 'aria-pressed': String(id === held) },
            icon(name),
            label,
          )
          tool.addEventListener('click', () => onPickTool(id))
          return tool
        }),
      )
      if (focused) document.getElementById(focused)?.focus()
    },
    setActions(items) {
      const hadFocus = list.contains(document.activeElement)
      actions.hidden = items.length === 0
      list.replaceChildren(
        ...items.map(({ label, onPress, suggested }) => {
          const move = button(label, { onPress })
          if (suggested) move.classList.add('suggested')
          return el('li', {}, move, suggested && el('small', {}, 'Next step'))
        }),
      )
      // Doing a move changes the list. Keep the keyboard in it.
      if (hadFocus) list.querySelector('button')?.focus()
    },
  }
}

export interface SceneLayout {
  element: HTMLElement
  /** Holds the canvas and the HUD. */
  scene: HTMLElement
  /** Holds the words, the question or the step. */
  panel: HTMLElement
}

/** The scene above the panel on a phone, and beside it on a wide screen. Long text never floats over the scene. */
export function sceneLayout(scene: Child[], panel: Child[]): SceneLayout {
  const sceneBox = el('div', { class: 'scene-box' }, ...scene)
  const panelBox = el('div', { class: 'scene-panel' }, ...panel)
  return {
    element: el('div', { class: 'scene-layout' }, sceneBox, panelBox),
    scene: sceneBox,
    panel: panelBox,
  }
}
