import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { handsOn, likesTools } from './fixtures/hands-on'
import { DEV_URL, expect, test } from './helpers'

const heading = (page: Page) => page.getByRole('heading', { level: 1 })
const open = (page: Page, hash: string) => page.goto(`${DEV_URL}/${hash}`)
const paths = (page: Page) => page.locator('.path-list a')

async function seed(page: Page, ageBand = '6-8', known = false) {
  await page.goto(`${DEV_URL}/browser/fixtures/empty.html`)
  await page.evaluate(
    async ({ ageBand, mastery, records }) => {
      const path = '/src/app/storage/store.ts'
      const { openStore } = await import(/* @vite-ignore */ path)
      const store = await openStore()
      sessionStorage.clear()
      const { id } = await store.createProfile({ nickname: 'Comet', avatar: 'star', ageBand })
      await store.saveEngine(id, { mastery, records })
      store.close()
    },
    {
      ageBand,
      mastery: known ? handsOn : [],
      records: { start: { grade: 5 }, ...(known && { interests: likesTools }) },
    },
  )
}
const records = (page: Page) =>
  page.evaluate(async () => {
    const path = '/src/app/storage/store.ts'
    const { openStore } = await import(/* @vite-ignore */ path)
    const store = await openStore()
    const { id } = await store.activeProfile()
    const saved = await store.records(id)
    store.close()
    return saved
  })

test('before there is evidence, it says so and offers tasters', async ({ page }) => {
  await seed(page)
  await open(page, '#pathway')
  await expect(page.getByRole('heading', { name: 'Too soon to suggest a path' })).toBeVisible()
  await expect(paths(page).first()).toBeVisible()
  await expect(page.getByText('You are strong in')).toHaveCount(0)
  await paths(page).first().click()
  await expect(page.getByText('We do not know yet if this fits you.')).toBeVisible()
  await page.getByRole('button', { name: /minute taster/ }).click()
  await expect(page.locator('.taster h2')).toBeFocused()
  await page.getByRole('button', { name: 'I did it' }).click()
  await expect(heading(page)).toHaveText('Paths')
  expect(Object.values((await records(page)).pathways)).toEqual([{ tried: expect.any(Number) }])
  // Opening one of three was a free choice.
  await expect.poll(async () => (await records(page)).interests?.choices).toBe(1)
})

test('suggestions say why, and can be followed or turned down', async ({ page }) => {
  // A dialog that is still fading in has too little contrast.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await seed(page, '9-12', true)
  await open(page, '#pathway')
  await expect(page.getByRole('heading', { name: 'Paths worth a look' })).toBeVisible()
  const first = paths(page).first()
  await expect(first).toContainText('Trade')
  await expect(first).toContainText(/You are strong in .*you like making and fixing/)
  const title = (await first.locator('b').textContent())!
  await first.click()
  await expect(heading(page)).toHaveText(title)

  // Nothing counts before the learner has read what it means.
  const dialog = page.getByRole('dialog')
  await page.getByRole('button', { name: 'Follow', exact: true }).click()
  await expect(dialog.getByText(/^Your next \d+ activities$/)).toBeVisible()
  await expect(dialog.getByText(/basics stay in your plan/)).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await dialog.getByRole('button', { name: 'Not now' }).click()
  expect((await records(page)).pathways ?? {}).toEqual({})
  await page.getByRole('button', { name: 'Follow', exact: true }).click()
  await dialog.getByRole('button', { name: 'Yes, follow it' }).click()
  await expect(page.getByRole('button', { name: 'Stop following' })).toBeVisible()
  await page.locator('.toast').getByRole('button', { name: 'Close' }).click()
  await open(page, '#pathway')
  await expect(page.getByRole('heading', { name: 'The path you follow' })).toBeVisible()
  await expect(paths(page).first()).toContainText(title)

  await paths(page).first().click()
  await page.getByRole('button', { name: 'Not for me' }).click()
  await page.getByRole('radio', { name: 'Seems unsafe' }).check()
  await dialog.getByRole('button', { name: 'Not now' }).click()
  await expect(page.getByRole('button', { name: 'Stop following' })).toBeVisible()
  expect(Object.values((await records(page)).pathways)).toEqual([{ choice: 'followed' }])

  await page.getByRole('button', { name: 'Not for me' }).click()
  await page.getByRole('radio', { name: 'Seems unsafe' }).check()
  await dialog.getByRole('button', { name: 'Yes, stop suggesting it' }).click()
  await expect(page.getByRole('heading', { name: 'Paths worth a look' })).toBeVisible()
  await expect(paths(page).filter({ hasText: title })).toHaveCount(0)
  expect(Object.values((await records(page)).pathways)).toEqual([{ choice: 'dismissed', why: 'unsafe' }])

  // It is still open to look at, and can come back.
  await page.getByRole('link', { name: 'See every path' }).click()
  await paths(page).filter({ hasText: title }).click()
  await page.getByRole('button', { name: 'Suggest this again' }).click()
  await expect(page.getByRole('button', { name: 'Not for me' })).toBeVisible()
})

