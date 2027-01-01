import { describeBehavior } from '../../engine/behavior.ts'
import { replan } from '../../engine/learn.ts'
import { Mastery } from '../../engine/mastery.ts'
import { DIMENSIONS, type Dimension } from '../../engine/skill-graph.ts'
import { rankStrengths, STRENGTH_LABELS, type Strength } from '../../engine/strengths.ts'
import { button, card, el, icon, progress, strength, toast, type Child, type IconName } from '../../ui'
import { fieldsLink } from './fields/link.ts'
import { GROWN_UPS as FOR_GROWN_UPS } from './fields/load.ts'
import { NotFoundError } from '../content.ts'
import { hrefTo } from '../router.ts'
import type { AppContext, Learner, Screen, ShowScreen } from '../screen.ts'
import {
  basicsBySubject,
  estimateOf,
  habitsOf,
  rankingOf,
  sureOf,
  trendOf,
  type Ranking,
} from './dashboard/facts.ts'
import {
  bandOf,
  greeting,
  ICONS,
  loadDashboard,
  thingsDoneIn,
  withoutLearner,
  type Dashboard,
} from './dashboard/load.ts'

const PICTURES: Record<Dimension, IconName> = {
  verbal: 'book',
  quantitative: 'number',
  spatial: 'globe',
  mechanical: 'tool',
  scientific: 'flask',
  procedural: 'list',
  creative: 'paint',
  social: 'people',
}
/** How many finished things the youngest learners see. */
const THINGS = 6
const GROWN_UPS = 'grown-ups'
const REPORT = 'report'
const PORTFOLIO = 'portfolio'

const nameOf = (dimension: Dimension) => {
  const label = STRENGTH_LABELS[dimension]
  return label.charAt(0).toUpperCase() + label.slice(1)
}
const isDimension = (id: string): id is Dimension => (DIMENSIONS as readonly string[]).includes(id)

/**
 * What the learner is good at and how the app knows (docs/design/flows.md, 11). `#strengths=<strength>` explains
 * one, `#strengths=grown-ups` shows what younger learners are not shown. `#strengths=report` and
 * `#strengths=portfolio` can be printed.
 */
export const strengths: ShowScreen = async (context, route) => {
  const id = 'id' in route ? route.id : undefined
  if (id && ![GROWN_UPS, REPORT, PORTFOLIO].includes(id) && !isDimension(id)) throw new NotFoundError(id)
  const { learner } = context
  if (!learner)
    return withoutLearner(
      'Strengths',
      'strengths',
      'What you are good at will show here, and how we know. First tell us a little about you.',
    )
  if (id === REPORT) return (await import('./report.ts')).report(context, learner)
  if (id === PORTFOLIO) return (await import('./portfolio.ts')).portfolio(context, learner)
  const data = await loadDashboard(context, learner)
  const { graph, state } = data
  const mastery = new Mastery(graph, state)
  const ranked = rankStrengths(graph, mastery.all(), state.records.start?.grade)
  if (id && id !== GROWN_UPS)
    return explain(
      context,
      learner,
      data,
      ranked.find(({ dimension }) => dimension === id)!,
    )
  const ranking = rankingOf(ranked, state.records.dismissedStrengths)
  const band = bandOf(learner)
  if (band === 'k-2' && !id) return thingsDone(learner, data)
  if (band === '3-5' && !id) return growingIn(learner, data, ranking)
  return report(context, learner, data, ranking, mastery, !!id)
}

const empty = (text: string) => [
  el('h2', {}, 'Nothing to show yet'),
  el('p', {}, text),
  el('a', { class: 'button main', href: hrefTo({ name: 'plan' }) }, 'Go to Today'),
]
const forGrownUps = () =>
  el('a', { class: 'button quiet', href: hrefTo({ name: 'strengths', id: GROWN_UPS }) }, 'For grown-ups')

/** Kindergarten to grade 2: things they have done, without ranks or bars. */
async function thingsDone(learner: Learner, { state, activities }: Dashboard): Promise<Screen> {
  const done = thingsDoneIn(state.records)
    .sort(([, a], [, b]) => b - a)
    .flatMap(([key]) => activities.get(key) ?? [])
    .slice(0, THINGS)
  const words = done.length ? 'Look what you did!' : 'Do one thing. Then it shows up here.'
  const hello = await greeting(learner, () => [words, ...done.map(({ title }) => title)].join(' '))
  return {
    title: 'Me',
    content: [
      hello.element,
      ...(done.length
        ? [
            el('h2', {}, words),
            el(
              'ul',
              { class: 'done-things' },
              ...done.map(({ type, title }) => el('li', { class: 'card' }, icon(ICONS[type]), title)),
            ),
          ]
        : empty(words)),
      forGrownUps(),
    ],
    tab: 'strengths',
    destroy: hello.release,
  }
}

