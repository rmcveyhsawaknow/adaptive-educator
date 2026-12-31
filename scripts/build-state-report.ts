// Writes the report on how our courses fit each US state (#356): docs/quality/state-alignment/report.md and one page
// for each state in docs/quality/state-alignment/states/.
//   node scripts/build-state-report.ts
// It also writes the ledger of what is left (standards-gaps.ts), so that both come from the same evaluations.
// It counts what the evaluations and the state facts say, keeps the counts in report.json, and builds the pages from
// that file and the state facts. So the text cannot name a number that the data does not have.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { format } from 'prettier'
import {
  aboutDocument,
  AREA_NAMES,
  GRADE_BANDS,
  listed,
  whoTakes,
} from '../src/app/screens/states/words.ts'
import type { StandardsCount as Count } from '../src/schema/content-index.ts'
import type { Coverage } from '../src/schema/coverage.ts'
import { STATE_SUBJECTS, STATES, type StateCode, type StateSubject } from '../src/schema/state-names.ts'
import type { StateFacts } from '../src/schema/states.ts'
import { countWith, MAIN_SUBJECTS, middle, sum, within } from './alignment.ts'
import { coverageFor, evaluatedCourses, readLinks, stateReadings } from './build-coverage.ts'
import { ADDED_SUBJECTS, covered, readHistory, writeLedger, type HistoryLine } from './standards-gaps.ts'

const ROOT = join(import.meta.dirname, '..')
const FOLDER = join(ROOT, 'docs/quality/state-alignment')
const ISSUES = 'https://github.com/rmcveyhsawaknow/adaptive-educator/issues/'
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'))

type Band = keyof typeof GRADE_BANDS
const BANDS = Object.keys(GRADE_BANDS) as Band[]
/** Standards for grades of more than one band, such as one list for all grades. */
const ACROSS = 'More than one band'
type Counts = Partial<Record<StateSubject, Partial<Record<Band | typeof ACROSS, Count>>>>
interface Group {
  name: string
  page: string
  courses: number
  published: number
  /** Courses with at least one wrong statement, answer or lab. */
  wrong: number
  /** Courses with a mistake that stops a release. */
  stops: number
  /** Courses whose final check can be passed with every question on one skill wrong. */
  gap: number
  full: number
  codes: number
}
export interface Report {
  written: string
  published: number
  evaluated: number
  outdated: string[]
  /** Career programs that the trades courses were compared with. */
  programs: number
  groups: Group[]
  states: Record<StateCode, { today: Counts; all: Counts; compared: number }>
}

const GROUPS = [
  ['Kindergarten to grade 2', 'k-2'],
  ['Grades 3 to 5', '3-5'],
  ['Grades 6 to 8', '6-8'],
  ['Grades 9 to 12', '9-12'],
  ['Trades', 'trades'],
] as const

/** The counts of one state by subject and grade band. An entry that reaches beyond one band is counted by itself. */
export function countsOf(coverage: Coverage | undefined): Counts {
  const counts: Counts = {}
  for (const [subject, entries] of Object.entries(coverage?.subjects ?? {}) as [
    StateSubject,
    NonNullable<Coverage['subjects'][StateSubject]>,
  ][])
    for (const { grades, covered, helper = [], part, total } of entries) {
      const band =
        BANDS.find((name) =>
          grades.every((grade) => grade >= GRADE_BANDS[name][0] && grade <= GRADE_BANDS[name][1]),
        ) ?? ACROSS
      const bands = (counts[subject] ??= {})
      const [all, some, sum, helped = 0] = bands[band] ?? [0, 0, 0]
      bands[band] = countWith(all + covered.length, some + part.length, sum + total, helped + helper.length)
    }
  return counts
}

