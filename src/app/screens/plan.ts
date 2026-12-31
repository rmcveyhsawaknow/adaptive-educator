import { makePlan } from '../../engine/learn.ts'
import { dayOf } from '../../engine/mastery.ts'
import type { PlanOptions } from '../../engine/plan.ts'
import type { PlanItem, PlanOption, PlanRecord } from '../../engine/records.ts'
import { button, choices, el, icon, kindTag, note, openDialog, toast, type PlanKind } from '../../ui'
import { hrefTo, type Route } from '../router.ts'
import type { AppContext, Learner, Screen, ShowScreen } from '../screen.ts'
import { changesSince } from './dashboard/facts.ts'
import { bandOf, greeting, ICONS, loadDashboard, withoutLearner, type Dashboard } from './dashboard/load.ts'

const TAGS: Record<PlanItem['kind'], PlanKind | undefined> = {
  baseline: 'core',
  stretch: 'stretch',
  exploration: 'try',
  check: undefined,
}
const TIMES = [10, 25, 45]
const WEEK = 7 * 86_400_000

/** The plan each learner saw last in this visit, to say what changed since. */
const seen = new Map<string, PlanRecord>()

/** Today: a few activities, each with a reason, and one button that starts the next (docs/design/flows.md, 6). */
export const plan: ShowScreen = async (context) => {
  const { learner } = context
  if (!learner)
    return withoutLearner(
      'Today',
      'today',
      'Your plan for the day will be here. First tell us a little about you.',
    )
  const data = await loadDashboard(context, learner)
  const { planner, state, save } = data
  const now = Date.now()
  const saved = state.records.plan
  if (!saved) return beforePlan(context, learner, data)
  let today = saved
  // An update or a progress file from another device can bring a plan for activities that are not here, and an
  // empty plan may be one from before there were courses.
  const isHere = ({ course, activity }: PlanOption) => data.activities.has(`${course}.${activity}`)
  const usable = saved.items.every(
    ({ done, type, course, activity, offer = [] }) =>
      done || type === 'placement' || (data.activities.has(`${course}.${activity}`) && offer.every(isHere)),
  )
  if (saved.day !== dayOf(now) || !usable || !saved.items.length) {
    let changes
    try {
      changes = makePlan(planner, state, now)
    } catch (error) {
      console.error('The saved plan cannot be used.', error)
      return brokenPlan(context, data)
    }
    today = changes.records.plan
    if (today.items.length || saved.items.length || saved.day !== today.day) await save(changes)
  }
  return todayScreen(context, learner, data, today)
}

/** Labs below the plan. They arrive a moment later, and the plan is there without them. */
function labsToTry(
  context: AppContext,
  learner: Learner,
  data: Dashboard,
  planned: readonly PlanItem[] = [],
) {
  const element = el('div', { class: 'lab-more' })
  const status = el('p', { role: 'status', class: 'only-read' })
  let words = ''
  import('./labs/suggest.ts')
    .then(({ forToday }) => forToday(context, learner, data, planned))
    .then((found) => {
      element.replaceChildren(...found.content)
      words = found.words
      if (found.content.length) status.textContent = 'There are labs to try at the end of this page.'
    })
    .catch((error: unknown) =>
      console.error('The suggested labs did not load, so Today shows the plan only.', error),
    )
  return { content: [status, element], words: () => words }
}

/** Saves a new plan and shows it. What the learner asked for is not reported as a change. */
function planner({ go }: AppContext, { profile }: Learner, { planner, state, save }: Dashboard) {
  const show = async (plan: PlanRecord) => {
    try {
      await save({ records: { plan } })
    } catch (error) {
      console.error(error)
      toast('The plan could not be saved. Try again.')
      return
    }
    seen.set(profile.id, plan)
    go({ name: 'plan' })
  }
  return {
    make: (options?: PlanOptions) => show(makePlan(planner, state, Date.now(), options).records.plan),
    restore: (plan: PlanRecord) => show(planner.restore(state, plan)),
  }
}

