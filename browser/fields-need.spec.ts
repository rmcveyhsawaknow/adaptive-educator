import type { Page } from '@playwright/test'
import { FIELDS, serveFields } from './fixtures/fields'
import { DEV_URL, expect, test } from './helpers'

const heading = (page: Page) => page.getByRole('heading', { level: 1 })
const open = (page: Page, hash: string) => page.goto(`${DEV_URL}/${hash}`)
const need = (page: Page) => page.locator('.need')
const tile = (page: Page, name: string) => page.locator('.field-groups a').filter({ hasText: name })

async function createLearner(page: Page, ageBand: string, grade: number) {
  await page.clock.setFixedTime(new Date(2026, 11, 28))
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(
    async ({ ageBand, grade }) => {
      const path = '/src/app/storage/store.ts'
      const { openStore } = await import(/* @vite-ignore */ path)
      const store = await openStore()
      const { id } = await store.createProfile({ nickname: 'Comet', avatar: 'star', ageBand })
      await store.saveEngine(id, { records: { start: { grade } } })
      store.close()
    },
    { ageBand, grade },
  )
}
const savedAge = (page: Page) =>
  page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const profile = await store.activeProfile()
    const age = profile && (await store.preferences(profile.id)).ageGroup
    store.close()
    return age
  })

/** Every number in sight has a source, with its kind and years. */
async function expectSources(page: Page) {
  const figures = need(page).locator('.need-figure:has(> details)')
  const count = await figures.count()
  for (let i = 0; i < count; i++) {
    const links = await figures.nth(i).locator('.need-source').count()
    expect(links, await figures.nth(i).innerText()).toBeGreaterThan(0)
  }
  // Nothing with a number is outside such a card.
  const loose = await need(page).locator('.need-body > :not(.card):not(.note):not(h3):not(details)').count()
  expect(loose).toBe(0)
  return count
}

test('a teenager sees need now, in ten years and later, with the source of each number', async ({
  page,
}) => {
  await createLearner(page, '9-12', 10)
  await serveFields(page)
  await open(page, '#fields')
  await expect(page.getByText('Pick what you care about.')).toBeHidden()
  await page.getByRole('radio', { name: 'Need' }).check()
  await expect(page.getByText('Growth over about ten years in the US.').last()).toBeVisible()
  await expect(tile(page, 'Physics')).toContainText('Faster')
  await expect(page.getByRole('link', { name: 'Physics, Faster', exact: true })).toBeVisible()
  await page.getByRole('radio', { name: 'Now' }).check()
  await expect(tile(page, 'Physics')).toContainText('300K people')
  await page.getByRole('radio', { name: 'Later' }).check()
  await expect(tile(page, 'Physics')).toContainText('Rising')
  await expect(tile(page, 'Chemistry')).toContainText('Not known')
  await page.getByRole('radio', { name: 'World' }).check()
  await page.getByRole('radio', { name: 'Now' }).check()
  await expect(tile(page, 'Physics')).toContainText('No figure')
  await expect(page.getByText('Pick what you care about. Need can change, and so can you.')).toBeVisible()
  await expect(page).toHaveURL(/#fields$/)

  await page.getByRole('radio', { name: 'US', exact: true }).check()
  await tile(page, 'Physics').click()
  await expect(heading(page)).toHaveText('Physics')
  await expect(need(page).getByText('Growing faster than average')).toBeVisible()
  await expect(need(page).getByText('+8.4% from 2025 to 2035. All jobs: +3.1%.')).toBeVisible()
  await expect(need(page).getByText('300,000 people')).toBeVisible()
  expect(await expectSources(page)).toBeGreaterThan(3)
  // One tap.
  const source = need(page).getByRole('link', { name: 'The totals page' }).first()
  await expect(source).toBeHidden()
  await need(page).getByText('All jobs: Official projection, US, from 2025 to 2035. Source').first().click()
  await expect(source).toBeVisible()
  await expect(source).toHaveAttribute('href', 'https://example.org/totals')

  await expect(need(page).getByText('You turn 18 in about 2028 or 2029.')).toBeVisible()
  await expect(need(page).getByText('For you that is 2077 or 2078.')).toBeVisible()
  await expect(page.getByRole('button', { name: /working years/ })).toHaveCount(0)

  await need(page).getByRole('radio', { name: 'World' }).check()
  await expect(need(page).getByText('We found no number for all of it worldwide.')).toBeVisible()
  await need(page).getByRole('button', { name: 'How sure is this?' }).click()
  await expect(page.getByRole('dialog').getByText('A projection can be wrong.')).toBeVisible()
  await expect(page.getByRole('dialog').getByText('Not what is expected.')).toBeVisible()
})

test('a reason that ends within the ten years gives no direction for later', async ({ page }) => {
  await createLearner(page, '9-12', 9)
  await serveFields(page, { ...FIELDS, drivers: FIELDS.drivers.map((one) => ({ ...one, until: 2033 })) })
  await open(page, '#fields=physics')
  await expect(need(page).getByText('We found no source that looks that far ahead.')).toBeVisible()
  await need(page).getByText('Old lines are replaced: rising').click()
  await expect(need(page).getByText('This looks ahead only to 2033')).toBeVisible()
})

test('a child sees no job numbers, and grown-ups see them with the years of the child', async ({
  page,
}) => {
  await createLearner(page, 'k-2', 2)
  await serveFields(page)
  await open(page, '#fields=physics')
  await expect(heading(page)).toHaveText('Physics')
  await expect(need(page)).toHaveCount(0)
  await open(page, '#fields')
  await expect(page.getByRole('radio', { name: 'Need' })).toHaveCount(0)

  // Also with the look of older learners.
  await page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    await store.setPreferences((await store.activeProfile()).id, { look: '6-8' })
    store.close()
  })
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Industries' })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Need' })).toHaveCount(0)

  await open(page, '#fields=grown.physics')
  await expect(need(page).getByText('They turn 18 in about 2036 or 2037.')).toBeVisible()
  await expectSources(page)
})

