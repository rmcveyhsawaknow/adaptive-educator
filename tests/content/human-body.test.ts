import { describe, expect, it } from 'vitest'
import model from '../../content/models/human-body.json'
import { BONES, OUTSIDE, pieces, stored, walled } from '../../art/study/human-body'
import { partOf } from '../../art/study/human-body-parts'
import { hiddenIn } from '../../src/env/study/model'
import type { StudyModel } from '../../src/schema/content'

const body = model as StudyModel
const shapes = stored()
/** Whether a point of a part passes a test. */
const some = (part: string, test: (x: number, y: number, z: number) => boolean) => {
  const { places } = shapes.get(part)!
  for (let i = 0; i < places.length; i += 3)
    if (test(places[i]!, places[i + 1]!, places[i + 2]!)) return true
  return false
}

describe('the human body', () => {
  it('has a stored shape for each part', () => {
    const stored = [...shapes.keys()].filter((part) => part !== 'irises')
    expect(stored.sort()).toEqual(body.parts.map(({ id }) => id).sort())
  })

  it('stores no skin below the clothes', () => {
    // Trunk and hips, between the hems. The hands hang farther out.
    expect(some('skin', (x, y) => y > 0.7 && y < 1.25 && Math.abs(x) < 0.12)).toBe(false)
    expect(some('clothes', (x, y) => y > 0.7 && y < 1.25 && Math.abs(x) < 0.12)).toBe(true)
  })

  it('takes the clothes off only together with the skin', () => {
    for (const { id } of body.layers!)
      expect(hiddenIn(body, id)).toEqual(expect.arrayContaining([...OUTSIDE]))
    for (const part of OUTSIDE) expect(body.parts.find(({ id }) => id === part)!.layer).toBe('shell')
  })

  it('shows only bones in the last view', () => {
    const gone = hiddenIn(body, 'bones')
    expect(body.parts.map(({ id }) => id).filter((id) => !gone.includes(id))).toEqual([...BONES])
  })

  it('has bones on both sides, in the numbers that the texts give', () => {
    // Pieces of the breastbone and the cartilage lie in the middle, in front of the ends of the ribs.
    const sides = pieces(shapes.get('ribs')!).filter(({ places }) =>
      places.some((z, i) => i % 3 === 2 && z < 0.09),
    )
    expect(sides).toHaveLength(24)
    for (const part of ['thigh-bones', 'kneecaps', 'upper-arm-bones'])
      expect(pieces(shapes.get(part)!), part).toHaveLength(2)
    for (const part of ['forearm-bones', 'lower-leg-bones', 'shoulder-bones'])
      expect(pieces(shapes.get(part)!), part).toHaveLength(4)
    expect(pieces(shapes.get('hand-bones')!)).toHaveLength(2 * 27)
    // With the two tiny bones below each big toe
    expect(pieces(shapes.get('foot-bones')!)).toHaveLength(2 * (26 + 2))
  })

  // Heights and widths of the bones that these muscles are attached to, in meters.
  it('has the broad back muscles from the spine and the pelvis to the upper arms', () => {
    const at = 'broad-back-muscles'
    expect(pieces(shapes.get(at)!)).toHaveLength(2)
    expect(some(at, (x, y) => Math.abs(x) < 0.01 && y > 1.24)).toBe(true)
    expect(some(at, (x, y) => Math.abs(x) < 0.01 && y < 1.01)).toBe(true)
    expect(some(at, (x, y) => Math.abs(x) > 0.08 && y < 1.04)).toBe(true)
    // At the small of the back it goes in to the spine.
    expect(some(at, (x, y, z) => Math.abs(x) < 0.005 && y > 1.05 && y < 1.1 && z > 0.02)).toBe(true)
    for (const side of [-1, 1])
      expect(some(at, (x, y, z) => x * side > 0.16 && y > 1.32 && z > 0.07)).toBe(true)
  })

  it('has the straight belly muscle from the pelvis to the ribs, beside the wide one', () => {
    const [straight, wide] = [true, false].map((isMiddle) =>
      pieces(shapes.get('belly-muscles')!).filter(
        ({ places }) => places.every((x, i) => i % 3 || Math.abs(x) < 0.075) === isMiddle,
      ),
    )
    expect(straight).toHaveLength(2)
    expect(wide).toHaveLength(2)
    for (const { places } of straight!) {
      const heights = [...places].filter((_, i) => i % 3 === 1)
      expect(Math.min(...heights)).toBeLessThan(0.9)
      expect(Math.max(...heights)).toBeGreaterThan(1.25)
    }
    // Its top lies on the front of the cartilage, not behind it.
    const front = (list: { places: Float32Array }[]) =>
      Math.max(
        ...list.flatMap(({ places }) =>
          [...places].filter((_, i) => {
            const [x, y] = [Math.abs(places[i - 2]!), places[i - 1]!]
            return i % 3 === 2 && x > 0.03 && x < 0.05 && y > 1.225 && y < 1.245
          }),
        ),
      )
    expect(front(straight!)).toBeGreaterThan(front(pieces(shapes.get('ribs')!)))
    // At the height of the navel the wide one ends where the straight one does.
    for (const { places } of wide!)
      for (let i = 0; i < places.length; i += 3)
        if (Math.abs(places[i + 1]! - 1.05) < 0.03 && places[i + 2]! > 0.12)
          expect(Math.abs(places[i]!)).toBeGreaterThan(0.054)
  })

  it('has two chewing muscles on each side, from the skull to the jaw', () => {
    const muscles = pieces(shapes.get('chewing-muscles')!)
    expect(muscles).toHaveLength(4)
    const spans = muscles.map(({ places }) => {
      const heights = [...places].filter((_, i) => i % 3 === 1)
      return [Math.min(...heights), Math.max(...heights)] as const
    })
    // From the arch of the cheekbone to the corner of the jaw
    expect(spans.filter(([low, high]) => low < 1.53 && high > 1.57 && high < 1.6)).toHaveLength(2)
    // From the side of the skull to the jaw below the arch
    expect(spans.filter(([low, high]) => low < 1.59 && low > 1.55 && high > 1.65)).toHaveLength(2)
  })

  it('sorts the names of the archive into parts', () => {
    for (const [name, part] of [
      ['Distal phalanx of left index finger', 'hand-bones'],
      ['Right abductor hallucis', 'foot-muscles'],
      ['Left flexor pollicis brevis', 'hand-muscles'],
      ['Right extensor pollicis brevis', 'forearm-muscles'],
      ['Left pronator teres', 'forearm-muscles'],
      ['Left teres major', 'shoulder-blade-muscles'],
      ['Proper palmar digital vein of left index finger', undefined],
      ['Dorsal venous network of left hand', undefined],
      ['Dorsal digital artery of right foot', undefined],
      ['Left stylohyoid ligament', undefined],
      ['Pubic hair', undefined],
    ] as const)
      expect(partOf(name), name).toBe(part)
  })

  it('stands on its feet, about 1.7 meters tall', () => {
    expect(some('skin', (_, y) => y < 0.005)).toBe(true)
    expect(some('hair', (_, y) => y > 1.7)).toBe(true)
    expect(some('hair', (_, y) => y > 1.76)).toBe(false)
  })

  it('makes a closed wall of an open sheet, so that a cut shows its thickness', () => {
    const sheet = {
      places: Float32Array.of(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0),
      index: Uint32Array.of(0, 1, 2, 0, 2, 3),
    }
    const { places, index } = walled(sheet, 0.1)
    expect(places).toHaveLength(24)
    const edges = new Map<string, number>()
    for (let i = 0; i < index.length; i++) {
      const to = index[i % 3 === 2 ? i - 2 : i + 1]!
      edges.set(`${index[i]},${to}`, (edges.get(`${index[i]},${to}`) ?? 0) + 1)
    }
    for (const [edge, count] of edges) {
      expect(count).toBe(1)
      expect(edges.has(edge.split(',').reverse().join())).toBe(true)
    }
  })
})
