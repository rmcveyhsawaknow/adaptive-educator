// Joins the evaluated courses with the links between shared and state standards. The counts on the page
// (build-coverage.ts) and the ledger (standards-gaps.ts) both start here, so they can never disagree.
import type { StateCode } from '../src/schema/state-names.ts'
import type { Crosswalk } from './build-crosswalk.ts'

export type Subject = keyof Crosswalk['subjects']
export type SubjectLinks = NonNullable<Crosswalk['subjects'][Subject]>

/** What a reviewer read where the script that builds the crosswalk found nothing. */
export interface ReadLinks {
  read: string
  by: 'ai' | 'person'
  states: Partial<
    Record<StateCode, Record<string, Record<string, { level: 'same' | 'part' | 'none'; codes: string[] }>>>
  >
}

/**
 * What two readers and a lead found for one standard of a state. `same`: these shared standards and targets together
 * ask for what the state asks. `part`: they ask for some of it, and `adds` says what the state wants besides.
 * `only`: nothing of ours fits, and it says what the state asks for. All in our own words.
 */
export type Reading = { same: string[] } | { part: string[]; adds: string } | { only: string }
/** One file in docs/quality/state-alignment/read/states/. */
export interface StateReadings {
  id: StateCode
  read: string
  by: 'ai' | 'person'
  subjects: Partial<Record<Subject, Record<string, Reading>>>
}
export type Readings = Partial<Record<StateCode, StateReadings>>

/** The framework id for the own standards of a state. */
export const stateFramework = (state: StateCode, subject: Subject) => `state.${state}.${subject}`
/** The framework id of our own learning targets (content/standards/targets/). */
export const TARGET = 'target'

/** The set that a code in a reading belongs to. The shared sets write their codes in different ways. */
export function frameworkOf(code: string): string {
  if (code.includes('/')) return TARGET
  if (/^D\d(\.|$)/.test(code)) return 'c3'
  if (/^(1A|1B|2|3A|3B)-(CS|NI|DA|AP|IC)-\d\d$/.test(code)) return 'csta-2017'
  if (/^(EI|SP|SV|IV|CR|RM)\.(4|8|12)-\d+$/.test(code)) return 'npfe-2021'
  if (/^(K|\d|K-2|3-5|MS|HS)-(PS|LS|ESS|ETS)\d/.test(code)) return 'ngss'
  return /^(RL|RI|RF|W|SL|L|RH|RST|WHST|CCRA)\./.test(code) ? 'ccss-ela' : 'ccss-math'
}

/** One evaluated course, as far as the counts need it. */
export interface Evaluated {
  course: string
  date: string
  coverage: {
    framework: string
    code: string
    coverage: 'full' | 'part' | 'none'
    /** The learner shows it to a helper, who checks it against a list. */
    helper?: true
  }[]
}

/** What the courses reach of one standard, from nothing to all of it in the app alone. */
export type Mark = 'missing' | 'part' | 'helper' | 'covered'
export const RANK: Record<Mark, number> = { missing: 0, part: 1, helper: 2, covered: 3 }
const best = (marks: readonly Mark[]) => marks.reduce((a, b) => (RANK[b] > RANK[a] ? b : a))
const worst = (marks: readonly Mark[]) => marks.reduce((a, b) => (RANK[b] < RANK[a] ? b : a))

/** What all evaluated courses say about one shared standard. */
export interface Reached {
  mark: Mark
  /** Courses that cover at least a part of it. */
  courses: Set<string>
  evaluations: Set<Evaluated>
}
export type ReachedBy = ReadonlyMap<string, Reached>
export const keyOf = (framework: string, code: string) => `${framework} ${code}`

export function reachedBy(evaluated: readonly Evaluated[]): ReachedBy {
  const reached = new Map<string, Reached>()
  for (const evaluation of evaluated)
    for (const { framework, code, coverage, helper } of evaluation.coverage) {
      const mark: Mark =
        coverage === 'none' ? 'missing' : coverage === 'part' ? 'part' : helper ? 'helper' : 'covered'
      const key = keyOf(framework, code)
      const before = reached.get(key) ?? { mark, courses: new Set(), evaluations: new Set() }
      before.mark = best([before.mark, mark])
      if (mark !== 'missing') before.courses.add(evaluation.course)
      before.evaluations.add(evaluation)
      reached.set(key, before)
    }
  return reached
}

