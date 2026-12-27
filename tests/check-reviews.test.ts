import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkCourses, courseFiles, fingerprint, reviewProblems } from '../scripts/check-reviews'

const book = { environment: { kind: 'book' as const } }
const trade = { environment: { kind: 'trade' as const } }
const passed = '- Verdict: passed\n- Fingerprint: abc\n\n- [x] Facts\n'
const signed = `${passed}\n- Owner sign-off: https://github.com/owner/repo/issues/54#issuecomment-1\n`

describe('what a course needs before it is published', () => {
  it('accepts a passed review of the same content', () => {
    expect(reviewProblems(book, 'abc', passed)).toEqual([])
    expect(reviewProblems(trade, 'abc', signed)).toEqual([])
  })

  it.each([
    ['no review', undefined, 'has no review'],
    ['a failed review', passed.replace('passed', 'changes needed'), 'has not passed'],
    ['no verdict', passed.replace(/^.*\n/, ''), 'has not passed'],
    ['content that changed', passed.replace('abc', 'def'), 'changed after its review'],
    ['open points', passed.replace('[x]', '[ ]'), '1 open point '],
  ])('refuses %s', (_, review, problem) => {
    expect(reviewProblems(book, 'abc', review).join()).toContain(problem)
  })

  it.each(['', '- Owner sign-off:\n', '- Owner sign-off: yes\n'])(
    'refuses a trade signed off with "%s"',
    (line) => {
      expect(reviewProblems(trade, 'abc', passed + line).join()).toContain("owner's sign-off")
    },
  )
})

describe('the fingerprint', () => {
  const files = courseFiles('sample-fractions')
  const change = (path: string, edit: (text: string) => string) =>
    fingerprint(new Map(files).set(path, Buffer.from(edit(files.get(path)!.toString()))))

  it('stays the same when the course is published', () => {
    const published = change('courses/sample-fractions/course.json', (text) =>
      text.replace('"draft"', '"published"'),
    )
    expect(published).toBe(fingerprint(files))
  })

  it('changes with any other edit, and with a new file', () => {
    const edits = [
      change('courses/sample-fractions/course.json', (text) =>
        text.replace('"minutes": 25', '"minutes": 26'),
      ),
      change(
        'courses/sample-fractions/lessons/one-part.json',
        (text) => text.replace('four', 'five') + ' ',
      ),
      fingerprint(new Map(files).set('courses/sample-fractions/media/new.svg', Buffer.from(''))),
    ]
    expect(new Set([...edits, fingerprint(files)]).size).toBe(4)
  })
})

it('every published course has passed its review', () => {
  const missing = checkCourses().filter(
    ({ status, problems }) => status === 'published' && problems.length > 0,
  )
  expect(missing).toEqual([])
})

it('counts the wing and the journey that a course names as parts of it', () => {
  const content = mkdtempSync(join(tmpdir(), 'reviews-'))
  const write = (path: string, value: object) => {
    mkdirSync(dirname(join(content, path)), { recursive: true })
    writeFileSync(join(content, path), JSON.stringify(value, null, 2))
  }
  write('courses/cities/course.json', { environment: { kind: 'history', variant: 'rivers' } })
  write('courses/cities/lessons/visit.json', { place: { journey: 'nile' } })
  for (const path of ['wings/rivers.json', 'journeys/nile.json', 'journeys/amazon.json']) write(path, {})
  expect([...courseFiles('cities', content).keys()].sort()).toEqual([
    'courses/cities/course.json',
    'courses/cities/lessons/visit.json',
    'journeys/nile.json',
    'wings/rivers.json',
  ])
  rmSync(content, { recursive: true })
})
