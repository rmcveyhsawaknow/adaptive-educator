import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { validateContent } from '../../src/schema/validate'

type Edit = (document: any) => void

/** The problems found in the math skills after an edit, with any extra files added. */
function problemsAfter(edit: Edit, extra: Record<string, unknown> = {}): string[] {
  const document = JSON.parse(readFileSync('content/skills/math.json', 'utf8'))
  edit(document)
  const files = new Map([
    ['subjects/math.json', readFileSync('content/subjects/math.json', 'utf8')],
    ['skills/math.json', JSON.stringify(document)],
    ...Object.entries(extra).map(([file, value]): [string, string] => [file, JSON.stringify(value)]),
  ])
  return validateContent(files).problems.map(({ file, path, message }) => `${file} ${path}: ${message}`)
}

const bank = (skill: string) => ({
  id: 'placement',
  title: 'Placement',
  subject: 'math',
  gradeBand: '3-5',
  items: [
    {
      id: 'half',
      type: 'numeric',
      skills: [skill],
      prompt: 'Half of 8?',
      explanation: '8 in two equal parts is 4 and 4.',
      difficulty: -1.3,
      answer: 4,
    },
  ],
})

describe('skill files', () => {
  it('accepts the skills in the repository', () => {
    expect(problemsAfter(() => {})).toEqual([])
  })

  const cases: [string, Edit, string][] = [
    [
      'an unknown prerequisite',
      (d) => d.skills[1].prerequisites.push('math.nope.x'),
      'skills[1].prerequisites',
    ],
    [
      'a loop',
      (d) => {
        const later = d.skills.find((skill: any) => skill.prerequisites.length > 0)
        const earlier = d.skills.find((skill: any) => skill.id === later.prerequisites[0])
        earlier.prerequisites.push(later.id)
      },
      'need each other',
    ],
    ['an id with two parts', (d) => (d.skills[4].id = 'math.counting'), 'three parts'],
    ['spaces around a code', (d) => (d.skills[0].standards[0].code = ' 2.G.A.3'), 'Remove the spaces'],
    ['a repeated id', (d) => (d.skills[1].id = d.skills[0].id), 'defined twice'],
    ['another subject', (d) => (d.skills[4].id = 'art.color.mix'), 'start with "math."'],
    ['an unknown strength', (d) => (d.skills[0].aptitudes.luck = 0.1), 'luck'],
    ['weights that miss 1', (d) => (d.skills[0].aptitudes.spatial = 0.9), 'add up to 1'],
    ['a baseline skill with no standard', (d) => (d.skills[0].standards = []), 'must cite a standard'],
    ['a grade that does not exist', (d) => (d.skills[0].grade = 13), 'skills[0].grade'],
  ]
  it.each(cases)('refuses %s', (_, edit, expected) => {
    expect(problemsAfter(edit).join('\n')).toContain(expected)
  })

  it('needs the subject to exist', () => {
    const skills = { id: 'art', skills: [] as unknown[] }
    skills.skills.push({
      id: 'art.color.mix',
      name: 'Mix colors',
      grade: 0,
      prerequisites: [],
      standards: [],
      aptitudes: { creative: 1 },
      baseline: false,
    })
    expect(problemsAfter(() => {}, { 'skills/art.json': skills })).toEqual([
      'skills/art.json subject: There is no subjects/art.json',
    ])
  })

  it('lets content name only skills that exist', () => {
    expect(problemsAfter(() => {}, { 'banks/placement.json': bank('math.fractions.equivalence') })).toEqual(
      [],
    )
    expect(problemsAfter(() => {}, { 'banks/placement.json': bank('math.fractions.equivalent') })).toEqual([
      'banks/placement.json items[0].skills[0]: There is no skill "math.fractions.equivalent" in the skills/ folder',
    ])
  })

  it('reports a broken skills file once, not every skill that depends on it', () => {
    const problems = problemsAfter((d) => delete d.skills[0].name, {
      'banks/placement.json': bank('math.fractions.equivalence'),
    })
    expect(problems).toEqual(['skills/math.json skills[0].name: This field is required'])
  })
})
