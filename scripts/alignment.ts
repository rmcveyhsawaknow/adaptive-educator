// The counts of the state report (scripts/build-state-report.ts) in the form that the page "Standards and alignment"
// of the app reads. The report and the page both take their sums from here, so they cannot say different things.
import type { AlignmentReport, Need, StandardsCount, StandardsLeft } from '../src/schema/content-index.ts'
import { STATES, type StateCode, type StateSubject } from '../src/schema/state-names.ts'
import type { Report } from './build-state-report.ts'

/** The subjects that nearly every state has standards and tests for. */
export const MAIN_SUBJECTS = [
  'math',
  'ela',
  'science',
  'social-studies',
] as const satisfies readonly StateSubject[]

const helped = (count: StandardsCount | undefined) => count?.[3] ?? 0
/** A count. Its last number is there only when a helper checks something. */
export const countWith = (covered: number, part: number, total: number, helper: number): StandardsCount =>
  helper > 0 ? [covered, part, total, helper] : [covered, part, total]

/** All grade bands of a subject together. */
export const sum = (
  bands: Partial<Record<string, StandardsCount>> | undefined,
): StandardsCount | undefined =>
  bands &&
  Object.values(bands).reduce<StandardsCount>(
    (all, one) =>
      one ? countWith(all[0] + one[0], all[1] + one[1], all[2] + one[2], helped(all) + helped(one)) : all,
    [0, 0, 0],
  )

/** What is covered today, out of the same codes as with all courses. */
export const within = (
  some: StandardsCount | undefined,
  all: StandardsCount | undefined,
): StandardsCount | undefined => all && countWith(some?.[0] ?? 0, some?.[1] ?? 0, all[2], helped(some))

/** What the published courses cover of a subject in one state. */
export const today = ({ states }: Report, state: StateCode, subject: StateSubject) =>
  within(sum(states[state].today[subject]), sum(states[state].all[subject]))

/** The shares, in percent, of the state in the middle, so that no state's way of cutting its standards decides. */
export function middle(
  report: Report,
  subject: StateSubject,
): { full: number; helper: number; part: number } {
  const counts = (Object.keys(STATES) as StateCode[])
    .map((state) => today(report, state, subject))
    .filter((count) => count !== undefined)
  const share = (index: 0 | 1 | 3) => {
    const sorted = counts.map((count) => (100 * (count[index] ?? 0)) / count[2]).sort((a, b) => a - b)
    return Math.round(sorted[Math.floor(sorted.length / 2)] ?? 0)
  }
  return { full: share(0), helper: share(3), part: share(1) }
}

/** A state in the ledger, docs/quality/state-alignment/gaps/. */
interface StateLedger {
  id: StateCode
  subjects: Partial<
    Record<
      StateSubject,
      { grades: ({ grades: number[] } & Record<string, string[] | Record<string, string>>)[] }
    >
  >
}

/** How many standards of each state need what. The codes stay in the ledger. */
export const buildLeft = (ledgers: readonly StateLedger[]): StandardsLeft =>
  Object.fromEntries(
    ledgers.map(({ id, subjects }) => [
      id,
      Object.fromEntries(
        Object.entries(subjects).map(([subject, { grades: groups }]) => [
          subject,
          groups.map(({ grades, ...lists }) => {
            const counts = Object.entries(lists).map(
              ([need, codes]) => [need, Object.keys(codes).length] as const,
            )
            return {
              grades,
              total: counts.reduce((all, [, count]) => all + count, 0),
              left: Object.fromEntries(
                counts.filter(([need]) => need !== 'full' && need !== 'full-helper'),
              ) as Partial<Record<Need, number>>,
            }
          }),
        ]),
      ),
    ]),
  )

export function buildAlignment(report: Report): AlignmentReport {
  const { written, published, programs, groups } = report
  return {
    written,
    published,
    programs,
    groups: groups.map(({ name, courses, full, codes }) => ({ name, courses, full, codes })),
    middle: MAIN_SUBJECTS.map((subject) => ({ subject, ...middle(report, subject) })),
    states: (Object.keys(STATES) as StateCode[]).map((id) => ({
      id,
      counts: MAIN_SUBJECTS.map((subject) => today(report, id, subject) ?? null),
    })),
  }
}
