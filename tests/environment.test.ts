import { describe, expect, it } from 'vitest'
import { pickEnvironment, type CourseKind } from '../src/engine/environment'

describe('pickEnvironment', () => {
  it('lets the learner choose where book work happens', () => {
    expect(pickEnvironment('book', { space: 'shared' })).toBe('classroom')
    expect(pickEnvironment('book', { space: 'private' })).toBe('study-nook')
  })

  it('matches hands-on and themed courses to their space', () => {
    expect(pickEnvironment('trade', { space: 'shared' })).toBe('workshop')
    expect(pickEnvironment('science', { space: 'private' })).toBe('science-lab')
    expect(pickEnvironment('history', { space: 'private' })).toBe('museum')
    expect(pickEnvironment('geography', { space: 'shared' })).toBe('world-location')
  })

  it('falls back to the study nook for an unknown kind', () => {
    expect(pickEnvironment('unknown' as CourseKind, { space: 'shared' })).toBe('study-nook')
  })
})
