import type { Page } from '@playwright/test'
import type {} from './fixtures/interaction'
import { expect, openFixture, test } from './helpers'

const TIGHTENED = [
  { action: 'pick-up', target: 'screwdriver' },
  { action: 'travel', target: 'panel' },
  { action: 'use', target: 'outlet', with: 'screwdriver' },
]

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }) // the camera and tools arrive at once
  await openFixture(page, 'interaction.html')
  await page.waitForFunction(() => window.interaction)
})

const deeds = (page: Page) => page.evaluate(() => window.interaction.outcomes.map(({ deed }) => deed))
const actionButton = (page: Page, name: string) =>
  page.getByRole('region', { name: 'What you can do here' }).getByRole('button', { name })

/** Draws a frame first, because on a slow machine a thing may not have moved to its new place yet. */
const locate = (page: Page, id: string) =>
  page.evaluate((name) => {
    window.interaction.stage.step(16)
    return window.interaction.whereIs(name)
  }, id)

/** Lets frames pass between moving and clicking, as a person does. The view must not move meanwhile. */
async function hoverThenClick(page: Page, { x, y }: { x: number; y: number }) {
  await page.mouse.move(x, y)
  await page.evaluate(() => {
    for (let i = 0; i < 3; i++) window.interaction.stage.step(16)
  })
  await page.mouse.click(x, y)
}

test('picks up a tool and uses it on a target from the action list with the keyboard', async ({ page }) => {
  await actionButton(page, 'Pick up the screwdriver').focus()
  expect(await page.evaluate(() => window.interaction.world.focus)).toBe('screwdriver')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('status')).toHaveText('You are holding the screwdriver.')
  await expect(actionButton(page, 'Put the screwdriver back')).toBeFocused() // the keyboard is not lost
  await actionButton(page, 'Go to the wall panel').press('Enter')
  await actionButton(page, 'Tighten the cover screw').press('Enter')
  await expect(page.getByRole('status')).toHaveText('You used the screwdriver on the outlet.')
  expect(await deeds(page)).toEqual(TIGHTENED)
})

test('does the same from the 3D view with the keyboard', async ({ page }) => {
  await page.locator('#stage').focus()
  const choose = async (id: string) => {
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('ArrowRight')
      if ((await page.evaluate(() => window.interaction.world.focus)) === id)
        return page.keyboard.press('Enter')
    }
    throw new Error(`The arrow keys never reached "${id}"`)
  }
  await choose('screwdriver')
  await expect(page.locator('.env-announcer')).toHaveText('Screwdriver. Pick up the screwdriver.')
  await choose('panel')
  await choose('outlet')
  expect(await deeds(page)).toEqual(TIGHTENED)
  await page.keyboard.press('Escape')
  expect(await page.evaluate(() => window.interaction.world.held)).toBeNull()
})

test('the keys for a setting do nothing with a thing that has none', async ({ page }) => {
  const canvas = page.locator('#stage')
  await canvas.focus()
  await page.evaluate(() => window.interaction.world.setFocus('screwdriver'))
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowDown')
  expect(await deeds(page)).toEqual([])
})

test('does the same with the mouse', async ({ page }) => {
  const tool = await locate(page, 'screwdriver')
  await hoverThenClick(page, tool)
  await actionButton(page, 'Go to the wall panel').click()
  await page.evaluate(() => scrollTo(0, 0)) // on a phone the list is below the view
  const outlet = await locate(page, 'outlet')
  await hoverThenClick(page, outlet)
  expect(await deeds(page)).toEqual(TIGHTENED)
})

test('a tap shows the choices first, and a second tap acts', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'Needs a touch screen')
  const { x, y } = await locate(page, 'screwdriver')
  await page.touchscreen.tap(x, y)
  expect(await deeds(page)).toEqual([])
  await expect(page.locator('.env-bubble')).toContainText('Pick up the screwdriver')
  await page.touchscreen.tap(x, y)
  expect(await deeds(page)).toEqual(TIGHTENED.slice(0, 1))
})

