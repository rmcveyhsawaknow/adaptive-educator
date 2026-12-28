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

/**
 * For each code list, how many of its standards a skill cites. This is not in docs/content/coverage.md, because nearly
 * every course changes it and pull requests would conflict there.
 */
export function standardsCited({ skills }: ContentLibrary, content: ReadonlyMap<string, string>) {
  // A standard counts once, whichever of its lettered parts is cited.
  const whole = (code: string) => code.replace(/\.[a-j]$/, '')
  const cited = [...skills.values()].flatMap((file) => file.skills.flatMap(({ standards }) => standards))
  return Object.fromEntries(
    [...content]
      .filter(([path]) => /^standards\/(?!sources|states|coverage)/.test(path))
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
