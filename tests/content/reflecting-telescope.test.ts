import { describe, expect, it } from 'vitest'
import { FRAMES, headAt, JUMPS, stepAt } from '../../art/study/flow'
import {
  FACE,
  FOCAL,
  IMAGE,
  larger,
  LENS,
  MIRROR,
  onLens,
  onMirror,
  onSmall,
  placed,
  RAYS,
  rise,
  SMALL,
  TUBE,
  WAYS,
} from '../../art/study/reflecting-telescope-motion'
import model from '../../content/models/reflecting-telescope.json'

type Spot = readonly [number, number]
const minus = (a: Spot, b: Spot): Spot => [a[0] - b[0], a[1] - b[1]]
const unit = ([x, y]: Spot): Spot => [x / Math.hypot(x, y), y / Math.hypot(x, y)]
/** How a ray goes on after a mirror, for the direction that stands upright on the mirror. */
const mirrored = (ray: Spot, normal: Spot): Spot => {
  const along = 2 * (ray[0] * normal[0] + ray[1] * normal[1])
  return [ray[0] - along * normal[0], ray[1] - along * normal[1]]
}
const close = (a: Spot, b: Spot, digits: number) => {
  expect(a[0]).toBeCloseTo(b[0], digits)
  expect(a[1]).toBeCloseTo(b[1], digits)
}

describe('the reflecting telescope', () => {
  it('sends each ray back as a mirror does', () => {
    for (const x of RAYS) {
      // The slope of a parabola
      const normal = unit([-x / (2 * FOCAL), 1])
      close(mirrored([0, -1], normal), unit(minus(onSmall(x), onMirror(x))), 9)
      expect(rise(x)).toBeLessThan(rise(MIRROR))
    }
  })

  it('turns the light by 90 degrees at the small mirror', () => {
    const normal = unit([1, -1])
    for (const x of RAYS) {
      const before = unit(minus(onSmall(x), onMirror(x)))
      close(mirrored(before, normal), unit(minus(onLens(x), onSmall(x))), 9)
    }
    // The ray in the middle goes straight up, and then straight to the side
    close(onSmall(0), [0, SMALL], 9)
    close(onLens(0), [LENS, SMALL], 9)
  })

  it('brings all rays to one point, outside the tube', () => {
    for (const x of RAYS) {
      const [a, b] = [onSmall(x), onLens(x)]
      const share = (IMAGE - a[0]) / (b[0] - a[0])
      expect(a[1] + (b[1] - a[1]) * share).toBeCloseTo(SMALL, 9)
      // And then they are on the other side
      expect(Math.sign(b[1] - SMALL)).toBe(-Math.sign(a[1] - SMALL))
    }
    expect(IMAGE).toBeGreaterThan(TUBE)
    // Main mirror to small mirror to image is the focal length
    expect(SMALL - FACE + IMAGE).toBeCloseTo(FOCAL, 9)
  })

  it('gives the eye a thin beam of parallel rays', () => {
    const [a, b] = WAYS['light-to-the-eye']!.map((way) => way.line)
    const width = (i: 0 | 1) => Math.hypot(...minus(a![i]!, b![i]!))
    expect(width(1)).toBeCloseTo(width(0), 9)
    // As many times thinner as things look larger
    expect((2 * RAYS[3]) / width(0)).toBeCloseTo(larger(FOCAL * 1000, (LENS - IMAGE) * 1000), 0)
  })

  it('hands the light on without a gap', () => {
    const [first, second] = [WAYS.starlight!, WAYS['gathered-light']!]
    first.forEach((way, i) => expect(way.line.at(-1)).toEqual(second[i]!.line[0]))
    expect(headAt(first[0]!, 4, 1).x).toBeCloseTo(placed(onMirror(RAYS[0]))[0], 9)
    for (const jump of JUMPS) expect(jump * FRAMES).toBeCloseTo(Math.round(jump * FRAMES), 9)
    for (const { at } of model.steps) expect(stepAt(at)).toBeCloseTo(0.45, 2)
  })

  it('works out how much larger things look', () => {
    const [setting] = model.settings
    const [reading] = model.readings
    expect([larger(setting!.min, 20), larger(setting!.max, 20)]).toEqual([reading!.from, reading!.to])
  })
})