test('the interest questions can be answered, skipped and stopped', async ({ page }) => {
  await seed(page)
  await open(page, '#pathway')
  await page.getByRole('link', { name: 'Tell us what you like' }).click()
  await expect(page.getByText('1 of 30')).toBeVisible()
  const answers = page.locator('.like-answers button')
  await answers.last().click()
  await expect(page.getByText('2 of 30')).toBeVisible()
  await page.getByRole('button', { name: 'Skip this one' }).click()
  await page.getByRole('button', { name: 'Back', exact: true }).last().click()
  await expect(page.getByText('2 of 30')).toBeVisible()
  for (let i = 2; i <= 30; i++) {
    await expect(page.getByText(`${i} of 30`)).toBeVisible()
    await answers.nth(i % 2 ? 0 : 4).click()
  }
  await expect(heading(page)).toHaveText('Paths')
  expect((await records(page)).interests).toMatchObject({ answersPerType: 5 })
  // Interests alone are not enough.
  await expect(page.getByRole('heading', { name: 'Too soon to suggest a path' })).toBeVisible()
  await expect(page.getByText('Tell us what you like.')).toHaveCount(0)
})

test('young learners get try-outs without advice, and new ones come first', async ({ page }) => {
  await seed(page, '3-5', true)
  await open(page, '#pathway')
  await expect(page.getByRole('heading', { name: 'Try a job for 10 minutes' })).toBeVisible()
  await expect(page.getByText('You are strong in')).toHaveCount(0)
  const title = (await paths(page).first().locator('b').textContent())!
  await paths(page).first().click()
  await expect(page.getByRole('heading', { name: 'How it fits you' })).toHaveCount(0)
  await page.getByRole('button', { name: 'I did it' }).click()
  await expect(paths(page).last()).toContainText(title)
  await expect(paths(page).last()).toContainText('You tried this')
})

test('an adult can compare two paths', async ({ page }) => {
  await seed(page, 'adult', true)
  await open(page, '#pathway')
  await page.getByRole('link', { name: 'Compare two paths' }).click()
  await expect(page.getByRole('heading', { name: 'Still to build' })).toHaveCount(2)
  await page.getByLabel('Second path').selectOption('it-support')
  await expect(page.locator('.compare .card').nth(1).getByRole('link')).toHaveAttribute(
    'href',
    '#pathway=it-support',
  )
})

test('without a learner every path is open, and links out carry nothing', async ({ page }) => {
  await open(page, '#pathway')
  await expect(paths(page).first()).toBeVisible()
  await open(page, '#pathway=welding')
  await expect(page.getByRole('button', { name: 'Follow' })).toHaveCount(0)
  const out = page.locator('main a[target=_blank]')
  await expect(out.first()).toHaveAttribute('rel', /noreferrer/)
})

test('the list still works when matching fails', async ({ page }) => {
  await seed(page)
  await page.route('**/skills/*.json', (route) => route.abort())
  await open(page, '#pathway')
  await expect(page.getByText('We could not work out suggestions just now.')).toBeVisible()
  await page.getByRole('link', { name: 'See every path' }).click()
  await expect(paths(page).first()).toBeVisible()
})

