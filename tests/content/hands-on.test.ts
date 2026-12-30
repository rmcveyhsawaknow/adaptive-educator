import { readdirSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

// A learner should see and move things from the subject in every lab, not only cards on charts (#1427).

interface Material {
  equipment?: string
  values?: Record<string, number>
}

const PAPER = /^(card|chart|tray|row|word-card|event-card|letter-tile|picture-.+|pencil|highlighter)$/
/** A train, a press and wooden blocks are things of their own. */
const isPaper = ({ equipment = '', values = {} }: Material) =>
  PAPER.test(equipment) && !values.train && !values.press && !values.block

/** Labs that still wait for their things. Take a lab out when it has some, and add none. */
const WAITING: string[] = []

it('gives every lab something from its subject to work with', () => {
  const root = 'content/courses'
  const onlyPaper = readdirSync(root).flatMap((course) => {
    let labs: string[]
    try {
      labs = readdirSync(`${root}/${course}/labs`)
    } catch {
      return []
    }
    return labs
      .filter((file) => file.endsWith('.json'))
      .flatMap((file) => {
        const { id, materials = [] } = JSON.parse(
          readFileSync(`${root}/${course}/labs/${file}`, 'utf8'),
        ) as { id: string; materials?: Material[] }
        // Without materials a lab happens in the room itself.
        return !materials.length || !materials.every(isPaper) ? [] : [`${course}/${id}`]
      })
  })
  expect(onlyPaper.sort()).toEqual(WAITING)
})
