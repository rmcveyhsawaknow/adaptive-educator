import { describe, expect, it } from 'vitest'
import { readContentFolder } from '../../scripts/content-files'
import outbound from '../../scripts/outbound-hosts.json'
import { INTERESTS } from '../../src/engine/interests'
import { DIMENSIONS } from '../../src/engine/skill-graph'
import { validateContent } from '../../src/schema/validate'

const { library, problems } = validateContent(readContentFolder('content'))
const pathways = [...library.pathways.values()]

/** Issue #56 names these. */
const TRADES = ['welding', 'electrical', 'carpentry', 'plumbing', 'hvac', 'automotive', 'machining']
const TECHNICAL = ['it-support', 'drafting']

/** Issue #57 names these. */
const ADVANCED = [
  'mathematics',
  'physical-sciences',
  'life-sciences',
  'engineering',
  'computing',
  'humanities',
  'social-sciences',
  'arts',
]

/** Issue #583: the engineering disciplines continue "engineering" after grade 12. */
const DISCIPLINES = [
  'mechanical-engineering',
  'electrical-engineering',
  'civil-engineering',
  'fluids-engineering',
  'computer-engineering',
]

/** Issue #583: other fields that go on after grade 12. */
const FIELD_PATHS = [
  'chemistry',
  'physics',
  'life-sciences',
  'earth-and-space',
  'energy',
  'pharma',
  'ecology',
  'economics',
  'skilled-technician',
]

/** Other paths with tools, power or chemicals. */
const HANDS_ON = [
  'mechatronics',
  'lab-technician',
  'engineering',
  'chemistry',
  'energy',
  'pharma',
  ...DISCIPLINES,
]

const skills = new Map([...library.skills.values()].flatMap((file) => file.skills.map((s) => [s.id, s])))

function requiredBy(ids: readonly string[], found = new Set<string>()): Set<string> {
  for (const id of ids) {
    if (found.has(id)) continue
    found.add(id)
    requiredBy(skills.get(id)!.prerequisites, found)
  }
  return found
}

describe('pathways', () => {
  it('are valid and cover the planned trades, technical fields and advanced studies', () => {
    expect(problems).toEqual([])
    const ids = (family: string) => pathways.filter((p) => p.family === family).map(({ id }) => id)
    expect(ids('trade')).toEqual(expect.arrayContaining(TRADES))
    expect(ids('technical')).toEqual(expect.arrayContaining(TECHNICAL))
    expect(ids('advanced')).toEqual(expect.arrayContaining(ADVANCED))
  })

  it.each(pathways.map((pathway) => [pathway.id, pathway] as const))('%s is complete', (_, pathway) => {
    // Skills that belong to the trade itself, beyond what every learner gets.
    const listed = pathway.stages.flatMap(({ skills }) => skills)
    expect(listed.some((id) => !skills.get(id)!.baseline)).toBe(true)
    const urls = pathway.sources.map(({ url }) => url)
    for (const { code } of pathway.careers)
      expect(urls).toContain(`https://www.onetonline.org/link/summary/${code}`)
    // These describe the United States only.
    const american = new Set(
      pathway.sources.filter(({ url }) => /\.gov\/|onetonline|collegeboard/.test(url)).map(({ id }) => id),
    )
    for (const { id, region, sources } of pathway.nextSteps)
      if (sources?.some((source) => american.has(source))) expect(region, id).toBe('US')
    for (const { url } of pathway.sources) expect(outbound.links).toHaveProperty([new URL(url).hostname])
  })

  it.each(
    pathways
      .filter(({ id, family }) => family === 'trade' || HANDS_ON.includes(id))
      .map(({ id, stages }) => [id, stages] as const),
  )('%s teaches safety in its first stage', (_, stages) => {
    expect(stages[0].skills).toContain('practical.safety.protective-gear')
    // The rest may come through prerequisites.
    expect(requiredBy(stages.flatMap(({ skills }) => skills))).toContain(
      'practical.safety.electrical-safety',
    )
  })

  it('lead through every engineering skill, and name a technician in each discipline', () => {
    const paths = DISCIPLINES.map((id) => library.pathways.get(id)!)
    // Systems and the capstone join all five, so the shared path ends with them.
    const together = [...paths, library.pathways.get('engineering')!]
    const listed = new Set(together.flatMap(({ stages }) => stages.flatMap(({ skills }) => skills)))
    const all = library.skills.get('engineering')!.skills.map(({ id }) => id)
    expect(all.filter((id) => !listed.has(id) && !/^engineering\.(systems|capstone)\./.test(id))).toEqual(
      [],
    )
    for (const { id, careers } of paths)
      expect(
        careers.map(({ code }) => code).some((code) => /^17-3|^5/.test(code)),
        id,
      ).toBe(true)
  })

  it('lead through the skills after grade 12 of their own subjects', () => {
    const listed = new Set(
      pathways.flatMap(({ stages }) => stages.flatMap(({ skills: inStage }) => inStage)),
    )
    const own = FIELD_PATHS.flatMap((id) =>
      library.pathways.get(id)!.stages.flatMap(({ skills: ids }) => ids),
    )
    const domains = new Set(
      own.filter((id) => skills.get(id)!.grade > 12).map((id) => id.slice(0, id.lastIndexOf('.'))),
    )
    const after = [...skills.values()].filter(({ grade }) => grade > 12).map(({ id }) => id)
    expect(after.filter((id) => domains.has(id.slice(0, id.lastIndexOf('.'))) && !listed.has(id))).toEqual(
      [],
    )
  })

  it('differ enough that the recommender can tell them apart', () => {
    // The match of docs/adaptive/model.md, section 9, between two pathways.
    const alike = pathways.flatMap((a, i) =>
      pathways.slice(i + 1).flatMap((b) => {
        const match =
          (similarity(
            DIMENSIONS.map((name) => a.aptitudes[name] ?? 0),
            DIMENSIONS.map((name) => b.aptitudes[name] ?? 0),
          ) +
            similarity(
              INTERESTS.map((name) => a.interests[name] ?? 0),
              INTERESTS.map((name) => b.interests[name] ?? 0),
            )) /
          2
        return match > 0.96 ? [`${a.id} and ${b.id}: ${match.toFixed(3)}`] : []
      }),
    )
    expect(alike).toEqual([])
  })
})

/** Cosine after taking away each average. */
function similarity(a: number[], b: number[]): number {
  const centered = (list: number[]) => {
    const average = list.reduce((sum, value) => sum + value, 0) / list.length
    return list.map((value) => value - average)
  }
  const [x, y] = [centered(a), centered(b)]
  const dot = (p: number[], q: number[]) => p.reduce((sum, value, i) => sum + value * q[i]!, 0)
  return dot(x, y) / Math.sqrt(dot(x, x) * dot(y, y))
}
