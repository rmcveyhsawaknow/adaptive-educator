// The counts of the state report (scripts/build-state-report.ts) in the form that the page "Standards and alignment"
// of the app reads. The report and the page both take their sums from here, so they cannot say different things.
import type { AlignmentReport, StandardsCount } from '../src/schema/content-index.ts'
import { STATES, type StateCode, type StateSubject } from '../src/schema/state-names.ts'
import type { Report } from './build-state-report.ts'

/** The subjects that nearly every state has standards and tests for. */
export const MAIN_SUBJECTS = [
  'math',
  'ela',
  'science',
  'social-studies',
] as const satisfies readonly StateSubject[]

/** All grade bands of a subject together. */
export const sum = (
  bands: Partial<Record<string, StandardsCount>> | undefined,
): StandardsCount | undefined =>
  bands &&
  Object.values(bands).reduce<StandardsCount>(
    (all, one) => (one ? [all[0] + one[0], all[1] + one[1], all[2] + one[2]] : all),
    [0, 0, 0],
  )

/** What is covered today, out of the same codes as with all courses. */
export const within = (
  some: StandardsCount | undefined,
  all: StandardsCount | undefined,
): StandardsCount | undefined => all && [some?.[0] ?? 0, some?.[1] ?? 0, all[2]]

/** What the published courses cover of a subject in one state. */
export const today = ({ states }: Report, state: StateCode, subject: StateSubject) =>
  within(sum(states[state].today[subject]), sum(states[state].all[subject]))

/** The shares, in percent, of the state in the middle, so that no state's way of cutting its standards decides. */
export function middle(report: Report, subject: StateSubject): { full: number; part: number } {
  const counts = (Object.keys(STATES) as StateCode[])
    .map((state) => today(report, state, subject))
    .filter((count) => count !== undefined)
  const share = (index: 0 | 1) => {
    const sorted = counts.map((count) => (100 * count[index]) / count[2]).sort((a, b) => a - b)
    return Math.round(sorted[Math.floor(sorted.length / 2)] ?? 0)
  }
  return { full: share(0), part: share(1) }
}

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
