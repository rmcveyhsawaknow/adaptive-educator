import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import model from '../../content/models/bending-arm.json'
import type { Body } from '../../art/study/kit'
import { build, movesOf, outerSkin, real, rimOf, spotOf, turned } from '../../art/study/bending-arm'
import {
  backAt,
  BEND,
  bentAt,
  FOREARM,
  frontAt,
  MOUNT,
  SHAPES,
  shapesAt,
  shareAt,
} from '../../art/study/bending-arm-motion'
import { stored } from '../../art/study/human-body'
import { hiddenIn } from '../../src/env/study/model'
import type { StudyModel } from '../../src/schema/content'

const arm = model as StudyModel
const shapes = stored('bending-arm.bin.gz')
const { pulls, move } = movesOf(shapes)
const pointsOf = (places: Float32Array) =>
  Array.from({ length: places.length / 3 }, (_, i) => new Vector3().fromArray(places, i * 3))
const points = (part: string) => pointsOf(shapes.get(part)!.places)
const gap = (a: readonly Vector3[], b: readonly Vector3[]) =>
  Math.min(...a.map((one) => Math.min(...b.map((other) => one.distanceTo(other)))))
const at = (id: string) => arm.steps!.find((step) => step.id === id)!.at!

/** How often the surface goes around a point: about 1 inside and 0 outside */
const around = (corners: Float64Array, { x, y, z }: Vector3) => {
  let sum = 0
  for (let i = 0; i < corners.length; i += 9) {
    const [ax, ay, az] = [corners[i]! - x, corners[i + 1]! - y, corners[i + 2]! - z]
    const [bx, by, bz] = [corners[i + 3]! - x, corners[i + 4]! - y, corners[i + 5]! - z]
    const [cx, cy, cz] = [corners[i + 6]! - x, corners[i + 7]! - y, corners[i + 8]! - z]
    const [a, b, c] = [Math.hypot(ax, ay, az), Math.hypot(bx, by, bz), Math.hypot(cx, cy, cz)]
    const volume = ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)
    const [ab, bc, ca] = [
      ax * bx + ay * by + az * bz,
      bx * cx + by * cy + bz * cz,
      cx * ax + cy * ay + cz * az,
    ]
    sum += 2 * Math.atan2(volume, a * b * c + ab * c + bc * a + ca * b)
  }
  return sum / (4 * Math.PI)
}

