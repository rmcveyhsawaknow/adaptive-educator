import { expect, it } from 'vitest'
import { buildFields, buildIndex, readContentFolder } from '../../scripts/content-files'
import { fieldProfiles } from '../../src/engine/fit'
import { NeedModel } from '../../src/engine/need'
import { SkillGraph } from '../../src/engine/skill-graph'
import { validateContent } from '../../src/schema/validate'

const { library } = validateContent(readContentFolder('content'))
const graph = new SkillGraph([...library.skills.values()].flatMap((file) => file.skills))
const list = buildFields(library)
const profiles = fieldProfiles(graph, list, buildIndex(library, true))

it('every field and industry says what matters in it, so it can fit somebody', () => {
  expect(profiles).toHaveLength(list.fields.length + list.industries.length)
  for (const { id, skills, aptitudes, interests, families } of profiles) {
    expect(skills.length, id).toBeGreaterThan(0)
    expect(new Set(Object.values(aptitudes)).size, id).toBeGreaterThan(1)
    expect(new Set(Object.values(interests)).size, id).toBeGreaterThan(1)
    expect(families.length, id).toBeGreaterThan(0)
  }
})

it('every field has a need for people in the US with growth beside that of all jobs', () => {
  // The year of the figures, so this holds as time goes by.
  const model = new NeedModel(list, 2026)
  for (const { id } of list.fields) {
    const { now, growth, jobs } = model.field(id, 'us')!
    expect(now?.value, id).toBeGreaterThan(0)
    expect(growth?.pace, id).toBeDefined()
    expect(jobs.length, id).toBeGreaterThan(0)
  }
})