/** Presses at one point and moves to another, with frames between, as a person does. */
async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  const frames = () =>
    page.evaluate(() => {
      for (let i = 0; i < 3; i++) window.interaction.stage.step(16)
    })
  await page.mouse.move(from.x, from.y)
  await frames()
  await page.mouse.down()
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 })
  await frames()
  await page.mouse.move(to.x, to.y, { steps: 4 })
  await frames()
}

test('a thing can be dragged to its place, and dragged away again', async ({ page }) => {
  const [tool, tray] = [await locate(page, 'screwdriver'), await locate(page, 'tray')]
  await drag(page, tool, tray)
  await expect(page.locator('.env-bubble')).toContainText('Let go to put it on the parts tray.')
  await page.mouse.up()
  const placed = [
    { action: 'pick-up', target: 'screwdriver' },
    { action: 'place', target: 'screwdriver', to: 'tray' },
  ]
  expect(await deeds(page)).toEqual(placed)
  // On a busy machine no frame may have passed yet, and it is only drawn in its place with the next one.
  await page.evaluate(() => window.interaction.stage.step(16))
  // Let go over nothing, it goes back to where it came from.
  const area = (await page.locator('#stage').boundingBox())!
  await drag(page, await locate(page, 'screwdriver'), { x: area.x + 8, y: area.y + 8 })
  await expect(page.locator('.env-bubble')).toContainText('Drag it to a marked place')
  await page.mouse.up()
  expect(await deeds(page)).toEqual([...placed, ...placed])
  expect(await page.evaluate(() => window.interaction.world.held)).toBeNull()
})

test('a drag that is refused or cancelled leaves nothing half done', async ({ page }) => {
  const [tool, tray] = [await locate(page, 'screwdriver'), await locate(page, 'tray')]
  await drag(page, tool, tray)
  await page.evaluate(() => {
    window.interaction.world.perform('put-back:screwdriver')
    window.interaction.stage.step(16)
  })
  await page.mouse.up()
  expect(await page.evaluate(() => window.interaction.world.placeOf('screwdriver'))).toEqual({ at: 'home' })
  await page.evaluate(() => {
    window.interaction.world.addGuard(({ to }) => (to ? 'The tray is wet.' : null))
  })
  await drag(page, tool, tray)
  await page.mouse.up()
  // It stays in the hand, so that the reason can still be read.
  await expect(page.getByRole('status')).toHaveText('The tray is wet.')
  expect(await page.evaluate(() => window.interaction.world.held)).toBe('screwdriver')
})

test('away from a table, a finger that drags beside or on a thing only looks around', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'phone', 'Needs a touch screen')
  const swipe = (x: number, y: number) =>
    page.locator('#stage').evaluate(
      (canvas, [startX, startY]) => {
        const area = canvas.getBoundingClientRect()
        const send = (type: string, by: number) =>
          canvas.dispatchEvent(
            new PointerEvent(type, {
              pointerId: 1,
              pointerType: 'touch',
              clientX: startX! + by,
              clientY: startY!,
              bubbles: true,
            }),
          )
        // The browser only captures pointers that it made itself.
        canvas.setPointerCapture = () => {}
        send('pointerdown', 0)
        for (const by of [10, 30, 60]) send('pointermove', by)
        window.interaction.stage.step(16)
        send('pointerup', 60)
        return area.width
      },
      [x, y],
    )
  const { x, y } = await locate(page, 'screwdriver')
  await swipe(x, y)
  expect(await deeds(page)).toEqual([])
  // Highlighted first, the same drag carries it.
  const again = await locate(page, 'screwdriver')
  await page.touchscreen.tap(again.x, again.y)
  await swipe(again.x, again.y)
  expect((await deeds(page))[0]).toEqual({ action: 'pick-up', target: 'screwdriver' })
})

