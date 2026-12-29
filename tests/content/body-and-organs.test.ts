import { describe, expect, it } from 'vitest'
import model from '../../content/models/body-and-organs.json'
import { build } from '../../art/study/body-and-organs'
import { pieces, SCALE, stored } from '../../art/study/human-body'
import { ORGANS, organOf } from '../../art/study/human-organs-parts'
import { hiddenIn } from '../../src/env/study/model'
import type { StudyModel } from '../../src/schema/content'

const body = model as StudyModel
const shapes = stored('human-organs.bin.gz')
/** The smallest and the largest place of a part on an axis, in real meters. His right is below zero on x. */
const span = (part: string, axis: 0 | 1 | 2, from = shapes) => {
  const own = from.get(part)!.places.filter((_, i) => i % 3 === axis)
  return [own.reduce((a, b) => Math.min(a, b)), own.reduce((a, b) => Math.max(a, b))] as const
}
const middle = (part: string, axis: 0 | 1 | 2) => {
  const [low, high] = span(part, axis)
  return (low + high) / 2
}

describe('the body with its organs', () => {
  it('has a shape for each part, on each tier', () => {
    for (const tier of ['low', 'medium', 'high'] as const) {
      const { bodies } = build(tier)
      expect(bodies.map(({ part }) => part).sort()).toEqual(body.parts.map(({ id }) => id).sort())
      for (const { part, pieces } of bodies) expect(pieces.length, part).toBeGreaterThan(0)
    }
  })

  it('leaves out what has to do with reproduction', () => {
    for (const name of [
      'Prostate',
      'Left testis',
      'Right epididymis',
      'Left seminal vesicle',
      'Corpus cavernosum of penis',
      'Left deferent duct',
      'Urethra',
      'External anal sphincter',
    ])
      expect(organOf(name), name).toBeUndefined()
    const known = [
      ...ORGANS.map(([part]) => part),
      'lungs',
      'plain-cerebrum',
      'plain-small-bowel',
      'plain-spine',
      'plain-skull',
    ]
    expect([...shapes.keys()].sort()).toEqual(known.sort())
  })

  it('tells organs from the vessels and nerves beside them', () => {
    for (const [name, part] of [
      ['Left kidney', 'kidneys'],
      ['Left renal artery', 'arteries'],
      ['Right renal vein', 'veins'],
      ['Left pulmonary artery', 'lung-arteries'],
      ['Superior mesenteric vein', 'portal-vein'],
      ['Superior segmental branch of right renal artery', undefined],
      ['Transverse mesocolon', undefined],
      ['Cavity of left ventricle', undefined],
    ] as const)
      expect(organOf(name), name).toBe(part)
  })

  it('has each organ on its own side, and in the right order from top to bottom', () => {
    for (const part of ['liver', 'gallbladder']) expect(middle(part, 0), part).toBeLessThan(-0.005)
    for (const part of ['spleen', 'stomach', 'heart']) expect(middle(part, 0), part).toBeGreaterThan(0.015)
    const down = [
      'cerebrum',
      'cerebellum',
      'voice-box',
      'lungs',
      'heart',
      'liver',
      'kidneys',
      'small-bowel',
      'bladder',
    ]
    const heights = down.map((part) => middle(part, 1))
    expect(heights).toEqual([...heights].sort((a, b) => b - a))
    // The gullet lies behind the heart, and the pancreas behind the stomach.
    expect(middle('gullet', 2)).toBeLessThan(middle('heart', 2))
    expect(middle('pancreas', 2)).toBeLessThan(middle('stomach', 2))
  })

  it('has three lobes in the right lung and two in the left, inside the ribs and above the diaphragm', () => {
    const lobes = pieces(shapes.get('lungs')!)
    const sides = lobes.map(({ places }) => places.filter((_, i) => i % 3 === 0))
    expect(sides.filter((xs) => xs.every((x) => x < 0))).toHaveLength(3)
    expect(sides.filter((xs) => xs.every((x) => x > 0))).toHaveLength(2)
    const ribs = span('ribs', 0, stored())
    const lungs = span('lungs', 0)
    expect(lungs[0]).toBeGreaterThan(ribs[0])
    expect(lungs[1]).toBeLessThan(ribs[1])
    expect(span('lungs', 1)[0]).toBeGreaterThan(span('diaphragm', 1, stored())[0])
    // The airways in them do not stick out at the sides.
    const airways = span('windpipe', 0)
    expect(airways[0]).toBeGreaterThan(lungs[0])
    expect(airways[1]).toBeLessThan(lungs[1])
    // Nor at the tops, beside the windpipe.
    const { places } = shapes.get('windpipe')!
    const top = span('lungs', 1)[1]
    const loose = places.filter((y, i) => i % 3 === 1 && y > top && Math.abs(places[i - 1]!) > 0.02)
    expect(loose).toHaveLength(0)
  })

  it('takes off the outside first, then the bones, then the large organs', () => {
    const left = (view: string) => {
      const gone = hiddenIn(body, view)
      return body.parts.filter(({ id }) => !gone.includes(id))
    }
    expect(left('bones-and-organs').some(({ group }) => group === 'outside')).toBe(false)
    // The spine and the pelvis stay, so that the learner sees where the organs lie.
    expect(
      left('organs')
        .filter(({ group }) => group === 'bone')
        .map(({ id }) => id),
    ).toEqual(['spine', 'pelvis'])
    const deep = left('deep-organs').map(({ id }) => id)
    expect(deep).toEqual(expect.arrayContaining(['kidneys', 'pancreas', 'windpipe', 'gullet', 'arteries']))
    for (const part of ['lungs', 'liver', 'stomach', 'heart']) expect(deep).not.toContain(part)
  })

  it('has its size in common with the body that shows the muscles', () => {
    const kidney = build('high').bodies.find(({ part }) => part === 'kidneys')!.pieces[0]!.geometry
    kidney.computeBoundingBox()
    const { min, max } = kidney.boundingBox!
    // About 11 centimeters tall
    expect((max.y - min.y) / SCALE).toBeGreaterThan(0.09)
    expect((max.y - min.y) / SCALE).toBeLessThan(0.13)
  })
})
