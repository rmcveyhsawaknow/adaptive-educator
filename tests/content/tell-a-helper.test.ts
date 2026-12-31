import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { LessonSession, type HelperStep } from '../../src/app/lesson/session'
import type { Lesson } from '../../src/schema/content'

const lesson: Lesson = JSON.parse(
  readFileSync('content/courses/big-numbers/lessons/tell-why-you-are-right.json', 'utf8'),
)
const last = lesson.steps.length - 1
const { lookFor } = lesson.steps[last] as HelperStep

it.each(lookFor.map(({ id, back }) => [id, back]))(
  'asks for every point of the explanation: without %s it goes back to %s',
  (id, back) => {
    const session = new LessonSession({
      lesson,
      course: 'big-numbers',
      record: () => {},
      now: () => 0,
    })
    session.begin()
    session.goTo(last)
    session.tick(lookFor.filter((point) => point.id !== id).map((point) => point.id))
    const result = session.checkHelper()!
    expect(result.done).toBe(false)
    expect(result.missing.map((point) => point.back)).toEqual([back])

    session.tick(lookFor.map((point) => point.id))
    expect(session.checkHelper()).toMatchObject({ done: true })
  },
)

it('gives the helper the numbers that the story has', () => {
  const check = lesson.steps.find(({ id }) => id === 'try-cans')
  const answer = check?.type === 'check' && check.item.type === 'numeric' && check.item.answer
  expect(answer).toBe(18 * 24 + 12 * 24)
  const text = lookFor.map((point) => point.text).join(' ')
  for (const number of [18 * 24, 12 * 24, answer]) expect(text).toContain(String(number))
})
