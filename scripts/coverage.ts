// Which skills of the graph the courses teach, and which still need a course.
import { bandOf, type GradeBandId } from '../src/engine/skill-graph.ts'
import type { SkillFile } from '../src/schema/content.ts'
import type { ContentLibrary } from '../src/schema/validate.ts'

export type CoveredSkill = SkillFile['skills'][number] & {
  subject: string
  band: GradeBandId
  /** Courses that teach it, by id. */
  published: string[]
  drafts: string[]
}

export function coverageOf({ skills, courses }: ContentLibrary): CoveredSkill[] {
  const teach = (skill: string, status: 'draft' | 'published') =>
    [...courses.values()]
      .filter(({ course }) => course.status === status && course.skills.includes(skill))
      .map(({ course }) => course.id)
  return [...skills].flatMap(([subject, file]) =>
    file.skills.map((skill) => ({
      ...skill,
      subject,
      band: bandOf(skill.grade),
      published: teach(skill.id, 'published'),
      drafts: teach(skill.id, 'draft'),
    })),
  )
}

/** For each code list, how many of its standards a skill cites. */
export function standardsCited({ skills }: ContentLibrary, content: ReadonlyMap<string, string>) {
  // A standard counts once, whichever of its lettered parts is cited.
  const whole = (code: string) => code.replace(/\.[a-j]$/, '')
  const cited = [...skills.values()].flatMap((file) => file.skills.flatMap(({ standards }) => standards))
  return Object.fromEntries(
    [...content]
      .filter(([path]) => /^standards\/(?!sources|states|coverage|targets)/.test(path))
      .map(([, text]) => JSON.parse(text) as { source: string; sets: { codes: string[] }[] })
      .map(({ source, sets }) => [
        source,
        {
          cited: new Set(
            cited.filter(({ framework }) => framework === source).map(({ code }) => whole(code)),
          ).size,
          listed: new Set(sets.flatMap(({ codes }) => codes.map(whole))).size,
        },
      ]),
  )
}

/** All skills by subject, grade band and domain, as Markdown. Not kept in a file, because nearly every course changes it. */
export function skillTable(library: ContentLibrary): string {
  const skills = coverageOf(library)
  const bands: Record<GradeBandId, string> = {
    'k-2': 'K-2',
    '3-5': '3-5',
    '6-8': '6-8',
    '9-12': '9-12',
    'college-career': 'College and career',
  }
  const table = (heading: string, columns: string[], rows: string[][]) =>
    [
      `## ${heading}`,
      '',
      ...[columns, columns.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |`),
      '',
    ].join('\n')
  const cell = (list: CoveredSkill[]) =>
    `${list.filter(({ baseline }) => baseline).length} of ${list.length}`
  const name = (grade: number) => (grade === 0 ? 'K' : `${grade}`)
  const subjects = [...library.subjects.values()].map(({ id, title }) => ({
    title,
    own: skills.filter(({ subject }) => subject === id),
  }))
  return [
    'Each cell gives the baseline skills out of all skills. Baseline skills are the fundamentals that every learner is guaranteed.',
    '',
    table(
      'By subject and grade band',
      ['Subject', ...Object.values(bands), 'All'],
      subjects.map(({ title, own }) => [
        title,
        ...Object.keys(bands).map((id) => cell(own.filter(({ band }) => band === id))),
        cell(own),
      ]),
    ),
    table(
      'By domain',
      ['Subject', 'Domain', 'Skills', 'Grades'],
      subjects.flatMap(({ title, own }) =>
        [...new Set(own.map(({ id }) => id.split('.')[1]!))].map((domain) => {
          const list = own.filter(({ id }) => id.split('.')[1] === domain)
          const grades = list.map(({ grade }) => grade)
          return [title, domain, cell(list), `${name(Math.min(...grades))} to ${name(Math.max(...grades))}`]
        }),
      ),
    ),
  ].join('\n')
}
