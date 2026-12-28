import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  checkCourses,
  checkModels,
  courseFiles,
  fingerprint,
  modelFiles,
  modelProblems,
  modelsOf,
  reviewProblems,
} from '../scripts/check-reviews'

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

describe('study models', () => {
  it('finds the models that a course shows', () => {
    expect(modelsOf(courseFiles('from-cells-to-bodies'))).toEqual(['human-heart'])
    expect(modelsOf(courseFiles('sample-fractions'))).toEqual([])
  })

  it('needs a new review after a change to the words or the shapes, but not to the pictures', () => {
    const files = modelFiles('human-heart')
    expect([...files.keys()]).toEqual([
      'models/human-heart.json',
      'models/media/human-heart/low.glbz',
      'models/media/human-heart/medium.glbz',
      'models/media/human-heart/high.glbz',
    ])
    for (const path of files.keys())
      expect(fingerprint(new Map(files).set(path, Buffer.from('other')))).not.toBe(fingerprint(files))
  })

  it('has one entry for each', () => {
    expect(checkModels().map(({ id }) => id)).toContain('petrol-engine')
  })

  it('holds back a course whose model is not reviewed, or is not there', () => {
    const files = new Map([['lessons/a.json', Buffer.from('{"model": "leaf"}')]])
    expect(modelProblems(files, [{ id: 'leaf', problems: [] }])).toEqual([])
    expect(modelProblems(files, [{ id: 'leaf', problems: ['has no review'] }])).toEqual([
      'shows the study model leaf, which has not passed its review',
    ])
    expect(modelProblems(files, [{ id: 'heart', problems: [] }])).toEqual([
      'shows the study model leaf, which does not exist',
    ])
  })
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
