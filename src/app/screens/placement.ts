import { makePlan } from '../../engine/learn.ts'
import { offerBreak, createPlacementChooser, reportPlacement } from '../../engine/placement.ts'
import type { SkillNode } from '../../engine/skill-graph.ts'
import { button, choices, el, icon, note, type Child, type IconName } from '../../ui'
import { guessChance } from '../assessment/score.ts'
import { AssessmentSession } from '../assessment/session.ts'
import { createAssessmentView, type ResultScreen } from '../assessment/view.ts'
import { bookmarkSaver, readBookmark } from '../bookmark.ts'
import { NotFoundError } from '../content.ts'
import { Narrator } from '../narrator.ts'
import { placementAloud, placementOf } from '../placement.ts'
import { hrefTo } from '../router.ts'
import type { AppContext, Learner, Screen, ShowScreen } from '../screen.ts'
import { findSpeaker } from '../speech.ts'
import { bandOf, loadDashboard, withoutLearner, type Dashboard } from './dashboard/load.ts'

const SUBJECT_ICONS: Record<string, IconName> = {
  ela: 'book',
  math: 'number',
  science: 'flask',
  'social-studies': 'people',
  geography: 'globe',
  practical: 'tool',
}

/** Finds where a learner starts, one subject at a time (docs/design/flows.md, 5). */
export const placement: ShowScreen = async (context, route) => {
  const { learner } = context
  const title = 'Find your start'
  if (!learner)
    return withoutLearner(
      title,
      undefined,
      'A short check finds the best place to start. First tell us a little about you.',
    )
  const data = await loadDashboard(context, learner)
  const subject = 'id' in route ? route.id : undefined
  if (!subject) return subjectList(context, learner, data)
  if (!data.subjects.has(subject)) throw new NotFoundError(subject)
  return (await check(context, learner, data, subject)) ?? noCheck(context, data, subject)
}

/** Set by "Try again, read to me", for the next check only. */
let retryAloud = false

const gradeName = (grade: number) => (grade === 0 ? 'kindergarten' : `grade ${grade}`)

/** Leads to Today, which needs a plan. Without a check it starts at the grade. */
const toPlan = async ({ go }: AppContext, { planner, state, save }: Dashboard) => {
  try {
    if (!state.records.plan) await save(makePlan(planner, state, Date.now()))
  } catch (error) {
    // Today offers to make one.
    console.error(error)
  }
  go({ name: 'plan' })
}

async function subjectList(context: AppContext, learner: Learner, data: Dashboard): Promise<Screen> {
  const { store } = context
  const { state, catalog, subjects, planner } = data
  const { placement, plan, start } = state.records
  const bookmarks = await store.bookmarks(learner.profile.id)
  const results = placement?.results ?? {}
  const checks = catalog.subjects.flatMap(({ id, placement: check }) => {
    if (!check) return []
    const done = !!results[id]
    const begun = bookmarks.some(({ type, activity }) => type === 'placement' && activity === check.id)
    if (!done && !begun && !planner.offersCheck(state, id, Date.now())) return []
    return { id, title: subjects.get(id) ?? id, done, begun }
  })
  // One that was begun comes before one that was not, and the rest keep their order: reading first.
  const next = checks.find(({ begun }) => begun) ?? checks.find(({ done }) => !done)
  const young = bandOf(learner) === 'k-2'
  const narrator = new Narrator(await findSpeaker())
  const text = young
    ? 'Answer some questions. Then we know what to play and learn.'
    : 'A check takes about 10 minutes and covers one subject. Your plan fits you better right after. The other subjects can wait.'
  const listen = narrator.can() ? narrator.button(() => ({ words: text })) : undefined
  return {
    title: 'Find your start',
    content: [
      listen?.element,
      el('p', {}, text),
      next &&
        el(
          'a',
          { class: 'button main', href: hrefTo({ name: 'placement', id: next.id }) },
          young ? 'Go' : `${next.begun ? 'Carry on' : 'Start'}: ${next.title}`,
        ),
      el(
        'ul',
        { class: 'plan-list' },
        ...checks.map(({ id, title, done, begun }) =>
          el(
            'li',
            { class: `card plan-item${done && !begun ? ' done' : ''}` },
            icon(done && !begun ? 'check' : (SUBJECT_ICONS[id] ?? 'help')),
            el(
              'div',
              {},
              el('a', { href: hrefTo({ name: 'placement', id }) }, title),
              el(
                'small',
                {},
                begun
                  ? 'Started. Your answers are saved.'
                  : done
                    ? 'Done. You can take it again.'
                    : '10 min',
              ),
            ),
          ),
        ),
      ),
      el('small', {}, 'It is not a grade. No one else sees it.'),
      !plan &&
        button(start?.grade === undefined ? 'Skip this' : `Skip and start at ${gradeName(start.grade)}`, {
          kind: 'quiet',
          onPress: () => void toPlan(context, data),
        }),
    ],
    back: { name: plan ? 'plan' : 'home' },
    destroy() {
      narrator.stop()
      listen?.release()
    },
  }
}

function noCheck(context: AppContext, data: Dashboard, subject: string): Screen {
  const { grade } = data.state.records.start ?? {}
  const title = data.subjects.get(subject)!
  return {
    title: `${title} check`,
    content: [
      note(
        'info',
        `We do not have a check for ${title} yet. You will start with ${grade === undefined ? 'easy' : gradeName(grade)} lessons, and they will adjust to you.`,
      ),
      button('See my plan', { kind: 'main', onPress: () => void toPlan(context, data) }),
      el('a', { class: 'button', href: hrefTo({ name: 'placement' }) }, 'Check another subject'),
    ],
    back: { name: 'placement' },
  }
}

