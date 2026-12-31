import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { wikiPages, wikiPictures } from '../scripts/build-wiki.ts'
import { readStatus, type Issue } from '../scripts/wiki-status.ts'

const REPOSITORY = 'https://github.com/rmcveyhsawaknow/adaptive-educator'
const BOARD = 'https://github.com/users/rmcveyhsawaknow/projects/13'
/** Where people can give money. The same account as in .github/FUNDING.yml. */
const SPONSORS = 'https://github.com/sponsors/rmcveyhsawaknow'
/** The public app. */
const SITE = 'https://rmcveyhsawaknow.github.io/adaptive-educator/'
const PICTURES = 'https://raw.githubusercontent.com/wiki/rmcveyhsawaknow/adaptive-educator/'
const issue = (number: number, title: string, more: Partial<Issue> = {}): Issue => ({
  number,
  title,
  state: 'open',
  labels: ['type:content', 'review:needed'],
  milestone: 'M5 Pathways and expansion',
  ...more,
})
/** Any course that is still a draft, if there is one. Which ones are drafts changes with each release. */
const DRAFT = readdirSync('content/courses')
  .map((id) => JSON.parse(readFileSync(`content/courses/${id}/course.json`, 'utf8')))
  .find(({ title, status }) => status === 'draft' && /^[\w ]+$/.test(title))?.title as string | undefined
const ISSUES = [
  issue(214, 'Course: Multiply and divide (grades 3-5)', { labels: ['type:content'] }),
  issue(300, `Course: ${DRAFT ?? 'No draft left'} (grades 9-12)`, { state: 'closed' }),
  issue(9001, 'Course: Not written (grades 6-8)'),
  issue(9002, 'Course: Given up (grades 6-8)', { state: 'closed' }),
  issue(9003, 'Request: Beekeeping', { labels: ['course-request'], milestone: undefined }),
  issue(54, 'Pilot trade course: Introduction to welding'),
]
const pages = wikiPages(ISSUES, '2026-12-28')
const pictures = wikiPictures()
const text = [...pages.values()].join('\n')

describe('the wiki', () => {
  it('links only to its own pages and to files and forms that exist', () => {
    for (const [, link] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const file = link!.match(/\/(?:blob|tree)\/develop\/(.+)$/)?.[1]
      const form = link!.match(/\/issues\/new\?template=(.+)$/)?.[1]
      if (file) expect(existsSync(file), link).toBe(true)
      else if (form) expect(existsSync(`.github/ISSUE_TEMPLATE/${form}`), link).toBe(true)
      else if (
        !link!.startsWith(REPOSITORY) &&
        link !== BOARD &&
        link !== SPONSORS &&
        // A screen of the app is its address and one of these names.
        !/^(#(course|labs|pathway|standards))?$/.test(link!.replace(SITE, '')) &&
        !link!.startsWith(PICTURES)
      )
        expect(pages.has(`${link}.md`), link).toBe(true)
    }
  })

  it('shows every picture it has, and only those', () => {
    const shown = [...text.matchAll(/(?:\]\(|src=")([^)"\s]+\.webp)/g)].map(([, url]) =>
      url!.replace(PICTURES, ''),
    )
    expect(new Set(shown)).toEqual(new Set(pictures.keys()))
    for (const file of pictures.values()) expect(statSync(file).size, file).toBeLessThan(200_000)
  })

  it('lists every course and field, and leaves out the sample', () => {
    const list = pages.get('Courses-and-study-fields.md')!
    expect(list).toContain('| Wire a light | 9-12 |')
    expect(list).toContain('**Welding.**')
    expect(list).toContain('| Not written | 6-8 |')
    expect(list).not.toMatch(/Sample:|Given up/)
    expect(text).not.toMatch(/<!--|undefined|NaN/)
  })

  it('is linked from the form chooser and the request form', () => {
    for (const name of ['config.yml', 'course-request.yml'])
      expect(readFileSync(`.github/ISSUE_TEMPLATE/${name}`, 'utf8')).toContain(`${REPOSITORY}/wiki`)
  })
})

describe('the status', () => {
  const status = readStatus(ISSUES)
  const about = (title: string) =>
    status.differences.filter((line) => line.startsWith(`**${title}**`)).join()

  it('finds the issue of a course by its title, or by number when the titles differ', () => {
    const issueOf = (id: string) => status.courses.find((course) => course.id === id)?.issue
    expect(issueOf('multiply-and-divide')).toBe(214)
    expect(issueOf('first-weld')).toBe(54)
  })

  it('says where a course and its issue differ', () => {
    expect(about('Multiply and divide')).toContain('has no review label')
    // When every course is published, nothing may be called a draft.
    if (DRAFT) expect(about(DRAFT)).toContain('is a draft, but its issue is closed')
    else expect(status.differences.join()).not.toContain('is a draft')
    expect(about('Wire a light')).toContain('has no course issue')
  })

  it('counts milestones and requests', () => {
    expect(status.milestones).toEqual([{ title: 'M5 Pathways and expansion', done: 2, all: 5 }])
    expect(status.openRequests).toBe(1)
    expect(status.counts.basicsTaught).toBeLessThanOrEqual(status.counts.basics)
  })
})
