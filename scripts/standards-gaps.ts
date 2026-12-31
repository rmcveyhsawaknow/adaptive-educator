// The ledger of every state standard: what the courses reach of it, and why it is not covered in full.
//   npm run standards:gaps              writes docs/quality/state-alignment/gaps/ and gaps.md
//   npm run standards:gaps -- --why "…" the same, with the reason for a count that dropped
//   npm run standards:gaps -- de        prints the open standards of Delaware
//   npm run standards:gaps -- de math 4 prints one subject, or one subject and grade
//   npm run standards:gaps -- de math 4 --missing also prints what each course lacks, from its evaluation
// The meaning of each status is in docs/quality/state-alignment.md.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { format } from 'prettier'
import { AREA_NAMES, listed } from '../src/app/screens/states/words.ts'
import { STATES, type StateCode } from '../src/schema/state-names.ts'
import type { Crosswalk } from './build-crosswalk.ts'
import { evaluatedCourses, namedByCourses, readLinks, stateReadings } from './build-coverage.ts'
import {
  groupsOf,
  keyOf,
  markOfWay,
  RANK,
  reachedBy,
  waysOf,
  type Mark,
  type ReachedBy,
  type Reading,
  type ReadLinks,
  type Readings,
  type Subject,
  type SubjectLinks,
  type Way,
} from './state-links.ts'

const ROOT = join(import.meta.dirname, '..')
const FOLDER = join(ROOT, 'docs/quality/state-alignment')
const GAPS = join(FOLDER, 'gaps')
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'))

/** The subjects that the count began with. The sums for all subjects, and the way so far, are about these. */
export const FIRST_SUBJECTS = [
  'math',
  'ela',
  'science',
  'social-studies',
] as const satisfies readonly Subject[]
/** Subjects that joined later (docs/quality/state-alignment.md). Each has its own line, so no older number changes. */
export const ADDED_SUBJECTS = ['computing', 'personal-finance'] as const satisfies readonly Subject[]

/** Every status, with what closes it. */
export const STATUSES = {
  full: 'Covered in the app alone',
  'full-helper': 'Covered with a task that a helper checks',
  waiting: 'Was covered. The course was changed and waits for a new evaluation',
  written: 'A new or changed course names it, and its evaluation is still to come',
  deepen: 'A course covers a part of it. Deepen the course',
  'state-adds': 'The course is complete, but this state asks for more',
  both: 'The course covers a part, and this state asks for more',
  'no-course': 'Linked, but no published course teaches it',
  unlinked: 'Nobody has read and linked it yet',
  'state-only': 'Read, and only this state asks for it',
  repeated: 'The state uses this code for several standards',
  out: 'Left the count, with a reason',
} as const
export type Status = keyof typeof STATUSES
const ORDER = Object.keys(STATUSES) as Status[]

export interface Row {
  code: string
  status: Status
  /** The shared standards that cover it together, on the way with the least work left. */
  shared: string[]
  /** The state asks for more than these. In our own words once somebody has read it. */
  adds?: true | string
  /** Courses that covered it before they were changed, or name it now, and wait for their evaluation. */
  waiting?: string[]
  /** The reason why it left the count. */
  reason?: string
}
export interface LedgerGroup {
  grades: number[]
  rows: Row[]
}
export type Ledger = Partial<Record<Subject, LedgerGroup[]>>
/** Standards that left the count (docs/quality/state-alignment/out.json), with the reason that the page shows. */
export type Out = Partial<Record<StateCode, Partial<Record<Subject, Record<string, string>>>>>

const done = (mark: Mark | undefined) => mark !== undefined && RANK[mark] >= RANK.helper

/** The status that one way gives, when it does not cover the standard. */
function statusOfWay(way: Way, reached: ReachedBy): Status {
  const marks = way.shared.map((key) => reached.get(key)?.mark)
  if (marks.every((mark) => mark === undefined || mark === 'missing')) return 'no-course'
  if (marks.every(done)) return 'state-adds'
  return way.level === 'part' ? 'both' : 'deepen'
}
/** Of several ways, the one with the least work left stands. A deeper course helps every state, so it comes first. */
const LEAST_WORK: Status[] = ['deepen', 'state-adds', 'both', 'no-course']

