// Questions about the facts for each state (docs/content/states.md), for the scripts and tests.
import type { ContentProblem } from '../src/schema/validate.ts'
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
