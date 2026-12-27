// Validates every file under content/, or under the folder given as an argument.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { validateContent } from '../src/schema/validate.ts'

const root = process.argv[2] ?? 'content'

const files = new Map<string, string>()
for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue
  const path = join(entry.parentPath, entry.name)
  files.set(
    relative(root, path).split(sep).join('/'),
    entry.name.endsWith('.json') ? readFileSync(path, 'utf8') : '',
  )
}

const { library, problems } = validateContent(files)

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
    `Content is valid: ${library.subjects.size} subjects, ${library.courses.size} courses, ${library.banks.size} item banks.`,
  )
}