function collect(): Report {
  const results = readdirSync(join(FOLDER, 'courses')).map((file) => json(join(FOLDER, 'courses', file)))
  const read = readLinks()
  const readings = stateReadings()
  const today = evaluatedCourses()
  const all = evaluatedCourses(true)
  const current = new Set(all.map(({ course }) => course))
  const groups = GROUPS.map(([name, page]) => {
    const text = readFileSync(join(FOLDER, `${page}.md`), 'utf8')
    const ids = new Set(
      [...text.matchAll(/^\| \[[a-z0-9-]+\]\(courses\/([a-z0-9-]+)\.json\)/gm)].map((m) => m[1]),
    )
    const mine = results.filter(({ course }) => ids.has(course))
    const rating = (result: (typeof mine)[number], question: string) =>
      result.ratings.find((one: { question: string }) => one.question === question)?.rating
    const codes = mine.flatMap(({ coverage }) => coverage as { coverage: string }[])
    return {
      name,
      page,
      courses: mine.length,
      published: mine.filter(
        ({ course }) => json(join(ROOT, 'content/courses', course, 'course.json')).status === 'published',
      ).length,
      wrong: mine.filter((result) => rating(result, 'S1') <= 1).length,
      stops: mine.filter(({ mistakes }) =>
        mistakes.some(({ serious }: { serious: string }) => serious === 'stops release'),
      ).length,
      gap: mine.filter((result) => rating(result, 'X3') <= 1).length,
      full: codes.filter(({ coverage }) => coverage === 'full').length,
      codes: codes.length,
    }
  })
  return {
    written: new Date().toISOString().slice(0, 10),
    published: today.length,
    evaluated: all.length,
    outdated: results.map(({ course }) => course as string).filter((course) => !current.has(course)),
    programs: json(join(FOLDER, 'career-programs.json')).programs.length,
    groups,
    states: Object.fromEntries(
      (Object.keys(STATES) as StateCode[]).map((state) => [
        state,
        {
          today: countsOf(coverageFor(state, today, read, readings)),
          all: countsOf(coverageFor(state, all, read, readings)),
          compared: results.filter(({ tests }) =>
            tests.some((test: { state: string }) => test.state === state),
          ).length,
        },
      ]),
    ) as Report['states'],
  }
}

const cell = (text: string) => text.replaceAll('|', '\\|').replaceAll('*', '\\*')
const table = (head: string[], rows: string[][]) =>
  [
    `| ${head.join(' | ')} |`,
    `|${' --- |'.repeat(head.length)}`,
    ...rows.map((row) => `| ${row.join(' | ')} |`),
  ].join('\n')
const link = (text: string, url: string) =>
  `[${cell(text).replaceAll('[', '\\[').replaceAll(']', '\\]')}](<${url}>)`
const words = (count: Count | undefined) =>
  count
    ? `${count[0]} + ${count[1]} of ${count[2]}${count[3] ? `, and ${count[3]} with a helper` : ''}`
    : 'Not compared'
const issue = (number: number) => `[#${number}](${ISSUES}${number})`
const HOW =
  'The first number counts codes that are fully covered, the second counts codes that are partly covered. What is left was not checked or is not taught.'
const NOT_OFFICIAL =
  '**No state has approved or endorsed this app or its courses. The reviewers are AI agents working in a role, not licensed teachers or state officials.**'

