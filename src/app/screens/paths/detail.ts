// One path: why it fits, what to work on, a taster and what comes after school (docs/design/flows.md, 12).
import { Mastery } from '../../../engine/mastery.ts'
import { explainPathway, isDismissed, isFollowed, suggestPathways } from '../../../engine/pathways.ts'
import type { PathwayDoubt, PathwayNote } from '../../../engine/records.ts'
import { STRENGTH_LABELS } from '../../../engine/strengths.ts'
import type { CourseCard, PathwayCard } from '../../../schema/content-index.ts'
import type { Pathway } from '../../../schema/content.ts'
import { button, choices, el, icon, note, progress, toast, type Child } from '../../../ui'
import { Narrator } from '../../narrator.ts'
import { hrefTo } from '../../router.ts'
import type { AppContext, Screen } from '../../screen.ts'
import { findSpeaker } from '../../speech.ts'
import { markdown } from '../../text/markdown.ts'
import { speakable } from '../../text/speakable.ts'
import { bandOf, ICONS, type Dashboard } from '../dashboard/load.ts'
import { activitiesOf, percent, projectParts, resultsOf, type Results } from '../dashboard/work.ts'
import { familyTag, pageOf, type Notes } from './load.ts'
import { confirmChoice, dismissalWords } from './meaning.ts'

const DOUBTS: Record<PathwayDoubt, string> = {
  tried: 'I tried it',
  'not-interested': 'Not interested',
  unsafe: 'Seems unsafe',
  'changed-mind': 'Changed my mind',
}
/** Activities offered as the next steps, and skills named when no course teaches them yet. */
const NEXT = 3
const COUNTRIES = new Intl.DisplayNames(['en'], { type: 'region' })
const place = (region: string) => (region === 'US' ? 'the United States' : (COUNTRIES.of(region) ?? region))

export async function detail(
  { content, learner, go, store }: AppContext,
  card: PathwayCard,
  data: Dashboard | undefined,
  notes: Notes | undefined,
): Promise<Screen> {
  const { id, title, family } = card
  const [path, { pathways: cards, courses }] = await Promise.all([content.pathway(id), content.index()])
  const band = learner ? bandOf(learner) : undefined
  const young = band === 'k-2' || band === '3-5'
  const saved = notes?.of(id)
  const refresh = () => go(pageOf(id), { replace: true })
  const save = async (note: PathwayNote) => (await notes!.set(id, note)) && refresh()

  const narrator = new Narrator(await findSpeaker())
  const listen = narrator.can()
    ? narrator.button(() => ({
        words: [title, speakable(path.summary), path.taster.title, speakable(path.taster.body)].join('. '),
      }))
    : undefined

  const forget = () => {
    const { choice: _choice, why: _why, ...rest } = saved ?? {}
    void save(rest)
  }

  const takeBack = () =>
    button(isFollowed(saved) ? 'Stop following' : 'Suggest this again', { onPress: forget })

  const tasterPart = taster(path, courses, young)
  const done =
    notes &&
    button(saved?.tried ? 'Done. Try another' : 'I did it', {
      onPress: () => {
        void notes.set(id, { ...saved, tried: Date.now() }).then((ok) => ok && go(pageOf()))
      },
    })
  if (young)
    return {
      title,
      content: [
        listen?.element,
        ...markdown(path.summary),
        tasterPart,
        done,
        // Decided in the look for older learners. It still counts, so it can still be taken back.
        saved?.choice && takeBack(),
      ],
      tab: 'paths',
      back: pageOf(),
      destroy: release,
    }

  function release() {
    narrator.stop()
    listen?.release()
  }

  tasterPart.append(...(done ? [done] : []))
  tasterPart.hidden = true
  const open = button(`Try a ${path.taster.minutes} minute taster`, {
    kind: 'main',
    onPress: () => {
      tasterPart.hidden = false
      open.setAttribute('aria-expanded', 'true')
      const heading = tasterPart.querySelector('h2')!
      heading.focus()
      heading.scrollIntoView({ block: 'start' })
    },
  })
  open.setAttribute('aria-expanded', 'false')

  const jobs = path.careers.slice(0, 2).map(({ title }) => title)
  const withNote = (note: PathwayNote) => ({ pathways: { ...data!.state.records.pathways, [id]: note } })
  const { why: _why, ...rest } = saved ?? {}
  const notForMe = () => {
    let why: PathwayDoubt | undefined
    const change = withNote({ ...rest, choice: 'dismissed' })
    confirmChoice(data!, {
      title: `Stop suggesting ${title}?`,
      change,
      further: dismissalWords(data!, cards, title, change.pathways, isFollowed(saved)),
      undo: 'You can still open this path, and bring it back here at any time.',
      extra: [
        choices(
          'Want to say why? You do not have to.',
          Object.entries(DOUBTS).map(([value, label]) => ({ value: value as PathwayDoubt, label })),
          { onChange: ([chosen]) => (why = chosen) },
        ),
      ],
      yes: 'Yes, stop suggesting it',
      onYes: () =>
        void notes!.set(id, { ...rest, choice: 'dismissed', ...(why && { why }) }).then((ok) => {
          // The learner may have gone on while it was saved.
          if (ok && location.hash.endsWith(hrefTo(pageOf(id)))) go(pageOf())
        }),
    })
  }
  const follow = () =>
    confirmChoice(data!, {
      title: `Follow ${title}?`,
      change: withNote({ ...rest, choice: 'followed' }),
      further: [
        'When your plan has harder work, it looks at this path first, for as long as you follow it.',
        `It leads toward jobs such as ${jobs.join(' and ')}. This page shows the real steps after school.`,
      ],
      undo: 'You can follow more than one path, and stop at any time.',
      yes: 'Yes, follow it',
      onYes: () =>
        void notes!.set(id, { ...rest, choice: 'followed' }).then((ok) => {
          if (!ok) return
          if (location.hash.endsWith(hrefTo(pageOf(id)))) refresh()
          toast(`You follow ${title}.`)
        }),
    })
  const decide = notes && [
    isFollowed(saved) ? takeBack() : button('Follow', { onPress: follow }),
    isDismissed(saved) ? takeBack() : button('Not for me', { onPress: notForMe }),
  ]

  return {
    title,
    content: [
      el('div', {}, familyTag(family)),
      listen?.element,
      ...markdown(path.summary),
      isDismissed(saved) && note('info', 'You said this is not for you, so we do not suggest it.'),
      ...(data ? fit(card, cards, data) : []),
      open,
      tasterPart,
      ...(decide ?? []),
      ...work(path, data),
      ...(path.project
        ? project(path.project, courses, learner && (await resultsOf(store, learner.profile.id)))
        : []),
      ...world(path),
      family === 'trade' &&
        note('stop', 'Practice here teaches steps and safety. It does not replace hands-on training.'),
    ],
    tab: 'paths',
    back: pageOf(),
    destroy: release,
  }
}