describe('the bending arm', () => {
  it('has a shape for each part, and the skin in two halves', () => {
    const { bodies } = build('low')
    expect([...new Set(bodies.map(({ part }) => part))].sort()).toEqual(
      arm.parts.map(({ id }) => id).sort(),
    )
    expect(bodies.filter(({ part }) => part === 'skin')).toHaveLength(2)
  })

  it('bends and straightens once in a cycle, and stands still at each step', () => {
    const turns = { hang: 0, bent: 1, straight: 0 }
    for (const [id, bent] of Object.entries(turns)) expect(bentAt(at(id)), id).toBe(bent)
    expect(bentAt(at('bend'))).toBeGreaterThan(0.3)
    expect(bentAt(at('push'))).toBeGreaterThan(0.3)
    expect(bentAt(at('bend') + 0.02)).toBeGreaterThan(bentAt(at('bend')))
    expect(bentAt(at('push') + 0.02)).toBeLessThan(bentAt(at('push')))
  })

  it('shows the arrow of the side that pulls, never both', () => {
    for (let phase = 0; phase <= 1; phase += 0.01) expect(Math.min(frontAt(phase), backAt(phase))).toBe(0)
    for (const [id, front, back] of [
      ['hang', 0, 0],
      ['bend', 1, 0],
      ['bent', 1, 0],
      ['push', 0, 1],
      ['straight', 0, 0],
    ] as const)
      expect([frontAt(at(id)), backAt(at(id))], id).toEqual([front, back])
  })

  it('moves the forearm and the hand as one piece', () => {
    const from = ['ulna', 'radius', 'hand-bones'].flatMap((part) =>
      points(part).filter((_, i) => i % 40 === 0),
    )
    const to = from.map((one) => turned(one, 1))
    for (let i = 1; i < from.length; i++)
      expect(to[i]!.distanceTo(to[0]!)).toBeCloseTo(from[i]!.distanceTo(from[0]!), 6)
    // The hand comes up to the front.
    expect(to.at(-1)!.y).toBeGreaterThan(from.at(-1)!.y + 0.2)
    // The parts that turn as a whole do so by the place of their body, not by stored shapes.
    const { bodies, pose } = build('low')
    for (const part of ['ulna', 'radius', 'hand-bones', 'hand-muscles']) {
      expect(bodies.find(({ name }) => name === part)!.morphs, part).toBeUndefined()
      const { w } = pose!(at('bent'))[part]!.rotation!
      expect(2 * Math.acos(w), part).toBeCloseTo(BEND, 6)
    }
  })

  it('makes the muscles in front shorter and the one behind longer', () => {
    let last = { biceps: 1, brachialis: 1, triceps: 1 }
    for (const bent of [0.25, 0.5, 0.75, 1]) {
      const now = {
        biceps: pulls.biceps!.share(bent),
        brachialis: pulls.brachialis!.share(bent),
        triceps: pulls.triceps!.share(bent),
      }
      expect(now.biceps).toBeLessThan(last.biceps)
      expect(now.brachialis).toBeLessThan(last.brachialis)
      expect(now.triceps).toBeGreaterThan(last.triceps)
      last = now
    }
    // A muscle cannot get shorter than about half its length.
    expect(last.biceps).toBeGreaterThan(0.6)
    expect(last.biceps).toBeLessThan(0.8)
  })

  it('makes a muscle thicker as it gets shorter', () => {
    const wide = (bent: number) => {
      // Across, where the arm does not turn
      const sides = points('biceps').map((one) => spotOf(move('biceps', one, bent)).side)
      return Math.max(...sides) - Math.min(...sides)
    }
    expect(wide(1)).toBeGreaterThan(wide(0) * 1.05)
  })

  it('keeps the tendons on their bones', () => {
    for (const [muscle, bone] of [
      ['biceps', 'radius'],
      ['brachialis', 'ulna'],
      ['triceps', 'ulna'],
    ] as const) {
      const ends = points(muscle)
        .sort((a, b) => a.y - b.y)
        .slice(0, 25)
      for (const bent of [0, 0.5, 1])
        expect(
          gap(
            ends.map((one) => move(muscle, one, bent)),
            points(bone).map((one) => move(bone, one, bent)),
          ),
          `${muscle} at ${bent}`,
        ).toBeLessThan(0.004)
    }
  })

  it('never lets soft points change their order around the elbow', () => {
    let last = -Infinity
    for (let angle = FOREARM - Math.PI * 1.999 + Math.PI; angle < FOREARM + Math.PI; angle += 0.01) {
      const to = angle - shareAt(angle) * BEND
      expect(to).toBeGreaterThan(last)
      last = to
    }
  })

  it('weighs the stored shapes so that they always add up', () => {
    for (let phase = 0; phase < 1; phase += 0.03) {
      const weights = shapesAt(phase, 6)
      const sum = weights.reduce((a, b) => a + b, 0)
      expect(sum).toBeCloseTo(Math.min(1, bentAt(phase) * 6), 6)
    }
  })

  describe.each(['low', 'medium', 'high'] as const)('as it is drawn on the %s tier', (tier) => {
    const { bodies, pose } = build(tier)
    const moments = [0.03, 0.2, 0.225, 0.25, 0.28, 0.31, 0.45]
    /** The points of a body at a moment, moved by its stored shapes and by its pose, as the app does. */
    const drawn = (body: Body, phase: number, every = 1) => {
      const { position, rotation, morphs } = pose!(phase)[body.name] ?? {}
      return body.pieces.flatMap(({ geometry }) => {
        const places = geometry.getAttribute('position')
        const out: Vector3[] = []
        for (let i = 0; i < places.count; i += every) {
          const from = new Vector3().fromBufferAttribute(places, i)
          const now = from.clone()
          morphs?.forEach((weight, k) => {
            if (weight) now.addScaledVector(body.morphs![k]!(from.clone()).sub(from), weight)
          })
          if (rotation) now.applyQuaternion(rotation)
          if (position) now.add(position)
          out.push(now)
        }
        return out
      })
    }
    const outer = outerSkin(shapes.get('skin')!, tier)
    const count = outer.places.length / 3
    const halves = bodies.filter(({ part }) => part === 'skin')
    /** Both halves hold all points of the skin, first those of the outer side, and draw only their own triangles. */
    const triangles = halves.map(({ pieces }) => {
      const index = [...pieces[0]!.geometry.index!.array]
      return index.filter((_, i) => [0, 1, 2].every((k) => index[i - (i % 3) + k]! < count))
    })

    it('stores all shapes and uses them', () => {
      for (const { name, morphs } of bodies)
        if (morphs) {
          expect(morphs, name).toHaveLength(SHAPES[tier])
          expect(pose!(at('bent'))[name]!.morphs!.at(-1), name).toBe(1)
        }
      expect(SHAPES[tier]).toBeGreaterThan(2)
    })

    it('leaves no gap between the two halves of the skin', () => {
      const [above, below] = triangles.map((index) => new Set(index))
      const both = [...above!].filter((i) => below!.has(i))
      expect(both.length).toBeGreaterThan(20)
      for (const phase of moments) {
        const [one, other] = halves.map((half) => drawn(half, phase))
        for (const i of both) expect(one![i]!.distanceTo(other![i]!)).toBeLessThan(0.0004)
      }
    })

    it('keeps the shoulder still', () => {
      const [above] = halves
      const [before, after] = [at('hang'), at('bent')].map((phase) => drawn(above!, phase))
      const isHigh = pointsOf(outer.places).map((one) => one.y > 1.3)
      const moved = before!
        .slice(0, count)
        .filter((one, i) => isHigh[i] && one.distanceTo(after![i]!) > 0.003)
      expect(moved).toEqual([])
      // The cover at the armpit does not move, so the edge of the skin must not leave it.
      for (const i of new Set(rimOf(outer).flat()))
        expect(before![i]!.distanceTo(after![i]!)).toBeLessThan(0.0016)
    })

    it('keeps every muscle and bone inside the skin', () => {
      // The open end at the shoulder is closed, as by the plate.
      const rim = rimOf(outer)
      // Points right at the plate are cut off there, so they are left out.
      const plate = new Vector3(...MOUNT.toward)
      const isFree = (one: Vector3) => real(one.clone()).dot(plate) < MOUNT.at - 0.004
      let checked = 0
      for (const phase of moments) {
        const skins = halves.map((half) => drawn(half, phase))
        const corners: Vector3[] = triangles.flatMap((index, half) => index.map((i) => skins[half]![i]!))
        const edge = rim.map(([from, to]) => [skins[0]![from]!, skins[0]![to]!] as const)
        const middle = edge.reduce((sum, [from]) => sum.add(from), new Vector3()).divideScalar(edge.length)
        for (const [from, to] of edge) corners.push(to, from, middle)
        const flat = new Float64Array(corners.flatMap((one) => one.toArray()))
        for (const body of bodies) {
          if (body.part === 'skin' || arm.parts.find(({ id }) => id === body.part)!.group === 'around')
            continue
          // The biceps comes nearest to the skin.
          const every = { low: 9, medium: 61, high: 211 }[tier] / (body.part === 'biceps' ? 8 : 1)
          for (const one of drawn(body, phase, Math.ceil(every))) {
            if (!isFree(one)) continue
            checked++
            if (around(flat, one) < 0.5)
              expect.fail(
                `${body.name} comes through the skin at ${real(one).toArray().join()}, moment ${phase}`,
              )
          }
        }
      }
      expect(checked).toBeGreaterThan(900)
    }, 60_000)

    it('has its solids the right way out', () => {
      for (const { name, pieces } of bodies)
        if (['holder', 'pull-front', 'pull-back'].includes(name))
          for (const { geometry } of pieces) {
            const { position } = geometry.attributes
            const index = geometry.index!.array
            const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()]
            let volume = 0
            for (let i = 0; i < index.length; i += 3) {
              a.fromBufferAttribute(position!, index[i]!)
              b.fromBufferAttribute(position!, index[i + 1]!)
              c.fromBufferAttribute(position!, index[i + 2]!)
              volume += a.dot(b.cross(c)) / 6
            }
            expect(volume, name).toBeGreaterThan(0)
          }
    })
  })

  it('has a view of the muscle pair alone, and one of the bones', () => {
    const left = (view: string) => {
      const gone = hiddenIn(arm, view)
      return arm.parts
        .filter(({ id, group }) => !gone.includes(id) && group !== 'around')
        .map(({ id }) => id)
    }
    const bones = ['shoulder-bones', 'upper-arm-bone', 'ulna', 'radius', 'hand-bones']
    expect(left('pair')).toEqual(['biceps', 'brachialis', 'triceps', ...bones])
    expect(left('bones')).toEqual(bones)
  })
})
