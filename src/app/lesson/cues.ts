import type { LessonStep } from '../../schema/content.ts'

export type Cue = Pick<Extract<LessonStep, { type: 'scene' }>, 'cue' | 'target'>

/**
 * What to do in the room so that it fits the open step, whichever way the learner came there: forward, back, or
 * from a bookmark. Things that earlier steps showed or hid come first, then what this step points at.
 */
export function cuesAt(steps: readonly LessonStep[], position: number): Cue[] {
  const things = new Map<string, Cue>()
  let pointed: Cue | undefined
  steps.forEach((step, i) => {
    if (step.type !== 'scene') return
    const { cue, target } = step
    if (cue !== 'show' && cue !== 'hide') {
      if (i === position) pointed = { cue, target }
    } else if (i <= position) things.set(target, { cue, target })
    // The learner went back to before it was hidden.
    else if (cue === 'hide' && !things.has(target)) things.set(target, { cue: 'show', target })
  })
  return [...things.values(), ...(pointed ? [pointed] : [])]
}
