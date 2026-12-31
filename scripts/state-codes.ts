// Checks the codes that content, evaluations and readings name for a state's own standards and our learning targets.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { STATES, type StateCode } from '../src/schema/state-names.ts'
import type { ContentLibrary, ContentProblem } from '../src/schema/validate.ts'
import type { Crosswalk } from './build-crosswalk.ts'
import { keyOf, stateFramework, TARGET, type Subject } from './state-links.ts'

const ROOT = join(import.meta.dirname, '..')
const TARGETS = join(ROOT, 'content/standards/targets')

/** Our own learning targets, for what several states ask in different words and no shared standard holds. */
export const targetsSchema = z.strictObject({
  subject: z.enum(['math', 'ela', 'science', 'social-studies', 'computing', 'personal-finance']),
  targets: z.array(
    z.strictObject({
      id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
      text: z.string().trim().min(10).max(240).describe('What a learner can do, in our own sentence'),
      grades: z.array(z.number().int().min(0).max(12)).min(1),
    }),
  ),
})
export type Targets = z.infer<typeof targetsSchema>

export const readTargets = (folder = TARGETS): Targets[] =>
  existsSync(folder)
    ? readdirSync(folder).map((file) =>
        targetsSchema.parse(JSON.parse(readFileSync(join(folder, file), 'utf8'))),
      )
    : []
/** The code of a target, such as `math/double-in-the-head`. */
export const targetCodes = (all: readonly Targets[]) =>
  all.flatMap(({ subject, targets }) => targets.map(({ id }) => `${subject}/${id}`))

/** Every code of the states and every target, as `state.tx.math 111.6.b.2.A` or `target math/double-in-the-head`. */
export function ownCodes(): Set<string> {
  const known = new Set(targetCodes(readTargets()).map((code) => keyOf(TARGET, code)))
  for (const state of Object.keys(STATES) as StateCode[]) {
    const path = join(ROOT, `docs/quality/state-alignment/crosswalk/${state}.json`)
    const { subjects }: Crosswalk = JSON.parse(readFileSync(path, 'utf8'))
    for (const [subject, { standards }] of Object.entries(subjects))
      for (const { codes } of Object.values(standards))
        for (const code of codes) known.add(keyOf(stateFramework(state, subject as Subject), code))
  }
  return known
}

export interface Named {
  framework: string
  code: string
}
/** The names among these that point to a state or a target, and to nothing that exists. */
export const unknownCodes = (named: readonly Named[], known: ReadonlySet<string>): Named[] =>
  named.filter(
    ({ framework, code }) =>
      (framework === TARGET || framework.startsWith('state.')) && !known.has(keyOf(framework, code)),
  )

/** Every standard a file names, at any depth. */
function* standardsIn(value: unknown): Generator<Named> {
  if (Array.isArray(value)) for (const entry of value) yield* standardsIn(entry)
  else if (value && typeof value === 'object') {
    const { framework, code } = value as Partial<Named>
    if (typeof framework === 'string' && typeof code === 'string') yield { framework, code }
    else for (const entry of Object.values(value)) yield* standardsIn(entry)
  }
}

/** Courses and skills that name a standard of a state, or a target, that is not there. */
export function ownCodeProblems(
  { courses, skills }: Pick<ContentLibrary, 'courses' | 'skills'>,
  known: ReadonlySet<string> = ownCodes(),
): ContentProblem[] {
  const parts: [file: string, value: unknown][] = [...skills].map(([id, file]) => [
    `skills/${id}.json`,
    file,
  ])
  for (const [id, { course, lessons, labs, assessments }] of courses) {
    parts.push([`courses/${id}/course.json`, course])
    for (const [folder, map] of Object.entries({ lessons, labs, assessments }))
      for (const [name, part] of map) parts.push([`courses/${id}/${folder}/${name}.json`, part])
  }
  return parts.flatMap(([file, value]) =>
    unknownCodes([...standardsIn(value)], known).map(({ framework, code }) => ({
      file,
      path: 'standards',
      message: `There is no "${code}" in ${framework} (docs/content/standards.md)`,
    })),
  )
}
