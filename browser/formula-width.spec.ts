import { readdirSync, readFileSync } from 'node:fs'
import { DEV_URL, disableWebGL, expect, test } from './helpers'

interface Step {
  type: string
  tex?: string
  body?: string
}
const lessons = readdirSync('content/courses').flatMap((course) => {
  const folder = `content/courses/${course}/lessons`
  return readdirSync(folder).map((file) => ({
    name: `${course}/${file}`,
    steps: (JSON.parse(readFileSync(`${folder}/${file}`, 'utf8')) as { steps: Step[] }).steps,
  }))
})
const formulas = lessons.flatMap(({ name, steps }) =>
  steps.flatMap(({ type, tex }) => (type === 'math' && tex ? [{ name, tex }] : [])),
)
const LESSON = `${DEV_URL}/#course=measure-to-a-thousandth&lesson=take-off-a-little`

test('no formula of a lesson makes the panel wider than its place', async ({ page }, { project }) => {
  // The panel has the same width with and without the 3D drawing, which is slow here.
  await disableWebGL(page)
  if (project.name === 'desktop') await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(LESSON)
  await expect(page.locator('.lesson h2')).toBeVisible()
  await expect(page.locator('.scene-layout')).toBeVisible()
  expect(formulas.length).toBeGreaterThan(20)
  // Every formula takes its turn in the step on screen, drawn by the code that lessons use.
  const wide = await page.evaluate(async (formulas) => {
    const path = '/src/app/text/math.ts'
    const { mathElement } = await import(/* @vite-ignore */ path)
    const panel = document.querySelector<HTMLElement>('.scene-panel')!
    const step = panel.querySelector('.lesson-step')!
    const found: string[] = []
    for (const { name, tex } of formulas) {
      const box = document.createElement('div')
      box.className = 'lesson-formula'
      const formula: HTMLElement = mathElement(tex, { display: true })
      box.append(formula)
      step.replaceChildren(box)
      while (!formula.querySelector('.katex, .katex-error'))
        await new Promise((done) => setTimeout(done, 10))
      const edge = panel.getBoundingClientRect().right - parseFloat(getComputedStyle(panel).paddingRight)
      if (panel.scrollWidth > panel.clientWidth || box.getBoundingClientRect().right > edge + 1)
        found.push(`${name}: ${panel.scrollWidth - panel.clientWidth}px too wide`)
    }
    return found
  }, formulas)
  expect(wide).toEqual([])
})

test('a formula that is a little too wide gets smaller, so that its end is not cut off', async ({ page }, {
  project,
}) => {
  test.skip(project.name === 'phone', 'It fits on a phone, where the panel is as wide as the screen.')
  await disableWebGL(page)
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(LESSON)
  await page.getByRole('button', { name: 'Next', exact: true }).waitFor()
  while (!(await page.locator('.lesson-formula').isVisible()))
    await page.getByRole('button', { name: 'Next', exact: true }).click()
  const formula = page.locator('.lesson-formula .math-display')
  await expect(formula.locator('.katex')).toBeVisible()
  await expect
    .poll(() => formula.evaluate((box) => box.scrollWidth - box.clientWidth))
    .toBeLessThanOrEqual(0)
})
