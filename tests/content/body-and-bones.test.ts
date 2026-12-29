import { describe, expect, it } from 'vitest'
import model from '../../content/models/body-and-bones.json'
import whole from '../../content/models/human-body.json'
import { build } from '../../art/study/body-and-bones'
import { SCALE } from '../../art/study/human-body'
import { hiddenIn } from '../../src/env/study/model'
import type { StudyModel } from '../../src/schema/content'

const body = model as StudyModel
const made = build('low').bodies
const least = (part: string, axis: 'y' | 'z') =>
  Math.min(
    ...made
      .find((one) => one.part === part)!
      .pieces.map(({ geometry }) => {
        geometry.computeBoundingBox()
        return geometry.boundingBox!.min[axis] / SCALE
      }),
  )
const count = (part: string) => made.find((one) => one.part === part)!.pieces.length

describe('the body with its bones, for grades 3 to 5', () => {
  it('has a shape for each part', () => {
    expect(made.map(({ part }) => part).sort()).toEqual(body.parts.map(({ id }) => id).sort())
  })

  it('shows no muscles, in shapes, parts, groups or views', () => {
    const muscles = whole.parts.filter(({ group }) => group === 'muscle').map(({ id }) => id)
    expect(muscles.length).toBeGreaterThan(20)
    for (const { id } of body.parts) expect(muscles).not.toContain(id)
    expect(made.flatMap(({ pieces }) => pieces).some(({ surface }) => surface === 'muscle')).toBe(false)
    expect(body.groups!.map(({ id }) => id)).toEqual(['outside', 'bone'])
    expect(body.layers!.map(({ id }) => id)).toEqual(['bones'])
  })

  it('shows all the bones and nothing else in the last view', () => {
    const gone = hiddenIn(body, 'bones')
    for (const { id, group } of body.parts) expect(gone.includes(id), id).toBe(group === 'outside')
  })

  it('tells ribs from cartilage and collarbones from shoulder blades', () => {
    expect(count('ribs')).toBe(24)
    // The breastbone is in three pieces. Ribs 1 to 7 have their cartilage, on each side.
    expect(count('breastbone')).toBe(3 + 2 * 7)
    expect(count('collarbones')).toBe(2)
    expect(count('shoulder-blades')).toBe(2)
    // In real meters, from the feet up and from the back to the front
    expect(least('collarbones', 'y')).toBeGreaterThan(1.35)
    expect(least('shoulder-blades', 'y')).toBeLessThan(1.3)
    expect(least('ribs', 'z')).toBeLessThan(0.02)
    expect(least('breastbone', 'z')).toBeGreaterThan(0.1)
  })
})
