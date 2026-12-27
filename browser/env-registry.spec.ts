import type {} from './fixtures/registry'
import { expect, openFixture, test } from './helpers'

test.beforeEach(async ({ page }) => {
  await openFixture(page, 'registry.html')
  await page.waitForFunction(() => window.registry)
})

test('takes the learner to the room that fits each course', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { guide, preference, visits, stage } = window.registry
    const book = { course: { environment: { kind: 'book' as const } } }
    await guide.enter(book)
    await guide.enter(book) // the next lesson of the same course stays in the room
    preference.space = 'shared'
    const beforeNext = visits.length
    await guide.enter(book)
    await guide.enter({ course: { environment: { kind: 'trade', bay: 'welding-booth' } } })
    await guide.enter({ course: { environment: { kind: 'history' } } }) // no museum in this test
    stage.step(16)
    return { beforeNext, visits, triangles: stage.stats.triangles }
  })
  expect(result.beforeNext).toBe(1)
  expect(result.visits.map(({ room }) => room)).toEqual([
    'study-nook',
    'classroom',
    'workshop',
    'study-nook',
  ])
  expect(result.visits[2].request.bay).toBe('welding-booth')
  expect(result.triangles).toBeGreaterThan(100)
})

test('prepares the next room without leaving this one', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { guide, visits, downloads } = window.registry
    await guide.enter({ course: { environment: { kind: 'book' } } })
    guide.prepare({ course: { environment: { kind: 'trade' } } })
    return { visits: visits.length, downloads }
  })
  expect(result).toEqual({ visits: 1, downloads: ['study-nook', 'workshop'] })
})

test('ends up in the room asked for last, even when that is the one the learner came from', async ({
  page,
}) => {
  const rooms = await page.evaluate(async () => {
    const { guide, visits } = window.registry
    const book = { course: { environment: { kind: 'book' as const } } }
    await guide.enter(book)
    const away = guide.enter({ course: { environment: { kind: 'trade' } } })
    const back = guide.enter(book)
    const entered = [await away, await back]
    return { entered, last: visits.at(-1)!.room }
  })
  expect(rooms).toEqual({ entered: [false, true], last: 'study-nook' })
})
