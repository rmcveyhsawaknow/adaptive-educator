import budgets from '../scripts/asset-budgets.json' with { type: 'json' }
import type { Page } from '@playwright/test'
import type { Mesh } from 'three'
import type {} from './fixtures/room'
import { countColors, expect, keepFrames, openFixture, test } from './helpers'

/** Every room in the registry, with the stations it can start at. */
const ROOMS = {
  'study-nook': ['desk', 'chair'],
  classroom: ['seat', 'library'],
  workshop: [
    'gear-wall',
    'welding-booth',
    'electrical-bench',
    'woodworking-bench',
    'automotive-bay',
    'motor-bay',
    'pump-bay',
    'heat-pump-bay',
    'site-corner',
    'metal-shop',
    'cutting-bay',
    'house-frame',
    'slab-and-window',
    'trench-site',
    'axle-bay',
    'conduit-bench',
    'bath-corner',
    'utility-room',
    'warehouse-corner',
  ],
  'science-lab': [
    'safety-station',
    'chemistry-bench',
    'measuring-bench',
    'circuit-bench',
    'demonstration-table',
  ],
  'field-station': ['shelter', 'meadow', 'stream-bank', 'field-edge', 'outcrop'],
  'test-hall': [
    'entrance',
    'materials',
    'structures',
    'fluids',
    'wind',
    'machines',
    'drives',
    'control',
    'electronics',
  ],
  'research-lab': ['entrance', 'chemistry', 'light', 'photons', 'motion', 'fields', 'dna', 'microbes'],
  clinic: ['wash-station', 'bed-one', 'bed-two', 'chart-desk'],
  cleanroom: ['gowning-room', 'production-room', 'quality-bench'],
  'hydro-station': [
    'design-office',
    'dam-crest',
    'pipe-tunnel',
    'turbine-floor',
    'generator-hall',
    'control-room',
  ],
  'grid-control': ['planning-desk', 'control-room', 'relay-room', 'yard-door', 'substation-yard'],
}

