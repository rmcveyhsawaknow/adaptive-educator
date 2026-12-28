// Lists what is still missing in the facts about each US state: npm run content:states
import { STATES } from '../src/schema/states.ts'
import { validateContent } from '../src/schema/validate.ts'
import { readContentFolder } from './content-files.ts'
import { gapsOf, statesWithoutFacts } from './states.ts'

const { library, problems } = validateContent(readContentFolder('content'))
if (problems.length > 0) {
  console.error('The content has mistakes. Run npm run content:check first.')
  process.exit(1)
}
const waiting = statesWithoutFacts(library.states)
console.log(`${library.states.size} of ${Object.keys(STATES).length} states have a file.`)
if (waiting.length > 0) console.log(`No file yet: ${waiting.map((code) => STATES[code]).join(', ')}.`)
for (const facts of library.states.values()) {
  const gaps = gapsOf(facts)
  console.log(
    `\n${facts.name}: ${gaps.length ? `these were not found\n${gaps.map((gap) => `  - ${gap}`).join('\n')}` : 'nothing is missing'}`,
  )
}
