import type { Page } from '@playwright/test'
import engineLab from '../content/courses/energy-moves/labs/inside-an-engine.json' with { type: 'json' }
import heartLab from '../content/courses/from-cells-to-bodies/labs/inside-the-heart.json' with { type: 'json' }
import beanLab from '../content/courses/living-things-work/labs/inside-a-bean-plant.json' with { type: 'json' }
import helmetLab from '../content/courses/forces-at-work/labs/a-longer-stop.json' with { type: 'json' }
import engineLesson from '../content/courses/energy-moves/lessons/follow-the-energy.json' with { type: 'json' }
import heartLesson from '../content/courses/from-cells-to-bodies/lessons/systems-at-work.json' with { type: 'json' }
import { DEV_URL, disableWebGL, expect, test } from './helpers'

// The courses that a study model came to first, taken as a learner takes them: with the keyboard, in 3D and in 2D.

test.describe.configure({ timeout: 90_000 })

const act = (page: Page, id: string) => page.locator(`.env-actions [data-action="${id}"]`).press('Enter')
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).press('Enter')
const slide = async (page: Page, name: string, value: number) => {
  const slider = page.getByRole('slider', { name })
  for (let i = 0; i < 20 && Number(await slider.inputValue()) !== value; i++)
    await slider.press(Number(await slider.inputValue()) < value ? 'ArrowRight' : 'ArrowLeft')
  await expect(slider).toHaveValue(String(value))
}

const LABS = [
  {
    lab: heartLab,
    course: 'from-cells-to-bodies',
    work: async (page: Page) => {
      await act(page, 'inspect:heart')
      await act(page, 'choose.view.cutaway:heart')
      await act(page, 'inspect:heart-left-ventricle')
      await act(page, 'inspect:heart-mitral-valve')
      await slide(page, 'Step', 4)
      await press(page, 'Check')
      await act(page, 'inspect:heart-aorta')
      await slide(page, 'Heart rate', 80)
      await press(page, 'Check')
    },
  },
  {
    lab: engineLab,
    course: 'energy-moves',
    work: async (page: Page) => {
      await act(page, 'inspect:engine')
      await act(page, 'choose.view.cutaway:engine')
      await act(page, 'inspect:engine-piston')
      await slide(page, 'Step', 3)
      await press(page, 'Check')
      await act(page, 'inspect:engine-crankshaft')
      await act(page, 'switch.running:engine')
      await slide(page, 'Throttle', 60)
      await press(page, 'Check')
    },
  },
  {
    lab: beanLab,
    course: 'living-things-work',
    work: async (page: Page) => {
      await act(page, 'choose.view.cutaway:plant')
      await act(page, 'inspect:plant-water-tubes')
      await slide(page, 'Step', 4)
      await press(page, 'Check')
      await act(page, 'inspect:plant-leaf-holes')
      await slide(page, 'Temperature of the air', 30)
      await press(page, 'Check')
    },
  },
  {
    lab: helmetLab,
    course: 'forces-at-work',
    work: async (page: Page) => {
      await act(page, 'choose.view.cutaway:helmet')
      await act(page, 'inspect:helmet-foam')
      await slide(page, 'Step', 2)
      await press(page, 'Check')
      await act(page, 'inspect:helmet-anvil')
      await slide(page, 'Speed when it hits', 4)
      await press(page, 'Check')
    },
  },
]
for (const { lab, course, work } of LABS)
  for (const mode of ['3D', '2D'])
    test(`the lab ${lab.title} can be finished with the keyboard in ${mode}`, async ({ page }) => {
      if (mode === '2D') await disableWebGL(page)
      await page.goto(`${DEV_URL}/#course=${course}&lab=${lab.id}`)
      await expect(page.locator(mode === '2D' ? '[data-scene=flat]' : '[data-scene=ready]')).toBeVisible({
        timeout: 60_000,
      })
      await press(page, 'Start')
      await work(page)
      await expect(page.locator('.lab h2')).toHaveText('Lab done')
    })

for (const [course, lesson, at] of [
  ['from-cells-to-bodies', heartLesson, 4],
  ['energy-moves', engineLesson, 3],
] as const)
  test(`the lesson ${lesson.title} shows its model cut open at a step`, async ({ page }) => {
    await disableWebGL(page)
    await page.goto(`${DEV_URL}/#course=${course}&lesson=${lesson.id}`)
    await expect(page.locator('[data-scene=flat]')).toBeVisible()
    for (let i = 0; i < lesson.steps.findIndex(({ type }) => type === 'scene'); i++)
      await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(page.locator('.flat-study img')).toHaveAttribute(
      'src',
      new RegExp(`cutaway-${at}\\.webp$`),
    )
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0)
  })
