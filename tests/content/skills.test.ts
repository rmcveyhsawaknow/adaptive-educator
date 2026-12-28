import { describe, expect, it } from 'vitest'
import { readContentFolder } from '../../scripts/content-files'
import { validateContent } from '../../src/schema/validate'

const content = readContentFolder('content')
const { library, problems } = validateContent(content)
const skills = [...library.skills.values()].flatMap((file) => file.skills)

const BANDS = {
  'K-2': [0, 2],
  '3-5': [3, 5],
  '6-8': [6, 8],
  '9-12': [9, 12],
  'College and career': [13, 16],
} as const
const CORE = ['math', 'ela', 'science', 'social-studies', 'geography']

interface CodeList {
  source: string
  sets: { codes: string[] }[]
}
const lists = new Map(
  [...content]
    .filter(([path]) => /^standards\/(?!sources|states|coverage)/.test(path))
    .map(([, text]) => JSON.parse(text) as CodeList)
    .map((list) => [list.source, new Set(list.sets.flatMap(({ codes }) => codes))]),
)

const subjectOf = (id: string) => id.split('.')[0]!
const inBand = (grade: number, [from, to]: readonly [number, number]) => grade >= from && grade <= to

/** Lists of fields, jobs and literacy guides for college and career. Their codes name no grade. */
const AFTER_GRADE_12 =
  /^(abet|cip|onet|earth-science-literacy|climate-literacy|energy-literacy|qis-key-concepts|qt-competence)$/

/** The grades a code covers, such as 3 to 5 for `D2.Geo.1.3-5` and 9 to 12 for `HSA.CED.A.1`. */
function gradesOf(code: string, framework: string): [number, number] {
  if (AFTER_GRADE_12.test(framework)) return [13, 16]
  if (code.startsWith('HS')) return [9, 12]
  if (code.startsWith('MS')) return [6, 8]
  const arts = /^[A-Z]{2}:[A-Z][a-z]\d+\.\d\.(\d|I)/.exec(code)?.[1]
  if (arts) return arts === 'I' ? [9, 12] : [Number(arts), Number(arts)]
  const match = /(?:^|\.)(K|\d+)(?:-(\d+))?(?=[.-]|$)/.exec(
    code.replace(/^D\d\.((Civ|Eco|Geo|His)\.)?\d+/, ''),
  )
  if (!match) throw new Error(`No grade in ${code}`)
  const from = match[1] === 'K' ? 0 : Number(match[1])
  return [from, match[2] ? Number(match[2]) : from]
}

const byId = new Map(skills.map((skill) => [skill.id, skill]))

/** Every skill that must come before this one, directly or not. */
function requiredBy(id: string, found = new Set<string>()): Set<string> {
  for (const next of byId.get(id)!.prerequisites) {
    if (found.has(next)) continue
    found.add(next)
    requiredBy(next, found)
  }
  return found
}

