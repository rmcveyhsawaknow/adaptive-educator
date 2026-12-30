import { offeredBeside, type LabStep } from '../../engine/labs.ts'
import type { LabCards } from '../../schema/content-index.ts'
import { el, note, type Child } from '../../ui'
import { hrefTo } from '../router.ts'
import type { AppContext, Learner, ShowScreen } from '../screen.ts'
import { createBrowser, createMemory, loadPlaces, type Row } from './browse/view.ts'
import { bandOf, greeting, loadDashboard } from './dashboard/load.ts'
import { labTries, resultsOf } from './dashboard/work.ts'
import { GRADE_BANDS } from './grade-bands.ts'
import { aboutOf, labCard } from './labs/card.ts'
import { guideOf, labRoute, stepList } from './labs/steps.ts'

const memory = createMemory()
/** Courses whose labs were picked since the app started. Going back to one is not a new choice. */
const picked = new Set<string>()

/** All labs: what to try, the way back to one that was hard, and the whole list (docs/design/flows.md, 16). */
export const labs: ShowScreen = async (context) => {
  const { content, learner, record } = context
  const [index, list, cards] = await Promise.all([
    content.index(),
    loadPlaces(content),
    content.labs().catch((error: unknown): LabCards => {
      console.warn('The words and pictures of the labs did not load, so there are titles only.', error)
      return {}
    }),
  ])
  let mine: Awaited<ReturnType<typeof forLearner>> | undefined
  let failed = false
  if (learner)
    try {
      mine = await forLearner(context, learner)
    } catch (error) {
      console.error('The suggestions did not load, so the page shows all labs only.', error)
      failed = true
    }
  const shown = memory(learner)
  const young = !!learner && bandOf(learner) === 'k-2'
  /** Picking a lab is a free choice, which tells the engine what the learner likes. */
  const chose = (course: string, among: readonly { id: string; subject: string }[]) => {
    const key = `${learner?.profile.id}.${course}`
    if (picked.has(key)) return
    picked.add(key)
    record({ verb: 'chose', among: 'course', object: course, offered: offeredBeside(course, among) })
  }
  const beside = () =>
    index.courses.filter(
      ({ gradeBand, activities }) =>
        (shown.grades === 'all' || gradeBand === shown.grades) &&
        activities.some(({ type }) => type === 'lab'),
    )

  const hello =
    learner && mine
      ? await greeting(learner, () =>
          mine.steps.length
            ? mine.steps.map((step) => `${mine.titleOf(step)}. ${step.reason}`).join(' ')
            : 'Pick a lab.',
        )
      : undefined
  return {
    title: 'Labs',
    content: [
      hello?.element,
      el(
        'p',
        {},
        young ? 'Pick a lab and try it.' : 'Jump into any lab. You do not need to do its course first.',
      ),
      failed && note('info', 'Your suggestions did not load. You can still open every lab.'),
      !learner &&
        el(
          'p',
          {},
          el('a', { href: hrefTo({ name: 'onboarding' }) }, 'Set up'),
          ', and we can suggest labs that fit you and keep your results.',
        ),
      ...(mine?.wayBack ?? []),
      ...(mine?.steps.length
        ? [
            el('h2', {}, young ? 'For you' : 'Labs for you'),
            el(
              'ul',
              { class: 'lab-cards' },
              ...mine.steps.map((step) =>
                labCard({
                  route: labRoute(step.course, step.activity),
                  title: mine.titleOf(step),
                  detail: `${step.minutes} min`,
                  reason: step.reason,
                  ...aboutOf(cards, content, step.course, step.activity),
                  onOpen: () =>
                    chose(
                      step.course,
                      mine.steps.map((step) => ({ id: step.course, subject: step.subject })),
                    ),
                }),
              ),
            ),
          ]
        : []),
      el('h2', {}, 'All labs'),
      ...createBrowser({
        index,
        list,
        noun: ['lab', 'labs'],
        rowsOf: ({ id: course, title, gradeBand, activities }) =>
          activities
            .filter(({ type }) => type === 'lab')
            .map((lab): Row => {
              const tried = mine?.tries.get(`${course}.${lab.id}`)
              return {
                route: labRoute(course, lab.id),
                icon: 'tool',
                title: lab.title,
                detail: `${lab.minutes} min. ${GRADE_BANDS[gradeBand]}. ${title}`,
                ...aboutOf(cards, content, course, lab.id),
                mark: tried && (tried.passed ? 'Done' : 'Try again'),
                onOpen: () => chose(course, beside()),
              }
            }),
        shown,
        cards: true,
        simple: young,
      }),
    ],
    tab: 'labs',
    destroy: hello?.release,
  }
}

async function forLearner(context: AppContext, learner: Learner) {
  const data = await loadDashboard(context, learner)
  const { activities, state } = data
  const tries = labTries(
    activities,
    state.records.finished,
    await resultsOf(context.store, learner.profile.id),
  )
  const guide = guideOf(data, state, tries)
  const titleOf = ({ course, activity }: Pick<LabStep, 'course' | 'activity'>) =>
    activities.get(`${course}.${activity}`)?.title ?? 'A lab'

  const [latest, ...others] = guide.unfinished()
  const wayBack: Child[] = []
  if (latest) {
    const [course = '', activity = ''] = latest.split('.')
    const { steps, done } = guide.wayBack(latest)
    const title = titleOf({ course, activity })
    wayBack.push(
      el('h2', {}, `Your way to “${title}”`),
      el(
        'p',
        {},
        done > 0 && `${done} ${done === 1 ? 'step' : 'steps'} done. `,
        steps.length
          ? 'This lab was not there yet. These steps help, and you can try it again at any time.'
          : 'You are ready to try it again.',
      ),
      stepList(steps, activities, { ordered: true }),
      el(
        'a',
        { class: `button ${steps.length ? 'plain' : 'main'}`, href: hrefTo(labRoute(course, activity)) },
        'Try the lab again',
      ),
      others.length > 0 &&
        el(
          'details',
          {},
          el('summary', {}, `${others.length} more to try again`),
          el(
            'ul',
            {},
            ...others.map((key) => {
              const [course = '', activity = ''] = key.split('.')
              return el(
                'li',
                {},
                el('a', { href: hrefTo(labRoute(course, activity)) }, titleOf({ course, activity })),
              )
            }),
          ),
        ),
    )
  }
  return { tries, activities, titleOf, wayBack, steps: guide.start() }
}
