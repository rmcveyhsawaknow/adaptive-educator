// Lists facts about the states that are older than a year, or will be in two months: npm run content:old
// With -- --links it also opens every link once. See the yearly check in docs/quality/state-alignment.md.
import { STATES, type StateCode } from '../src/schema/states.ts'
import { validateContent } from '../src/schema/validate.ts'
import { readContentFolder } from './content-files.ts'
import { addressesIn, checkLinks, oldFacts, type LinkResult } from './states.ts'

const { library, problems } = validateContent(readContentFolder('content'))
if (problems.length > 0) {
  console.error('The content has mistakes. Run npm run content:check first.')
  process.exit(1)
}

/** The yearly check should be done before the app says that facts are old. */
const soon = new Date()
soon.setMonth(soon.getMonth() + 2)
let count = 0
for (const facts of library.states.values()) {
  const old = oldFacts(facts, soon)
  count += old.length
  if (old.length > 0) console.log(`\n${facts.name}`)
  for (const { path, checked, source } of old)
    console.log(`  - ${checked}  ${path}${source ? `  ${source}` : ''}`)
}
console.log(
  count
    ? `\n${count} facts are older than a year, or will be in two months.`
    : 'No fact is older than a year, or will be in two months.',
)

if (process.argv.includes('--links')) {
  const addresses = addressesIn(library.states)
  console.log(`\nOpening ${addresses.size} links…`)
  const results = await checkLinks(addresses.keys())
  const list = (title: string, wanted: LinkResult['result']) => {
    const found = results.filter(({ result }) => result === wanted)
    console.log(`\n${title}: ${found.length}`)
    for (const { url, why } of found) {
      const names = addresses.get(url)!.map((code) => STATES[code as StateCode])
      console.log(`  - ${url} (${why}), ${names.join(', ')}`)
    }
  }
  list('Gone', 'gone')
  list('Could not be checked, so open them by hand', 'unclear')
}
