import budgets from '../scripts/asset-budgets.json' with { type: 'json' }
import { countColors, DEV_URL, expect, test } from './helpers'

// The art direction's own scenes. They prove the shared look draws, and that it fits the scene budget.
for (const name of ['nook', 'classroom', 'welding', 'woodshop', 'sciencelab', 'museum', 'tape']) {
  test(`the ${name} reference scene draws within budget`, async ({ page }) => {
    await page.goto(`${DEV_URL}/docs/design/reference/?scene=${name}`)
    await expect(page.locator('body')).toHaveAttribute('data-cost', /drawCalls/)
    const cost = JSON.parse((await page.locator('body').getAttribute('data-cost'))!)
    expect(cost.drawCalls).toBeLessThanOrEqual(budgets.scene.drawCalls)
    expect(cost.triangles).toBeLessThanOrEqual(budgets.scene.triangles)
    expect(await countColors(page.locator('#stage'))).toBeGreaterThan(20)
  })
}