/** Grades 3 to 5: up to three areas, in words. */
async function growingIn(
  learner: Learner,
  { graph }: Dashboard,
  { strong, unsure }: Ranking,
): Promise<Screen> {
  const shown = [...strong, ...unsure].slice(0, 3)
  const line = ({ status }: Strength) =>
    status === 'strength' ? 'You do well here.' : 'This is new. Try some more to find out.'
  const hello = await greeting(
    learner,
    () =>
      shown.map((entry) => `${nameOf(entry.dimension)}. ${line(entry)}`).join(' ') ||
      'Nothing to show yet.',
  )
  return {
    title: 'Strengths',
    content: [
      hello.element,
      ...(shown.length
        ? [
            el('h2', {}, 'You are growing in'),
            el(
              'ul',
              { class: 'plan-list' },
              ...shown.map((entry) =>
                el(
                  'li',
                  { class: 'card plan-item' },
                  icon(PICTURES[entry.dimension]),
                  el(
                    'div',
                    {},
                    el('strong', {}, nameOf(entry.dimension)),
                    el('span', {}, line(entry)),
                    el('small', {}, `From: ${graph.get(entry.skills[0]!).name}`),
                  ),
                ),
              ),
            ),
          ]
        : empty('Do a few things of different kinds. Then we can tell you what you are good at.')),
      forGrownUps(),
    ],
    tab: 'strengths',
    destroy: hello.release,
  }
}

const bar = (title: string, entry: Strength, evidence: string) =>
  strength(title, estimateOf(entry), evidence, sureOf(entry))

/** Grade 6 and up, and the page for grown-ups. */
async function report(
  context: AppContext,
  learner: Learner,
  { planner, state, graph, subjects }: Dashboard,
  { strong, unsure, growing, dismissed }: Ranking,
  mastery: Mastery,
  grownUps: boolean,
): Promise<Screen> {
  const { store, go } = context
  const { profile } = learner
  const evidence = ({ skills }: Strength) => `From: ${skills.map((id) => graph.get(id).name).join('; ')}`
  const list = (title: string, text: string, entries: readonly Strength[], ranks = false) =>
    entries.length > 0 && [
      el('h2', {}, title),
      el('p', {}, text),
      el(
        'div',
        { class: 'strength-list' },
        ...entries.map((entry, i) =>
          el(
            'a',
            { class: 'card', href: hrefTo({ name: 'strengths', id: entry.dimension }) },
            bar(`${ranks ? `${i + 1}. ` : ''}${nameOf(entry.dimension)}`, entry, evidence(entry)),
          ),
        ),
      ),
    ]
  // A subject shows once it is part of this edition of the app.
  const basics = basicsBySubject(planner, mastery, state, Date.now()).filter(({ subject }) =>
    subjects.has(subject),
  )
  const untouched = basics.filter(({ checked }) => !checked).map(({ subject }) => subjects.get(subject)!)
  const habits = habitsOf(describeBehavior(state.records.behavior ?? {}))
  const any = strong.length + unsure.length + growing.length > 0
  const hello = await greeting(learner, () =>
    strong.length
      ? `You are strong in ${strong.map(({ dimension }) => STRENGTH_LABELS[dimension]).join(', ')}.`
      : 'We are not sure of your strengths yet.',
  )
  const putBack = (dimension: Dimension) =>
    button(`Show ${STRENGTH_LABELS[dimension]} again`, {
      onPress: () =>
        void saveDismissed(
          store,
          profile.id,
          planner,
          dismissed.filter((other) => other !== dimension),
        )
          .then(() => go(grownUps ? { name: 'strengths', id: GROWN_UPS } : { name: 'strengths' }))
          .catch(couldNotSave),
    })
  const content: (Child | false | Child[])[] = [
    hello.element,
    grownUps &&
      el('p', {}, 'This is how the app sees the work so far. It is a guess that changes, not a grade.'),
    basics.length > 0 && [
      el('h2', {}, grownUps ? 'The basics' : 'Your basics'),
      el(
        'p',
        {},
        `Skills everyone needs up to grade ${state.records.start?.grade || 'K'}.${basics.some(({ checked, assumed }) => checked && assumed) ? ' Easy ones for your grade count before you show them.' : ''}`,
      ),
      ...basics
        .filter(({ checked }) => checked)
        .map(({ subject, secure, needed }) =>
          progress(subjects.get(subject)!, secure / needed, { text: `${secure} of ${needed} skills` }),
        ),
      untouched.length > 0 && el('p', {}, `No work done yet in: ${untouched.join(', ')}.`),
    ],
    list(
      'What you are strong in',
      'Compared with your own average. A wider band means we are less sure.',
      strong,
      true,
    ),
    list('Not sure yet', 'This is not a low score. We need to see more.', unsure),
    list('Room to grow', 'Lower than your own average so far.', growing),
    !any &&
      empty('Do a few activities of different kinds. Then we can say something fair about your strengths.'),
    habits.length > 0 && [
      el('h2', {}, 'How you work'),
      el('ul', {}, ...habits.map((habit) => el('li', {}, habit))),
    ],
    dismissed.length > 0 && [el('h2', {}, 'You said these do not fit'), ...dismissed.map(putBack)],
    strong.length > 0 &&
      !grownUps &&
      card(
        el('h2', {}, 'Where this can lead'),
        el('p', {}, 'Trades, technical work and more study that use what you are good at.'),
        el('a', { class: 'button plain', href: hrefTo({ name: 'pathway' }) }, 'See paths'),
      ),
    el(
      'a',
      { class: 'button plain', href: hrefTo({ name: 'strengths', id: REPORT }) },
      'Make a progress report',
    ),
    el(
      'a',
      { class: 'button plain', href: hrefTo({ name: 'strengths', id: PORTFOLIO }) },
      'Show my work in a portfolio',
    ),
    grownUps &&
      el(
        'a',
        { class: 'button plain', href: hrefTo({ name: 'settings', id: 'states' }) },
        'How our courses fit your state',
      ),
    grownUps && (await fieldsLink(context, undefined, { name: 'fields', id: FOR_GROWN_UPS })),
    el('small', {}, 'This is only on this device.'),
  ]
  return {
    title: grownUps ? 'For grown-ups' : 'Strengths',
    content: content.flat(),
    tab: 'strengths',
    ...(grownUps && { back: { name: 'strengths' } }),
    destroy: hello.release,
  }
}

