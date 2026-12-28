// Writes the pages of the GitHub wiki: node scripts/build-wiki.ts <folder>
// The words are in docs/wiki/. The lists, numbers and pictures of study models come from content/, from the reviews and
// from the issues on GitHub, so nobody has to keep them up to date.
// It uses only Node, because .github/workflows/wiki.yml runs it without installing packages.
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { FIELDS, sortIssue, type FieldName, type Sorted } from './board-rules.ts'
import {
  loadIssues,
  readStatus,
  REPOSITORY,
  type CourseRow,
  type Issue,
  type Status,
} from './wiki-status.ts'

interface Field {
  title: string
  summary: string
  family: 'trade' | 'technical' | 'advanced'
}
interface Subject {
  id: string
  title: string
}

const FAMILIES: Record<Field['family'], string> = {
  trade: 'Trades',
  technical: 'Technical fields',
  advanced: 'Advanced study',
}
const BANDS = ['k-2', '3-5', '6-8', '9-12', 'adult', 'college-career']
/** The address that shows a picture of the wiki on every page, also on the home page. */
const PICTURES = `https://raw.githubusercontent.com/wiki/${REPOSITORY}/images/`

const readAll = <T>(folder: string): T[] =>
  readdirSync(folder)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => JSON.parse(readFileSync(join(folder, name), 'utf8')) as T)
const table = (head: string[], rows: (string | number)[][]) =>
  [head, head.map(() => '---'), ...rows].map((cells) => `| ${cells.join(' | ')} |`).join('\n')
const issueLink = (number?: number) =>
  number ? `[#${number}](https://github.com/${REPOSITORY}/issues/${number})` : ''
const bandName = (band: string) => band.toUpperCase().replace('ADULT', 'Adult')
const share = (part: number, all: number) =>
  `${part} of ${all} (${all ? Math.floor((100 * part) / all) : 0}%)`
const inOrder = (a: CourseRow, b: CourseRow) =>
  BANDS.indexOf(a.gradeBand) - BANDS.indexOf(b.gradeBand) || a.title.localeCompare(b.title)

function fieldList(): string {
  const fields = readAll<Field>('content/pathways')
  return (Object.keys(FAMILIES) as Field['family'][])
    .map((family) => {
      const rows = fields.filter((field) => field.family === family)
      return `### ${FAMILIES[family]}\n\n${rows.map((f) => `- **${f.title}.** ${f.summary}`).join('\n')}`
    })
    .join('\n\n')
}

function courseList({ courses }: Status): string {
  return readAll<Subject>('content/subjects')
    .map((subject) => {
      const rows = courses
        .filter((course) => course.subject === subject.id)
        .sort(inOrder)
        .map((c) => [
          c.title,
          bandName(c.gradeBand),
          c.models.join(', '),
          c.review,
          c.published ? 'Published' : 'Draft',
          issueLink(c.issue),
        ])
      return `### ${subject.title}\n\n${table(['Course', 'Grades', 'Study model', 'Review', 'State', 'Issue'], rows)}`
    })
    .join('\n\n')
}

function plannedList({ courses }: Status): string {
  const rows = courses.filter((course) => !course.id).sort(inOrder)
  if (rows.length === 0) return 'Every planned course is written.'
  return table(
    ['Course', 'Grades', 'Issue'],
    rows.map((c) => [c.title, bandName(c.gradeBand), issueLink(c.issue)]),
  )
}

function numbers({ courses, models, counts, openRequests }: Status): string {
  const written = courses.filter((course) => course.id)
  return table(
    ['What', 'Now'],
    [
      ['Courses written, of all planned', share(written.length, courses.length)],
      [
        'Courses that passed their review',
        share(written.filter((c) => c.review === 'Passed').length, written.length),
      ],
      ['Courses published', share(written.filter((c) => c.published).length, written.length)],
      ['Lessons, labs and assessments', `${counts.lessons}, ${counts.labs} and ${counts.assessments}`],
      ['Fundamental skills that a written course teaches', share(counts.basicsTaught, counts.basics)],
      [
        'Study models that passed their review',
        share(models.filter((m) => m.reviewed).length, models.length),
      ],
      [
        'Courses with a study model',
        share(written.filter((c) => c.models.length > 0).length, written.length),
      ],
      ['Open requests for courses and study fields', openRequests],
    ],
  )
}

