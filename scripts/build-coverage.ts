// Writes content/standards/coverage/<state>.json: what the published courses cover of each state's standards.
//   node scripts/build-coverage.ts
// It joins the course evaluations with the links between shared and state standards. The rules are in
// docs/quality/state-alignment.md, and the fields in docs/content/states.md.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { format } from 'prettier'
import type { Coverage } from '../src/schema/coverage.ts'
import { STATES, type StateCode } from '../src/schema/state-names.ts'
import type { StateFacts } from '../src/schema/states.ts'
import type { Crosswalk } from './build-crosswalk.ts'
import { courseFiles, fingerprint } from './check-reviews.ts'
import {
  groupsOf,
  markOf,
  reachedBy,
  waysOf,
  RANK,
  type Evaluated,
  type Mark,
  type ReadLinks,
  type Readings,
  type Subject,
} from './state-links.ts'

const ROOT = join(import.meta.dirname, '..')
const FOLDER = join(ROOT, 'docs/quality/state-alignment')
const OUT = join(ROOT, 'content/standards/coverage')
/**
 * Subjects where a state already uses a newer document than the one we compare, and why we do not have it. A document
 * that starts in a later school year is not here: until then the older one counts (docs/quality/state-alignment.md).
 */
export const OLDER: Partial<Record<Subject, Partial<Record<StateCode, string>>>> = {
  science: { va: 'The open data lacks the courses for high school that the state added in 2025' },
  'social-studies': {
    id: 'The open data has the version of 2022, and the state uses the one of 2025',
    in: 'The open data has the version of 2023, and the state approved a new one in 2026',
    ok: 'The open data has the version of 2019, and the state approved a new one in 2026',
  },
}
/** Places whose own documents our tools could not open. Their lists come from the open data alone. */
export const UNPROVEN: readonly StateCode[] = ['az', 'ky', 'me', 'mi', 'ny', 'va', 'nv']

const plain = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/** The counts for one state, or nothing when no evaluated course touches its standards. */
export function coverageOfState(
  crosswalk: Crosswalk,
  facts: Pick<StateFacts, 'standards'>,
  evaluated: readonly Evaluated[],
  read: readonly ReadLinks[] = [],
  readings: Readings = {},
  /** Evaluations of courses that were changed afterwards. What only they cover waits, and is not called missing. */
  changed: readonly Evaluated[] = [],
): Coverage | undefined {
  const subjects: Coverage['subjects'] = {}
  const used = new Set<Evaluated>()
  const reached = reachedBy(evaluated)
  const before = reachedBy(changed)
  for (const [subject, links] of Object.entries(crosswalk.subjects) as [
    Subject,
    NonNullable<Crosswalk['subjects'][Subject]>,
  ][]) {
    const known = facts.standards[subject]
    if (known?.status !== 'found') continue

    const marks = new Map<string, { mark: Mark; courses: Set<string> }>()
    const readHere = readings[crosswalk.id]?.subjects[subject] ?? {}
    // Read by the script or by a reader, and no course names what it asks for.
    const untaught = new Set(Object.keys(readHere).filter((own) => 'only' in readHere[own]!))
    for (const [own, ways] of waysOf(crosswalk.id, subject, links, read, readings, reached)) {
      const mark = markOf(ways, reached)
      if (mark === undefined) {
        if (markOf(ways, before) === undefined) untaught.add(own)
        continue
      }
      untaught.delete(own)
      const found = ways.flatMap(({ shared }) => shared.flatMap((key) => reached.get(key) ?? []))
      found.forEach(({ evaluations }) => evaluations.forEach((evaluation) => used.add(evaluation)))
      marks.set(own, { mark, courses: new Set(found.flatMap(({ courses }) => [...courses])) })
    }

    const title = links.documents.join('; ')
    const link = known.documents.find((document) => plain(document.title) === plain(title))?.link
    const groups = groupsOf(links, readHere).map((group) => ({
      ...group,
      found: group.own.filter((code) => marks.has(code)),
      rest: group.own.filter((code) => untaught.has(code)).length,
    }))
    const compared = new Set(
      groups.flatMap(({ grades, found, rest }) => (found.length + rest > 0 ? grades : [])),
    )
    const entries = groups.flatMap(({ grades, own, repeated, found, rest }) => {
      // The page says by itself that a grade was not compared. It cannot know of more standards for a grade that
      // was, so those stay here, with nothing compared.
      if (found.length + rest === 0 && (own.length === 0 || !grades.some((grade) => compared.has(grade))))
        return []
      // Nobody can say which of the standards behind a repeated code is meant.
      const markOf = (code: string): Mark => {
        const { mark } = marks.get(code)!
        return RANK[mark] > RANK.part && repeated.includes(code) ? 'part' : mark
      }
      const list = (mark: Mark) => found.filter((code) => markOf(code) === mark)
      const courses = [...new Set(found.flatMap((code) => [...marks.get(code)!.courses]))].sort()
      return [
        {
          grades,
          document: { title: title.slice(0, 200), ...(link && { link }) },
          ...(OLDER[subject]?.[crosswalk.id] && { older: true as const }),
          total: own.length,
          covered: list('covered'),
          ...(list('helper').length > 0 && { helper: list('helper') }),
          part: list('part'),
          missing: list('missing'),
          ...(rest > 0 && { untaught: rest }),
          ...(courses.length > 0 && { courses }),
          ...(found.some((code) => repeated.includes(code)) && {
            note: 'This state uses some codes for more than one standard. Such a code counts as partly covered at most.',
          }),
        },
      ]
    })
    if (entries.length > 0) subjects[subject] = entries
  }
  if (used.size === 0) return undefined
  const compared = [...used].map(({ date }) => date).sort()[0]!
  return {
    id: crosswalk.id,
    compared,
    ...(UNPROVEN.includes(crosswalk.id) && { unproven: true as const }),
    subjects,
  }
}

