// Writes the pages of the GitHub wiki: node scripts/build-wiki.ts <folder>
// The pages are in docs/wiki/. The lists of courses and fields come from content/, so they are never out of date.
// It uses only Node, because .github/workflows/wiki.yml runs it without installing packages.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

interface Course {
  id: string
  title: string
  status: 'draft' | 'published'
  subject: string
  gradeBand: string
}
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
const BANDS = ['k-2', '3-5', '6-8', '9-12', 'adult']

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T
const readAll = <T>(folder: string): T[] =>
  readdirSync(folder)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => readJson<T>(join(folder, name)))

function fieldList(): string {
  const fields = readAll<Field>('content/pathways')
  return (Object.keys(FAMILIES) as Field['family'][])
    .map((family) => {
      const rows = fields.filter((field) => field.family === family)
      return [`### ${FAMILIES[family]}`, '', ...rows.map((f) => `- **${f.title}.** ${f.summary}`)].join(
        '\n',
      )
    })
    .join('\n\n')
}

function courseList(): string {
  const courses = readdirSync('content/courses')
    .map((id) => readJson<Course>(join('content/courses', id, 'course.json')))
    // The sample shows authors and tests what a course looks like. It is not one of the courses.
    .filter((course) => course.id !== 'sample-fractions')
    .sort(
      (a, b) => BANDS.indexOf(a.gradeBand) - BANDS.indexOf(b.gradeBand) || a.title.localeCompare(b.title),
    )
  return readAll<Subject>('content/subjects')
    .map((subject) => {
      const rows = courses
        .filter((course) => course.subject === subject.id)
        .map((c) => `| ${c.title} | ${c.gradeBand} | ${c.status === 'published' ? 'Published' : 'Draft'} |`)
      return [
        `### ${subject.title}`,
        '',
        '| Course | Grades | State |',
        '| --- | --- | --- |',
        ...rows,
      ].join('\n')
    })
    .join('\n\n')
}

/** Every page of the wiki, by file name. */
export function wikiPages(): Map<string, string> {
  const lists: Record<string, string> = { fields: fieldList(), courses: courseList() }
  return new Map(
    readdirSync('docs/wiki')
      .filter((name) => name.endsWith('.md'))
      .map((name) => [
        name,
        readFileSync(join('docs/wiki', name), 'utf8').replace(
          /<!-- (fields|courses) -->/g,
          (_, list: string) => lists[list]!,
        ),
      ]),
  )
}

if (import.meta.main) {
  const folder = process.argv[2]
  if (!folder) throw new Error('Name the folder to write to: node scripts/build-wiki.ts <folder>')
  mkdirSync(folder, { recursive: true })
  for (const [name, text] of wikiPages()) writeFileSync(join(folder, name), text)
}