function bandTable({ courses }: Status): string {
  const bands = BANDS.filter((band) => courses.some((course) => course.gradeBand === band))
  return table(
    ['Grades', 'Planned', 'Written', 'Review passed', 'Published'],
    bands.map((band) => {
      const all = courses.filter((course) => course.gradeBand === band)
      return [
        bandName(band),
        all.length,
        all.filter((c) => c.id).length,
        all.filter((c) => c.review === 'Passed').length,
        all.filter((c) => c.published).length,
      ]
    }),
  )
}

/** Three to a row, each cut open, with the courses that show it. */
function modelGallery({ models }: Status): string {
  const cells = models.map(
    ({ id, name, courses }) =>
      `<td align="center" width="33%"><img src="images/models/${id}-cutaway.webp" alt="${name}, cut open" width="260"><br><b>${name}</b><br>${courses.join(', ')}</td>`,
  )
  const rows = Array.from({ length: Math.ceil(cells.length / 3) }, (_, i) => cells.slice(3 * i, 3 * i + 3))
  return `<table>\n${rows.map((row) => `<tr>\n${row.join('\n')}\n</tr>`).join('\n')}\n</table>`
}

/** An issue with its place on the community board. */
interface Placed extends Sorted {
  number: number
  title: string
  labels: string[]
  open: boolean
  written: boolean
}

function placed(issues: readonly Issue[], { courses }: Status): Placed[] {
  const known = new Map(courses.map((course) => [course.issue, course]))
  // Issues by other people come without a title.
  return issues
    .filter(({ title }) => title)
    .sort((a, b) => a.number - b.number)
    .map((issue) => {
      const course = known.get(issue.number)
      return {
        ...sortIssue(issue, course),
        number: issue.number,
        title: course?.title ?? issue.title.replace(/^Epic: /, ''),
        labels: issue.labels,
        open: issue.state === 'open',
        written: !!course?.id,
      }
    })
}

const optionsOf = (field: FieldName) => Object.keys(FIELDS[field])
const written = (courses: Placed[]) =>
  courses.length ? `${courses.filter((course) => course.written).length} of ${courses.length}` : ''

/** Courses written, of all planned: a row for each subject and a column for each level. */
function coursesBySubject(courses: Placed[], levels: string[]): string {
  const rows = optionsOf('Subject')
    .map((subject) => courses.filter((course) => course.Subject === subject))
    .map((group) => group.filter(({ Level }) => levels.includes(Level ?? '')))
    .filter((group) => group.length > 0)
  return table(
    ['Subject', ...levels],
    rows.map((group) => [
      group[0]!.Subject!,
      ...levels.map((level) => written(group.filter(({ Level }) => Level === level))),
    ]),
  )
}

function coursesByHorizon(courses: Placed[]): string {
  return table(
    ['Horizon', 'Who learns now', 'Courses written', 'Subjects'],
    optionsOf('Horizon').map((horizon) => {
      const group = courses.filter((course) => course.Horizon === horizon)
      const levels = optionsOf('Level').filter((level) => group.some(({ Level }) => Level === level))
      const subjects = optionsOf('Subject').filter((subject) =>
        group.some(({ Subject }) => Subject === subject),
      )
      return [horizon, levels.join(', '), written(group), subjects.join(', ')]
    }),
  )
}

