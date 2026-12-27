import type { LearnerStore } from '../src/app/storage/store'
import { expect, openFixture, test } from './helpers'

declare global {
  interface Window {
    store: LearnerStore
  }
}

test('a learner is still there after the page reloads', async ({ page }) => {
  await openFixture(page, 'storage.html')
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true')
  await page.evaluate(async () => {
    const { id } = await window.store.createProfile({ nickname: 'Comet', avatar: 'fox', ageBand: '3-5' })
    await window.store.addEvents(id, [
      { time: 1, verb: 'chose', among: 'subject', object: 'math', offered: ['math', 'science'] },
    ])
  })
  await page.reload()
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true')
  const saved = await page.evaluate(async () => ({
    persistent: window.store.persistent,
    file: await window.store.exportProgress(),
  }))
  expect(saved.persistent).toBe(true)
  expect(saved.file.learners[0].profile.nickname).toBe('Comet')
  expect(saved.file.learners[0].events).toHaveLength(1)
})
