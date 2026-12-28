import type { Deed } from '../../env/interaction/world.ts'
import type { StudyRequest } from '../../env/study/world.ts'
import type { Exploration } from '../../engine/events.ts'

/** What a deed in the room looked at on the study model, or nothing when it was about something else. */
export function explored(
  { id, model }: Pick<StudyRequest, 'id' | 'model'>,
  { action, target, property, value }: Deed,
): Exploration | undefined {
  const saw = (what: Exploration['what'], object: string) => ({ model: model.id, what, object })
  const part = action === 'inspect' && model.parts.find((part) => target === `${id}-${part.id}`)
  if (part) return saw('part', part.id)
  if (target !== id || property === undefined) return undefined
  if (property === 'view') return saw('view', String(value))
  if (property === 'step') {
    const step = model.steps?.[Number(value) - 1]
    return step && saw('step', step.id)
  }
  // Stopping it is no more to look at.
  return value === false ? undefined : saw('setting', property)
}
