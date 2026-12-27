// A progress report to read or print. It is made here from what is on this device, and goes nowhere by itself.
import { describeBehavior } from '../../engine/behavior.ts'
import { INTEREST_LABELS, interestsKnown, rankInterests } from '../../engine/interests.ts'
import { makePlan } from '../../engine/learn.ts'
import { dayOf, Mastery, type MasteryState } from '../../engine/mastery.ts'
import { explainPathway, isFollowed, PATHWAY, suggestPathways } from '../../engine/pathways.ts'
import { rankStrengths, STRENGTH_LABELS, type Strength } from '../../engine/strengths.ts'
import { button, el, note, type Child } from '../../ui'
import type { AppContext, Learner, Screen } from '../screen.ts'
import { basicsBySubject, habitsOf, rankingOf, sureOf } from './dashboard/facts.ts'
import { bandOf, loadDashboard } from './dashboard/load.ts'
import { GRADE_BANDS } from './grade-bands.ts'

const MONTH = 30 * 86_400_000
/** How many entries of a kind fit on a page or two. */
const MOST = 8

/** Said on every report, so it also stands on a printed one. */
const LIMITS =
  'An app made this report from the work done in it. It is guidance. It is not a grade, a diagnosis or a certificate, and it cannot say what someone will become. It knows nothing about what you do outside the app, and it can be wrong. If something here does not sound right, trust the people who know you.'

const date = (time: number) =>
  new Date(time).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

