import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { DEV_URL, expect, test } from './helpers'

const title = (page: Page) => page.getByRole('heading', { level: 1 })
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()

/** A learner with one answer, one estimate and a place where they stopped. */
async function withComet(page: Page) {
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const { id } = await store.createProfile({ nickname: 'Comet', avatar: 'fox', ageBand: '6-8' })
    await store.setActiveProfile(id)
    await store.saveEngine(id, {
      mastery: [
        {
          skill: 'math.fractions.unit-fractions',
          ability: 0.4,
          uncertainty: 0.7,
          halfLife: 3,
          attempts: 5,
          lastSeen: 1000,
          startAbility: 0,
          startUncertainty: 1.6,
          updated: 1000,
          successDays: 1,
          lastSuccess: 1000,
          information: 0.9,
          weighted: 1.3,
        },
      ],
    })
    store.close()
  })
}
const stored = (page: Page) =>
  page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const { learners } = await store.exportProgress()
    store.close()
    return learners as { profile: { nickname: string }; mastery: { weighted: number; ability: number }[] }[]
  })
const names = async (page: Page) => (await stored(page)).map(({ profile }) => profile.nickname).sort()

async function choose(page: Page, text: string | Buffer, name = 'Choose a file') {
  const chooser = page.waitForEvent('filechooser')
  await press(page, name)
  await (
    await chooser
  ).setFiles({ name: 'progress.json', mimeType: 'application/json', buffer: Buffer.from(text) })
}

async function saveFile(page: Page, button = 'Save a progress file') {
  const download = page.waitForEvent('download')
  await press(page, button)
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^adaptive-educator-progress-\d{4}-\d\d-\d\d\.json$/)
  return readFile(await file.path(), 'utf8')
}

