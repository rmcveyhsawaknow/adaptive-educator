// Why a step of a practical task did not count, for the review at the end.
import type { Item } from '../../schema/content.ts'
import type { Response } from './score.ts'

type TaskItem = Extract<Item, { type: 'task' }>
type TaskAnswer = Extract<Response, { type: 'task' }>

/**
 * Markdown. The feedback of a step says what is wrong when it was not done well. It can be untrue for a step that was
 * done well after a danger, or before something was changed.
 */
export function reasonFor(
  item: Pick<TaskItem, 'stages' | 'hazards'>,
  stepId: string,
  answer: TaskAnswer | undefined,
): string | undefined {
  const step = item.stages.flatMap(({ steps }) => steps).find(({ id }) => id === stepId)
  if (!step || answer?.passed.includes(stepId)) return undefined
  if (answer?.unsafe?.includes(stepId)) {
    const hazard = item.hazards.find(({ id }) => id === answer.stoppedBy?.[stepId])
    return hazard
      ? `This does not count because of a danger: ${hazard.name}. ${hazard.teaching}`
      : 'This does not count, because something here was not safe.'
  }
  const { feedback, given = [], action } = step
  if (answer?.undone?.includes(stepId)) {
    const undone = 'This was right, but something you did later undid it.'
    // For a setting it says which value is right, and the last one was not.
    return action === 'set' && feedback ? `${undone} ${feedback}` : undone
  }
  return given[answer?.missing?.[stepId] ?? -1]?.feedback ?? feedback
}
