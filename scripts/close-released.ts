// Closes the issue of each course that learners can open in the public app: node scripts/close-released.ts.
// A course pull request leaves its issue open for the review, so without this nothing would ever close it, and the
// community board would say "Ready for release" for good. .github/workflows/board.yml runs this before it sorts the
// board, without installing packages. docs/community-board.md explains it.
import { loadIssues, readStatus, REPOSITORY, type CourseRow, type Issue } from './wiki-status.ts'

/** Open issues that passed their review and whose course is in the release. */
export function releasedIssues(
  issues: readonly Issue[],
  courses: readonly CourseRow[],
  released: ReadonlySet<string>,
): number[] {
  const live = new Set(courses.filter(({ id }) => id && released.has(id)).map(({ issue }) => issue))
  return issues
    .filter(
      ({ number, state, labels }) =>
        state === 'open' &&
        live.has(number) &&
        labels.includes('review:passed') &&
        !labels.some((label) => ['review:needed', 'review:changes', 'needs-owner'].includes(label)),
    )
    .map(({ number }) => number)
}

async function github(path: string, token: string, more: RequestInit = {}): Promise<Response> {
  const response = await fetch(`https://api.github.com/repos/${REPOSITORY}/${path}`, {
    headers: { accept: 'application/vnd.github.raw+json', authorization: `Bearer ${token}` },
    ...more,
  })
  if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${path}`)
  return response
}

/** The courses of the last release. The branch gh-pages holds exactly what the public app serves. */
async function releasedCourses(token: string): Promise<Set<string>> {
  const response = await github('contents/content/index.json?ref=gh-pages', token)
  const { courses } = (await response.json()) as { courses: { id: string }[] }
  return new Set(courses.map(({ id }) => id))
}

if (import.meta.main) {
  const token = process.env.GH_TOKEN
  if (!token) throw new Error('GH_TOKEN is missing')
  const issues = await loadIssues(token)
  const done = releasedIssues(issues, readStatus(issues).courses, await releasedCourses(token))
  for (const number of done) {
    await github(`issues/${number}`, token, {
      method: 'PATCH',
      body: JSON.stringify({ state: 'closed', state_reason: 'completed' }),
    })
    // GitHub asks for a pause between changes.
    await new Promise((next) => setTimeout(next, 1000))
  }
  console.log(
    `::notice::Closed ${done.length} issues of released courses. ${done.map((n) => `#${n}`).join(' ')}`,
  )
}
