// Starts a course: npm run content:new -- <course id> --skills <skill,skill> [--band 3-5] [--kind trade] [--wing <wing>] [--model <study model>]
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { parseArgs } from 'node:util'
import { format, resolveConfig } from 'prettier'
import { courseSchema } from '../src/schema/content.ts'
import { validateContent } from '../src/schema/validate.ts'
import { readContentFolder } from './content-files.ts'
import { newCourse } from './course-template.ts'

const TEMPLATES = 'docs/content/templates'

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      skills: { type: 'string' },
      band: { type: 'string' },
      kind: { type: 'string' },
      wing: { type: 'string' },
      model: { type: 'string' },
    },
  })
  const [id] = positionals
  if (positionals.length !== 1 || !values.skills)
    throw new Error(
      'Give a course id and the skills it teaches, for example:\n' +
        '  npm run content:new -- read-a-ruler --skills math.fractions.number-line,math.measurement.fraction-ruler',
    )
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id))
    throw new Error('Use lowercase words joined by hyphens as the id')
  if (existsSync(join('content', 'courses', id))) throw new Error(`content/courses/${id}/ is already there`)
  const content = readContentFolder('content')
  const templates = readContentFolder(TEMPLATES)
  const { library, problems } = validateContent(content)
  if (problems.length > 0) throw new Error('The content has mistakes. Run npm run content:check first.')
  const files = newCourse(
    {
      id,
      skills: values.skills.split(',').map((skill) => skill.trim()),
      gradeBand:
        values.band === undefined
          ? undefined
          : oneOf('band', values.band, courseSchema.shape.gradeBand.options),
      kind:
        values.kind === undefined
          ? undefined
          : oneOf('kind', values.kind, courseSchema.shape.environment.shape.kind.options),
      wing: values.wing,
      model: values.model,
      today: new Date().toLocaleDateString('sv'),
    },
    library,
    templates,
  )

  // Checked before anything is written, so a mistake here never leaves half a course behind.
  const media = [...templates.keys()].filter((path) => path.startsWith('media/'))
  const after = new Map(content)
  for (const [path, text] of files) after.set(`courses/${id}/${path}`, text)
  for (const path of media) after.set(`courses/${id}/${path}`, templates.get(path)!)
  const [problem] = validateContent(after).problems
  if (problem) throw new Error(`${problem.file} ${problem.path}: ${problem.message}`)

  const folder = join('content', 'courses', id)
  for (const [path, text] of files) {
    const file = join(folder, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, await format(text, { ...(await resolveConfig(file)), parser: 'json' }), {
      flag: 'wx',
    })
  }
  for (const path of media) {
    mkdirSync(dirname(join(folder, path)), { recursive: true })
    copyFileSync(join(TEMPLATES, path), join(folder, path))
  }
  console.log(`Made ${folder}. Next:
  1. Replace every text that starts with REPLACE. docs/content/authoring.md says how.
  2. npm run content:check and npm run content:lint -- ${id}
  3. npm run dev, then open http://localhost:5173/#course=${id}`)
}

function oneOf<T extends string>(name: string, value: string, allowed: readonly T[]): T {
  const found = allowed.find((entry) => entry === value)
  if (!found) throw new Error(`--${name} is one of ${allowed.join(', ')}`)
  return found
}

main().catch((error: Error) => {
  console.error(error.message)
  process.exitCode = 1
})
