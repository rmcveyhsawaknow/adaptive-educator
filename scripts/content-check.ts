// Validates every file under content/, or under the folder given as an argument.
import { needRecords } from '../src/schema/fields.ts'
import { validateContent } from '../src/schema/validate.ts'
import { readContentFolder } from './content-files.ts'
import { linkProblems } from './states.ts'
import { ownCodeProblems } from './state-codes.ts'
import { readHosts } from './lists.ts'

const hosts = readHosts()
const root = process.argv[2] ?? 'content'
const files = readContentFolder(root)
const { library, problems } = validateContent(files)
const need = [...library.need.values()].flatMap(needRecords)
problems.push(
  ...linkProblems(library.states, hosts.links),
  ...linkProblems(library.coverage, hosts.links, 'coverage'),
  ...ownCodeProblems(library),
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
  const places = [...library.fields.values(), ...library.industries.values()]
  const used = new Set([
    ...places.flatMap(({ jobs }) => jobs.map(({ code }) => code)),
    ...[...library.industries.values()].flatMap(({ naics }) => naics),
  ])
  const unused = need
    .flatMap(({ about }) => about.occupation ?? about.naics ?? [])
    .filter((code) => !used.has(code))
  if (unused.length > 0)
    console.log(`Codes with numbers that no field or industry uses: ${[...new Set(unused)].join(', ')}.`)
  console.log(
    `Content is valid: ${library.subjects.size} subjects, ${library.courses.size} courses, ${library.banks.size} item banks, ${library.wings.size} museum wings, ${library.journeys.size} journeys, ${library.models.size} study models, ${library.pathways.size} pathways, ${library.labPaths.size} lab paths, ${library.fields.size} fields, ${library.industries.size} industries, ${need.length} need numbers, facts for ${library.states.size} of 51 states, coverage for ${library.coverage.size}.`,
  )
}
