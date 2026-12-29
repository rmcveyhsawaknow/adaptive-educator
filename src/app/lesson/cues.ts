import type { LessonStep } from '../../schema/content.ts'

export type Cue = Pick<Extract<LessonStep, { type: 'scene' }>, 'cue' | 'target' | 'view' | 'step'>

/**
 * What to do in the room so that it fits the open step, whichever way the learner came there: forward, back, or
 * from a bookmark. Things that earlier steps showed or hid come first, then what this step points at.
 */
export function cuesAt(steps: readonly LessonStep[], position: number): Cue[] {
  const things = new Map<string, Cue>()
  let pointed: Cue | undefined
  /** The view stays from step to step until another one is asked for. A step of the process does not. */
  let shown = 'complete'
  steps.forEach((step, i) => {
    if (step.type !== 'scene') return
    const { cue, model, view, step: at } = step
    // The parts of a study model go by the name of the model in the room.
    const target = model === undefined || step.target === model ? step.target : `${model}-${step.target}`
    if (i <= position) shown = view ?? shown
    const how = i === position && model !== undefined ? { view: shown, step: at } : {}
    if (cue !== 'show' && cue !== 'hide') {
      if (i === position) pointed = { cue, target, ...how }
    } else if (i <= position) things.set(target, { cue, target, ...how })
    // The learner went back to before it was hidden.
    else if (cue === 'hide' && !things.has(target)) things.set(target, { cue: 'show', target })
  })
  return [...things.values(), ...(pointed ? [pointed] : [])]
}