test('a learner saves a file, erases the profile and opens the file again, by keyboard', async ({
  page,
}) => {
  await withComet(page)
  await page.goto(`${DEV_URL}/#settings`)
  await page.getByRole('link', { name: 'My data' }).focus()
  await page.keyboard.press('Enter')
  await expect(title(page)).toHaveText('My data')
  await expect(title(page)).toBeFocused()
  await expect(page.getByText('Grades 6-8')).toBeVisible()

  await page.getByRole('button', { name: 'Erase this learner' }).focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading')).toHaveText('Erase Comet?')
  const download = page.waitForEvent('download')
  await page.keyboard.press('Enter') // the first button saves a file
  const text = await readFile(await (await download).path(), 'utf8')
  await expect(dialog.getByText('First look in your downloads')).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Erase Comet' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(title(page)).toHaveText('Learn in a way that fits you')
  expect(await names(page)).toEqual([])

  await page.getByRole('button', { name: 'I have a progress file' }).focus()
  await page.keyboard.press('Enter')
  await expect(title(page)).toHaveText('Open a progress file')
  const chooser = page.waitForEvent('filechooser')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Choose a file' })).toBeFocused()
  await page.keyboard.press('Enter')
  await (
    await chooser
  ).setFiles({ name: 'progress.json', mimeType: 'application/json', buffer: Buffer.from(text) })
  await expect(page.getByText('Comet', { exact: true })).toBeVisible()
  expect(await names(page)).toEqual([])
  await expect(page.getByRole('button', { name: 'Add to this device' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(title(page)).toHaveText('Today')
  const [comet] = await stored(page)
  expect(comet).toMatchObject({ profile: { nickname: 'Comet' }, mastery: [{ ability: 0.4 }] })
})

test('a file for a learner who is already here keeps both, or replaces after asking', async ({ page }) => {
  await withComet(page)
  await page.goto(`${DEV_URL}/#settings=data`)
  const text = await saveFile(page)
  await page.goto(`${DEV_URL}/#home=file`)
  await choose(page, text)
  await expect(
    page.getByText('Comet is already on this device. Both end with the same work.'),
  ).toBeVisible()
  await press(page, 'Keep both')
  await expect(title(page)).toHaveText('Today')
  expect(await names(page)).toEqual(['Comet', 'Comet 2'])

  await page.goto(`${DEV_URL}/#home=file`)
  await choose(page, text)
  await press(page, 'Replace the one on this device')
  await press(page, 'Cancel')
  await press(page, 'Replace the one on this device')
  await press(page, 'Replace')
  await expect(title(page)).toHaveText('Today')
  expect(await names(page)).toEqual(['Comet', 'Comet 2'])
})

test('a double press adds once, and leaving during the import changes nothing on screen', async ({
  page,
}) => {
  await withComet(page)
  await page.goto(`${DEV_URL}/#settings=data`)
  const file = JSON.parse(await saveFile(page))
  file.learners[0].profile.id = 'someone-else'
  file.learners[0].profile.nickname = 'Maple'
  await page.goto(`${DEV_URL}/#home=file`)
  await choose(page, JSON.stringify(file))
  await page.getByRole('button', { name: 'Add to this device' }).evaluate((add: HTMLElement) => {
    add.click()
    add.click()
    location.hash = '#course'
  })
  await expect(page.getByText('Maple can go on learning here.')).toBeVisible()
  await expect(title(page)).toHaveText('Courses')
  expect(await names(page)).toEqual(['Comet', 'Maple'])
  await page.goto(`${DEV_URL}/#settings`)
  await expect(page.getByText('For Comet.')).toBeVisible()
})

test('a file with newer work says so, and a failed import leads back to choosing', async ({ page }) => {
  await withComet(page)
  await page.goto(`${DEV_URL}/#settings=data`)
  const file = JSON.parse(await saveFile(page))
  file.learners[0].events = [{ verb: 'started', course: 'c', type: 'lesson', activity: 'l', time: 5 }]
  await page.goto(`${DEV_URL}/#home=file`)
  await choose(page, JSON.stringify(file))
  await expect(page.getByText('The file has newer work.')).toBeVisible()
  await page.evaluate(() => {
    IDBDatabase.prototype.transaction = () => {
      throw new Error('The disk is full')
    }
  })
  await press(page, 'Keep both')
  await expect(page.getByText('The file could not be saved on this device.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Choose a file' })).toBeFocused()
})

test('a file that cannot be read changes nothing and says so', async ({ page }) => {
  await withComet(page)
  await page.goto(`${DEV_URL}/#home=file`)
  for (const [text, message] of [
    ['holiday photo', 'That file is not an Adaptive Educator progress file. Nothing was changed.'],
    ['{"app":"adaptive-educator","version":1,"learners":[{}]}', 'is damaged'],
    ['{"app":"adaptive-educator","version":99}', 'newer version of the app'],
  ]) {
    await choose(page, text)
    await expect(page.getByText(message)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Choose a file' })).toBeFocused()
  }
  expect(await names(page)).toEqual(['Comet'])
})

test('resetting strengths asks first and keeps what the learner knows', async ({ page }) => {
  await withComet(page)
  await page.goto(`${DEV_URL}/#settings=data`)
  await press(page, 'Reset my strengths')
  await press(page, 'Keep my strengths')
  expect((await stored(page))[0].mastery[0].weighted).toBe(1.3)
  await press(page, 'Reset my strengths')
  await page.getByRole('dialog').getByRole('button', { name: 'Reset my strengths' }).click()
  await expect(page.getByText('Your strengths start fresh')).toBeVisible()
  expect((await stored(page))[0].mastery[0]).toMatchObject({ weighted: 0, ability: 0.4 })
})

test('My data without a learner, and in a browser that cannot save', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('Blocked', 'SecurityError')
    }
  })
  await page.goto(`${DEV_URL}/#home`)
  await page.getByRole('link', { name: 'Save a progress file before you do.' }).click()
  await expect(title(page)).toHaveText('My data')
  await expect(page.getByRole('link', { name: 'Choose a learner' })).toBeVisible()
})
