// Suggested labs as cards, on the Labs page and on Today (docs/design/flows.md, 6 and 16).
import { LABS, offeredBeside, type LabStep } from '../../../engine/labs.ts'
import type { PlanItem } from '../../../engine/records.ts'
import type { LabCards } from '../../../schema/content-index.ts'
import { el } from '../../../ui'
import type { Content } from '../../content.ts'
import { hrefTo, type ActivityRoute } from '../../router.ts'
import type { AppContext, Learner } from '../../screen.ts'
import { bandOf, type Dashboard } from '../dashboard/load.ts'
import { labTries, resultsOf } from '../dashboard/work.ts'
import { aboutOf, labCard } from './card.ts'
import { guideOf, labRoute } from './steps.ts'

export const loadCards = (content: Content) =>
  content.labs().catch((error: unknown): LabCards => {
    console.warn('The words and pictures of the labs did not load, so there are titles only.', error)
    return {}
  })

/** Courses whose labs were picked since the app started. Going back to one is not a new choice. */
const picked = new Set<string>()

/** Picking a lab is a free choice, which tells the engine what the learner likes. */
export const chooser =
  ({ learner, record }: AppContext) =>
  (course: string, among: readonly { id: string; subject: string }[]) => {
    const key = `${learner?.profile.id}.${course}`
    if (picked.has(key)) return
    picked.add(key)
    record({ verb: 'chose', among: 'course', object: course, offered: offeredBeside(course, among) })
  }

interface SuggestionOptions {
  cards: LabCards
  titleOf: (step: LabStep) => string
  chose: ReturnType<typeof chooser>
  /** The page they stand on. */
  from?: NonNullable<ActivityRoute['from']>
}

export const suggestions = (
  { content }: AppContext,
  steps: readonly LabStep[],
  { cards, titleOf, chose, from }: SuggestionOptions,
) =>
  el(
    'ul',
    { class: 'lab-cards' },
    ...steps.map((step) =>
      labCard({
        route: labRoute(step.course, step.activity, from),
        title: titleOf(step),
        detail: `${step.minutes} min`,
        reason: step.reason,
        ...aboutOf(cards, content, step.course, step.activity),
        onOpen: () =>
          chose(
            step.course,
            steps.map(({ course, subject }) => ({ id: course, subject })),
          ),
      }),
    ),
  )

/** The labs below the plan of the day, without those that are in it. `words` are for the listen button. */
export async function forToday(
  context: AppContext,
  learner: Learner,
  data: Dashboard,
  planned: readonly PlanItem[],
): Promise<{ content: Element[]; words: string }> {
  const { activities, state } = data
  const [cards, results] = await Promise.all([
    loadCards(context.content),
    resultsOf(context.store, learner.profile.id),
  ])
  const young = bandOf(learner) === 'k-2'
  const guide = guideOf(data, state, labTries(activities, state.records.finished, results))
  const inPlan = new Set(planned.map(({ course, activity }) => `${course}.${activity}`))
  const count = young ? LABS.count : LABS.today
  const steps = guide
    .start(count + inPlan.size)
    .filter(({ course, activity }) => !inPlan.has(`${course}.${activity}`))
    .slice(0, count)
  if (!steps.length) return { content: [], words: '' }
  const titleOf = ({ course, activity }: LabStep) =>
    activities.get(`${course}.${activity}`)?.title ?? 'A lab'
  const title = young ? 'Labs for you' : 'Labs to try'
  return {
    content: [
      el('h2', {}, title),
      suggestions(context, steps, { cards, titleOf, chose: chooser(context), from: 'plan' }),
      el('a', { class: 'button plain', href: hrefTo({ name: 'labs' }) }, 'See all labs'),
    ],
    words: `${title}: ${steps.map(titleOf).join('. ')}.`,
  }
}
