// Fails when a published course has no passed review, or changed after it. A trades course also needs the owner's
// sign-off. Rules: docs/quality/content-review.md. `npm run check:reviews` lists every course with its fingerprint.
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
  if (review === undefined) return ['has no review']
  const problems: string[] = []
  if (field(review, 'Verdict') !== 'passed') problems.push('has not passed its review')
  if (field(review, 'Fingerprint') !== print)
    problems.push(`changed after its review, and its fingerprint is now ${print}`)
  const open = review.match(/^- \[ \]/gm)?.length
  if (open) problems.push(`has ${open} open ${open === 1 ? 'point' : 'points'} in its review`)
  const signOff = field(review, 'Owner sign-off')
  if (
    course.environment.kind === 'trade' &&
    !/^https:\/\/github\.com\/\S+#issuecomment-\d+$/.test(signOff ?? '')
  )
    problems.push("has no link to the owner's sign-off, which trades safety needs")
  return problems
}

/** The state of every course in content/. */
export function checkCourses() {
  return readdirSync(join(ROOT, 'content/courses')).map((id) => {
    const files = courseFiles(id)
    const course = JSON.parse(files.get(`courses/${id}/course.json`)!.toString()) as Course
    const path = join(ROOT, 'docs/quality/reviews', `${id}.md`)
    const review = existsSync(path) ? readFileSync(path, 'utf8') : undefined
    const print = fingerprint(files)
    return { id, status: course.status, print, problems: reviewProblems(course, print, review) }
  })
}

if (import.meta.main) {
  const courses = checkCourses()
  for (const { id, status, print, problems } of courses)
    console.log(`${id} (${status}, ${print}): ${problems.join('; ') || 'reviewed'}`)
  if (courses.some(({ status, problems }) => status === 'published' && problems.length > 0)) {
    console.error('\nA published course needs a passed review. See docs/quality/content-review.md.')
    process.exit(1)
  }
}
