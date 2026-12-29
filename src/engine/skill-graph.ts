// Skills, how they build on each other, and the public standards they match.
import { difficultyOf, LAST_GRADE, type Challenge } from './scale.ts'

/** The eight kinds of strength. See docs/adaptive/model.md, section 5. */
export const DIMENSIONS = [
  'verbal',
  'quantitative',
  'spatial',
  'mechanical',
  'procedural',
  'scientific',
  'creative',
  'social',
] as const
export type Dimension = (typeof DIMENSIONS)[number]

export interface SkillNode {
  /** Subject, domain and skill joined by dots, for example "math.fractions.equivalence". */
  id: string
  name: string
  /** The school year it is usually learned, from kindergarten (0) to 12. 13 to 16 are the years after school. */
  grade: number
  /** "on-grade" unless set. */
  challenge?: Challenge | undefined
  /** Skills to have first. */
  prerequisites: string[]
  standards: { framework: string; code: string }[]
  /** How much each kind of strength matters here. Adds up to 1. */
  aptitudes: Partial<Record<Dimension, number | undefined>>
  /** Part of the fundamentals every learner is guaranteed. */
  baseline: boolean
}

export type GradeBandId = 'k-2' | '3-5' | '6-8' | '9-12' | 'college-career'

export interface SkillProblem {
  skill: string
  field: 'id' | 'prerequisites' | 'standards' | 'aptitudes' | 'baseline'
  message: string
}

export const bandOf = (grade: number): GradeBandId =>
  grade <= 2
    ? 'k-2'
    : grade <= 5
      ? '3-5'
      : grade <= 8
        ? '6-8'
        : grade <= LAST_GRADE
          ? '9-12'
          : 'college-career'

/** Learned after grade 12, in college or in training for a career. */
export const isAfterSchool = ({ grade }: Pick<SkillNode, 'grade'>): boolean => grade > LAST_GRADE

export const subjectOf = (id: string): string => id.split('.')[0]!

/** Subject and domain, for example "math.fractions". */
export const domainOf = (id: string): string => id.split('.').slice(0, 2).join('.')

/** Finds the reasons the skills cannot form a graph the engine can plan with. Of several loops, names one. */
export function checkSkills(skills: readonly SkillNode[]): SkillProblem[] {
  const problems: SkillProblem[] = []
  const byId = new Map<string, SkillNode>()
  for (const skill of skills) {
    if (byId.has(skill.id))
      problems.push({ skill: skill.id, field: 'id', message: `"${skill.id}" is defined twice` })
    else byId.set(skill.id, skill)
  }
  for (const skill of byId.values()) {
    const report = (field: SkillProblem['field'], message: string) =>
      problems.push({ skill: skill.id, field, message })
    for (const id of skill.prerequisites) {
      const needed = byId.get(id)
      if (!needed) report('prerequisites', `There is no skill "${id}"`)
      else if (needed.grade > skill.grade)
        report('prerequisites', `"${id}" is taught in a later grade than "${skill.id}"`)
      else if (skill.baseline && !needed.baseline)
        report('prerequisites', `"${skill.id}" is baseline, so its prerequisite "${id}" must be too`)
    }
    if (isAfterSchool(skill)) {
      if (skill.baseline) report('baseline', 'A skill after grade 12 cannot be baseline')
      if (!skill.prerequisites.length)
        report(
          'prerequisites',
          'A skill after grade 12 needs a prerequisite, so learners can find the way to it',
        )
    }
    const total = Object.values(skill.aptitudes).reduce<number>((sum, weight) => sum + (weight ?? 0), 0)
    if (Math.abs(total - 1) > 1e-6) report('aptitudes', 'The aptitude weights must add up to 1')
    if (skill.baseline && skill.standards.length === 0)
      report('standards', 'A baseline skill must cite a standard')
  }
  const cycle = findCycle(byId)
  if (cycle)
    problems.push({
      skill: cycle[0]!,
      field: 'prerequisites',
      message: `These skills need each other: ${cycle.join(' > ')}`,
    })
  return problems
}

/** The first loop found, starting and ending with the same skill. */
function findCycle(byId: ReadonlyMap<string, SkillNode>): string[] | undefined {
  const done = new Set<string>()
  const path: string[] = []
  const visit = (id: string): string[] | undefined => {
    const start = path.indexOf(id)
    if (start >= 0) return [...path.slice(start), id]
    if (done.has(id)) return undefined
    path.push(id)
    for (const next of byId.get(id)?.prerequisites ?? []) {
      const cycle = visit(next)
      if (cycle) return cycle
    }
    path.pop()
    done.add(id)
    return undefined
  }
  for (const id of byId.keys()) {
    const cycle = visit(id)
    if (cycle) return cycle
  }
  return undefined
}

