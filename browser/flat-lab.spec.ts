import type { Page } from '@playwright/test'
import { DEV_URL, expect, test } from './helpers'

const act = (page: Page, id: string) => page.locator(`.env-actions [data-action="${id}"]`).press('Enter')

/** What lies on top of something else, or is cut off, where the learner sees the picture. */
const covered = (page: Page) =>
  page.evaluate(() => {
    const view = document.querySelector('.flat-view')!
    const found: string[] = []
    const names = (one: Element) => one.textContent!.trim().slice(0, 24)
    for (const card of view.querySelectorAll('.flat-card')) {
      card.scrollIntoView({ block: 'center' })
      const { left, right, top, bottom, width, height } = card.getBoundingClientRect()
      // A little inside each corner, and the middle.
      for (const [x, y] of [
        [left + 6, top + 6],
        [right - 6, top + 6],
        [left + 6, bottom - 6],
        [right - 6, bottom - 6],
        [left + width / 2, top + height / 2],
      ]) {
        const over = document.elementFromPoint(x!, y!)
        if (over && !card.contains(over))
          found.push(`${names(over)} (${over.className}) covers ${names(card)}`)
        else if (!over) found.push(`${names(card)} is out of sight`)
      }
    }
    const [sound, view3D] = ['.scene-sound', '.scene-switch'].map((one) =>
      document.querySelector(one)!.getBoundingClientRect(),
    )
    if (sound!.right > view3D!.left) found.push('The two buttons overlap')
    return [...new Set(found)]
  })

const SIZES = { 'a small phone': [320, 568], 'a phone': [412, 839], 'a phone on its side': [667, 375] }
for (const [name, [width, height]] of Object.entries(SIZES))
  test(`nothing covers a thing in flat view on a full bench, on ${name}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'It sets its own sizes, so one run is enough')
    await page.setViewportSize({ width: width!, height: height! })
    await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
    await page.evaluate(async () => {
      const path = '/src/app/storage/store.ts'
      const { openStore } = await import(/* @vite-ignore */ path)
      const store = await openStore()
      const { id } = await store.createProfile({ nickname: 'Comet', avatar: 'fox', ageBand: '3-5' })
      await store.setPreferences(id, { flatView: true })
      store.close()
    })
    await page.goto(`${DEV_URL}/#course=electric-circuits&lab=push-and-flow-lab`)
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await expect(page.locator('.flat-things .flat-card')).toHaveCount(9) // five things and four places to go
    expect(await covered(page)).toEqual([])
    await act(page, 'pick-up:small-resistor')
    await act(page, 'receive:board')
    await page.getByRole('slider', { name: 'Voltage' }).fill('2')
    await page.getByRole('button', { name: 'Check', exact: true }).click()
    await act(page, 'switch.on:supply')
    await act(page, 'pick-up:amp-meter')
    await expect(page.locator('.flat-self .flat-card')).toContainText('in your hand')
    expect(await covered(page)).toEqual([])
    // The youngest learners have the largest text.
    await page.evaluate(() => (document.documentElement.dataset.band = 'k-2'))
    expect(await covered(page)).toEqual([])
  })
