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