for (const [band, hash] of [
  ['k-2', '#pathway'],
  ['6-8', '#pathway'],
  ['9-12', '#pathway=welding'],
  ['9-12', '#pathway=what.i.like'],
  ['adult', '#pathway=compare.paths'],
] as const)
  test(`${hash} for ${band} is accessible`, async ({ page }) => {
    await seed(page, band, true)
    await open(page, hash)
    await expect(heading(page)).not.toHaveText('Opening…')
    await expect(page.locator('main a, main button').filter({ visible: true }).first()).toBeVisible()
    if (hash === '#pathway=welding') {
      await page.getByRole('button', { name: /minute taster/ }).click()
      await page.getByText('The whole path').click()
    }
    if (process.env.SHOTS)
      await page.screenshot({ path: `${process.env.SHOTS}/${band}${hash.slice(1)}.png`, fullPage: true })
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations).toEqual([])
  })

test('a project goes on over several sittings and ends in the portfolio', async ({ page }) => {
  const finish = (activity: string, score: number) =>
    page.evaluate(
      async ({ activity, score }) => {
        const path = '/src/app/storage/store.ts'
        const { openStore } = await import(/* @vite-ignore */ path)
        const store = await openStore()
        const { id } = await store.activeProfile()
        const at = { course: 'measure-and-build', type: 'lab', activity }
        await store.addEvents(id, [{ time: Date.now(), verb: 'completed', ...at, seconds: 600, score }])
        store.close()
      },
      { activity, score },
    )
  const part = (number: number) => page.getByRole('link', { name: `Part ${number}.` })
  await seed(page, '9-12')
  await open(page, '#strengths=portfolio')
  await expect(page.getByText('Your portfolio is empty so far.')).toBeVisible()

  await open(page, '#pathway=carpentry')
  await expect(page.getByRole('heading', { name: 'Project: Build a box from a plan' })).toBeVisible()
  await expect(part(1)).toContainText('min.')
  await finish('sort-the-boards', 0.3)
  await page.reload()
  await expect(part(1)).toContainText('Best so far: 30%')
  await finish('sort-the-boards', 0.95)
  // A worse try later takes nothing away.
  await finish('sort-the-boards', 0.2)
  await page.reload()
  await expect(part(1)).toContainText('Done, 95%')
  await expect(page.getByText('1 of 2')).toBeVisible()
  await open(page, '#strengths=portfolio')
  await expect(page.locator('.screen')).toContainText('1 of 2 parts done so far')
  await expect(page.locator('.screen')).toContainText('Not done yet.')

  await open(page, '#pathway=carpentry')
  await part(2).click()
  await expect(page).toHaveURL(/course=measure-and-build&lab=build-a-box/)
  await expect(heading(page)).toBeVisible()
  await finish('build-a-box', 0.9)
  await open(page, '#pathway=carpentry')
  await page.getByRole('link', { name: 'See it in your portfolio' }).click()
  await expect(heading(page)).toHaveText('Portfolio')
  await expect(page.locator('.screen')).toContainText('Work by Comet.')
  await expect(page.locator('.screen')).toContainText('Carpentry. Finished.')
  await expect(page.locator('.screen')).toContainText('It is not a certificate')

  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('button', { name: 'Print' })).toBeHidden()
  await expect(page.locator('.app-header')).toBeHidden()
  if (process.env.SHOTS) await page.pdf({ path: `${process.env.SHOTS}/portfolio.pdf`, format: 'Letter' })
})

test('going back closes an open dialog and does not go anywhere else', async ({ page }) => {
  await seed(page, '9-12', true)
  await open(page, '#strengths')
  await expect(heading(page)).toHaveText('Strengths')
  await open(page, '#pathway=welding')
  await page.getByRole('button', { name: 'Not for me' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(heading(page)).toHaveText('Strengths')
  await expect(page).toHaveURL(/#strengths$/)
})