/** A skill id is `subject.domain.skill`. */
export function partsOf(id: string): { subject: string; domain: string } {
  const [subject = '', domain = ''] = id.split('.')
  return { subject, domain }
}

/** Questions the engine and authors ask about the skills. Lists run in learning order. */
export class SkillGraph {
  /** Every skill, with prerequisites always before what builds on them. */
  readonly skills: readonly SkillNode[]
  readonly #byId = new Map<string, SkillNode>()
  /** Prerequisites in learning order. */
  readonly #needs = new Map<string, string[]>()
  readonly #unlocks = new Map<string, string[]>()
  readonly #byStandard = new Map<string, string[]>()

  /** Throws when the skills have problems. Content is checked in CI, so a published graph never does. */
  constructor(skills: readonly SkillNode[]) {
    const problems = checkSkills(skills)
    if (problems.length)
      throw new Error(`The skill graph is not valid. ${problems.map((p) => p.message).join('. ')}`)
    const byGrade = [...skills].sort((a, b) => a.grade - b.grade || (a.id < b.id ? -1 : 1))
    const source = new Map(byGrade.map((skill) => [skill.id, skill]))
    const add = (skill: SkillNode) => {
      if (this.#byId.has(skill.id)) return
      for (const id of skill.prerequisites) add(source.get(id)!)
      this.#byId.set(skill.id, skill)
    }
    byGrade.forEach(add)
    this.skills = [...this.#byId.values()]
    for (const skill of this.skills) {
      for (const id of skill.prerequisites) append(this.#unlocks, id, skill.id)
      const needs = new Set(skill.prerequisites)
      if (needs.size)
        this.#needs.set(
          skill.id,
          this.skills.filter((other) => needs.has(other.id)).map((other) => other.id),
        )
      for (const { framework, code } of skill.standards)
        append(this.#byStandard, standardKey(framework, code), skill.id)
    }
  }

  has(id: string): boolean {
    return this.#byId.has(id)
  }

  get(id: string): SkillNode {
    const skill = this.#byId.get(id)
    if (!skill) throw new Error(`There is no skill "${id}"`)
    return skill
  }

  /** Difficulty in logits, on the same scale as items and abilities. */
  difficulty(id: string): number {
    const { grade, challenge } = this.get(id)
    return difficultyOf(grade, challenge)
  }

  /** The skills this one builds on directly, or with `all`, everything beneath it. */
  prerequisites(id: string, all = false): SkillNode[] {
    return this.#collect(id, (next) => this.#needs.get(next) ?? [], all)
  }

  /** The skills that build on this one directly, or with `all`, everything above it. */
  unlocks(id: string, all = false): SkillNode[] {
    return this.#collect(id, (next) => this.#unlocks.get(next) ?? [], all)
  }

  /** What a learner is ready for: skills not yet secure whose direct prerequisites all are. */
  frontier(isSecure: (id: string) => boolean): SkillNode[] {
    return this.skills.filter(
      (skill) => !isSecure(skill.id) && skill.prerequisites.every((id) => isSecure(id)),
    )
  }

  /** The skills that match a standard. Empty when none does. */
  forStandard(framework: string, code: string): SkillNode[] {
    return (this.#byStandard.get(standardKey(framework, code)) ?? []).map((id) => this.get(id))
  }

  /** The crosswalk: every standard cited, with the skills that match it. Sorted by framework and code. */
  crosswalk(): { framework: string; code: string; skills: string[] }[] {
    return [...this.#byStandard]
      .map(([key, skills]) => {
        const [framework, code] = key.split('\n') as [string, string]
        return { framework, code, skills: [...skills] }
      })
      .sort(
        (a, b) =>
          a.framework.localeCompare(b.framework, 'en') ||
          a.code.localeCompare(b.code, 'en', { numeric: true }),
      )
  }

  #collect(id: string, next: (id: string) => readonly string[], all: boolean): SkillNode[] {
    this.get(id)
    if (!all) return next(id).map((at) => this.get(at))
    const found = new Set<string>()
    const queue = [...next(id)]
    for (let at = queue.pop(); at !== undefined; at = queue.pop()) {
      if (found.has(at)) continue
      found.add(at)
      queue.push(...next(at))
    }
    return this.skills.filter((skill) => found.has(skill.id))
  }
}

const standardKey = (framework: string, code: string) => `${framework}\n${code}`

function append(map: Map<string, string[]>, key: string, value: string) {
  const list = map.get(key)
  if (!list) map.set(key, [value])
  else if (!list.includes(value)) list.push(value)
}