/** The page of one state. */
export function statePage(facts: StateFacts, report: Report): string {
  const { id, name, agency, standards, tests, graduation } = facts
  const now = new Date(`${report.written}T12:00:00`)
  const { today, all, compared } = report.states[id]
  const subjects = STATE_SUBJECTS.filter((subject) => all[subject])
  const documents = STATE_SUBJECTS.flatMap((subject) => {
    const known = standards[subject]
    if (known.status !== 'found')
      return [
        [
          AREA_NAMES[subject],
          known.status === 'none' ? 'The state says it has none.' : 'We looked and found no answer.',
          known.checked,
        ],
      ]
    return known.documents.map((document) => [
      AREA_NAMES[subject],
      `${link(document.title, document.link)}. ${cell(aboutDocument(document, now).join(' '))}`,
      document.checked,
    ])
  })
  const testText =
    tests.status === 'found'
      ? table(
          ['Test', 'Who takes it', 'School year', 'Checked'],
          tests.tests.map((test) => [
            link(test.name, test.link),
            cell(whoTakes(test)),
            test.schoolYear ?? 'Not stated',
            test.checked,
          ]),
        ) +
        (tests.notFound
          ? `\n\nThe pages leave unclear whether there is a test in: ${listed(tests.notFound.map((subject) => AREA_NAMES[subject]))}.`
          : '')
      : tests.status === 'none'
        ? 'The state says it has no test for all students.'
        : 'We looked and found no answer.'
  const diplomas =
    graduation.status === 'found'
      ? graduation.diplomas
          .map(
            ({
              name: title,
              link: _,
              source,
              total,
              unit,
              subjects: areas,
              test,
              testNote,
              classOf,
              checked,
              ...rest
            }: any) =>
              [
                `### ${cell(title)}`,
                [
                  `Read on ${link('the state’s page', source)}, ${checked}.`,
                  classOf && `First class: ${classOf}.`,
                  total && `Total: ${total} ${unit}.`,
                  test &&
                    {
                      required: 'A test has to be passed.',
                      'one-of-several': 'A test is one of several ways.',
                      none: 'No test has to be passed.',
                    }[test as 'none'],
                  testNote && cell(testNote),
                ]
                  .filter(Boolean)
                  .join(' '),
                areas &&
                  table(
                    ['Subject', `Amount in ${unit}`, 'Note'],
                    areas.map((area: any) => [
                      listed(
                        area.areas.map((one: 'math') => AREA_NAMES[one]),
                        'or',
                      ),
                      `${area.amount}`,
                      cell(area.note ?? ''),
                    ]),
                  ),
                rest.other?.map((other: string) => `- ${cell(other)}`).join('\n'),
              ]
                .filter(Boolean)
                .join('\n\n'),
          )
          .join('\n\n')
      : graduation.status === 'none'
        ? 'The state says it has no rules of its own.'
        : 'We looked and found no answer.'
  const absent = STATE_SUBJECTS.filter((subject) => !all[subject]).map((subject) => AREA_NAMES[subject])
  return `# ${name}

How the courses of Adaptive Educator fit the standards, tests and diploma rules of ${name}. Part of [the report on all states](../report.md), written on ${report.written} by a script from the data. ${NOT_OFFICIAL}

Department of education: ${link(agency.name, agency.link)}, checked ${agency.checked}.

## What our courses cover

${HOW} "Today" counts the ${report.published} published courses. "With all courses" counts the ${report.evaluated} evaluated courses, drafts included, as if they were published.

${
  subjects.length
    ? table(
        ['Subject', 'Grades', 'Today', 'With all courses'],
        subjects.flatMap((subject) =>
          ([...BANDS, ACROSS] as const)
            .filter((band) => all[subject]![band])
            .map((band) => [
              AREA_NAMES[subject],
              band,
              words(within(today[subject]?.[band], all[subject]![band])),
              words(all[subject]![band]),
            ]),
        ),
      )
    : 'The standards of this state could not be compared.'
}

${absent.length ? `Not compared: ${listed(absent)}.` : ''} ${
    compared
      ? `The reviewers compared ${compared} of our courses with tests or program standards of ${name}. What they found stands in the result of each course.`
      : `No course was compared with a test of ${name} itself.`
  }

## Standards

${table(['Subject', 'Document', 'Checked'], documents)}

## Tests

${testText}

## Diploma

${diplomas}
`
}

