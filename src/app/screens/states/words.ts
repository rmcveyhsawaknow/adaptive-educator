// Puts the facts about a state into words. Pure, so it runs in tests.
import type { CoverageCount, Need, StandardsLeft } from '../../../schema/content-index.ts'
import type { StateFacts } from '../../../schema/states.ts'
import type { DiplomaArea, StateCode, StateSubject } from '../../../schema/state-names.ts'

type Found<T> = Extract<T, { status: 'found' }>
export type StateDocument = Found<StateFacts['standards'][StateSubject]>['documents'][number]
export type StateTest = Found<StateFacts['tests']>['tests'][number]
export type Diploma = Found<StateFacts['graduation']>['diplomas'][number]

export const AREA_NAMES: Record<DiplomaArea, string> = {
  math: 'Math',
  ela: 'English',
  science: 'Science',
  'social-studies': 'Social studies',
  arts: 'Arts',
  computing: 'Computing',
  practical: 'Career and technical education',
  'health-pe': 'Health and physical education',
  languages: 'Languages',
  'personal-finance': 'Personal finance',
  electives: 'Courses the student chooses',
  other: 'Other',
}

export const GRADE_BANDS = { 'K-2': [0, 2], '3-5': [3, 5], '6-8': [6, 8], '9-12': [9, 12] } as const
export type GradeChoice = 'all' | keyof typeof GRADE_BANDS

/** Something without grades fits every choice, because hiding it could hide what a parent looks for. */
export function fitsGrades(grades: readonly number[] | undefined, choice: GradeChoice): boolean {
  if (choice === 'all' || !grades) return true
  const [from, to] = GRADE_BANDS[choice]
  return grades.some((grade) => grade >= from && grade <= to)
}

export const listed = (words: readonly string[], last = 'and') =>
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} ${last} ${words.at(-1)}`

/** Such as "kindergarten to grade 2" or "grades 3 to 8 and 11". */
export function gradesInWords(grades: readonly number[]): string {
  const runs: [from: number, to: number][] = []
  for (const grade of [...grades].sort((a, b) => a - b)) {
    const run = runs.at(-1)
    if (run?.[1] === grade - 1) run[1] = grade
    else runs.push([grade, grade])
  }
  const words: string[] = []
  if (runs[0]?.[0] === 0) {
    const [, to] = runs.shift()!
    words.push(to === 0 ? 'kindergarten' : `kindergarten to grade ${to}`)
  }
  const numbered = runs.flatMap(([from, to]) =>
    to - from < 2 ? [...new Set([`${from}`, `${to}`])] : [`${from} to ${to}`],
  )
  if (numbered.length)
    words.push(`${runs.length === 1 && runs[0][0] === runs[0][1] ? 'grade' : 'grades'} ${listed(numbered)}`)
  return listed(words)
}

/** School years start in August and end in June, give or take some weeks. */
const fall = (year: number) => new Date(year, 7, 1)
const spring = (year: number) => new Date(year, 6, 1)
const isAhead = (day: Date, now: Date) => day > now

export const capital = (text: string) => text[0].toUpperCase() + text.slice(1)

/** What a document says about itself, one sentence for each fact. */
export function aboutDocument(facts: StateDocument, now = new Date()): string[] {
  const { grades, adopted, inUse, until, relation, basedOn = [], basedOnOther = [], codeExample } = facts
  const shared = listed([...basedOn, ...basedOnOther])
  return [
    grades && `${capital(gradesInWords(grades))}.`,
    relation === 'own' && 'Written by the state itself.',
    relation === 'adopted' && `The same as: ${shared}.`,
    relation === 'adapted' && `Based on: ${shared}. The state made changes.`,
    adopted && `Adopted in ${adopted}.`,
    inUse &&
      `Schools ${isAhead(fall(inUse), now) ? 'start to use it in' : 'have used it since'} fall ${inUse}.`,
    until && `Its use ${isAhead(spring(until), now) ? 'ends' : 'ended'} in spring ${until}.`,
    codeExample && `A code looks like this: ${codeExample}`,
  ].filter((text) => typeof text === 'string')
}

/** Who takes a test, and when. */
export function whoTakes({ subjects, grades, courses, once }: StateTest): string {
  const who = [
    grades &&
      (once
        ? `once, in grade ${listed(
            grades.map((grade) => `${grade}`),
            'or',
          )}`
        : gradesInWords(grades)),
    once && !grades && 'once',
    courses && `at the end of ${listed(courses, courses.length > 1 ? 'or' : 'and')}`,
  ].filter((text) => typeof text === 'string')
  return `${listed(subjects.map((subject) => AREA_NAMES[subject]))}: ${who.join(', and ')}`
}

const FIELDS: Record<string, string> = {
  grades: 'the grades',
  adopted: 'the year it was adopted',
  inUse: 'when schools have to use it',
  codeExample: 'its codes',
  relation: 'whether it builds on shared standards',
  schoolYear: 'the school year',
  classOf: 'which students it is for',
  unit: 'what the amounts are counted in',
  total: 'the total',
  subjects: 'the amount for each subject',
  test: 'whether a test has to be passed',
}
const fieldsInWords = (fields: readonly string[]) => listed(fields.map((field) => FIELDS[field] ?? field))
export const notFoundInWords = (missing: readonly string[] | undefined) =>
  missing && `We did not find on the state’s pages: ${fieldsInWords(missing)}.`
/** What the state leaves open, so that a gap is not taken for "none". */
export const notSetInWords = (notSet: readonly string[] | undefined) =>
  notSet && `The state gives no single answer for: ${fieldsInWords(notSet)}. Ask your school.`

/** Whether a test is still given, and when it ends. */
export const endOfTest = ({ until }: StateTest, now = new Date()) =>
  until &&
  (isAhead(spring(until), now)
    ? `Given for the last time in spring ${until}.`
    : `This test has ended. It was given for the last time in spring ${until}.`)

/** The first students the rules of a diploma are for. Newer rules can follow, and then these end. */
export function whoGraduates({ classOf, enteringGrade9 }: Diploma) {
  if (enteringGrade9) {
    const usual = classOf ? ` Most of them graduate in ${classOf}.` : ''
    return `The first students with these rules start grade 9 in fall ${enteringGrade9}.${usual}`
  }
  return classOf && `The first students with these rules graduate in ${classOf}.`
}

const UNITS = { credits: 'credit', years: 'year', courses: 'course' }
export const amountInWords = (amount: number, unit: Diploma['unit']) =>
  unit ? `${amount} ${amount === 1 ? UNITS[unit] : unit}` : `${amount}`

export function testRule({ test, testNote }: Diploma): string | undefined {
  const rule = {
    required: 'A test has to be passed.',
    'one-of-several': 'Passing a test is one of several ways to meet the rules.',
    none: 'No test has to be passed.',
  }
  return [test && rule[test], testNote].filter(Boolean).join(' ') || undefined
}

export const dayInWords = (day: string) =>
  new Date(`${day}T12:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

