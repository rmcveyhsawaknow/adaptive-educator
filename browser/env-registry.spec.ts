import type {} from './fixtures/registry'
import { expect, openFixture, test } from './helpers'

test.beforeEach(async ({ page }) => {
  await openFixture(page, 'registry.html')
  await page.waitForFunction(() => window.registry)
})

test('takes the learner to the room that fits each course', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { guide, preference, visits, view } = window.registry
    const book = { course: { environment: { kind: 'book' as const } } }
    await guide.enter(book)
    await guide.enter(book) // the next lesson of the same course stays in the room
    preference.space = 'shared'
    const beforeNext = visits.length
    await guide.enter(book)
    await guide.enter({ course: { environment: { kind: 'trade', bay: 'welding-booth' } } })
    await guide.enter({ course: { environment: { kind: 'history' } } }) // no museum in this test
    return { beforeNext, visits, state: view.state }
  })
  expect(result.beforeNext).toBe(1)
  expect(result.visits.map(({ room }) => room)).toEqual([
    'study-nook',
    'classroom',
    'workshop',
    'study-nook',
  ])
  expect(result.visits[2].request.bay).toBe('welding-booth')
  expect(result.state).toEqual({ flat: null, can3D: true })
})

test('a new grade band rebuilds only a room that follows it', async ({ page }) => {
  const visits = await page.evaluate(async () => {
    const { guide, preference, visits } = window.registry
    const book = (gradeBand: 'k-2' | 'adult') => ({
      course: { environment: { kind: 'book' as const }, gradeBand },
    })
    await guide.enter(book('k-2'))
    await guide.enter(book('adult')) // the learner's choices in the nook stay as they are
    preference.space = 'shared'
    await guide.enter(book('k-2'))
    await guide.enter(book('adult'))
    return visits.map(({ room, request }) => [room, request.gradeBand])
  })
  expect(visits).toEqual([
    ['study-nook', 'k-2'],
    ['classroom', 'k-2'],
    ['classroom', 'adult'],
  ])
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

test('going back before the next room has loaded leaves this one untouched', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { guide, visits } = window.registry
    const book = { course: { environment: { kind: 'book' as const } } }
    await guide.enter(book)
    const away = guide.enter({ course: { environment: { kind: 'trade' } } })
    const back = guide.enter(book)
    return { entered: [await away, await back], visits: visits.map(({ room }) => room) }
  })
  expect(result.entered).toEqual([false, true])
  expect(result.visits[0]).toBe('study-nook')
  expect(result.visits.filter((room) => room === 'study-nook')).toHaveLength(1) // not built again
})

test('a room whose 3D scene fails to load opens in flat view, and 3D can be tried again', async ({
  page,
}) => {
  const result = await page.evaluate(async () => {
    const { guide, visits, offline, view } = window.registry
    const [book, trade] = (['book', 'trade'] as const).map((kind) => ({
      course: { environment: { kind } },
    }))
    await guide.enter(book)
    offline.add('workshop')
    guide.prepare(trade) // fails without an unhandled rejection, which the page guard would report
    await new Promise((resolve) => setTimeout(resolve, 50))
    offline.add('workshop')
    const entered = await guide.enter(trade)
    const { flat } = view.state
    await view.setFlat(false)
    return { entered, flat, retried: view.state.flat, last: visits.at(-1)!.room }
  })
  expect(result).toEqual({ entered: true, flat: 'failed', retried: null, last: 'workshop' })
})

test('a room that fails to load altogether can be tried again, and the learner stays meanwhile', async ({
  page,
}) => {
  const result = await page.evaluate(async () => {
    const { guide, visits, noWorld } = window.registry
    const book = { course: { environment: { kind: 'book' as const } } }
    const trade = { course: { environment: { kind: 'trade' as const } } }
    await guide.enter(book)
    noWorld.add('workshop')
    const error = await guide.enter(trade).catch((reason: Error) => reason.message)
    const stayed = { entered: await guide.enter(book), visits: visits.length }
    const retried = await guide.enter(trade)
    return { error, stayed, retried, last: visits.at(-1)!.room }
  })
  expect(result).toEqual({
    error: 'offline',
    stayed: { entered: true, visits: 1 },
    retried: true,
    last: 'workshop',
  })
})

test('a world can be made without downloading three.js', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await openFixture(page, 'world-only.html')
  await expect(page.locator('body')).toHaveAttribute('data-station', 'desk')
  expect(requests.filter((url) => /three/.test(url))).toEqual([])
})

test('a room looks the way each learner left it, and reports what they change', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { guide, preference, view, saved } = window.registry
    const book = { course: { environment: { kind: 'book' as const } } }
    const theme = () => view.shown!.world.value('paint', 'theme')
    Object.assign(preference, {
      learner: 'ana',
      room: { theme: 'plum', lamp: false, company: 'few', time: 'noon' },
    })
    await guide.enter(book)
    const { world } = view.shown!
    const ana = [theme(), world.value('lamp', 'on'), world.value('window', 'time')]
    world.perform('travel:chair')
    world.perform('choose.theme.clay:paint')
    preference.room = { ...preference.room, ...saved.at(-1)![0] }
    await guide.enter(book)
    const kept = view.shown!.world === world
    Object.assign(preference, { learner: 'ben', room: {} })
    await guide.enter(book)
    return { ana, kept, ben: theme(), saved }
  })
  expect(result).toEqual({
    ana: ['plum', false, 'evening'], // a time that is not on offer is ignored
    kept: true,
    ben: 'spruce',
    saved: [[{ theme: 'clay' }, 'ana']], // only what changed
  })
})

test('a lesson step can point at, show and hide things, in 3D and in 2D', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { guide, view } = window.registry
    const early = view.cue('focus', 'globe')
    await guide.enter({ course: { environment: { kind: 'book' } } })
    const { world } = view.shown!
    const steps = [early]
    const step = (...cue: Parameters<typeof view.cue>) => {
      steps.push(view.cue(...cue))
      return `${world.station} ${world.focus}`
    }
    const seen = [step('highlight', 'lamp'), step('highlight', 'globe'), step('focus', 'globe')]
    await view.setFlat(true)
    seen.push(step('hide', 'globe'), step('focus', 'globe'), step('show', 'globe'), step('focus', 'desk'))
    seen.push(step('focus', 'no-such-thing'))
    return { steps, seen }
  })
  expect(result.steps).toEqual([false, true, false, true, true, false, true, true, false])
  expect(result.seen).toEqual([
    'desk lamp',
    'desk lamp',
    'chair globe',
    'chair null',
    'chair null',
    'chair null',
    'desk null',
    'desk null',
  ])
})

test('the words of a museum stay when the view changes, and go with the museum', async ({ page }) => {
  const enter = (kind: 'geography' | 'book') =>
    page.evaluate((kind) => window.registry.guide.enter({ course: { environment: { kind } } }), kind)
  const words = page.getByRole('region', { name: 'Museum tour' })
  await enter('geography')
  await expect(words).toHaveCount(1)
  const same = await page.evaluate(async () => {
    const before = document.querySelector('.tour-words')
    await window.registry.view.setFlat(true)
    return before !== null && before === document.querySelector('.tour-words')
  })
  expect(same).toBe(true)
  await enter('book')
  await expect(words).toHaveCount(0)
})
