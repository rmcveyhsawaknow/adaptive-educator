import { describe, expect, it } from 'vitest'
import { hrefTo, parseRoute, type Route } from '../../src/app/router'
import { screens } from '../../src/app/screens'

const routes: [string, Route][] = [
  ['#home', { name: 'home' }],
  ['#onboarding', { name: 'onboarding' }],
  ['#onboarding=interests', { name: 'onboarding', id: 'interests' }],
  ['#placement=math', { name: 'placement', id: 'math' }],
  ['#plan', { name: 'plan' }],
  ['#course', { name: 'course' }],
  ['#course=fractions', { name: 'course', course: 'fractions' }],
  ['#course=fractions&lesson=one-part', { name: 'lesson', course: 'fractions', id: 'one-part' }],
  ['#course=fractions&lab=strips', { name: 'lab', course: 'fractions', id: 'strips' }],
  ['#course=fractions&assessment=check', { name: 'assessment', course: 'fractions', id: 'check' }],
  ['#course=fractions&example=boards', { name: 'example', course: 'fractions', id: 'boards' }],
  [
    '#course=fractions&lab=strips&from=labs',
    { name: 'lab', course: 'fractions', id: 'strips', from: 'labs' },
  ],
  [
    '#course=fractions&lab=strips&from=plan',
    { name: 'lab', course: 'fractions', id: 'strips', from: 'plan' },
  ],
  ['#labs', { name: 'labs' }],
  ['#strengths', { name: 'strengths' }],
  ['#pathway=welding', { name: 'pathway', id: 'welding' }],
  ['#fields', { name: 'fields' }],
  ['#fields=physics', { name: 'fields', id: 'physics' }],
  ['#fields=industry.energy', { name: 'fields', id: 'industry.energy' }],
  ['#standards', { name: 'standards' }],
  ['#settings', { name: 'settings' }],
]

describe('routes', () => {
  it.each(routes)('reads and writes %s', (href, route) => {
    expect(parseRoute(href)).toEqual(route)
    expect(hrefTo(route)).toBe(href)
  })

  it('has an address and a screen for every name', () => {
    expect(new Set(routes.map(([, { name }]) => name))).toEqual(new Set(Object.keys(screens)))
  })

  it.each([
    ['', { name: 'home' }],
    ['#', { name: 'home' }],
    ['#lesson=one-part&course=fractions', undefined],
    [
      '#course=fractions&lesson=one-part&from=mail',
      { name: 'lesson', course: 'fractions', id: 'one-part' },
    ],
    ['#course=fractions&other=x', { name: 'course', course: 'fractions' }],
  ])('reads "%s"', (hash, route) => {
    expect(parseRoute(hash)).toEqual(route)
  })

  it.each([
    '#nowhere',
    '#lesson=one-part',
    '#course=fractions&lesson=',
    '#course=../../secret',
    '#course=a%2Fb',
    '#course=a&lesson=<b>',
    '#constructor',
    '#=x',
    '#%',
  ])('refuses %s', (hash) => {
    expect(parseRoute(hash)).toBeUndefined()
  })
})
