// Test page for the interaction framework: the bench in 3D with its action list.
import { Box3, Vector3 } from 'three'
import { Stage } from '../../src/env/core/stage'
import { interactive, type InteractiveEnvironment } from '../../src/env/interaction/interactive'
import type { Outcome } from '../../src/env/interaction/world'
import { buildBench } from './bench'
import { createBenchWorld } from './bench-world'

export const world = createBenchWorld()
const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
let environment: InteractiveEnvironment

/** Where the middle of a thing is on the page. */
function whereIs(id: string): { x: number; y: number } {
  const middle = new Box3().setFromObject(environment.interaction.objects[id]).getCenter(new Vector3())
  const point = middle.project(environment.camera)
  const area = canvas.getBoundingClientRect()
  return { x: area.x + ((point.x + 1) / 2) * area.width, y: area.y + ((1 - point.y) / 2) * area.height }
}

const stage = new Stage(canvas)
const outcomes: Outcome[] = []
world.subscribe((outcome) => void (outcome && outcomes.push(outcome)))
await stage.goTo(
  interactive(() => (environment = buildBench(world)), {
    canvas,
    overlay: document.querySelector<HTMLElement>('#overlay')!,
    panel: document.querySelector<HTMLElement>('#panel')!,
  }),
)

const interaction = { stage, world, outcomes, whereIs, heading: () => environment.camera.rotation.y }
declare global {
  interface Window {
    interaction: typeof interaction
  }
}
window.interaction = interaction
