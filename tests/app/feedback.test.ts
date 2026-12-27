import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { describePlace, feedbackUrl } from '../../src/app/feedback'
import { parseRoute } from '../../src/app/router'

describe('the place in a report', () => {
  it.each([
    ['#home', undefined, 'Page home'],
    ['#onboarding=interests', undefined, 'Page onboarding, interests'],
    ['#course', undefined, 'List of courses'],
    ['#course=fractions', undefined, 'Course fractions'],
    ['#course=fractions&lesson=one-part', 'step 2', 'Course fractions, lesson one-part, step 2'],
    ['#course=fractions&nickname=Comet', undefined, 'Course fractions'],
    ['#<b>Comet</b>', undefined, 'An address that leads nowhere'],
  ])('names %s', (hash, step, place) => {
    expect(describePlace(parseRoute(hash), step)).toBe(place)
  })
})

describe('the link to the form', () => {
  const url = new URL(feedbackUrl('Course a&b, lab c'))

  it('fills in the place and nothing else', () => {
    expect(Object.fromEntries(url.searchParams)).toEqual({
      template: 'feedback.yml',
      title: 'Feedback: Course a&b, lab c',
      location: 'Course a&b, lab c',
    })
  })

  it('names a form and a text field that exist', () => {
    const form = readFileSync(`.github/ISSUE_TEMPLATE/${url.searchParams.get('template')}`, 'utf8')
    expect(form).toMatch(/- type: input\n\s+id: location\n/)
  })
})