/** Saves which strengths do not fit, with a plan that no longer rests on them. */
const saveDismissed = (
  store: AppContext['store'],
  id: string,
  planner: Dashboard['planner'],
  dismissedStrengths: Dimension[],
) =>
  store.changeEngine(id, (state) => {
    const records = { ...state.records, dismissedStrengths }
    return { records: { dismissedStrengths, ...replan(planner, { ...state, records }, Date.now()) } }
  })

const couldNotSave = (error: unknown) => {
  console.error(error)
  toast('This could not be saved. Try again.')
}

/** One strength: where it comes from, and a way to disagree. */
function explain(
  { store, go }: AppContext,
  { profile }: Learner,
  { graph, state, planner }: Dashboard,
  entry: Strength,
): Screen {
  const { dimension, skills } = entry
  const dismissed = state.records.dismissedStrengths ?? []
  const save = (next: Dimension[]) => saveDismissed(store, profile.id, planner, next)
  const dismiss = async () => {
    try {
      await save([...dismissed.filter((other) => other !== dimension), dimension])
    } catch (error) {
      return couldNotSave(error)
    }
    go({ name: 'strengths' })
    toast(`We will not use ${STRENGTH_LABELS[dimension]} in your plan.`, {
      action: {
        label: 'Undo',
        onPress: () =>
          void save(dismissed)
            .then(() => go({ name: 'strengths' }))
            .catch(couldNotSave),
      },
    })
  }
  const trend = trendOf(state.records.strengthHistory ?? [], dimension)
  return {
    title: nameOf(dimension),
    content: skills.length
      ? [
          bar('Compared with your own average', entry, 'A wider band means we are less sure.'),
          trend && el('p', {}, trend),
          el('h2', {}, 'What this comes from'),
          el('ul', {}, ...skills.map((id) => el('li', {}, graph.get(id).name))),
          !dismissed.includes(dimension) &&
            button('This does not sound like me', { onPress: () => void dismiss() }),
        ]
      : empty('We have not seen enough of this yet.'),
    tab: 'strengths',
    back: { name: 'strengths' },
  }
}