/** Standards and tests change from year to year, so a fact is old after a year. */
export function isOld(day: string, now = new Date()): boolean {
  const limit = new Date(`${day}T12:00`)
  limit.setFullYear(limit.getFullYear() + 1)
  return now > limit
}

/** Every fact with the day it was read, and the place where it stands in the file. */
export function* datedFacts(
  value: unknown,
  path = '',
): Generator<{ path: string; checked: string; source?: string }> {
  if (Array.isArray(value)) {
    for (const [i, entry] of value.entries()) yield* datedFacts(entry, `${path}[${i}]`)
  } else if (value && typeof value === 'object') {
    const { checked, source } = value as { checked?: unknown; source?: string }
    if (typeof checked === 'string') yield { path, checked, source }
    for (const [key, entry] of Object.entries(value))
      yield* datedFacts(entry, path ? `${path}.${key}` : key)
  }
}

/** The day of the oldest fact, when it is older than a year. */
export function oldestDay(facts: StateFacts, now = new Date()): string | undefined {
  const [oldest] = [...datedFacts(facts)].map(({ checked }) => checked).sort()
  return oldest && isOld(oldest, now) ? oldest : undefined
}

/** Tests that share a page, a note and their dates, so that these are said once. */
export function groupTests(tests: readonly StateTest[]): StateTest[][] {
  const groups = new Map<string, StateTest[]>()
  for (const test of tests) {
    const { link, source, checked, schoolYear, until, note, missing } = test
    const key = JSON.stringify([link, source, checked, schoolYear, until, note, missing])
    groups.set(key, [...(groups.get(key) ?? []), test])
  }
  return [...groups.values()]
}

export type CoverageWord = 'covered' | 'part' | 'missing' | 'unchecked'
export const COVERAGE_WORDS: Record<CoverageWord, string> = {
  covered: 'Covered',
  part: 'Partly',
  missing: 'Not covered yet',
  unchecked: 'Not checked',
}

export interface CoverageSum {
  total: number
  covered: number
  /** Covered with a task that a helper checks. */
  helper?: number
  part: number
  missing: number
}
export const sumCoverage = (entries: readonly CoverageCount[]): CoverageSum =>
  entries.reduce(
    (sum, { total, covered, helper = 0, part, missing, untaught = 0 }) => ({
      total: sum.total + total,
      covered: sum.covered + covered,
      helper: (sum.helper ?? 0) + helper,
      part: sum.part + part,
      missing: sum.missing + missing.length + untaught,
    }),
    { total: 0, covered: 0, helper: 0, part: 0, missing: 0 },
  )

