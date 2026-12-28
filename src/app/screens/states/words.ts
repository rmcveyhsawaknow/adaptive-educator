// Puts the facts about a state into words. Pure, so it runs in tests.
import type { StateFacts } from '../../../schema/states.ts'
import type { DiplomaArea, StateSubject } from '../../../schema/state-names.ts'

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

const capital = (text: string) => text[0].toUpperCase() + text.slice(1)

/** What a document says about itself, one sentence for each fact. */
export function aboutDocument(facts: StateDocument): string[] {
  const { grades, adopted, inUse, until, relation, basedOn = [], basedOnOther = [], codeExample } = facts
  const shared = listed([...basedOn, ...basedOnOther])
  return [
    grades && `${capital(gradesInWords(grades))}.`,
    relation === 'own' && 'Written by the state itself.',
    relation === 'adopted' && `The same as: ${shared}.`,
    relation === 'adapted' && `Based on: ${shared}. The state made changes.`,
    adopted && `Adopted in ${adopted}.`,
    inUse && `Schools use it from fall ${inUse}${until ? ` to spring ${until}` : ''}.`,
    !inUse && until && `In use until spring ${until}.`,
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
    courses && `at the end of ${listed(courses, courses.length > 1 ? 'or' : 'and')}`,
  ].filter((text) => typeof text === 'string')
  return `${listed(subjects.map((subject) => AREA_NAMES[subject]))}: ${who.join(', and ')}`
}

const MISSING: Record<string, string> = {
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
export const notFoundInWords = (missing: readonly string[] | undefined) =>
  missing &&
  `We did not find on the state’s pages: ${listed(missing.map((field) => MISSING[field] ?? field))}.`

/** Whom the rules of a diploma are for. */
export function whoGraduates({ classOf, enteringGrade9 }: Diploma): string | undefined {
  const from = enteringGrade9 && `who start grade 9 in fall ${enteringGrade9} or later`
  const out = classOf && `who graduate in ${classOf} or later`
  if (from && out) return `For students ${from}. Most of them graduate in ${classOf} or later.`
  return from || out ? `For students ${from || out}.` : undefined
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