export async function report(context: AppContext, learner: Learner): Promise<Screen> {
  const { graph, planner, state, activities, subjects } = await loadDashboard(context, learner)
  const { pathways: cards } = await context.content.index()
  const { records } = state
  const { profile } = learner
  const band = bandOf(learner)
  const now = Date.now()
  const mastery = new Mastery(graph, state)

  const section = (title: string, text: string, lines: Child[]) =>
    lines.length > 0 &&
    el('section', {}, el('h2', {}, title), text && el('p', {}, text), el('ul', {}, ...lines))
  const line = (title: string, detail: string) => el('li', {}, el('b', {}, title), ` ${detail}`)

  const done = Object.entries(records.finished ?? {})
    .flatMap(([key, time]) => {
      const activity = activities.get(key)
      return activity ? [{ title: activity.title, time }] : []
    })
    .sort((a, b) => b.time - a.time)
  const recent = done.filter(({ time }) => time > now - MONTH).length

  const basics = basicsBySubject(planner, mastery, state, now).filter(({ subject }) =>
    subjects.has(subject),
  )
  /** The latest of the practiced skills in these states, and how many there are. */
  const skillList = (title: string, ...states: MasteryState[]) => {
    const all = [...mastery.all()]
      .filter(({ skill, attempts }) => attempts > 0 && graph.has(skill))
      .filter(({ skill }) => states.includes(mastery.state(skill, now)))
      .sort((a, b) => b.lastSeen - a.lastSeen)
    return section(
      title,
      all.length > MOST ? `${all.length} skills. The latest ${MOST}:` : '',
      all.slice(0, MOST).map(({ skill }) => el('li', {}, graph.get(skill).name)),
    )
  }

  const ranking = rankingOf(
    rankStrengths(graph, mastery.all(), records.start?.grade),
    records.dismissedStrengths,
  )
  const strength = (entry: Strength) =>
    line(
      `${capital(STRENGTH_LABELS[entry.dimension])}.`,
      `${sureOf(entry)}. Seen in: ${entry.skills.map((id) => graph.get(id).name).join('; ')}.`,
    )

  // Suggestions start in grade 6 (docs/design/flows.md, 12).
  const older = band !== 'k-2' && band !== '3-5'
  const { suggestions } = older ? suggestPathways(graph, state, cards, now) : { suggestions: [] }
  const followed = cards.filter(({ id }) => older && isFollowed(records.pathways?.[id]))
  const paths = [
    ...followed.map((card) =>
      line(
        `${card.title}.`,
        `You follow this. ${explainPathway(graph, state, card, now)?.reason ?? 'You chose it yourself. We do not know yet how well it fits.'}`,
      ),
    ),
    ...suggestions
      .filter(({ pathway }) => !followed.includes(pathway))
      .map(({ pathway, reason }) => line(`${pathway.title}.`, reason)),
  ]
  const liked = interestsKnown(records.interests)
    ? rankInterests(records.interests, now)
        .filter(({ value }) => value >= PATHWAY.liked)
        .slice(0, 3)
        .map(({ type }) => el('li', {}, INTEREST_LABELS[type]))
    : []
  // A plan from another day is made new, but only for this page. Today saves its own.
  const plan =
    records.plan && records.plan.day !== dayOf(now)
      ? makePlan(planner, state, now).records.plan
      : records.plan
  const today = (plan?.items ?? [])
    .filter(({ day, done }) => day === plan!.day && !done)
    .flatMap((item) => {
      const title =
        item.type === 'placement'
          ? `Find your start in ${subjects.get(item.subject) ?? item.subject}`
          : activities.get(`${item.course}.${item.activity}`)?.title
      return title ? [line(`${title}.`, item.reason)] : []
    })

  const checked = basics.filter(({ checked }) => checked)
  const untouched = basics.filter(({ checked }) => !checked).map(({ subject }) => subjects.get(subject)!)
  const print = button('Print or save as PDF', { kind: 'main', onPress: () => window.print() })
  print.classList.add('not-on-paper')
  const content: Child[] = [
    print,
    el('p', {}, `For ${profile.nickname}. ${GRADE_BANDS[profile.ageBand]}. Made on ${date(now)}.`),
    note('info', LIMITS),
    section(
      'What you did',
      done.length
        ? `${count(done.length)} finished, ${recent === done.length ? 'all' : recent} in the last 30 days. The latest:`
        : '',
      done.slice(0, MOST).map(({ title, time }) => line(`${title}.`, date(time))),
    ),
    section(
      'The basics',
      `Skills everyone needs up to grade ${records.start?.grade || 'K'}. A skill counts once the app is at least 80 percent sure of it.${untouched.length ? ` No work done yet in: ${untouched.join(', ')}.` : ''}`,
      checked.map(({ subject, secure, needed, assumed }) =>
        line(
          `${subjects.get(subject)!}.`,
          `${secure} of ${needed} skills.${assumed ? ` ${assumed} of these ${assumed === 1 ? 'is' : 'are'} assumed from the grade chosen at the start, and not checked.` : ''}`,
        ),
      ),
    ),
    skillList('Skills you have shown', 'mastered', 'proficient', 'needs-review'),
    skillList('Skills you are working on', 'learning'),
    section(
      'What you are strong in',
      'Compared with your own average, never with other people.',
      ranking.strong.map(strength),
    ),
    section(
      'Not sure yet',
      'This is not a low score. The app needs to see more.',
      ranking.unsure.map(strength),
    ),
    section('Room to grow', 'Lower than your own average so far.', ranking.growing.map(strength)),
    section(
      'How you work',
      '',
      habitsOf(describeBehavior(records.behavior ?? {})).map((habit) => el('li', {}, habit)),
    ),
    section('What you seem to like', 'From what you picked and said you like.', liked),
    section('Paths worth a look', 'Every other path is open too.', paths),
    section('In your plan today', '', today),
  ]
  // The button, the line about the learner and the limits are always there.
  if (content.filter(Boolean).length === 3)
    content.push(el('p', {}, 'There is nothing to report yet. Do a few activities first.'))
  content.push(
    el(
      'small',
      {},
      'This report is only on this device until you print, save or share it. It shows a nickname and learning progress, so share it with care. A school that keeps it may have to protect it.',
    ),
  )
  return {
    title: 'Progress report',
    content,
    tab: 'strengths',
    back: band === 'k-2' || band === '3-5' ? { name: 'strengths', id: 'grown-ups' } : { name: 'strengths' },
  }
}

const count = (number: number) => `${number} ${number === 1 ? 'activity' : 'activities'}`
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