/** The summary for all states. */
export function summary(
  report: Report,
  facts: readonly StateFacts[],
  history: readonly HistoryLine[] = [],
): string {
  const count = (test: (state: StateFacts) => boolean) => facts.filter(test).length
  const has = (state: StateFacts, relation: string, subject: StateSubject) => {
    const known = state.standards[subject]
    return known.status === 'found' && known.documents.some((document) => document.relation === relation)
  }
  const main = MAIN_SUBJECTS
  const diploma = (test: string) =>
    count(({ graduation }) => graduation.status === 'found' && graduation.diplomas[0]!.test === test)
  const tested = (subject: StateSubject, grade: number) =>
    count(
      ({ tests }) =>
        tests.status === 'found' &&
        tests.tests.some(
          (test) => test.subjects.includes(subject) && test.grades?.includes(grade) && !test.once,
        ),
    )
  const days = facts.flatMap((state) =>
    [...JSON.stringify(state).matchAll(/"checked":"([\d-]+)"/g)].map((m) => m[1]!),
  )
  days.sort()
  const total = (key: 'courses' | 'published' | 'wrong' | 'stops' | 'gap' | 'full' | 'codes') =>
    report.groups.reduce((all, group) => all + group[key], 0)
  const shares = (subject: StateSubject) => {
    const { full, helper, part } = middle(report, subject)
    return `${full} percent of the codes for ${AREA_NAMES[subject]} in full${helper > 0 ? `, ${helper} percent with a helper` : ''} and ${part} percent in part`
  }
  const rows = (kind: 'today' | 'all') =>
    facts.map(({ id, name }) => [
      `[${name}](states/${id}.md)`,
      ...main.map((subject) =>
        words(within(sum(report.states[id][kind][subject]), sum(report.states[id].all[subject]))),
      ),
    ])
  return `# How our courses fit the standards of each state

Written on ${report.written} for the 50 states and Washington, D.C. (${issue(356)}). A script builds this page and [the page of each state](#every-state) from the data, so that the numbers here and in the app come from one place. ${NOT_OFFICIAL}

## In short

- **Evaluated:** ${total('courses')} courses, each by four separate reviewers: a subject expert, a teacher, a reviewer of standards and a test specialist. ${total('published')} of them are published.
- **Mistakes:** ${total('stops') === 0 ? 'No course has a mistake that stops a release.' : `${total('stops') === 1 ? 'One course has' : `${total('stops')} courses have`} a mistake that has to be fixed before the next release.`} In ${total('wrong')} at least one statement, answer or lab is still wrong. Most of these are in a lab.
- **Checks:** In ${total('courses') - total('gap')} courses the final check shows who has learned each skill. In ${total('gap')} it does not: somebody could pass without one skill, or fail although they have it.
- **Standards:** Of ${total('codes')} standards and parts that the courses name, ${total('full')} are taught, practiced and tested in full. Most others are covered in part: a course teaches, practices and tests some of what the standard asks, but not all of it.
- **States:** In the middle state the published courses cover ${main.map((subject) => shares(subject)).join('; ')}. A code that is covered in part still needs other teaching.
- **What is left:** [One page](gaps.md) lists every standard of every state that is not covered in full yet, and why.
- **No course teaches everything.** A school or a family should use the app next to a full curriculum and not in place of it.

## What states ask for

Washington, D.C. counts as a state here.

- **Shared standards.** ${count((state) => has(state, 'adopted', 'math') || has(state, 'adapted', 'math'))} states say that their math standards are, or build on, a shared set such as the Common Core, and ${count((state) => has(state, 'own', 'math'))} say that they wrote their own. For English it is ${count((state) => has(state, 'adopted', 'ela') || has(state, 'adapted', 'ela'))} and ${count((state) => has(state, 'own', 'ela'))}, for science ${count((state) => has(state, 'adopted', 'science') || has(state, 'adapted', 'science'))} and ${count((state) => has(state, 'own', 'science'))}. For the rest the pages do not say.
- **Tests.** ${tested('math', 4)} states test math in grade 4 and ${tested('math', 8)} in grade 8. ${tested('science', 5)} test science in grade 5 and ${tested('science', 8)} in grade 8. ${count(({ tests }) => tests.status === 'found' && tests.tests.some(({ subjects }) => subjects.includes('social-studies')))} have a test in social studies for some grade or course.
- **Diplomas.** For the standard diploma a test is required in ${diploma('required')} states and is one of several ways in ${diploma('one-of-several')}. In ${diploma('none')} no test has to be passed.

## The evaluation

${table(
  [
    'Group',
    'Courses',
    'Published',
    'A mistake stops release',
    'Something is wrong',
    'Check with a gap',
    'Codes in full',
  ],
  report.groups.map((group) => [
    `[${group.name}](${group.page}.md)`,
    `${group.courses}`,
    `${group.published}`,
    `${group.stops}`,
    `${group.wrong}`,
    `${group.gap}`,
    `${group.full} of ${group.codes}`,
  ]),
)}

The pages of the groups say what was found and which issues hold the work. For the trades, most states have no academic test, so ${report.programs} career programs of four states were compared instead.
${report.outdated.length ? `\nThese courses were changed after their result, so they are not counted for any state: ${report.outdated.map((id) => `\`${id}\``).join(', ')}.\n` : ''}
## Every state

${HOW} All grades together. **Do not rank states by these numbers.** States cut their standards into pieces of different size, and some list every elective.

### With all ${report.evaluated} evaluated courses

${table(['State', ...main.map((subject) => AREA_NAMES[subject])], rows('all'))}

### Today, with the ${report.published} published courses

${table(['State', ...main.map((subject) => AREA_NAMES[subject])], rows('today'))}

### Subjects that joined later

Computing (${issue(1639)}) and personal finance (${issue(1640)}) joined on December 31, 2026. Their standards are not in the four subjects above.

${ADDED_SUBJECTS.map((subject) => {
  const have = facts.filter(({ id }) => report.states[id].all[subject])
  const others = facts.filter(({ id }) => !report.states[id].all[subject])
  const count = (id: StateCode, kind: 'today' | 'all') =>
    words(within(sum(report.states[id][kind][subject]), sum(report.states[id].all[subject])))
  return `${table(
    ['State', `${AREA_NAMES[subject]}, all evaluated courses`, 'Today, with the published courses'],
    have.map(({ id, name }) => [`[${name}](states/${id}.md)`, count(id, 'all'), count(id, 'today')]),
  )}

No list for ${AREA_NAMES[subject].toLowerCase()}: ${listed(others.map(({ name }) => name))}. The state has none, or our tools could not open its document. The page of the state says what we found.`
}).join('\n\n')}

## The way so far

Standards covered in full, of all standards in math, English, science and social studies. A line stands here for each day on which a count changed. When a state covers less than before, the line says why.

${table(
  ['Day', 'All states', 'State in the middle', 'Lowest', 'Highest', 'Why less'],
  history.map(({ date, why, states }) => {
    const all = Object.values(states).map((counts) => ({
      full: covered(counts),
      total: Object.values(counts).reduce((sum, count) => sum + count, 0),
    }))
    const shares = all.map(({ full, total }) => (100 * full) / total).sort((a, b) => a - b)
    const percent = (value: number | undefined) => `${(value ?? 0).toFixed(1)}%`
    return [
      date,
      all.reduce((sum, { full }) => sum + full, 0).toLocaleString('en-US'),
      percent(shares[Math.floor(shares.length / 2)]),
      percent(shares[0]),
      percent(shares.at(-1)),
      cell(why ?? ''),
    ]
  }),
)}

## How it was done

1. The facts about each state were read on the state's own pages between ${days[0]} and ${days.at(-1)}. Every fact in [the state files](../../../content/standards/states/) has its source and date.
2. The reviewers judged each course by [the guide](../state-alignment.md) and played its labs in code. Their results are in [courses](courses/).
3. State standards were linked to shared standards by their wording, and what was left was read by a reviewer. "Same" and "part" links count, and a course counts for a state only through such a link.
4. A code counts as covered only when a course teaches, practices and tests all of it. A course that was changed after its evaluation does not count until it is evaluated again.

## Limits

- The reviewers are AI agents. A teacher from the grade, a person from the trade and somebody who knows the state's tests should read the results (${issue(359)}).
- Nobody opened the labs in a browser for this. The content review did.
- Some states show their standards or tests only on pages that refused to open. The page of the state says what was not found.
- Personal finance has a list only for the states whose own document we could read. Other states put money skills into social studies, where they count already.
- Computing is compared by the national standards of 2017, which most states use or build on. The newer ones (CSTA 2026), whose codes our courses name, could not be read in full. Arts and career programs are not compared for every state.
- Standards and tests change. The facts should be checked again every school year (${issue(360)}).
`
}

const text = (markdown: string) => format(markdown, { parser: 'markdown', printWidth: 108 })

/** All pages, by their path in docs/quality/state-alignment. */
export async function pages(report: Report): Promise<Map<string, string>> {
  const facts = (Object.keys(STATES) as StateCode[]).map(
    (state) => json(join(ROOT, `content/standards/states/${state}.json`)) as StateFacts,
  )
  const all = new Map([['report.md', await text(summary(report, facts, readHistory()))]])
  for (const state of facts) all.set(`states/${state.id}.md`, await text(statePage(state, report)))
  return all
}

if (import.meta.main) {
  const report = collect()
  writeFileSync(
    join(FOLDER, 'report.json'),
    await format(JSON.stringify(report), { parser: 'json', printWidth: 108 }),
  )
  mkdirSync(join(FOLDER, 'states'), { recursive: true })
  await writeLedger()
  // The report shows the history, which the ledger writes.
  const all = await pages(report)
  for (const [path, markdown] of all) writeFileSync(join(FOLDER, path), markdown)
  console.log(
    `${report.evaluated} evaluated courses, ${report.published} of them published, ${all.size} pages.`,
  )
}