export function rowOf(code: string, ways: readonly Way[], reached: ReachedBy, repeated: boolean): Row {
  if (ways.length === 0) return { code, status: 'unlinked', shared: [] }
  const covering = ways
    .map((way) => ({ way, mark: markOfWay(way, reached) }))
    .filter(({ way, mark }) => way.level === 'same' && done(mark))
    .sort((a, b) => RANK[b.mark!] - RANK[a.mark!])[0]
  if (covering) {
    const status = repeated ? 'repeated' : covering.mark === 'covered' ? 'full' : 'full-helper'
    return { code, status, shared: covering.way.shared }
  }
  const work = ({ way, status }: { way: Way; status: Status }) =>
    LEAST_WORK.indexOf(status) * 2 + Number(way.level === 'part')
  const [{ way, status }] = ways
    .map((way) => ({ way, status: statusOfWay(way, reached) }))
    .sort((a, b) => work(a) - work(b)) as [{ way: Way; status: Status }]
  return { code, status, shared: way.shared, ...(way.level === 'part' && { adds: true as const }) }
}

export function ledgerOf(
  crosswalk: Crosswalk,
  reached: ReachedBy,
  read: readonly ReadLinks[] = [],
  out: Out = {},
  readings: Readings = {},
  changed: ReachedBy = new Map(),
  named: ReachedBy = new Map(),
): Ledger {
  const current = new Set(
    [...reached.values()].flatMap(({ evaluations }) => [...evaluations].map(({ course }) => course)),
  )
  return Object.fromEntries(
    (Object.entries(crosswalk.subjects) as [Subject, SubjectLinks][]).map(([subject, links]) => {
      const ways = waysOf(crosswalk.id, subject, links, read, readings, reached)
      const waysBefore = waysOf(crosswalk.id, subject, links, read, readings, changed)
      const waysNamed = waysOf(crosswalk.id, subject, links, read, readings, named)
      const readHere = readings[crosswalk.id]?.subjects[subject] ?? {}
      /** The row, when courses without a current evaluation would cover the standard. */
      const waitsFor = (
        code: string,
        status: 'waiting' | 'written',
        ways: ReadonlyMap<string, Way[]>,
        then: ReachedBy,
        repeated: boolean,
      ): Row | undefined => {
        const row = rowOf(code, ways.get(code) ?? [], then, repeated)
        if (row.status !== 'full' && row.status !== 'full-helper') return undefined
        const waiting = row.shared
          .filter((key) => !done(reached.get(key)?.mark))
          .flatMap((key) => [...(then.get(key)?.courses ?? [])])
          .filter((id) => !current.has(id))
        return { code, status, shared: row.shared, waiting: [...new Set(waiting)].sort() }
      }
      const reasons = out[crosswalk.id]?.[subject] ?? {}
      const groups = groupsOf(links, readHere)
        .filter(({ own }) => own.length > 0)
        .map(({ grades, own, repeated }) => ({
          grades,
          rows: own.map((code): Row => {
            const reason = Object.hasOwn(reasons, code) ? reasons[code] : undefined
            if (reason) return { code, status: 'out', shared: [], reason }
            const row = rowOf(code, ways.get(code) ?? [], reached, repeated.includes(code))
            if (row.status === 'full' || row.status === 'full-helper') return row
            const later =
              waitsFor(code, 'waiting', waysBefore, changed, repeated.includes(code)) ??
              waitsFor(code, 'written', waysNamed, named, repeated.includes(code))
            if (later) return later
            const reading = Object.hasOwn(readHere, code) ? readHere[code]! : ({} as Reading)
            if ('only' in reading && row.status === 'unlinked')
              return { ...row, status: 'state-only', adds: reading.only }
            return 'adds' in reading && row.adds ? { ...row, adds: reading.adds } : row
          }),
        }))
      return [subject, groups]
    }),
  )
}

export type Counts = Partial<Record<Status, number>>
export const countOf = (groups: readonly LedgerGroup[]): Counts => {
  const counts: Counts = {}
  for (const { status } of groups.flatMap(({ rows }) => rows)) counts[status] = (counts[status] ?? 0) + 1
  return Object.fromEntries(ORDER.flatMap((status) => (counts[status] ? [[status, counts[status]]] : [])))
}

export const covered = ({ full = 0, 'full-helper': helper = 0 }: Counts) => full + helper

