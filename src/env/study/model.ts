import type { Control, Thing } from '../interaction/world'

// A study model is the thing a course teaches, standing in its room: built from named parts, shown complete,
// transparent or cut open, and able to run through a process one step at a time. This file is data and rules
// only, with no three.js and no DOM, so the 2D mode and the tests use it as it is. See
// docs/environments/study-models.md.

export const VIEWS = ['complete', 'transparent', 'cutaway'] as const
export type View = (typeof VIEWS)[number]

export interface Source {
  title: string
  url: string
  /** The words of the source that support the claim. */
  quote: string
}

export interface Part {
  id: string
  name: string
  /** What a person would see and what it does. It is all that a learner without the picture gets. */
  about: string
  /**
   * Shell parts are what the transparent and cutaway views open up. Inside parts are what they show. Outside
   * parts, such as a pipe, stand beside the shell and look the same in every view.
   */
  layer: 'shell' | 'inside' | 'outside'
  /** Parts that do one job together, such as "opens the valves". */
  group?: string
}

export interface Step {
  id: string
  name: string
  /** One or two sentences, shown in the page and read aloud. */
  body: string
  /** The parts that this step is about. The others step back while it shows. */
  parts: string[]
  /** Where the process stands at this step, from 0 to 1 through one full cycle. */
  at: number
}

export interface Setting {
  property: string
  name: string
  min: number
  max: number
  step: number
  value: number
  unit?: string
}

export interface StudyModel {
  id: string
  name: string
  summary: string
  parts: Part[]
  groups?: { id: string; name: string }[]
  steps: Step[]
  settings?: Setting[]
  /** Where the model differs from the real thing. Said openly, so nobody learns the simplification as a fact. */
  simplifies: string[]
  sources: Source[]
}

/** The problems of a model file, in words. Empty when it can be shown. */
export function problems(model: StudyModel): string[] {
  const found: string[] = []
  const ids = new Set<string>()
  for (const part of model.parts) {
    if (ids.has(part.id)) found.push(`Part "${part.id}" is listed twice`)
    ids.add(part.id)
    if (!part.about.trim()) found.push(`Part "${part.id}" has no description`)
  }
  if (!model.parts.some((part) => part.layer === 'shell'))
    found.push('No part is a shell, so there is nothing to see through or cut open')
  if (!model.parts.some((part) => part.layer === 'inside')) found.push('No part is inside the shell')
  const groups = new Set(model.groups?.map((group) => group.id))
  for (const part of model.parts)
    if (part.group && !groups.has(part.group))
      found.push(`Part "${part.id}" names the group "${part.group}", which is not listed`)
  for (const step of model.steps) {
    for (const id of step.parts)
      if (!ids.has(id)) found.push(`Step "${step.id}" names the part "${id}", which is not in the model`)
    if (step.at < 0 || step.at > 1) found.push(`Step "${step.id}" is not between 0 and 1`)
  }
  if (!model.sources.length) found.push('No source')
  for (const source of model.sources)
    if (!source.quote.trim()) found.push(`The source "${source.title}" has no quote`)
  return found
}

const VIEW_LABEL: Record<View, string> = {
  complete: 'complete',
  transparent: 'transparent',
  cutaway: 'cut open',
}

/**
 * The settings of a study model as controls of its thing. They are ordinary controls, so the 3D view, the
 * action list, the 2D mode and lab checks all use them without knowing what a study model is.
 */
export function controls(model: StudyModel): Control[] {
  const list: Control[] = [
    {
      type: 'choice',
      property: 'view',
      name: 'view',
      options: VIEWS.map((value) => ({ value, label: VIEW_LABEL[value] })),
      value: 'complete',
    },
  ]
  if (model.steps.length) {
    list.push(
      {
        type: 'number',
        property: 'step',
        name: 'step',
        min: 0,
        max: model.steps.length,
        step: 1,
        value: 0,
        show: (value) => (value ? `${value}, ${model.steps[value - 1]!.name}` : 'none'),
      },
      { type: 'switch', property: 'running', name: `${model.name} running`, on: false },
    )
  }
  for (const setting of model.settings ?? []) list.push({ type: 'number', ...setting })
  return list
}

