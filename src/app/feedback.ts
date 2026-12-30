// The ways to reach the people who build the app: a report from any screen, and the discussions from the footer.
// A report opens the public form on GitHub with the place filled in
// (docs/privacy.md, P8 and P9). docs/quality/triage.md says what happens to a report.
import { el, openDialog } from '../ui'
import type { Route } from './router.ts'

/** Must name a file in .github/ISSUE_TEMPLATE/ with a text field called `location`. */
const FORM = 'https://github.com/rmcveyhsawaknow/adaptive-educator/issues/new?template=feedback.yml'
/** Must name a file in .github/ISSUE_TEMPLATE/. */
const OFFER = 'https://github.com/rmcveyhsawaknow/adaptive-educator/issues/new?template=contribute.yml'
const DISCUSSIONS = 'https://github.com/rmcveyhsawaknow/adaptive-educator/discussions'

/** Where the learner is, by the ids used in content/. Never add anything about the learner here. */
export function describePlace(route: Route | undefined, step?: string): string {
  if (!route) return 'An address that leads nowhere'
  const parts =
    route.name === 'course'
      ? [route.course ? `Course ${route.course}` : 'List of courses']
      : 'course' in route
        ? [`Course ${route.course}`, `${route.name} ${route.id}`]
        : [`Page ${route.name}`, route.id]
  return [...parts, step].filter(Boolean).join(', ')
}

export function feedbackUrl(place: string): string {
  const url = new URL(FORM)
  url.searchParams.set('title', `Feedback: ${place}`)
  url.searchParams.set('location', place)
  return url.href
}

/** Says that GitHub is public before a link to it opens, and shows everything the link carries. */
function openWarning(title: string, words: (string | Node)[][], action: string, href: string): void {
  const link = el('a', { class: 'button main', href, target: '_blank', rel: 'noopener noreferrer' }, action)
  const dialog = openDialog({
    title,
    content: [...words.map((sentence) => el('p', {}, ...sentence)), link],
    actions: [{ label: 'Stay here' }],
  })
  // Otherwise the focus starts on the link, and a second press of Enter would skip the warning.
  dialog.querySelector('button')?.focus()
  link.addEventListener('click', () => dialog.close())
}

export function openFeedback(place: string): void {
  openWarning(
    'Tell us what to fix',
    [
      ['If you are under 13, ask an adult to send this for you.'],
      [
        'The form opens on GitHub, another website. Anyone can read what you send. Leave out names, schools and other personal details.',
      ],
      ['We fill in only where you are in the app: ', el('b', {}, place), '.'],
      ['Sending it needs a GitHub account.'],
    ],
    'Open the form on GitHub',
    feedbackUrl(place),
  )
}

/** For teachers and people who work in a trade or field. The link carries nothing. */
export function openReviewOffer(): void {
  openWarning(
    'Offer to review a course',
    [
      ['Tell us which subject, grade or trade you know. One course and its labs is a good start.'],
      [
        'The form opens on GitHub, another website. Anyone can read what you send. Leave out names, schools, contact details and anything about students.',
      ],
      ['Sending it needs a GitHub account.'],
    ],
    'Open the form on GitHub',
    OFFER,
  )
}

/** The way to the developer and to everyone who helps. The link carries nothing. */
export function openContribute(): void {
  openWarning(
    'Help build this app',
    [
      [
        'Teachers, tradespeople, parents, learners and companies can help. Ask a question or share an idea.',
      ],
      ['If you are under 13, ask an adult to write for you.'],
      [
        'The discussions are on GitHub, another website. Anyone can read what you write. Leave out names, schools and other personal details.',
      ],
      ['Reading is open to everyone. Writing needs a GitHub account.'],
    ],
    'Open the discussions on GitHub',
    DISCUSSIONS,
  )
}
