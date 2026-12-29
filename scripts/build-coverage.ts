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

const ROOT = join(import.meta.dirname, '..')
const FOLDER = join(ROOT, 'docs/quality/state-alignment')
const OUT = join(ROOT, 'content/standards/coverage')
type Subject = keyof Crosswalk['subjects']

/** What a reviewer read where the script that builds the crosswalk found nothing. */
export interface ReadLinks {
  read: string
  by: 'ai' | 'person'
  states: Partial<
    Record<StateCode, Record<string, Record<string, { level: 'same' | 'part' | 'none'; codes: string[] }>>>
  >
}

/** One evaluated course, as far as the counts need it. */
export interface Evaluated {
  course: string
  date: string
  coverage: { framework: string; code: string; coverage: 'full' | 'part' | 'none' }[]
}

/** Subjects where the state facts name a newer document than the one the crosswalk compares. */
const OLDER: Partial<Record<Subject, StateCode[]>> = {
  math: ['in', 'la', 'nc', 'sd', 'ut', 'wa'],
  ela: ['la', 'mt', 'nc', 'oh', 'or', 'tn', 'wa'],
  science: ['fl', 'va', 'wa'],
  'social-studies': ['id', 'in', 'ok', 'oh', 'tn'],
}

type Mark = 'covered' | 'part' | 'missing'
const RANK: Record<Mark, number> = { missing: 0, part: 1, covered: 2 }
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
): Coverage | undefined {
  const subjects: Coverage['subjects'] = {}
  const used = new Set<Evaluated>()
  for (const [subject, links] of Object.entries(crosswalk.subjects) as [
    Subject,
    NonNullable<Crosswalk['subjects'][Subject]>,
  ][]) {
    const known = facts.standards[subject]
    if (known?.status !== 'found') continue

    const marks = new Map<string, { mark: Mark; courses: Set<string> }>()
    for (const evaluation of evaluated)
      for (const { framework, code, coverage } of evaluation.coverage) {
        if (framework !== links.shared) continue
        const byHand = read.map(({ states }) => states[crosswalk.id]?.[framework]?.[code]).find(Boolean)
        const linked =
          (Object.hasOwn(links.same, code) && { level: 'same', codes: links.same[code]! }) ||
          (Object.hasOwn(links.part, code) && { level: 'part', codes: links.part[code]! }) ||
          byHand
        if (!linked || linked.level === 'none') continue
        const mark: Mark =
          coverage === 'none'
            ? 'missing'
            : coverage === 'full' && linked.level === 'same'
              ? 'covered'
              : 'part'
        used.add(evaluation)
        for (const own of linked.codes) {
          const before = marks.get(own) ?? { mark, courses: new Set<string>() }
          if (RANK[mark] > RANK[before.mark]) before.mark = mark
          if (mark !== 'missing') before.courses.add(evaluation.course)
          marks.set(own, before)
        }
      }

    const title = links.documents.join('; ')
    const link = known.documents.find((document) => plain(document.title) === plain(title))?.link
    const placed = new Set<string>()
    const groups = Object.entries(links.standards).map(([key, { codes, repeated = [] }]) => {
      // A code that a state uses for several grades counts once, with the first of them.
      const own = codes.filter((code) => !placed.has(code))
      own.forEach((code) => placed.add(code))
      const grades = key === '9-12' ? [9, 10, 11, 12] : key.split(',').map(Number)
      return { grades, own, repeated, found: own.filter((code) => marks.has(code)) }
    })
    const compared = new Set(groups.flatMap(({ grades, found }) => (found.length > 0 ? grades : [])))
    const entries = groups.flatMap(({ grades, own, repeated, found }) => {
      // The page says by itself that a grade was not compared. It cannot know of more standards for a grade that
      // was, so those stay here, with nothing compared.
      if (found.length === 0 && (own.length === 0 || !grades.some((grade) => compared.has(grade))))
        return []
      // Nobody can say which of the standards behind a repeated code is meant.
      const markOf = (code: string): Mark => {
        const { mark } = marks.get(code)!
        return mark === 'covered' && repeated.includes(code) ? 'part' : mark
      }
      const list = (mark: Mark) => found.filter((code) => markOf(code) === mark)
      const courses = [...new Set(found.flatMap((code) => [...marks.get(code)!.courses]))].sort()
      return [
        {
          grades,
          document: { title: title.slice(0, 200), ...(link && { link }) },
          ...(OLDER[subject]?.includes(crosswalk.id) && { older: true as const }),
          total: own.length,
          covered: list('covered'),
          part: list('part'),
          missing: list('missing'),
          ...(courses.length > 0 && { courses }),
          ...(found.some((code) => repeated.includes(code)) && {
            note: 'This state uses some codes for more than one standard. Such a code counts as partly covered at most.',
          }),
        },
      ]
    })
    if (entries.length > 0) subjects[subject] = entries
  }
  if (Object.keys(subjects).length === 0) return undefined
  const compared = [...used].map(({ date }) => date).sort()[0]!
  return { id: crosswalk.id, compared, subjects }
}

const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'))

/** Evaluations that still fit their course. Results of the trial used a draft of the guide and do not count. */
export function evaluatedCourses(all = false): Evaluated[] {
  const folder = join(FOLDER, 'courses')
  return readdirSync(folder)
    .map((file) => json(join(folder, file)))
    .filter(({ guide, course, fingerprint: seen }) => {
      if (guide === 'trial') return false
      const { status } = json(join(ROOT, 'content/courses', course, 'course.json'))
      return (all || status === 'published') && fingerprint(courseFiles(course)) === seen
    })
    .map(({ course, coverage, alsoTeaches, reviewers }) => ({
      course,
      // A standard that a course teaches without naming it counts by what the reviewer found.
      coverage: [...coverage, ...alsoTeaches],
      date: (reviewers as { date: string }[]).map(({ date }) => date).sort()[0]!,
    }))
}

export const readLinks = (): ReadLinks[] =>
  readdirSync(join(FOLDER, 'read')).map((file) => json(join(FOLDER, 'read', file)))

export const coverageFor = (state: StateCode, evaluated: readonly Evaluated[], read = readLinks()) =>
  coverageOfState(
    json(join(FOLDER, `crosswalk/${state}.json`)),
    json(join(ROOT, `content/standards/states/${state}.json`)),
    evaluated,
    read,
  )

if (import.meta.main) {
  const evaluated = evaluatedCourses()
  const read = readLinks()
  let count = 0
  mkdirSync(OUT, { recursive: true })
  for (const state of Object.keys(STATES) as StateCode[]) {
    const path = join(OUT, `${state}.json`)
    const coverage = coverageFor(state, evaluated, read)
    if (coverage) {
      writeFileSync(path, await format(JSON.stringify(coverage), { parser: 'json', printWidth: 108 }))
      count++
    } else if (existsSync(path)) rmSync(path)
  }
  if (count === 0 && readdirSync(OUT).length === 0) rmSync(OUT, { recursive: true })
  console.log(`${evaluated.length} published courses with a current evaluation, files for ${count} states.`)
}
