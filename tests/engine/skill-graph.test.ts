import { describe, expect, it } from 'vitest'
import { difficultyOf, GRADE_LEVEL } from '../../src/engine/scale'
import {
  bandOf,
  checkSkills,
  domainOf,
  SkillGraph,
  subjectOf,
  type SkillNode,
} from '../../src/engine/skill-graph'

const skill = (
  id: string,
  grade: number,
  prerequisites: string[] = [],
  more: Partial<SkillNode> = {},
): SkillNode => ({
  id,
  name: id,
  grade,
  prerequisites,
  standards: [{ framework: 'test', code: id }],
  aptitudes: { quantitative: 1 },
  baseline: true,
  ...more,
})

// count > add > multiply > area, and count > measure > area
const skills = [
  skill('m.a.area', 4, ['m.a.multiply', 'm.a.measure']),
  skill('m.a.multiply', 3, ['m.a.add']),
  skill('m.a.measure', 2, ['m.a.count']),
  skill('m.a.add', 1, ['m.a.count']),
  skill('m.a.count', 0),
]
const graph = new SkillGraph(skills)
const ids = (list: SkillNode[]) => list.map((s) => s.id.slice(4))
const ready = (...secure: string[]) => ids(graph.frontier((id) => secure.includes(id.slice(4))))

describe('SkillGraph', () => {
  it('lists every skill after its prerequisites', () => {
    expect(ids([...graph.skills])).toEqual(['count', 'add', 'measure', 'multiply', 'area'])
  })

  it('walks prerequisites and unlocks, one step or all the way', () => {
    expect(ids(graph.prerequisites('m.a.area'))).toEqual(['measure', 'multiply'])
    expect(ids(graph.prerequisites('m.a.area', true))).toEqual(['count', 'add', 'measure', 'multiply'])
    expect(ids(graph.unlocks('m.a.count'))).toEqual(['add', 'measure'])
    expect(ids(graph.unlocks('m.a.count', true))).toEqual(['add', 'measure', 'multiply', 'area'])
    expect(graph.unlocks('m.a.area')).toEqual([])
  })

  it('finds what a learner is ready for', () => {
    expect(ready()).toEqual(['count'])
    expect(ready('count')).toEqual(['add', 'measure'])
    expect(ready('count', 'measure')).toEqual(['add'])
    expect(ready('count', 'add', 'multiply')).toEqual(['measure'])
    expect(ready('count', 'add', 'measure', 'multiply')).toEqual(['area'])
    expect(ready('count', 'add', 'measure', 'multiply', 'area')).toEqual([])
    // A gap lower down is found even when later skills are secure.
    expect(ready('add', 'measure', 'multiply')).toEqual(['count', 'area'])
  })

  it('maps standards to skills', () => {
    const shared = { standards: [{ framework: 'ccss-math', code: '3.OA.A.10' }] }
    const other = { standards: [{ framework: 'ccss-math', code: '3.OA.A.9' }] }
    const mapped = new SkillGraph([
      skill('m.a.x', 3, [], shared),
      skill('m.a.y', 3, [], shared),
      skill('m.a.z', 3, [], other),
    ])
    expect(ids(mapped.forStandard('ccss-math', '3.OA.A.10'))).toEqual(['x', 'y'])
    expect(mapped.forStandard('ngss', '3.OA.A.10')).toEqual([])
    expect(mapped.crosswalk()).toEqual([
      { framework: 'ccss-math', code: '3.OA.A.9', skills: ['m.a.z'] },
      { framework: 'ccss-math', code: '3.OA.A.10', skills: ['m.a.x', 'm.a.y'] },
    ])
  })

  it('gives difficulty on the shared scale', () => {
    const [easy, hard] = [
      skill('m.a.e', 5, [], { challenge: 'easier' }),
      skill('m.a.h', 5, [], { challenge: 'harder' }),
    ]
    const levels = new SkillGraph([easy, hard])
    expect([levels.difficulty('m.a.e'), levels.difficulty('m.a.h')]).toEqual([-0.5, 0.5])
  })

  it('refuses unknown skills and skills with problems', () => {
    expect(() => graph.get('m.a.nope')).toThrow('There is no skill "m.a.nope"')
    expect(() => graph.prerequisites('m.a.nope')).toThrow()
    expect(() => new SkillGraph([skill('m.a.x', 1, ['m.a.x'])])).toThrow('need each other')
  })
})

describe('checkSkills', () => {
  const messages = (...list: SkillNode[]) => checkSkills(list).map((p) => p.message)

  it('names the loop', () => {
    const loop = [skill('m.a.x', 1, ['m.a.z']), skill('m.a.y', 1, ['m.a.x']), skill('m.a.z', 1, ['m.a.y'])]
    expect(messages(...loop)).toEqual(['These skills need each other: m.a.x > m.a.z > m.a.y > m.a.x'])
  })

  it('refuses a baseline skill that waits on something outside the baseline', () => {
    const extra = skill('m.a.extra', 1, [], { baseline: false, standards: [] })
    expect(messages(extra, skill('m.a.x', 2, ['m.a.extra']))[0]).toContain(
      'is baseline, so its prerequisite',
    )
    expect(messages(extra, skill('m.a.x', 2, ['m.a.extra'], { baseline: false }))).toEqual([])
  })

  it('refuses a prerequisite from a later grade', () => {
    expect(messages(skill('m.a.late', 5), skill('m.a.x', 2, ['m.a.late']))[0]).toContain('later grade')
  })
})

describe('the scale', () => {
  it('rises every year by less and less, and fits the item range', () => {
    const steps = GRADE_LEVEL.slice(1).map((level, i) => level - GRADE_LEVEL[i]!)
    expect(steps.every((step) => step > 0)).toBe(true)
    expect(steps.every((step, i) => i === 0 || step <= steps[i - 1]! + 1e-9)).toBe(true)
    expect(difficultyOf(0, 'easier')).toBeGreaterThan(-6)
    expect(difficultyOf(16, 'harder')).toBeLessThan(6)
    expect(() => difficultyOf(17)).toThrow('There is no grade 17')
  })
})

it('reads the band, subject and domain', () => {
  expect([0, 2, 3, 5, 6, 8, 9, 12].map(bandOf)).toEqual([
    'k-2',
    'k-2',
    '3-5',
    '3-5',
    '6-8',
    '6-8',
    '9-12',
    '9-12',
  ])
  expect(subjectOf('math.fractions.equivalence')).toBe('math')
  expect(domainOf('math.fractions.equivalence')).toBe('math.fractions')
})
