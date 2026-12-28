import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { wikiPages } from '../scripts/build-wiki.ts'

const REPOSITORY = 'https://github.com/rmcveyhsawaknow/adaptive-educator'
const pages = wikiPages()
const text = [...pages.values()].join('\n')
const links = [...text.matchAll(/\]\(([^)\s]+)\)/g)].map((match) => match[1]!)

describe('the wiki', () => {
  it('links only to its own pages and to files and forms that exist', () => {
    for (const link of links) {
      const file = link.match(/\/(?:blob|tree)\/develop\/(.+)$/)?.[1]
      const form = link.match(/\/issues\/new\?template=(.+)$/)?.[1]
      if (file) expect(existsSync(file), link).toBe(true)
      else if (form) expect(existsSync(`.github/ISSUE_TEMPLATE/${form}`), link).toBe(true)
      else if (!link.startsWith(REPOSITORY)) expect(pages.has(`${link}.md`), link).toBe(true)
    }
  })

  it('lists every course and field, and leaves out the sample', () => {
    const list = pages.get('Courses-and-study-fields.md')!
    expect(list).toContain('| Wire a light | 9-12 |')
    expect(list).toContain('**Welding.**')
    expect(list).not.toContain('Sample:')
    expect(text).not.toMatch(/<!-- (fields|courses) -->|undefined/)
  })

  it('is linked from the form chooser and the request form', () => {
    for (const name of ['config.yml', 'course-request.yml'])
      expect(readFileSync(`.github/ISSUE_TEMPLATE/${name}`, 'utf8')).toContain(`${REPOSITORY}/wiki`)
  })
})