test('what is in the hand stays there when it is dragged past its place', async ({ page }) => {
  await actionButton(page, 'Pick up the screwdriver').click()
  await page.evaluate(() => {
    scrollTo(0, 0)
    window.interaction.stage.step(16)
  })
  const area = (await page.locator('#stage').boundingBox())!
  await drag(page, await locate(page, 'screwdriver'), { x: area.x + 8, y: area.y + 8 })
  await page.mouse.up()
  expect(await page.evaluate(() => window.interaction.world.held)).toBe('screwdriver')
})

test('dragging the room looks around and never acts', async ({ page }) => {
  const area = (await page.locator('#stage').boundingBox())!
  const [x, y] = [area.x + 10, area.y + 10]
  const heading = () => {
    window.interaction.stage.step(16)
    return window.interaction.heading()
  }
  const before = await page.evaluate(heading)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 80, y + 10, { steps: 4 })
  await page.mouse.up()
  expect(await deeds(page)).toEqual([])
  expect(await page.evaluate(heading)).toBeGreaterThan(before + 0.1)
})

test('every action on offer can be done from the action list', async ({ page }) => {
  // Walks through every state reachable in a few steps, so an action missing from the list is found.
  for (const step of [null, 'pick-up:screwdriver', 'wear:glasses', 'travel:panel', 'switch.power:supply']) {
    if (step) await page.evaluate((id) => void window.interaction.world.perform(id), step)
    const missing = await page.evaluate(() => {
      const offered = [...document.querySelectorAll<HTMLElement>('.env-actions [data-action]')]
      const listed = offered.map((element) => element.dataset.action)
      return window.interaction.world.actions
        .map(({ id, subject, adjusts }) => (adjusts ? `slider.${adjusts}:${subject}` : id))
        .filter((id) => !listed.includes(id))
    })
    expect(missing).toEqual([])
  }
})

test('sets a control with the slider, and returns it when a guard refuses', async ({ page }) => {
  await actionButton(page, 'Go to the wall panel').click()
  const slider = page.getByRole('slider', { name: 'Voltage' })
  await slider.press('ArrowRight')
  await expect(slider).toBeFocused()
  await expect(slider).toHaveAttribute('aria-valuetext', '1 V')
  await page.evaluate(() => {
    window.interaction.world.addGuard(({ action }) =>
      action === 'set' ? 'Switch the power on first.' : null,
    )
  })
  await slider.press('ArrowRight')
  await expect(page.getByRole('status')).toHaveText('Switch the power on first.')
  await expect(slider).toHaveValue('1')
})

test('a gamepad picks up the tool, and can choose another action', async ({ page }) => {
  const result = await page.evaluate(() => {
    const { stage, world, outcomes } = window.interaction
    const pressed = new Set<number>()
    const pad = {
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      get buttons() {
        return Array.from({ length: 16 }, (_, i) => ({ pressed: pressed.has(i) }))
      },
    }
    navigator.getGamepads = () => [pad as unknown as Gamepad]
    const press = (button: number) => {
      pressed.add(button)
      stage.step(16)
      pressed.delete(button)
      stage.step(16)
    }
    for (let i = 0; i < 8 && world.focus !== 'screwdriver'; i++) press(15)
    press(3) // the second choice is to look closely
    press(0)
    press(0) // back to the first choice
    press(1) // put it back
    return outcomes.map(({ deed }) => deed.action)
  })
  expect(result).toEqual(['inspect', 'pick-up', 'place'])
})

test('leaving frees everything the interaction added', async ({ page }) => {
  await actionButton(page, 'Pick up the screwdriver').focus() // draws an outline
  const left = await page.evaluate(() => {
    const { stage } = window.interaction
    stage.step(16)
    stage.dispose()
    const { geometries, textures, programs } = stage.stats
    const role = document.querySelector('#stage')!.getAttribute('role')
    return {
      geometries,
      textures,
      programs,
      role,
      added: document.querySelectorAll('.env-actions, .env-bubble').length,
    }
  })
  expect(left).toEqual({ geometries: 0, textures: 0, programs: 0, role: null, added: 0 })
})