/** The evidence for and against, or that there is none yet. */
function fit(card: PathwayCard, cards: readonly PathwayCard[], { graph, state }: Dashboard): Child[] {
  const now = Date.now()
  const found = explainPathway(graph, state, card, now)
  const heading = el('h2', {}, 'How it fits you')
  if (!found)
    return [
      heading,
      el('p', {}, 'We do not know yet if this fits you. Try the taster and see what you think.'),
    ]
  const { strengths, likes, growing, skills, reason } = found
  const suggested = suggestPathways(graph, state, cards, now).suggestions.some(
    ({ pathway }) => pathway.id === card.id,
  )
  const shared = strengths.length || likes.length
  return [
    heading,
    el(
      'p',
      {},
      suggested
        ? reason
        : `Other paths look closer to you so far. That can change, and this one is open to you too.${shared ? ` You share something with it: ${reason.replace('You', 'you')}` : ''}`,
    ),
    skills.length > 0 &&
      el('small', {}, `We saw this in: ${skills.map((id) => graph.get(id).name).join('; ')}.`),
    growing.length > 0 &&
      el(
        'p',
        {},
        `This path also uses ${growing.map((dimension) => STRENGTH_LABELS[dimension]).join(' and ')}, which you have room to grow in.`,
      ),
  ]
}