/** One way to cover a state's standard: teach all of these. `part` means that the state asks for more. */
export interface Way {
  level: 'same' | 'part'
  shared: string[]
}

/**
 * All links of one subject, by the state's own code. Where a standard was read for the ledger, only that counts.
 * Elsewhere the script wins over an older reading. An evaluation against the state's own standard is always a way.
 */
export function waysOf(
  state: StateCode,
  subject: Subject,
  links: SubjectLinks,
  read: readonly ReadLinks[],
  readings: Readings = {},
  reached: ReachedBy = new Map(),
): Map<string, Way[]> {
  const ways = new Map<string, Way[]>()
  const add = (level: 'same' | 'part', code: string, codes: readonly string[]) => {
    for (const own of codes)
      ways.set(own, [...(ways.get(own) ?? []), { level, shared: [keyOf(links.shared, code)] }])
  }
  for (const level of ['same', 'part'] as const)
    for (const [code, codes] of Object.entries(links[level])) add(level, code, codes)
  const seen = new Set([...Object.keys(links.same), ...Object.keys(links.part)])
  for (const { states } of read)
    for (const [code, { level, codes }] of Object.entries(states[state]?.[links.shared] ?? {})) {
      if (seen.has(code)) continue
      seen.add(code)
      if (level !== 'none') add(level, code, codes)
    }
  for (const [own, reading] of Object.entries(readings[state]?.subjects[subject] ?? {})) {
    const level = 'same' in reading ? 'same' : 'part'
    const codes = 'same' in reading ? reading.same : 'part' in reading ? reading.part : []
    if (codes.length === 0) ways.delete(own)
    else ways.set(own, [{ level, shared: codes.map((code) => keyOf(frameworkOf(code), code)) }])
  }
  const direct = `${stateFramework(state, subject)} `
  for (const key of reached.keys())
    if (key.startsWith(direct)) {
      const own = key.slice(direct.length)
      ways.set(own, [...(ways.get(own) ?? []), { level: 'same', shared: [key] }])
    }
  return ways
}

/** How far the courses get on one way, or nothing when no course names any of its standards. */
export function markOfWay({ level, shared }: Way, reached: ReachedBy): Mark | undefined {
  const marks = shared.map((key) => reached.get(key)?.mark)
  const known = marks.filter((mark) => mark !== undefined)
  if (known.length === 0) return undefined
  const all = worst(marks.map((mark) => mark ?? 'missing'))
  // Some of it is taught, though not everything that belongs to it.
  if (all === 'missing') return best(known) === 'missing' ? 'missing' : 'part'
  return level === 'same' || all === 'part' ? all : 'part'
}

export const markOf = (ways: readonly Way[], reached: ReachedBy): Mark | undefined => {
  const marks = ways.map((way) => markOfWay(way, reached)).filter((mark) => mark !== undefined)
  return marks.length > 0 ? best(marks) : undefined
}

export interface GradeGroup {
  grades: number[]
  /** Codes of this state for these grades. A code that a state uses for several grades counts once, with the first. */
  own: string[]
  repeated: string[]
}
/** A code that stands for several standards is no longer unclear once a reader said what all of them ask. */
export function groupsOf(links: SubjectLinks, read: Readonly<Record<string, Reading>> = {}): GradeGroup[] {
  const placed = new Set<string>()
  return Object.entries(links.standards).map(([key, { codes, repeated = [] }]) => {
    const own = codes.filter((code) => !placed.has(code))
    own.forEach((code) => placed.add(code))
    return {
      grades: key === '9-12' ? [9, 10, 11, 12] : key.split(',').map(Number),
      own,
      repeated: repeated.filter((code) => !Object.hasOwn(read, code)),
    }
  })
}
