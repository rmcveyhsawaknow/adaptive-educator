import { describe, expect, it } from 'vitest'
import model from '../../content/models/woman-body-and-bones.json'
import { SCALE, stored } from '../../art/study/human-body'
import { build } from '../../art/study/woman-body-and-bones'
import { hiddenIn } from '../../src/env/study/model'
import type { StudyModel } from '../../src/schema/content'

const body = model as StudyModel
const made = build('low').bodies
const boxes = (part: string) =>
  made
    .find((one) => one.part === part)!
    .pieces.map(({ geometry }) => {
      geometry.computeBoundingBox()
      return geometry.boundingBox!
    })
const least = (part: string, axis: 'x' | 'y' | 'z') =>
  Math.min(...boxes(part).map(({ min }) => min[axis] / SCALE))
const most = (part: string, axis: 'x' | 'y' | 'z') =>
  Math.max(...boxes(part).map(({ max }) => max[axis] / SCALE))
const count = (part: string) => boxes(part).length

describe("the woman's body with its bones", () => {
  it('has a shape for each part', () => {
    expect(made.map(({ part }) => part).sort()).toEqual(body.parts.map(({ id }) => id).sort())
  })

  it('shows the outside and bones, and nothing else', () => {
    expect(body.groups!.map(({ id }) => id)).toEqual(['outside', 'bone'])
    expect(body.layers!.map(({ id }) => id)).toEqual(['bones'])
    const gone = hiddenIn(body, 'bones')
    for (const { id, group } of body.parts) expect(gone.includes(id), id).toBe(group === 'outside')
  })

  it('stands on the floor, about 1.66 meters tall', () => {
    expect(least('skin', 'y')).toBeCloseTo(0, 2)
    expect(most('hair', 'y')).toBeGreaterThan(1.64)
    expect(most('hair', 'y')).toBeLessThan(1.7)
  })

  it('has the bones of both sides in their places', () => {
    for (const part of ['collarbones', 'shoulder-blades', 'upper-arm-bones', 'thigh-bones', 'kneecaps'])
      expect(
        boxes(part)
          .map(({ min, max }) => Math.sign(min.x + max.x))
          .sort(),
        part,
      ).toEqual([-1, 1])
    expect(count('forearm-bones')).toBe(4)
    // The thin bone of the lower leg touches the thick one, so each leg is one shape.
    expect(count('lower-leg-bones')).toBe(2)
    // Two of the 24 ribs are joined by cartilage that turned to bone.
    expect(count('ribs')).toBe(23)
    expect(least('thigh-bones', 'y')).toBeGreaterThan(most('lower-leg-bones', 'y') - 0.05)
    expect(least('shoulder-blades', 'z')).toBeLessThan(least('collarbones', 'z'))
  })

  it('stores no skin below the clothes', () => {
    const { places, index } = stored('woman-body.bin.gz').get('skin')!
    const trunk = new Set(index)
    // From the thighs to the chest, away from the hems. The arms and hands hang farther out.
    const bare = [...trunk].filter((i) => {
      const [x, y] = [Math.abs(places[i * 3]), places[i * 3 + 1]]
      return y > 0.62 && y < 1.33 && x < (y < 1.15 ? 0.17 : 0.1)
    })
    expect(bare).toEqual([])
  })
})
