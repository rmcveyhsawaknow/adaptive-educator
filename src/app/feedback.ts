// The way to report a problem from any screen. It opens the public form on GitHub with the place filled in
// (docs/privacy.md, P8 and P9). docs/quality/triage.md says what happens to a report.
import { el, openDialog } from '../ui'
import type { Route } from './router.ts'

/** Must name a file in .github/ISSUE_TEMPLATE/ with a text field called `location`. */
const FORM = 'https://github.com/rmcveyhsawaknow/adaptive-educator/issues/new?template=feedback.yml'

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

/** Warns that the form is public, and shows everything the link carries, before anything leaves the app. */
export function openFeedback(place: string): void {
  const link = el(
    'a',
    { class: 'button main', href: feedbackUrl(place), target: '_blank', rel: 'noopener noreferrer' },
    'Open the form on GitHub',
  )
  const dialog = openDialog({
    title: 'Tell us what to fix',
    content: [
      el('p', {}, 'If you are under 13, ask an adult to send this for you.'),
      el(
        'p',
        {},
        'The form opens on GitHub, another website. Anyone can read what you send. Leave out names, schools and other personal details.',
      ),
      el('p', {}, 'We fill in only where you are in the app: ', el('b', {}, place), '.'),
      el('p', {}, 'Sending it needs a GitHub account.'),
      link,
    ],
    actions: [{ label: 'Stay here' }],
  })
  // Otherwise the focus starts on the link, and a second press of Enter would skip the warning.
  dialog.querySelector('button')?.focus()
  link.addEventListener('click', () => dialog.close())
}