const crosswalkOf = (state: StateCode): Crosswalk => json(join(FOLDER, `crosswalk/${state}.json`))
export const outOfCount = (): Out => {
  const path = join(FOLDER, 'out.json')
  return existsSync(path) ? json(path) : {}
}
export const STATE_CODES = Object.keys(STATES) as StateCode[]

/** The ledger of every state with the published courses of today. */
export function allLedgers(): { reached: ReachedBy; ledgers: Map<StateCode, Ledger> } {
  const reached = reachedBy(evaluatedCourses())
  // One course may be changed and the next one not, so what was covered before takes both together.
  const before = [...evaluatedCourses(), ...evaluatedCourses(false, true)]
  const changed = reachedBy(before)
  const named = reachedBy([...before, ...namedByCourses()])
  const read = readLinks()
  const readings = stateReadings()
  const out = outOfCount()
  const ledgers = new Map(
    STATE_CODES.map((state) => [
      state,
      ledgerOf(crosswalkOf(state), reached, read, out, readings, changed, named),
    ]),
  )
  return { reached, ledgers }
}

/** `4.NF.A.1` or `4.NF.A.1 + 4.NF.A.2 + more`, where "more" is what the state adds. */
export const wordsOf = ({ shared, adds, waiting, reason }: Row, main?: string): string =>
  reason ??
  (waiting && `waits for ${waiting.join(', ')}`) ??
  [
    ...shared.map((key) => (main && key.startsWith(`${main} `) ? key.slice(main.length + 1) : key)),
    ...(adds ? [adds === true ? 'more' : `more: ${adds}`] : []),
  ].join(' + ')

/** The file of one state: its codes by grade and status, with the shared standards behind each. */
export const fileOf = ({ id, subjects }: Crosswalk, ledger: Ledger) => ({
  id,
  subjects: Object.fromEntries(
    (Object.entries(ledger) as [Subject, LedgerGroup[]][]).map(([subject, groups]) => {
      const { shared } = subjects[subject]!
      const listed = groups.map(({ grades, rows }) => ({
        grades,
        ...Object.fromEntries(
          ORDER.flatMap((status): [Status, string[] | Record<string, string>][] => {
            const mine = rows.filter((row) => row.status === status)
            if (mine.length === 0) return []
            if (status === 'full' || status === 'unlinked') return [[status, mine.map(({ code }) => code)]]
            return [[status, Object.fromEntries(mine.map((row) => [row.code, wordsOf(row, shared)]))]]
          }),
        ),
      }))
      const total = groups.reduce((sum, { rows }) => sum + rows.length, 0)
      return [subject, { shared, total, counts: countOf(groups), grades: listed }]
    }),
  ),
})

/** The work the other way round: a shared standard that is not covered, and what covering it would do. */
export interface Work {
  shared: string
  now: 'part' | 'nothing'
  courses: string[]
  /** State standards that would be covered at once, and the number of states they belong to. */
  closes: number
  states: number
  /** State standards that need this and something else. */
  helps: number
}
export function workOf(ledgers: ReadonlyMap<StateCode, Ledger>, reached: ReachedBy): Work[] {
  const work = new Map<string, { closes: number; helps: number; states: Set<StateCode> }>()
  for (const [state, ledger] of ledgers)
    for (const { status, shared, adds } of Object.values(ledger).flatMap((groups) =>
      groups.flatMap(({ rows }) => rows),
    )) {
      if (status !== 'deepen' && status !== 'both' && status !== 'no-course') continue
      const open = shared.filter((key) => !done(reached.get(key)?.mark))
      for (const key of open) {
        const entry = work.get(key) ?? { closes: 0, helps: 0, states: new Set() }
        if (open.length === 1 && !adds) {
          entry.closes++
          entry.states.add(state)
        } else entry.helps++
        work.set(key, entry)
      }
    }
  return [...work]
    .map(([shared, { closes, helps, states }]): Work => {
      const courses = [...(reached.get(shared)?.courses ?? [])].sort()
      return {
        shared,
        now: courses.length > 0 ? 'part' : 'nothing',
        courses,
        closes,
        states: states.size,
        helps,
      }
    })
    .sort(
      (a, b) =>
        b.closes - a.closes ||
        b.helps - a.helps ||
        a.shared.localeCompare(b.shared, 'en', { numeric: true }),
    )
}