const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'))

/**
 * Evaluations that still fit their course. Results of the trial used a draft of the guide and do not count. With
 * `changed`, those of courses that were changed afterwards and wait for a new evaluation.
 */
export function evaluatedCourses(all = false, changed = false): Evaluated[] {
  const folder = join(FOLDER, 'courses')
  return readdirSync(folder)
    .map((file) => json(join(folder, file)))
    .filter(({ guide, course, fingerprint: seen }) => {
      if (guide === 'trial') return false
      const { status } = json(join(ROOT, 'content/courses', course, 'course.json'))
      return (all || status === 'published') && (fingerprint(courseFiles(course)) === seen) !== changed
    })
    .map(({ course, coverage, alsoTeaches, reviewers }) => ({
      course,
      // A standard that a course teaches without naming it counts by what the reviewer found.
      coverage: [...coverage, ...alsoTeaches],
      date: (reviewers as { date: string }[]).map(({ date }) => date).sort()[0]!,
    }))
}

/**
 * Published courses without a current evaluation, with the standards that they name. A course names a standard only
 * when it teaches and tests all of it, so its evaluation may well count them. Courses for college and careers are left
 * out, because nobody compares them with the standards of a state, except those that somebody has evaluated before.
 */
export function namedByCourses(): Evaluated[] {
  const current = new Set(evaluatedCourses().map(({ course }) => course))
  const folder = join(ROOT, 'content/courses')
  return readdirSync(folder)
    .filter((id) => !current.has(id) && existsSync(join(folder, id, 'course.json')))
    .map((id) => json(join(folder, id, 'course.json')))
    .filter(
      ({ id, status, gradeBand }) =>
        status === 'published' &&
        (gradeBand !== 'college-career' || existsSync(join(FOLDER, 'courses', `${id}.json`))),
    )
    .map(({ id, standards }) => ({
      course: id,
      date: '',
      coverage: (standards as { framework: string; code: string }[]).map(({ framework, code }) => ({
        framework,
        code,
        coverage: 'full' as const,
      })),
    }))
}

export const readLinks = (): ReadLinks[] =>
  readdirSync(join(FOLDER, 'read'))
    .filter((file) => /^(k-2|3-5|6-8|9-12|trades)\.json$/.test(file))
    .map((file) => json(join(FOLDER, 'read', file)))

/** What was read for the ledger, by state. */
export function stateReadings(): Readings {
  const folder = join(FOLDER, 'read/states')
  if (!existsSync(folder)) return {}
  return Object.fromEntries(readdirSync(folder).map((file) => [file.slice(0, 2), json(join(folder, file))]))
}

export const coverageFor = (
  state: StateCode,
  evaluated: readonly Evaluated[],
  read = readLinks(),
  readings = stateReadings(),
  changed: readonly Evaluated[] = [],
) =>
  coverageOfState(
    json(join(FOLDER, `crosswalk/${state}.json`)),
    json(join(ROOT, `content/standards/states/${state}.json`)),
    evaluated,
    read,
    readings,
    changed,
  )

if (import.meta.main) {
  const evaluated = evaluatedCourses()
  const read = readLinks()
  const readings = stateReadings()
  const changed = evaluatedCourses(false, true)
  let count = 0
  mkdirSync(OUT, { recursive: true })
  for (const state of Object.keys(STATES) as StateCode[]) {
    const path = join(OUT, `${state}.json`)
    const coverage = coverageFor(state, evaluated, read, readings, changed)
    if (coverage) {
      writeFileSync(path, await format(JSON.stringify(coverage), { parser: 'json', printWidth: 108 }))
      count++
    } else if (existsSync(path)) rmSync(path)
  }
  if (count === 0 && readdirSync(OUT).length === 0) rmSync(OUT, { recursive: true })
  console.log(`${evaluated.length} published courses with a current evaluation, files for ${count} states.`)
}
