import { describe, expect, it } from 'vitest'
import check from '../../content/courses/reactions-and-energy/assessments/reactions-and-energy-check.json'
import lab from '../../content/courses/reactions-and-energy/labs/more-ammonia.json'
import model from '../../content/models/ammonia-plant.json'
import { ProcedureSession } from '../../src/env/procedure/session'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import type { World } from '../../src/env/interaction/world'
import { doStep, library, piecesOf, studyIn } from './play'

const reading = (property: string, value: number) => {
  const one = model.readings.find((each) => each.property === property)!
  const { min, max } = model.settings.find((each) => each.property === one.setting)!
  return one.from + ((one.to - one.from) * (value - min)) / (max - min)
}
const heats = [400, 425, 450, 475, 500]
type Step = { id: string; check: { value?: number } }
const steps = (lab.stages as { steps: Step[] }[]).flatMap((stage) => stage.steps)
const wanted = (id: string) => steps.find((step) => step.id === id)!.check.value

/** The share by weight, from molecules of ammonia in 100. Ammonia weighs 17, the mixture of 1 N₂ and 3 H₂ on average 8.5. */
const byWeight = (molecules: number) => (100 * 17 * molecules) / (17 * molecules + 8.5 * (100 - molecules))

describe('get more ammonia', () => {
  it('gives shares by weight, not by number of molecules', () => {
    // Rounded shares of molecules at 200 atmospheres: 38 at 400 °C, 27 at 450 °C, 18 at 500 °C
    for (const [heat, molecules] of [
      [400, 38],
      [450, 27],
      [500, 18],
    ] as const)
      expect(Math.abs(reading('share-at-200', heat) - byWeight(molecules))).toBeLessThan(1.5)
    expect(reading('share-at-200', 450)).toBe(reading('share-at-450', 200))
  })

  it('asks for the numbers that the plant shows', () => {
    expect(wanted('b-425')).toBe(reading('share-at-200', 425))
    expect(wanted('b-475')).toBe(reading('share-at-200', 475))
    expect(wanted('b-150')).toBe(reading('share-at-450', 150))
    expect(wanted('b-300')).toBe(reading('share-at-450', 300))
    expect(JSON.stringify(check)).toContain(`${reading('share-at-450', 250)}%`)
  })

  it('has one best temperature, and its tons are the answer', () => {
    const tons = heats.map((heat) => reading('share-at-200', heat) * reading('batches', heat))
    const most = Math.max(...tons)
    expect(tons.filter((one) => one === most)).toHaveLength(1)
    expect(heats[tons.indexOf(most)]).toBe(wanted('t-best'))
    expect(most).toBe(wanted('show-tons'))
  })

  it.each(['guided', 'hinted', 'independent'] as const)(
    'takes the two cards in the other order at the level %s, without a wrong try',
    async (guidance) => {
      const result = await run(guidance, ['put-press', 'put-cooler'])
      expect(result?.passed).toBe(true)
      expect(result?.score).toBe(1)
    },
  )

  it('ends when the pressure and the step were only means and are changed later', async () => {
    const result = await run('independent', ['put-cooler', 'put-press'], (world) => {
      world.pointAt('plant')
      world.set('plant', 'pressure', 100)
      world.set('plant', 'step', 1)
    })
    expect(result?.passed).toBe(true)
  })
})

/** Follows the lab with the two cards in this order, and changes something before the last stage. */
async function run(
  guidance: 'guided' | 'hinted' | 'independent',
  cards: string[],
  change: (world: World) => void = () => {},
) {
  const { course, labs } = library.courses.get('reactions-and-energy')!
  const procedure = labs.get('more-ammonia')!
  const { materials, place, stages } = procedure
  const { environment, ...request } = placeFor(
    { course, place, journey: undefined, materials, study: studyIn(materials) },
    { space: 'shared' },
  )
  const world = await openWorld(roomFor(environment).room, request)
  const session = new ProcedureSession({
    procedure,
    place: { course: course.id, type: 'lab', activity: 'more-ammonia' },
    skills: [],
    difficulty: 0,
    guidance,
    now: () => 0,
  })
  session.attach(world)
  session.begin()
  for (const stage of stages) {
    if (stage.id === 'best') change(world)
    const order =
      stage.id === 'compare' ? cards.map((id) => stage.steps.find((step) => step.id === id)!) : stage.steps
    for (const step of order) doStep(world, session, step, piecesOf(materials, step.target))
  }
  return session.result
}