async function beforePlan(context: AppContext, learner: Learner, data: Dashboard): Promise<Screen> {
  const { make } = planner(context, learner, data)
  const young = bandOf(learner) === 'k-2'
  const labs = labsToTry(context, learner, data)
  const hello = await greeting(learner, () =>
    young ? `Press Go to start. ${labs.words()}` : 'Let us build your plan.',
  )
  return {
    title: 'Today',
    content: [
      hello.element,
      el('h2', {}, young ? 'Ready?' : 'Let us build your plan'),
      !young &&
        el(
          'p',
          {},
          'A short check finds your best place to start. Or start at your grade. Either way, your plan changes with every activity you do.',
        ),
      el(
        'a',
        { class: 'button main', href: hrefTo({ name: 'placement' }) },
        young ? 'Go' : 'Find my start',
      ),
      button(young ? 'Skip the questions' : 'Make my plan', { onPress: () => void make() }),
      el('a', { class: 'button plain', href: hrefTo({ name: 'course' }) }, 'Look around first'),
      ...labs.content,
    ],
    tab: 'today',
    destroy: hello.release,
  }
}

function brokenPlan({ go }: AppContext, { planner, state, save }: Dashboard): Screen {
  const { plan: _broken, ...records } = state.records
  return {
    title: 'Today',
    content: [
      note('info', 'We could not open your plan. Your progress is safe.'),
      button('Build a new plan', {
        kind: 'main',
        onPress: () =>
          void save(makePlan(planner, { ...state, records }, Date.now()))
            .then(() => go({ name: 'plan' }))
            .catch((error: unknown) => {
              console.error(error)
              toast('The plan could not be saved. Try again.')
            }),
      }),
      el('a', { class: 'button plain', href: hrefTo({ name: 'course' }) }, 'Choose a course myself'),
    ],
    tab: 'today',
  }
}