async function check(
  context: AppContext,
  learner: Learner,
  data: Dashboard,
  subject: string,
): Promise<Screen | undefined> {
  const { content, store, record, saved } = context
  const { graph, state, catalog, subjects } = data
  const title = subjects.get(subject)!
  const names = (await content.index()).placements.find((entry) => entry.subject === subject)?.banks
  const known = catalog.subjects.find(({ id }) => id === subject)
  if (!names || !known?.placement) return undefined
  const young = bandOf(learner) === 'k-2'
  const assessment = placementOf(
    subject,
    `${title} check`,
    await Promise.all(names.map(content.bank)),
    young,
  )
  const place = { type: 'placement', activity: assessment.id } as const
  const [bookmark, speaker] = await Promise.all([readBookmark(context, place, 'assessment'), findSpeaker()])
  const save = bookmarkSaver(context, place)
  const session = new AssessmentSession({
    assessment,
    choose: createPlacementChooser({ graph, state, activity: assessment.id, guessOf: guessChance }),
    state: bookmark,
    record,
  })
  const grade = state.records.start?.grade
  /** The voice of the device, or without one a person beside the learner. */
  let isRead = !!speaker && (retryAloud || (learner.preferences.narration ?? true))
  retryAloud = false
  const intro: Child[] = [
    !speaker && el('p', {}, 'This device cannot read aloud. Someone else can read the questions to you.'),
    (!speaker || !young) &&
      choices(
        speaker ? 'Read the questions to me' : 'Is someone reading to you?',
        [
          { value: 'on', label: 'Yes' },
          { value: 'off', label: 'No, I read them myself' },
        ],
        {
          chosen: [isRead ? 'on' : 'off'],
          onChange([value]) {
            isRead = value === 'on'
          },
        },
      ),
    el('p', {}, 'It is not a grade. No one else sees it.'),
  ]

  const earlier = state.records.placement?.results[subject]?.time
  const renderResult = async (): Promise<ResultScreen> => {
    await saved()
    const { id } = learner.profile
    const [mastery, records] = await Promise.all([store.mastery(id), store.records(id)])
    const now = { mastery, records }
    data.state = now
    const isNew = records.placement?.results[subject]?.time !== earlier
    const report = isNew ? reportPlacement(graph, now, subject, known.name) : undefined
    const actions = [
      el('a', { class: 'button', href: hrefTo({ name: 'placement' }) }, 'Check another subject'),
    ]
    if (!report) {
      // An event that could not be saved leaves the run open.
      const lost = !!records.placement?.running[assessment.id]
      const words = lost
        ? 'Your answers could not be saved on this device, so we do not know your level yet.'
        : isRead
          ? 'Too few answers could be counted. You can try again at any time.'
          : 'We could not tell whether the questions or the reading was hard. Try again and have the questions read to you.'
      const again = button(isRead ? 'Try again' : 'Try again, read to me', {
        onPress() {
          retryAloud = !isRead
          context.go({ name: 'placement', id: subject })
        },
      })
      return { title: 'We could not tell yet', body: [el('p', {}, words)], words, actions: [again] }
    }
    const { canDo, next, certainty, level } = report
    const sure =
      certainty === 'clear'
        ? 'We have a good idea of your level. It will adjust as you learn.'
        : 'This is a rough estimate. It will adjust as you learn.'
    if (young) {
      const words = 'Now we know where to start.'
      return {
        title: 'You did it!',
        body: [el('p', {}, words)],
        words: `You did it! ${words}`,
        actions: [],
      }
    }
    const group = (name: string, skills: SkillNode[]) =>
      skills.length > 0 &&
      el(
        'div',
        { class: 'card' },
        el('h3', {}, name),
        el('ul', {}, ...skills.map((skill) => el('li', {}, skill.name))),
      )
    return {
      title: `Your start in ${known.name}`,
      body: [
        group('You can most likely do this', canDo),
        group('Next up', next),
        el('p', {}, sure),
        // A grade can hurt a learner who works below their own, so it is there only for those who ask.
        bandOf(learner) !== '3-5' &&
          el('details', {}, el('summary', {}, 'Which grade is that?'), el('p', {}, level)),
      ],
      words: [
        ...(canDo.length ? ['You can most likely do this:', ...canDo.map(({ name }) => `${name}.`)] : []),
        ...(next.length ? ['Next up:', ...next.map(({ name }) => `${name}.`)] : []),
        sure,
      ].join(' '),
      actions,
    }
  }

  const view = createAssessmentView({
    session,
    media: content.bankMedia,
    narrator: new Narrator(speaker),
    narrate: () => !!speaker && isRead,
    hasReader: () => !speaker && isRead,
    aloud: (item) => placementAloud(item, (skill) => graph.get(skill).grade),
    intro,
    offerBreak: (answered) => grade !== undefined && offerBreak(grade, answered),
    words: { done: 'See my plan', ...(young && { notLearned: 'I do not know yet' }) },
    renderResult,
    review: false,
    onProgress() {
      const now = session.snapshot()
      save(now.done ? undefined : { kind: 'assessment', ...now })
    },
    onExit: () => void toPlan(context, data),
  })
  return {
    title: assessment.title,
    hideTitle: true,
    content: [view.element],
    back: { name: 'placement' },
    step: () => (session.open ? `question ${session.current.id}` : undefined),
    focus: view.focus,
    destroy: view.destroy,
  }
}