/** The model and its parts as things of a room, at one station. Each part can be inspected and found. */
export function things(model: StudyModel, id: string, station: string): Thing[] {
  return [
    {
      id,
      name: model.name,
      station,
      equipment: 'study-model',
      about: `${model.summary} ${said(model, 'complete')}`,
      controls: controls(model),
    },
    ...model.parts.map((part): Thing => ({
      id: `${id}-${part.id}`,
      name: part.name,
      station,
      equipment: 'study-model-part',
      about: part.about,
    })),
  ]
}

/** What a person sees in a view, for the message after a change and for screen readers. */
export function said(model: StudyModel, view: View): string {
  const of = (layer: Part['layer']) => model.parts.filter((part) => part.layer === layer)
  const shell = list(of('shell').map((part) => part.name.toLowerCase()))
  // A long list is hard to listen to. The parts are in the list of things, one by one.
  const inside = of('inside')
  const some = list(inside.slice(0, 4).map((part) => part.name.toLowerCase()))
  const outside = list([...of('shell'), ...of('outside')].map((part) => part.name.toLowerCase()))
  const seen =
    inside.length > 4
      ? `${inside.length} parts are inside, among them the ${some}`
      : `Inside you see the ${some}`
  if (view === 'complete') return `It is closed. From outside you see the ${outside}.`
  if (view === 'transparent')
    return `The ${shell} ${of('shell').length > 1 ? 'are' : 'is'} clear like glass. ${seen}.`
  return `One half of the ${shell} is cut away. ${seen}.`
}

function list(names: string[]): string {
  return names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

/** How the shell is drawn. `cut` runs from 0, whole, to 1, cut open at the model's cut plane. */
export interface Shell {
  opacity: number
  cut: number
}

export const SHELL: Record<View, Shell> = {
  complete: { opacity: 1, cut: 0 },
  transparent: { opacity: 0.14, cut: 0 },
  cutaway: { opacity: 1, cut: 1 },
}

/** Seconds for a change of view. The art direction allows moves of under a second. */
export const CHANGE_SECONDS = 0.8

/** Moves the shell toward a view. With less motion it is there at once. */
export function toward(shell: Shell, view: View, delta: number, still: boolean): Shell {
  const goal = SHELL[view]
  if (still) return { ...goal }
  const move = (now: number, to: number, range: number) => {
    const step = (delta / CHANGE_SECONDS) * range
    return Math.abs(to - now) <= step ? to : now + Math.sign(to - now) * step
  }
  return {
    opacity: move(shell.opacity, goal.opacity, 1 - SHELL.transparent.opacity),
    cut: move(shell.cut, goal.cut, 1),
  }
}

export interface Look {
  /** From 0 to 1. Below 1 the part must not hide what is behind it. */
  opacity: number
  /** How much of the cut is made, from 0 to 1. Always 0 for parts that are not shell. */
  cut: number
  /** The part has stepped back, because another one is picked or the step is not about it. */
  pale: boolean
}

const PALE = 0.14

/**
 * How one part is drawn. A picked part wins over a step. When a part is picked, every other part steps back,
 * and the picked one is solid even if it is a shell part in the transparent view. A step makes every other
 * part that is not shell step back, because the shell is already open or clear in the view the learner chose.
 */
export function look(
  model: StudyModel,
  part: Part,
  shell: Shell,
  { picked, step }: { picked?: string; step?: number } = {},
): Look {
  const own = part.layer === 'shell' ? shell.opacity : 1
  const cut = part.layer === 'shell' ? shell.cut : 0
  if (picked)
    return picked === part.id
      ? { opacity: 1, cut, pale: false }
      : { opacity: Math.min(own, PALE), cut, pale: true }
  const pale = Boolean(step) && part.layer !== 'shell' && !model.steps[step! - 1]!.parts.includes(part.id)
  return { opacity: pale ? PALE : own, cut, pale }
}

/**
 * Where the process stands, from 0 to 1 through one cycle. A chosen step holds it still at that step. Running
 * moves it on by `speed` cycles a second.
 */
export function advance(
  model: StudyModel,
  phase: number,
  { step, running, speed, delta }: { step: number; running: boolean; speed: number; delta: number },
): number {
  if (running) return (phase + speed * delta) % 1
  return step ? model.steps[step - 1]!.at : phase
}
