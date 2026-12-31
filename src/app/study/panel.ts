// The words about the study model in the room: its views and steps, the part that is picked, facts, what it leaves out
// and its sources with their quotes. Everything here acts through the world, like the 3D view and the list of actions.
import type { Exploration } from '../../engine/events.ts'
import type { World } from '../../env/interaction/world.ts'
import { groupColor } from '../../env/study/labels.ts'
import { stepLabel, viewsOf } from '../../env/study/model.ts'
import type { StudyRequest } from '../../env/study/world.ts'
import { button, choices, el, type Child } from '../../ui'
import { explored } from './explored.ts'
import './panel.css'

export interface StudyPanelOptions {
  study: StudyRequest
  world: World
  /** Called once for each view, step, part and setting that the learner looks at. */
  onExplore?: (what: Exploration) => void
  /** Makes a button that reads words aloud, when the device has a voice. */
  listen?: (
    words: () => string,
  ) => Promise<{ element: HTMLElement; stop(): void; release(): void } | undefined>
}

export interface StudyPanel {
  element: HTMLElement
  /** Shows how the model stands now. The world does not tell when a step of a lesson sets it. */
  update(): void
  /** The activity has ended, though its words stay until the next one opens. Nothing more is recorded. */
  end(): void
  destroy(): void
}

const capitalized = (text: string) => `${text[0]!.toUpperCase()}${text.slice(1)}`

