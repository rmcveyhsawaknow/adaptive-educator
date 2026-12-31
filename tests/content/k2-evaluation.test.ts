import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/** Points of the state evaluation in kindergarten to grade 2 courses (#1465). */
const read = (path: string) => JSON.parse(readFileSync(`content/courses/${path}.json`, 'utf8'))

interface Material {
  id: string
  equipment: string
  quantity?: number
  values?: Record<string, number>
}

describe('the K-2 labs after the state evaluation', () => {
  it('does not print how many counters are left on the card they go on', () => {
    const { materials } = read('add-and-take-away/labs/ten-and-more') as { materials: Material[] }
    const cards = materials.filter(({ equipment }) => equipment === 'number-card')
    expect(cards.map(({ values }) => values?.number)).toEqual([10, 10])
  })

  it('has enough small blocks to trade ten of them for a long one', () => {
    const { materials } = read('tens-and-ones/labs/build-numbers') as { materials: Material[] }
    const many = (id: string) => materials.find((material) => material.id === id)?.quantity ?? 1
    // 243 stays on the first mat. 27 + 15 needs 7 + 5 small blocks, 2 + 1 long ones and one more for the trade. Two more small ones
    // let a learner lay the answer without taking blocks from another mat.
    expect(many('one-block')).toBeGreaterThanOrEqual(3 + 7 + 5 + 2)
    expect(many('ten-block')).toBeGreaterThanOrEqual(4 + 2 + 1 + 1)
  })

  it('tests water with two plants side by side', () => {
    const { materials } = read('made-for-living-there/labs/test-and-sort') as { materials: Material[] }
    expect(materials.filter(({ equipment }) => equipment === 'plant')).toHaveLength(2)
  })

  it('does not say near or far on a card that has to be sorted by it', () => {
    const { stages } = read('make-it-trade-it/labs/load-the-ship') as {
      stages: { steps: { id: string; instruction: string }[] }[]
    }
    const steps = stages.flatMap(({ steps }) => steps)
    for (const id of ['put-milk-card', 'put-ship-tv'])
      expect(steps.find((step) => step.id === id)?.instruction).not.toMatch(/next door|across the sea/)
  })

  it('does not ask for still air at a step of the drum that shows the first ring', () => {
    const { items } = read('push-pull-and-sound/assessments/push-pull-and-sound-check') as {
      items: { id: string; goal?: string; stages?: { steps: { feedback: string }[] }[] }[]
    }
    const task = items.find(({ id }) => id === 'a-drum-task')!
    expect(task.goal).not.toMatch(/air does not shake/)
    // The same words have to fit a learner who stopped too early and one who went too far.
    expect(task.stages![0]!.steps[0]!.feedback).not.toMatch(/back|next/)
  })
})
