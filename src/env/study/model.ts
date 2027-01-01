import type { ModelPart, StudyModel } from '../../schema/content'
import { midSentence } from '../equipment/names.ts'
import type { Control, Thing } from '../interaction/world'

// A study model is the thing a course teaches, standing in its room: built from named parts, shown complete,
// transparent or cut open, and able to run through a process one step at a time. The data is a file in
// content/models/. This file is its rules only, with no three.js and no DOM, so the 2D mode and the tests use it as it is. See
// docs/environments/study-models.md.

/** The equipment id of a model in a lab. */
export const STUDY_MODEL = 'study-model'

/** The views that every model has. A model with layers adds one for each, by the id of the layer. */
export const VIEWS = ['complete', 'transparent', 'cutaway'] as const

const VIEW_LABEL = ['complete', 'transparent', 'cut open']

/** The views of a model, in the order they are offered. */
export const viewsOf = ({
  layers = [],
}: Pick<StudyModel, 'layers'>): { value: string; label: string }[] => [
  ...VIEWS.map((value, i) => ({ value, label: VIEW_LABEL[i]! })),
  ...layers.map(({ id, name }) => ({ value: id, label: name })),
]

/**
 * The model as an activity shows it. With `stepNames` false its steps have no names, because a name would give an
 * answer away, such as the time that a clock shows. Their texts stay, for learners who cannot see the model.
 */
export const shownAs = (model: StudyModel, { stepNames }: { stepNames?: false }): StudyModel =>
  stepNames === false && model.steps
    ? { ...model, steps: model.steps.map((step) => ({ ...step, name: '' })) }
    : model

/** A step by its number and, unless the activity keeps it to itself, its name. */
export const stepLabel = ({ steps }: StudyModel, step: number): string => {
  const { name } = steps![step - 1]!
  return name ? `${step}, ${name}` : `${step}`
}

/** The same in a picture. A number alone beside a clock would look like a time. */
export const stepCaption = ({ steps }: StudyModel, step: number): string => {
  const { name } = steps![step - 1]!
  return name ? `${step}. ${name}` : `Step ${step}`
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
      options: viewsOf(model),
      value: 'complete',
    },
  ]
  if (model.steps) {
    list.push(
      {
        type: 'number',
        property: 'step',
        name: 'step',
        min: 0,
        max: model.steps.length,
        step: 1,
        value: 0,
        show: (value) => (value ? stepLabel(model, value) : 'none'),
      },
      { type: 'switch', property: 'running', name: `motion of the ${nounOf(model.name)}`, on: false },
    )
  }
  for (const setting of model.settings ?? []) list.push({ type: 'number', ...setting })
  return list
}

/** "The Sun" reads as "Sun", because the app says "the" in front of every thing. Nothing else changes in it. */
const nounOf = (name: string) => (/^The /.test(name) ? name.slice('The '.length) : midSentence(name))

/** The model and its parts as things of a room, at one station. Each part can be inspected and found. */
export function things(model: StudyModel, id: string, station: string, name = model.name): Thing[] {
  return [
    {
      id,
      name: nounOf(name),
      label: name,
      station,
      equipment: STUDY_MODEL,
      material: id,
      about: model.summary,
      controls: controls(model),
    },
    ...model.parts.map((part): Thing => ({
      id: `${id}-${part.id}`,
      name: nounOf(part.name),
      station,
      equipment: 'study-model-part',
      about: part.about,
    })),
  ]
}

/** The parts that are taken off in a view, by id. */
export function hiddenIn({ layers = [] }: StudyModel, view: string): string[] {
  return layers.slice(0, layers.findIndex(({ id }) => id === view) + 1).flatMap(({ hides }) => hides)
}