// One test for each station, so that a room with many of them does not run out of time on a slow machine.
for (const [room, bays] of Object.entries(ROOMS))
  for (const bay of bays)
    test(`the ${room} draws at the station ${bay}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await keepFrames(page)
      await openFixture(page, `room.html?room=${room}&bay=${bay}`)
      await page.waitForFunction(() => window.room)
      expect(await page.evaluate(() => window.room.world.station)).toBe(bay)
      expect(await countColors(page.locator('#stage'))).toBeGreaterThan(20)
    })

test('the study nook follows the choices of the learner without piling up memory', async ({ page }) => {
  // The memory is the same for a small picture, which is drawn much faster.
  await page.setViewportSize({ width: 400, height: 300 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openFixture(page, 'room.html?room=study-nook&bay=desk')
  await page.waitForFunction(() => window.room)
  const result = await page.evaluate(() => {
    const { stage, world, environment } = window.room
    const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
    const picture = () => {
      stage.step(16)
      return canvas.toDataURL()
    }
    stage.pause()
    stage.setQuality('high')
    const round = () => {
      const pictures = [picture()]
      for (const action of [
        'choose.time.night:window',
        'choose.time.day:window',
        'switch.on:lamp',
        'travel:chair',
        'choose.theme.clay:paint',
        'choose.theme.plum:paint',
      ]) {
        world.perform(action)
        pictures.push(picture())
      }
      world.perform('choose.theme.spruce:paint')
      world.perform('travel:desk')
      world.perform('choose.time.evening:window')
      world.setFocus('lamp')
      picture()
      world.perform('switch.on:lamp') // builds the lamp again while it is outlined
      picture()
      let outlines = 0
      environment.interaction.objects.lamp.traverse(({ userData }) => void (userData.outline && outlines++))
      world.setFocus(null)
      const { geometries, textures, programs } = stage.stats
      return {
        different: new Set(pictures).size,
        outlined: outlines > 0,
        memory: { geometries, textures, programs },
      }
    }
    const first = round()
    let last = first
    for (let i = 0; i < 5; i++) last = round()
    return { first, last }
  })
  expect(result.first.different).toBe(7)
  expect(result.first.outlined).toBe(true)
  expect(result.last.memory).toEqual(result.first.memory)
})

for (const surface of ['wall', 'desk']) {
  test(`a lesson can show a picture on the ${surface}`, async ({ page }) => {
    await openFixture(page, 'room.html?room=study-nook&bay=desk')
    await page.waitForFunction(() => window.room)
    const changed = await page.evaluate((name) => {
      const { stage, environment } = window.room
      const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
      const target = environment.surfaces![name]
      const picture = document.createElement('canvas')
      picture.width = picture.height = 64
      picture.getContext('2d')!.fillRect(0, 0, 64, 64)
      stage.pause()
      stage.step(0)
      const before = canvas.toDataURL()
      target.show(picture)
      stage.step(0)
      const during = canvas.toDataURL()
      let refused = false
      try {
        target.show(new Image())
      } catch {
        refused = true
      }
      target.show(null)
      stage.step(0)
      return { shown: during !== before, refused, cleared: canvas.toDataURL() === before }
    }, surface)
    expect(changed).toEqual({ shown: true, refused: true, cleared: true })
  })
}

test('holding a key never repeats an action, so lights cannot flicker', async ({ page }) => {
  await openFixture(page, 'room.html?room=study-nook&bay=desk')
  await page.waitForFunction(() => window.room)
  await page.evaluate(() => {
    const { world } = window.room
    world.subscribe((outcome) => {
      if (outcome) document.body.dataset.deeds = String(Number(document.body.dataset.deeds ?? 0) + 1)
    })
    world.setFocus('window')
  })
  const deeds = page.locator('body')
  await page.getByRole('button', { name: 'Switch off the desk lamp' }).first().focus()
  for (let i = 0; i < 4; i++) await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await expect(deeds).toHaveAttribute('data-deeds', '1')
  await page.locator('#stage').focus()
  await page.evaluate(() => window.room.world.setFocus('window'))
  for (let i = 0; i < 4; i++) await page.keyboard.down('ArrowUp')
  await page.keyboard.up('ArrowUp')
  await expect(deeds).toHaveAttribute('data-deeds', '2')
  expect(await page.evaluate(() => window.room.world.value('window', 'time'))).toBe('night')
})

test('the classroom fits its grade band', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const seen = []
  for (const band of ['k-2', '3-5', '6-8', '9-12', 'adult']) {
    await openFixture(page, `room.html?room=classroom&band=${band}`)
    await page.waitForFunction(() => window.room)
    seen.push(
      await page.evaluate(() => {
        const { stage, environment } = window.room
        stage.pause()
        stage.step(0)
        return {
          desk: environment.interaction.objects.notebook.position.y,
          picture: document.querySelector<HTMLCanvasElement>('#stage')!.toDataURL(),
        }
      }),
    )
  }
  expect(seen[0].desk).toBeLessThan(seen[4].desk)
  expect(new Set(seen.map(({ picture }) => picture)).size).toBe(5)
})

test('the board shows when it is in focus', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openFixture(page, 'room.html?room=classroom&bay=seat')
  await page.waitForFunction(() => window.room)
  const changed = await page.evaluate(() => {
    const { stage, world } = window.room
    const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
    const picture = () => {
      stage.step(0)
      return canvas.toDataURL()
    }
    stage.pause()
    world.setFocus(null)
    const plain = picture()
    world.setFocus('board')
    return picture() !== plain
  })
  expect(changed).toBe(true)
})

test('classmates can be reduced or turned off, and move only when motion is welcome', async ({ page }) => {
  await openFixture(page, 'room.html?room=classroom&bay=seat')
  await page.waitForFunction(() => window.room)
  const draw = () =>
    page.evaluate(() => {
      const { stage } = window.room
      const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
      stage.pause()
      const pictures = new Set<string>()
      for (let i = 0; i < 10; i++) {
        stage.step(100)
        pictures.add(canvas.toDataURL())
      }
      return { triangles: stage.stats.triangles, moved: pictures.size > 1 }
    })
  const full = await draw()
  await page.evaluate(() => void window.room.world.perform('choose.company.few:seating'))
  const few = await draw()
  await page.evaluate(() => void window.room.world.perform('choose.company.none:seating'))
  const none = await draw()
  expect(full.triangles).toBeGreaterThan(few.triangles)
  expect(few.triangles).toBeGreaterThan(none.triangles)
  expect([full.moved, few.moved, none.moved]).toEqual([true, true, false])

  await page.evaluate(() => void window.room.world.perform('choose.company.full:seating'))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect((await draw()).moved).toBe(false)
})

test('the view steps up to work in the workshop, and back again', async ({ page }) => {
  await openFixture(page, 'room.html?room=workshop&bay=woodworking-bench&materials=box')
  await page.waitForFunction(() => window.room)
  // How far the eye is from the vise, after each thing the learner does
  const distances = await page.evaluate(() => {
    const { stage, world, environment } = window.room
    stage.pause()
    const { camera } = environment
    const vise = environment.interaction.objects.vise
    const from = () => {
      for (let i = 0; i < 30; i++) stage.step(100)
      return camera.position.distanceTo(vise.getWorldPosition(camera.position.clone()))
    }
    const press = (key: string) =>
      document.getElementById('stage')!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
    const start = from()
    world.perform('inspect:vise')
    const close = from()
    press('Escape')
    const escaped = from()
    world.perform('inspect:vise')
    from()
    world.pointAt('band-saw')
    return { start, close, escaped, pointed: from() }
  })
  expect(distances.close).toBeLessThan(1.3)
  expect(distances.start).toBeGreaterThan(2)
  expect(distances.escaped).toBeCloseTo(distances.start)
  expect(distances.pointed).toBeCloseTo(distances.start)
})

test('welding shows a steady arc, and sparks only when motion is welcome', async ({ page }) => {
  await openFixture(page, 'room.html?room=workshop&bay=welding-booth')
  await page.waitForFunction(() => window.room)
  const weld = () =>
    page.evaluate(() => {
      const { stage, world, environment } = window.room
      stage.pause()
      for (const id of ['welding-helmet', 'welding-gloves', 'welding-jacket']) {
        if (world.placeOf(id).at === 'worn') continue
        if (world.station !== 'gear-wall') world.perform('travel:gear-wall')
        world.perform(`wear:${id}`)
      }
      if (world.station !== 'welding-booth') world.perform('travel:welding-booth')
      if (!world.value('welder', 'on')) world.perform('switch.on:welder')
      if (!world.held) world.perform('pick-up:welding-gun')
      world.setFocus(null)
      for (let i = 0; i < 30; i++) stage.step(100)
      const drawn = () => {
        let [arc, sparks] = [false, false]
        for (const child of environment.scene.children) {
          if (child.name === 'arc') arc = child.visible
          if (child.name === 'particles') sparks = child.visible
        }
        return { arc, sparks }
      }
      const frames = [drawn()]
      world.perform('use:steel-plate')
      for (let i = 0; i < 40; i++) {
        stage.step(100)
        frames.push(drawn())
      }
      return {
        // How often it goes from dark to bright or back. Anything above 2 would be a flicker.
        changes: frames.filter(({ arc }, i) => i > 0 && arc !== frames[i - 1].arc).length,
        sparks: frames.some(({ sparks }) => sparks),
        last: frames.at(-1),
      }
    })
  const dark = { arc: false, sparks: false }
  expect(await weld()).toEqual({ changes: 2, sparks: true, last: dark })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(await weld()).toEqual({ changes: 2, sparks: false, last: dark })
})

test('scenes follow the movement setting of the app before that of the device', async ({ page }) => {
  await openFixture(page, 'room.html?room=classroom&bay=seat')
  await page.waitForFunction(() => window.room)
  const moves = (setting: string) =>
    page.evaluate((motion) => {
      document.documentElement.dataset.motion = motion
      const { stage } = window.room
      stage.pause()
      const pictures = new Set<string>()
      for (let i = 0; i < 10; i++) {
        stage.step(100)
        pictures.add(document.querySelector<HTMLCanvasElement>('#stage')!.toDataURL())
      }
      return pictures.size > 1
    }, setting)
  expect(await moves('less')).toBe(false)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(await moves('normal')).toBe(true)
})

test('a full museum room stays within the scene budget', async ({ page }) => {
  await openFixture(page, 'room.html?room=museum&wing=1&bay=room-1')
  await page.waitForFunction(() => window.room)
  for (const room of ['room-1', 'room-2', 'room-3']) {
    const { drawCalls, triangles } = await page.evaluate((id) => {
      const { stage, world } = window.room
      stage.pause()
      stage.setQuality('high')
      if (world.station !== id) world.perform(`travel:${id}`)
      for (let i = 0; i < 20; i++) stage.step(100)
      return stage.stats
    }, room)
    expect(drawCalls).toBeLessThanOrEqual(budgets.scene.drawCalls)
    expect(triangles).toBeLessThanOrEqual(budgets.scene.triangles)
    expect(triangles).toBeGreaterThan(1000)
  }
})

test('the museum tour leads through every room, and labels open for what the learner looks at', async ({
  page,
}) => {
  await openFixture(page, 'room.html?room=museum&wing=1')
  await page.waitForFunction(() => window.room)
  const words = page.getByRole('region', { name: 'Museum tour' })
  const here = () => page.evaluate(() => [window.room.world.station, window.room.world.focus])
  await expect(words.getByRole('heading')).toHaveText('Sample wing')
  await words.getByRole('button', { name: 'Start the tour' }).click()
  await expect(words.getByRole('heading')).toBeFocused()
  await expect(words).toContainText('Welcome to room 1.')
  await expect(words.getByRole('listitem').first()).toHaveText('3100 BCE First event')
  for (let i = 0; i < 9; i++) await words.getByRole('button', { name: 'Next' }).click()
  await expect(words).toContainText('Welcome to room 2.')
  expect(await here()).toEqual(['room-2', 'room-2-panel'])

  await page.locator('.env-actions').getByRole('button', { name: 'Go to the room “Room 3”' }).click()
  await page.getByRole('button', { name: 'Look closely at the sample picture' }).first().click()
  await expect(words.getByRole('heading')).toHaveText('sample picture')
  await expect(words.getByRole('img', { name: 'A red circle' })).toBeVisible()
  await expect(words.getByRole('link', { name: 'Museum handbook' })).toHaveAttribute(
    'href',
    'https://example.org/handbook',
  )
  await words.getByRole('button', { name: 'Previous' }).click()
  expect(await here()).toEqual(['room-3', 'sample-machine'])

  // A lesson that points at an exhibit opens its label too.
  await page.evaluate(() => void window.room.world.pointAt('sample-boat'))
  await expect(words.getByRole('heading')).toHaveText('sample boat')
  expect(await here()).toEqual(['room-2', 'sample-boat'])
})

test('museum labels close for the next activity, and for what a lesson hides', async ({ page }) => {
  // Only the words change here, so nothing has to be drawn.
  await openFixture(page, 'room.html?room=museum&wing=1&still')
  await page.waitForFunction(() => window.room)
  const words = page.getByRole('region', { name: 'Museum tour' })
  const heading = words.getByRole('heading').first()
  const point = (id: string) => page.evaluate((to) => void window.room.world.pointAt(to), id)
  await words.getByRole('button', { name: 'Start the tour' }).click()
  const stops = Number((await words.getByText('Stop 1 of').textContent())!.split(' ').at(-1))

  await point('room-2-panel')
  await expect(words).toContainText('Welcome to room 2.')
  await page.evaluate(() => window.room.world.setHidden('room-2-panel', true))
  await expect(heading).toHaveText('Sample wing')
  await words.getByRole('button', { name: 'Start the tour' }).click()
  await expect(words).toContainText(`Stop 1 of ${stops - 1}`)

  await page.evaluate(() => window.room.world.tidy())
  await expect(heading).toHaveText('Sample wing')
  await point('room-2-panel')
  await expect(words).toContainText('Welcome to room 2.')
  await page.evaluate(() => window.room.world.tidy())
  await expect(heading).toHaveText('Sample wing')
  expect(await page.evaluate(() => window.room.world.station)).toBe('room-1')
})

test('an experiment in the science lab is written into the notebook', async ({ page }) => {
  await openFixture(page, 'room.html?room=science-lab&bay=demonstration-table')
  await page.waitForFunction(() => window.room)
  const notebook = page.getByRole('region', { name: 'Lab notebook' })
  const act = (name: string) =>
    page.locator('.env-actions').getByRole('button', { name, exact: true }).click()
  await expect(notebook).toContainText('Nothing measured yet.')
  await act('Pick up the cart')
  await act('Place the cart on the ramp')
  await act('Pick up the stopwatch')
  await act('Let the cart go on the ramp and time it')
  await expect(notebook.getByRole('row', { name: /Time, ramp/ })).toContainText('1.08 s')
  await act('Time ten swings of the pendulum')
  await expect(notebook.getByRole('row')).toHaveCount(3)
  await notebook.getByRole('button', { name: 'Clear the notebook' }).click()
  await expect(notebook.getByRole('heading')).toBeFocused()
  await expect(notebook).toContainText('Nothing measured yet.')
})

test('the cart rolls down the ramp when it is timed, and stays still with less motion', async ({
  page,
}) => {
  await openFixture(page, 'room.html?room=science-lab&bay=demonstration-table')
  await page.waitForFunction(() => window.room)
  const travelled = (motion: 'normal' | 'less') =>
    page.evaluate((setting) => {
      document.documentElement.dataset.motion = setting
      const { stage, world, environment } = window.room
      const { cart } = environment.interaction.objects
      stage.pause()
      if (world.placeOf('cart').at === 'home') {
        world.perform('pick-up:cart')
        world.perform('receive:ramp')
        world.perform('pick-up:stopwatch')
      }
      for (let i = 0; i < 40; i++) stage.step(100)
      const start = cart.position.x
      world.perform('measure:ramp')
      let farthest = 0
      for (let i = 0; i < 15; i++) {
        stage.step(100)
        farthest = Math.max(farthest, Math.abs(cart.position.x - start))
      }
      return farthest
    }, motion)
  expect(await travelled('normal')).toBeGreaterThan(0.5)
  expect(await travelled('less')).toBeLessThan(0.01)
})

test('a click on a wrap means the beaker when the tool in hand works on it', async ({ page }) => {
  await openFixture(page, 'room.html?room=science-lab&bay=chemistry-bench&materials=warmth')
  await page.waitForFunction(() => window.room)
  await page.evaluate(() => {
    const { stage, world } = window.room
    stage.pause()
    for (const id of ['foam-wrap', 'beaker-lid']) {
      world.perform(`pick-up:my-${id}`)
      world.perform('receive:my-beaker')
    }
    world.perform('pick-up:my-thermometer')
    for (let i = 0; i < 40; i++) stage.step(100)
  })
  const click = async () => {
    const at = await page.evaluate(() => {
      const { environment } = window.room
      const { camera } = environment
      const wrap = environment.interaction.objects['my-foam-wrap']
      const point = wrap.getWorldPosition(camera.position.clone())
      point.y += 0.045
      point.project(camera)
      return { x: (point.x + 1) / 2, y: (1 - point.y) / 2 }
    })
    const box = (await page.locator('#stage').boundingBox())!
    await page.mouse.click(box.x + at.x * box.width, box.y + at.y * box.height)
  }
  await click()
  const focus = () => page.evaluate(() => window.room.world.focus)
  expect(await focus()).toBe('my-beaker')
  await page.evaluate(() => window.room.world.perform('put-back:my-thermometer'))
  await click()
  expect(await page.evaluate(() => window.room.world.held)).toBe('my-foam-wrap')
})

test('the highlight stays around the beaker while it is filled', async ({ page }) => {
  await openFixture(page, 'room.html?room=science-lab&bay=chemistry-bench')
  await page.waitForFunction(() => window.room)
  const heights = await page.evaluate(() => {
    const { stage, world, environment } = window.room
    stage.pause()
    const { beaker } = environment.interaction.objects
    const highest = () => {
      stage.step(100)
      let top = 0
      beaker.traverse((node) => {
        if (!node.userData.outline) return
        node.updateWorldMatrix(true, false)
        const { geometry } = node as typeof node & { geometry: import('three').BufferGeometry }
        const box = geometry.boundingBox!.clone().applyMatrix4(node.matrixWorld)
        top = Math.max(top, box.max.y - box.min.y)
      })
      return top
    }
    world.perform('pick-up:water')
    world.setFocus('beaker')
    const empty = highest()
    for (let i = 0; i < 5; i++) world.perform('use:beaker')
    return { empty, full: highest() }
  })
  expect(heights.empty).toBeGreaterThan(0.1)
  expect(heights.full).toBeCloseTo(heights.empty, 3)
})

test('the globe leads to every site, and each stays within the scene budget', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await keepFrames(page)
  await openFixture(page, 'room.html?room=world-location&journey=1')
  await page.waitForFunction(() => window.room)
  expect(await countColors(page.locator('#stage'))).toBeGreaterThan(20)
  const actions = page.locator('.env-actions')
  for (const id of ['giza', 'kyoto', 'ilulissat', 'ganvie']) {
    await actions.locator(`[data-action="enter:${id}"]`).press('Enter')
    expect(await page.evaluate(() => window.room.world.station)).toBe(`${id}-site`)
    const { drawCalls, triangles } = await page.evaluate(() => {
      const { stage } = window.room
      stage.pause()
      stage.setQuality('high')
      for (let i = 0; i < 20; i++) stage.step(100)
      return stage.stats
    })
    expect(drawCalls).toBeLessThanOrEqual(budgets.scene.drawCalls)
    expect(triangles).toBeLessThanOrEqual(budgets.scene.triangles)
    expect(triangles).toBeGreaterThan(1000)
    await actions.getByRole('button', { name: 'Go to the globe' }).press('Enter')
  }
})

test('a learner finds places by latitude and longitude, and reads about them', async ({ page }) => {
  await openFixture(page, 'room.html?room=world-location&journey=1')
  await page.waitForFunction(() => window.room)
  const actions = page.locator('.env-actions')
  const words = page.getByRole('region', { name: 'Tour of the places' })
  const here = page.locator('.map-here')
  await expect(here).toHaveAttribute('cx', '900')
  const longitude = actions.getByRole('slider', { name: 'Longitude' })
  for (let i = 0; i < 6; i++) await longitude.press('ArrowRight')
  await expect(here).toHaveAttribute('cx', '1050')

  await actions.getByRole('button', { name: 'Look closely at the marker for Sydney' }).click()
  await expect(words.getByRole('heading')).toHaveText('Sydney')
  await expect(words).toContainText('33.9° S, 151.2° E')
  await expect(longitude).toHaveAttribute('aria-valuetext', '151 degrees')

  // The tour goes from the marker to its site.
  await page.evaluate(() => void window.room.world.pointAt('giza'))
  await words.getByRole('button', { name: 'Next' }).click()
  await expect(words).toContainText('Giza, About 2500 BCE')
  expect(await page.evaluate(() => window.room.world.station)).toBe('giza-site')
  // At a site the small map shows where that is, even when the globe was turned to another place.
  const giza = await here.getAttribute('cx')
  await page.evaluate(() => window.room.world.setValue('globe', 'longitude', -100))
  await expect(here).toHaveAttribute('cx', giza!)
  expect(Number(giza)).toBeCloseTo((180 + 31.1) * 5, -1)

  // Going somewhere else opens the label of that place.
  await actions.getByRole('button', { name: 'Go to the site “Kyoto”' }).click()
  await expect(words.getByRole('heading')).toHaveText('Kyoto')
})

test('a long list of choices leaves the upper half of the picture free', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openFixture(page, 'room.html?room=workshop&bay=electrical-bench')
  await page.waitForFunction(() => window.room)
  for (const action of ['pick-up:outlet', 'receive:practice-board', 'inspect:outlet']) {
    await page.evaluate((id) => {
      window.room.world.perform(id)
      window.room.stage.step(16)
    }, action)
  }
  await page.evaluate(() => {
    window.room.world.pointAt('outlet')
    window.room.stage.step(16)
  })
  // Looking closely puts the thing in the middle of the view.
  const view = (await page.locator('#stage').boundingBox())!
  const list = (await page.locator('.env-bubble').boundingBox())!
  expect(list.y).toBeGreaterThan(view.y + view.height / 2)
})

test('a bench with many choices shows one kind at a time, and stays at the one that was set', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openFixture(page, 'room.html?room=research-lab&bay=photons&materials=photons')
  await page.waitForFunction(() => window.room)
  await page.locator('#stage').focus()
  await page.evaluate(() => {
    const { world, stage } = window.room
    world.setFocus('my-bench')
    stage.step(16)
  })
  const bubble = page.locator('.env-bubble')
  const buttons = bubble.locator('button')
  await expect(buttons).toHaveText([
    'Switch on the source',
    'Raise to 15 °',
    /^Look closely/,
    /^Next: fine screw/,
  ])
  // The bench stays in view. It ends a little below the middle.
  const { y, height } = (await page.locator('#stage').boundingBox())!
  expect((await bubble.boundingBox())!.y).toBeGreaterThan(y + height * 0.55)
  const title = bubble.locator('strong')
  for (let i = 0; i < 12 && !(await title.textContent())!.includes('number sent'); i++)
    await buttons.filter({ hasText: 'Next' }).click()
  await expect(title).toHaveText('Lab bench: number sent in a second 1,000')
  await buttons.getByText('10', { exact: true }).click()
  await expect(title).toHaveText('Lab bench: number sent in a second 10')
  // The keys go on with the same setting.
  await page.locator('#stage').focus()
  await page.keyboard.press('ArrowUp')
  await expect(title).toHaveText('Lab bench: number sent in a second 100')
  expect(await page.evaluate(() => window.room.world.value('my-bench', 'phase'))).toBe(0)
})

test('a lab turns the globe under the name that it gave it, in 3D and on the small map', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await keepFrames(page)
  await openFixture(page, 'room.html?room=world-location&materials=globe')
  await page.waitForFunction(() => window.room)
  const look = () =>
    page.evaluate(() => {
      window.room.stage.step(1000)
      return {
        picture: document.querySelector<HTMLCanvasElement>('#stage')!.toDataURL(),
        marker: document.querySelector('.world-map .map-here')!.outerHTML,
      }
    })
  const before = await look()
  const turn = page.getByRole('slider', { name: 'longitude' })
  await turn.fill('150')
  await expect(page.getByText('The middle of the globe is at 0°, 150° E.').first()).toBeVisible()
  const after = await look()
  expect(after.picture).not.toBe(before.picture)
  expect(after.marker).not.toBe(before.marker)
})

test('Enter goes through the options of a choice, and the highlighted action can always be seen', async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openFixture(page, 'room.html?room=science-lab&bay=demonstration-table')
  await page.waitForFunction(() => window.room)
  const focus = (id: string) =>
    page.evaluate((id) => {
      const { world, stage } = window.room
      const { station } = world.thing(id)
      if (world.station !== station) world.perform(`travel:${station}`)
      world.setHidden(id, false)
      world.setFocus(id)
      stage.step(16)
    }, id)
  const chosen = page.locator('.env-bubble .is-chosen')
  await focus('microscope')
  await page.locator('#stage').focus()
  const seen = new Set<unknown>()
  for (let i = 0; i < 3; i++) {
    await expect(chosen).toContainText('magnification')
    await page.keyboard.press('Enter')
    seen.add(await page.evaluate(() => window.room.world.value('microscope', 'magnification')))
  }
  expect(seen.size).toBe(3)

  await focus('body-model')
  for (const key of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'Enter']) {
    await expect(chosen).toBeVisible()
    await page.keyboard.press(key)
  }
  if (info.project.name === 'phone') return
  // A menu that is too tall to stand above its thing stands beside it.
  await page.setViewportSize({ width: 1100, height: 420 })
  await focus('microscope')
  await page.evaluate(() => {
    window.room.world.perform('inspect:microscope')
    window.room.stage.step(16)
  })
  const view = (await page.locator('#stage').boundingBox())!
  const list = (await page.locator('.env-bubble').boundingBox())!
  const middle = view.x + view.width / 2
  expect(list.x > middle || list.x + list.width < middle).toBe(true)
})

test('a graph with many settings shows one of them at a time below it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openFixture(page, 'room.html?room=study-nook&materials=graphs')
  await page.waitForFunction(() => window.room)
  await page.locator('#stage').focus()
  await page.evaluate(() => {
    window.room.world.setFocus('my-line-graph')
    window.room.stage.step(16)
  })
  const bubble = page.locator('.env-bubble')
  const buttons = bubble.locator('button')
  await expect(bubble.locator('strong')).toContainText('slope of the first line 1')
  await expect(buttons).toHaveText([
    'Raise to 1.5',
    'Lower to 0.5',
    /^Look closely/,
    'Next: height of the first line at 0',
  ])
  // It stays with the chosen setting, with the buttons and with the keys, also after a closer look.
  await buttons.filter({ hasText: 'Next' }).click()
  await buttons.filter({ hasText: 'Raise to 1' }).click()
  await buttons.filter({ hasText: 'Look closely' }).click()
  await page.keyboard.press('ArrowUp')
  const read = () =>
    page.evaluate(() =>
      ['slope', 'start', 'slope-2'].map((property) => window.room.world.value('my-line-graph', property)),
    )
  expect(await read()).toEqual([1, 2, 0])
  await expect(buttons.first()).toHaveText('Raise to 3')
})

test('a robot follows a program of blocks, and a network shows the way of a message', async ({ page }) => {
  await openFixture(page, 'room.html?room=classroom&materials=boards')
  await page.waitForFunction(() => window.room)
  /** Whether the canvas looks the same is all that matters. It has to be read right after drawing. */
  const picture = (milliseconds = 16) =>
    page.evaluate((time) => {
      window.room.stage.step(time)
      return document.querySelector<HTMLCanvasElement>('#stage')!.toDataURL()
    }, milliseconds)
  await page.evaluate(() => {
    const { world } = window.room
    for (const id of ['repeat', 'forward', 'end', 'right', 'forward-2']) {
      world.perform(`pick-up:my-block-${id}`)
      world.perform('receive:my-program-board')
    }
    world.setFocus('my-program-board')
    window.room.stage.step(16)
  })
  await page.getByRole('button', { name: 'Switch on the robot' }).first().click()
  await expect(page.getByText('That is the goal').first()).toBeAttached()
  // It is on its way: a second later it is somewhere else.
  const first = await picture()
  for (let i = 0; i < 12; i++) await picture(100)
  expect((await picture()) === first).toBe(false)
  expect(
    await page.evaluate(() => {
      window.room.stage.step(16)
      return window.room.stage.stats.drawCalls
    }),
  ).toBeLessThan(100)

  await openFixture(page, 'room.html?room=study-nook&materials=network')
  await page.waitForFunction(() => window.room)
  await page.evaluate(() => void window.room.world.set('my-network-board', 'hop', 2))
  const whole = await picture()
  await page.evaluate(() => void window.room.world.perform('choose.north-east.cut:my-network-board'))
  expect((await picture()) === whole).toBe(false)
})

test('a quantum board runs a circuit and shows what was counted', async ({ page }) => {
  await openFixture(page, 'room.html?room=classroom&materials=qubits')
  await page.waitForFunction(() => window.room)
  const picture = () =>
    page.evaluate(() => {
      for (let i = 0; i < 20; i++) window.room.stage.step(100)
      return document.querySelector<HTMLCanvasElement>('#stage')!.toDataURL()
    })
  await page.evaluate(() => {
    const { world } = window.room
    for (const id of ['gate-h', 'gate-cnot']) {
      world.perform(`pick-up:my-${id}`)
      world.perform('receive:my-quantum-board')
    }
    world.setFocus('my-quantum-board')
  })
  const before = await picture()
  await page.getByRole('button', { name: 'Switch on the machine' }).first().click()
  await expect(page.getByText(/1000 shots gave \d+ for 000 and \d+ for 110/).first()).toBeAttached()
  expect((await picture()) === before).toBe(false)
  expect(await page.evaluate(() => window.room.stage.stats.drawCalls)).toBeLessThan(100)
})

test('a simulation runs with the keyboard, and the words tell what the line shows', async ({ page }) => {
  await openFixture(page, 'room.html?room=classroom&materials=models')
  await page.waitForFunction(() => window.room)
  const picture = () =>
    page.evaluate(() => {
      for (let i = 0; i < 40; i++) window.room.stage.step(100)
      return document.querySelector<HTMLCanvasElement>('#stage')!.toDataURL()
    })
  await page.evaluate(() => window.room.world.setFocus('my-simulation-board'))
  const before = await picture()
  await page.getByRole('button', { name: 'Switch on the simulation' }).first().press('Enter')
  await expect(page.getByText(/The mean of 100 runs for foxes is at 40 in year 0, /).first()).toBeAttached()
  expect((await picture()) === before).toBe(false)
  await page.getByRole('slider', { name: 'foxes that die on the road' }).first().press('ArrowLeft')
  await expect(page.getByText(/The line is a pale one now/).first()).toBeAttached()
  expect(await page.evaluate(() => window.room.stage.stats.drawCalls)).toBeLessThan(100)
})

test('a science lab has a table for cards, which stays within the scene budget', async ({ page }) => {
  await openFixture(page, 'room.html?room=science-lab&bay=discovery-table&materials=findings')
  await page.waitForFunction(() => window.room)
  const table = page.getByRole('button', { name: /work table/ }).first()
  await table.click()
  await page.getByRole('button', { name: 'Pick up the card “Makes food”' }).first().click()
  const calls = await page.evaluate(() => {
    const { stage, world } = window.room
    world.perform('receive:jobs')
    stage.pause()
    for (let i = 0; i < 40; i++) stage.step(100)
    return stage.stats.drawCalls
  })
  expect(await page.evaluate(() => window.room.world.placeOf('gives-food'))).toMatchObject({ id: 'jobs' })
  expect(calls).toBeGreaterThan(5)
  expect(calls).toBeLessThanOrEqual(100)
})

test('pictures and letters go into a row, and the learner moves them', async ({ page }) => {
  await openFixture(page, 'room.html?room=classroom&materials=pictures')
  await page.waitForFunction(() => window.room)
  await page.evaluate(() => {
    const { world } = window.room
    for (const id of ['picture-sprout', 'picture-seed', 'letter-tile']) {
      world.perform(`pick-up:my-${id}`)
      world.perform('receive:my-row')
    }
    world.setFocus('my-picture-seed')
    window.room.stage.step(16)
  })
  await page.locator('.env-bubble button', { hasText: 'Move it to the left, to place 1' }).click()
  await expect(
    page.getByText(/From left to right: the lab picture seed, the lab picture sprout/).first(),
  ).toBeAttached()
  expect(await page.evaluate(() => window.room.world.value('my-row', 'order'))).toBe(
    'my-picture-seed-my-picture-sprout-my-letter-tile',
  )
})

for (const { from, query, put, dragged } of [
  {
    from: 'row',
    query: 'room=classroom&materials=pictures',
    put: ['picture-sprout', 'picture-seed', 'letter-tile'],
    dragged: 'picture-sprout',
  },
  {
    from: 'gallery-wall',
    query: 'room=museum&materials=history',
    put: ['art-city', 'art-waves'],
    dragged: 'art-waves',
  },
])
  test(`a picture dragged off a ${from} and let go over nothing goes back to its place`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openFixture(page, `room.html?${query}`)
    await page.waitForFunction(() => window.room)
    const at = await page.evaluate(
      ({ from, put, dragged }) => {
        const { stage, world, environment } = window.room
        stage.pause()
        for (const id of put) {
          world.perform(`pick-up:my-${id}`)
          world.perform(`receive:my-${from}`)
        }
        // Not the first free place, where it would land by itself
        if (from === 'gallery-wall') {
          world.set(`my-${dragged}`, 'column', 3)
          world.set(`my-${dragged}`, 'level', 2)
        }
        for (let i = 0; i < 20; i++) stage.step(100)
        const { camera, interaction } = environment
        const point = interaction.objects[`my-${dragged}`].getWorldPosition(camera.position.clone())
        point.project(camera)
        return { x: (point.x + 1) / 2, y: (1 - point.y) / 2 }
      },
      { from, put, dragged },
    )
    const places = () =>
      page.evaluate(
        ({ from, dragged }) => {
          const { world } = window.room
          return [
            world.value(`my-${from}`, 'order'),
            ...['position', 'column', 'level'].map((name) => world.value(`my-${dragged}`, name)),
          ]
        },
        { from, dragged },
      )
    const before = await places()
    const box = (await page.locator('#stage').boundingBox())!
    const [x, y] = [box.x + at.x * box.width, box.y + at.y * box.height]
    const frames = () =>
      page.evaluate(() => {
        for (let i = 0; i < 3; i++) window.room.stage.step(16)
      })
    await page.mouse.move(x, y)
    await frames()
    await page.mouse.down()
    await page.mouse.move((x + box.x) / 2, (y + box.y) / 2, { steps: 4 })
    await frames()
    expect(await page.evaluate(() => window.room.world.held)).toBe(`my-${dragged}`)
    await page.mouse.move(box.x + 8, box.y + 8, { steps: 4 })
    await page.mouse.up()
    expect(await page.evaluate(() => window.room.world.held)).toBeNull()
    expect(await places()).toEqual(before)
  })

test('objects go on a timeline and pictures on a wall, and the dates can be shown', async ({ page }) => {
  await openFixture(page, 'room.html?room=museum&materials=history')
  await page.waitForFunction(() => window.room)
  await page.evaluate(() => {
    const { world } = window.room
    const put = (id: string, to: string) => {
      world.perform(`pick-up:my-${id}`)
      world.perform(`receive:my-${to}`)
    }
    for (const id of ['museum-globe', 'museum-tablet', 'event-card']) put(id, 'timeline')
    for (const id of ['art-city', 'art-waves']) put(id, 'gallery-wall')
    window.room.stage.step(16)
  })
  const act = (id: string) => page.locator(`.env-actions [data-action="${id}"]`)
  await act('choose.dates.shown:my-timeline').press('Enter')
  await expect(page.getByText(/globe, 1492; the lab museum tablet, 3100 BCE;/).first()).toBeAttached()
  // The globe goes to the end, and the waves to the lower right.
  await act('slider.position:my-museum-globe').locator('input').press('End')
  await act('slider.column:my-art-waves').locator('input').press('End')
  const level = act('slider.level:my-art-waves').locator('input')
  await level.press('End')
  await expect(level).toHaveAttribute('aria-valuetext', 'the lower row')
  expect(
    await page.evaluate(() => {
      const { world, stage } = window.room
      stage.step(16)
      return [
        world.value('my-timeline', 'in-order'),
        world.value('my-gallery-wall', 'balance'),
        stage.stats.drawCalls < 100,
      ]
    }),
  ).toEqual([true, 0, true])
})

test('the globe shows layers and a route, and both maps follow', async ({ page }) => {
  await openFixture(page, 'room.html?room=world-location&materials=layers')
  await page.waitForFunction(() => window.room)
  const act = (id: string) => page.locator(`.env-actions [data-action="${id}"]`)
  const look = () =>
    page.evaluate(() => {
      window.room.stage.step(16)
      return document.querySelector('canvas')!.toDataURL()
    })
  const plain = await look()
  await act('choose.layer.climate:my-globe').press('Enter')
  await expect(page.locator('.map-key')).toContainText('cold winters')
  const climates = await look()
  expect(climates).not.toBe(plain)
  await act('choose.from.rome:road').press('Enter')
  await act('choose.to.xian:road').press('Enter')
  await expect(page.getByText(/It goes from Rome to Xi'an, about 8,\d+ kilometers/).first()).toBeAttached()
  expect(await look()).not.toBe(climates)
  // Five climates, and the route on a white line
  await expect(page.locator('.world-map svg > g path')).toHaveCount(7)
  await act('choose.layer.map:my-globe').press('Enter')
  await expect(page.locator('.map-key')).toBeHidden()
  await expect(page.locator('.world-map svg > g path')).toHaveCount(2)
})

test('a town is laid out with the keyboard', async ({ page }) => {
  await openFixture(page, 'room.html?room=classroom&materials=town')
  await page.waitForFunction(() => window.room)
  const act = (id: string) => page.locator(`.env-actions [data-action="${id}"]`)
  for (const id of ['town-house', 'town-park']) {
    await act(`pick-up:my-${id}`).press('Enter')
    await act('receive:my-town-map').press('Enter')
  }
  const across = act('slider.across:my-town-park').locator('input')
  await across.press('ArrowRight') // over the river
  await expect(across).toHaveAttribute('aria-valuetext', 'column D')
  await expect(page.getByText(/The lab town park is on D1/).first()).toBeAttached()
  expect(
    await page.evaluate(() => {
      window.room.stage.step(16)
      return [
        window.room.world.value('my-town-map', 'farthest-park'),
        window.room.stage.stats.drawCalls < 100,
      ]
    }),
  ).toEqual([3, true])
})

/** How many dots of the 3D picture have the yellow of the highlight. Call keepFrames before opening the page. */
const highlighted = (page: Page) =>
  page.locator('#stage').evaluate((source: HTMLCanvasElement) => {
    const copy = document.createElement('canvas')
    copy.width = 600
    copy.height = Math.round((600 * source.height) / source.width)
    const context = copy.getContext('2d')!
    context.drawImage(source, 0, 0, copy.width, copy.height)
    const { data } = context.getImageData(0, 0, copy.width, copy.height)
    let count = 0
    for (let i = 0; i < data.length; i += 4)
      if (data[i] > 235 && data[i + 1] > 190 && data[i + 1] < 225 && data[i + 2] < 90) count++
    return count
  })

test('blocks on a highlighted mat stay in sight', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await keepFrames(page)
  await openFixture(page, 'room.html?room=classroom&bay=work-table&materials=math')
  await page.waitForFunction(() => window.room)
  /** The inner part of the mat on the page, away from the rim. */
  const clip = await page.evaluate(() => {
    const { world, stage, environment } = window.room
    for (const id of ['flat', 'rod', 'rod-2', 'cube-of-one']) {
      world.perform(`pick-up:my-${id}`)
      world.perform('receive:my-mat')
    }
    world.setFocus(null)
    stage.pause()
    for (let i = 0; i < 40; i++) stage.step(100)
    const mat = environment.interaction.objects['my-mat']
    const { min, max } = (mat.children[0] as Mesh).geometry.boundingBox!
    const canvas = document.getElementById('stage')!.getBoundingClientRect()
    const corners = [min.x, max.x].flatMap((x) =>
      [min.z, max.z].map((z) => {
        const at = mat.localToWorld(min.clone().set(x * 0.9, max.y, z * 0.9)).project(environment.camera)
        return [canvas.x + ((at.x + 1) / 2) * canvas.width, canvas.y + ((1 - at.y) / 2) * canvas.height]
      }),
    )
    // The mat leans on the picture, so take the box between its sides.
    const [x1, x2] = corners
      .map(([x]) => x)
      .sort((a, b) => a - b)
      .slice(1, 3)
    const [y1, y2] = corners
      .map(([, y]) => y)
      .sort((a, b) => a - b)
      .slice(1, 3)
    return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 }
  })
  const picture = () => page.screenshot({ clip })
  const before = await picture()
  const yellow = await highlighted(page)
  const on = await page.evaluate(() =>
    ['flat', 'rod', 'rod-2', 'cube-of-one'].map((id) => window.room.world.placeOf(`my-${id}`)),
  )
  for (const place of on) expect(place).toMatchObject({ at: 'on', id: 'my-mat' })
  await page.evaluate(() => {
    window.room.world.setFocus('my-mat')
    window.room.stage.step(16)
  })
  await expect(page.locator('.env-bubble')).toContainText('Lab mat')
  expect((await picture()).equals(before)).toBe(true)
  expect(await highlighted(page)).toBeGreaterThan(yellow + 150)
})

test('a thin thing far away on a bench can be seen when it is highlighted', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await keepFrames(page)
  await openFixture(page, 'room.html?room=workshop&bay=conduit-bench')
  await page.waitForFunction(() => window.room)
  const counts: number[] = []
  for (const id of [null, 'conduit']) {
    await page.evaluate((id) => {
      window.room.stage.pause()
      window.room.world.setFocus(id)
      for (let i = 0; i < 20; i++) window.room.stage.step(100)
    }, id)
    counts.push(await highlighted(page))
  }
  expect(counts[1]).toBeGreaterThan(counts[0] + 100)
})
