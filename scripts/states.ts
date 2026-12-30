// Questions about the facts for each state (docs/content/states.md), for the scripts and tests.
import type { ContentProblem } from '../src/schema/validate.ts'
import { datedFacts, isOld } from '../src/app/screens/states/words.ts'
import { STATES, STATE_SUBJECTS, type StateCode, type StateFacts } from '../src/schema/states.ts'

type States = ReadonlyMap<string, StateFacts>

/** Every https address in a file, with the place where it stands. */
function* linksIn(value: unknown, path = ''): Generator<{ path: string; url: string }> {
  if (typeof value === 'string') {
    if (value.startsWith('https://') && URL.canParse(value)) yield { path, url: value }
  } else if (Array.isArray(value)) {
    for (const [i, entry] of value.entries()) yield* linksIn(entry, `${path}[${i}]`)
  } else if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) yield* linksIn(entry, path ? `${path}.${key}` : key)
  }
}

/** Links to a host that is not in the list of hosts. The page about the states shows these links. */
export function linkProblems(
  files: ReadonlyMap<string, object>,
  allowed: Readonly<Record<string, string>>,
  folder: 'states' | 'coverage' = 'states',
): ContentProblem[] {
  return [...files].flatMap(([code, facts]) => {
    const seen = new Set<string>()
    return [...linksIn(facts)].flatMap(({ path, url }) => {
      const { hostname } = new URL(url)
      if (Object.hasOwn(allowed, hostname) || seen.has(hostname)) return []
      seen.add(hostname)
      const message = `Add ${hostname} with a reason to a file in scripts/outbound-hosts/`
      return [{ file: `standards/${folder}/${code}.json`, path, message }]
    })
  })
}

/** States without a file. */
export const statesWithoutFacts = (states: States): StateCode[] =>
  (Object.keys(STATES) as StateCode[]).filter((code) => !states.has(code))

/** What was looked for in a state and not found, in words. */
export function gapsOf({ standards, tests, graduation }: StateFacts): string[] {
  const fields = (where: string, missing: readonly string[] | undefined) =>
    missing ? [`${where}: ${missing.join(', ')}`] : []
  return [
    ...STATE_SUBJECTS.flatMap((subject) => {
      const entry = standards[subject]
      if (entry.status === 'not-found') return [`standards for ${subject}`]
      return entry.status === 'found'
        ? entry.documents.flatMap(({ title, missing }) => fields(`${subject}, ${title}`, missing))
        : []
    }),
    ...(tests.status === 'not-found' ? ['tests'] : []),
    ...(tests.status === 'found' ? (tests.notFound ?? []).map((subject) => `tests for ${subject}`) : []),
    ...(tests.status === 'found' ? tests.tests.flatMap(({ name, missing }) => fields(name, missing)) : []),
    ...(graduation.status === 'not-found' ? ['graduation'] : []),
    ...(graduation.status === 'found'
      ? graduation.diplomas.flatMap(({ name, missing }) => fields(name, missing))
      : []),
  ]
}

export interface OldFact {
  path: string
  checked: string
  source?: string
}

/** Facts that were read more than a year ago, the oldest first. */
export const oldFacts = (facts: StateFacts, now = new Date()): OldFact[] =>
  [...datedFacts(facts)]
    .filter(({ checked }) => isOld(checked, now))
    .sort((a, b) => a.checked.localeCompare(b.checked))

/** Every address in the facts once, with the files that use it. */
export function addressesIn(states: States): Map<string, string[]> {
  const found = new Map<string, string[]>()
  for (const [code, facts] of states)
    for (const url of new Set([...linksIn(facts)].map(({ url }) => url)))
      found.set(url, [...(found.get(url) ?? []), code])
  return found
}

/** `gone`: the page is not there any more. `unclear`: it may be, but a script could not see it. */
export interface LinkResult {
  url: string
  result: 'open' | 'gone' | 'unclear'
  why?: string
}

export async function checkLink(
  url: string,
  open: typeof fetch = fetch,
  wait = 30_000,
): Promise<LinkResult> {
  try {
    const {
      ok,
      status,
      url: end,
      body,
    } = await open(url, {
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; link check)' },
      signal: AbortSignal.timeout(wait),
    })
    await body?.cancel() // only the answer matters, not the file
    if (status === 404 || status === 410) return { url, result: 'gone', why: `answer ${status}` }
    if (!ok) return { url, result: 'unclear', why: `answer ${status}` }
    // Many sites send a page that was removed to their front page.
    const [asked, led] = [new URL(url), new URL(end || url)]
    if (asked.pathname !== '/' && led.pathname === '/' && !led.search) {
      const site = ({ hostname }: URL) => hostname.replace(/^www\./, '')
      return { url, result: site(asked) === site(led) ? 'gone' : 'unclear', why: `leads to ${end}` }
    }
    return { url, result: 'open' }
  } catch (error) {
    const { cause, message } = error as Error & { cause?: { code?: string } }
    // A site that is not found may also mean that this computer is offline.
    return { url, result: 'unclear', why: cause?.code ?? message }
  }
}

/** Checks each address. A site gets one question at a time, and at most `sites` are asked together. */
export async function checkLinks(
  urls: Iterable<string>,
  check: (url: string) => Promise<LinkResult> = checkLink,
  sites = 12,
): Promise<LinkResult[]> {
  const bySite = new Map<string, string[]>()
  for (const url of urls) {
    const { hostname } = new URL(url)
    bySite.set(hostname, [...(bySite.get(hostname) ?? []), url])
  }
  const waiting = [...bySite.values()]
  const results: LinkResult[] = []
  const work = async () => {
    for (let site = waiting.shift(); site; site = waiting.shift())
      for (const url of site) results.push(await check(url))
  }
  await Promise.all(Array.from({ length: sites }, work))
  return results.sort((a, b) => a.url.localeCompare(b.url))
}