/** What a person sees in a view, for the message after a change and for screen readers. */
export function said(model: StudyModel, view: string): string {
  const names = (parts: readonly ModelPart[]) => list(parts.map((part) => part.name.toLowerCase()))
  const of = (layer: ModelPart['layer']) => model.parts.filter((part) => part.layer === layer)
  const gone = hiddenIn(model, view)
  if (gone.length) {
    const [off, left] = [true, false].map((hidden) =>
      model.parts.filter(({ id }) => gone.includes(id) === hidden),
    )
    return `The ${names(off!)} ${off!.length > 1 ? 'are' : 'is'} taken off. You see the ${names(left!.slice(0, 6))}.`
  }
  if (view === 'complete')
    return `It is closed. From outside you see the ${names([...of('shell'), ...of('outside')])}.`
  const shell = names(of('shell'))
  // A long list is hard to listen to. The parts are in the list of things, one by one.
  const inside = of('inside')
  const some = names(inside.slice(0, 4))
  const seen =
    inside.length > 4
      ? `${inside.length} parts are inside, among them the ${some}`
      : `Inside you see the ${some}`
  if (view === 'transparent')
    return `The ${shell} ${of('shell').length > 1 ? 'are' : 'is'} clear like glass. ${seen}.`
  // Most models say of what, such as "the front half of the wood and the skin". Only a bare "the front" needs it.
  const { removes } = model.cut
  const what = /^the (front|\w+ (half|side))$/.test(removes) ? `${removes} of the ${shell}` : removes
  return `Cut away: ${what}. ${seen}.`
}

function list(names: string[]): string {
  return names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

/** How the model is opened. */
export interface Shell {
  opacity: number
  /** From 0, whole, to 1, cut open at the model's cut plane. */
  cut: number
  /** How many layers are off. Between two whole numbers one is fading. */
  off: number
}

/** What a view opens. */
export function shellOf(model: StudyModel, view: string): Shell {
  return {
    opacity: view === 'transparent' ? GLASS : 1,
    cut: view === 'cutaway' ? 1 : 0,
    off: (model.layers?.findIndex(({ id }) => id === view) ?? -1) + 1,
  }
}

/** How much of a clear or pale part is left. */
const GLASS = 0.14

/** Seconds for a change of view. The art direction allows moves of under a second. */
export const CHANGE_SECONDS = 0.8

/** Moves the shell toward a view. With less motion it is there at once. */
export function toward(shell: Shell, goal: Shell, delta: number, still: boolean): Shell {
  if (still) return { ...goal }
  const move = (now: number, to: number, range: number) => {
    const step = (delta / CHANGE_SECONDS) * range
    return Math.abs(to - now) <= step ? to : now + Math.sign(to - now) * step
  }
  return {
    opacity: move(shell.opacity, goal.opacity, 1 - GLASS),
    cut: move(shell.cut, goal.cut, 1),
    off: move(shell.off, goal.off, Math.max(1, Math.abs(goal.off - shell.off))),
  }
}

export interface Look {
  /** From 0 to 1. Below 1 the part must not hide what is behind it. At 0 it is not there. */
  opacity: number
  /** How much of the cut is made, from 0 to 1. Always 0 for parts that the cut leaves whole. */
  cut: number
  /** The part has stepped back, because another one is picked or the step is not about it. */
  pale: boolean
}

/**
 * How one part is drawn. A picked part wins over a step. When a part is picked, every other part steps back,
 * and the picked one is solid even if it is a shell part in the transparent view. A step makes every other
 * part that is not shell step back, because the shell is already open or clear in the view the learner chose.
 */
export function look(
  model: StudyModel,
  part: ModelPart,
  shell: Shell,
  { picked, step }: { picked?: string; step?: number } = {},
): Look {
  const layer = model.layers?.findIndex(({ hides }) => hides.includes(part.id)) ?? -1
  const there = layer < 0 ? 1 : 1 - Math.min(1, Math.max(0, shell.off - layer))
  const own = there * (part.layer === 'shell' ? shell.opacity : 1)
  const cut = part.layer === 'shell' || part.cut ? shell.cut : 0
  if (picked)
    return picked === part.id
      ? { opacity: there, cut, pale: false }
      : { opacity: Math.min(own, GLASS), cut, pale: true }
  const pale = Boolean(step) && part.layer !== 'shell' && !model.steps![step! - 1]!.parts.includes(part.id)
  return { opacity: pale ? Math.min(own, GLASS) : own, cut, pale }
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
  return step ? model.steps![step - 1]!.at : phase
}

/** Cycles a second when the settings stand at `values`. */
export function speed({ speed, settings = [] }: StudyModel, values: (property: string) => number): number {
  if (!speed) return 0
  const setting = settings.find(({ property }) => property === speed.setting)
  if (!setting) return speed.from
  const share = (values(setting.property) - setting.min) / (setting.max - setting.min)
  return speed.from + share * (speed.to - speed.from)
}
