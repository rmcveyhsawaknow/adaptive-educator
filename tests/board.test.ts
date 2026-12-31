import { describe, expect, it } from 'vitest'
import { FIELDS, newMilestones, sortIssue, VIEWS } from '../scripts/board-rules.ts'
import { belongsOnBoard, changesFor, hasGroups, type BoardField } from '../scripts/project-board.ts'
import type { CourseRow, Issue } from '../scripts/wiki-status.ts'

const issue = (number: number, more: Partial<Issue> = {}): Issue => ({
  number,
  title: 'An issue',
  state: 'open',
  labels: ['type:content', 'domain:content'],
  ...more,
})
const course = (gradeBand: string, subject?: string): CourseRow => ({
  title: 'A course',
  gradeBand,
  subject,
  published: false,
  models: [],
  review: '',
})

describe('the place of an issue on the board', () => {
  it('sorts a written course by its own subject and grade band', () => {
    const labels = ['type:content', 'domain:content', 'review:needed']
    expect(sortIssue(issue(212, { milestone: 'M5 Pathways', labels }), course('3-5', 'practical'))).toEqual(
      {
        Stage: 'Being checked',
        Kind: 'Course',
        Level: 'Grades 3-5',
        Subject: 'Practical skills',
        Industry: 'Construction and infrastructure',
        Horizon: 'Within 15 years',
        When: 'Now',
      },
    )
  })

  it('sorts a planned course by its number, milestone and title', () => {
    expect(sortIssue(issue(616, { milestone: 'M11 Energy' }), course('college and career'))).toMatchObject({
      Stage: 'Planned',
      Level: 'After grade 12',
      Subject: 'Energy',
      Industry: 'Energy and utilities',
      Horizon: 'Within 5 years',
      When: 'Next',
    })
    expect(
      sortIssue(issue(660, { milestone: 'M12 Engineering' }), course('college and career')),
    ).toMatchObject({
      Subject: 'Engineering',
      Industry: 'Construction and infrastructure',
    })
  })

  it.each([
    ['k-2', 'math', 'Within 20 years'],
    ['6-8', 'math', 'Within 10 years'],
    ['9-12', 'math', 'Within 10 years'],
    ['9-12', 'practical', 'Within 5 years'],
  ])('gives %s %s its horizon', (band, subject, horizon) => {
    expect(sortIssue(issue(9001), course(band, subject)).Horizon).toBe(horizon)
  })

  it('tells goals, finished work and new milestones apart', () => {
    const goal = issue(9002, { labels: ['type:epic', 'domain:content'], milestone: 'M99 New' })
    expect(sortIssue(goal)).toMatchObject({ Kind: 'Goal', Level: undefined, When: 'Later' })
    expect(newMilestones([goal, issue(1, { milestone: 'M5 Pathways' })])).toEqual(['M99 New'])
    expect(sortIssue(issue(3, { state: 'closed' }))).toMatchObject({ Stage: 'Done', When: undefined })
    expect(sortIssue(issue(9003, { labels: ['type:bug'] })).When).toBe('Now')
  })
})

describe('feedback', () => {
  it('is on the board, whoever sent it', () => {
    expect(belongsOnBoard({ title: '', labels: ['feedback', 'needs-triage'] })).toBe(true)
    expect(belongsOnBoard({ title: 'Feedback: a lab', labels: ['feedback'] })).toBe(true)
    expect(belongsOnBoard({ title: '', labels: ['course-request'] })).toBe(false)
    expect(sortIssue(issue(9004, { title: '', labels: ['feedback', 'needs-triage'] })).Stage).toBe(
      'Planned',
    )
  })
})

describe('the views', () => {
  it('filter by fields and options that exist', () => {
    for (const { name, filter } of VIEWS)
      for (const [, field, values] of filter.matchAll(
        /(?<![\w:])-?(\w+):((?:"[^"]*"|[^\s,]+)(?:,(?:"[^"]*"|[^\s,]+))*)/g,
      )) {
        if (['is', 'label', 'no'].includes(field!)) continue
        const options = Object.entries(FIELDS).find(([each]) => each.toLowerCase() === field)?.[1]
        expect(options, `${name}: ${field}`).toBeDefined()
        for (const value of values!.match(/"[^"]*"|[^,]+/g)!)
          expect(Object.keys(options!), name).toContain(value.replaceAll('"', ''))
      }
  })
})

describe('the tabs on the board', () => {
  const tab = (name: string, rows: string[], columns: string[]) => ({
    name,
    rows: { nodes: rows.map((each) => ({ name: each })) },
    columns: { nodes: columns.map((each) => ({ name: each })) },
  })
  const [roadmap, learners] = VIEWS as [(typeof VIEWS)[0], (typeof VIEWS)[0]]

  it('count only with the planned columns or rows', () => {
    expect(hasGroups(roadmap, tab(roadmap.name, [], ['When']))).toBe(true)
    expect(hasGroups(roadmap, tab(roadmap.name, [], ['Status']))).toBe(false)
    expect(hasGroups(learners, tab(learners.name, ['Subject'], []))).toBe(true)
    expect(hasGroups(learners, tab(learners.name, [], []))).toBe(false)
    expect(hasGroups(learners, tab('Another tab', ['Subject'], []))).toBe(false)
  })
})

describe('an update of the board', () => {
  const field = (name: string, options: string[]): [string, BoardField] => [
    name,
    {
      id: `field-${name}`,
      databaseId: 1,
      name,
      options: options.map((each) => ({ id: `id-${each}`, name: each })),
    },
  ]
  const fields = new Map([
    field('Stage', Object.keys(FIELDS.Stage)),
    field('When', Object.keys(FIELDS.When)),
    field('Status', ['Todo', 'In Progress', 'Done']),
  ])
  const done = { Stage: 'Done', When: undefined } as const

  it('changes what differs, clears what no longer applies and leaves the rest', () => {
    const item = { id: 'item', values: { Stage: 'Planned', When: 'Now', Status: 'Done' } }
    const changes = changesFor('project', item, done, fields)
    expect(changes).toHaveLength(2)
    expect(changes[0]).toContain('singleSelectOptionId: "id-Done"')
    expect(changes[1]).toMatch(/^clearProjectV2ItemFieldValue.*"field-When"/)
    expect(
      changesFor('project', { id: 'item', values: { Stage: 'Done', Status: 'Done' } }, done, fields),
    ).toEqual([])
  })
})
