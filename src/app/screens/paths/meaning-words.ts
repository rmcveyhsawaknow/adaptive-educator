// The sentences of the confirmation that depend on numbers. Pure, so they run in tests.
import type { Outlook } from '../../../engine/outlook.ts'
import type { EngineRecords, PlanItem, RouteAnswer } from '../../../engine/records.ts'
import { FAMILIES, leansOf, ROUTE_LABELS, routeCounts } from '../../../engine/routes.ts'

/** Activities named, so that the learner sees what would come. */
const NAMED = 3
/** Two leans closer than this read as equal. */
const CLOSE = 0.02

export const nowIn = ({ today }: Outlook, hasPlan: boolean) =>
  !hasPlan
    ? 'You have no plan for today yet. The next one is made with this in mind.'
    : today
      ? 'Some of the work that is still open today changes.'
      : 'Today stays as it is.'

/** Core work only moves up when something else moves, so it is counted and not named. */
export function aheadIn({ added, steps }: Outlook, titleOf: (item: PlanItem) => string | undefined) {
  if (!added.length) return { text: 'They stay the same for now.', names: [] }
  const names = added
    .filter(({ kind }) => kind !== 'baseline')
    .flatMap((item) => titleOf(item) ?? [])
    .slice(0, NAMED)
  const count =
    added.length === steps ? 'All of them' : added.length === 1 ? 'One of them' : `${added.length} of them`
  return { text: `${count} would be different${names.length ? ', such as:' : '.'}`, names }
}

const list = (words: readonly string[]) =>
  words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : (words[0] ?? '')
const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1)

/** The routes that lead, the strongest alone or several that are even. */
export function leading(routes: EngineRecords['routes'], time: number) {
  const leans = leansOf(routes, time)
  const most = Math.max(...FAMILIES.map((route) => leans[route]))
  return most < CLOSE ? [] : FAMILIES.filter((route) => most - leans[route] < CLOSE)
}

/** How this answer adds to earlier ones. Nothing for the first. */
export function orderIn(routes: EngineRecords['routes'], time: number): string | undefined {
  const counts = routeCounts(routes)
  if (Object.values(counts).reduce((sum, count) => sum + count, 0) < 2) return undefined
  const tally = [
    ...FAMILIES.filter((route) => counts[route]).map((route) => `${ROUTE_LABELS[route]} ${counts[route]}`),
    ...(counts.equal ? [`all the same ${counts.equal}`] : []),
  ]
  const first = leading(routes, time).map((route) => ROUTE_LABELS[route])
  const order = first.length
    ? `${capital(list(first))} ${first.length > 1 ? 'lead together' : 'leads'}`
    : 'No kind leads'
  return `Your answers add up. With this one they are: ${list(tally)}. ${order}.`
}

/** What each kind of path usually asks for. The pages of the paths have the steps with their sources. */
const LEADS_TO = {
  trade:
    'Trades are often learned on the job, for example in an apprenticeship, where you are paid while you learn.',
  technical: 'Technical work often starts with a certificate or a two-year program after high school.',
  advanced: 'Study often means a college degree, which usually takes four years or more after high school.',
}

/** `first` is the path that the Path page suggests first, without and with the answer. */
export function furtherOnRoute(
  answer: RouteAnswer,
  routes: EngineRecords['routes'],
  first: { before?: string | undefined; after?: string | undefined },
  time: number,
): string[] {
  const lead = leading(routes, time).map((route) => ROUTE_LABELS[route])
  const order = orderIn(routes, time)
  const { before, after } = first
  return [
    answer !== 'equal'
      ? LEADS_TO[answer]
      : lead.length
        ? `This answer favors no kind. ${capital(list(lead))} still ${lead.length > 1 ? 'lead' : 'leads'}, from your other answers.`
        : 'You keep getting a mix of all three.',
    !after
      ? lead.length
        ? `When we know enough to suggest paths, ${list(lead)} paths move up.`
        : 'Suggested paths follow what you are good at and what you like.'
      : before === after
        ? `The first path we suggest stays ${after}.`
        : `The first path we suggest would be ${after}${before ? `, not ${before}` : ''}.`,
    ...(order
      ? [order]
      : answer === 'equal'
        ? []
        : ['The same answer after other labs adds to this, a little less each time.']),
  ]
}

/** What changes when a path is turned down. `before` and `after` are the paths suggested without and with that. */
export function furtherWithout(
  title: string,
  before: readonly string[],
  after: readonly string[],
  follows: boolean,
): string[] {
  const next = after.filter((other) => !before.includes(other))
  return [
    ...(follows ? ['You also stop following it, so your plan no longer looks at it first.'] : []),
    before.includes(title)
      ? next.length
        ? `We suggest ${list(next)} in its place.`
        : 'It leaves your suggestions, and the others stay.'
      : follows
        ? 'We do not suggest it again.'
        : 'We do not suggest it now, and will not later.',
    'Other paths of the same kind can still come up.',
  ]
}
