// Writes the pages of the GitHub wiki: node scripts/build-wiki.ts <folder>
// The words are in docs/wiki/. The lists, numbers and pictures of study models come from content/, from the reviews and
// from the issues on GitHub, so nobody has to keep them up to date.
// It uses only Node, because .github/workflows/wiki.yml runs it without installing packages.
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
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

/** Every page of the wiki, by file name. */
export function wikiPages(issues: readonly Issue[], today: string): Map<string, string> {
  const status = readStatus(issues)
  const lists: Record<string, string> = {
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
