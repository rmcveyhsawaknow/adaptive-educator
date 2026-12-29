import { expect, it } from 'vitest'
import { readContentFolder } from '../../scripts/content-files'

// The app shows paragraphs, lists, headings and quotes (docs/content/schema.md). A Markdown table would appear as
// raw text with bars.
const TABLE = /^\s*\|.*\|\s*\n\s*\|[\s:|-]+\|\s*$/m

it('has no Markdown table in any text', () => {
  const found: string[] = []
  const look = (value: unknown, path: string) => {
    if (typeof value === 'string') {
      if (TABLE.test(value)) found.push(path)
    } else if (value && typeof value === 'object')
      for (const [key, inner] of Object.entries(value)) look(inner, `${path}/${key}`)
  }
  const texts = [...readContentFolder('content')].filter(([, text]) => text)
  for (const [path, text] of texts) look(JSON.parse(text), path)
  expect(texts.length).toBeGreaterThan(0)
  expect(found).toEqual([])
})