const number = (value: number) => value.toLocaleString('en-US')
const share = (value: number, total: number) => {
  const percent = (100 * value) / total
  return percent > 0 && percent < 1 ? 'under 1%' : `${Math.round(percent)}%`
}
const table = (head: string[], rows: string[][]) =>
  [head, head.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |`).join('\n')

const stateTable = (rows: readonly { state: StateCode; counts: Counts; total: number }[]) =>
  table(
    [
      'State',
      'Standards',
      'Covered',
      'Course in part',
      'State asks for more',
      'Both',
      'No course',
      'Not read yet',
      'Other',
    ],
    rows.map(({ state, counts, total }) => {
      const { deepen = 0, 'state-adds': adds = 0, both = 0, 'no-course': none = 0, unlinked = 0 } = counts
      const rest = total - covered(counts) - deepen - adds - both - none - unlinked
      return [
        `[${STATES[state]}](gaps/${state}.json)`,
        number(total),
        `${number(covered(counts))} (${share(covered(counts), total)})`,
        ...[deepen, adds, both, none, unlinked, rest].map(number),
      ]
    }),
  )

/** The page with the sums and the widest work. */
export function summaryOf(ledgers: ReadonlyMap<StateCode, Ledger>, work: readonly Work[]): string {
  const groupsIn = (subject: Subject) => [...ledgers.values()].flatMap((ledger) => ledger[subject] ?? [])
  const subjects = FIRST_SUBJECTS
  const all = countOf(subjects.flatMap(groupsIn))
  const totalOf = (counts: Counts) => Object.values(counts).reduce((sum, count) => sum + count, 0)
  const bySubject = subjects.map((subject) => countOf(groupsIn(subject)))
  const states = [...ledgers].map(([state, ledger]) => {
    const counts = countOf(FIRST_SUBJECTS.flatMap((subject) => ledger[subject] ?? []))
    return { state, counts, total: totalOf(counts) }
  })
  const added = ADDED_SUBJECTS.map((subject) => ({
    subject,
    counts: countOf(groupsIn(subject)),
    rows: [...ledgers].flatMap(([state, ledger]) => {
      const counts = countOf(ledger[subject] ?? [])
      return ledger[subject] ? [{ state, counts, total: totalOf(counts) }] : []
    }),
    without: [...ledgers].filter(([, ledger]) => !ledger[subject]).map(([state]) => STATES[state]),
  }))
  return `# What is left to 100 percent

Every standard of every state in math, English, science and social studies has one status here. \`npm run standards:gaps\` writes this page and [the list of each state](gaps/) from the evaluations and the links, so do not edit them. What each status means, and what counts, is in [the guide](../state-alignment.md#what-counts-toward-100-percent). The count is our own. No state has approved it.

## All states together

${table(
  ['Status', 'What it means', ...subjects.map((subject) => AREA_NAMES[subject]), 'All', 'Share'],
  [
    ...ORDER.filter((status) => all[status]).map((status) => [
      `\`${status}\``,
      STATUSES[status],
      ...bySubject.map((counts) => number(counts[status] ?? 0)),
      number(all[status]!),
      share(all[status]!, totalOf(all)),
    ]),
    ['All', '', ...bySubject.map((counts) => number(totalOf(counts))), number(totalOf(all)), '100%'],
  ],
)}

## Subjects that joined later

