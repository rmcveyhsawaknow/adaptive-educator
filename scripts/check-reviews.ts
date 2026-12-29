// Fails when a published course, or a study model in it, has no passed review, or changed after it. A course that needs
// the owner's sign-off is held back until its review links one. Rules: docs/quality/content-review.md. `npm run check:reviews` lists every course
// and model with its fingerprint.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import type { Course } from '../src/schema/content.ts'

const ROOT = join(import.meta.dirname, '..')

/** Every file a course is made of, by its path in content/. */
export function courseFiles(id: string, content = join(ROOT, 'content')): Map<string, Buffer> {
  const paths = readdirSync(join(content, 'courses', id), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
  const files = new Map(
    paths.map((path) => [relative(content, path).split(sep).join('/'), readFileSync(path)] as const),
  )
  // A museum wing or a journey is written for its course, but lives in its own folder.
  const named = [...files.values()].flatMap((file) => [
    ...file.toString().matchAll(/"(variant|journey)": *"([^"]+)"/g),
  ])
  for (const [, field, name] of named) {
    const file = `${field === 'journey' ? 'journeys' : 'wings'}/${name}.json`
    const path = join(content, file)
    if (existsSync(path)) files.set(file, readFileSync(path))
  }
  return files
}

/** The words and shapes of a study model. Its pictures are drawn from these, so they are not counted again. */
export function modelFiles(id: string, content = join(ROOT, 'content')): Map<string, Buffer> {
  const shapes = ['low', 'medium', 'high'].map((tier) => `models/media/${id}/${tier}.glbz`)
  const paths = [`models/${id}.json`, ...shapes.filter((path) => existsSync(join(content, path)))]
  return new Map(paths.map((path) => [path, readFileSync(join(content, path))] as const))
}

/** The study models that a course names, in its details, lessons, labs and tasks. */
export function modelsOf(files: ReadonlyMap<string, Buffer>): string[] {
  const named = [...files]
    .filter(([path]) => path.endsWith('.json'))
    .flatMap(([, file]) => [...file.toString().matchAll(/"model": *"([^"]+)"/g)].map(([, id]) => id))
  return [...new Set(named)].filter((id) => id !== 'none').sort()
}

/** Changes with any change to the course, except its status, so that publishing does not undo the review. */
export function fingerprint(files: ReadonlyMap<string, Buffer>): string {
  const hash = createHash('sha256')
  for (const path of [...files.keys()].sort()) {
    const file = files.get(path)!
    const body = path.endsWith('/course.json')
      ? Buffer.from(file.toString().replace(/"status": *"\w+"/, '"status"'))
      : file
    hash.update(`${path}\0${body.length}\0`).update(body)
  }
  return hash.digest('hex').slice(0, 16)
}

/** The value of a `- Name: value` line at the top of a review. */
const field = (review: string, name: string) =>
  review.match(new RegExp(`^- ${name}: *(\\S.*)$`, 'm'))?.[1].trim()

/** What is missing before this course may be published. */
export function reviewProblems(
  course: Pick<Course, 'environment'>,
  print: string,
  review: string | undefined,
): string[] {
  const problems = pointProblems(print, review)
  if (review !== undefined && !signedOff(course, field(review, 'Owner sign-off') ?? ''))
    problems.push("has no link to the owner's sign-off, and its review does not say that none is needed")
  return problems
}

const COMMENT = String.raw`https://github\.com/[^\s)]+#issuecomment-\d+`

/**
 * A trade needs the link and nothing else. Other courses can need a sign-off too, because line work is taught in the
 * science room and planning a job at a desk. There the review says that none is needed, or links the one it has.
 */
function signedOff({ environment }: Pick<Course, 'environment'>, line: string): boolean {
  if (environment.kind === 'trade') return new RegExp(`^${COMMENT}$`).test(line)
  // A line can link an old sign-off and still say that a new one is missing.
  if (/\b(missing|not (yet )?given|wait(s|ing)?|pending)\b/i.test(line)) return false
  return /^not (needed|a trades course)\b/i.test(line) || new RegExp(COMMENT).test(line)
}

/** What is missing in the review of a course or a study model. */
export function pointProblems(print: string, review: string | undefined): string[] {
  if (review === undefined) return ['has no review']
  const problems: string[] = []
  if (field(review, 'Verdict') !== 'passed') problems.push('has not passed its review')
  if (field(review, 'Fingerprint') !== print)
    problems.push(`changed after its review, and its fingerprint is now ${print}`)
  const open = review.match(/^- \[ \]/gm)?.length
  if (open) problems.push(`has ${open} open ${open === 1 ? 'point' : 'points'} in its review`)
  return problems
}

const reviewOf = (path: string) => {
  const file = join(ROOT, 'docs/quality/reviews', `${path}.md`)
  return existsSync(file) ? readFileSync(file, 'utf8') : undefined
}

/** The state of every study model in content/. */
export function checkModels() {
  return readdirSync(join(ROOT, 'content/models'))
    .filter((name) => name.endsWith('.json'))
    .map((name) => {
      const id = name.slice(0, -'.json'.length)
      const print = fingerprint(modelFiles(id))
      return { id, print, problems: pointProblems(print, reviewOf(`models/${id}`)) }
    })
}

/** What holds a course back because of its study models. */
export function modelProblems(
  files: ReadonlyMap<string, Buffer>,
  models: readonly { id: string; problems: readonly string[] }[],
): string[] {
  return modelsOf(files).flatMap((id) => {
    const model = models.find((model) => model.id === id)
    if (!model) return `shows the study model ${id}, which does not exist`
    return model.problems.length ? `shows the study model ${id}, which has not passed its review` : []
  })
}

/** The state of every course in content/. A course is not ready before its study models are. */
export function checkCourses() {
  const models = checkModels()
  return readdirSync(join(ROOT, 'content/courses')).map((id) => {
    const files = courseFiles(id)
    const course = JSON.parse(files.get(`courses/${id}/course.json`)!.toString()) as Course
    const print = fingerprint(files)
    const problems = [...reviewProblems(course, print, reviewOf(id)), ...modelProblems(files, models)]
    return { id, status: course.status, print, problems }
  })
}

if (import.meta.main) {
  const courses = checkCourses()
  for (const { id, status, print, problems } of courses)
    console.log(`${id} (${status}, ${print}): ${problems.join('; ') || 'reviewed'}`)
  console.log('\nStudy models')
  for (const { id, print, problems } of checkModels())
    console.log(`${id} (${print}): ${problems.join('; ') || 'reviewed'}`)
  if (courses.some(({ status, problems }) => status === 'published' && problems.length > 0)) {
    console.error('\nA published course needs a passed review. See docs/quality/content-review.md.')
    process.exit(1)
  }
}
