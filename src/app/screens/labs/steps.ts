// Suggested labs, and the way back to one that did not go well, as the Labs page and the end of a lab show them.
import { LabGuide, type LabStep, type LabTries } from '../../../engine/labs.ts'
import type { EngineState } from '../../../engine/records.ts'
import { el, icon, type Child } from '../../../ui'
import type { Engine } from '../../engine.ts'
import { hrefTo, type ActivityRoute } from '../../router.ts'
import { ICONS, type Activity } from '../dashboard/load.ts'
import '../browse/browse.css'

export const guideOf = (
  { graph, catalog, planner }: Pick<Engine, 'graph' | 'catalog' | 'planner'>,
  state: EngineState,
  tries: LabTries,
) => new LabGuide(graph, catalog, planner, state, Date.now(), tries)

export const labRoute = (course: string, id: string): ActivityRoute => ({
  name: 'lab',
  course,
  id,
  from: 'labs',
})

const KINDS = { lesson: 'Lesson', lab: 'Lab', assessment: 'Assessment', placement: 'Check' }

/** `ordered` for steps that build on each other. */
export function stepList(
  steps: readonly LabStep[],
  activities: ReadonlyMap<string, Activity>,
  { ordered = false, onOpen }: { ordered?: boolean; onOpen?: (step: LabStep) => void } = {},
): Child {
  if (!steps.length) return undefined
  return el(
    ordered ? 'ol' : 'ul',
    { class: 'link-list lab-steps' },
    ...steps.map((step) => {
      const { course, activity, type, minutes, reason } = step
      const link = el(
        'a',
        {
          href: hrefTo({
            name: type === 'placement' ? 'lesson' : type,
            course,
            id: activity,
            from: 'labs',
          }),
        },
        icon(ICONS[type]),
        el(
          'span',
          {},
          el('b', {}, activities.get(`${course}.${activity}`)?.title ?? 'An activity'),
          el('small', {}, `${KINDS[type]}, ${minutes} min`),
          el('span', {}, reason),
        ),
      )
      if (onOpen) link.addEventListener('click', () => onOpen(step))
      return el('li', {}, link)
    }),
  )
}
