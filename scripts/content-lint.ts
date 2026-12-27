// Compares courses with the authoring guide: npm run content:lint -- [course id ...]
import { validateContent } from '../src/schema/validate.ts'
import { adviseOn } from './advice.ts'
import { readContentFolder } from './content-files.ts'

const { library, problems } = validateContent(readContentFolder('content'))
const asked = process.argv.slice(2)
const unknown = asked.filter((id) => !library.courses.has(id))

if (problems.length > 0 || unknown.length > 0) {
  console.error(
    problems.length > 0
      ? 'The content has mistakes. Run npm run content:check first.'
      : `There is no course ${unknown.join(', ')}. There is ${[...library.courses.keys()].join(', ')}.`,
  )
  process.exitCode = 1
} else {
  let blocked = 0
  for (const id of asked.length > 0 ? asked : library.courses.keys()) {
    const content = library.courses.get(id)!
    const published = content.course.status === 'published'
    const advice = adviseOn(id, content, library)
    const required = advice.filter((entry) => entry.required)
    if (published) blocked += required.length
    console.log(`\n${id} (${content.course.status})${advice.length === 0 ? ': nothing to improve' : ''}`)
    for (const [heading, list] of [
      [published ? 'Must be put right' : 'Before it is published', required],
      ['Worth a look', advice.filter((entry) => !entry.required)],
    ] as const) {
      if (list.length > 0) console.log(`  ${heading}`)
      for (const file of new Set(list.map(({ file }) => file))) {
        console.log(`    content/${file}`)
        for (const entry of list) if (entry.file === file) console.log(`      ${entry.message}`)
      }
    }
  }
  if (blocked > 0) {
    console.error(`\nContent lint failed: ${blocked} to put right in published courses.`)
    process.exitCode = 1
  }
}