Computing ([#1639](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1639)) and personal finance ([#1640](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/1640)) joined on December 31, 2026. They are not in the sums above, so the four first subjects keep their numbers. The states without a list are named in [the table of each subject](#every-state).

${table(
  ['Status', 'What it means', ...ADDED_SUBJECTS.flatMap((subject) => [AREA_NAMES[subject], 'Share'])],
  [
    ...ORDER.filter((status) => added.some(({ counts }) => counts[status])).map((status) => [
      `\`${status}\``,
      STATUSES[status],
      ...added.flatMap(({ counts }) => [
        number(counts[status] ?? 0),
        share(counts[status] ?? 0, totalOf(counts)),
      ]),
    ]),
    ['All', '', ...added.flatMap(({ counts }) => [number(totalOf(counts)), '100%'])],
  ],
)}

## The widest work

Covering one of these shared standards in full closes the most state standards at once. The whole list is in [work.json](gaps/work.json).

${table(
  ['Shared standard', 'Now', 'Courses', 'Closes', 'States'],
  work
    .slice(0, 40)
    .map(({ shared, now, courses, closes, states }) => [
      shared,
      now === 'part' ? 'In part' : 'No course',
      courses.join(', ') || 'None',
      number(closes),
      `${states}`,
    ]),
)}

## Every state

Do not rank states by these numbers. States cut their standards into pieces of different size.

${stateTable(states)}

${added
  .map(
    ({ subject, rows, without }) => `### ${AREA_NAMES[subject]}

We have no list for ${listed(without)}. Either the state has none, or our tools could not open its document. The page of each state says which.

${stateTable(rows)}`,
  )
  .join('\n\n')}
`
}

/** The open rows of one state, for a person or a team that wants to close them. */
/** What each course lacks of a standard, in the words of its evaluation. */
export type Missing = ReadonlyMap<string, readonly string[]>
export function missingOf(
  results: readonly {
    course: string
    coverage: { framework: string; code: string; coverage: string; missing?: string }[]
    alsoTeaches: { framework: string; code: string; coverage: string; note?: string }[]
  }[],
): Missing {
  const found = new Map<string, string[]>()
  for (const { course, coverage, alsoTeaches } of results)
    for (const one of [...coverage, ...alsoTeaches]) {
      if (one.coverage === 'full') continue
      const says = ('missing' in one && one.missing) || ('note' in one && one.note)
      const key = keyOf(one.framework, one.code)
      if (says) found.set(key, [...(found.get(key) ?? []), `${course}: ${says}`])
    }
  return found
}

export function listOf(
  ledger: Ledger,
  reached: ReachedBy,
  subject?: string,
  grade?: number,
  missing: Missing = new Map(),
): string[] {
  const name = (grades: readonly number[]) => grades.map((one) => (one === 0 ? 'K' : one)).join(', ')
  return (Object.entries(ledger) as [Subject, LedgerGroup[]][])
    .filter(([id]) => !subject || id === subject)
    .flatMap(([id, groups]) => [
      '',
      `${AREA_NAMES[id]}: ${Object.entries(countOf(groups))
        .map(([status, count]) => `${count} ${status}`)
        .join(', ')}`,
      ...groups
        .filter(({ grades }) => grade === undefined || grades.includes(grade))
        .flatMap(({ grades, rows }) => {
          const open = rows.filter(({ status }) => status !== 'full' && status !== 'full-helper')
          if (open.length === 0) return []
          return [
            `  Grade ${name(grades)}: ${open.length} of ${rows.length} open`,
            ...open.flatMap((row) => {
              const courses = [
                ...new Set(row.shared.flatMap((key) => [...(reached.get(key)?.courses ?? [])])),
              ]
              const why = [wordsOf(row), courses.join(', ')].filter(Boolean).join(' | ')
              return [
                `    ${row.status.padEnd(11)} ${row.code}${why && `  ${why}`}`,
                // What an old evaluation lacked says nothing about a course that was changed since.
                ...(row.waiting ? [] : row.shared)
                  .filter((key) => !done(reached.get(key)?.mark))
                  .flatMap((key) => (missing.get(key) ?? []).map((text) => `        ${key} in ${text}`)),
              ]
            }),
          ]
        }),
    ])
}

const HISTORY = join(FOLDER, 'history.json')
/** The counts of one day. `why` explains every state that covers less than in the line before. */
export interface HistoryLine {
  date: string
  why?: string
  /** The four first subjects together. */
  states: Partial<Record<StateCode, Counts>>
  /** Each subject that joined later. */
  added?: Partial<Record<Subject, Partial<Record<StateCode, Counts>>>>
}
export const readHistory = (): HistoryLine[] => (existsSync(HISTORY) ? json(HISTORY) : [])
export const lineOf = (ledgers: ReadonlyMap<StateCode, Ledger>, date: string): HistoryLine => ({
  date,
  states: Object.fromEntries(
    [...ledgers].map(([state, ledger]) => [
      state,
      countOf(FIRST_SUBJECTS.flatMap((subject) => ledger[subject] ?? [])),
    ]),
  ),
  added: Object.fromEntries(
    ADDED_SUBJECTS.map((subject) => [
      subject,
      Object.fromEntries(
        [...ledgers].flatMap(([state, ledger]) =>
          ledger[subject] ? [[state, countOf(ledger[subject])]] : [],
        ),
      ),
    ]),
  ),
})
const waitingIn = (ledgers: ReadonlyMap<StateCode, Ledger>): string[] => {
  const rows = [...ledgers.values()].flatMap((ledger) =>
    Object.values(ledger).flatMap((groups) => groups.flatMap(({ rows }) => rows)),
  )
  return [
    ...new Set(rows.flatMap(({ status, waiting = [] }) => (status === 'waiting' ? waiting : []))),
  ].sort()
}

/** The counts of a state, one for the four first subjects and one for each that joined later. */
const partsOf = ({ states, added = {} }: HistoryLine, state: StateCode): Counts[] => [
  states[state] ?? {},
  ...ADDED_SUBJECTS.map((subject) => added[subject]?.[state] ?? {}),
]
/** States that cover fewer standards in the second line than in the first. */
export const dropsBetween = (before: HistoryLine, now: HistoryLine): StateCode[] =>
  STATE_CODES.filter((state) => {
    const last = partsOf(before, state)
    return partsOf(now, state).some((counts, i) => covered(counts) < covered(last[i]!))
  })

/**
 * The history with the line of today. A drop needs a reason. When all of it comes from courses that were changed and
 * wait for a new evaluation, the script knows the reason itself. Otherwise somebody has to give it.
 */
export function nextHistory(
  lines: readonly HistoryLine[],
  now: HistoryLine,
  waiting: readonly string[] = [],
  why?: string,
): HistoryLine[] {
  const last = lines.at(-1)
  if (!last) return [now]
  const drops = dropsBetween(last, now)
  if (drops.length > 0) {
    const onlyWaiting = drops.every((state) => {
      const before = partsOf(last, state)
      return partsOf(now, state).every(
        (counts, i) => covered(counts) + (counts.waiting ?? 0) >= covered(before[i]!),
      )
    })
    const reason = why ?? (onlyWaiting && `Changed and waiting for a new evaluation: ${waiting.join(', ')}`)
    if (!reason)
      throw new Error(
        `These states cover less than on ${last.date}: ${drops.join(', ')}. If that is right, say why: npm run standards:gaps -- --why "…"`,
      )
    return [...lines, { ...now, why: reason }]
  }
  const same = JSON.stringify([last.states, last.added]) === JSON.stringify([now.states, now.added])
  if (same) return [...lines]
  // Several steps up on one day are one line. A line with a reason stays as it is.
  return last.date === now.date && !last.why ? [...lines.slice(0, -1), now] : [...lines, now]
}

const pretty = (value: unknown) => format(JSON.stringify(value), { parser: 'json', printWidth: 108 })

/** Every file of the ledger, by its path in docs/quality/state-alignment. */
export async function ledgerFiles(): Promise<Map<string, string>> {
  const { reached, ledgers } = allLedgers()
  const work = workOf(ledgers, reached)
  const files = new Map<string, string>()
  for (const [state, ledger] of ledgers)
    files.set(`gaps/${state}.json`, await pretty(fileOf(crosswalkOf(state), ledger)))
  files.set('gaps/work.json', await pretty(work))
  files.set('gaps.md', await format(summaryOf(ledgers, work), { parser: 'markdown', printWidth: 108 }))
  return files
}

export async function writeLedger(why?: string): Promise<number> {
  mkdirSync(GAPS, { recursive: true })
  const files = await ledgerFiles()
  for (const [path, text] of files) writeFileSync(join(FOLDER, path), text)
  const { ledgers } = allLedgers()
  const day = new Date().toISOString().slice(0, 10)
  const lines = nextHistory(readHistory(), lineOf(ledgers, day), waitingIn(ledgers), why)
  writeFileSync(HISTORY, await pretty(lines))
  return STATE_CODES.length
}

if (import.meta.main) {
  const [state, subject, grade] = process.argv.slice(2).filter((one) => one !== '--missing')
  if (state && state !== '--why') {
    if (!STATE_CODES.includes(state as StateCode)) throw new Error(`"${state}" is not a state, such as tx`)
    const { reached, ledgers } = allLedgers()
    const asked = grade === undefined ? undefined : grade === 'K' ? 0 : Number(grade)
    const missing = process.argv.includes('--missing')
      ? missingOf(
          readdirSync(join(FOLDER, 'courses'))
            .map((file) => json(join(FOLDER, 'courses', file)))
            .filter(({ guide }) => guide !== 'trial'),
        )
      : undefined
    console.log(listOf(ledgers.get(state as StateCode)!, reached, subject, asked, missing).join('\n'))
  } else console.log(`Wrote the ledger of ${await writeLedger(state && subject)} states.`)
}
