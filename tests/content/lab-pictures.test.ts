import { existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { buildIndex, buildLabs, LAB_PICTURES, readContentFolder } from '../../scripts/content-files'
import { validateContent } from '../../src/schema/validate'

const { library } = validateContent(readContentFolder('content'))
const cards = buildLabs(library, false)

it('every published lab has a picture and says what it is about', () => {
  const labs = buildIndex(library, false).courses.flatMap(({ id, activities }) =>
    activities.filter(({ type }) => type === 'lab').map((lab) => `${id}.${lab.id}`),
  )
  expect(Object.keys(cards).sort()).toEqual(labs.sort())
  expect(labs.filter((key) => !cards[key]!.summary)).toEqual([])
  const missing = labs.filter((key) => !cards[key]!.picture)
  expect(missing, `Take them with: npm run labs:pictures -- ${missing.join(' ')}`).toEqual([])
})

it('the pictures are small', () => {
  const large = Object.keys(cards)
    .map((key) => join(LAB_PICTURES, `${key.replace('.', '/')}.webp`))
    .filter((file) => existsSync(file) && statSync(file).size > 40_000)
  expect(large).toEqual([])
})
