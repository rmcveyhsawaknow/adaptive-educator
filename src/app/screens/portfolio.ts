// A portfolio to read or print: what the learner made, passed and can do. It is made here from what is on this
// device, and goes nowhere by itself.
import { Mastery } from '../../engine/mastery.ts'
import { rankStrengths, STRENGTH_LABELS } from '../../engine/strengths.ts'
import { button, el, note, type Child } from '../../ui'
import { hrefTo } from '../router.ts'
import type { AppContext, Learner, Screen } from '../screen.ts'
import { rankingOf, sureOf } from './dashboard/facts.ts'
import { bandOf, loadDashboard } from './dashboard/load.ts'
import { hasPassed, percent, projectParts, resultsOf } from './dashboard/work.ts'

/** Said on every portfolio, so it also stands on a printed one. */
const LIMITS =
  'This work was done in a learning app, in rooms on a screen. It shows practice with steps, measuring and safety. It is not a certificate or a license, and nobody watched the work being done.'

const date = (time: number) =>
  new Date(time).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

export async function portfolio(context: AppContext, learner: Learner): Promise<Screen> {
  const [{ graph, state, activities, subjects }, { courses, pathways }] = await Promise.all([
    loadDashboard(context, learner),
    context.content.index(),
  ])
  // After loadDashboard, which waits until the latest work is saved.
  const results = await resultsOf(context.store, learner.profile.id)
  const { records } = state
  const now = Date.now()
  const mastery = new Mastery(graph, state)
  const band = bandOf(learner)

  const doneOn = (key: string) => {
    const time = records.finished?.[key]
    return time === undefined ? '' : ` Last done on ${date(time)}.`
  }
  const names = (skills: readonly string[]) =>
    skills
      .filter((id) => graph.has(id))
      .map((id) => graph.get(id).name)
      .join('; ')

  const projects = pathways.flatMap((card) => {
    if (!card.project) return []
    const parts = projectParts(card.project.parts, activities, results)
    const done = parts.filter(({ passed }) => passed)
    return done.length ? [{ card, title: card.project.title, parts, done }] : []
  })
  const inProjects = new Set(
    projects.flatMap(({ done }) => done.map(({ route }) => `${route.course}.${route.id}`)),
  )
  /** Passed labs or checks by course. What a project already shows is not repeated. */
  const passed = (type: 'lab' | 'assessment') =>
    courses.flatMap((course) =>
      course.activities
        .filter((activity) => activity.type === type)
        .flatMap(({ id, title, skills, passScore }) => {
          const key = `${course.id}.${id}`
          const best = results.get(key)
          return hasPassed(passScore, best) && !inProjects.has(key)
            ? [
                el(
                  'li',
                  {},
                  el('b', {}, `${title}.`),
                  ` ${course.title}. Best result ${percent(best!)}.${doneOn(key)}`,
                  names(skills) && el('small', {}, ` Uses: ${names(skills)}.`),
                ),
              ]
            : []
        }),
    )
  const section = (title: string, lines: Child[], text = '') =>
    lines.length > 0 &&
    el('section', {}, el('h2', {}, title), text && el('p', {}, text), el('ul', {}, ...lines))

  const shown = [...mastery.all()]
    .filter(({ skill, attempts }) => attempts > 0 && graph.has(skill))
    .filter(({ skill }) => ['mastered', 'proficient', 'needs-review'].includes(mastery.state(skill, now)))
    .map(({ skill }) => skill)
  const bySubject = [...subjects].flatMap(([subject, title]) => {
    const own = shown.filter((skill) => skill.startsWith(`${subject}.`))
    return own.length ? [el('li', {}, el('b', {}, `${title}.`), ` ${names(own)}.`)] : []
  })
  const { strong } = rankingOf(
    rankStrengths(graph, mastery.all(), records.start?.grade),
    records.dismissedStrengths,
  )

  const work: Child[] = [
    ...projects.map(({ card, title, parts, done }) =>
      el(
        'section',
        {},
        el('h2', {}, `Project: ${title}`),
        el(
          'p',
          {},
          `${card.title}. ${done.length === parts.length ? 'Finished' : `${done.length} of ${parts.length} parts done so far`}.`,
        ),
        el(
          'ol',
          {},
          ...parts.map(({ title, passed, best, route }) =>
            el(
              'li',
              {},
              el('b', {}, `${title}.`),
              passed
                ? ` Best result ${percent(best!)}.${doneOn(`${route.course}.${route.id}`)}`
                : ' Not done yet.',
            ),
          ),
        ),
      ),
    ),
    section('Labs', passed('lab')),
    section('Checks passed', passed('assessment')),
    section('Skills shown', bySubject, 'The app is at least 80 percent sure of each one.'),
    section(
      'Strong points',
      strong.map((entry) => {
        const label = STRENGTH_LABELS[entry.dimension]
        return el('li', {}, `${label.charAt(0).toUpperCase()}${label.slice(1)}. ${sureOf(entry)}.`)
      }),
      'Compared with their own average, never with other people.',
    ),
  ].filter(Boolean)

  const print = button('Print or save as PDF', { kind: 'main', onPress: () => window.print() })
  print.classList.add('not-on-paper')
  return {
    title: 'Portfolio',
    content: work.length
      ? [
          print,
          el('p', {}, `Work by ${learner.profile.nickname}. Made on ${date(now)}.`),
          note('info', LIMITS),
          ...work,
          el(
            'small',
            {},
            'This portfolio is only on this device until you print, save or share it. It shows a nickname. If someone needs to know your name, write it on the paper.',
          ),
        ]
      : [
          el('p', {}, 'Your portfolio is empty so far. It fills up when you pass a lab or a check.'),
          el('a', { class: 'button main', href: hrefTo({ name: 'course' }) }, 'Look at the courses'),
        ],
    tab: 'strengths',
    back: band === 'k-2' || band === '3-5' ? { name: 'strengths', id: 'grown-ups' } : { name: 'strengths' },
  }
}