async function todayScreen(
  context: AppContext,
  learner: Learner,
  data: Dashboard,
  plan: PlanRecord,
): Promise<Screen> {
  const { go, record } = context
  const { activities, subjects, state } = data
  const { make, restore } = planner(context, learner, data)
  const band = bandOf(learner)
  const young = band === 'k-2'
  const older = !young && band !== '3-5'

  const activityOf = ({ course, activity }: Pick<PlanItem, 'course' | 'activity'>) =>
    activities.get(`${course}.${activity}`)
  const titleOf = (item: Pick<PlanItem, 'course' | 'activity' | 'subject' | 'type'>) =>
    item.type === 'placement'
      ? `Find your start in ${subjects.get(item.subject) ?? item.subject}`
      : (activityOf(item)?.title ?? 'An activity')
  const routeOf = ({
    type,
    course,
    activity,
    subject,
  }: Pick<PlanItem, 'type' | 'course' | 'activity' | 'subject'>): Route =>
    type === 'placement' || !course
      ? { name: 'placement', id: subject }
      : { name: type, course, id: activity }

  const items = plan.items.filter(({ day }) => day === plan.day)
  const later = plan.items.filter(({ day }) => day > plan.day)
  const open = items.filter(({ done }) => !done)
  const next = open[0]

  const before = seen.get(learner.profile.id)
  const added = changesSince(before, plan)
  seen.set(learner.profile.id, plan)

  /** Picking from the offer is a free choice, which tells the engine what the learner likes. */
  const pick = (item: PlanItem) => {
    const offer = item.offer ?? []
    const choose = (option: PlanOption) => {
      record({
        verb: 'chose',
        among: 'course',
        object: option.course,
        offered: offer.map(({ course }) => course),
      })
      go(routeOf(option))
    }
    openDialog({
      title: 'Pick something new',
      actions: [
        ...offer.map((option) => ({
          label: `${titleOf(option)} (${subjects.get(option.subject) ?? option.subject}, ${option.minutes} min)`,
          onPress: () => choose(option),
        })),
        { label: 'Close', kind: 'quiet' as const },
      ],
    })
  }

  const row = (item: PlanItem) => {
    const tag = older ? TAGS[item.kind] : undefined
    return el(
      'li',
      { class: `card plan-item${item.done ? ' done' : ''}` },
      icon(item.done ? 'check' : ICONS[item.type]),
      el(
        'div',
        {},
        tag && kindTag(tag),
        el('a', { href: hrefTo(routeOf(item)) }, titleOf(item)),
        el('small', {}, item.done ? 'Done' : `${item.minutes} min`),
        !item.done && el('span', {}, item.reason),
        !item.done &&
          !young &&
          el(
            'div',
            { class: 'plan-choices' },
            (item.offer?.length ?? 0) > 1 &&
              button('Pick another', { kind: 'quiet', onPress: () => pick(item) }),
            older &&
              Object.assign(
                button('Swap', { kind: 'quiet', onPress: () => void make({ swap: [item.id] }) }),
                {
                  ariaLabel: `Swap ${titleOf(item)}`,
                },
              ),
          ),
      ),
    )
  }

  const start =
    next &&
    el('a', { class: 'button main', href: hrefTo(routeOf(next)) }, young ? 'Go' : `Start: ${titleOf(next)}`)
  // Older learners see the rest of the week on this page too.
  const labs = labsToTry(context, learner, data, older ? plan.items : items)
  const hello = await greeting(learner, () => {
    const words = open.length
      ? open.map((item) => `${titleOf(item)}. ${item.reason}`).join(' ')
      : items.length
        ? 'You did it all.'
        : 'There is nothing to do yet.'
    return young ? `${words} ${labs.words()}` : words
  })
  const base = { title: 'Today', tab: 'today', destroy: hello.release } as const

  if (!items.length)
    return {
      ...base,
      content: [
        hello.element,
        el('h2', {}, 'Nothing to plan yet'),
        el('p', {}, 'There is no activity that fits today. More courses are being written.'),
        el('a', { class: 'button main', href: hrefTo({ name: 'course' }) }, 'Look at the courses'),
        ...labs.content,
      ],
    }

  if (!next)
    return {
      ...base,
      content: [
        hello.element,
        el('h2', {}, young ? 'You did it!' : 'That is today’s plan done'),
        el('ul', { class: 'plan-list' }, ...items.map(row)),
        el(
          'p',
          {},
          young
            ? 'All done. Time to rest.'
            : 'This is a good place to stop. New work is planned for tomorrow.',
        ),
        el('a', { class: 'button main', href: hrefTo({ name: 'home' }) }, 'Stop here'),
        button('One more', { onPress: () => void make({ more: true }) }),
        ...labs.content,
      ],
    }

  const finished = Object.values(state.records.finished ?? {}).filter(
    (time) => time > Date.now() - WEEK,
  ).length
  const left = open.reduce((sum, { minutes }) => sum + minutes, 0)
  return {
    ...base,
    content: [
      hello.element,
      before &&
        added.length > 0 &&
        note(
          'info',
          el(
            'p',
            {},
            `Your plan changed. New today: ${added.map(titleOf).join(', ')}. ${added[0]!.reason}`,
          ),
          button('Put it back', { onPress: () => void restore(before) }),
        ),
      band === 'adult' &&
        choices(
          'How long do you have?',
          TIMES.map((minutes) => ({ value: `${minutes}`, label: `${minutes} min` })),
          {
            columns: 3,
            chosen: [`${plan.minutes}`],
            onChange: ([minutes]) => void make({ minutes: Number(minutes) }),
          },
        ),
      young
        ? el(
            'div',
            { class: 'card first-item' },
            icon(ICONS[next.type]),
            el('h2', {}, titleOf(next)),
            el('p', {}, next.reason),
          )
        : el(
            'p',
            {},
            `About ${left} minutes left.${older && finished ? ` ${finished} ${finished === 1 ? 'activity' : 'activities'} finished this week.` : ''}`,
          ),
      young && start,
      el('ul', { class: 'plan-list' }, ...items.filter((item) => !young || item !== next).map(row)),
      older &&
        later.length > 0 &&
        el(
          'details',
          {},
          el('summary', {}, 'Later this week'),
          el('p', {}, 'This is a guess. It changes as you learn.'),
          el('ul', {}, ...later.map((item) => el('li', {}, el('b', {}, titleOf(item)), ` ${item.reason}`))),
        ),
      !young && el('div', { class: 'next-step' }, start),
      ...labs.content,
    ],
  }
}