export function createStudyPanel({ study, world, onExplore, listen }: StudyPanelOptions): StudyPanel {
  const { id, model } = study
  const { steps = [], groups = [], facts = [], sources } = model
  const { name, station } = world.thing(id)
  const stand = world.stations.find((place) => place.id === station)!

  const cited = (ids: readonly string[] = []): Child => {
    const titles = sources.filter((source) => ids.includes(source.id)).map(({ title }) => title)
    return titles.length > 0 && el('small', {}, `Source: ${titles.join('; ')}`)
  }

  const views = choices(
    'How to show it',
    viewsOf(model).map(({ value, label }) => ({ value, label: capitalized(label) })),
    {
      columns: 3,
      onChange([view]) {
        world.perform(`choose.view.${view}:${id}`)
        update() // when it was refused, the old view is chosen again
      },
    },
  )

  const at = () => Number(world.value(id, 'step') ?? 0)
  /** Goes round, because a process starts again after its last step. */
  const go = (by: number) => {
    const next = at() === 0 && by < 0 ? steps.length : ((at() - 1 + by + steps.length) % steps.length) + 1
    world.set(id, 'step', next)
  }
  const stepName = el('h4')
  const stepText = el('div', { class: 'study-words' })
  const motion = button('', { onPress: () => world.perform(`switch.running:${id}`) })
  const process =
    steps.length > 0 &&
    el(
      'div',
      { class: 'study-part' },
      stepName,
      stepText,
      el(
        'div',
        { class: 'study-buttons' },
        button('Step back', { onPress: () => go(-1) }),
        button('Next step', { onPress: () => go(1) }),
        motion,
      ),
    )

  const partName = el('h4')
  const partText = el('div', { class: 'study-words' })
  const picked = el(
    'div',
    { class: 'study-part' },
    partName,
    partText,
    el(
      'div',
      { class: 'study-buttons' },
      button('Show the whole again', {
        onPress() {
          world.perform(`inspect:${id}`)
          // The button is gone now.
          title.focus()
        },
      }),
    ),
  )

  const travel = button(`Go to the ${stand.name}`, {
    onPress() {
      world.perform(`travel:${station}`)
      title.focus()
    },
  })
  const controls = el('div', { class: 'study-controls' }, views, process, picked)

  const more = (title: string, ...items: Child[][]) =>
    items.length > 0 &&
    el('details', {}, el('summary', {}, title), el('ul', {}, ...items.map((item) => el('li', {}, ...item))))

  /** The colors of the dots beside the names of the parts in the picture. */
  const legend = groups.map(({ id, name }): Child[] => {
    const dot = el('span', { class: 'study-dot', 'aria-hidden': 'true' })
    dot.style.background = groupColor(model, id)!
    const members = model.parts.filter(({ group }) => group === id).map(({ name }) => name)
    return [dot, el('strong', {}, `${name}: `), members.join(', ')]
  })

  const title = el('h3', { tabindex: -1 }, `About the ${name}`)
  const head = el('div', { class: 'study-title' }, title)
  const element = el(
    'section',
    { class: 'study-panel', 'aria-label': `About the ${name}` },
    head,
    el('p', {}, model.summary),
    travel,
    controls,
    more('What the parts do together', ...legend),
    more('Good to know', ...facts.map(({ text, sources }) => [text, ' ', cited(sources)])),
    more('How it differs from the real thing', ...model.simplifies.map((text) => [text])),
    more(
      'Sources',
      ...sources.map(({ title, publisher, url, quotes }) => [
        el('a', { href: url, rel: 'noopener noreferrer', target: '_blank' }, title),
        `, ${publisher}`,
        ...quotes.map((quote) => el('blockquote', {}, quote)),
      ]),
    ),
  )

  const stepNow = () => steps[at() - 1]
  const partNow = () => model.parts.find((part) => part.id === world.value(id, 'part'))
  /** What the panel shows now, so that a change elsewhere in the room does not write the same words again. */
  let shown = ''

  const update = () => {
    const here = world.station === station
    // A step of a lesson can take the model away.
    const gone = world.isHidden(id)
    travel.hidden = here || gone
    controls.hidden = !here || gone
    const view = String(world.value(id, 'view'))
    for (const input of views.querySelectorAll('input')) input.checked = input.value === view
    const running = world.value(id, 'running') === true
    motion.textContent = running ? 'Stop the motion' : 'Show it in motion'
    const step = stepNow()
    const part = partNow()
    const now = [step?.id, part?.id].join('/')
    if (now === shown) return
    shown = now
    stepName.textContent = step
      ? [`Step ${at()} of ${steps.length}`, step.name].filter(Boolean).join(': ')
      : 'How it works'
    stepText.replaceChildren(
      ...nodes(
        el('p', {}, step ? step.body : `Go through it in ${steps.length} steps.`),
        cited(step?.sources),
      ),
    )
    picked.hidden = !part
    partName.textContent = part ? `You picked: ${part.name}` : ''
    const group = groups.find((group) => group.id === part?.group)
    partText.replaceChildren(
      ...nodes(
        part && el('p', {}, part.about),
        group && el('p', {}, `Its job: ${group.name}`),
        cited(part?.sources),
      ),
    )
  }

  const seen = new Set<string>()
  const stopListening = world.subscribe((outcome) => {
    update()
    if (!outcome?.done || world.isTidying) return
    const what = explored(study, outcome.deed)
    const key = what && `${what.what}/${what.object}`
    if (!what || seen.has(key!)) return
    seen.add(key!)
    onExplore?.(what)
  })

  let closed = false
  let voice: { stop(): void; release(): void } | undefined
  const words = () => {
    const step = stepNow()
    const part = partNow()
    return [
      `${capitalized(name)}. ${model.summary}`,
      step && `Step ${stepLabel(model, at())}. ${step.body}`,
      part && `${part.name}. ${part.about}`,
    ]
      .filter(Boolean)
      .join(' ')
  }
  listen?.(words)
    .then((made) => {
      if (!made || closed) return made?.release()
      voice = made
      head.prepend(made.element)
    })
    .catch(console.warn)

  // A held Enter key would press again and again. A picture that flips quickly could cause a seizure.
  element.addEventListener('keydown', (event) => {
    if (event.repeat && event.key === 'Enter') event.preventDefault()
  })

  const end = () => {
    closed = true
    element.inert = true
    stopListening()
    voice?.stop()
  }
  update()
  return {
    element,
    update,
    end,
    destroy() {
      end()
      voice?.release()
      element.remove()
    },
  }
}

const nodes = (...children: Child[]): Node[] =>
  children.filter((child): child is Node => child instanceof Node)
