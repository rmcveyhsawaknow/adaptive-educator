// Test page for switching between the 3D view and the 2D mode. `?flat` starts in 2D and `?broken` has a scene
// that fails to load. three.js must not load in 2D, so the bench is imported only when 3D asks for it.
import type { EnvironmentId } from '../../src/engine/environment'
import type { Outcome, World } from '../../src/env/interaction/world'
import { PlaceView, type ViewState } from '../../src/env/place-view'
import { applyLook } from '../../src/ui/look'
import { createBenchWorld } from './bench-world'

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const query = new URLSearchParams(location.search)
const canvas = element<HTMLCanvasElement>('stage')
const states: ViewState[] = []
const world: World = createBenchWorld()
const outcomes: Outcome[] = []
world.subscribe((outcome) => void (outcome && outcomes.push(outcome)))

const view = new PlaceView(
  { view: element('view'), canvas, overlay: element('overlay'), panel: element('panel') },
  { flat: query.has('flat'), onChange: (state) => states.push(state) },
)
const place = (environment: EnvironmentId, broken = false) => ({
  environment,
  world,
  load: async () => {
    if (broken) throw new Error('offline')
    const { buildBench } = await import('./bench')
    return () => ({ ...buildBench(world), update: () => void frames.count++ })
  },
})
/** Frames the 3D scene was asked to draw. */
const frames = { count: 0 }
const bench = place('workshop', query.has('broken'))
await view.show(bench)

const flat = { view, world, outcomes, states, canvas, place, bench, frames, applyLook }
declare global {
  interface Window {
    flat: typeof flat
  }
}
window.flat = flat