function coursesByIndustry(courses: Placed[]): string {
  return optionsOf('Industry')
    .map((industry) => {
      const group = courses.filter((course) => course.Industry === industry)
      if (group.length === 0) return ''
      const list = group.map(({ title, number }) => `${title} (${issueLink(number)})`).join(', ')
      return `### ${industry}\n\nCourses written: ${written(group)}.\n\n<details><summary>All courses</summary>\n\n${list}\n\n</details>`
    })
    .filter(Boolean)
    .join('\n\n')
}

const issueList = (issues: Placed[], none: string) =>
  issues.map(({ title, number }) => `- ${title} (${issueLink(number)})`).join('\n') || none

/** The open goals in the order of the work. */
const goalList = (issues: Placed[]) =>
  optionsOf('When')
    .map((when) => [when, issues.filter((i) => i.open && i.Kind === 'Goal' && i.When === when)] as const)
    .filter(([, goals]) => goals.length > 0)
    .map(([when, goals]) => `**${when}**\n\n${issueList(goals, '')}`)
    .join('\n\n')

/** Every page of the wiki, by file name. */
export function wikiPages(issues: readonly Issue[], today: string): Map<string, string> {
  const status = readStatus(issues)
  const board = placed(issues, status)
  const boardCourses = board.filter(({ Kind }) => Kind === 'Course')
  const levels = optionsOf('Level')
  const lists: Record<string, string> = {
    goals: goalList(board),
    subjects: coursesBySubject(boardCourses, levels),
    foundations: coursesBySubject(boardCourses, levels.slice(0, 3)),
    horizons: coursesByHorizon(boardCourses),
    industries: coursesByIndustry(boardCourses),
    trust: issueList(
      board.filter(({ open, Kind }) => open && Kind === 'Checks and trust'),
      'Nothing is open.',
    ),
    help: issueList(
      board.filter(({ open, labels }) => open && labels.includes('help wanted')),
      'Nothing is marked at the moment. Your own idea is welcome.',
    ),
    today,
    fields: fieldList(),
    courses: courseList(status),
    planned: plannedList(status),
    numbers: numbers(status),
    bands: bandTable(status),
    milestones: table(
      ['Milestone', 'Issues done'],
      status.milestones.map(({ title, done, all }) => [title, share(done, all)]),
    ),
    differences:
      status.differences.map((line) => `- ${line}`).join('\n') || 'None. The files and the issues agree.',
    models: modelGallery(status),
  }
  return new Map(
    readdirSync('docs/wiki')
      .filter((name) => name.endsWith('.md'))
      .map((name) => [
        name,
        readFileSync(join('docs/wiki', name), 'utf8')
          .replace(/<!-- (\w+) -->/g, (marker, list: string) => {
            if (!(list in lists))
              throw new Error(`docs/wiki/${name} asks for ${marker}, which does not exist`)
            return lists[list]!
          })
          .replace(/(\]\(|src=")images\//g, `$1${PICTURES}`),
      ]),
  )
}

/** Every picture of the wiki, by its path in the wiki, with the file it is copied from. */
export function wikiPictures(): Map<string, string> {
  const screens = readdirSync('docs/wiki/images').map(
    (name) => [`images/${name}`, `docs/wiki/images/${name}`] as const,
  )
  const models = readdirSync('content/models')
    .filter((name) => name.endsWith('.json'))
    .map((name) => name.slice(0, -'.json'.length))
    .map((id) => [`images/models/${id}-cutaway.webp`, `content/models/media/${id}/cutaway-0.webp`] as const)
  return new Map([...screens, ...models])
}

if (import.meta.main) {
  const folder = process.argv[2]
  if (!folder) throw new Error('Name the folder to write to: node scripts/build-wiki.ts <folder>')
  const pages = wikiPages(await loadIssues(), new Date().toISOString().slice(0, 10))
  mkdirSync(folder, { recursive: true })
  for (const [name, text] of pages) writeFileSync(join(folder, name), text)
  for (const [name, from] of wikiPictures()) {
    mkdirSync(dirname(join(folder, name)), { recursive: true })
    copyFileSync(from, join(folder, name))
  }
}