/**
 * One word for some standards. A code nobody compared never counts as missing. With `complete` false, some grades were
 * not compared at all, so nothing can be called wholly covered or wholly missing.
 */
export function coverageWord(
  { total, covered, helper = 0, part, missing }: CoverageSum,
  complete = true,
): CoverageWord {
  if (complete && total > 0 && covered + helper === total) return 'covered'
  if (complete && total > 0 && missing === total) return 'missing'
  return covered + helper + part > 0 ? 'part' : 'unchecked'
}

export function coverageInWords({ total, covered, helper = 0, part, missing }: CoverageSum): string {
  if (covered + helper + part + missing === 0) return 'We have not compared this yet.'
  const rest = total - covered - helper - part - missing
  const parts = [
    `${covered} of ${total} state standards covered`,
    helper > 0 && `${helper} covered with a helper`,
    part > 0 && `${part} in part`,
    missing > 0 && `${missing} not covered yet`,
    rest > 0 && `${rest} not checked yet`,
  ].filter((text) => typeof text === 'string')
  return `${parts.join(', ')}.`
}

const EVERY_GRADE = Array.from({ length: 13 }, (_, grade) => grade)
/** Grades the state has standards for and nobody compared. A document that does not name its grades may have them all. */
export function gradesNotCompared(
  documents: readonly Pick<StateDocument, 'grades'>[],
  entries: readonly Pick<CoverageCount, 'grades'>[],
  choice: GradeChoice,
): number[] {
  const asked = new Set(documents.flatMap(({ grades }) => grades ?? EVERY_GRADE))
  const compared = new Set(entries.flatMap(({ grades }) => grades))
  return EVERY_GRADE.filter(
    (grade) => asked.has(grade) && !compared.has(grade) && fitsGrades([grade], choice),
  )
}
/** Leaves out groups that only say how many standards were not compared. */
export const comparedOnly = <
  T extends Pick<CoverageCount, 'covered' | 'helper' | 'part' | 'missing' | 'untaught'>,
>(
  entries: readonly T[],
): T[] =>
  entries.filter(
    ({ covered, helper = 0, part, missing, untaught = 0 }) =>
      covered + helper + part + missing.length + untaught > 0,
  )
/** Whether some standards are for grades on both sides of the choice. They count in full on each side. */
export const reachesBeyond = (entries: readonly Pick<CoverageCount, 'grades'>[], choice: GradeChoice) =>
  choice !== 'all' && entries.some(({ grades }) => grades.some((grade) => !fitsGrades([grade], choice)))

type Left = NonNullable<NonNullable<StandardsLeft[StateCode]>[StateSubject]>

/** What each kind of gap asks for, after its number. The state itself is named where it alone asks for something. */
const NEEDS: Record<Need, (one: boolean, state: string) => string> = {
  deepen: (one) => `${one ? 'needs' : 'need'} a course that goes deeper`,
  'state-adds': (one, state) => `${one ? 'needs' : 'need'} a part that ${state} adds`,
  both: (one, state) => `${one ? 'needs' : 'need'} a deeper course and a part that ${state} adds`,
  'no-course': (one) => `${one ? 'needs' : 'need'} a new course`,
  'state-only': (one, state) =>
    `${one ? 'is' : 'are'} asked by ${state} in its own way and ${one ? 'needs' : 'need'} a lesson for it`,
  unlinked: () => 'nobody has read yet',
  waiting: (one) => `${one ? 'waits' : 'wait'} for a new check of a changed course`,
  written: (one) => `${one ? 'has' : 'have'} a new lesson that we still have to check`,
  repeated: (one) =>
    `${one ? 'shares its' : 'share their'} code with other standards, so we cannot count ${one ? 'it' : 'them'} as covered`,
  out: () => 'left the count for a reason that our report gives',
}
const ORDER = Object.keys(NEEDS) as Need[]

/** How many standards are left for the grades, out of how many, and what they need, largest number first. */
export function leftFor(groups: Left, grades: GradeChoice, state: string) {
  const mine = groups.filter((group) => fitsGrades(group.grades, grades))
  const counts = ORDER.map(
    (need) => [need, mine.reduce((sum, { left }) => sum + (left[need] ?? 0), 0)] as const,
  )
    .filter(([, count]) => count > 0)
    .sort(([, a], [, b]) => b - a)
  return {
    total: mine.reduce((sum, group) => sum + group.total, 0),
    left: counts.reduce((sum, [, count]) => sum + count, 0),
    needs: counts.map(([need, count]) => `${count} ${NEEDS[need](count === 1, state)}`),
  }
}