describe('skill graph content', () => {
  it('is valid and has no cycles', () => {
    expect(problems).toEqual([])
  })

  it('cites only codes that were read on a source page', () => {
    const unknown = skills.flatMap((skill) =>
      skill.standards
        .filter(({ framework, code }) => !lists.get(framework)?.has(code))
        .map(({ framework, code }) => `${skill.id}: ${framework} ${code}`),
    )
    expect(unknown).toEqual([])
  })

  it('has a baseline in every core subject and grade band', () => {
    for (const subject of CORE) {
      for (const [band, range] of Object.entries(BANDS)) {
        if (range[0] > 12) continue // Nothing after grade 12 is required of every learner.
        const count = skills.filter(
          ({ id, baseline, grade }) => baseline && subjectOf(id) === subject && inBand(grade, range),
        ).length
        expect(count, `${subject}, ${band}`).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('guarantees some practical skills', () => {
    const count = skills.filter(({ id, baseline }) => baseline && subjectOf(id) === 'practical').length
    expect(count).toBeGreaterThanOrEqual(7)
  })

  it('cites codes close to the grade of the skill', () => {
    const far = skills.flatMap(({ id, grade, standards }) =>
      standards
        .filter(({ code, framework }) => {
          const [from, to] = gradesOf(code, framework)
          return grade < from - 1 || grade > to + 1
        })
        .map(({ code }) => `${id} (grade ${grade}): ${code}`),
    )
    expect(far).toEqual([])
  })

  it.each([
    ['math.algebra.slope', 'math.numbers.integer-operations'],
    ['math.fractions.add-unlike', 'math.operations.times-tables'],
    ['math.algebra.linear-equations', 'math.algebra.simplify'],
    ['ela.informational.cite-evidence', 'ela.foundations.multisyllable'],
    ['ela.vocabulary.technical-words', 'ela.foundations.fluency-grade-5'],
    ['computing.data.judge-ai', 'computing.data.machine-learning'],
    ['arts.visual.body-of-work', 'arts.visual.observe-draw'],
    ['practical.tools.saw-drill', 'practical.safety.electrical-safety'],
    ['practical.tools.saw-drill', 'practical.safety.protective-gear'],
    ['practical.tools.troubleshoot', 'practical.safety.lockout'],
    ['engineering.capstone.control-protect', 'engineering.core.free-body'],
    ['engineering.capstone.control-protect', 'math.numbers.vectors'],
  ])('%s builds on %s', (id, needed) => {
    expect(requiredBy(id)).toContain(needed)
  })

  /** Update the page with `npx vitest run tests/content/skills.test.ts -u` after changing skills. */
  it('matches the coverage report', async () => {
    await expect(report()).toMatchFileSnapshot('../../docs/content/coverage.md')
  })
})

function report(): string {
  const bands = Object.keys(BANDS)
  const table = (heading: string, rows: (string | number)[][], columns: string[]) =>
    [
      `## ${heading}`,
      '',
      `| ${columns.join(' | ')} |`,
      `| ${columns.map(() => '---').join(' | ')} |`,
      ...rows.map((row) => `| ${row.join(' | ')} |`),
      '',
    ].join('\n')
  const cell = (list: typeof skills) =>
    `${list.filter(({ baseline }) => baseline).length} of ${list.length}`

  const bySubject = [...library.subjects.values()].map(({ id, title }) => {
    const own = skills.filter((skill) => subjectOf(skill.id) === id)
    return [
      title,
      ...Object.values(BANDS).map((range) => cell(own.filter(({ grade }) => inBand(grade, range)))),
      cell(own),
    ]
  })
  const byDomain = [...library.subjects.values()].flatMap(({ id, title }) => {
    const domains = new Map<string, typeof skills>()
    for (const skill of skills.filter((skill) => subjectOf(skill.id) === id)) {
      const domain = skill.id.split('.')[1]!
      domains.set(domain, [...(domains.get(domain) ?? []), skill])
    }
    return [...domains].map(([domain, list]) => {
      const grades = list.map(({ grade }) => grade)
      const name = (grade: number) => (grade === 0 ? 'K' : String(grade))
      return [title, domain, cell(list), `${name(Math.min(...grades))} to ${name(Math.max(...grades))}`]
    })
  })
  // A standard counts once, whichever of its lettered parts is cited.
  const whole = (code: string) => code.replace(/\.[a-j]$/, '')
  const byStandard = [...lists].map(([framework, codes]) => {
    const cited = new Set(
      skills.flatMap(({ standards }) =>
        standards.filter((standard) => standard.framework === framework).map(({ code }) => whole(code)),
      ),
    )
    return [framework, cited.size, new Set([...codes].map(whole)).size]
  })

  return [
    '# Skill coverage',
    '',
    'Made by `tests/content/skills.test.ts` from `content/skills/`. Do not edit it by hand.',
    '',
    'Each cell gives the baseline skills out of all skills. Baseline skills are the fundamentals that every learner is guaranteed.',
    '',
    table('By subject and grade band', bySubject, ['Subject', ...bands, 'All']),
    table('By domain', byDomain, ['Subject', 'Domain', 'Skills', 'Grades']),
    table('Standards cited', byStandard, ['Framework', 'Cited by a skill', 'In our code list']),
    'The code lists for computing and the arts are not complete yet, and a skill may cover only part of a standard it cites. [Standards](standards.md) says what is missing.',
    '',
  ].join('\n')
}