test('an adult may give an age group, and take it back', async ({ page }) => {
  await createLearner(page, 'adult', 8)
  await serveFields(page)
  await open(page, '#fields=industry.energy')
  // The saved grade 8 is where the work starts, not an age.
  await expect(need(page).getByText('A working life is often 40 years or more.')).toBeVisible()
  await expect(need(page).getByText('You turn 18')).toHaveCount(0)

  const ask = page.getByRole('button', { name: 'Show my own working years' })
  await ask.click()
  await page.getByRole('button', { name: 'Skip' }).click()
  await expect(ask).toBeFocused()
  expect(await savedAge(page)).toBeNull()

  await ask.click()
  await page.getByRole('radio', { name: '30s' }).check()
  await page.getByRole('button', { name: 'Show them' }).click()
  await expect(need(page).getByText('For you that is between 2054 and 2063.')).toBeVisible()
  expect(await savedAge(page)).toBe('30s')
  expect(page.url()).toMatch(/#fields=industry\.energy$/)

  await page.getByRole('button', { name: 'Your age group: 30s. Change it' }).click()
  await expect(page.getByRole('radio', { name: '30s' })).toBeFocused()
  await page.getByRole('radio', { name: 'Not given' }).check()
  await page.getByRole('button', { name: 'Show them' }).click()
  await expect(ask).toBeVisible()
  expect(await savedAge(page)).toBeNull()

  await ask.click()
  await page.getByRole('radio', { name: '60 and up' }).check()
  await page.getByRole('button', { name: 'Show them' }).click()
  await expect(need(page).getByText('up to 2033')).toBeVisible()
  await open(page, '#settings=data')
  await expect(page.getByText('60 and up')).toBeVisible()
  await page.getByRole('button', { name: 'Remove my age group' }).click()
  await expect(page.getByText('60 and up')).toHaveCount(0)
  expect(await savedAge(page)).toBeNull()
})

test('erasing a learner erases the age group', async ({ page }) => {
  await createLearner(page, 'adult', 8)
  await page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    await store.setPreferences((await store.activeProfile()).id, { ageGroup: '40s' })
    store.close()
  })
  await open(page, '#settings=data')
  await expect(page.getByText('40s')).toBeVisible()
  await page.getByRole('button', { name: 'Erase this learner' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Erase Comet' }).click()
  await expect(page.getByText('Comet was erased from this app.')).toBeVisible()
  const left = await page.evaluate(async () => {
    const { name } = (await indexedDB.databases())[0]!
    const database = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open(name!)
      request.onsuccess = () => resolve(request.result)
    })
    const rows = await new Promise<unknown[]>((resolve) => {
      const request = database.transaction('preferences').objectStore('preferences').getAll()
      request.onsuccess = () => resolve(request.result)
    })
    database.close()
    return rows
  })
  expect(left).toEqual([])
})

test('prints one field with its sources written out', async ({ page }) => {
  await serveFields(page)
  await open(page, '#fields=physics')
  await expect(need(page)).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
  await page.emulateMedia({ media: 'print' })
  const source = need(page).getByRole('link', { name: 'The office page' }).first()
  await expect(source).toBeVisible()
  expect(await source.evaluate((link) => getComputedStyle(link, '::after').content)).toContain(
    'example.org/office',
  )
  await expect(page.getByText(/^From Adaptive Educator, /)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Print or save as PDF' })).toBeHidden()
})
