import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { releasedIssues } from '../scripts/close-released.ts'
import { ISSUE_OF, type CourseRow, type Issue } from '../scripts/wiki-status.ts'

const issue = (number: number, labels: string[], state: Issue['state'] = 'open'): Issue => ({
  number,
  title: 'Course',
  state,
  labels,
})
const course = (issue: number, id?: string): CourseRow => ({
  id,
  title: 'Course',
  gradeBand: '3-5',
  published: true,
  models: [],
  review: 'Passed',
  issue,
})

describe('the issues of released courses', () => {
  it('close when the review passed and the course is public', () => {
    const issues = [
      issue(1, ['review:passed']),
      issue(2, ['review:passed']),
      issue(3, ['review:passed', 'review:needed']),
      issue(4, ['review:passed', 'needs-owner']),
      issue(5, ['review:changes']),
      issue(6, ['review:passed'], 'closed'),
      issue(7, ['review:passed']),
      issue(8, ['review:passed']),
    ]
    // Course b is published in develop and waits for the next release. Course 7 is not written.
    const ids = ['a', 'b', 'c', 'd', 'e', 'f', undefined]
    const courses = ids.map((id, i) => course(i + 1, id))
    expect(releasedIssues(issues, courses, new Set(['a', 'c', 'd', 'e', 'f']))).toEqual([1])
  })

  it('belong to one course each, which exists', () => {
    expect(new Set(Object.values(ISSUE_OF)).size).toBe(Object.keys(ISSUE_OF).length)
    for (const id of Object.keys(ISSUE_OF)) expect(existsSync(`content/courses/${id}`), id).toBe(true)
  })
})
