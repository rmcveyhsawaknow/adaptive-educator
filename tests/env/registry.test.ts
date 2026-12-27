import { describe, expect, it } from 'vitest'
import sample from '../../content/courses/sample-fractions/course.json'
import { placeFor, type Setting } from '../../src/env/registry'

const inside = (environment: object, place?: Setting['place']) =>
  ({ course: { environment }, place }) as Setting

describe('placeFor', () => {
  it('places a course from its metadata alone', () => {
    expect(placeFor(inside(sample.environment), { space: 'private' }).environment).toBe('study-nook')
    expect(placeFor(inside({ kind: 'trade', bay: 'welding-booth' }), { space: 'shared' })).toEqual({
      environment: 'workshop',
      bay: 'welding-booth',
      variant: undefined,
    })
  })

  it('follows the learner for book work', () => {
    expect(placeFor(inside({ kind: 'book' }), { space: 'shared' }).environment).toBe('classroom')
    expect(placeFor(inside({ kind: 'book' }), { space: 'private' }).environment).toBe('study-nook')
  })

  it('lets a lesson or lab move within the course theme', () => {
    const setting = inside({ kind: 'history', variant: 'egypt', bay: 'entrance' }, { bay: 'tomb' })
    expect(placeFor(setting, { space: 'private' })).toEqual({
      environment: 'museum',
      variant: 'egypt',
      bay: 'tomb',
    })
  })

  it('passes on the grade band, so people in the room can match it', () => {
    const course = { environment: { kind: 'book' as const }, gradeBand: '9-12' as const }
    expect(placeFor({ course }, { space: 'shared' })).toMatchObject({ gradeBand: '9-12' })
  })

  it('sends an unknown kind to the study nook', () => {
    expect(placeFor(inside({ kind: 'space-station' }), { space: 'shared' }).environment).toBe('study-nook')
  })
})