/** What the learner has, what comes next and the whole way there. */
function work(path: Pathway, data: Dashboard | undefined): Child[] {
  const skills = path.stages.flatMap((stage) => stage.skills)
  const stages = (known: (id: string) => boolean, nameOf: (id: string) => string | undefined) =>
    el(
      'details',
      {},
      el('summary', {}, 'The whole path'),
      ...path.stages.flatMap((stage) => [
        el('h3', {}, stage.title),
        ...markdown(stage.summary),
        el(
          'ul',
          { class: 'path-skills' },
          ...stage.skills.flatMap((id) => {
            const name = nameOf(id)
            return name
              ? [
                  el(
                    'li',
                    {},
                    known(id) ? icon('check') : el('span', { 'aria-hidden': 'true' }, '•'),
                    el(
                      'span',
                      {},
                      name,
                      known(id) && el('span', { class: 'only-read' }, ' (you have this)'),
                    ),
                  ),
                ]
              : []
          }),
        ),
      ]),
    )
  if (!data) return []
  const { graph, planner, state, activities } = data
  const now = Date.now()
  const mastery = new Mastery(graph, state)
  const known = (id: string) => graph.has(id) && planner.hasSkill(id, mastery, now)
  const have = skills.filter(known).length
  const next = planner.towards(state, skills, now, NEXT)
  const missing = skills.filter((id) => graph.has(id) && !known(id)).slice(0, NEXT)
  return [
    el('h2', {}, 'What to work on'),
    progress('Skills for this path you have', have / skills.length, {
      text: `${have} of ${skills.length}`,
    }),
    ...(next.length
      ? [
          el(
            'ul',
            { class: 'link-list' },
            ...next.map(({ type, course, activity, skill, towards, minutes }) =>
              el(
                'li',
                {},
                el(
                  'a',
                  { href: hrefTo({ name: type as 'lesson', course, id: activity }) },
                  icon(ICONS[type]),
                  el(
                    'span',
                    {},
                    el('b', {}, activities.get(`${course}.${activity}`)?.title ?? graph.get(skill).name),
                    el(
                      'small',
                      {},
                      `${minutes} min. ${skill === towards ? 'You need this' : 'This leads to'}: ${graph.get(towards).name}`,
                    ),
                  ),
                ),
              ),
            ),
          ),
        ]
      : missing.length
        ? [
            el('p', {}, 'Courses for this path are still being written. These skills come first:'),
            el('ul', {}, ...missing.map((id) => el('li', {}, graph.get(id).name))),
          ]
        : [el('p', {}, 'You have every skill on this path. The next step is outside this app.')]),
    stages(known, (id) => (graph.has(id) ? graph.get(id).name : undefined)),
  ]
}

/** A bigger job in several labs. Every part is open, and the next one is suggested. */
function project(
  { title, summary, parts }: NonNullable<Pathway['project']>,
  courses: readonly CourseCard[],
  results: Results = new Map(),
): Child[] {
  const labs = projectParts(
    parts.map(({ course, lab }) => `${course}.${lab}`),
    activitiesOf(courses),
    results,
  )
  const next = labs.find(({ passed }) => !passed)
  const done = labs.filter(({ passed }) => passed).length
  return [
    el('h2', {}, `Project: ${title}`),
    ...markdown(summary),
    done > 0 && progress('Parts done', done / labs.length, { text: `${done} of ${labs.length}` }),
    el(
      'ol',
      { class: 'link-list' },
      ...labs.map((part, i) =>
        el(
          'li',
          {},
          el(
            'a',
            { href: hrefTo(part.route) },
            icon(part.passed ? 'check' : 'tool'),
            el(
              'span',
              {},
              el('b', {}, `Part ${i + 1}. ${part.title}`),
              el(
                'small',
                {},
                part.passed
                  ? `Done, ${percent(part.best!)}`
                  : `${part.minutes} min.${part.best === undefined ? '' : ` Best so far: ${percent(part.best, false)}. You need ${percent(part.passScore)}.`}${part === next && i > 0 ? ' Next' : ''}`,
              ),
            ),
          ),
        ),
      ),
    ),
    next
      ? el(
          'p',
          {},
          'Finish one part at a time, on as many days as you like. A part you leave in the middle starts again.',
        )
      : el(
          'a',
          { class: 'button plain', href: hrefTo({ name: 'strengths', id: 'portfolio' }) },
          'See it in your portfolio',
        ),
  ]
}

/** Jobs and next steps. Its links are the only ones that leave the app, and carry nothing (docs/privacy.md, P8). */
function world({ careers, nextSteps, sources }: Pathway): Child[] {
  return [
    el('h2', {}, 'In the real world'),
    el('p', {}, `Jobs on this path: ${careers.map(({ title }) => title).join(', ')}.`),
    ...nextSteps.map(({ title, body, region, sources: cited = [] }) =>
      el(
        'div',
        { class: 'card' },
        el('h3', {}, title),
        region && el('small', {}, `In ${place(region)}. Rules differ from place to place, so check yours.`),
        ...markdown(body),
        ...sources
          .filter(({ id }) => cited.includes(id))
          .map(({ url, publisher, title }) =>
            el(
              'a',
              { href: url, target: '_blank', rel: 'noopener noreferrer external' },
              `${title}, ${publisher} (opens another site)`,
            ),
          ),
      ),
    ),
  ]
}

function taster(
  { taster: { title, minutes, body, course, activity } }: Pathway,
  courses: readonly { id: string }[],
  young: boolean,
): HTMLElement {
  return el(
    'section',
    { class: 'card taster' },
    el('h2', { tabindex: -1 }, title),
    el('small', {}, `About ${minutes} minutes`),
    ...markdown(body),
    young && el('p', {}, 'Ask a grown-up to do this with you.'),
    course &&
      activity &&
      courses.some(({ id }) => id === course) &&
      el(
        'a',
        { class: 'button plain', href: hrefTo({ name: activity.type, course, id: activity.id }) },
        'Do more of this',
      ),
  )
}
