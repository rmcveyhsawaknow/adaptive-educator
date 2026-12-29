// Shows how much of the skill graph has a course: npm run content:coverage -- [--subject math] [--band 3-5] [--pathway welding]
// With an option, it lists the skills that still need one. With --table, it prints all skills by subject and domain as Markdown.
import { parseArgs } from 'node:util'
import type { GradeBandId } from '../src/engine/skill-graph.ts'
import { validateContent } from '../src/schema/validate.ts'
import { readContentFolder } from './content-files.ts'
import { coverageOf, skillTable, standardsCited, type CoveredSkill } from './coverage.ts'

const BANDS: readonly GradeBandId[] = ['k-2', '3-5', '6-8', '9-12', 'college-career']

const { values } = parseArgs({
  options: {
    subject: { type: 'string' },
    band: { type: 'string' },
    pathway: { type: 'string' },
    table: { type: 'boolean' },
  },
})
const content = readContentFolder('content')
const { library, problems } = validateContent(content)
const fail = (message: string): never => {
  console.error(message)
  process.exit(1)
}
if (problems.length > 0) fail('The content has mistakes. Run npm run content:check first.')
for (const [name, known] of [
  ['subject', library.skills.keys()],
  ['band', BANDS],
  ['pathway', library.pathways.keys()],
] as const) {
  const value = values[name]
  const all: string[] = [...known]
  if (value !== undefined && !all.includes(value)) fail(`--${name} is one of ${all.join(', ')}`)
}

const all = coverageOf(library)
if (values.table && Object.keys(values).length > 1)
  fail('--table prints everything. Leave out the other options.')
if (values.table) console.log(skillTable(library))
else if (Object.keys(values).length === 0) {
  // "taught" counts published courses only, because learners see nothing else.
  const cell = (list: CoveredSkill[]) => {
    const drafted = list.filter(({ published, drafts }) => !published.length && drafts.length).length
    const taught = list.filter(({ published }) => published.length).length
    return list.length === 0
      ? '-'
      : `${taught} of ${list.length}${drafted ? ` (+${drafted} in drafts)` : ''}`
  }
  const row = (own: CoveredSkill[]) => ({
    ...Object.fromEntries(BANDS.map((band) => [band, cell(own.filter((skill) => skill.band === band))])),
    all: cell(own),
    baseline: cell(own.filter(({ baseline }) => baseline)),
  })
  console.log('Skills with a published course')
  console.table({
    ...Object.fromEntries(
      [...library.skills.keys()].map((id) => [id, row(all.filter(({ subject }) => subject === id))]),
    ),
    all: row(all),
  })
  console.log('Standards that a skill cites')
  console.table(standardsCited(library, content))
  console.log('To list the skills without one, add -- --subject, --band or --pathway.')
} else {
  const route =
    values.pathway && library.pathways.get(values.pathway)!.stages.flatMap(({ skills }) => skills)
  const missing = all
    .filter(
      ({ id, subject, band, published }) =>
        !published.length &&
        (values.subject ?? subject) === subject &&
        (values.band ?? band) === band &&
        (!route || route.includes(id)),
    )
    // A pathway has an order of its own.
    .sort((a, b) => (route ? route.indexOf(a.id) - route.indexOf(b.id) : a.grade - b.grade))
  console.log(`${missing.length} skills without a published course`)
  for (const { id, name, grade, baseline, drafts } of missing)
    console.log(
      `  ${id}\n    Grade ${grade || 'K'}${baseline ? ', baseline' : ''}. ${name}${drafts.length ? `. In draft: ${drafts.join(', ')}` : ''}`,
    )
}
