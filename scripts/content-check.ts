// Validates every file under content/, or under the folder given as an argument.
import { validateContent } from '../src/schema/validate.ts'
import { readContentFolder } from './content-files.ts'
import { linkProblems } from './states.ts'
import hosts from './outbound-hosts.json' with { type: 'json' }

const root = process.argv[2] ?? 'content'
const files = readContentFolder(root)
const { library, problems } = validateContent(files)
problems.push(
  ...linkProblems(library.states, hosts.links),
  ...linkProblems(library.coverage, hosts.links, 'coverage'),
)

/** Escapes text for a GitHub Actions annotation, which shows the problem on the pull request. */
const escape = (value: string) =>
  value.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A')
const escapeProperty = (value: string) => escape(value).replaceAll(':', '%3A').replaceAll(',', '%2C')

for (const { file, path, message } of problems) {
  const name = `${root}/${file}`
  const detail = path ? `${path}: ${message}` : message
  console.error(
    process.env.GITHUB_ACTIONS
      ? `::error file=${escapeProperty(name)}::${escape(detail)}`
      : `${name}\n  ${detail}`,
  )
}

if (problems.length > 0) {
  console.error(`\nContent check failed: ${problems.length} problem${problems.length === 1 ? '' : 's'}.`)
  process.exitCode = 1
} else {
  console.log(
    `Content is valid: ${library.subjects.size} subjects, ${library.courses.size} courses, ${library.banks.size} item banks, ${library.wings.size} museum wings, ${library.journeys.size} journeys, ${library.models.size} study models, ${library.pathways.size} pathways, facts for ${library.states.size} of 51 states, coverage for ${library.coverage.size}.`,
  )
}
